import endpoints from "../../../config/apiConfig";
import api from "../../../config/axios";
import type {
  oDataMatchComplete,
  oDataMatchPlayer,
  oMatchDetails,
  TeamPlayerResponse,
} from "../interfaces/MatchSheet.interfaces";

/** Partido con su alineación e incidencias. */
export const getMatchCompleteService = async (calendarId: string, timeout?: number) => {
  console.log(calendarId)
  const response = await api.get<oDataMatchComplete>(`${endpoints.apiCalendar}/match-details-complete`, {
    params: { calendar_id: calendarId },
    timeout,
  });
  console.log('bbbbbbbbbbbb')
  console.log(response.data)
  return response.data;
};

/** Plantilla completa de un equipo (con sanciones). */
export const getTeamPlayersService = async (teamId: string, timeout?: number) => {
  const response = await api.get<TeamPlayerResponse[]>(`${endpoints.apiPlayer}/list-all-player`, {
    params: { team_id: teamId },
    timeout,
  });
  return Array.isArray(response.data) ? response.data : [];
};

/**
 * Alineación de los dos equipos. Reemplaza la anterior (se puede repetir sin duplicar).
 * Backend: PUT /Match/lineup?calendar_id= con oDataMatchPlayer[]. Si la ruta cambia, ajústala aquí.
 */
export const putLineupService = async (calendarId: string, lineup: oDataMatchPlayer[]) => {
  console.log(lineup.length)
  await api.put(`${endpoints.apiMatch}/lineup`, lineup, { params: { calendar_id: calendarId } });
};

/**
 * Incidencias del partido: siempre la lista completa (el backend sincroniza por event_id).
 * Backend: PUT /Match/events?calendar_id=&calendar_state= con la lista (oMatchDetails[]) como cuerpo.
 * Si cambia, ajústalo aquí.
 */
export const putEventsService = async (calendarId: string, calendarState: number, events: oMatchDetails[]) => {
  console.log(events)
  await api.put(`${endpoints.apiMatch}/events`, events, {
    params: { calendar_id: calendarId, calendar_state: calendarState },
  });
};