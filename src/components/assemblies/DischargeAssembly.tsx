import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';

interface DischargeAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

export const DischargeAssembly: React.FC<DischargeAssemblyProps> = ({
  interaction,
  telemetry,
}) => {
  const streamRef = useRef<THREE.Mesh>(null);
  const upperCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lowerCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  // Gravity-fed downward pipe: Vessel bottom (0.02, 0.505, -0.14) -> NC Solenoid (0.02, 0.435, -0.02)
  const upperPts = useMemo(
    () => [
      new THREE.Vector3(0.02, 0.505, -0.14),
      new THREE.Vector3(0.02, 0.465, -0.12),
      new THREE.Vector3(0.02, 0.438, -0.05),
      new THREE.Vector3(0.02, 0.435, -0.02),
    ],
    []
  );
  const upperOuterGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 24, 0.0068, 12, false),
    [upperPts]
  );
  const upperCoreGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 24, 0.0046, 12, false),
    [upperPts]
  );

  // Downward sloped discharge line: NC Solenoid (0.02, 0.435, 0.00) -> Filling Nozzle (0.02, 0.398, 0.24)
  const lowerPts = useMemo(
    () => [
      new THREE.Vector3(0.02, 0.435, 0.0),
      new THREE.Vector3(0.02, 0.43, 0.10),
      new THREE.Vector3(0.02, 0.418, 0.21),
      new THREE.Vector3(0.02, 0.398, 0.24),
    ],
    []
  );
  const lowerOuterGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.0064, 12, false),
    [lowerPts]
  );
  const lowerCoreGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.0042, 12, false),
    [lowerPts]
  );

  const hasBatchInVessel = telemetry.vesselLevel > 0.01;
  const liquidColor = telemetry.dischargeLiquidColor;

  useFrame((state) => {
    const pulse = 0.45 + 0.3 * Math.sin(state.clock.elapsedTime * 10);
    if (streamRef.current) {
      streamRef.current.visible = telemetry.solenoidOpen;
      streamRef.current.scale.x = 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 18);
      streamRef.current.scale.z = streamRef.current.scale.x;
    }
    if (upperCoreMatRef.current) {
      upperCoreMatRef.current.color.set(hasBatchInVessel ? liquidColor : '#cbd5e1');
      upperCoreMatRef.current.emissive.set(telemetry.solenoidOpen ? liquidColor : '#000000');
      upperCoreMatRef.current.emissiveIntensity = telemetry.solenoidOpen ? pulse : 0;
      upperCoreMatRef.current.opacity = telemetry.solenoidOpen
        ? 0.96
        : hasBatchInVessel
        ? 0.42
        : 0.08;
    }
    if (lowerCoreMatRef.current) {
      lowerCoreMatRef.current.color.set(liquidColor);
      lowerCoreMatRef.current.emissive.set(telemetry.solenoidOpen ? liquidColor : '#000000');
      lowerCoreMatRef.current.emissiveIntensity = telemetry.solenoidOpen ? pulse : 0;
      lowerCoreMatRef.current.opacity = telemetry.solenoidOpen ? 0.96 : 0.08;
    }
  });

  return (
    <group>
      {/* 24. BOTTOM OUTLET PIPE & DISCHARGE TUBING */}
      <ComponentModel
        id="discharge-pipe"
        explodeOffset={[0, -0.03, 0.06]}
        interaction={interaction}
      >
        <mesh geometry={upperOuterGeom}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.42} roughness={0.22} depthWrite={false} />
        </mesh>
        <mesh geometry={lowerOuterGeom}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.42} roughness={0.22} depthWrite={false} />
        </mesh>
        <mesh geometry={upperCoreGeom} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={upperCoreMatRef}
            color={liquidColor}
            roughness={0.25}
            transparent
            opacity={0.12}
          />
        </mesh>
        <mesh geometry={lowerCoreGeom} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={lowerCoreMatRef}
            color={liquidColor}
            roughness={0.25}
            transparent
            opacity={0.08}
          />
        </mesh>
        {/* Visible downward liquid flow arrows (active ONLY when solenoid valve is open) */}
        <FlowArrow
          position={[0.02, 0.475, -0.09]}
          direction={[0, -0.45, 0.9]}
          color={liquidColor}
          active={telemetry.solenoidOpen}
        />
        <FlowArrow
          position={[0.02, 0.425, 0.13]}
          direction={[0, -0.2, 0.98]}
          color={liquidColor}
          active={telemetry.solenoidOpen}
        />
      </ComponentModel>

      {/* 25. NORMALLY CLOSED 24V DC SOLENOID VALVE */}
      <ComponentModel
        id="discharge-valve"
        explodeOffset={[0.06, -0.02, 0.04]}
        interaction={interaction}
      >
        <group position={[0.02, 0.435, -0.02]}>
          <mesh position={[0, 0.015, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.065, 0.075, 0.065]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.036, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.028, 0]} castShadow>
            <boxGeometry args={[0.034, 0.034, 0.034]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
          </mesh>
          {/* Status Indicator (Red = NC Closed, Green = Energized Open) */}
          <mesh position={[0, 0.048, 0]}>
            <cylinderGeometry args={[0.0085, 0.0085, 0.008, 14]} />
            <meshStandardMaterial
              color={telemetry.solenoidOpen ? '#22c55e' : '#ef4444'}
              emissive={telemetry.solenoidOpen ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.solenoidOpen ? 1.1 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 26. CONTAINER FILLING NOZZLE (Directly above stationary weighing nest) */}
      <ComponentModel
        id="filling-nozzle"
        explodeOffset={[0, 0.06, 0.10]}
        interaction={interaction}
      >
        <mesh position={[0.06, 0.415, 0.12]} castShadow>
          <boxGeometry args={[0.018, 0.018, 0.26]} />
          <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
        </mesh>
        <mesh position={[0.04, 0.415, 0.24]} castShadow>
          <boxGeometry args={[0.058, 0.018, 0.02]} />
          <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
        </mesh>
        <group position={[0.02, 0.39, 0.24]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.024, 0.024, 0.055, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.01, 0.006, 0.034, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.2} />
          </mesh>
          <FlowArrow
            position={[-0.028, -0.015, 0]}
            direction={[0, -1, 0]}
            color={liquidColor}
            active={telemetry.solenoidOpen}
            scale={0.85}
          />
          {/* Animated liquid filling stream in exact calculated final mixture color */}
          <mesh ref={streamRef} position={[0, -0.052, 0]} visible={false} userData={{ dynamicLiquid: true }}>
            <cylinderGeometry args={[0.0034, 0.0034, 0.102, 10]} />
            <meshStandardMaterial
              color={liquidColor}
              emissive={liquidColor}
              emissiveIntensity={0.35}
              transparent
              opacity={0.92}
            />
          </mesh>
        </group>
      </ComponentModel>
    </group>
  );
};
