import endpoints from "../../../config/apiConfig";
import api from "../../../config/axios";
import type { MatchSignature } from "../domain/matchClose";
import type {
  CashPayment,
  MatchClockPayload,
  oCashPayments,
  oDataMatchComplete,
  oDataMatchPlayer,
  oMatchDetails,
  TeamPlayerResponse,
} from "../interfaces/MatchSheet.interfaces";

/** Partido con su alineación, incidencias y deuda de los equipos. */
export const getMatchCompleteService = async (calendarId: string, timeout?: number) => {
  const response = await api.get<oDataMatchComplete>(`${endpoints.apiCalendar}/match-details-complete`, {
    params: { calendar_id: calendarId },
    timeout,
  });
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
  await api.put(`${endpoints.apiMatch}/lineup`, lineup, { params: { calendar_id: calendarId } });
};

/**
 * Incidencias del partido: siempre la lista completa (el backend sincroniza por event_id).
 * Backend: PUT /Match/events?calendar_id=&calendar_state= con la lista (oMatchDetails[]) como cuerpo.
 */
export const putEventsService = async (calendarId: string, calendarState: number, events: oMatchDetails[]) => {
  await api.put(`${endpoints.apiMatch}/events`, events, {
    params: { calendar_id: calendarId, calendar_state: calendarState },
  });
};

/**
 * Horas del partido: siempre las cuatro conocidas hasta ahora (el backend las guarda tal cual).
 * Backend: PUT /Match/clock?calendar_id= con MatchClockPayload.
 */
export const putClockService = async (calendarId: string, clock: MatchClockPayload) => {
  await api.put(`${endpoints.apiMatch}/clock`, clock, { params: { calendar_id: calendarId } });
};

/**
 * Firmas del acta: reemplaza las de ese partido.
 * Backend: PUT /Match/signatures?calendar_id= con MatchSignature[].
 */
export const putSignaturesService = async (calendarId: string, signatures: MatchSignature[]) => {
  await api.put(`${endpoints.apiMatch}/signatures`, signatures, { params: { calendar_id: calendarId } });
};

/**
 * Cierra el acta con la planilla final (el mismo POST /Match que usa la web).
 * forfeit + team_forfeit: el equipo que no se presentó.
 */
export const postCloseService = async (payload: oDataMatchComplete, forfeit: boolean, teamForfeit: string) => {
  await api.post(endpoints.apiMatch, payload, { params: { forfeit, team_forfeit: teamForfeit } });
};

/** Abono a un cargo (el mismo POST /CashPayments que usa Tesorería en la web). */
export const postCashPaymentService = async (payment: oCashPayments) => {
  await api.post(endpoints.apiCashPayments, payment);
};

/** Cola de cobros sin señal (módulo anterior). Ya no se usa: el cobro es en línea con postCashPaymentService. */
export const postCashPaymentsService = async (payments: CashPayment[]) => {
  await api.post(`${endpoints.apiPayments}/save-cash`, payments);
};