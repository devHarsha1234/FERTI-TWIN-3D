import React, { useRef, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CameraPreset, CameraRequest } from '../hooks/useComponentInteraction';

interface CameraControlsProps {
  cameraRequest: CameraRequest;
  onUserInteract?: () => void;
}

const PRESET_VIEWS: Record<
  Exclude<CameraPreset, 'custom-focus'>,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  // View 1 — Complete Compact Machine Overview (1000 x 600 x 1150 mm envelope)
  iso: { pos: [1.28, 1.04, 1.62], target: [0.0, 0.52, 0.0] },
  // View 2 — Ingredient Dosing (2 L Tanks A/B + Dosing Pumps A/B + Inlet Tubing)
  dosing: { pos: [-0.28, 0.78, 0.65], target: [-0.335, 0.68, -0.135] },
  // View 3 — Mixing Vessel (24V Geared Motor, Shaft, Impeller, Load Cells, PT100, EC Probes)
  mixing: { pos: [0.35, 0.72, 0.68], target: [-0.05, 0.60, -0.135] },
  // View 4 — Discharge & Orange Nozzle (NC Filling Valve, Orange Nozzle, Gate & Bottle)
  filling: { pos: [0.24, 0.34, 0.56], target: [-0.05, 0.24, 0.195] },
  // View 5 — 500 mm Lab Conveyor & Left Timing Drive + 3 Blue-Face Sensors
  conveyor: { pos: [-0.26, 0.44, 0.98], target: [-0.04, 0.17, 0.195] },
  // View 6 — Electrical Control Panel (FX5U, GS2107 HMI, MXF100 PAC Prov., ESP32, 6A/16A MCBs)
  panel: { pos: [0.285, 0.68, 0.88], target: [0.285, 0.66, -0.135] },
  // Standard Orthographic-Style Views
  front: { pos: [0.0, 0.54, 1.72], target: [0.0, 0.52, 0.0] },
  rear: { pos: [0.0, 0.54, -1.72], target: [0.0, 0.52, 0.0] },
  left: { pos: [-1.76, 0.54, 0.02], target: [0.0, 0.52, 0.02] },
  right: { pos: [1.76, 0.54, 0.02], target: [0.0, 0.52, 0.02] },
  top: { pos: [0.0, 2.05, 0.04], target: [0.0, 0.40, 0.0] },
  closeup: { pos: [0.26, 0.44, 0.48], target: [-0.05, 0.26, 0.16] },
};

export const CameraControls: React.FC<CameraControlsProps> = ({
  cameraRequest,
  onUserInteract,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const targetPosRef = useRef(new THREE.Vector3(1.28, 1.04, 1.62));
  const targetLookRef = useRef(new THREE.Vector3(0.0, 0.52, 0.0));

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.target.set(0.0, 0.52, 0.0);
      controlsRef.current.update();
    }
  }, []);

  useEffect(() => {
    if (cameraRequest.preset === 'custom-focus' && cameraRequest.position && cameraRequest.target) {
      targetPosRef.current.set(...cameraRequest.position);
      targetLookRef.current.set(...cameraRequest.target);
      animatingRef.current = true;
      return;
    }

    const presetKey =
      cameraRequest.preset === 'custom-focus' ? 'iso' : cameraRequest.preset;
    const view = PRESET_VIEWS[presetKey];
    if (view) {
      targetPosRef.current.set(...view.pos);
      targetLookRef.current.set(...view.target);
      animatingRef.current = true;
    }
  }, [cameraRequest]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;

    const alpha = Math.min(1, delta * 5.8);
    camera.position.lerp(targetPosRef.current, alpha);
    controlsRef.current.target.lerp(targetLookRef.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(targetPosRef.current) < 0.008 &&
      controlsRef.current.target.distanceTo(targetLookRef.current) < 0.008
    ) {
      camera.position.copy(targetPosRef.current);
      controlsRef.current.target.copy(targetLookRef.current);
      controlsRef.current.update();
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      enableZoom
      enableRotate
      minDistance={0.18}
      maxDistance={5.5}
      minPolarAngle={0.05}
      maxPolarAngle={Math.PI / 2 - 0.02}
      onStart={() => {
        animatingRef.current = false;
        onUserInteract?.();
      }}
    />
  );
};
