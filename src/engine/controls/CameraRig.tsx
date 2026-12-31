"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type ComponentRef } from "react";
import * as THREE from "three";
import { useRealityStore } from "@/store";

interface ActiveGlide {
  readonly startPos: THREE.Vector3;
  readonly endPos: THREE.Vector3;
  readonly startTarget: THREE.Vector3;
  readonly endTarget: THREE.Vector3;
  readonly startFov: number;
  readonly endFov: number;
  elapsed: number;
  readonly duration: number;
}

function easeOutCubic(t: number): number {
  return 1 - (1 - t) ** 3;
}

function applyPerspectiveFov(camera: THREE.Camera, fov: number): void {
  if (camera instanceof THREE.PerspectiveCamera && Number.isFinite(fov)) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

/**
 * OrbitControls wrapper with smooth camera transitions, safe bounds to prevent
 * clipping/unusable angles, user interruption handling, and reduced-motion support.
 */
export function CameraRig() {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const glideRef = useRef<ActiveGlide | null>(null);
  const getThree = useThree((state) => state.get);

  const cameraCommand = useRealityStore((s) => s.cameraCommand);
  const clearCameraCommand = useRealityStore((s) => s.clearCameraCommand);
  const reducedMotion = useRealityStore((s) => s.reducedMotion);
  const motionPaused = useRealityStore((s) => s.motionPaused);
  const activeWorldId = useRealityStore((s) => s.activeWorldId);

  const isMicro = activeWorldId === "micro-world";
  const maxDistance = activeWorldId === "cosmic-world" ? 115 : 68;
  const minDistance = activeWorldId === "cosmic-world" ? 4.5 : 3.2;
  const maxPolarAngle = activeWorldId === "origin-world" ? Math.PI * 0.49 : Math.PI * 0.92;

  useEffect(() => {
    if (!cameraCommand) return;
    const controls = controlsRef.current;
    const activeCamera = getThree().camera;
    const currentFov = activeCamera instanceof THREE.PerspectiveCamera ? activeCamera.fov : 50;
    const targetFov = cameraCommand.fov ?? currentFov;

    if (cameraCommand.kind === "zoom-step") {
      const target = controls
        ? controls.target.clone()
        : new THREE.Vector3(...cameraCommand.target);
      const offset = activeCamera.position.clone().sub(target);
      const currentDist = Math.max(0.1, offset.length());
      const factor = cameraCommand.zoomFactor ?? 1;
      const nextDist = THREE.MathUtils.clamp(currentDist * factor, minDistance, maxDistance);
      const endPos = target.clone().add(offset.normalize().multiplyScalar(nextDist));

      if (cameraCommand.immediate || reducedMotion || motionPaused) {
        activeCamera.position.copy(endPos);
        if (controls) {
          controls.update();
        } else {
          activeCamera.lookAt(target);
        }
        glideRef.current = null;
        clearCameraCommand();
        return;
      }

      glideRef.current = {
        startPos: activeCamera.position.clone(),
        endPos,
        startTarget: target.clone(),
        endTarget: target.clone(),
        startFov: currentFov,
        endFov: currentFov,
        elapsed: 0,
        duration: 0.35,
      };
      return;
    }

    if (cameraCommand.immediate || reducedMotion || motionPaused) {
      activeCamera.position.set(...cameraCommand.position);
      if (controls) {
        controls.target.set(...cameraCommand.target);
        controls.update();
      } else {
        activeCamera.lookAt(...cameraCommand.target);
      }
      applyPerspectiveFov(activeCamera, targetFov);
      glideRef.current = null;
      clearCameraCommand();
      return;
    }

    const startTarget = controls
      ? controls.target.clone()
      : new THREE.Vector3(...cameraCommand.target);

    glideRef.current = {
      startPos: activeCamera.position.clone(),
      endPos: new THREE.Vector3(...cameraCommand.position),
      startTarget,
      endTarget: new THREE.Vector3(...cameraCommand.target),
      startFov: currentFov,
      endFov: targetFov,
      elapsed: 0,
      duration: cameraCommand.kind === "focus-entity" ? 0.85 : 0.72,
    };
  }, [
    cameraCommand,
    clearCameraCommand,
    getThree,
    maxDistance,
    minDistance,
    motionPaused,
    reducedMotion,
  ]);

  useFrame((state, delta) => {
    const glide = glideRef.current;
    if (!glide) return;

    glide.elapsed += Math.min(delta, 0.05);
    const t = Math.min(1, glide.elapsed / glide.duration);
    const eased = easeOutCubic(t);

    state.camera.position.lerpVectors(glide.startPos, glide.endPos, eased);

    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerpVectors(glide.startTarget, glide.endTarget, eased);
      controls.update();
    } else {
      state.camera.lookAt(glide.endTarget);
    }

    applyPerspectiveFov(state.camera, THREE.MathUtils.lerp(glide.startFov, glide.endFov, eased));

    if (t >= 1) {
      glideRef.current = null;
      clearCameraCommand();
    }
  });

  const cancelGlideOnUserInput = () => {
    if (glideRef.current) {
      glideRef.current = null;
      clearCameraCommand();
    }
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!reducedMotion && !motionPaused}
      dampingFactor={0.07}
      enablePan
      enableRotate
      enableZoom
      minDistance={minDistance}
      maxDistance={maxDistance}
      minPolarAngle={isMicro ? 0.1 : 0.12}
      maxPolarAngle={maxPolarAngle}
      onStart={cancelGlideOnUserInput}
    />
  );
}
