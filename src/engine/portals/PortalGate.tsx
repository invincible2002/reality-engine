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

  // Rounded dark translucent pill background
  const padX = 16;
  const padY = 16;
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

  ctx.fillStyle = "rgba(8, 13, 26, 0.86)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  ctx.font = "600 32px ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "#f1f5f9";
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
 * Uses a native Three.js Sprite label (instead of DOM overlays) so labels obey 3D depth,
 * never punch through HUD drawers, and unmount cleanly on React 19.
 */
export function PortalGate({
  connection,
  position,
  rotation,
  scale,
  animate,
  onTravel,
}: PortalGateProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerDiscRef = useRef<THREE.Mesh>(null);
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

  useFrame((_, delta) => {
    if (!animate) return;
    const step = Math.min(delta, 0.05);
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += step * (hovered ? 0.9 : 0.35);
    }
    if (innerDiscRef.current) {
      innerDiscRef.current.rotation.z -= step * (hovered ? 1.2 : 0.45);
    }
  });

  const handleActivate = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onTravel(connection.portal.id);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setHovered(true);
    if (typeof document !== "undefined") document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    setHovered(false);
    if (typeof document !== "undefined") document.body.style.cursor = "auto";
  };

  return (
    <group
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

      <mesh rotation={[0, 0, Math.PI / 4]}>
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
          position={[0, 1.62, 0]}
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
