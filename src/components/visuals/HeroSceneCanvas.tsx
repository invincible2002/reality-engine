"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import * as THREE from "three";
import { generateParticleField } from "@/core/procedural";
import { useWebGLCapability } from "@/engine/controls/useWebGLCapability";
import { disposeGeometry, disposeMaterial } from "@/engine/disposal/dispose";
import { RealityErrorBoundary } from "@/engine/RealityErrorBoundary";

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotionSnapshot, () => false);
}

function createCoreGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(224, 244, 255, 0.92)");
  grad.addColorStop(0.22, "rgba(96, 165, 250, 0.45)");
  grad.addColorStop(0.55, "rgba(129, 140, 248, 0.14)");
  grad.addColorStop(1, "rgba(6, 11, 25, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

interface HeroClusterProps {
  readonly reducedMotion: boolean;
}

function HeroAstrolabe({ reducedMotion }: HeroClusterProps) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Group>(null);
  const ringBRef = useRef<THREE.Group>(null);
  const ringCRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const resources = useMemo(() => {
    const coreGeo = new THREE.DodecahedronGeometry(1.18, 0);
    const coreMat = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      emissive: "#38bdf8",
      emissiveIntensity: 0.48,
      metalness: 0.8,
      roughness: 0.22,
    });

    const shellGeo = new THREE.IcosahedronGeometry(1.88, 1);
    const shellMat = new THREE.MeshBasicMaterial({
      color: "#7dd3fc",
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    });

    const ringAGeo = new THREE.TorusGeometry(2.85, 0.022, 16, 128);
    const ringAMat = new THREE.MeshStandardMaterial({
      color: "#60a5fa",
      emissive: "#3b82f6",
      emissiveIntensity: 0.65,
      metalness: 0.6,
      roughness: 0.3,
      transparent: true,
      opacity: 0.72,
    });

    const ringBGeo = new THREE.TorusGeometry(3.65, 0.018, 16, 128);
    const ringBMat = new THREE.MeshStandardMaterial({
      color: "#a78bfa",
      emissive: "#6366f1",
      emissiveIntensity: 0.45,
      metalness: 0.55,
      roughness: 0.35,
      transparent: true,
      opacity: 0.58,
    });

    const ringCGeo = new THREE.TorusGeometry(4.45, 0.012, 12, 128);
    const ringCMat = new THREE.MeshStandardMaterial({
      color: "#2dd4bf",
      emissive: "#0d9488",
      emissiveIntensity: 0.4,
      metalness: 0.45,
      roughness: 0.4,
      transparent: true,
      opacity: 0.42,
    });

    const nodeGeo = new THREE.SphereGeometry(0.18, 24, 24);
    const originNodeMat = new THREE.MeshStandardMaterial({
      color: "#fde68a",
      emissive: "#f59e0b",
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const cosmicNodeMat = new THREE.MeshStandardMaterial({
      color: "#93c5fd",
      emissive: "#3b82f6",
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });
    const microNodeMat = new THREE.MeshStandardMaterial({
      color: "#5eead4",
      emissive: "#14b8a6",
      emissiveIntensity: 0.95,
      roughness: 0.25,
    });

    const particleData = generateParticleField("hero-astrolabe-v1", 260, 4.2, 12.5, 0.75);
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particleData.positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: "#cbd8f6",
      size: 0.055,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });

    const glowTexture = createCoreGlowTexture();

    return {
      coreGeo,
      coreMat,
      shellGeo,
      shellMat,
      ringAGeo,
      ringAMat,
      ringBGeo,
      ringBMat,
      ringCGeo,
      ringCMat,
      nodeGeo,
      originNodeMat,
      cosmicNodeMat,
      microNodeMat,
      particleGeo,
      particleMat,
      glowTexture,
    };
  }, []);

  useEffect(() => {
    return () => {
      disposeGeometry(resources.coreGeo);
      disposeMaterial(resources.coreMat);
      disposeGeometry(resources.shellGeo);
      disposeMaterial(resources.shellMat);
      disposeGeometry(resources.ringAGeo);
      disposeMaterial(resources.ringAMat);
      disposeGeometry(resources.ringBGeo);
      disposeMaterial(resources.ringBMat);
      disposeGeometry(resources.ringCGeo);
      disposeMaterial(resources.ringCMat);
      disposeGeometry(resources.nodeGeo);
      disposeMaterial(resources.originNodeMat);
      disposeMaterial(resources.cosmicNodeMat);
      disposeMaterial(resources.microNodeMat);
      disposeGeometry(resources.particleGeo);
      disposeMaterial(resources.particleMat);
      resources.glowTexture?.dispose();
    };
  }, [resources]);

  useFrame((state, rawDelta) => {
    if (reducedMotion) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (groupRef.current) {
      const targetRotY = state.pointer.x * 0.22;
      const targetRotX = -state.pointer.y * 0.14;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        0.04,
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        0.04,
      );
      groupRef.current.position.y = Math.sin(t * 0.45) * 0.14;
    }

    if (innerRef.current) {
      innerRef.current.rotation.y += delta * 0.22;
      innerRef.current.rotation.x += delta * 0.08;
    }
    if (shellRef.current) {
      shellRef.current.rotation.y -= delta * 0.1;
      shellRef.current.rotation.z += delta * 0.05;
    }
    if (ringARef.current) {
      ringARef.current.rotation.z += delta * 0.18;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z -= delta * 0.12;
    }
    if (ringCRef.current) {
      ringCRef.current.rotation.z += delta * 0.07;
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y += delta * 0.025;
    }
  });

  return (
    <>
      <ambientLight intensity={0.35} />
      <hemisphereLight args={["#93c5fd", "#060b19", 0.55]} />
      <directionalLight position={[8, 10, 8]} intensity={2.2} color="#f1f5ff" />
      <directionalLight position={[-8, -6, -6]} intensity={0.85} color="#7dd3fc" />

      <group ref={groupRef}>
        {resources.glowTexture && (
          <sprite scale={[5.4, 5.4, 1]}>
            <spriteMaterial
              map={resources.glowTexture}
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        )}

        <mesh ref={innerRef} geometry={resources.coreGeo} material={resources.coreMat} />
        <mesh ref={shellRef} geometry={resources.shellGeo} material={resources.shellMat} />

        <group ref={ringARef} rotation={[Math.PI * 0.36, 0.22, 0.1]}>
          <mesh geometry={resources.ringAGeo} material={resources.ringAMat} />
          <mesh
            position={[2.85, 0, 0]}
            geometry={resources.nodeGeo}
            material={resources.cosmicNodeMat}
          />
        </group>

        <group ref={ringBRef} rotation={[Math.PI * 0.58, -0.45, 0.4]}>
          <mesh geometry={resources.ringBGeo} material={resources.ringBMat} />
          <mesh
            position={[-3.65, 0, 0]}
            geometry={resources.nodeGeo}
            material={resources.originNodeMat}
          />
        </group>

        <group ref={ringCRef} rotation={[Math.PI * 0.24, 0.68, -0.35]}>
          <mesh geometry={resources.ringCGeo} material={resources.ringCMat} />
          <mesh
            position={[0, 4.45, 0]}
            geometry={resources.nodeGeo}
            material={resources.microNodeMat}
          />
        </group>

        <points
          ref={particlesRef}
          geometry={resources.particleGeo}
          material={resources.particleMat}
        />
      </group>
    </>
  );
}

function HeroFallbackGraphic() {
  return (
    <div
      className="flex h-full w-full items-center justify-center"
      aria-hidden="true"
      data-testid="hero-scene-fallback"
    >
      <svg viewBox="0 0 420 420" className="h-full max-h-[26rem] w-full max-w-[26rem]">
        <defs>
          <radialGradient id="hero-core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
            <stop offset="30%" stopColor="#60a5fa" stopOpacity="0.32" />
            <stop offset="70%" stopColor="#6366f1" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#060b19" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="210" cy="210" r="185" fill="url(#hero-core-glow)" />
        <ellipse
          cx="210"
          cy="210"
          rx="140"
          ry="58"
          fill="none"
          stroke="#60a5fa"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          transform="rotate(-22 210 210)"
        />
        <ellipse
          cx="210"
          cy="210"
          rx="168"
          ry="74"
          fill="none"
          stroke="#a78bfa"
          strokeOpacity="0.45"
          strokeWidth="1.1"
          transform="rotate(28 210 210)"
        />
        <ellipse
          cx="210"
          cy="210"
          rx="188"
          ry="92"
          fill="none"
          stroke="#2dd4bf"
          strokeOpacity="0.32"
          strokeWidth="1"
          transform="rotate(-58 210 210)"
        />
        <polygon
          points="210,152 260,181 260,239 210,268 160,239 160,181"
          fill="rgba(56,189,248,0.14)"
          stroke="#7dd3fc"
          strokeWidth="1.4"
        />
        <circle cx="210" cy="210" r="18" fill="#e0f2fe" />
        <circle cx="338" cy="158" r="6" fill="#60a5fa" />
        <circle cx="72" cy="134" r="6" fill="#f5c16c" />
        <circle cx="255" cy="368" r="5" fill="#2dd4bf" />
      </svg>
    </div>
  );
}

/**
 * Interactive Three.js hero centerpiece reusing existing procedural particles and disposal helpers.
 * Automatically honors prefers-reduced-motion and degrades gracefully when WebGL is unavailable.
 */
export function HeroSceneCanvas() {
  const webglState = useWebGLCapability();
  const reducedMotion = usePrefersReducedMotion();
  const [contextLost, setContextLost] = useState(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    cleanupRef.current?.();
    const canvas = gl.domElement;

    const onLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };

    canvas.addEventListener("webglcontextlost", onLost, false);
    canvas.addEventListener("webglcontextrestored", onRestored, false);
    cleanupRef.current = () => {
      canvas.removeEventListener("webglcontextlost", onLost, false);
      canvas.removeEventListener("webglcontextrestored", onRestored, false);
    };
  }, []);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  if (webglState === "unsupported" || contextLost) {
    return <HeroFallbackGraphic />;
  }

  if (webglState === "checking") {
    return <HeroFallbackGraphic />;
  }

  return (
    <RealityErrorBoundary>
      <div className="h-full w-full" data-testid="hero-scene-canvas">
        <Canvas
          role="img"
          aria-label="Interactive orbital scientific structure representing connected 3D worlds"
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.9, 10.6], fov: 44, near: 0.1, far: 100 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
          onCreated={handleCreated}
        >
          <HeroAstrolabe reducedMotion={reducedMotion} />
        </Canvas>
      </div>
    </RealityErrorBoundary>
  );
}
