import api from "../../../config/axios";
import endpoints from "../../../config/apiConfig";
import type { CalendarStage } from "../interfaces/Calendar.interfaces";

/** Calendario del campeonato de la sesión. */
export const getCalendarService = async () => {
  const response = await api.get<CalendarStage[]>(endpoints.apiCalendar);
  return Array.isArray(response.data) ? response.data : [];
};
