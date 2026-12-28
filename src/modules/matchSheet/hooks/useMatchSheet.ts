import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";

import { toApiError } from "../../../utils/errorAxios";
import { MATCH_STATE } from "../../matches/domain/matchState";
import {
  buildTeamSheet,
  lineupCandidates,
  setPlayerChoice,
  type LineupChoice,
} from "../domain/matchSheet";
import { DEFAULT_MATCH_SHEET_SETTINGS, type MatchSheetSettings } from "../domain/matchSheet.config";
import { matchSheetRepository, type StoredMatchSheet } from "../services/matchSheetRepository";

/** Planilla de un partido: se lee del teléfono, se prepara con señal y la alineación se edita sin señal. */
export function useMatchSheet(calendarId: string, settings: MatchSheetSettings = DEFAULT_MATCH_SHEET_SETTINGS) {
  const [sheet, setSheet] = useState<StoredMatchSheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  const sheetRef = useRef<StoredMatchSheet | null>(null);
  const sendingRef = useRef(false);

  const commit = useCallback((next: StoredMatchSheet) => {
    sheetRef.current = next;
    setSheet(next);
    void matchSheetRepository.saveLocal(next);
  }, []);

  const sendLineup = useCallback(async () => {
    const current = sheetRef.current;
    if (!current || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    const result = await matchSheetRepository.sendLineup(current);
    const latest = sheetRef.current ?? current;
    // Si se editó mientras se enviaba, lo nuevo queda como cambio pendiente.
    const editedMeanwhile = latest.lineup !== current.lineup;
    commit({
      ...latest,
      lineupSync: editedMeanwhile && result.status === "synced" ? { ...result, status: "draft" } : result,
    });
    sendingRef.current = false;
    setSending(false);
  }, [commit]);

  // Al entrar a la pantalla: lee lo guardado y, si quedó un envío sin señal, lo reintenta.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const saved = await matchSheetRepository.getLocal(calendarId);
        if (!active) return;
        sheetRef.current = saved;
        setSheet(saved);
        setLoading(false);
        if (saved?.lineupSync.status === "pending") void sendLineup();
      })();
      return () => {
        active = false;
      };
    }, [calendarId, sendLineup]),
  );

  const prepare = useCallback(async () => {
    setPreparing(true);
    setPrepareError(null);
    try {
      console.log("aaaaaaaaaaaaa")
      const next = await matchSheetRepository.prepare(calendarId);
      sheetRef.current = next;
      setSheet(next);
    } catch (error) {
      const apiError = toApiError(error);
      setPrepareError(
        apiError.status === null
          ? "Sin conexión. Necesitas señal para descargar los jugadores."
          : apiError.message,
      );
    } finally {
      setPreparing(false);
    }
  }, [calendarId]);

  const calendar = sheet?.calendar;
  const state = useMemo(() => ({ lineup: sheet?.lineup ?? [], events: sheet?.events ?? [] }), [sheet]);
  const local = useMemo(
    () => (calendar ? buildTeamSheet(calendar.team_local_id, state.lineup, state.events) : undefined),
    [calendar, state],
  );
  const visit = useMemo(
    () => (calendar ? buildTeamSheet(calendar.team_visit_id, state.lineup, state.events) : undefined),
    [calendar, state],
  );

  const candidates = useCallback(
    (teamId: string) => lineupCandidates(teamId, sheet?.roster[teamId] ?? [], state.lineup),
    [sheet, state],
  );

  /** Marca T, S o – a un jugador. Se guarda al instante en el teléfono; no se envía. */
  const setChoice = useCallback(
    (teamId: string, playerId: string, choice: LineupChoice) => {
      const current = sheetRef.current;
      if (!current) return;
      const list = lineupCandidates(teamId, current.roster[teamId] ?? [], current.lineup);
      const next = setPlayerChoice(current, teamId, playerId, choice, list);
      commit({ ...current, lineup: next.lineup, events: next.events, lineupSync: { ...current.lineupSync, status: "draft", message: undefined } });
    },
    [commit],
  );

  /** La alineación solo se edita antes de pitar el inicio. */
  const editable = calendar?.calendar_state === MATCH_STATE.SCHEDULED;

  return {
    settings,
    sheet,
    calendar,
    local,
    visit,
    loading,
    preparing,
    sending,
    prepareError,
    editable,
    prepare,
    candidates,
    setChoice,
    sendLineup,
  };
}

export type MatchSheetHook = ReturnType<typeof useMatchSheet>;
