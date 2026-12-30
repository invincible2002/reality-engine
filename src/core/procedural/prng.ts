import type { Vec3 } from "@/core/schema";

export interface SeededRandom {
  readonly seed: number;
  /** Returns a float in [0, 1). */
  next(): number;
  /** Returns a float in [min, max). */
  range(min: number, max: number): number;
  /** Returns an integer in [min, max] inclusive. */
  int(min: number, max: number): number;
  /** Returns true with the given probability in [0, 1]. */
  chance(probability: number): boolean;
  /** Picks a deterministic element from a non-empty readonly array. */
  pick<T>(items: readonly T[]): T;
  /** Generates a point on a horizontal ring with optional vertical jitter. */
  pointOnRing(radius: number, yJitter?: number, phaseOffset?: number): Vec3;
  /** Generates a point uniformly distributed inside a spherical shell. */
  pointInShell(minRadius: number, maxRadius: number): Vec3;
}

/**
 * Deterministic 32-bit FNV-1a hash producing an unsigned integer seed.
 */
export function hashSeed(input: string | number): number {
  const source = typeof input === "number" ? String(input) : input;
  let hash = 0x811c9dc5;
  for (let i = 0; i < source.length; i += 1) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Creates a deterministic Mulberry32 PRNG. Never calls Math.random.
 */
export function createSeededRandom(seedInput: string | number): SeededRandom {
  const seed = typeof seedInput === "number" ? seedInput >>> 0 : hashSeed(seedInput);
  let state = seed;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const range = (min: number, max: number): number => min + next() * (max - min);

  const int = (min: number, max: number): number => {
    const low = Math.ceil(Math.min(min, max));
    const high = Math.floor(Math.max(min, max));
    return Math.floor(next() * (high - low + 1)) + low;
  };

  const chance = (probability: number): boolean => next() < probability;

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error("Cannot pick from an empty array.");
    }
    const item = items[Math.floor(next() * items.length)];
    if (item === undefined) {
      throw new Error("Seeded pick resolved out of bounds.");
    }
    return item;
  };

  const pointOnRing = (radius: number, yJitter = 0, phaseOffset = 0): Vec3 => {
    const theta = next() * Math.PI * 2 + phaseOffset;
    const y = yJitter === 0 ? 0 : range(-yJitter, yJitter);
    return [Math.cos(theta) * radius, y, Math.sin(theta) * radius];
  };

  const pointInShell = (minRadius: number, maxRadius: number): Vec3 => {
    const u = next();
    const v = next();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);
    const r = Math.cbrt(minRadius ** 3 + next() * (maxRadius ** 3 - minRadius ** 3));
    const sinPhi = Math.sin(phi);
    return [r * sinPhi * Math.cos(theta), r * Math.cos(phi), r * sinPhi * Math.sin(theta)];
  };

  return {
    seed,
    next,
    range,
    int,
    chance,
    pick,
    pointOnRing,
    pointInShell,
  };
}
