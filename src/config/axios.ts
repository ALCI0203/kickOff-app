import axios from "axios";

import { tokenStorage } from "../modules/auth/services/tokenStorage";
import { toApiError } from "../utils/errorAxios";

/** Espera larga: el servidor puede tardar cerca de un minuto en despertar. */
const TIMEOUT_MS = 90_000;

const api = axios.create({ timeout: TIMEOUT_MS });

let onUnauthorized: (() => void) | null = null;

/** Se llama cuando el backend rechaza el token guardado. */
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

api.interceptors.request.use((request) => {
  const token = tokenStorage.get();
  if (token && !request.headers.has("Authorization")) {
    request.headers.set("Authorization", `Bearer ${token}`);
  }
  return request;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error);
    // Solo un 401 cierra la sesión; quedarse sin señal no.
    if (apiError.status === 401 && tokenStorage.get()) onUnauthorized?.();
    return Promise.reject(apiError);
  },
);

export default api;
