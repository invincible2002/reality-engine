import { hashSeed } from "@/core/procedural";

export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

/**
 * Bounded in-memory sliding-window rate limiter suitable for single-instance protection
 * and local development (swap for Redis/Upstash KV in multi-region production).
 */
export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly maxKeys: number;

  constructor(options: { maxRequests?: number; windowMs?: number; maxKeys?: number } = {}) {
    this.maxRequests = options.maxRequests ?? 30;
    this.windowMs = options.windowMs ?? 60_000;
    this.maxKeys = options.maxKeys ?? 500;
  }

  check(key: string, nowMs = Date.now()): RateLimitDecision {
    const cutoff = nowMs - this.windowMs;
    const existing = this.hits.get(key) ?? [];
    const active = existing.filter((timestamp) => timestamp > cutoff);

    if (active.length >= this.maxRequests) {
      const oldest = active[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - nowMs) / 1000));
      this.hits.set(key, active);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }

    if (!this.hits.has(key) && this.hits.size >= this.maxKeys) {
      const oldestKey = this.hits.keys().next().value;
      if (oldestKey !== undefined) {
        this.hits.delete(oldestKey);
      }
    }

    active.push(nowMs);
    this.hits.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxRequests - active.length),
      retryAfterSeconds: 0,
    };
  }

  clear(): void {
    this.hits.clear();
  }
}

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAtMs: number;
}

/**
 * Bounded TTL cache keyed deterministically by normalized generation parameters.
 */
export class GenerationResultCache<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;

  constructor(options: { ttlMs?: number; maxEntries?: number } = {}) {
    this.ttlMs = options.ttlMs ?? 5 * 60_000;
    this.maxEntries = options.maxEntries ?? 64;
  }

  static buildKey(parts: {
    provider: string;
    prompt: string;
    seed?: number;
    maxEntities?: number;
    preferredMood?: string;
    includeCompanionWorld?: boolean;
  }): string {
    const canonical = JSON.stringify({
      provider: parts.provider,
      prompt: parts.prompt.trim().toLowerCase().replace(/\s+/g, " "),
      seed: parts.seed ?? null,
      maxEntities: parts.maxEntities ?? null,
      preferredMood: parts.preferredMood ?? null,
      includeCompanionWorld: parts.includeCompanionWorld ?? true,
    });
    return `gen-${hashSeed(canonical).toString(16)}`;
  }

  get(key: string, nowMs = Date.now()): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAtMs <= nowMs) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: T, nowMs = Date.now()): void {
    if (!this.entries.has(key) && this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey !== undefined) {
        this.entries.delete(oldestKey);
      }
    }
    this.entries.set(key, { value, expiresAtMs: nowMs + this.ttlMs });
  }

  clear(): void {
    this.entries.clear();
  }
}
