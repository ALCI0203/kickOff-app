/**
 * Cierre del acta (lógica pura): observaciones, partido no terminado y firmas.
 */
import type { MatchCalendar, oDataMatchComplete } from "../interfaces/MatchSheet.interfaces";
import { buildMatchPayload, type SheetState } from "./matchSheet";

export type SignatureRole = "referee" | "captain_local" | "captain_visit";

export interface MatchSignature {
  role: SignatureRole;
  signer_name: string;
  refused: boolean;
  refused_reason: string | null;
  /** Trazo de la firma como `d` de un <path> SVG (null si se negó). */
  svg_path: string | null;
  svg_width: number;
  svg_height: number;
  /** ISO UTC. */
  signed_at: string;
}

/** Cómo terminó el partido. */
export type MatchResult = "normal" | "no_show" | "abandoned";

export interface CloseState {
  observations: string;
  result: MatchResult;
  /** Equipo que no se presentó (solo "no_show"). */
  teamForfeit?: string;
  /** Motivo del abandono (solo "abandoned"). */
  abandonReason?: string;
  signatures: Partial<Record<SignatureRole, MatchSignature>>;
  /** Hora en que el vocal cerró el acta (ISO). Desde ahí no se edita en la app. */
  closedAt?: string;
}

export const EMPTY_CLOSE: CloseState = { observations: "", result: "normal", signatures: {} };

export const ROLE_LABELS: Record<SignatureRole, string> = {
  referee: "Árbitro",
  captain_local: "Capitán local",
  captain_visit: "Capitán visitante",
};

/** Firmas que pide el acta según el parámetro (0, 1 o 2). */
export const requiredRoles = (setting: 0 | 1 | 2): SignatureRole[] =>
  setting === 0 ? [] : setting === 1 ? ["referee"] : ["referee", "captain_local", "captain_visit"];

/** Motivo por el que todavía no se puede cerrar (o undefined). */
export function closeBlockReason(close: CloseState, setting: 0 | 1 | 2): string | undefined {
  if (close.result === "no_show" && !close.teamForfeit) return "Elige qué equipo no se presentó.";
  const missing = requiredRoles(setting).filter((role) => !close.signatures[role]);
  if (!missing.length) return undefined;
  return `Falta la firma de: ${missing.map((role) => ROLE_LABELS[role].toLowerCase()).join(", ")}.`;
}

/** Texto final de observaciones (incluye el abandono si lo hubo). */
export function finalObservations(close: CloseState): string {
  const parts = [close.observations.trim()];
  if (close.result === "abandoned") {
    const reason = close.abandonReason?.trim();
    parts.push(`Partido abandonado${reason ? `: ${reason}` : ""}.`);
  }
  return parts.filter(Boolean).join("\n");
}

/** Planilla final para POST /Match (estado 1 = Finalizado). */
export function buildClosePayload(calendar: MatchCalendar, state: SheetState, close: CloseState): oDataMatchComplete {
  const payload = buildMatchPayload(calendar, state, 1);
  return { ...payload, oCalendar: { ...payload.oCalendar, cal_observation: finalObservations(close) } };
}

/** Firmas que se envían (las que existen). */
export const signatureList = (close: CloseState): MatchSignature[] =>
  (["referee", "captain_local", "captain_visit"] as SignatureRole[])
    .map((role) => close.signatures[role])
    .filter((signature): signature is MatchSignature => Boolean(signature));
