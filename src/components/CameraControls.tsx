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
  // View 1 — Complete Compact Machine Overview (730 x 560 x 1202 mm envelope)
  iso: { pos: [1.18, 1.02, 1.48], target: [0.05, 0.56, -0.02] },
  // View 2 — Relocated Upper Assembly B Tanks & Front Gravity Valves Centered Over Mixing Vessel
  dosing: { pos: [-0.02, 1.06, 0.62], target: [-0.05, 1.02, -0.11] },
  // View 3 — Mixing Assembly (Unchanged HG-KNS23 Servo, Impeller, 1x Load Cell, PT100, EC Probes)
  mixing: { pos: [0.35, 0.74, 0.68], target: [-0.05, 0.64, -0.135] },
  // View 4 — Discharge & Orange Nozzle (NC Filling Valve, Orange Nozzle, Gate & Bottle)
  filling: { pos: [0.24, 0.34, 0.56], target: [-0.05, 0.24, 0.195] },
  // View 5 — 500 mm Lab Conveyor & Left Timing Drive + 3 Blue-Face Sensors
  conveyor: { pos: [-0.26, 0.44, 0.98], target: [-0.04, 0.17, 0.195] },
  // View 6 — Compact Electrical Control Panel (300 x 260 x 860 mm: FX5U, GS2107 HMI, MR-JET-20G, Safety Relay)
  panel: { pos: [0.25, 0.68, 0.80], target: [0.25, 0.66, -0.14] },
  // Standard Orthographic-Style Views
  front: { pos: [0.05, 0.56, 1.56], target: [0.05, 0.56, 0.0] },
  rear: { pos: [0.05, 0.56, -1.56], target: [0.05, 0.56, 0.0] },
  left: { pos: [-1.58, 0.56, -0.02], target: [0.05, 0.56, -0.02] },
  right: { pos: [1.58, 0.56, -0.02], target: [0.05, 0.56, -0.02] },
  top: { pos: [0.05, 1.95, 0.04], target: [0.05, 0.42, 0.0] },
  closeup: { pos: [0.26, 0.44, 0.48], target: [-0.05, 0.26, 0.16] },
  // View 7 — Packed Transport / Disassembled Modular Array
  transport: { pos: [0.78, 1.32, 1.95], target: [-0.06, 0.38, 0.08] },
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
