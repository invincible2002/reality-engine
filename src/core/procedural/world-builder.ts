import type { AtmosphereMood, Vec3, WorldEntity, WorldEnvironment } from "@/core/schema";
import { ENVIRONMENT_PALETTES, paletteToEnvironment } from "./palettes";
import { createSeededRandom } from "./prng";

export interface LightingRig {
  readonly ambientIntensity: number;
  readonly hemiSkyColor: string;
  readonly hemiGroundColor: string;
  readonly hemiIntensity: number;
  readonly keyPosition: Vec3;
  readonly keyColor: string;
  readonly keyIntensity: number;
  readonly rimPosition: Vec3;
  readonly rimColor: string;
  readonly rimIntensity: number;
  readonly fillPosition: Vec3;
  readonly fillColor: string;
  readonly fillIntensity: number;
}

export interface ParticleFieldData {
  readonly positions: Float32Array;
  readonly scales: Float32Array;
  readonly count: number;
}

export interface EntityVisualConfig {
  readonly baseColor: string;
  readonly emissiveColor?: string;
  readonly emissiveIntensity: number;
  readonly metalness: number;
  readonly roughness: number;
  readonly opacity: number;
  readonly transparent: boolean;
  readonly wireframe: boolean;
  readonly floatAmplitude: number;
  readonly floatSpeed: number;
  readonly spinSpeed: number;
  readonly orbitRadius?: number;
  readonly orbitSpeed?: number;
  readonly orbitPhase?: number;
  readonly orbitInclination?: number;
  readonly hasRings: boolean;
  readonly ringColor?: string;
  readonly ringInnerScale: number;
  readonly ringOuterScale: number;
}

export function buildEnvironmentFromMood(
  mood: AtmosphereMood,
  overrides: Partial<WorldEnvironment> = {},
): WorldEnvironment {
  return paletteToEnvironment(ENVIRONMENT_PALETTES[mood], overrides);
}

/**
 * Generates deterministic 3-point + hemisphere lighting derived from environment mood and seed.
 */
export function generateLightingRig(
  environment: WorldEnvironment,
  seed: number | string,
): LightingRig {
  const palette = ENVIRONMENT_PALETTES[environment.mood];
  const rng = createSeededRandom(`light:${seed}:${environment.mood}`);
  const keyAngle = rng.range(Math.PI * 0.15, Math.PI * 0.45);
  const keyRadius = 28;
  const keyHeight = environment.mood === "cosmic" ? 12 : 24;

  return {
    ambientIntensity: environment.ambientIntensity,
    hemiSkyColor: palette.hemiSkyColor,
    hemiGroundColor: palette.hemiGroundColor,
    hemiIntensity: palette.hemiIntensity,
    keyPosition: [Math.cos(keyAngle) * keyRadius, keyHeight, Math.sin(keyAngle) * keyRadius],
    keyColor: environment.keyLightColor,
    keyIntensity: environment.keyLightIntensity,
    rimPosition: [-Math.cos(keyAngle) * 24, 14, -Math.sin(keyAngle) * 24],
    rimColor: palette.rimLightColor,
    rimIntensity: palette.rimLightIntensity,
    fillPosition: [-12, -10, 18],
    fillColor: palette.secondaryAccent,
    fillIntensity: environment.mood === "cosmic" ? 0.25 : 0.4,
  };
}

/**
 * Generates deterministic particle positions and relative scales stored in typed arrays
 * suitable for Three.js Points or InstancedMesh without allocating per-frame garbage.
 */
export function generateParticleField(
  seed: number | string,
  count: number,
  minRadius: number,
  maxRadius: number,
  verticalSpread = 1,
): ParticleFieldData {
  const rng = createSeededRandom(`particles:${seed}`);
  const safeCount = Math.max(0, Math.floor(count));
  const positions = new Float32Array(safeCount * 3);
  const scales = new Float32Array(safeCount);

  for (let i = 0; i < safeCount; i += 1) {
    const p = rng.pointInShell(minRadius, maxRadius);
    positions[i * 3] = p[0];
    positions[i * 3 + 1] = p[1] * verticalSpread;
    positions[i * 3 + 2] = p[2];
    scales[i] = 0.4 + rng.next() * 1.1;
  }

  return { positions, scales, count: safeCount };
}

function getNumericMeta(entity: WorldEntity, key: string): number | undefined {
  const value = entity.metadata?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function getBooleanMeta(entity: WorldEntity, key: string): boolean {
  return entity.metadata?.[key] === true;
}

function getStringMeta(entity: WorldEntity, key: string): string | undefined {
  const value = entity.metadata?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value : undefined;
}

/**
 * Resolves deterministic animation, orbital, and material attributes for an entity.
 */
export function resolveEntityVisualConfig(
  entity: WorldEntity,
  worldSeed: number,
): EntityVisualConfig {
  const rng = createSeededRandom(`${worldSeed}:${entity.id}`);
  const floatAmplitude = getNumericMeta(entity, "floatAmplitude") ?? 0;
  const floatSpeed = getNumericMeta(entity, "floatSpeed") ?? rng.range(0.35, 0.75);
  const spinSpeed = getNumericMeta(entity, "spinSpeed") ?? 0;

  return {
    baseColor: entity.material.color,
    emissiveColor: entity.material.emissive,
    emissiveIntensity: entity.material.emissiveIntensity,
    metalness: entity.material.metalness,
    roughness: entity.material.roughness,
    opacity: entity.material.opacity,
    transparent: entity.material.opacity < 1,
    wireframe: entity.material.wireframe,
    floatAmplitude,
    floatSpeed,
    spinSpeed,
    orbitRadius: getNumericMeta(entity, "orbitRadius"),
    orbitSpeed: getNumericMeta(entity, "orbitSpeed"),
    orbitPhase: getNumericMeta(entity, "orbitPhase"),
    orbitInclination: getNumericMeta(entity, "orbitInclination"),
    hasRings: getBooleanMeta(entity, "hasRings"),
    ringColor: getStringMeta(entity, "ringColor"),
    ringInnerScale: getNumericMeta(entity, "ringInnerScale") ?? 1.4,
    ringOuterScale: getNumericMeta(entity, "ringOuterScale") ?? 2.35,
  };
}
