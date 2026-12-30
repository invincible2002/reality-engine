import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { disposeObject3D } from "@/engine/disposal/dispose";
import { resolveQualityTier } from "@/engine/disposal/quality";

describe("Quality heuristics & resource disposal", () => {
  it("selects conservative quality tiers on mobile/low-memory hints", () => {
    expect(resolveQualityTier("high", { isMobile: true, deviceMemoryGb: 2 })).toBe("high");
    expect(
      resolveQualityTier("auto", { isMobile: true, deviceMemoryGb: 4, hardwareConcurrency: 4 }),
    ).toBe("low");
    expect(
      resolveQualityTier("auto", { isMobile: true, deviceMemoryGb: 8, hardwareConcurrency: 8 }),
    ).toBe("balanced");
    expect(
      resolveQualityTier("auto", { isMobile: false, deviceMemoryGb: 8, hardwareConcurrency: 8 }),
    ).toBe("balanced");
  });

  it("disposes geometries, materials, and texture maps across a Three.js hierarchy", () => {
    const group = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const mesh = new THREE.Mesh(geometry, material);
    group.add(mesh);

    const geoSpy = vi.spyOn(geometry, "dispose");
    const matSpy = vi.spyOn(material, "dispose");
    const texSpy = vi.spyOn(texture, "dispose");

    disposeObject3D(group);

    expect(geoSpy).toHaveBeenCalledTimes(1);
    expect(matSpy).toHaveBeenCalledTimes(1);
    expect(texSpy).toHaveBeenCalledTimes(1);
    expect(() => disposeObject3D(null)).not.toThrow();
  });
});
