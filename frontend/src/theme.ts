// Design tokens for RuralSalon - Editorial Mobile LIGHT
export const colors = {
  surface: "#FAFAF8",
  onSurface: "#1A1D1A",
  surfaceSecondary: "#F1F3EE",
  onSurfaceSecondary: "#2C332D",
  surfaceTertiary: "#E5E8E0",
  surfaceInverse: "#1C241E",
  onSurfaceInverse: "#FFFFFF",
  brand: "#2A5741",
  brandSecondary: "#4A7A61",
  brandTertiary: "#E0E8E3",
  onBrand: "#FFFFFF",
  success: "#2D6646",
  warning: "#B27A24",
  error: "#9E3636",
  info: "#4A6E7A",
  border: "#E5E8E0",
  borderStrong: "#B8C2B9",
  muted: "#6B7268",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 0,
  md: 6,
  lg: 12,
  pill: 999,
};

// Use system serif fallback (Georgia iOS/Android) since we don't bundle Google Fonts
export const fonts = {
  serif: "Georgia",
  sans: "System",
};

export const type = {
  h1: { fontFamily: fonts.serif, fontSize: 32, fontWeight: "600" as const, color: colors.onSurface },
  h2: { fontFamily: fonts.serif, fontSize: 24, fontWeight: "600" as const, color: colors.onSurface },
  h3: { fontFamily: fonts.serif, fontSize: 20, fontWeight: "600" as const, color: colors.onSurface },
  body: { fontFamily: fonts.sans, fontSize: 14, color: colors.onSurface },
  bodyLg: { fontFamily: fonts.sans, fontSize: 16, color: colors.onSurface },
  label: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted, textTransform: "uppercase" as const, letterSpacing: 1 },
  caption: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted },
};
