"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { getOutgoingPortals, getWorldById } from "@/core/graph";
import type { QualityPreset } from "@/engine/disposal/quality";
import { PortalGate } from "@/engine/portals/PortalGate";
import { useRealityStore } from "@/store";
import { AtmosphereLayer } from "./AtmosphereLayer";
import { RelationshipEdges } from "./RelationshipEdges";
import { WorldEntityMesh } from "./WorldEntityMesh";

interface WorldRendererProps {
  readonly preset: QualityPreset;
}

/**
 * Renders the active validated WorldSpec dynamically from Zustand store state,
 * including realm-specific architectural/orbital/condenser accents, entity meshes,
 * semantic relationship connectors, and interactive portals mapped to real WorldGraph edges.
 */
export function WorldRenderer({ preset }: WorldRendererProps) {
  const rootRef = useRef<THREE.Group>(null);

  const worldGraph = useRealityStore((s) => s.worldGraph);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);
  const customPlansByWorldId = useRealityStore((s) => s.customPlansByWorldId);
  const selectedEntityId = useRealityStore((s) => s.selectedEntityId);
  const hoveredEntityId = useRealityStore((s) => s.hoveredEntityId);
  const reducedMotion = useRealityStore((s) => s.reducedMotion);
  const motionPaused = useRealityStore((s) => s.motionPaused);
  const selectEntity = useRealityStore((s) => s.selectEntity);
  const setHoveredEntity = useRealityStore((s) => s.setHoveredEntity);
  const travelThroughPortal = useRealityStore((s) => s.travelThroughPortal);

  const world = useMemo(
    () => (worldGraph && activeWorldId ? getWorldById(worldGraph, activeWorldId) : undefined),
    [worldGraph, activeWorldId],
  );

  const activePlan = activeWorldId ? customPlansByWorldId[activeWorldId] : undefined;

  const outgoingPortals = useMemo(
    () => (worldGraph && activeWorldId ? getOutgoingPortals(worldGraph, activeWorldId) : []),
    [worldGraph, activeWorldId],
  );

  const portalEntityIds = useMemo(() => {
    const ids = new Set<string>();
    for (const connection of outgoingPortals) {
      if (connection.anchorEntityId) {
        ids.add(connection.anchorEntityId);
      }
    }
    return ids;
  }, [outgoingPortals]);

  const animate = !reducedMotion && !motionPaused;

  if (!world) return null;

  const isOrigin = world.id === "origin-world";
  const isCosmic = world.id === "cosmic-world";
  const isMicro = world.id === "micro-world";

  const orbitRadii = isCosmic
    ? world.entities
        .map((entity) => entity.metadata?.orbitRadius)
        .filter((value): value is number => typeof value === "number" && value > 0)
    : [];

  return (
    <group ref={rootRef} key={world.id} name={`world-${world.id}`}>
      <AtmosphereLayer world={world} preset={preset} animate={animate} />

      {/* Realm-specific spatial framing elements */}
      {isOrigin && (
        <group name="origin-architectural-accents">
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -1.24, 0]} raycast={() => null}>
            <ringGeometry args={[17.7, 18.35, 72]} />
            <meshStandardMaterial
              color="#d4a373"
              emissive="#9a6b3e"
              emissiveIntensity={0.45}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} raycast={() => null}>
            <ringGeometry args={[7.6, 7.82, 64]} />
            <meshStandardMaterial
              color="#7dd3fc"
              emissive="#3b82f6"
              emissiveIntensity={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, 1.3, 0]} raycast={() => null}>
            <cylinderGeometry args={[0.04, 0.24, 4.4, 16]} />
            <meshBasicMaterial color="#e7c69c" transparent opacity={0.14} depthWrite={false} />
          </mesh>
        </group>
      )}

      {isCosmic && orbitRadii.length > 0 && (
        <group name="cosmic-orbit-paths">
          {orbitRadii.map((radius) => (
            <mesh key={radius} rotation={[Math.PI / 2, 0, 0]} raycast={() => null}>
              <ringGeometry args={[radius - 0.04, radius + 0.04, 96]} />
              <meshBasicMaterial
                color="#6a85b6"
                transparent
                opacity={0.28}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {isMicro && (
        <group name="micro-condenser-rings">
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -7.2, 0]} raycast={() => null}>
            <ringGeometry args={[6, 6.25, 64]} />
            <meshBasicMaterial color="#4dd4c6" transparent opacity={0.24} side={THREE.DoubleSide} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -7.2, 0]} raycast={() => null}>
            <ringGeometry args={[12.2, 12.45, 72]} />
            <meshBasicMaterial color="#7de2d1" transparent opacity={0.16} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Semantic relationship connectors for planned/generated worlds */}
      {activePlan && activePlan.relationships.length > 0 && (
        <RelationshipEdges
          entities={world.entities}
          relationships={activePlan.relationships}
          selectedEntityId={selectedEntityId}
          animate={animate}
        />
      )}

      {/* World entities (skip raw portal-anchor placeholder meshes rendered by PortalGate) */}
      {world.entities
        .filter((entity) => !portalEntityIds.has(entity.id))
        .map((entity) => (
          <WorldEntityMesh
            key={entity.id}
            entity={entity}
            worldSeed={world.seed}
            preset={preset}
            isSelected={selectedEntityId === entity.id}
            isHovered={hoveredEntityId === entity.id}
            animate={animate}
            onSelect={(id) => selectEntity(id, { openInspector: true })}
            onHoverChange={setHoveredEntity}
          />
        ))}

      {/* Interconnected WorldGraph portals */}
      {outgoingPortals.map((connection, index) => {
        const anchorEntity = connection.anchorEntityId
          ? world.entities.find((entity) => entity.id === connection.anchorEntityId)
          : undefined;
        const angle = (index / Math.max(1, outgoingPortals.length)) * Math.PI * 2;
        const position =
          anchorEntity?.transform.position ??
          ([Math.cos(angle) * 10, 2.6, Math.sin(angle) * 10] as [number, number, number]);
        const rotation =
          anchorEntity?.transform.rotation ?? ([0, -angle, 0] as [number, number, number]);
        const scale = anchorEntity?.transform.scale[0] ?? 1.8;

        return (
          <PortalGate
            key={connection.portal.id}
            connection={connection}
            position={position}
            rotation={rotation}
            scale={scale}
            animate={animate}
            onTravel={travelThroughPortal}
          />
        );
      })}
    </group>
  );
}
