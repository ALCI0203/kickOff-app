import * as SecureStore from "expo-secure-store";

import type { Session } from "../interfaces/Auth.interfaces";

const SESSION_KEY = "authSession";

export const sessionStorage = {
  load: async (): Promise<Session | null> => {
    const saved = await SecureStore.getItemAsync(SESSION_KEY);
    if (!saved) return null;
    try {
      return JSON.parse(saved) as Session;
    } catch {
      return null;
    }
  },
  save: (session: Session) => SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session)),
  clear: () => SecureStore.deleteItemAsync(SESSION_KEY),
};
