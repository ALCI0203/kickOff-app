import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CalendarStage } from "../interfaces/Calendar.interfaces";

export interface CachedCalendar {
  stages: CalendarStage[];
  updatedAt: string;
}

const keyFor = (championshipId: string) => `calendar:${championshipId}`;

/** Última copia descargada, para abrir la pantalla sin señal. */
export const calendarCache = {
  load: async (championshipId: string): Promise<CachedCalendar | null> => {
    try {
      const saved = await AsyncStorage.getItem(keyFor(championshipId));
      return saved ? (JSON.parse(saved) as CachedCalendar) : null;
    } catch {
      return null;
    }
  },
  save: async (championshipId: string, stages: CalendarStage[]): Promise<CachedCalendar> => {
    const cached = { stages, updatedAt: new Date().toISOString() };
    try {
      await AsyncStorage.setItem(keyFor(championshipId), JSON.stringify(cached));
    } catch {
      // Sin espacio o almacenamiento no disponible: se sigue con los datos en memoria.
    }
    return cached;
  },
};
