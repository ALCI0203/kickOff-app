export const colors = {
  primary: "#0b7553",
  primarySoft: "#e8f4ee",
  accent: "#d3fa73", // solo sobre fondo oscuro
  background: "#f5f7f6",
  surface: "#ffffff",
  border: "#dde7e0",
  borderSoft: "#e5ece7",
  text: "#16382c",
  textMuted: "#55695e",
  textFaint: "#5f7568",
  success: "#2f9e5e",
  warning: "#d98e04",
  error: "#cf3a3a",
  info: "#2563eb",
} as const;

// Pantallas de acceso: fondo verde oscuro, igual que en la web
export const darkColors = {
  background: "#18392b",
  field: "#122c21",
  border: "#8fb5a2",
  text: "#ffffff",
  textMuted: "#c6ddd1",
  error: "#ffb4ab",
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const fontSize = { small: 13, body: 16, subtitle: 18, title: 26 } as const;

export const radius = { md: 10, lg: 16 } as const;
