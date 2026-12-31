"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  ENVIRONMENT_PALETTES,
  generateLightingRig,
  generateParticleField,
  createSeededRandom,
} from "@/core/procedural";
import type { WorldSpec } from "@/core/schema";
import type { QualityPreset } from "@/engine/disposal/quality";
import { createProceduralTexture } from "./textures";

interface AtmosphereLayerProps {
  readonly world: WorldSpec;
  readonly preset: QualityPreset;
  readonly animate: boolean;
}

/**
 * Renders world background color, fog, deterministic 3-point lighting,
 * subtle particle field, and realm-specific instanced backdrops (starfield,
 * asteroid belt, or suspended micro vesicles).
 */
export function AtmosphereLayer({ world, preset, animate }: AtmosphereLayerProps) {
  const palette = ENVIRONMENT_PALETTES[world.environment.mood];
  const rig = useMemo(
    () => generateLightingRig(world.environment, world.seed),
    [world.environment, world.seed],
  );

  const particlesRef = useRef<THREE.Points>(null);
  const starsRef = useRef<THREE.Points>(null);
  const asteroidsRef = useRef<THREE.InstancedMesh>(null);
  const vesiclesRef = useRef<THREE.InstancedMesh>(null);

  const isCosmic = world.id === "cosmic-world";
  const isMicro = world.id === "micro-world";

  const particleSprite = useMemo(
    () => createProceduralTexture("soft-particle", "#ffffff", world.seed, 64),
    [world.seed],
  );

  const particleGeo = useMemo(() => {
    const field = generateParticleField(
      `ambient:${world.seed}`,
      preset.particleCount,
      isCosmic ? 18 : 6,
      isCosmic ? 82 : isMicro ? 16 : 28,
      isMicro ? 0.72 : isCosmic ? 0.65 : 0.45,
    );
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(field.positions, 3));
    return geo;
  }, [isCosmic, isMicro, preset.particleCount, world.seed]);

  const starGeo = useMemo(() => {
    if (!isCosmic) return null;
    const field = generateParticleField(`stars:${world.seed}`, preset.starCount, 75, 190, 0.85);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(field.positions, 3));
    return geo;
  }, [isCosmic, preset.starCount, world.seed]);

  const asteroidTransforms = useMemo(() => {
    if (!isCosmic) return [];
    const rng = createSeededRandom(`asteroids:${world.seed}`);
    return Array.from({ length: preset.asteroidCount }, () => {
      const angle = rng.range(0, Math.PI * 2);
      const radius = rng.range(24.0, 26.8);
      return {
        position: [Math.cos(angle) * radius, rng.range(-0.9, 0.9), Math.sin(angle) * radius] as [
          number,
          number,
          number,
        ],
        rotation: [rng.range(0, Math.PI), rng.range(0, Math.PI), rng.range(0, Math.PI)] as [
          number,
          number,
          number,
        ],
        scale: rng.range(0.08, 0.24),
      };
    });
  }, [isCosmic, preset.asteroidCount, world.seed]);

  const vesicleTransforms = useMemo(() => {
    if (!isMicro) return [];
    const rng = createSeededRandom(`vesicles:${world.seed}`);
    return Array.from({ length: preset.vesicleCount }, () => {
      const p = rng.pointInShell(5.5, 14.2);
      return {
        position: [p[0], p[1] * 0.68, p[2]] as [number, number, number],
        scale: rng.range(0.18, 0.48),
      };
    });
  }, [isMicro, preset.vesicleCount, world.seed]);

  useEffect(() => {
    if (!asteroidsRef.current || asteroidTransforms.length === 0) return;
    const dummy = new THREE.Object3D();
    asteroidTransforms.forEach((item, index) => {
      dummy.position.set(...item.position);
      dummy.rotation.set(...item.rotation);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      asteroidsRef.current?.setMatrixAt(index, dummy.matrix);
    });
    asteroidsRef.current.instanceMatrix.needsUpdate = true;
  }, [asteroidTransforms]);

  useEffect(() => {
    if (!vesiclesRef.current || vesicleTransforms.length === 0) return;
    const dummy = new THREE.Object3D();
    vesicleTransforms.forEach((item, index) => {
      dummy.position.set(...item.position);
      dummy.scale.setScalar(item.scale);
      dummy.updateMatrix();
      vesiclesRef.current?.setMatrixAt(index, dummy.matrix);
    });
    vesiclesRef.current.instanceMatrix.needsUpdate = true;
  }, [vesicleTransforms]);

  useEffect(() => {
    return () => {
      particleGeo.dispose();
    };
  }, [particleGeo]);

  useEffect(() => {
    return () => {
      starGeo?.dispose();
    };
  }, [starGeo]);

  useEffect(() => {
    return () => {
      particleSprite?.dispose();
    };
  }, [particleSprite]);

  useFrame((_, delta) => {
    if (!animate) return;
    const step = Math.min(delta, 0.05);
    if (particlesRef.current) {
      particlesRef.current.rotation.y += step * 0.018;
    }
    if (starsRef.current) {
      starsRef.current.rotation.y += step * 0.004;
    }
    if (asteroidsRef.current) {
      asteroidsRef.current.rotation.y += step * 0.022;
    }
    if (vesiclesRef.current) {
      vesiclesRef.current.rotation.y -= step * 0.028;
    }
  });

  return (
    <group name={`atmosphere-${world.id}`}>
      <color attach="background" args={[world.environment.backgroundColor]} />
      <fog
        attach="fog"
        args={[world.environment.fogColor, world.environment.fogNear, world.environment.fogFar]}
      />

      <ambientLight intensity={rig.ambientIntensity} />
      <hemisphereLight args={[rig.hemiSkyColor, rig.hemiGroundColor, rig.hemiIntensity]} />
      <directionalLight
        position={rig.keyPosition}
        color={rig.keyColor}
        intensity={rig.keyIntensity}
        castShadow={preset.shadows}
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
      />
      <directionalLight
        position={rig.rimPosition}
        color={rig.rimColor}
        intensity={rig.rimIntensity}
      />
      <pointLight
        position={rig.fillPosition}
        color={rig.fillColor}
        intensity={rig.fillIntensity}
        distance={60}
        decay={2}
      />

      <points ref={particlesRef} geometry={particleGeo} raycast={() => null}>
        <pointsMaterial
          color={palette.particleColor}
          size={isMicro ? 0.34 : isCosmic ? 0.28 : 0.24}
          map={particleSprite ?? undefined}
          transparent
          opacity={isMicro ? 0.55 : isCosmic ? 0.45 : 0.52}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {isCosmic && starGeo && (
        <points ref={starsRef} geometry={starGeo} raycast={() => null}>
          <pointsMaterial
            color="#e9f0ff"
            size={0.78}
            map={particleSprite ?? undefined}
            transparent
            opacity={0.92}
            depthWrite={false}
            sizeAttenuation
          />
        </points>
      )}

      {isCosmic && asteroidTransforms.length > 0 && (
        <instancedMesh ref={asteroidsRef} args={[undefined, undefined, asteroidTransforms.length]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#8c867d" roughness={0.9} metalness={0.18} />
        </instancedMesh>
      )}

      {isMicro && vesicleTransforms.length > 0 && (
        <instancedMesh ref={vesiclesRef} args={[undefined, undefined, vesicleTransforms.length]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial
            color="#98e6dc"
            emissive="#1e6b66"
            emissiveIntensity={0.28}
            transparent
            opacity={0.55}
            roughness={0.25}
          />
        </instancedMesh>
      )}
    </group>
  );
}
