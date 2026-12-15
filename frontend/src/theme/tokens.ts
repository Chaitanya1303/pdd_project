import { Platform } from "react-native";

export interface ThemePalette {
  bg: string;
  bgSecondary: string;
  darkEmerald: string;
  surface: string;
  surfaceStrong: string;
  tint: string;
  mint: string;
  teal: string;
  lime: string;
  tealDark: string;
  tealTint: string;
  emerald: string;
  dark: string;
  body: string;
  muted: string;
  border: string;
  borderStrong: string;
  borderMint: string;
  amber: string;
  amberTint: string;
  coral: string;
  coralTint: string;
  green: string;
  greenTint: string;
}

export const DARK_PALETTE: ThemePalette = {
  // Spatial Dark Emerald Surfaces
  bg: "#071B19",
  bgSecondary: "#0C2824",
  darkEmerald: "#103D35",
  surface: "rgba(255, 255, 255, 0.075)",
  surfaceStrong: "rgba(12, 40, 36, 0.88)",
  tint: "rgba(255, 255, 255, 0.06)",

  // Brand Accents
  mint: "#A5F3D1",
  teal: "#54DCC0",
  lime: "#D7F5A5",
  tealDark: "#071B19",
  tealTint: "rgba(165, 243, 209, 0.14)",
  emerald: "#54DCC0",

  // Typography
  dark: "#F5FAF7",
  body: "rgba(245, 250, 247, 0.84)",
  muted: "rgba(255, 255, 255, 0.62)",

  // Glass Borders
  border: "rgba(255, 255, 255, 0.14)",
  borderStrong: "rgba(255, 255, 255, 0.26)",
  borderMint: "rgba(165, 243, 209, 0.35)",

  // Semantic Statuses
  amber: "#FCD34D",
  amberTint: "rgba(252, 211, 77, 0.14)",
  coral: "#FCA5A5",
  coralTint: "rgba(252, 165, 165, 0.14)",
  green: "#A5F3D1",
  greenTint: "rgba(165, 243, 209, 0.15)",
};

export const LIGHT_PALETTE: ThemePalette = {
  // Frosted Mint & Warm White Medical Surfaces
  bg: "#EFF7F4",
  bgSecondary: "#FFFFFF",
  darkEmerald: "#DCF1EA",
  surface: "rgba(255, 255, 255, 0.88)",
  surfaceStrong: "rgba(255, 255, 255, 0.96)",
  tint: "rgba(16, 61, 53, 0.05)",

  // Brand Accents (high-contrast emerald/teal on light glass)
  mint: "#0B7A64",
  teal: "#0F766E",
  lime: "#0E5A49",
  tealDark: "#071B19",
  tealTint: "rgba(11, 122, 100, 0.10)",
  emerald: "#0B7A64",

  // Typography
  dark: "#0B2622",
  body: "#1E3F39",
  muted: "#4F6F69",

  // Glass Borders
  border: "rgba(16, 61, 53, 0.14)",
  borderStrong: "rgba(16, 61, 53, 0.28)",
  borderMint: "rgba(11, 122, 100, 0.34)",

  // Semantic Statuses
  amber: "#B45309",
  amberTint: "rgba(245, 158, 11, 0.14)",
  coral: "#B91C1C",
  coralTint: "rgba(239, 68, 68, 0.12)",
  green: "#047857",
  greenTint: "rgba(16, 185, 129, 0.14)",
};

export const C: ThemePalette = DARK_PALETTE;

export const SIGNATURE_GRADIENT =
  "linear-gradient(135deg, #D7F5A5 0%, #8EF0D6 50%, #45CBB5 100%)";

export const Space = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const Fonts = {
  display: Platform.select({
    web: '"Manrope", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    default: undefined,
  }),
  body: Platform.select({
    web: '"Manrope", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    default: undefined,
  }),
};
