import { colors } from "../../../../config/theme";

/**
 * Color de cada lado en el partido en vivo: el local con el verde de la app y la visita
 * con un azul petróleo (no se confunde con las tarjetas amarillas o rojas).
 */
export const TEAM_TONES = {
  local: { main: colors.primary, soft: colors.primarySoft, text: "#0b5a40", onDark: "#7fd8b0" },
  visit: { main: "#1d5a8e", soft: "#e6eef6", text: "#0c3f69", onDark: "#8fbbe6" },
} as const;

export type TeamSide = keyof typeof TEAM_TONES;
