import { useMemo, useState } from "react";

import type { CalendarStage } from "../interfaces/Calendar.interfaces";
import { getModality } from "../domain/modality";
import { buildRounds, getGroups, pickDefaultRound, pickDefaultStage } from "../domain/rounds";

interface Choices {
  stage?: number;
  serie?: string;
  group?: string;
  round?: string;
}

/**
 * Fase → serie → grupo → jornada. Lo que el usuario no eligió toma un valor útil:
 * la fase con pendientes, la primera serie y grupo, y la jornada activa.
 */
export function useCalendarSelection(data: CalendarStage[], activeDay: number | undefined) {
  const [choices, setChoices] = useState<Choices>({});

  const stages = useMemo(() => [...data].sort((a, b) => a.calendar_stage - b.calendar_stage), [data]);
  const stage = stages.find((item) => item.calendar_stage === choices.stage) ?? pickDefaultStage(stages);

  const series = stage?.listCalendarFull ?? [];
  const serie = series.find((item) => item.stage_category_id === choices.serie) ?? series[0];
  const modality = getModality(serie?.modality_name);

  const allRounds = useMemo(() => buildRounds(serie, modality), [serie, modality]);
  const groups = useMemo(() => getGroups(allRounds), [allRounds]);
  const group = choices.group && groups.includes(choices.group) ? choices.group : (groups[0] ?? "");
  const rounds = useMemo(
    () => (groups.length > 0 ? allRounds.filter((item) => item.group === group) : allRounds),
    [allRounds, groups, group],
  );

  const defaultRound = pickDefaultRound(rounds, activeDay);
  const round = rounds.find((item) => item.key === choices.round) ?? defaultRound;
  const index = round ? rounds.indexOf(round) : -1;

  const goTo = (offset: number) => {
    const target = rounds[index + offset];
    if (target) setChoices((current) => ({ ...current, round: target.key }));
  };

  return {
    stages,
    stage,
    series,
    serie,
    modality,
    groups,
    group,
    round,
    isCurrentRound: !!round && round.key === defaultRound?.key,
    hasPrevious: index > 0,
    hasNext: index >= 0 && index < rounds.length - 1,
    goPrevious: () => goTo(-1),
    goNext: () => goTo(1),
    goToCurrent: () => setChoices((current) => ({ ...current, round: undefined })),
    selectStage: (value: number) => setChoices({ stage: value }),
    selectSerie: (value: string) => setChoices((current) => ({ stage: current.stage, serie: value })),
    selectGroup: (value: string) => setChoices((current) => ({ ...current, group: value, round: undefined })),
  };
}
