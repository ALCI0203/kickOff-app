import type { CalendarFullDetails } from "../interfaces/Calendar.interfaces";

/** Mismos valores que la web (MATCH_STATE). */
export const MATCH_STATE = {
  SCHEDULED: 0,
  FINISHED: 1,
  SUSPENDED: 2,
  POSTPONED: 3,
  LIVE: 4,
} as const;

export type StateTone = "live" | "scheduled" | "warning" | "finished";

interface StateInfo {
  label: string;
  tone: StateTone;
}

const STATE_INFO: Record<number, StateInfo> = {
  [MATCH_STATE.SCHEDULED]: { label: "Programado", tone: "scheduled" },
  [MATCH_STATE.FINISHED]: { label: "Finalizado", tone: "finished" },
  [MATCH_STATE.SUSPENDED]: { label: "Suspendido", tone: "warning" },
  [MATCH_STATE.POSTPONED]: { label: "Pospuesto", tone: "warning" },
  [MATCH_STATE.LIVE]: { label: "En juego", tone: "live" },
};

export const getStateInfo = (state: number): StateInfo => STATE_INFO[state] ?? STATE_INFO[MATCH_STATE.SCHEDULED];

/** Descanso o pase directo: partido sin visitante. */
export const isBye = (match: CalendarFullDetails) => !match.team_visitor_id?.trim() && !match.team_nameV?.trim();

export const isPending = (match: CalendarFullDetails) =>
  !isBye(match) && match.calendar_state !== MATCH_STATE.FINISHED;

export const showsScore = (match: CalendarFullDetails) =>
  match.calendar_state === MATCH_STATE.FINISHED || match.calendar_state === MATCH_STATE.LIVE;

export const hasPenalties = (match: CalendarFullDetails) =>
  (match.calendar_goalloc_penal ?? 0) > 0 || (match.calendar_goalvis_penal ?? 0) > 0;

/** "Viene de la jornada 2 · Lluvia", o null si no fue movido. */
export const getRescheduleNote = (match: CalendarFullDetails) => {
  if (match.calendar_day_origin == null) return null;
  const reason = match.reschedule_reason?.trim();
  return `Viene de la jornada ${match.calendar_day_origin}${reason ? ` · ${reason}` : ""}`;
};
