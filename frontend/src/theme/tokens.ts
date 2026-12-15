import { Platform } from "react-native";

export const C = {
  // Core surfaces
  bg: "#FAFAF8",
  sidebarBg: "#F4F5F2",
  surface: "#FFFFFF",
  tint: "#F3F4F1",

  // Typography
  dark: "#111827",
  body: "#374151",
  muted: "#6B7280",

  // Brand: Deep Emerald & Soft Mint
  emerald: "#065F46",
  emeraldHover: "#047857",
  emeraldLight: "#0D9488",
  mint: "#D1FAE5",
  mintSoft: "#ECFDF5",

  // Keep aliases for backward compatibility
  teal: "#065F46",
  tealDark: "#064E3B",
  tealTint: "#ECFDF5",

  // Semantic statuses (always paired with icons & text)
  amber: "#B45309",
  amberTint: "#FEF3C7",
  coral: "#B91C1C",
  coralTint: "#FEE2E2",
  green: "#15803D",
  greenTint: "#DCFCE7",

  // Borders
  border: "rgba(17, 24, 39, 0.08)",
  borderStrong: "rgba(17, 24, 39, 0.16)",
};

export const Space = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const Fonts = {
  display: Platform.select({
    web: '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, sans-serif',
    default: undefined,
  }),
  body: Platform.select({
    web: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: undefined,
  }),
};
