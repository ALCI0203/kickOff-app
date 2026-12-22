import type { CalendarFullDetails, CalendarStage, CalendarStageModality } from "../interfaces/Calendar.interfaces";
import { isPending } from "./matchState";
import type { Modality } from "./modality";

/** Una jornada (o ronda de play off) de un grupo. */
export interface Round {
  key: string;
  number: number;
  group: string;
  title: string;
  matches: CalendarFullDetails[];
  pending: number;
}

const KNOCKOUT_NAMES: Record<number, string> = {
  1: "Final",
  2: "Semifinal",
  4: "Cuartos de final",
  8: "Octavos de final",
};

function roundTitle(number: number, matchCount: number, modality: Modality | null) {
  if (modality === "TORNEO") return KNOCKOUT_NAMES[matchCount] ?? `Ronda ${number}`;
  return `Jornada ${number}`;
}

export function buildRounds(serie: CalendarStageModality | undefined, modality: Modality | null): Round[] {
  const rounds: Round[] = [];

  for (const block of serie?.listCalendarFull ?? []) {
    const byGroup = new Map<string, CalendarFullDetails[]>();
    for (const match of block.listCalendarDetails ?? []) {
      const group = (match.calendar_group ?? "").trim();
      byGroup.set(group, [...(byGroup.get(group) ?? []), match]);
    }
    byGroup.forEach((matches, group) =>
      rounds.push({
        key: `${group}|${block.jornada}`,
        number: block.jornada,
        group,
        title: roundTitle(block.jornada, matches.length, modality),
        matches,
        pending: matches.filter(isPending).length,
      }),
    );
  }

  return rounds.sort((a, b) => a.group.localeCompare(b.group) || a.number - b.number);
}

export const getGroups = (rounds: Round[]) => [...new Set(rounds.map((round) => round.group).filter(Boolean))].sort();

const stageHasPending = (stage: CalendarStage) =>
  stage.listCalendarFull.some((serie) =>
    serie.listCalendarFull.some((block) => block.listCalendarDetails.some(isPending)),
  );

/** La fase con partidos por jugar; si ya terminó todo, la última. Igual que la web. */
export const pickDefaultStage = (stages: CalendarStage[]) => stages.find(stageHasPending) ?? stages.at(-1);

/** La jornada activa del campeonato si aún tiene pendientes; si no, la primera pendiente; si no, la última. */
export const pickDefaultRound = (rounds: Round[], activeDay: number | undefined) =>
  rounds.find((round) => round.number === activeDay && round.pending > 0) ??
  rounds.find((round) => round.pending > 0) ??
  rounds.at(-1);

export function findMatchById(stages: CalendarStage[], calendarId: string) {
  for (const stage of stages) {
    for (const serie of stage.listCalendarFull) {
      for (const block of serie.listCalendarFull) {
        const match = block.listCalendarDetails.find((item) => item.calendar_id === calendarId);
        if (match) return { match, serie, round: block.jornada };
      }
    }
  }
  return null;
}
