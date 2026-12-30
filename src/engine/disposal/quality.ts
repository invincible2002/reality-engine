import type { QualityTierSetting, ResolvedQualityTier } from "@/store";

export interface QualityPreset {
  readonly tier: ResolvedQualityTier;
  readonly dpr: [number, number];
  readonly shadows: boolean;
  readonly shadowMapSize: number;
  readonly sphereSegments: number;
  readonly torusTubularSegments: number;
  readonly knotTubularSegments: number;
  readonly particleCount: number;
  readonly starCount: number;
  readonly asteroidCount: number;
  readonly vesicleCount: number;
}

export const QUALITY_PRESETS: Readonly<Record<ResolvedQualityTier, QualityPreset>> = {
  high: {
    tier: "high",
    dpr: [1, 2],
    shadows: true,
    shadowMapSize: 1024,
    sphereSegments: 48,
    torusTubularSegments: 72,
    knotTubularSegments: 112,
    particleCount: 280,
    starCount: 900,
    asteroidCount: 160,
    vesicleCount: 36,
  },
  balanced: {
    tier: "balanced",
    dpr: [1, 1.5],
    shadows: false,
    shadowMapSize: 512,
    sphereSegments: 32,
    torusTubularSegments: 48,
    knotTubularSegments: 80,
    particleCount: 160,
    starCount: 520,
    asteroidCount: 96,
    vesicleCount: 24,
  },
  low: {
    tier: "low",
    dpr: [1, 1],
    shadows: false,
    shadowMapSize: 512,
    sphereSegments: 20,
    torusTubularSegments: 32,
    knotTubularSegments: 48,
    particleCount: 80,
    starCount: 260,
    asteroidCount: 48,
    vesicleCount: 12,
  },
};

export function resolveQualityTier(
  setting: QualityTierSetting,
  hints?: {
    readonly isMobile?: boolean;
    readonly deviceMemoryGb?: number;
    readonly hardwareConcurrency?: number;
  },
): ResolvedQualityTier {
  if (setting !== "auto") {
    return setting;
  }

  const isMobile = hints?.isMobile ?? false;
  const memory = hints?.deviceMemoryGb ?? 8;
  const cores = hints?.hardwareConcurrency ?? 4;

  if (isMobile && (memory <= 4 || cores <= 4)) {
    return "low";
  }
  if (isMobile || memory <= 4 || cores <= 2) {
    return "balanced";
  }
  return "balanced";
}

export function detectClientQualityTier(setting: QualityTierSetting): ResolvedQualityTier {
  if (setting !== "auto") return setting;
  if (typeof window === "undefined") return "balanced";

  const nav = navigator as Navigator & { deviceMemory?: number };
  const isMobile =
    window.innerWidth < 768 || window.matchMedia?.("(pointer: coarse)").matches === true;

  return resolveQualityTier("auto", {
    isMobile,
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
  });
}
