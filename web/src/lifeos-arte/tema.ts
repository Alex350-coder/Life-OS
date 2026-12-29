// Temas de sala de la estación (puro). Semillas seguidas reciben temas distintos.
import type { RoomTheme } from "../habblaud/art/api";

const tema = (suelo: string, suelo2: string, pared: string, trim: string, pattern: "plain" | "stripes" | "wood_panel" | "brick", accent: string, mesa: string, silla: string): RoomTheme => ({
  carpet: suelo, carpet2: suelo2, wall: { base: pared, trim, pattern }, accent, deskVariant: mesa, chairVariant: silla,
});

const TEMAS: readonly [RoomTheme, ...RoomTheme[]] = [
  tema("#bccbdc", "#afc0d4", "#e8eef5", "#5f8fd0", "plain", "#3f7fd8", "white", "blue"),
  tema("#dccbb4", "#d1bfa6", "#f5eee3", "#d9874f", "stripes", "#ec8a3c", "wood", "black"),
  tema("#b9d3c6", "#acc8ba", "#ebf5f0", "#4fa882", "wood_panel", "#3fae7a", "white", "green"),
  tema("#cac5e0", "#beb8d6", "#f1eff9", "#8f78cf", "plain", "#8d66cf", "white", "gray"),
  tema("#e2c8bf", "#d8bbb0", "#f9f0ec", "#d8705f", "brick", "#e2604f", "dark", "red"),
  tema("#b4d6d6", "#a7cbcb", "#eaf6f6", "#36a9a6", "stripes", "#2fa9a9", "white", "green"),
  tema("#a9b3c3", "#9da8b9", "#e4e9f0", "#e0a63a", "brick", "#f2b53c", "dark", "black"),
  tema("#e0c6d3", "#d5b9c8", "#f9f0f5", "#cf6f9c", "wood_panel", "#e06a9f", "white", "blue"),
];

export function temaDeSala(seed: number): RoomTheme {
  const n = TEMAS.length;
  const t = TEMAS[((Math.floor(seed) % n) + n) % n] ?? TEMAS[0];
  return { ...t, wall: { ...t.wall } };
}
