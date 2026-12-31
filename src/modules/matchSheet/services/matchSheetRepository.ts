import { toApiError } from "../../../utils/errorAxios";
import type { LiveClock } from "../domain/liveMatch";
import { buildClosePayload, signatureList, type CloseState } from "../domain/matchClose";
import { lineupForServer, type RosterPlayer } from "../domain/matchSheet";
import type {
  CashPayment,
  MatchCalendar,
  MatchClockPayload,
  TeamDebt,
  oDataMatchPlayer,
  oMatchDetails,
  TeamPlayerResponse,
} from "../interfaces/MatchSheet.interfaces";
import {
  getMatchCompleteService,
  getTeamPlayersService,
  postCashPaymentsService,
  postCloseService,
  putClockService,
  putEventsService,
  putLineupService,
  putSignaturesService,
} from "./matchSheet.service";
import { matchSheetStorage } from "./matchSheetStorage";

/**
 * Estado del envío (alineación o incidencias):
 * - synced: el teléfono y el servidor tienen lo mismo
 * - draft: hay cambios en el teléfono que aún no se enviaron
 * - pending: se intentó enviar sin señal; se reintenta al volver a abrir
 * - error: el servidor la rechazó (message dice por qué)
 */
export type SyncStatus = "synced" | "draft" | "pending" | "error";

export interface SyncState {
  status: SyncStatus;
  /** Hora del último envío correcto (ISO). */
  sentAt?: string;
  message?: string;
  /** Cambios hechos en el teléfono desde el último envío correcto. */
  unsent?: number;
}

/** Nombres anteriores (módulo 3). */
export type LineupSyncStatus = SyncStatus;
export type LineupSync = SyncState;

export interface StoredMatchSheet {
  calendarId: string;
  calendar: MatchCalendar;
  lineup: oDataMatchPlayer[];
  events: oMatchDetails[];
  /** Plantilla de cada equipo, por team_id. */
  roster: Record<string, RosterPlayer[]>;
  /** Hora de la última descarga (ISO). */
  preparedAt: string;
  lineupSync: SyncState;
  eventsSync: SyncState;
  /** Envío de las horas del partido (inicio, entretiempo, 2º tiempo, final). */
  clockSync: SyncState;
  /** Horas del partido en vivo. */
  live?: LiveClock;
  /** Acta: observaciones, resultado y firmas. */
  close?: CloseState;
  /** Envío del cierre (firmas + POST /Match). */
  closeSync: SyncState;
  /** Deuda de los equipos (ya descontado lo cobrado en el teléfono). */
  debts: TeamDebt[];
  /** Cobros hechos en la cancha que aún no llegan al servidor. */
  paymentQueue: CashPayment[];
  paymentsSync: SyncState;
}

const SYNCED: SyncState = { status: "synced" };

/** Completa lo que falta en planillas guardadas con versiones anteriores. */
const normalize = (sheet: StoredMatchSheet | null): StoredMatchSheet | null =>
  sheet
    ? {
        ...sheet,
        eventsSync: sheet.eventsSync ?? SYNCED,
        clockSync: sheet.clockSync ?? SYNCED,
        closeSync: sheet.closeSync ?? SYNCED,
        debts: sheet.debts ?? [],
        paymentQueue: sheet.paymentQueue ?? [],
        paymentsSync: sheet.paymentsSync ?? SYNCED,
      }
    : null;

/** Hora del servidor a ISO UTC. Si viene sin zona ("2026-12-29T18:02:15"), se toma como UTC. */
const toUtcIso = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
};

/** Horas del partido guardadas en el servidor (o undefined si aún no empezó). */
const liveFromServer = (calendar: MatchCalendar, starters: string[]): LiveClock | undefined => {
  const startedAt = toUtcIso(calendar.calendar_started_at);
  if (!startedAt) return undefined;
  return {
    startedAt,
    halfTimeAt: toUtcIso(calendar.calendar_halftime_at),
    secondHalfAt: toUtcIso(calendar.calendar_second_half_at),
    endedAt: toUtcIso(calendar.calendar_ended_at),
    startersAtStart: starters,
  };
};

/** Lo que se envía a PUT /Match/clock. */
export const clockPayload = (live?: LiveClock): MatchClockPayload => ({
  calendar_started_at: live && !live.estimated ? live.startedAt : null,
  calendar_halftime_at: live?.halfTimeAt ?? null,
  calendar_second_half_at: live?.secondHalfAt ?? null,
  calendar_ended_at: live?.endedAt ?? null,
});

const toSyncError = (error: unknown, previous: SyncState, conflict: string): SyncState => {
  const apiError = toApiError(error);
  if (apiError.status === null) return { ...previous, status: "pending", message: undefined };
  return { ...previous, status: "error", message: apiError.status === 409 ? conflict : apiError.message };
};

/** Único lugar que traduce el jugador del servicio de plantilla. */
const toRosterPlayer = (player: TeamPlayerResponse, team_id: string): RosterPlayer => ({
  player_id: player.player_id,
  team_id,
  data_player_dorsal: player.data_player_dorsal,
  player_name: player.player_name,
  player_last_name: player.player_last_name,
  suspended: Boolean(player.suspended),
  suspended_remaining: Number(player.suspended_remaining) || 0,
});

const unsentIn = (sync?: SyncState) => Boolean(sync && sync.status !== "synced");

export const matchSheetRepository = {
  getLocal: async (calendarId: string) => normalize(await matchSheetStorage.load(calendarId)),
  saveLocal: matchSheetStorage.save,

  /**
   * Descarga el partido y la plantilla de los dos equipos y los guarda en el teléfono.
   * Lo que aún no se envió (alineación, incidencias, inicio del partido) se conserva del teléfono.
   */
  /** `timeout` (ms) opcional: la actualización automática espera menos que el resto. */
  download: async (calendarId: string, timeout?: number): Promise<StoredMatchSheet> => {
    const local = normalize(await matchSheetStorage.load(calendarId));
    const complete = await getMatchCompleteService(calendarId, timeout);
    const calendar = complete.oCalendar;
    const [localPlayers, visitPlayers] = await Promise.all([
      getTeamPlayersService(calendar.team_local_id, timeout),
      getTeamPlayersService(calendar.team_visit_id, timeout),
    ]);

    const keepLineup = unsentIn(local?.lineupSync);
    const keepEvents = unsentIn(local?.eventsSync);
    const keepClock = unsentIn(local?.clockSync);
    const serverStarters = (complete.detailsDataMatchPlayer ?? []).filter((p) => p.data_match_pj).map((p) => p.player_id);
    const serverLive = liveFromServer(calendar, local?.live?.startersAtStart ?? serverStarters);
    // Pitado en el teléfono pero aún no enviado: el servidor sigue en 0, el teléfono manda.
    const startedHere = local?.live && local.calendar.calendar_state === 4 && calendar.calendar_state === 0;
    const sheet: StoredMatchSheet = {
      calendarId,
      calendar: startedHere ? { ...calendar, calendar_state: 4 } : calendar,
      lineup: keepLineup || keepEvents ? local!.lineup : (complete.detailsDataMatchPlayer ?? []),
      events: keepEvents ? local!.events : (complete.listMatchDetails ?? []),
      roster: {
        [calendar.team_local_id]: localPlayers.map((player) => toRosterPlayer(player, calendar.team_local_id)),
        [calendar.team_visit_id]: visitPlayers.map((player) => toRosterPlayer(player, calendar.team_visit_id)),
      },
      preparedAt: new Date().toISOString(),
      lineupSync: keepLineup ? local!.lineupSync : { status: "synced", sentAt: local?.lineupSync.sentAt },
      eventsSync: keepEvents ? local!.eventsSync : { status: "synced", sentAt: local?.eventsSync.sentAt },
      clockSync: keepClock ? local!.clockSync : { status: "synced", sentAt: local?.clockSync.sentAt },
      // El acta (observaciones, firmas) vive en el teléfono hasta que se envía.
      close: local?.close,
      closeSync: local?.closeSync ?? SYNCED,
      // Con cobros sin enviar, se conserva la deuda del teléfono (ya descontada).
      debts: local?.paymentQueue?.length ? local.debts : (complete.debts ?? []),
      paymentQueue: local?.paymentQueue ?? [],
      paymentsSync: local?.paymentsSync ?? SYNCED,
      // Horas: lo no enviado del teléfono manda; si no, las del servidor; si no hay, las del teléfono;
      // y si el partido ya está en juego sin ninguna hora, un inicio aproximado.
      live: keepClock
        ? local!.live
        : (serverLive ??
          local?.live ??
          (calendar.calendar_state === 4
            ? { startedAt: new Date().toISOString(), estimated: true, startersAtStart: serverStarters }
            : undefined)),
    };
    return sheet;
  },

  /** Primera descarga: baja el partido y lo guarda en el teléfono. */
  prepare: async (calendarId: string): Promise<StoredMatchSheet> => {
    const sheet = await matchSheetRepository.download(calendarId);
    await matchSheetStorage.save(sheet);
    return sheet;
  },

  /** Envía la alineación de los dos equipos. Devuelve cómo terminó el envío (no guarda nada). */
  sendLineup: async (sheet: StoredMatchSheet): Promise<SyncState> => {
    try {
      await putLineupService(sheet.calendarId, lineupForServer(sheet));
      return { status: "synced", sentAt: new Date().toISOString() };
    } catch (error) {
      return toSyncError(
        error,
        sheet.lineupSync,
        sheet.calendar.calendar_state === 4
          ? "El servidor no aceptó la alineación con el partido en juego."
          : "El partido ya empezó o se cerró: la alineación ya no se puede cambiar.",
      );
    }
  },

  /** Envía los cobros pendientes. Devuelve cómo terminó el envío. */
  sendPayments: async (sheet: StoredMatchSheet): Promise<SyncState> => {
    if (!sheet.paymentQueue.length) return { status: "synced", sentAt: sheet.paymentsSync.sentAt };
    try {
      await postCashPaymentsService(sheet.paymentQueue);
      return { status: "synced", sentAt: new Date().toISOString(), unsent: 0 };
    } catch (error) {
      return toSyncError(error, sheet.paymentsSync, "El servidor no aceptó el pago.");
    }
  },

  /** Envía las firmas y cierra el acta con POST /Match. Devuelve cómo terminó el envío. */
  sendClose: async (sheet: StoredMatchSheet): Promise<SyncState> => {
    const close = sheet.close;
    if (!close?.closedAt) return sheet.closeSync;
    try {
      const signatures = signatureList(close);
      if (signatures.length) await putSignaturesService(sheet.calendarId, signatures);
      const forfeit = close.result === "no_show" && Boolean(close.teamForfeit);
      await postCloseService(buildClosePayload(sheet.calendar, sheet, close), forfeit, forfeit ? close.teamForfeit! : "");
      return { status: "synced", sentAt: new Date().toISOString(), unsent: 0 };
    } catch (error) {
      return toSyncError(error, sheet.closeSync, "El acta ya estaba cerrada en el servidor.");
    }
  },

  /** Envía las horas del partido. Devuelve cómo terminó el envío. */
  sendClock: async (sheet: StoredMatchSheet): Promise<SyncState> => {
    try {
      await putClockService(sheet.calendarId, clockPayload(sheet.live));
      return { status: "synced", sentAt: new Date().toISOString(), unsent: 0 };
    } catch (error) {
      return toSyncError(error, sheet.clockSync, "El acta ya fue cerrada desde la web: los cambios ya no se envían.");
    }
  },

  /** Envía todas las incidencias y el estado del partido. Devuelve cómo terminó el envío. */
  sendEvents: async (sheet: StoredMatchSheet): Promise<SyncState> => {
    try {
      await putEventsService(sheet.calendarId, sheet.calendar.calendar_state, sheet.events);
      return { status: "synced", sentAt: new Date().toISOString(), unsent: 0 };
    } catch (error) {
      return toSyncError(error, sheet.eventsSync, "El acta ya fue cerrada desde la web: los cambios ya no se envían.");
    }
  },
};
