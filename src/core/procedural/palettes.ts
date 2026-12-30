import type { AtmosphereMood, WorldEnvironment } from "@/core/schema";

export interface RealmPalette {
  readonly id: string;
  readonly mood: AtmosphereMood;
  readonly backgroundColor: string;
  readonly fogColor: string;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly ambientIntensity: number;
  readonly keyLightColor: string;
  readonly keyLightIntensity: number;
  readonly rimLightColor: string;
  readonly rimLightIntensity: number;
  readonly hemiSkyColor: string;
  readonly hemiGroundColor: string;
  readonly hemiIntensity: number;
  readonly primaryAccent: string;
  readonly secondaryAccent: string;
  readonly particleColor: string;
  readonly materialSwatches: readonly string[];
}

export const ENVIRONMENT_PALETTES: Readonly<Record<AtmosphereMood, RealmPalette>> = {
  dawn: {
    id: "dawn",
    mood: "dawn",
    backgroundColor: "#1d2233",
    fogColor: "#332f48",
    fogNear: 24,
    fogFar: 115,
    ambientIntensity: 0.5,
    keyLightColor: "#ffd2a6",
    keyLightIntensity: 2.1,
    rimLightColor: "#9cc3f5",
    rimLightIntensity: 0.9,
    hemiSkyColor: "#d9b8c4",
    hemiGroundColor: "#25293d",
    hemiIntensity: 0.65,
    primaryAccent: "#f59e0b",
    secondaryAccent: "#7dd3fc",
    particleColor: "#fde6c4",
    materialSwatches: ["#d6cec2", "#a5b4cf", "#c79f77", "#6f7d99", "#e5c59e"],
  },
  daylight: {
    id: "daylight",
    mood: "daylight",
    backgroundColor: "#d3e2ef",
    fogColor: "#cddce9",
    fogNear: 30,
    fogFar: 140,
    ambientIntensity: 0.65,
    keyLightColor: "#fff8ec",
    keyLightIntensity: 2.4,
    rimLightColor: "#a8ccef",
    rimLightIntensity: 0.7,
    hemiSkyColor: "#eef6ff",
    hemiGroundColor: "#8c968c",
    hemiIntensity: 0.8,
    primaryAccent: "#0284c7",
    secondaryAccent: "#0f766e",
    particleColor: "#ffffff",
    materialSwatches: ["#e2e8f0", "#cbd5e1", "#94a3b8", "#64748b", "#d6c7b2"],
  },
  dusk: {
    id: "dusk",
    mood: "dusk",
    backgroundColor: "#0e1525",
    fogColor: "#192238",
    fogNear: 26,
    fogFar: 118,
    ambientIntensity: 0.48,
    keyLightColor: "#ffd7aa",
    keyLightIntensity: 2.4,
    rimLightColor: "#7ec8e3",
    rimLightIntensity: 1.05,
    hemiSkyColor: "#5c769e",
    hemiGroundColor: "#1a202c",
    hemiIntensity: 0.62,
    primaryAccent: "#d4a373",
    secondaryAccent: "#7dd3fc",
    particleColor: "#e6edf7",
    materialSwatches: ["#cfd6e0", "#8e99ad", "#b9a188", "#48556a", "#5f85a3"],
  },
  night: {
    id: "night",
    mood: "night",
    backgroundColor: "#080d18",
    fogColor: "#10192b",
    fogNear: 22,
    fogFar: 105,
    ambientIntensity: 0.36,
    keyLightColor: "#a9c7f0",
    keyLightIntensity: 1.65,
    rimLightColor: "#6fb3d2",
    rimLightIntensity: 0.9,
    hemiSkyColor: "#334769",
    hemiGroundColor: "#0f141e",
    hemiIntensity: 0.45,
    primaryAccent: "#60a5fa",
    secondaryAccent: "#94a3b8",
    particleColor: "#c8daf7",
    materialSwatches: ["#64748b", "#94a3b8", "#475569", "#a3b5cc", "#3b4c66"],
  },
  cosmic: {
    id: "cosmic",
    mood: "cosmic",
    backgroundColor: "#050812",
    fogColor: "#090f21",
    fogNear: 48,
    fogFar: 210,
    ambientIntensity: 0.28,
    keyLightColor: "#fff1d0",
    keyLightIntensity: 2.8,
    rimLightColor: "#7da8e6",
    rimLightIntensity: 0.75,
    hemiSkyColor: "#253459",
    hemiGroundColor: "#060812",
    hemiIntensity: 0.32,
    primaryAccent: "#60a5fa",
    secondaryAccent: "#f59e0b",
    particleColor: "#e4ecff",
    materialSwatches: ["#9aa3b2", "#d9b98b", "#4e89ae", "#b86b4b", "#d8cba8", "#89b0c9"],
  },
  mist: {
    id: "mist",
    mood: "mist",
    backgroundColor: "#0e292e",
    fogColor: "#163e45",
    fogNear: 20,
    fogFar: 88,
    ambientIntensity: 0.62,
    keyLightColor: "#e8fbf8",
    keyLightIntensity: 1.9,
    rimLightColor: "#7de2d1",
    rimLightIntensity: 1.15,
    hemiSkyColor: "#8bd9d3",
    hemiGroundColor: "#0d2529",
    hemiIntensity: 0.75,
    primaryAccent: "#2dd4bf",
    secondaryAccent: "#f4a261",
    particleColor: "#bcece7",
    materialSwatches: ["#4aa6a0", "#7ad3c8", "#e8a87c", "#95b8d1", "#d9edea", "#5f8c8f"],
  },
};

export function paletteToEnvironment(
  palette: RealmPalette,
  overrides: Partial<WorldEnvironment> = {},
): WorldEnvironment {
  return {
    mood: overrides.mood ?? palette.mood,
    backgroundColor: overrides.backgroundColor ?? palette.backgroundColor,
    fogColor: overrides.fogColor ?? palette.fogColor,
    fogNear: overrides.fogNear ?? palette.fogNear,
    fogFar: overrides.fogFar ?? palette.fogFar,
    ambientIntensity: overrides.ambientIntensity ?? palette.ambientIntensity,
    keyLightColor: overrides.keyLightColor ?? palette.keyLightColor,
    keyLightIntensity: overrides.keyLightIntensity ?? palette.keyLightIntensity,
  };
}
