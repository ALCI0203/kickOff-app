import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { CalendarStage } from "../modules/matches/interfaces/Calendar.interfaces";
import { logout } from "./authSlice";

interface CalendarState {
  status: "idle" | "loading" | "ready" | "error";
  stages: CalendarStage[];
  updatedAt: string | null;
  /** true: se muestran datos guardados porque no hubo conexión */
  offline: boolean;
  error: string | null;
}

const initialState: CalendarState = { status: "idle", stages: [], updatedAt: null, offline: false, error: null };

const calendarSlice = createSlice({
  name: "calendar",
  initialState,
  reducers: {
    loadStarted: (state) => {
      if (state.stages.length === 0) state.status = "loading";
      state.error = null;
    },
    loadSucceeded: (state, action: PayloadAction<{ stages: CalendarStage[]; updatedAt: string; offline: boolean }>) => {
      state.status = "ready";
      state.stages = action.payload.stages;
      state.updatedAt = action.payload.updatedAt;
      state.offline = action.payload.offline;
      state.error = null;
    },
    loadFailed: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
      if (state.stages.length > 0) {
        state.status = "ready";
        state.offline = true;
      } else {
        state.status = "error";
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, () => initialState);
  },
});

export const { loadStarted, loadSucceeded, loadFailed } = calendarSlice.actions;
export default calendarSlice.reducer;
