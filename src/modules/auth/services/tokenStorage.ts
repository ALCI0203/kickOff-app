import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "authToken";

// Copia en memoria: el interceptor necesita leer el token sin esperar.
let currentToken: string | null = null;

export const tokenStorage = {
  get: () => currentToken,
  load: async () => {
    currentToken = await SecureStore.getItemAsync(TOKEN_KEY);
    return currentToken;
  },
  set: async (token: string) => {
    currentToken = token;
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  clear: async () => {
    currentToken = null;
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

const TOKEN_FIELDS = ["authToken", "accessToken", "access_token", "token"];

/** Acepta el token como texto o dentro de un objeto, sin confundirlo con un mensaje. */
export function extractLoginToken(data: unknown): string | null {
  const candidate =
    typeof data === "object" && data !== null
      ? TOKEN_FIELDS.map((field) => (data as Record<string, unknown>)[field]).find(
          (value) => typeof value === "string",
        )
      : data;
  if (typeof candidate !== "string") return null;
  const token = candidate.replace(/^Bearer\s+/i, "").trim();
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) ? token : null;
}
