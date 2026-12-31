"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  generateHelixPoints,
  generateOrbitalPosition,
  resolveEntityVisualConfig,
} from "@/core/procedural";
import type { WorldEntity } from "@/core/schema";
import type { QualityPreset } from "@/engine/disposal/quality";
import { buildEntityGeometry } from "./geometries";
import { createProceduralTexture, type ProceduralTextureKind } from "./textures";

interface WorldEntityMeshProps {
  readonly entity: WorldEntity;
  readonly worldSeed: number;
  readonly preset: QualityPreset;
  readonly isSelected: boolean;
  readonly isHovered: boolean;
  readonly animate: boolean;
  readonly onSelect: (entityId: string) => void;
  readonly onHoverChange: (entityId: string | null) => void;
}

const KNOWN_TEXTURES = new Set<ProceduralTextureKind>([
  "observatory-grid",
  "brushed-metal",
  "planet-cratered",
  "planet-banded",
  "planet-ocean",
  "organic-membrane",
  "organic-stipple",
]);

function readTextureKind(entity: WorldEntity): ProceduralTextureKind | null {
  const raw = entity.metadata?.textureKind;
  if (typeof raw === "string" && KNOWN_TEXTURES.has(raw as ProceduralTextureKind)) {
    return raw as ProceduralTextureKind;
  }
  return null;
}

function StarCorona({ scale, seed }: { readonly scale: number; readonly seed: number }) {
  const glowTexture = useMemo(
    () => createProceduralTexture("soft-particle", "#ffbe55", `corona:${seed}`, 128),
    [seed],
  );

  useEffect(() => {
    return () => {
      glowTexture?.dispose();
    };
  }, [glowTexture]);

  return (
    <group>
      <pointLight color="#ffe3a8" intensity={65} distance={145} decay={1.1} />
      {glowTexture && (
        <sprite scale={[scale * 4.4, scale * 4.4, 1]} raycast={() => null}>
          <spriteMaterial
            map={glowTexture}
            color="#ffca6b"
            transparent
            opacity={0.7}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}
    </group>
  );
}

/**
 * Renders a single WorldEntity with reusable procedural geometry, optional canvas PBR texture,
 * planetary rings / star corona / DNA helix accents, selection highlight halo, and safe cleanup.
 */
export function WorldEntityMesh({
  entity,
  worldSeed,
  preset,
  isSelected,
  isHovered,
  animate,
  onSelect,
  onHoverChange,
}: WorldEntityMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const orbitAngleRef = useRef<number>(0);
  const hoveredRef = useRef<boolean>(false);

  const visual = useMemo(() => resolveEntityVisualConfig(entity, worldSeed), [entity, worldSeed]);

  useEffect(() => {
    orbitAngleRef.current = visual.orbitPhase ?? 0;
  }, [visual.orbitPhase]);

  const geometry = useMemo(
    () => buildEntityGeometry(entity.geometry, preset),
    [entity.geometry, preset],
  );

  const textureKind = readTextureKind(entity);
  const texture = useMemo(() => {
    if (!textureKind) return null;
    return createProceduralTexture(textureKind, entity.material.color, `${worldSeed}:${entity.id}`);
  }, [entity.id, entity.material.color, textureKind, worldSeed]);

  const role = entity.metadata?.role;
  const isStar = role === "star";
  const isMembrane = role === "membrane";
  const isNucleus = role === "nucleus";
  const isHelix = role === "dna-helix";

  const helixPoints = useMemo(() => {
    if (!isHelix) return [];
    return generateHelixPoints(12, 0.95, 3.6, 1.8, [0, 0, 0]);
  }, [isHelix]);

  const helixResources = useMemo(() => {
    if (!isHelix) return null;
    return {
      geometry: new THREE.SphereGeometry(0.16, 10, 8),
      strandA: new THREE.MeshStandardMaterial({
        color: "#2dd4bf",
        emissive: "#1b786c",
        emissiveIntensity: 0.38,
      }),
      strandB: new THREE.MeshStandardMaterial({
        color: "#e8a87c",
        emissive: "#8a4822",
        emissiveIntensity: 0.38,
      }),
    };
  }, [isHelix]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  useEffect(() => {
    if (!helixResources) return;
    return () => {
      helixResources.geometry.dispose();
      helixResources.strandA.dispose();
      helixResources.strandB.dispose();
    };
  }, [helixResources]);

  useEffect(() => {
    return () => {
      if (hoveredRef.current && typeof document !== "undefined") {
        document.body.style.cursor = "auto";
        hoveredRef.current = false;
      }
    };
  }, []);

  useFrame((state, delta) => {
    const group = groupRef.current;
    const mesh = meshRef.current;
    if (!group || !mesh || !animate) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (
      visual.orbitRadius !== undefined &&
      visual.orbitSpeed !== undefined &&
      visual.orbitSpeed !== 0
    ) {
      orbitAngleRef.current += dt * visual.orbitSpeed;
      const nextPos = generateOrbitalPosition(
        visual.orbitRadius,
        orbitAngleRef.current,
        visual.orbitInclination ?? 0,
      );
      group.position.set(nextPos[0], nextPos[1], nextPos[2]);
    } else if (visual.floatAmplitude > 0) {
      group.position.y =
        entity.transform.position[1] + Math.sin(t * visual.floatSpeed) * visual.floatAmplitude;
    }

    if (visual.spinSpeed !== 0) {
      mesh.rotation.y += dt * visual.spinSpeed;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!entity.interactive || event.delta > 6) return;
    event.stopPropagation();
    onSelect(entity.id);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    if (!entity.interactive) return;
    event.stopPropagation();
    hoveredRef.current = true;
    onHoverChange(entity.id);
    if (typeof document !== "undefined") {
      document.body.style.cursor = "pointer";
    }
  };

  const handlePointerOut = () => {
    if (!entity.interactive) return;
    hoveredRef.current = false;
    onHoverChange(null);
    if (typeof document !== "undefined") {
      document.body.style.cursor = "auto";
    }
  };

  const highlightBoost = isSelected ? 0.65 : isHovered ? 0.32 : 0;
  const emissiveColor = visual.emissiveColor ?? (isSelected || isHovered ? "#7dd3fc" : undefined);
  const emissiveIntensity = Math.min(5, visual.emissiveIntensity + highlightBoost);
  const maxDim = Math.max(
    entity.transform.scale[0],
    entity.transform.scale[1],
    entity.transform.scale[2],
  );
  const scaleMultiplier = isSelected ? 1.06 : isHovered ? 1.03 : 1;

  return (
    <group ref={groupRef} name={`entity-group-${entity.id}`} position={entity.transform.position}>
      <mesh
        ref={meshRef}
        name={entity.id}
        geometry={geometry}
        rotation={entity.transform.rotation}
        scale={[
          entity.transform.scale[0] * scaleMultiplier,
          entity.transform.scale[1] * scaleMultiplier,
          entity.transform.scale[2] * scaleMultiplier,
        ]}
        castShadow={preset.shadows && !isStar && !isMembrane && entity.category !== "terrain"}
        receiveShadow={preset.shadows && !isStar && !isMembrane}
        raycast={isMembrane ? () => null : undefined}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <meshStandardMaterial
          color={visual.baseColor}
          map={texture ?? undefined}
          emissive={emissiveColor ?? "#000000"}
          emissiveIntensity={emissiveIntensity}
          metalness={visual.metalness}
          roughness={visual.roughness}
          transparent={visual.transparent}
          opacity={visual.opacity}
          wireframe={visual.wireframe}
          depthWrite={!isMembrane}
          side={isMembrane ? THREE.DoubleSide : THREE.FrontSide}
        />
      </mesh>

      {isStar && <StarCorona scale={entity.transform.scale[0]} seed={worldSeed} />}

      {visual.hasRings && (
        <mesh rotation={[Math.PI / 2 - 0.34, 0.12, 0]} scale={entity.transform.scale[0]}>
          <ringGeometry args={[visual.ringInnerScale, visual.ringOuterScale, 64]} />
          <meshStandardMaterial
            color={visual.ringColor ?? "#c5b592"}
            roughness={0.78}
            metalness={0.12}
            transparent
            opacity={0.74}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {isNucleus && (
        <group>
          <mesh scale={1.65}>
            <sphereGeometry args={[1, 20, 16]} />
            <meshStandardMaterial
              color="#f2cc8f"
              emissive="#c49345"
              emissiveIntensity={0.45}
              roughness={0.35}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2.6, 0.4, 0]} scale={4.6}>
            <torusGeometry args={[1, 0.03, 12, 56]} />
            <meshStandardMaterial
              color="#7de2d1"
              emissive="#2dd4bf"
              emissiveIntensity={0.35}
              transparent
              opacity={0.55}
            />
          </mesh>
        </group>
      )}

      {isHelix && helixPoints.length > 0 && helixResources && (
        <group>
          {helixPoints.map((pt) => (
            <mesh
              key={`${pt.strand}-${pt.index}`}
              position={[pt.position[0], pt.position[1], pt.position[2]]}
              geometry={helixResources.geometry}
              material={pt.strand === 0 ? helixResources.strandA : helixResources.strandB}
              raycast={() => null}
            />
          ))}
        </group>
      )}

      {isSelected && (
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          scale={isMembrane ? 1 : maxDim * 1.38}
          raycast={() => null}
        >
          <ringGeometry args={[0.92, 1.0, 64]} />
          <meshBasicMaterial
            color="#7dd3fc"
            transparent
            opacity={0.92}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
