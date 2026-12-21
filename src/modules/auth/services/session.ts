import { store } from "../../../store";
import { login, logout } from "../../../store/authSlice";
import type { ChampionshipSelection, oAuth, oAuthIn, Session } from "../interfaces/Auth.interfaces";
import { loginService, logoutService, verifyTokenService } from "./auth.services";
import { sessionStorage } from "./sessionStorage";
import { tokenStorage } from "./tokenStorage";

type SelectionNames = Pick<Session, "leagueName" | "categoryName" | "championshipName">;

const buildSession = (auth: oAuth, names: SelectionNames): Session => ({
  userId: auth.user_id,
  fullName: `${auth.firstName ?? ""} ${auth.lastName ?? ""}`.trim(),
  championshipId: auth.championship_id,
  championshipDay: auth.championship_day,
  championshipStage: auth.championship_stage,
  leagueName: names.leagueName,
  categoryName: names.categoryName,
  championshipName: names.championshipName,
});

/** Borra la sesión del teléfono y vuelve al login. */
export async function clearSession() {
  store.dispatch(logout());
  await Promise.all([tokenStorage.clear(), sessionStorage.clear()]);
}

export async function signIn(credentials: oAuthIn, selection: ChampionshipSelection) {
  const token = await loginService(selection.championship.key, credentials);
  try {
    await tokenStorage.set(token);
    const auth = await verifyTokenService();
    if (!auth.championship_id) throw new Error("La sesión no tiene un campeonato activo.");
    const session = buildSession(auth, {
      leagueName: selection.league.label,
      categoryName: selection.category.label,
      championshipName: selection.championship.label,
    });
    await sessionStorage.save(session);
    store.dispatch(login(session));
  } catch (error: unknown) {
    await clearSession();
    throw error;
  }
}

export async function signOut() {
  const token = tokenStorage.get();
  await clearSession();
  // Sin conexión igual se cierra en el teléfono.
  if (token) logoutService(token).catch(() => undefined);
}

/** Al abrir la app: entra con lo guardado y luego confirma con el servidor. */
export async function restoreSession() {
  let token: string | null = null;
  let saved: Session | null = null;
  try {
    [token, saved] = await Promise.all([tokenStorage.load(), sessionStorage.load()]);
  } catch {
    // Almacenamiento ilegible: se pide entrar de nuevo.
  }
  if (!token || !saved) {
    await clearSession();
    return;
  }

  store.dispatch(login(saved));

  try {
    const auth = await verifyTokenService();
    if (tokenStorage.get() !== token) return; // cerró sesión mientras se consultaba
    if (!auth.championship_id) {
      await clearSession();
      return;
    }
    const session = buildSession(auth, saved);
    await sessionStorage.save(session);
    store.dispatch(login(session));
  } catch {
    // 401: lo atiende el interceptor. Sin señal: se sigue con lo guardado.
  }
}
