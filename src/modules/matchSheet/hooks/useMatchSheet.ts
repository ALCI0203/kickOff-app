import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";

import { toApiError } from "../../../utils/errorAxios";
import { MATCH_STATE } from "../../matches/domain/matchState";
import {
  addLiveCard,
  addLiveGoal,
  addLiveSubstitution,
  currentMinute,
  currentPeriod,
  livePhase,
  removeLiveEvent,
  setLiveMinute,
  type LiveClock,
} from "../domain/liveMatch";
import {
  buildTeamSheet,
  lineupCandidates,
  setPlayerChoice,
  type LineupChoice,
  type SheetState,
} from "../domain/matchSheet";
import { DEFAULT_MATCH_SHEET_SETTINGS, type MatchSheetSettings } from "../domain/matchSheet.config";
import { matchSheetRepository, type StoredMatchSheet, type SyncState } from "../services/matchSheetRepository";

/** Cambio local pendiente de enviar: suma uno al contador. */
const markDraft = (sync: SyncState): SyncState => ({
  ...sync,
  status: "draft",
  message: undefined,
  unsent: (sync.unsent ?? 0) + 1,
});

/**
 * Planilla de un partido: se lee del teléfono, se prepara con señal y todo lo demás
 * (alineación, inicio, incidencias) se guarda primero en el teléfono y luego se envía.
 */
/** Todo lo del teléfono ya está en el servidor: se puede traer lo último sin pisar nada. */
/** La actualización automática no espera más que esto: con señal débil se deja para después. */
const AUTO_REFRESH_TIMEOUT_MS = 15000;

const allSent = (sheet: StoredMatchSheet | null) =>
  Boolean(sheet && sheet.lineupSync.status === "synced" && sheet.eventsSync.status === "synced");

export function useMatchSheet(
  calendarId: string,
  settings: MatchSheetSettings = DEFAULT_MATCH_SHEET_SETTINGS,
  options: { autoRefresh?: boolean } = {},
) {
  const { autoRefresh = false } = options;
  const [sheet, setSheet] = useState<StoredMatchSheet | null>(null);
  const [loading, setLoading] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [sending, setSending] = useState(false);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  /** Deslizar para actualizar (muestra el indicador de la lista). */
  const [refreshing, setRefreshing] = useState(false);
  /** Actualización automática al entrar (muestra solo la barra fina). */
  const [background, setBackground] = useState(false);
  const sheetRef = useRef<StoredMatchSheet | null>(null);
  const sendingRef = useRef(false);

  const commit = useCallback((next: StoredMatchSheet) => {
    sheetRef.current = next;
    setSheet(next);
    void matchSheetRepository.saveLocal(next);
  }, []);

  /**
   * Envía lo pendiente, de a uno y en orden: primero la alineación (solo antes de que el
   * servidor reciba el inicio) y después las incidencias. Si se edita mientras se envía, repite.
   */
  const sync = useCallback(
    async (options: { lineup?: boolean; force?: boolean } = {}) => {
      if (sendingRef.current || !sheetRef.current) return;
      sendingRef.current = true;
      setSending(true);
      try {
        for (let round = 0; round < 3; round += 1) {
          const current = sheetRef.current;
          if (!current) break;
          const started = current.calendar.calendar_state === MATCH_STATE.LIVE;
          const lineupDue =
            current.lineupSync.status === "pending" ||
            (current.lineupSync.status === "error" && (options.force || options.lineup)) ||
            (current.lineupSync.status === "draft" && (options.lineup || started));
          let next = current;
          if (lineupDue) {
            const result = await matchSheetRepository.sendLineup(current);
            const latest = sheetRef.current ?? current;
            next = {
              ...latest,
              lineupSync: latest.lineup !== current.lineup && result.status === "synced" ? markDraft(result) : result,
            };
            // Sin la alineación en el servidor, las incidencias esperan (salvo que la haya rechazado).
            if (next.lineupSync.status === "pending" && next.eventsSync.status === "draft") {
              next = { ...next, eventsSync: { ...next.eventsSync, status: "pending" } };
            }
            commit(next);
            if (next.lineupSync.status === "pending") break;
          }
          const eventsDue =
            next.eventsSync.status === "draft" ||
            next.eventsSync.status === "pending" ||
            (next.eventsSync.status === "error" && options.force);
          if (eventsDue) {
            const sent = next;
            const result = await matchSheetRepository.sendEvents(sent);
            const latest = sheetRef.current ?? sent;
            const editedMeanwhile = latest.events !== sent.events || latest.calendar !== sent.calendar;
            commit({
              ...latest,
              eventsSync:
                editedMeanwhile && result.status === "synced"
                  ? { ...result, status: "draft", unsent: Math.max(1, (latest.eventsSync.unsent ?? 1) - (sent.eventsSync.unsent ?? 0)) }
                  : result,
            });
            if (!(editedMeanwhile && result.status === "synced")) break;
          } else {
            break;
          }
        }
      } finally {
        sendingRef.current = false;
        setSending(false);
      }
    },
    [commit],
  );

  /**
   * Trae lo último del servidor (alineación, incidencias, estado). Si hay algo sin enviar,
   * primero se envía y no se trae nada, para no pisar lo del teléfono.
   */
  const refresh = useCallback(
    async (mode: { silent?: boolean } = {}) => {
      const before = sheetRef.current;
      if (!before) return;
      if (!allSent(before)) {
        if (!mode.silent) await sync({ force: true });
        return;
      }
      if (mode.silent) setBackground(true);
      else setRefreshing(true);
      try {
        const next = await matchSheetRepository.download(calendarId, mode.silent ? AUTO_REFRESH_TIMEOUT_MS : undefined);
        // Si se tocó algo mientras se descargaba, se conserva lo del teléfono.
        if (sheetRef.current === before) {
          commit(next);
          setPrepareError(null);
        }
      } catch (error) {
        if (!mode.silent) {
          const apiError = toApiError(error);
          setPrepareError(apiError.status === null ? "Sin conexión: no se pudo actualizar." : apiError.message);
        }
      } finally {
        setRefreshing(false);
        setBackground(false);
      }
    },
    [calendarId, commit, sync],
  );

  // Al entrar a la pantalla: lee lo guardado y, si quedó algo sin señal, lo reintenta.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void (async () => {
        const saved = await matchSheetRepository.getLocal(calendarId);
        if (!active) return;
        sheetRef.current = saved;
        setSheet(saved);
        setLoading(false);
        if (saved && (saved.lineupSync.status === "pending" || saved.eventsSync.status !== "synced")) {
          void sync();
        } else if (autoRefresh && allSent(saved)) {
          void refresh({ silent: true });
        }
      })();
      return () => {
        active = false;
      };
    }, [calendarId, sync, refresh, autoRefresh]),
  );

  const prepare = useCallback(async () => {
    setPreparing(true);
    setPrepareError(null);
    try {
      const next = await matchSheetRepository.prepare(calendarId);
      sheetRef.current = next;
      setSheet(next);
    } catch (error) {
      const apiError = toApiError(error);
      setPrepareError(
        apiError.status === null ? "Sin conexión. Necesitas señal para descargar los jugadores." : apiError.message,
      );
    } finally {
      setPreparing(false);
    }
  }, [calendarId]);

  const calendar = sheet?.calendar;
  const state = useMemo<SheetState>(() => ({ lineup: sheet?.lineup ?? [], events: sheet?.events ?? [] }), [sheet]);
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

  /* ---------- Alineación ---------- */

  /** Marca T, S o – a un jugador. Se guarda al instante en el teléfono; no se envía. */
  const setChoice = useCallback(
    (teamId: string, playerId: string, choice: LineupChoice) => {
      const current = sheetRef.current;
      if (!current) return;
      const list = lineupCandidates(teamId, current.roster[teamId] ?? [], current.lineup);
      const next = setPlayerChoice(current, teamId, playerId, choice, list);
      commit({ ...current, lineup: next.lineup, events: next.events, lineupSync: markDraft(current.lineupSync) });
    },
    [commit],
  );

  const sendLineup = useCallback(() => sync({ lineup: true }), [sync]);
  /** Botón "Reintentar": vuelve a enviar todo lo pendiente, también lo que quedó con error. */
  const retry = useCallback(() => sync({ force: true }), [sync]);

  /* ---------- En vivo ---------- */

  const updateLive = useCallback(
    (live: LiveClock) => {
      const current = sheetRef.current;
      if (current) commit({ ...current, live });
    },
    [commit],
  );

  /** Pita el inicio: el partido pasa a En juego y se envía (con la alineación si faltaba). */
  const startMatch = useCallback(() => {
    const current = sheetRef.current;
    if (!current) return;
    commit({
      ...current,
      calendar: { ...current.calendar, calendar_state: MATCH_STATE.LIVE },
      live: {
        startedAt: new Date().toISOString(),
        startersAtStart: current.lineup.filter((player) => player.data_match_pj).map((player) => player.player_id),
      },
      eventsSync: markDraft(current.eventsSync),
    });
    void sync();
  }, [commit, sync]);

  const endFirstHalf = useCallback(() => {
    const live = sheetRef.current?.live;
    if (live) updateLive({ ...live, halfTimeAt: new Date().toISOString() });
  }, [updateLive]);

  const startSecondHalf = useCallback(() => {
    const live = sheetRef.current?.live;
    if (live) updateLive({ ...live, secondHalfAt: new Date().toISOString() });
  }, [updateLive]);

  const endMatch = useCallback(() => {
    const live = sheetRef.current?.live;
    if (live) updateLive({ ...live, endedAt: new Date().toISOString() });
  }, [updateLive]);

  /** Aplica un cambio en las incidencias, lo guarda en el teléfono y lo envía. */
  const changeEvents = useCallback(
    (update: (current: SheetState) => SheetState) => {
      const current = sheetRef.current;
      if (!current) return;
      const next = update(current);
      if (next.events === current.events && next.lineup === current.lineup) return;
      commit({ ...current, lineup: next.lineup, events: next.events, eventsSync: markDraft(current.eventsSync) });
      void sync();
    },
    [commit, sync],
  );

  const now = () => Date.now();
  const minuteNow = useCallback(
    () => currentMinute(sheetRef.current?.live, now(), settings.minutesPerHalf),
    [settings.minutesPerHalf],
  );
  const periodNow = () => currentPeriod(livePhase(sheetRef.current?.live));

  const addGoal = useCallback(
    (playerId: string, minute: number) => changeEvents((current) => addLiveGoal(current, playerId, minute, periodNow())),
    [changeEvents],
  );

  /** Devuelve true si el jugador quedó expulsado (segunda amarilla o roja). */
  const addCard = useCallback(
    (playerId: string, kind: "yellow" | "red", minute: number) => {
      let expelled = false;
      changeEvents((current) => {
        const result = addLiveCard(current, playerId, kind, minute, periodNow());
        expelled = result.expelled;
        return result.state;
      });
      return expelled;
    },
    [changeEvents],
  );

  const addSubstitution = useCallback(
    (teamId: string, outId: string, inId: string, minute: number) => {
      const current = sheetRef.current;
      if (!current) return;
      const playerIn =
        current.lineup.find((player) => player.player_id === inId) ??
        lineupCandidates(teamId, current.roster[teamId] ?? [], current.lineup).find(
          (candidate) => candidate.player.player_id === inId,
        )?.player;
      if (!playerIn) return;
      changeEvents((state) => addLiveSubstitution(state, teamId, outId, playerIn, minute, periodNow()));
    },
    [changeEvents],
  );

  const removeEvent = useCallback(
    (eventId: string) => changeEvents((current) => removeLiveEvent(current, eventId, settings.withSubstitutes)),
    [changeEvents, settings.withSubstitutes],
  );

  const setEventMinute = useCallback(
    (eventId: string, minute: number) => changeEvents((current) => setLiveMinute(current, eventId, minute)),
    [changeEvents],
  );

  const status = calendar?.calendar_state;

  return {
    settings,
    sheet,
    calendar,
    state,
    local,
    visit,
    loading,
    preparing,
    sending,
    prepareError,
    /** La alineación se arma antes de pitar el inicio. */
    editable: status === MATCH_STATE.SCHEDULED,
    /** Con el partido en juego, la alineación solo permite sumar jugadores que llegaron. */
    completing: status === MATCH_STATE.LIVE,
    /** Se registran incidencias mientras el partido está En juego (hasta cerrar el acta). */
    isLive: status === MATCH_STATE.LIVE,
    phase: livePhase(sheet?.live),
    prepare,
    refresh,
    refreshing,
    /** Actualizando en segundo plano (barra fina arriba). */
    updating: background || refreshing,
    candidates,
    setChoice,
    sendLineup,
    sync,
    retry,
    startMatch,
    endFirstHalf,
    startSecondHalf,
    endMatch,
    minuteNow,
    addGoal,
    addCard,
    addSubstitution,
    removeEvent,
    setEventMinute,
  };
}

export type MatchSheetHook = ReturnType<typeof useMatchSheet>;