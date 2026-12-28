import AsyncStorage from "@react-native-async-storage/async-storage";

import type { StoredMatchSheet } from "./matchSheetRepository";

const keyFor = (calendarId: string) => `match-sheet:${calendarId}`;

/** Planilla de cada partido guardada en el teléfono (funciona sin señal). */
export const matchSheetStorage = {
  load: async (calendarId: string): Promise<StoredMatchSheet | null> => {
    try {
      const saved = await AsyncStorage.getItem(keyFor(calendarId));
      return saved ? (JSON.parse(saved) as StoredMatchSheet) : null;
    } catch {
      return null;
    }
  },
  save: async (sheet: StoredMatchSheet): Promise<void> => {
    try {
      await AsyncStorage.setItem(keyFor(sheet.calendarId), JSON.stringify(sheet));
    } catch {
      // Sin espacio: se sigue con los datos en memoria.
    }
  },
  remove: async (calendarId: string): Promise<void> => {
    try {
      await AsyncStorage.removeItem(keyFor(calendarId));
    } catch {
      // Nada que hacer.
    }
  },
};
