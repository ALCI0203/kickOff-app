import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Session } from "../modules/auth/interfaces/Auth.interfaces";

interface AuthState {
  status: "checking" | "authenticated" | "not-authenticated";
  session: Session | null;
}

const initialState: AuthState = { status: "checking", session: null };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    login: (state, action: PayloadAction<Session>) => {
      state.status = "authenticated";
      state.session = action.payload;
    },
    logout: (state) => {
      state.status = "not-authenticated";
      state.session = null;
    },
  },
});

export const { login, logout } = authSlice.actions;
export default authSlice.reducer;
