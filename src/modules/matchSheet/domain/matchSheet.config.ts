/**
 * Ajustes del registro de partido.
 * Mientras no existan los parámetros del campeonato, se usan estos valores.
 * Cuando existan, se leen de los parámetros y se pasan a useMatchSheet.
 */
export interface MatchSheetSettings {
  /** true: alineación con titulares y suplentes (T / S / –). false: modo barrio (T / –). */
  withSubstitutes: boolean;
  /** Titulares por equipo. */
  playersOnField: number;
  /** Titulares mínimos por equipo para pitar el inicio. */
  minimumToStart: number;
  /** Duración de cada tiempo, en minutos. */
  minutesPerHalf: number;
  /** Firmas en el acta: 0 ninguna · 1 solo el árbitro · 2 árbitro y capitanes. */
  signaturesInReport: 0 | 1 | 2;
}

export const DEFAULT_MATCH_SHEET_SETTINGS: MatchSheetSettings = {
  withSubstitutes: false,
  playersOnField: 11,
  minimumToStart: 7,
  minutesPerHalf: 45,
  signaturesInReport: 2,
};

/** Minuto máximo que se acepta al escribir el minuto de una incidencia. */
export const MAX_EVENT_MINUTE = 150;

/** Tope de goles por jugador en el contador (evita errores de clic). */
export const MAX_GOALS_PER_PLAYER = 30;
