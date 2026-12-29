import { toApiError } from "../../../utils/errorAxios";
import type { LiveClock } from "../domain/liveMatch";
import { lineupForServer, type RosterPlayer } from "../domain/matchSheet";
import type {
  MatchCalendar,
  oDataMatchPlayer,
  oMatchDetails,
  TeamPlayerResponse,
} from "../interfaces/MatchSheet.interfaces";
import {
  getMatchCompleteService,
  getTeamPlayersService,
  putEventsService,
  putLineupService,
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
  /** Horas del partido en vivo (solo en el teléfono). */
  live?: LiveClock;
}

const SYNCED: SyncState = { status: "synced" };

/** Completa lo que falta en planillas guardadas con versiones anteriores. */
const normalize = (sheet: StoredMatchSheet | null): StoredMatchSheet | null =>
  sheet ? { ...sheet, eventsSync: sheet.eventsSync ?? SYNCED } : null;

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
      live:
        local?.live ??
        (calendar.calendar_state === 4
          ? {
              startedAt: new Date().toISOString(),
              estimated: true,
              // Sin saber quién empezó, se protege a todos los titulares que ya estaban.
              startersAtStart: (complete.detailsDataMatchPlayer ?? []).filter((p) => p.data_match_pj).map((p) => p.player_id),
            }
          : undefined),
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