import * as THREE from "three";
import { createSeededRandom } from "@/core/procedural";

export type ProceduralTextureKind =
  | "observatory-grid"
  | "brushed-metal"
  | "planet-cratered"
  | "planet-banded"
  | "planet-ocean"
  | "organic-membrane"
  | "organic-stipple"
  | "soft-particle";

/**
 * Generates deterministic offscreen canvas textures for procedural PBR depth
 * without shipping large binary image assets. Returns null if canvas 2D is unavailable.
 */
export function createProceduralTexture(
  kind: ProceduralTextureKind,
  baseHex: string,
  seed: number | string,
  size = 256,
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const rng = createSeededRandom(`tex:${kind}:${seed}:${baseHex}`);

  if (kind === "soft-particle") {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.65)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (kind === "observatory-grid") {
    const cx = size / 2;
    const cy = size / 2;
    ctx.strokeStyle = "rgba(220, 232, 250, 0.2)";
    ctx.lineWidth = 1.5;
    for (let r = 24; r < size * 0.5; r += 26) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * size * 0.5, cy + Math.sin(a) * size * 0.5);
      ctx.stroke();
    }
  } else if (kind === "brushed-metal") {
    for (let y = 0; y < size; y += 2) {
      const alpha = rng.range(0.02, 0.08);
      ctx.fillStyle = rng.chance(0.5) ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (kind === "planet-banded") {
    const bands = 18;
    for (let i = 0; i < bands; i += 1) {
      const y = (i / bands) * size;
      const h = rng.range(size * 0.03, size * 0.1);
      const bright = rng.chance(0.5);
      ctx.fillStyle = bright
        ? `rgba(255,248,232,${rng.range(0.08, 0.22)})`
        : `rgba(38,28,18,${rng.range(0.08, 0.24)})`;
      ctx.fillRect(0, y, size, h);
    }
  } else if (kind === "planet-cratered") {
    for (let i = 0; i < 55; i += 1) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(3, 18);
      ctx.fillStyle = `rgba(18,16,14,${rng.range(0.1, 0.26)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,245,235,${rng.range(0.06, 0.14)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  } else if (kind === "planet-ocean") {
    for (let i = 0; i < 16; i += 1) {
      const x = rng.range(0, size);
      const y = rng.range(size * 0.12, size * 0.88);
      const rx = rng.range(16, 48);
      const ry = rng.range(8, 22);
      ctx.fillStyle = rng.chance(0.55)
        ? `rgba(92,162,126,${rng.range(0.22, 0.42)})`
        : `rgba(245,250,255,${rng.range(0.12, 0.34)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rng.range(-0.4, 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "organic-membrane") {
    for (let i = 0; i < 90; i += 1) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(5, 22);
      ctx.strokeStyle = `rgba(175,245,238,${rng.range(0.08, 0.22)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === "organic-stipple") {
    for (let i = 0; i < 120; i += 1) {
      const x = rng.range(0, size);
      const y = rng.range(0, size);
      const r = rng.range(2, 9);
      ctx.fillStyle = rng.chance(0.55)
        ? `rgba(255,255,255,${rng.range(0.08, 0.2)})`
        : `rgba(8,28,32,${rng.range(0.08, 0.22)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
