/**
 * Planilla del partido. Mismos nombres que la web y el backend
 * (oCalendar, oDataMatchPlayer, oMatchDetails, oDataMatchComplete).
 */

/** Datos del partido (oCalendar). */
export interface MatchCalendar {
  calendar_id: string;
  championship_id: string;
  team_local_id: string;
  team_local_name: string;
  team_visit_id: string;
  team_visit_name: string;
  referee_id: string;
  referee_name: string;
  stadium_id: string;
  stadium_name: string;
  calendar_goalloc: number;
  calendar_goalvis: number;
  calendar_day: number;
  calendar_date: string;
  calendar_hour: string;
  calendar_schedule: number;
  calendar_stage: number;
  calendar_group: string;
  /** Usuario asignado para registrar el partido. */
  calendar_vocal: string;
  cal_observation: string;
  calendar_state: number;
  team_logo_local: string;
  team_logo_visit: string;
}

/** Jugador en la planilla. data_match_pj = titular. */
export interface oDataMatchPlayer {
  player_id: string;
  team_id: string;
  data_player_dorsal: number;
  player_last_name: string;
  player_name: string;
  data_match_pj: boolean;
}

export type MatchEventType = "goal" | "yellow" | "second_yellow" | "red" | "substitution";

/** Incidencia del partido. */
export interface oMatchDetails {
  event_id: string;
  team_id: string;
  player_id: string;
  player_in_id?: string | null;
  event_type: MatchEventType;
  event_minute: number | null;
  event_period: number;
  source: "web" | "app";
}

/** Respuesta de GET /Calendar/match-details-complete. */
export interface oDataMatchComplete {
  oCalendar: MatchCalendar;
  detailsDataMatchPlayer: oDataMatchPlayer[];
  listMatchDetails: oMatchDetails[];
}

/** Jugador de GET /Player/list-all-player (solo los campos que usa la app). */
export interface TeamPlayerResponse {
  player_id: string;
  player_name: string;
  player_last_name: string;
  data_player_dorsal: number;
  suspended?: boolean;
  suspended_remaining?: number;
}
