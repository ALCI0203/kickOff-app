import { isAxiosError } from "axios";

export class ApiError extends Error {
  /** null = no hubo respuesta (sin conexión o servidor caído) */
  readonly status: number | null;

  constructor(status: number | null, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const normalizeMessage = (data: unknown): string => {
  if (typeof data === "string") return data.trim();
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data === "object" && data !== null) {
    const { message, title, errors } = data as { message?: unknown; title?: unknown; errors?: unknown };
    if (typeof message === "string") return message;
    // ASP.NET (400 de validación): { title, errors: { campo: ["mensaje"] } }
    if (errors && typeof errors === "object") {
      const details = Object.entries(errors as Record<string, unknown>)
        .map(([field, list]) => `${field || "datos"}: ${Array.isArray(list) ? list.join(" ") : String(list)}`)
        .join(" · ");
      if (details) return `Datos no válidos (${details})`;
    }
    if (typeof title === "string") return title;
  }
  return "";
};

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;
  if (!isAxiosError(error)) {
    return new ApiError(null, error instanceof Error ? error.message : "Error inesperado.");
  }
  if (!error.response) {
    return new ApiError(null, "No se pudo conectar con el servidor. Revisa tu conexión.");
  }

  const { status, data } = error.response;
  if (status >= 500) return new ApiError(status, "El servidor tuvo un problema. Inténtalo de nuevo.");
  if (status === 401) return new ApiError(status, "No tiene acceso.");
  return new ApiError(status, normalizeMessage(data) || `No se pudo completar (error ${status}).`);
};