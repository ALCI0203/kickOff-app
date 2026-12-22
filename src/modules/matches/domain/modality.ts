export type Modality = "LIGA" | "TORNEO" | "GRUPOS";

/** Reconoce la modalidad por su nombre, sin distinguir mayúsculas ni tildes. */
export function getModality(name: string | undefined): Modality | null {
  const normalized = (name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
  if (normalized.includes("TORNEO") || normalized.includes("PLAY")) return "TORNEO";
  if (normalized.includes("GRUPO")) return "GRUPOS";
  if (normalized.includes("LIGA")) return "LIGA";
  return null;
}
