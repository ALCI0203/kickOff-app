import type { CalendarStage } from "../interfaces/Calendar.interfaces";
import { getCalendarService } from "./calendar.service";
import { calendarCache } from "./calendarCache";

export interface CalendarSnapshot {
  stages: CalendarStage[];
  updatedAt: string;
}

/** Contrato que usa la pantalla. Permite cambiar el origen (p. ej. base local) sin tocarla. */
export interface CalendarRepository {
  getCached: (championshipId: string) => Promise<CalendarSnapshot | null>;
  fetchFresh: (championshipId: string) => Promise<CalendarSnapshot>;
}

export const calendarRepository: CalendarRepository = {
  getCached: calendarCache.load,
  fetchFresh: async (championshipId) => {
    const stages = await getCalendarService();
    return calendarCache.save(championshipId, stages);
  },
};
