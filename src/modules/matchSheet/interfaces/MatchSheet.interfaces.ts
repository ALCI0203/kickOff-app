/**
 * Planilla del partido. Mismos nombres que la web y el backend
 * (oCalendar, oDataMatchPlayer, oMatchDetails, oDataMatchComplete, oTeamDebt, oDebtItem).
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
  /** Horas del partido (UTC). Vacías hasta que ocurren. */
  calendar_started_at?: string | null;
  calendar_halftime_at?: string | null;
  calendar_second_half_at?: string | null;
  calendar_ended_at?: string | null;
}

/** Cuerpo de PUT /Match/clock: las cuatro horas conocidas hasta ahora. */
export interface MatchClockPayload {
  calendar_started_at: string | null;
  calendar_halftime_at: string | null;
  calendar_second_half_at: string | null;
  calendar_ended_at: string | null;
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
  /** Lo llena el backend; la app no lo envía. */
  user_created_at?: string;
  source: "web" | "app";
}

/** Abono hecho a un cargo (oDebtItem). */
export interface oDebtItem {
  payments_id: string;
  cash_payments_observations: string;
  cash_payments_date: string;
  cash_payments_value: number;
  pending: string;
}

/** Cargo pendiente de un equipo (oTeamDebt). payments_value = valor del cargo; listDebtItems = sus abonos. */
export interface oTeamDebt {
  payments_id: string;
  payments_observation: string;
  team_id: string;
  payments_value: number;
  listDebtItems: oDebtItem[];
}

/** Cuerpo de POST /CashPayments (oCashPayments). El backend genera cash_payments_id. */
export interface oCashPayments {
  cash_payments_id: string;
  payments_id: string;
  cash_payments_value: number;
  cash_payments_date: string;
  cash_payments_observations: string;
}

/** Respuesta de GET /Calendar/match-details-complete. */
export interface oDataMatchComplete {
  oCalendar: MatchCalendar;
  detailsDataMatchPlayer: oDataMatchPlayer[];
  listMatchDetails: oMatchDetails[];
  listTeamDebt: oTeamDebt[];
}

/** Un cobro registrado en la cancha (uno por cargo). */
export interface CashPayment {
  /** Guid creado en el teléfono: el backend ignora un repetido (reintentos sin señal). */
  payment_client_id: string;
  payments_id: string;
  team_id: string;
  calendar_id: string;
  value: number;
  /** ISO UTC. */
  payment_date: string;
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