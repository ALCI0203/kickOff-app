/**
 * Planilla del partido: lógica pura (sin React ni servicios).
 * Todo se calcula a partir de dos listas:
 *  - lineup: jugadores en la planilla (data_match_pj = titular)
 *  - events: incidencias (goles, tarjetas, cambios)
 * Copia de la web (matches/utils/matchSheet.utils.ts): si cambias una regla, cámbiala en las dos.
 */
import type {
  MatchCalendar,
  MatchEventType,
  oDataMatchComplete,
  oDataMatchPlayer,
  oMatchDetails,
} from "../interfaces/MatchSheet.interfaces";

export type MatchEvent = oMatchDetails;
export type { MatchEventType };
export type LineupPlayer = oDataMatchPlayer;
export type CardKind = "yellow" | "double" | "red";
export type LineupChoice = "T" | "S" | "-";

export interface RosterPlayer {
  player_id: string;
  team_id: string;
  data_player_dorsal: LineupPlayer["data_player_dorsal"];
  player_name: string;
  player_last_name: string;
  suspended: boolean;
  suspended_remaining: number;
}

export interface SheetRow {
  player: LineupPlayer;
  goals: MatchEvent[];
  yellow?: MatchEvent;
  secondYellow?: MatchEvent;
  red?: MatchEvent;
  /** Cambio en el que entró (player_in_id = este jugador). */
  subIn?: MatchEvent;
  /** Cambio en el que salió (player_id = este jugador). */
  subOut?: MatchEvent;
  /** Jugador que salió para que entre este. */
  inFor?: LineupPlayer;
  /** Jugador que entró por este. */
  outFor?: LineupPlayer;
}

export interface TeamSheet {
  starters: SheetRow[];
  /** Suplentes que no han entrado (solo modo con suplentes). */
  substitutes: SheetRow[];
  /** Jugadores que entraron en un cambio. */
  changes: SheetRow[];
}

export interface SheetState {
  lineup: LineupPlayer[];
  events: MatchEvent[];
}

export interface LineupCandidate {
  player: LineupPlayer;
  suspended: boolean;
  suspended_remaining: number;
}

export interface PlayerOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/* ---------- Utilidades ---------- */

/** Guid v4. crypto.randomUUID solo existe en https o localhost; si no, se arma con getRandomValues. */
export const newEventId = (): string => {
  const cryptoApi = globalThis.crypto;
  if (typeof cryptoApi?.randomUUID === "function") return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};

export const fullName = (player: { player_name: string; player_last_name: string }) =>
  `${player.player_name ?? ""} ${player.player_last_name ?? ""}`.trim();

export const formatMinute = (minute?: number | null) => (minute == null ? "" : `${minute}'`);

const minuteValue = (event?: MatchEvent) => event?.event_minute ?? Number.MAX_SAFE_INTEGER;

/** Ordena por minuto; los que no tienen minuto van al final. */
export const byMinute = (a: MatchEvent, b: MatchEvent) => minuteValue(a) - minuteValue(b);

const byDorsal = (a: SheetRow, b: SheetRow) =>
  Number(a.player.data_player_dorsal) - Number(b.player.data_player_dorsal);

export const hasEvents = (row: SheetRow) =>
  row.goals.length > 0 || Boolean(row.yellow || row.secondYellow || row.red);

export const hasAnyMinute = (row: SheetRow) =>
  [...row.goals, row.yellow, row.secondYellow, row.red].some((event) => event?.event_minute != null);

const isExpelled = (row: SheetRow) => Boolean(row.secondYellow || row.red);

/** En cancha: titular o entró, y no salió ni fue expulsado. */
export const isOnField = (row: SheetRow) =>
  (row.player.data_match_pj || Boolean(row.subIn)) && !row.subOut && !isExpelled(row);

/* ---------- Armar la planilla ---------- */

export function buildTeamSheet(teamId: string, lineup: LineupPlayer[], events: MatchEvent[]): TeamSheet {
  const players = lineup.filter((player) => player.team_id === teamId);
  const byId = new Map(players.map((player) => [player.player_id, player]));
  const teamEvents = events.filter((event) => event.team_id === teamId);

  const rows: SheetRow[] = players.map((player) => {
    const own = teamEvents.filter((event) => event.player_id === player.player_id);
    const subIn = teamEvents.find(
      (event) => event.event_type === "substitution" && event.player_in_id === player.player_id
    );
    const subOut = own.find((event) => event.event_type === "substitution");
    return {
      player,
      goals: own.filter((event) => event.event_type === "goal"),
      yellow: own.find((event) => event.event_type === "yellow"),
      secondYellow: own.find((event) => event.event_type === "second_yellow"),
      red: own.find((event) => event.event_type === "red"),
      subIn,
      subOut,
      inFor: subIn ? byId.get(subIn.player_id) : undefined,
      outFor: subOut?.player_in_id ? byId.get(subOut.player_in_id) : undefined,
    };
  });

  return {
    starters: rows.filter((row) => row.player.data_match_pj).sort(byDorsal),
    changes: rows
      .filter((row) => !row.player.data_match_pj && row.subIn)
      .sort((a, b) => byMinute(a.subIn!, b.subIn!) || byDorsal(a, b)),
    substitutes: rows.filter((row) => !row.player.data_match_pj && !row.subIn).sort(byDorsal),
  };
}

export function computeScore(events: MatchEvent[], localId: string, visitId: string) {
  const goals = events.filter((event) => event.event_type === "goal");
  return {
    local: goals.filter((event) => event.team_id === localId).length,
    visit: goals.filter((event) => event.team_id === visitId).length,
  };
}

/** Texto corto con los minutos conocidos: "Goles 12', 58' (1 sin minuto) · Amarilla 30'". */
export function minutesSummary(row: SheetRow): string {
  const parts: string[] = [];
  const withMinute = row.goals.filter((goal) => goal.event_minute != null).sort(byMinute);
  if (withMinute.length) {
    const missing = row.goals.length - withMinute.length;
    const label = row.goals.length === 1 ? "Gol" : "Goles";
    parts.push(
      `${label} ${withMinute.map((goal) => formatMinute(goal.event_minute)).join(", ")}` +
        (missing ? ` (${missing} sin minuto)` : "")
    );
  }
  const card = (event: MatchEvent | undefined, label: string) => {
    if (event?.event_minute != null) parts.push(`${label} ${formatMinute(event.event_minute)}`);
  };
  if (!row.secondYellow) card(row.yellow, "Amarilla");
  card(row.secondYellow, "Doble amarilla");
  card(row.red, "Roja");
  return parts.join(" · ");
}

/** Nota del cambio: "Entró 60' por #7" o "Salió 60'". */
export function substitutionNote(row: SheetRow): string {
  const notes: string[] = [];
  if (row.subIn) {
    const minute = row.subIn.event_minute != null ? ` ${formatMinute(row.subIn.event_minute)}` : "";
    const who = row.inFor ? ` por #${row.inFor.data_player_dorsal}` : "";
    notes.push(`Entró${minute}${who}`);
  }
  if (row.subOut) {
    const minute = row.subOut.event_minute != null ? ` ${formatMinute(row.subOut.event_minute)}` : "";
    notes.push(`Salió${minute}`);
  }
  return notes.join(" · ");
}

/* ---------- Tarjetas ---------- */

/** Evento que guarda el minuto de cada casilla. En la doble amarilla, el de la expulsión. */
export const cardEvent = (row: SheetRow, kind: CardKind) =>
  kind === "yellow" ? row.yellow : kind === "double" ? row.secondYellow : row.red;

export const cardChecked = (row: SheetRow, kind: CardKind) =>
  kind === "yellow" ? Boolean(row.yellow && !row.secondYellow) : Boolean(cardEvent(row, kind));

/** Motivo por el que una casilla no se puede marcar (o undefined si se puede). */
export function cardBlockReason(row: SheetRow, kind: CardKind): string | undefined {
  if (kind === "yellow" && row.secondYellow) return "Ya tiene doble amarilla";
  if (kind === "double" && row.red) return "No se puede marcar junto con la roja directa";
  if (kind === "red" && row.secondYellow) return "No se puede marcar junto con la doble amarilla";
  return undefined;
}

/* ---------- Crear y quitar eventos ---------- */

const createEvent = (
  player: LineupPlayer,
  type: MatchEventType,
  extra: Partial<MatchEvent> = {}
): MatchEvent => ({
  event_id: newEventId(),
  team_id: player.team_id,
  player_id: player.player_id,
  player_in_id: null,
  event_type: type,
  event_minute: null,
  event_period: 1,
  source: "app",
  ...extra,
});

const isOf = (playerId: string, type: MatchEventType) => (event: MatchEvent) =>
  event.player_id === playerId && event.event_type === type;

/**
 * Deja al jugador con `count` goles.
 * Al bajar quita primero los goles sin minuto (el último agregado) y, si todos tienen minuto, el último.
 */
export function setGoalCount(events: MatchEvent[], player: LineupPlayer, count: number): MatchEvent[] {
  const goals = events.filter(isOf(player.player_id, "goal"));
  const target = Math.max(0, Math.floor(count));
  if (target === goals.length) return events;

  if (target > goals.length) {
    const added = Array.from({ length: target - goals.length }, () => createEvent(player, "goal"));
    return [...events, ...added];
  }

  const reversed = [...goals].reverse();
  const ordered = [
    ...reversed.filter((goal) => goal.event_minute == null),
    ...reversed.filter((goal) => goal.event_minute != null),
  ];
  const remove = new Set(ordered.slice(0, goals.length - target).map((goal) => goal.event_id));
  return events.filter((event) => !remove.has(event.event_id));
}

export function setEventMinute(events: MatchEvent[], eventId: string, minute: number | null): MatchEvent[] {
  return events.map((event) => (event.event_id === eventId ? { ...event, event_minute: minute } : event));
}

/**
 * Marca o desmarca una tarjeta.
 * - Doble amarilla: si ya tenía amarilla, esa pasa a ser la primera (conserva su minuto).
 * - Al desmarcar la doble amarilla se quitan las dos amarillas.
 * - Doble amarilla y roja directa se excluyen.
 */
export function setCard(events: MatchEvent[], player: LineupPlayer, kind: CardKind, checked: boolean): MatchEvent[] {
  const id = player.player_id;
  const has = (type: MatchEventType) => events.some(isOf(id, type));
  const without = (...types: MatchEventType[]) =>
    events.filter((event) => !(event.player_id === id && types.includes(event.event_type)));

  if (kind === "yellow") {
    if (has("second_yellow")) return events;
    if (checked) return has("yellow") ? events : [...events, createEvent(player, "yellow")];
    return without("yellow");
  }

  if (kind === "double") {
    if (!checked) return without("yellow", "second_yellow");
    if (has("red") || has("second_yellow")) return events;
    const next = has("yellow") ? events : [...events, createEvent(player, "yellow")];
    return [...next, createEvent(player, "second_yellow")];
  }

  if (!checked) return without("red");
  if (has("second_yellow") || has("red")) return events;
  return [...events, createEvent(player, "red")];
}

/* ---------- Jugadores ---------- */

/** Motivo por el que no se puede quitar al jugador, o undefined. */
export function removeBlockReason(row: SheetRow): string | undefined {
  if (row.subOut) {
    const who = row.outFor ? ` (entró #${row.outFor.data_player_dorsal})` : "";
    return `Salió en un cambio${who}. Primero quita a quien entró por él.`;
  }
  return undefined;
}

/**
 * Quita al jugador de la planilla con sus goles y tarjetas.
 * Si entró en un cambio, también se borra el cambio. En modo con suplentes vuelve a ser suplente.
 */
export function removePlayer(state: SheetState, row: SheetRow, withSubstitutes: boolean): SheetState {
  const id = row.player.player_id;
  const events = state.events.filter((event) => event.player_id !== id && event.player_in_id !== id);
  const keepAsSubstitute = withSubstitutes && Boolean(row.subIn);
  const lineup = keepAsSubstitute
    ? state.lineup
    : state.lineup.filter((player) => !(player.player_id === id && player.team_id === row.player.team_id));
  return { lineup, events };
}

export const toLineupPlayer = (player: RosterPlayer): LineupPlayer => ({
  player_id: player.player_id,
  team_id: player.team_id,
  data_player_dorsal: player.data_player_dorsal,
  player_name: player.player_name,
  player_last_name: player.player_last_name,
  data_match_pj: false,
});

/** Jugadores que se pueden elegir: plantilla del equipo + los de la planilla que ya no están en ella. */
export function lineupCandidates(teamId: string, roster: RosterPlayer[], lineup: LineupPlayer[]): LineupCandidate[] {
  const candidates: LineupCandidate[] = roster.map((player) => ({
    player: toLineupPlayer({ ...player, team_id: teamId }),
    suspended: player.suspended,
    suspended_remaining: player.suspended_remaining,
  }));
  const known = new Set(candidates.map((candidate) => candidate.player.player_id));
  lineup
    .filter((player) => player.team_id === teamId && !known.has(player.player_id))
    .forEach((player) => candidates.push({ player, suspended: false, suspended_remaining: 0 }));
  return candidates.sort((a, b) => Number(a.player.data_player_dorsal) - Number(b.player.data_player_dorsal));
}

/** Elección actual de cada jugador del equipo (los que entraron en un cambio no se incluyen). */
export function currentChoices(sheet: TeamSheet): Record<string, LineupChoice> {
  const choices: Record<string, LineupChoice> = {};
  sheet.starters.forEach((row) => (choices[row.player.player_id] = "T"));
  sheet.substitutes.forEach((row) => (choices[row.player.player_id] = "S"));
  return choices;
}

/** Jugadores con goles o tarjetas que dejarían de ser titulares (se perderían sus incidencias). */
export function lineupLosses(sheet: TeamSheet, choices: Record<string, LineupChoice>): LineupPlayer[] {
  return sheet.starters
    .filter((row) => (choices[row.player.player_id] ?? "-") !== "T" && hasEvents(row))
    .map((row) => row.player);
}

/**
 * Aplica la alineación elegida a un equipo.
 * Los que entraron en un cambio no se tocan. Quien deja de ser titular pierde sus goles y tarjetas.
 */
export function applyLineup(
  state: SheetState,
  teamId: string,
  choices: Record<string, LineupChoice>,
  candidates: LineupCandidate[]
): SheetState {
  const sheet = buildTeamSheet(teamId, state.lineup, state.events);
  const entered = new Set(sheet.changes.map((row) => row.player.player_id));
  const existing = new Map(
    state.lineup.filter((player) => player.team_id === teamId).map((player) => [player.player_id, player])
  );
  const base = new Map(candidates.map((candidate) => [candidate.player.player_id, candidate.player]));

  const teamRows: LineupPlayer[] = [];
  existing.forEach((player, id) => entered.has(id) && teamRows.push(player));
  Object.entries(choices).forEach(([id, choice]) => {
    if (choice === "-" || entered.has(id)) return;
    const player = existing.get(id) ?? base.get(id);
    if (player) teamRows.push({ ...player, team_id: teamId, data_match_pj: choice === "T" });
  });

  const lost = new Set(
    sheet.starters.filter((row) => (choices[row.player.player_id] ?? "-") !== "T").map((row) => row.player.player_id)
  );
  const events = state.events.filter(
    (event) =>
      !(event.team_id === teamId && lost.has(event.player_id) && event.event_type !== "substitution")
  );

  return {
    lineup: [...state.lineup.filter((player) => player.team_id !== teamId), ...teamRows],
    events,
  };
}

/* ---------- Cambios ---------- */

const optionLabel = (player: { data_player_dorsal: unknown; player_name: string; player_last_name: string }) =>
  `#${player.data_player_dorsal} ${fullName(player)}`;

/** Quién puede salir: los que están en cancha. */
export const substitutionOutOptions = (sheet: TeamSheet): PlayerOption[] =>
  [...sheet.starters, ...sheet.changes]
    .filter(isOnField)
    .map((row) => ({ value: row.player.player_id, label: optionLabel(row.player) }));

/** Quién puede entrar: modo barrio, cualquiera fuera de la planilla; con suplentes, solo los suplentes. */
export function substitutionInOptions(
  sheet: TeamSheet,
  candidates: LineupCandidate[],
  lineup: LineupPlayer[],
  withSubstitutes: boolean
): PlayerOption[] {
  if (withSubstitutes) {
    return sheet.substitutes.map((row) => ({ value: row.player.player_id, label: optionLabel(row.player) }));
  }
  const inSheet = new Set(lineup.map((player) => player.player_id));
  return candidates
    .filter((candidate) => !inSheet.has(candidate.player.player_id))
    .map((candidate) => ({
      value: candidate.player.player_id,
      label: candidate.suspended ? `${optionLabel(candidate.player)} · Sancionado` : optionLabel(candidate.player),
      disabled: candidate.suspended,
    }));
}

export function addSubstitution(
  state: SheetState,
  teamId: string,
  outId: string,
  playerIn: LineupPlayer,
  minute: number | null
): SheetState {
  const playerOut = state.lineup.find((player) => player.player_id === outId && player.team_id === teamId);
  if (!playerOut) return state;
  const inSheet = state.lineup.some((player) => player.player_id === playerIn.player_id);
  const lineup = inSheet ? state.lineup : [...state.lineup, { ...playerIn, team_id: teamId, data_match_pj: false }];
  const event = createEvent(playerOut, "substitution", { player_in_id: playerIn.player_id, event_minute: minute });
  return { lineup, events: [...state.events, event] };
}

/* ---------- Guardar ---------- */

/** Alineación que se envía con PUT /Match/lineup: sin los que entraron en un cambio (de esos se encarga el backend). */
export function lineupForServer(state: SheetState): LineupPlayer[] {
  const entered = new Set(
    state.events
      .filter((event) => event.event_type === "substitution" && event.player_in_id)
      .map((event) => event.player_in_id as string)
  );
  return state.lineup
    .filter((player) => !entered.has(player.player_id))
    .map((player) => ({
      player_id: player.player_id,
      team_id: player.team_id,
      data_player_dorsal: player.data_player_dorsal,
      player_last_name: player.player_last_name,
      player_name: player.player_name,
      data_match_pj: player.data_match_pj,
    }));
}

/** Elige T, S o – para un jugador y devuelve la planilla nueva. */
export function setPlayerChoice(
  state: SheetState,
  teamId: string,
  playerId: string,
  choice: LineupChoice,
  candidates: LineupCandidate[]
): SheetState {
  const choices = { ...currentChoices(buildTeamSheet(teamId, state.lineup, state.events)), [playerId]: choice };
  return applyLineup(state, teamId, choices, candidates);
}

export function buildMatchPayload(
  calendar: MatchCalendar,
  state: SheetState,
  calendarState: number
): oDataMatchComplete {
  const score = computeScore(state.events, calendar.team_local_id, calendar.team_visit_id);
  return {
    oCalendar: {
      ...calendar,
      calendar_goalloc: score.local,
      calendar_goalvis: score.visit,
      calendar_state: calendarState,
    },
    detailsDataMatchPlayer: state.lineup.map((player) => ({
      player_id: player.player_id,
      team_id: player.team_id,
      data_player_dorsal: player.data_player_dorsal,
      player_last_name: player.player_last_name,
      player_name: player.player_name,
      data_match_pj: player.data_match_pj,
    })),
    listMatchDetails: state.events,
  };
}
