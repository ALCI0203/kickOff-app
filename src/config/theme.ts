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
  neutralSoft: "#eef1ef",
  warningSoft: "#fdebc8",
  warningSurface: "#fffaf0",
  warningBorder: "#f1d39a",
  warningText: "#7a4b00",
} as const;

// Pantallas de acceso: cancha verde, igual que en la web
export const darkColors = {
  background: "#0b6048",
  gradientStart: "#084c38",
  gradientEnd: "#14774f",
  field: "#09503b",
  border: "#7fb09c",
  text: "#ffffff",
  textMuted: "#d5e8df",
  placeholder: "#b9d8ca",
  error: "#ffd2cc",
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const fontSize = { small: 13, body: 16, subtitle: 18, title: 26 } as const;

export const radius = { md: 10, lg: 16 } as const;
