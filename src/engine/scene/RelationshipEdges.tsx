"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { EntityRelationshipType, SemanticRelationship } from "@/core/planning";
import type { WorldEntity } from "@/core/schema";
import { disposeGeometry, disposeMaterial } from "@/engine/disposal/dispose";

interface RelationshipEdgesProps {
  readonly entities: readonly WorldEntity[];
  readonly relationships: readonly SemanticRelationship[];
  readonly selectedEntityId: string | null;
  readonly animate: boolean;
}

const RELATION_COLORS: Readonly<Record<EntityRelationshipType, string>> = {
  contains: "#60a5fa",
  "part-of": "#93c5fd",
  "connected-to": "#38bdf8",
  orbits: "#a78bfa",
  "depends-on": "#f59e0b",
  produces: "#34d399",
  "interacts-with": "#f472b6",
  "related-to": "#94a3b8",
};

interface BuiltEdge {
  readonly id: string;
  readonly curve: THREE.CatmullRomCurve3;
  readonly line: THREE.Line;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.LineBasicMaterial;
  readonly pulseColor: string;
  readonly emphasized: boolean;
  readonly phase: number;
}

/**
 * Renders subtle curved 3D relationship connectors with animated directional flow pulses
 * derived from SemanticWorldPlan.relationships. Never stores Three.js objects in Zustand.
 */
export function RelationshipEdges({
  entities,
  relationships,
  selectedEntityId,
  animate,
}: RelationshipEdgesProps) {
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const pulseGeometry = useMemo(() => new THREE.SphereGeometry(0.11, 10, 10), []);

  const edges = useMemo<BuiltEdge[]>(() => {
    const entityMap = new Map(entities.map((entity) => [entity.id, entity]));
    const built: BuiltEdge[] = [];

    relationships.forEach((rel, index) => {
      const source = entityMap.get(rel.sourceEntityId);
      const target = entityMap.get(rel.targetEntityId);
      if (!source || !target) return;

      const start = new THREE.Vector3(...source.transform.position);
      const end = new THREE.Vector3(...target.transform.position);
      const dist = start.distanceTo(end);
      if (dist < 0.05) return;

      const mid = start.clone().add(end).multiplyScalar(0.5);
      const arcLift = Math.min(2.4, Math.max(0.45, dist * 0.16));
      mid.y += arcLift;

      const curve = new THREE.CatmullRomCurve3([start, mid, end]);
      const points = curve.getPoints(28);
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const emphasized =
        selectedEntityId !== null &&
        (rel.sourceEntityId === selectedEntityId || rel.targetEntityId === selectedEntityId);
      const colorHex = RELATION_COLORS[rel.type];
      const material = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: emphasized ? 0.92 : selectedEntityId ? 0.18 : 0.42,
        depthWrite: false,
      });

      const line = new THREE.Line(geometry, material);
      line.raycast = () => {};

      built.push({
        id: rel.id,
        curve,
        line,
        geometry,
        material,
        pulseColor: colorHex,
        emphasized,
        phase: (index * 0.27) % 1,
      });
    });

    return built;
  }, [entities, relationships, selectedEntityId]);

  useEffect(() => {
    return () => {
      for (const edge of edges) {
        disposeGeometry(edge.geometry);
        disposeMaterial(edge.material);
      }
    };
  }, [edges]);

  useEffect(() => {
    return () => {
      disposeGeometry(pulseGeometry);
    };
  }, [pulseGeometry]);

  const pulseMaterials = useMemo(() => {
    return edges.map(
      (edge) =>
        new THREE.MeshBasicMaterial({
          color: edge.pulseColor,
          transparent: true,
          opacity: edge.emphasized ? 0.95 : 0.65,
          depthWrite: false,
        }),
    );
  }, [edges]);

  useEffect(() => {
    return () => {
      for (const mat of pulseMaterials) {
        disposeMaterial(mat);
      }
    };
  }, [pulseMaterials]);

  useFrame((state) => {
    if (!animate) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < edges.length; i += 1) {
      const edge = edges[i];
      const mesh = pulseRefs.current[i];
      if (!edge || !mesh) continue;
      const u = (t * 0.22 + edge.phase) % 1;
      edge.curve.getPoint(u, mesh.position);
    }
  });

  if (edges.length === 0) return null;

  return (
    <group name="semantic-relationship-edges">
      {edges.map((edge, idx) => (
        <group key={edge.id}>
          <primitive object={edge.line} />
          <mesh
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
            geometry={pulseGeometry}
            material={pulseMaterials[idx]}
            position={edge.curve.getPoint(edge.phase).toArray()}
            raycast={() => null}
          />
        </group>
      ))}
    </group>
  );
}
