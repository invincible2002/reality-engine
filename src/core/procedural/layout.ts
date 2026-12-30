import { WORLD_LIMITS, type Vec3 } from "@/core/schema";
import { createSeededRandom } from "./prng";

function clampBound(value: number): number {
  return Math.max(-WORLD_LIMITS.MAX_WORLD_BOUND, Math.min(WORLD_LIMITS.MAX_WORLD_BOUND, value));
}

export function roundCoord(value: number, precision = 3): number {
  const factor = 10 ** precision;
  return Math.round(value * factor) / factor;
}

export function clampVec3(vec: Vec3): Vec3 {
  return [
    roundCoord(clampBound(vec[0])),
    roundCoord(clampBound(vec[1])),
    roundCoord(clampBound(vec[2])),
  ];
}

export interface RingLayoutOptions {
  readonly count: number;
  readonly radius: number;
  readonly seed: number | string;
  readonly baseY?: number;
  readonly yJitter?: number;
  readonly radiusJitter?: number;
  readonly startAngle?: number;
}

export function generateRingPositions(options: RingLayoutOptions): Vec3[] {
  const rng = createSeededRandom(options.seed);
  const count = Math.max(0, options.count);
  const baseY = options.baseY ?? 0;
  const yJitter = options.yJitter ?? 0;
  const radiusJitter = options.radiusJitter ?? 0;
  const startAngle = options.startAngle ?? 0;
  const positions: Vec3[] = [];

  for (let i = 0; i < count; i += 1) {
    const angle = startAngle + (i / Math.max(1, count)) * Math.PI * 2;
    const r = options.radius + (radiusJitter === 0 ? 0 : rng.range(-radiusJitter, radiusJitter));
    const y = baseY + (yJitter === 0 ? 0 : rng.range(-yJitter, yJitter));
    positions.push(clampVec3([Math.cos(angle) * r, y, Math.sin(angle) * r]));
  }

  return positions;
}

export interface ScatterLayoutOptions {
  readonly count: number;
  readonly minRadius: number;
  readonly maxRadius: number;
  readonly minSeparation: number;
  readonly seed: number | string;
  readonly minY?: number;
  readonly maxY?: number;
  readonly maxAttemptsPerItem?: number;
}

function distance3(a: Vec3, b: Vec3): number {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Deterministic rejection-sampled scatter placement with minimum spacing enforcement.
 */
export function generateScatterPositions(options: ScatterLayoutOptions): Vec3[] {
  const rng = createSeededRandom(options.seed);
  const minY = options.minY ?? -2;
  const maxY = options.maxY ?? 2;
  const maxAttempts = options.maxAttemptsPerItem ?? 40;
  const positions: Vec3[] = [];

  for (let i = 0; i < options.count; i += 1) {
    let accepted: Vec3 | null = null;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const angle = rng.range(0, Math.PI * 2);
      const radius = Math.sqrt(
        options.minRadius ** 2 + rng.next() * (options.maxRadius ** 2 - options.minRadius ** 2),
      );
      const candidate: Vec3 = clampVec3([
        Math.cos(angle) * radius,
        rng.range(minY, maxY),
        Math.sin(angle) * radius,
      ]);

      const collides = positions.some(
        (other) => distance3(candidate, other) < options.minSeparation,
      );
      if (!collides) {
        accepted = candidate;
        break;
      }
    }

    if (accepted) {
      positions.push(accepted);
    } else {
      const fallbackAngle = (i / Math.max(1, options.count)) * Math.PI * 2;
      positions.push(
        clampVec3([
          Math.cos(fallbackAngle) * options.maxRadius,
          rng.range(minY, maxY),
          Math.sin(fallbackAngle) * options.maxRadius,
        ]),
      );
    }
  }

  return positions;
}

export function generateOrbitalPosition(
  orbitRadius: number,
  angleRadians: number,
  inclinationRadians = 0,
): Vec3 {
  const x = Math.cos(angleRadians) * orbitRadius;
  const z = Math.sin(angleRadians) * orbitRadius;
  const y = Math.sin(inclinationRadians) * z;
  const adjustedZ = Math.cos(inclinationRadians) * z;
  return clampVec3([x, y, adjustedZ]);
}

export interface HelixStrandPoint {
  readonly position: Vec3;
  readonly strand: 0 | 1;
  readonly index: number;
}

export function generateHelixPoints(
  pairs: number,
  radius: number,
  height: number,
  turns: number,
  center: Vec3 = [0, 0, 0],
): HelixStrandPoint[] {
  const points: HelixStrandPoint[] = [];
  const total = Math.max(2, pairs);

  for (let i = 0; i < total; i += 1) {
    const t = i / (total - 1);
    const angle = t * turns * Math.PI * 2;
    const y = center[1] + (t - 0.5) * height;

    points.push({
      strand: 0,
      index: i,
      position: clampVec3([
        center[0] + Math.cos(angle) * radius,
        y,
        center[2] + Math.sin(angle) * radius,
      ]),
    });

    points.push({
      strand: 1,
      index: i,
      position: clampVec3([
        center[0] + Math.cos(angle + Math.PI) * radius,
        y,
        center[2] + Math.sin(angle + Math.PI) * radius,
      ]),
    });
  }

  return points;
}
