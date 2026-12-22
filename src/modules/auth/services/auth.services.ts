import endpoints from "../../../config/apiConfig";
import api from "../../../config/axios";
import type { oAuth, oAuthIn, oListInit } from "../interfaces/Auth.interfaces";
import { extractLoginToken } from "./tokenStorage";

export const getListLeagueService = async (credentials: oAuthIn) => {
  console.log(credentials)
  const response = await api.post<oListInit[]>(`${endpoints.apiAuth}/auth-in`, credentials);
  return response.data;
};

/** Entra al campeonato y devuelve el token. */
export const loginService = async (championshipId: string, credentials: oAuthIn) => {
  const response = await api.post<unknown>(`${endpoints.apiAuth}/auth-end`, credentials, {
    params: { championship_id: championshipId },
  });
  const token = extractLoginToken(response.data);
  if (!token) throw new Error("El servidor aceptó el ingreso, pero no devolvió el token.");
  return token;
};

export const verifyTokenService = async () => {
  const response = await api.get<oAuth>(endpoints.apiAuth);
  return response.data;
};

export const logoutService = (token: string) =>
  api.post(`${endpoints.apiAuth}/logout`, null, { headers: { Authorization: `Bearer ${token}` } });
