import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildEnvironmentFromMood,
  createSeededRandom,
  generateHelixPoints,
  generateLightingRig,
  generateOrbitalPosition,
  generateParticleField,
  generateRingPositions,
  generateScatterPositions,
  hashSeed,
  resolveEntityVisualConfig,
} from "@/core/procedural";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";

describe("Deterministic procedural generation engine", () => {
  it("never calls Math.random in core procedural source files", () => {
    const dir = path.resolve(process.cwd(), "src/core/procedural");
    for (const file of ["prng.ts", "palettes.ts", "layout.ts", "world-builder.ts"]) {
      const content = readFileSync(path.join(dir, file), "utf8");
      const codeOnly = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
      expect(codeOnly).not.toContain("Math.random");
    }
  });

  it("produces reproducible sequences for identical seeds and diverges for different seeds", () => {
    expect(hashSeed("origin-world")).toBe(hashSeed("origin-world"));
    expect(hashSeed("origin-world")).not.toBe(hashSeed("cosmic-world"));

    const a = createSeededRandom("realm-42");
    const b = createSeededRandom("realm-42");
    const c = createSeededRandom("realm-43");

    const seqA = Array.from({ length: 8 }, () => a.next());
    const seqB = Array.from({ length: 8 }, () => b.next());
    const seqC = Array.from({ length: 8 }, () => c.next());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });

  it("generates deterministic ring, orbit, helix, and min-separated scatter layouts", () => {
    const ring1 = generateRingPositions({ count: 6, radius: 10, seed: 7, yJitter: 1 });
    const ring2 = generateRingPositions({ count: 6, radius: 10, seed: 7, yJitter: 1 });
    expect(ring1).toEqual(ring2);
    expect(ring1).toHaveLength(6);

    const scatter = generateScatterPositions({
      count: 10,
      minRadius: 3,
      maxRadius: 20,
      minSeparation: 2.5,
      seed: 99,
    });
    expect(scatter).toHaveLength(10);
    for (let i = 0; i < scatter.length; i += 1) {
      for (let j = i + 1; j < scatter.length; j += 1) {
        const a = scatter[i]!;
        const b = scatter[j]!;
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        expect(dist).toBeGreaterThanOrEqual(2.49);
      }
    }

    expect(generateOrbitalPosition(10, 0, 0)).toEqual([10, 0, 0]);
    const helix = generateHelixPoints(8, 1, 4, 2);
    expect(helix).toHaveLength(16);
    expect(helix[0]?.strand).toBe(0);
    expect(helix[1]?.strand).toBe(1);
  });

  it("generates deterministic environments, lighting rigs, particle fields, and entity visuals", () => {
    const env = buildEnvironmentFromMood("dusk", { fogNear: 20 });
    expect(env.fogNear).toBe(20);
    expect(env.fogFar).toBeGreaterThan(20);

    const rigA = generateLightingRig(env, 123);
    const rigB = generateLightingRig(env, 123);
    expect(rigA).toEqual(rigB);

    const fieldA = generateParticleField("stars", 32, 10, 40);
    const fieldB = generateParticleField("stars", 32, 10, 40);
    expect(fieldA.count).toBe(32);
    expect(Array.from(fieldA.positions)).toEqual(Array.from(fieldB.positions));
    expect(Array.from(fieldA.scales)).toEqual(Array.from(fieldB.scales));

    const aurelia = DEMO_WORLD_GRAPH.worlds
      .find((w) => w.id === "cosmic-world")!
      .entities.find((e) => e.id === "cosmic-planet-aurelia")!;
    const visual = resolveEntityVisualConfig(aurelia, 2002);
    expect(visual.hasRings).toBe(true);
    expect(visual.orbitRadius).toBe(29.5);
  });
});
