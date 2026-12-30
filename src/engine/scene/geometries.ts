import * as THREE from "three";
import type { EntityGeometryKind } from "@/core/schema";
import type { QualityPreset } from "@/engine/disposal/quality";

/**
 * Reusable geometry factory producing distinct procedural silhouettes per EntityGeometryKind.
 * Segment counts adapt smoothly to the active quality preset.
 */
export function buildEntityGeometry(
  kind: EntityGeometryKind,
  preset: QualityPreset,
): THREE.BufferGeometry {
  const seg = preset.sphereSegments;
  const torusTubular = preset.torusTubularSegments;
  const knotTubular = preset.knotTubularSegments;

  switch (kind) {
    case "box":
      return new THREE.BoxGeometry(1, 1, 1, 1, 1, 1);
    case "sphere":
      return new THREE.SphereGeometry(1, seg, Math.max(12, Math.floor(seg * 0.75)));
    case "cylinder":
      return new THREE.CylinderGeometry(0.5, 0.54, 1, Math.max(16, Math.floor(seg * 0.85)));
    case "cone":
      return new THREE.ConeGeometry(0.58, 1.35, Math.max(16, Math.floor(seg * 0.75)));
    case "torus":
      return new THREE.TorusGeometry(1, 0.1, 16, torusTubular);
    case "torus-knot":
      return new THREE.TorusKnotGeometry(0.72, 0.18, knotTubular, 14, 2, 3);
    case "icosahedron":
      return new THREE.IcosahedronGeometry(0.95, preset.tier === "low" ? 0 : 1);
    case "octahedron":
      return new THREE.OctahedronGeometry(0.92, 0);
    case "dodecahedron":
      return new THREE.DodecahedronGeometry(0.92, 0);
    case "capsule":
      return new THREE.CapsuleGeometry(0.46, 0.92, 6, Math.max(12, Math.floor(seg * 0.5)));
    case "plane":
      return new THREE.PlaneGeometry(1, 1, 1, 1);
    case "ring":
      return new THREE.TorusGeometry(1, 0.08, 16, torusTubular);
  }
}
