import { Theme, ThemeMode } from "@/types/theme";

export type { Theme, ThemeMode };

export const lightTheme: Theme = {
  background: "#FFFFFF",
  surface: "#F5F5F7",
  surface2: "#EBEBF0",
  surfaceElevated: "#FFFFFF",

  text: "#1D1D1F",
  textSecondary: "#6E6E73",
  textMuted: "#8E8E93",

  border: "#E5E7EB",

  accent: "#0071E3",
  accentSoft: "rgba(0, 113, 227, 0.12)",
  heroAccent: "#0071E3",

  today: "#E8F2FF",

  danger: "#FF3B30",
  success: "#34C759",
};

export const darkTheme: Theme = {
  background: "#000000",
  surface: "#1C1C1E",
  surface2: "#2C2C2E",
  surfaceElevated: "#2C2C2E",

  text: "#F5F5F7",
  textSecondary: "#AEAEB2",
  textMuted: "#8E8E93",

  border: "rgba(84, 84, 88, 0.55)",

  accent: "#0A84FF",
  accentSoft: "rgba(10, 132, 255, 0.16)",
  heroAccent: "#0A84FF",

  today: "#142942",

  danger: "#FF453A",
  success: "#30D158",
};
