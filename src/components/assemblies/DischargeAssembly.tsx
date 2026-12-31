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

/**
 * Gravity-assisted discharge route from mixing vessel bottom (-50, 456, -135)
 * through NC 24V DC Solenoid Valve (-50, 376, -15) to overhead orange dispensing nozzle (-50, 338, +195).
 */
export const DischargeAssembly: React.FC<DischargeAssemblyProps> = ({
  interaction,
  telemetry,
}) => {
  const streamRef = useRef<THREE.Mesh>(null);
  const upperCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lowerCoreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const upperPts = useMemo(
    () => [
      new THREE.Vector3(-0.050, 0.456, -0.135),
      new THREE.Vector3(-0.050, 0.402, -0.115),
      new THREE.Vector3(-0.050, 0.378, -0.055),
      new THREE.Vector3(-0.050, 0.376, -0.015),
    ],
    []
  );
  const upperOuterGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 24, 0.0064, 12, false),
    [upperPts]
  );
  const upperCoreGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperPts), 24, 0.0044, 12, false),
    [upperPts]
  );

  const lowerPts = useMemo(
    () => [
      new THREE.Vector3(-0.050, 0.376, 0.002),
      new THREE.Vector3(-0.050, 0.370, 0.085),
      new THREE.Vector3(-0.050, 0.358, 0.165),
      new THREE.Vector3(-0.050, 0.348, 0.195),
    ],
    []
  );
  const lowerOuterGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.0060, 12, false),
    [lowerPts]
  );
  const lowerCoreGeom = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerPts), 28, 0.0040, 12, false),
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
      {/* BOTTOM OUTLET PIPE & DISCHARGE TUBING */}
      <ComponentModel
        id="discharge-pipe"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[-0.050, 0.456, -0.135]}>
          {/* Corrugated flexible elastomer/PTFE isolation bellows preventing rigid pipe bypass on 1x Load Cell */}
          <mesh position={[0, -0.012, 0]} castShadow>
            <cylinderGeometry args={[0.0115, 0.0115, 0.022, 16]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.006, 0]}>
            <torusGeometry args={[0.0125, 0.0022, 8, 18]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.016, 0]}>
            <torusGeometry args={[0.0125, 0.0022, 8, 18]} />
            <meshStandardMaterial color="#334155" roughness={0.8} />
          </mesh>
        </group>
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
        <FlowArrow
          position={[-0.050, 0.415, -0.085]}
          direction={[0, -0.45, 0.9]}
          color={liquidColor}
          active={telemetry.solenoidOpen}
          scale={0.85}
        />
        <FlowArrow
          position={[-0.050, 0.365, 0.110]}
          direction={[0, -0.18, 0.98]}
          color={liquidColor}
          active={telemetry.solenoidOpen}
          scale={0.85}
        />
      </ComponentModel>

      {/* NORMALLY CLOSED 24V DC SOLENOID VALVE */}
      <ComponentModel
        id="discharge-valve"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[-0.050, 0.376, -0.015]}>
          <mesh position={[0, 0.012, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.055, 0.065, 0.055]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.032, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.024, 0]} castShadow>
            <boxGeometry args={[0.030, 0.030, 0.030]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.042, 0]}>
            <cylinderGeometry args={[0.0075, 0.0075, 0.007, 14]} />
            <meshStandardMaterial
              color={telemetry.solenoidOpen ? '#22c55e' : '#ef4444'}
              emissive={telemetry.solenoidOpen ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.solenoidOpen ? 1.1 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* OVERHEAD ORANGE DISPENSING NOZZLE (Centered above conveyor filling position X = -50, Z = +195 mm) */}
      <ComponentModel
        id="filling-nozzle"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        {/* Cantilever mounting arm from front frame rail (Z = +5 -> +195 mm) */}
        <mesh position={[-0.020, 0.362, 0.100]} castShadow>
          <boxGeometry args={[0.016, 0.016, 0.215]} />
          <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
        </mesh>
        <mesh position={[-0.035, 0.362, 0.195]} castShadow>
          <boxGeometry args={[0.046, 0.016, 0.018]} />
          <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
        </mesh>
        <group position={[-0.050, 0.338, 0.195]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.022, 0.022, 0.055, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Bright orange overhead dispensing nozzle body per conveyor reference */}
          <mesh position={[0, 0.006, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.010, 0.024, 18]} />
            <meshStandardMaterial color="#ea580c" roughness={0.32} metalness={0.25} />
          </mesh>
          {/* Precision stainless dispense tip at Y = 324 mm (6 mm clear above bottle rim 318 mm) */}
          <mesh position={[0, -0.010, 0]} castShadow>
            <cylinderGeometry args={[0.007, 0.0045, 0.016, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.2} />
          </mesh>
          <FlowArrow
            position={[-0.024, -0.012, 0]}
            direction={[0, -1, 0]}
            color={liquidColor}
            active={telemetry.solenoidOpen}
            scale={0.78}
          />
          <mesh ref={streamRef} position={[0, -0.056, 0]} visible={false} userData={{ dynamicLiquid: true }}>
            <cylinderGeometry args={[0.0030, 0.0030, 0.088, 10]} />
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
