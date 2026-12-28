import { toApiError } from "../../../utils/errorAxios";
import { lineupForServer, type RosterPlayer } from "../domain/matchSheet";
import type {
  MatchCalendar,
  oDataMatchPlayer,
  oMatchDetails,
  TeamPlayerResponse,
} from "../interfaces/MatchSheet.interfaces";
import { getMatchCompleteService, getTeamPlayersService, putLineupService } from "./matchSheet.service";
import { matchSheetStorage } from "./matchSheetStorage";

/**
 * Estado del envío de la alineación:
 * - synced: el teléfono y el servidor tienen lo mismo
 * - draft: hay cambios en el teléfono que aún no se enviaron
 * - pending: se intentó enviar sin señal; se reintenta al volver a abrir
 * - error: el servidor la rechazó (message dice por qué)
 */
export type LineupSyncStatus = "synced" | "draft" | "pending" | "error";

export interface LineupSync {
  status: LineupSyncStatus;
  /** Hora del último envío correcto (ISO). */
  sentAt?: string;
  message?: string;
}

export interface StoredMatchSheet {
  calendarId: string;
  calendar: MatchCalendar;
  lineup: oDataMatchPlayer[];
  events: oMatchDetails[];
  /** Plantilla de cada equipo, por team_id. */
  roster: Record<string, RosterPlayer[]>;
  /** Hora de la última descarga (ISO). */
  preparedAt: string;
  lineupSync: LineupSync;
}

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

/** Cambios del teléfono que aún no llegaron al servidor: no se pisan al actualizar. */
const hasLocalChanges = (sheet: StoredMatchSheet | null) =>
  Boolean(sheet && sheet.lineupSync.status !== "synced");

export const matchSheetRepository = {
  getLocal: matchSheetStorage.load,
  saveLocal: matchSheetStorage.save,

  /**
   * Descarga el partido y la plantilla de los dos equipos y los guarda en el teléfono.
   * Si hay cambios sin enviar, conserva la alineación del teléfono y solo actualiza lo demás.
   */
  prepare: async (calendarId: string): Promise<StoredMatchSheet> => {
    const local = await matchSheetStorage.load(calendarId);
    const complete = await getMatchCompleteService(calendarId);
    const calendar = complete.oCalendar;
    const [localPlayers, visitPlayers] = await Promise.all([
      getTeamPlayersService(calendar.team_local_id),
      getTeamPlayersService(calendar.team_visit_id),
    ]);

    const keepLocal = hasLocalChanges(local);
    const sheet: StoredMatchSheet = {
      calendarId,
      calendar,
      lineup: keepLocal ? local!.lineup : (complete.detailsDataMatchPlayer ?? []),
      events: keepLocal ? local!.events : (complete.listMatchDetails ?? []),
      roster: {
        [calendar.team_local_id]: localPlayers.map((player) => toRosterPlayer(player, calendar.team_local_id)),
        [calendar.team_visit_id]: visitPlayers.map((player) => toRosterPlayer(player, calendar.team_visit_id)),
      },
      preparedAt: new Date().toISOString(),
      lineupSync: keepLocal ? local!.lineupSync : { status: "synced", sentAt: local?.lineupSync.sentAt },
    };
    await matchSheetStorage.save(sheet);
    return sheet;
  },

  /** Envía la alineación de los dos equipos. Devuelve cómo terminó el envío (no guarda nada). */
  sendLineup: async (sheet: StoredMatchSheet): Promise<LineupSync> => {
    try {
      await putLineupService(sheet.calendarId, lineupForServer(sheet));
      return { status: "synced", sentAt: new Date().toISOString() };
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.status === null) return { status: "pending", sentAt: sheet.lineupSync.sentAt };
      return {
        status: "error",
        sentAt: sheet.lineupSync.sentAt,
        message:
          apiError.status === 409
            ? "El partido ya empezó o se cerró: la alineación ya no se puede cambiar."
            : apiError.message,
      };
    }
  },
};
