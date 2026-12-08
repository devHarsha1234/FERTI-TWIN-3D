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
  // View 1 — Complete Machine Overview (Default Isometric)
  iso: { pos: [1.78, 1.44, 2.46], target: [0.08, 0.60, 0.04] },
  // View 2 — Ingredient Dosing (Tanks A/B + Dosing Pumps A/B + Inlet Tubing)
  dosing: { pos: [-0.30, 1.04, 0.90], target: [-0.38, 0.92, -0.14] },
  // View 3 — Mixing Vessel (24V Geared Motor, Shaft, Impeller, Load Cell, PT100, EC Probes)
  mixing: { pos: [0.54, 0.94, 1.04], target: [0.02, 0.85, -0.14] },
  // View 4 — Discharge & Filling (NC Solenoid, Pipe, Nozzle, Container & Filling Load Cell)
  filling: { pos: [0.34, 0.48, 0.74], target: [0.02, 0.30, 0.14] },
  // View 5 — Conveyor & Servo Positioning (Infeed, Servo Mechanism, Stationary Nest, Outfeed & Collection)
  conveyor: { pos: [0.10, 0.86, 1.66], target: [0.08, 0.25, 0.24] },
  // View 6 — Electrical Control Panel (PLC, HMI, PAC, Servo Amplifier & Protective Devices)
  panel: { pos: [0.48, 0.88, 1.10], target: [0.53, 0.84, -0.20] },
  // Standard Orthographic-Style Views
  front: { pos: [0.02, 0.72, 2.45], target: [0.02, 0.65, 0.0] },
  rear: { pos: [0.02, 0.72, -2.45], target: [0.02, 0.65, 0.0] },
  left: { pos: [-2.55, 0.72, 0.04], target: [0.0, 0.65, 0.04] },
  right: { pos: [2.55, 0.72, 0.04], target: [0.0, 0.65, 0.04] },
  top: { pos: [0.02, 2.95, 0.08], target: [0.02, 0.55, 0.02] },
  closeup: { pos: [0.38, 0.68, 0.66], target: [0.02, 0.55, 0.0] },
};

export const CameraControls: React.FC<CameraControlsProps> = ({
  cameraRequest,
  onUserInteract,
}) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const targetPosRef = useRef(new THREE.Vector3(1.78, 1.44, 2.46));
  const targetLookRef = useRef(new THREE.Vector3(0.08, 0.60, 0.04));

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.target.set(0.08, 0.60, 0.04);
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
