import type * as THREE from "three";

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "emissiveMap",
  "bumpMap",
  "alphaMap",
  "aoMap",
] as const;

export function disposeMaterial(material: THREE.Material): void {
  const matRecord = material as unknown as Record<string, unknown>;
  for (const slot of TEXTURE_SLOTS) {
    const tex = matRecord[slot];
    if (tex && typeof tex === "object" && "dispose" in tex && typeof tex.dispose === "function") {
      tex.dispose();
    }
  }
  material.dispose();
}

export function disposeGeometry(geometry: THREE.BufferGeometry | null | undefined): void {
  geometry?.dispose();
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;

  root.traverse((child) => {
    const mesh = child as {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    if (mesh.geometry) {
      disposeGeometry(mesh.geometry);
    }

    if (Array.isArray(mesh.material)) {
      for (const mat of mesh.material) {
        disposeMaterial(mat);
      }
    } else if (mesh.material) {
      disposeMaterial(mesh.material);
    }
  });
}
