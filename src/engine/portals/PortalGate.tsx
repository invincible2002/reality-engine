"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { ResolvedPortalConnection } from "@/core/graph";
import type { Vec3 } from "@/core/schema";

interface PortalGateProps {
  readonly connection: ResolvedPortalConnection;
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly scale: number;
  readonly animate: boolean;
  readonly onTravel: (portalId: string) => void;
}

const _worldPos = new THREE.Vector3();

function createPortalLabelTexture(label: string, accentColor: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;

  const width = 512;
  const height = 112;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, width, height);

  const padX = 14;
  const padY = 14;
  const w = width - padX * 2;
  const h = height - padY * 2;
  const r = h / 2;

  ctx.beginPath();
  ctx.moveTo(padX + r, padY);
  ctx.lineTo(padX + w - r, padY);
  ctx.arc(padX + w - r, padY + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(padX + r, padY + h);
  ctx.arc(padX + r, padY + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();

  ctx.fillStyle = "rgba(6, 11, 22, 0.92)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.font = "600 33px ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`${label}  ↗`, width / 2, height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Visually distinctive interactive 3D portal anchored to a validated WorldGraph edge.
 * Uses a native Three.js Sprite label with gentle distance-adaptive scaling so labels
 * remain readable across camera distances, respect HUD z-order, and avoid React 19
 * DOM-portal unmount races.
 */
export function PortalGate({
  connection,
  position,
  rotation,
  scale,
  animate,
  onTravel,
}: PortalGateProps) {
  const groupRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerDiscRef = useRef<THREE.Mesh>(null);
  const labelSpriteRef = useRef<THREE.Sprite>(null);
  const hoveredRef = useRef<boolean>(false);
  const [hovered, setHovered] = useState(false);

  const color = connection.portal.color ?? "#60a5fa";

  const labelTexture = useMemo(
    () => createPortalLabelTexture(connection.portal.label, color),
    [connection.portal.label, color],
  );

  useEffect(() => {
    return () => {
      labelTexture?.dispose();
    };
  }, [labelTexture]);

  useEffect(() => {
    return () => {
      if (hoveredRef.current && typeof document !== "undefined") {
        document.body.style.cursor = "auto";
        hoveredRef.current = false;
      }
    };
  }, []);

  useFrame((state, delta) => {
    if (animate) {
      const step = Math.min(delta, 0.05);
      if (outerRingRef.current) {
        outerRingRef.current.rotation.z += step * (hovered ? 0.9 : 0.35);
      }
      if (innerDiscRef.current) {
        innerDiscRef.current.rotation.z -= step * (hovered ? 1.2 : 0.45);
      }
    }

    const sprite = labelSpriteRef.current;
    const group = groupRef.current;
    if (sprite && group) {
      group.getWorldPosition(_worldPos);
      const distance = state.camera.position.distanceTo(_worldPos);
      // Keep local label scale comfortable across zoom levels without blowing up or vanishing.
      const adaptiveFactor = THREE.MathUtils.clamp(
        (distance / 32) * (2 / Math.max(scale, 0.5)),
        0.78,
        1.55,
      );
      sprite.scale.set(3.2 * adaptiveFactor, 0.7 * adaptiveFactor, 1);
      sprite.position.y = 1.48 + 0.22 * adaptiveFactor;
    }
  });

  const handleActivate = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    onTravel(connection.portal.id);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    hoveredRef.current = true;
    setHovered(true);
    if (typeof document !== "undefined") document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    hoveredRef.current = false;
    setHovered(false);
    if (typeof document !== "undefined") document.body.style.cursor = "auto";
  };

  return (
    <group
      ref={groupRef}
      name={`portal-${connection.portal.id}`}
      position={position}
      rotation={rotation}
      scale={hovered ? scale * 1.07 : scale}
    >
      <mesh
        ref={outerRingRef}
        onClick={handleActivate}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <torusGeometry args={[1.08, 0.085, 16, 56]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 1.9 : 1.1}
          metalness={0.55}
          roughness={0.28}
        />
      </mesh>

      <mesh
        ref={innerDiscRef}
        onClick={handleActivate}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <circleGeometry args={[0.98, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={hovered ? 0.32 : 0.16}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <mesh rotation={[0, 0, Math.PI / 4]} raycast={() => null}>
        <ringGeometry args={[1.2, 1.26, 4]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.44}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <pointLight color={color} intensity={hovered ? 14 : 7} distance={16} decay={2} />

      {labelTexture && (
        <sprite
          ref={labelSpriteRef}
          position={[0, 1.7, 0]}
          scale={[3.2, 0.7, 1]}
          onClick={handleActivate}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
        >
          <spriteMaterial map={labelTexture} transparent depthWrite={false} sizeAttenuation />
        </sprite>
      )}
    </group>
  );
}
