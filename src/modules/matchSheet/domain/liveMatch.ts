/**
 * Partido en vivo: reloj e incidencias (lógica pura, sin React).
 * El reloj se calcula con las horas guardadas, no con un contador:
 * si la app se cierra o el teléfono se apaga, el minuto sigue siendo correcto.
 */
import {
  buildTeamSheet,
  fullName,
  isOnField,
  newEventId,
  type LineupPlayer,
  type MatchEvent,
  type MatchEventType,
  type SheetRow,
  type SheetState,
  type TeamSheet,
} from "./matchSheet";
import { MAX_EVENT_MINUTE } from "./matchSheet.config";

/** Horas (ISO) de cada momento del partido, guardadas en el teléfono. */
export interface LiveClock {
  startedAt: string;
  halfTimeAt?: string;
  secondHalfAt?: string;
  endedAt?: string;
  /** true: el partido ya estaba en juego al descargarlo; el inicio es aproximado. */
  estimated?: boolean;
  /** Titulares al pitar el inicio: con el partido en juego no se pueden quitar de la alineación. */
  startersAtStart?: string[];
}

export type LivePhase = "not_started" | "first" | "half_time" | "second" | "finished";

export function livePhase(live?: LiveClock): LivePhase {
  if (!live?.startedAt) return "not_started";
  if (live.endedAt) return "finished";
  if (live.secondHalfAt) return "second";
  if (live.halfTimeAt) return "half_time";
  return "first";
}

/** Tiempo al que pertenece una incidencia registrada ahora. */
export const currentPeriod = (phase: LivePhase): 1 | 2 =>
  phase === "second" || phase === "finished" ? 2 : 1;

const minutesSince = (iso: string, now: number) => Math.max(0, Math.floor((now - Date.parse(iso)) / 60000));

/** Minuto que corresponde a este momento (el primer minuto es 1'). */
export function currentMinute(live: LiveClock | undefined, now: number, minutesPerHalf: number): number {
  switch (livePhase(live)) {
    case "first":
      return Math.min(minutesSince(live!.startedAt, now) + 1, MAX_EVENT_MINUTE);
    case "half_time":
      return minutesPerHalf;
    case "second":
      return Math.min(minutesPerHalf + minutesSince(live!.secondHalfAt!, now) + 1, MAX_EVENT_MINUTE);
    case "finished":
      return minutesPerHalf * 2;
    default:
      return 1;
  }
}

/** "23'", o "45+2'" en el tiempo añadido. */
export function formatLiveMinute(minute: number | null, period: number, minutesPerHalf: number): string {
  if (minute == null) return "";
  const limit = period === 2 ? minutesPerHalf * 2 : minutesPerHalf;
  return minute > limit ? `${limit}+${minute - limit}'` : `${minute}'`;
}

export function clockLabel(live: LiveClock | undefined, now: number, minutesPerHalf: number) {
  const phase = livePhase(live);
  const minute = currentMinute(live, now, minutesPerHalf);
  switch (phase) {
    case "first":
      return { period: "1er tiempo", minute: formatLiveMinute(minute, 1, minutesPerHalf) };
    case "half_time":
      return { period: "Entretiempo", minute: "" };
    case "second":
      return { period: "2º tiempo", minute: formatLiveMinute(minute, 2, minutesPerHalf) };
    case "finished":
      return { period: "Final", minute: "" };
    default:
      return { period: "Sin iniciar", minute: "" };
  }
}

/* ---------- Incidencias ---------- */

const liveEvent = (
  player: LineupPlayer,
  type: MatchEventType,
  minute: number,
  period: number,
  extra: Partial<MatchEvent> = {},
): MatchEvent => ({
  event_id: newEventId(),
  team_id: player.team_id,
  player_id: player.player_id,
  player_in_id: null,
  event_type: type,
  event_minute: minute,
  event_period: period,
  source: "app",
  ...extra,
});

const findPlayer = (state: SheetState, playerId: string) =>
  state.lineup.find((player) => player.player_id === playerId);

export function addLiveGoal(state: SheetState, playerId: string, minute: number, period: number): SheetState {
  const player = findPlayer(state, playerId);
  if (!player) return state;
  return { ...state, events: [...state.events, liveEvent(player, "goal", minute, period)] };
}

/**
 * Amarilla o roja directa. Si el jugador ya tenía amarilla, la segunda se registra
 * como doble amarilla y queda expulsado.
 */
export function addLiveCard(
  state: SheetState,
  playerId: string,
  kind: "yellow" | "red",
  minute: number,
  period: number,
): { state: SheetState; expelled: boolean } {
  const player = findPlayer(state, playerId);
  if (!player) return { state, expelled: false };
  const own = state.events.filter((event) => event.player_id === playerId);
  const has = (type: MatchEventType) => own.some((event) => event.event_type === type);
  if (has("second_yellow") || has("red")) return { state, expelled: false };

  let type: MatchEventType = kind === "red" ? "red" : "yellow";
  if (kind === "yellow" && has("yellow")) type = "second_yellow";
  return {
    state: { ...state, events: [...state.events, liveEvent(player, type, minute, period)] },
    expelled: type !== "yellow",
  };
}

export function addLiveSubstitution(
  state: SheetState,
  teamId: string,
  outId: string,
  playerIn: LineupPlayer,
  minute: number,
  period: number,
): SheetState {
  const playerOut = state.lineup.find((player) => player.player_id === outId && player.team_id === teamId);
  if (!playerOut) return state;
  const inSheet = state.lineup.some((player) => player.player_id === playerIn.player_id);
  const lineup = inSheet ? state.lineup : [...state.lineup, { ...playerIn, team_id: teamId, data_match_pj: false }];
  const event = liveEvent(playerOut, "substitution", minute, period, { player_in_id: playerIn.player_id });
  return { lineup, events: [...state.events, event] };
}

export function setLiveMinute(state: SheetState, eventId: string, minute: number): SheetState {
  return {
    ...state,
    events: state.events.map((event) => (event.event_id === eventId ? { ...event, event_minute: minute } : event)),
  };
}

/** Motivo por el que no se puede eliminar una incidencia (o undefined). */
export function removalBlockReason(state: SheetState, eventId: string): string | undefined {
  const event = state.events.find((item) => item.event_id === eventId);
  if (event?.event_type !== "substitution" || !event.player_in_id) return undefined;
  const laterOut = state.events.some(
    (item) => item.event_type === "substitution" && item.player_id === event.player_in_id,
  );
  if (!laterOut) return undefined;
  const player = findPlayer(state, event.player_in_id);
  return `#${player?.data_player_dorsal ?? ""} salió después en otro cambio. Elimina primero ese cambio.`;
}

/** Aviso de lo que también se borra al eliminar (o undefined si es solo esa incidencia). */
export function removalWarning(state: SheetState, eventId: string): string | undefined {
  const event = state.events.find((item) => item.event_id === eventId);
  if (!event) return undefined;
  if (event.event_type === "yellow") {
    const double = state.events.some(
      (item) => item.player_id === event.player_id && item.event_type === "second_yellow",
    );
    return double ? "También se elimina la doble amarilla de este jugador." : undefined;
  }
  if (event.event_type === "substitution" && event.player_in_id) {
    const hasEvents = state.events.some((item) => item.player_id === event.player_in_id);
    const player = findPlayer(state, event.player_in_id);
    return hasEvents
      ? `También se eliminan los goles y tarjetas de #${player?.data_player_dorsal ?? ""} ${player ? fullName(player) : ""}.`.trim()
      : undefined;
  }
  return undefined;
}

/**
 * Elimina una incidencia.
 * - Amarilla con doble amarilla: se eliminan las dos.
 * - Cambio: se eliminan también las incidencias de quien entró; en modo barrio sale de la planilla.
 */
export function removeLiveEvent(state: SheetState, eventId: string, withSubstitutes: boolean): SheetState {
  const event = state.events.find((item) => item.event_id === eventId);
  if (!event || removalBlockReason(state, eventId)) return state;

  if (event.event_type === "yellow") {
    return {
      ...state,
      events: state.events.filter(
        (item) =>
          item.event_id !== eventId && !(item.player_id === event.player_id && item.event_type === "second_yellow"),
      ),
    };
  }

  if (event.event_type === "substitution" && event.player_in_id) {
    const inId = event.player_in_id;
    return {
      lineup: withSubstitutes ? state.lineup : state.lineup.filter((player) => player.player_id !== inId),
      events: state.events.filter((item) => item.event_id !== eventId && item.player_id !== inId),
    };
  }

  return { ...state, events: state.events.filter((item) => item.event_id !== eventId) };
}

/** Jugadores en cancha (los que se pueden elegir en Gol, tarjetas y "Sale"). */
export const onFieldRows = (sheet: TeamSheet): SheetRow[] =>
  [...sheet.starters, ...sheet.changes]
    .filter(isOnField)
    .sort((a, b) => Number(a.player.data_player_dorsal) - Number(b.player.data_player_dorsal));

export const teamSheetFor = (state: SheetState, teamId: string) => buildTeamSheet(teamId, state.lineup, state.events);

/* ---------- Planilla (lista de lo que pasó) ---------- */

export interface TimelineEntry {
  event: MatchEvent;
  side: "local" | "visit";
  title: string;
  /** Texto completo (para lectores de pantalla y la hoja de corrección). */
  detail: string;
  /** Texto corto en líneas, para la planilla en dos columnas ("#9 Andrade"). */
  lines: string[];
  minuteLabel: string;
}

const TITLES: Record<MatchEventType, string> = {
  goal: "Gol",
  yellow: "Amarilla",
  second_yellow: "Doble amarilla",
  red: "Roja directa",
  substitution: "Cambio",
};

/** Lo más reciente primero (por tiempo, minuto y orden de registro). */
export function buildTimeline(
  state: SheetState,
  localId: string,
  minutesPerHalf: number,
): TimelineEntry[] {
  const byId = new Map(state.lineup.map((player) => [player.player_id, player]));
  const label = (playerId?: string | null) => {
    const player = playerId ? byId.get(playerId) : undefined;
    return player ? `#${player.data_player_dorsal} ${fullName(player)}` : "Jugador";
  };
  const short = (playerId?: string | null) => {
    const player = playerId ? byId.get(playerId) : undefined;
    return player ? `#${player.data_player_dorsal} ${player.player_last_name || player.player_name}` : "Jugador";
  };

  return state.events
    .map((event, index) => ({ event, index }))
    .sort(
      (a, b) =>
        b.event.event_period - a.event.event_period ||
        (b.event.event_minute ?? 0) - (a.event.event_minute ?? 0) ||
        b.index - a.index,
    )
    .map(({ event }) => ({
      event,
      side: event.team_id === localId ? "local" : "visit",
      title: TITLES[event.event_type],
      detail:
        event.event_type === "substitution"
          ? `Sale ${label(event.player_id)} · entra ${label(event.player_in_id)}`
          : event.event_type === "second_yellow" || event.event_type === "red"
            ? `${label(event.player_id)} · expulsado`
            : label(event.player_id),
      lines:
        event.event_type === "substitution"
          ? [`Sale ${short(event.player_id)}`, `Entra ${short(event.player_in_id)}`]
          : event.event_type === "second_yellow" || event.event_type === "red"
            ? [short(event.player_id), "Expulsado"]
            : [short(event.player_id)],
      minuteLabel: formatLiveMinute(event.event_minute, event.event_period, minutesPerHalf),
    }));
}

/** Momento del partido que se muestra como separador en la planilla (solo en el teléfono). */
export interface TimelineMarker {
  id: "start" | "half_time" | "second_half" | "end";
  label: string;
  at: string;
}

export type TimelineRow = { kind: "event"; entry: TimelineEntry } | { kind: "marker"; marker: TimelineMarker };

/**
 * Intercala los separadores de cada tiempo entre las incidencias (lo más reciente arriba):
 * Final · 2º tiempo · Inicio del 2º tiempo · Entretiempo · 1er tiempo · Inicio del partido.
 */
export function buildTimelineRows(entries: TimelineEntry[], live?: LiveClock): TimelineRow[] {
  const marker = (id: TimelineMarker["id"], label: string, at?: string): TimelineRow[] =>
    at ? [{ kind: "marker", marker: { id, label, at } }] : [];
  const events = (period: number) =>
    entries.filter((entry) => entry.event.event_period === period).map((entry): TimelineRow => ({ kind: "event", entry }));
  return [
    ...marker("end", "Final del partido", live?.endedAt),
    ...events(2),
    ...marker("second_half", "Inicio del 2º tiempo", live?.secondHalfAt),
    ...marker("half_time", "Entretiempo", live?.halfTimeAt),
    ...events(1),
    ...marker("start", "Inicio del partido", live?.estimated ? undefined : live?.startedAt),
  ];
}

/** Cuántos titulares le faltan a cada equipo para poder empezar. */
export function startBlockReason(
  local: { name: string; starters: number },
  visit: { name: string; starters: number },
  minimum: number,
): string | undefined {
  const missing = [local, visit].filter((team) => team.starters < minimum);
  if (!missing.length) return undefined;
  return missing
    .map((team) => `${team.name} tiene ${team.starters} titular${team.starters === 1 ? "" : "es"}`)
    .join(" y ")
    .concat(`. Se necesitan al menos ${minimum} por equipo.`);
}