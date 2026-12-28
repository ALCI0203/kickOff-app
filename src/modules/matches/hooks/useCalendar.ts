import { useCallback, useEffect, useState } from "react";

import { loadFailed, loadStarted, loadSucceeded } from "../../../store/calendarSlice";
import { useAppDispatch, useAppSelector } from "../../../store";
import { toApiError } from "../../../utils/errorAxios";
import { calendarRepository, type CalendarRepository } from "../services/calendarRepository";

/** Carga el calendario: primero lo guardado (instantáneo y sin señal), luego lo del servidor. */
export function useCalendar(repository: CalendarRepository = calendarRepository) {
  const dispatch = useAppDispatch();
  const championshipId = useAppSelector((state) => state.auth.session?.championshipId);
  const calendar = useAppSelector((state) => state.calendar);
  const [refreshing, setRefreshing] = useState(false);
  /** Actualizando en segundo plano con lo guardado ya visible. */
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(
    async (mode: "initial" | "refresh") => {
      if (!championshipId) return;
      if (mode === "refresh") {
        setRefreshing(true);
      } else {
        dispatch(loadStarted());
        const cached = await repository.getCached(championshipId);
        if (cached) {
          dispatch(loadSucceeded({ ...cached, offline: false }));
          setSyncing(true);
        }
      }
      try {
        const fresh = await repository.fetchFresh(championshipId);
        dispatch(loadSucceeded({ ...fresh, offline: false }));
      } catch (error: unknown) {
        dispatch(loadFailed(toApiError(error).message));
      } finally {
        setRefreshing(false);
        setSyncing(false);
      }
    },
    [championshipId, dispatch, repository],
  );

  useEffect(() => {
    void load("initial");
  }, [load]);

  return {
    ...calendar,
    refreshing,
    syncing,
    refresh: () => load("refresh"),
    retry: () => load("initial"),
  };
}
