import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';
import { getMeniscusHighlightColor } from '../../utils/liquidColorMixing';
import { MACHINE_LAYOUT } from '../../config/machineConfig';

interface DosingAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

function makeTubeGeom(pts: [number, number, number][], radius = 0.0046): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.15
  );
  return new THREE.TubeGeometry(curve, 32, radius, 12, false);
}

/**
 * Gravity-Fed Ingredient Storage & NC Solenoid Valve Dosing System (Centered Directly Above Mixing Vessel):
 * - Two ~2 L nominal translucent HDPE tanks side-by-side atop Assembly B flat platform (Y = 1002 mm)
 * - ZERO peristaltic pumps — gravity head feeds two low-pressure NC 24 V DC solenoid valves
 * - Valves A & B accessible on front under-platform rail (Y = 912 mm, Z = -68 mm) completely clear of HG-KNS23 servo
 * - Short vertical downhill lines enter mixing vessel lid at [-0.084, 0.695, -0.070] and [-0.016, 0.695, -0.070]
 */
export const DosingAssembly: React.FC<DosingAssemblyProps> = ({ interaction, telemetry }) => {
  const tubeADownLiquidRef = useRef<THREE.MeshStandardMaterial>(null);
  const tubeBDownLiquidRef = useRef<THREE.MeshStandardMaterial>(null);

  const tankH = telemetry.tankConfig.heightMm / 1000;
  const tankR = telemetry.tankConfig.diameterMm / 2000;
  const tankY = MACHINE_LAYOUT.tanksBaseY; // 1.002 m
  const valveY = MACHINE_LAYOUT.valveY; // 0.912 m
  const tz = MACHINE_LAYOUT.tanksZ; // -0.135 m
  const vz = MACHINE_LAYOUT.valveZ; // -0.068 m

  const tankAPos: [number, number, number] = [MACHINE_LAYOUT.tankAX, tankY, tz];
  const tankBPos: [number, number, number] = [MACHINE_LAYOUT.tankBX, tankY, tz];
  const vax = MACHINE_LAYOUT.valveAX; // -0.112 m
  const vbx = MACHINE_LAYOUT.valveBX; // +0.012 m

  // Short downhill vertical Line A: Tank A front bulkhead (-0.122, 0.996, -0.095) -> Valve A (-0.112, 0.912, -0.068) -> Lid Port A (-0.084, 0.695, -0.070)
  const lineAPointsFeed: [number, number, number][] = useMemo(
    () => [
      [MACHINE_LAYOUT.tankAX, 0.996, -0.095],
      [vax, 0.952, -0.074],
      [vax, 0.928, vz],
      [vax, 0.892, vz],
      [-0.092, 0.785, -0.070],
      [-0.084, 0.695, -0.070],
    ],
    [vax, vz]
  );

  // Short downhill vertical Line B: Tank B front bulkhead (+0.022, 0.996, -0.095) -> Valve B (+0.012, 0.912, -0.068) -> Lid Port B (-0.016, 0.695, -0.070)
  const lineBPointsFeed: [number, number, number][] = useMemo(
    () => [
      [MACHINE_LAYOUT.tankBX, 0.996, -0.095],
      [vbx, 0.952, -0.074],
      [vbx, 0.928, vz],
      [vbx, 0.892, vz],
      [-0.008, 0.785, -0.070],
      [-0.016, 0.695, -0.070],
    ],
    [vbx, vz]
  );

  const tubeAOuter = useMemo(() => makeTubeGeom(lineAPointsFeed, 0.0052), [lineAPointsFeed]);
  const tubeACore = useMemo(() => makeTubeGeom(lineAPointsFeed, 0.0034), [lineAPointsFeed]);
  const tubeBOuter = useMemo(() => makeTubeGeom(lineBPointsFeed, 0.0052), [lineBPointsFeed]);
  const tubeBCore = useMemo(() => makeTubeGeom(lineBPointsFeed, 0.0034), [lineBPointsFeed]);

  useFrame((state) => {
    const pulse = 0.42 + 0.32 * Math.sin(state.clock.elapsedTime * 9);
    const applyFlow = (
      mat: THREE.MeshStandardMaterial | null,
      active: boolean,
      colorHex: string
    ) => {
      if (!mat) return;
      mat.color.set(colorHex);
      mat.emissive.set(active ? colorHex : '#000000');
      mat.emissiveIntensity = active ? pulse : 0;
      mat.opacity = active ? 0.95 : 0.25;
    };

    applyFlow(tubeADownLiquidRef.current, telemetry.dosingValveAOpen, telemetry.colorA);
    applyFlow(tubeBDownLiquidRef.current, telemetry.dosingValveBOpen, telemetry.colorB);
  });

  const isTransport = interaction.viewMode === 'transport';
  const liquidAH = Math.max(0.01, (tankH - 0.025) * (isTransport ? 0.05 : telemetry.tankALevel));
  const liquidBH = Math.max(0.01, (tankH - 0.025) * (isTransport ? 0.05 : telemetry.tankBLevel));
  const meniscusA = getMeniscusHighlightColor(telemetry.colorA, 0.28);
  const meniscusB = getMeniscusHighlightColor(telemetry.colorB, 0.28);
  const tankALow = telemetry.tankALevel < 0.25;
  const tankBLow = telemetry.tankBLevel < 0.25;

  return (
    <group>
      {/* INGREDIENT A STORAGE TANK (~2 L Translucent HDPE, Removable for Transport) */}
      <ComponentModel
        id="tank-a"
        explodeOffset={[0, 0.34, 0]}
        transportOffset={[-0.58, -1.002, 0.02]}
        interaction={interaction}
      >
        <group position={tankAPos}>
          {/* Molded bottom outlet bulkhead forward of servo rail */}
          <mesh position={[0, -0.004, 0.040]} castShadow>
            <cylinderGeometry args={[0.012, 0.010, 0.016, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, tankH / 2, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              transparent
              opacity={0.34}
              roughness={0.22}
              depthWrite={false}
            />
          </mesh>
          {!isTransport && (
            <>
              <mesh position={[0, 0.008 + liquidAH / 2, 0]} userData={{ dynamicLiquid: true }}>
                <cylinderGeometry args={[tankR - 0.005, tankR - 0.005, liquidAH, 24]} />
                <meshStandardMaterial
                  color={telemetry.colorA}
                  emissive={telemetry.colorA}
                  emissiveIntensity={0.08}
                  transparent
                  opacity={0.86}
                  roughness={0.18}
                />
              </mesh>
              <mesh position={[0, 0.008 + liquidAH, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ dynamicLiquid: true }}>
                <circleGeometry args={[tankR - 0.005, 24]} />
                <meshStandardMaterial color={meniscusA} transparent opacity={0.92} roughness={0.12} />
              </mesh>
            </>
          )}
          <mesh position={[0, tankH + 0.009, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.018, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.022, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 14]} />
            <meshStandardMaterial color={telemetry.colorA} roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* INGREDIENT B STORAGE TANK (~2 L Translucent HDPE, Removable for Transport) */}
      <ComponentModel
        id="tank-b"
        explodeOffset={[0, 0.34, 0]}
        transportOffset={[-0.40, -1.002, 0.02]}
        interaction={interaction}
      >
        <group position={tankBPos}>
          <mesh position={[0, -0.004, 0.040]} castShadow>
            <cylinderGeometry args={[0.012, 0.010, 0.016, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, tankH / 2, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              transparent
              opacity={0.34}
              roughness={0.22}
              depthWrite={false}
            />
          </mesh>
          {!isTransport && (
            <>
              <mesh position={[0, 0.008 + liquidBH / 2, 0]} userData={{ dynamicLiquid: true }}>
                <cylinderGeometry args={[tankR - 0.005, tankR - 0.005, liquidBH, 24]} />
                <meshStandardMaterial
                  color={telemetry.colorB}
                  emissive={telemetry.colorB}
                  emissiveIntensity={0.08}
                  transparent
                  opacity={0.88}
                  roughness={0.18}
                />
              </mesh>
              <mesh position={[0, 0.008 + liquidBH, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ dynamicLiquid: true }}>
                <circleGeometry args={[tankR - 0.005, 24]} />
                <meshStandardMaterial color={meniscusB} transparent opacity={0.94} roughness={0.12} />
              </mesh>
            </>
          )}
          <mesh position={[0, tankH + 0.009, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.018, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.022, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 14]} />
            <meshStandardMaterial color={telemetry.colorB} roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* TANK A LOW-LEVEL SWITCH */}
      <ComponentModel
        id="tank-a-level-sensor"
        explodeOffset={[0, 0.34, 0]}
        transportOffset={[-0.58, -1.002, 0.02]}
        interaction={interaction}
      >
        <group position={[tankAPos[0] - tankR - 0.006, tankY + 0.048, tz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.044, 0.044, 0.044]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.014, 0.026, 0.020]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0.009, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0065, 0.0065, 0.010, 12]} />
            <meshStandardMaterial
              color={tankALow ? '#f59e0b' : '#22c55e'}
              emissive={tankALow ? '#f59e0b' : '#22c55e'}
              emissiveIntensity={tankALow ? 1.1 : 0.45}
              roughness={0.35}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* TANK B LOW-LEVEL SWITCH */}
      <ComponentModel
        id="tank-b-level-sensor"
        explodeOffset={[0, 0.34, 0]}
        transportOffset={[-0.40, -1.002, 0.02]}
        interaction={interaction}
      >
        <group position={[tankBPos[0] + tankR + 0.006, tankY + 0.048, tz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.044, 0.044, 0.044]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.014, 0.026, 0.020]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.009, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0065, 0.0065, 0.010, 12]} />
            <meshStandardMaterial
              color={tankBLow ? '#f59e0b' : '#22c55e'}
              emissive={tankBLow ? '#f59e0b' : '#22c55e'}
              emissiveIntensity={tankBLow ? 1.1 : 0.45}
              roughness={0.35}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* NORMALLY CLOSED GRAVITY SOLENOID VALVE A (Attached cleanly to Assembly B front valve rail) */}
      <ComponentModel
        id="dosing-valve-a"
        explodeOffset={[0, 0.24, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        <group position={[vax, valveY, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.072, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Upper-frame L mounting bracket tying valve back to Assembly B front cross-rail (Z = -0.040) */}
          <mesh position={[0, 0.010, 0.016]} castShadow>
            <boxGeometry args={[0.036, 0.026, 0.028]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.36} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.032, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.24} />
          </mesh>
          {[-0.020, 0.020].map((oy, bi) => (
            <mesh key={bi} position={[0, oy, 0]} castShadow>
              <cylinderGeometry args={[0.009, 0.009, 0.010, 6]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
            </mesh>
          ))}
          <mesh position={[-0.020, 0.002, 0]} castShadow>
            <boxGeometry args={[0.028, 0.032, 0.028]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[-0.020, 0.021, 0]}>
            <sphereGeometry args={[0.0042, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.dosingValveAOpen ? '#22c55e' : '#ef4444'}
              emissive={telemetry.dosingValveAOpen ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.dosingValveAOpen ? 1.4 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* NORMALLY CLOSED GRAVITY SOLENOID VALVE B (Attached cleanly to Assembly B front valve rail) */}
      <ComponentModel
        id="dosing-valve-b"
        explodeOffset={[0, 0.24, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        <group position={[vbx, valveY, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.072, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.010, 0.016]} castShadow>
            <boxGeometry args={[0.036, 0.026, 0.028]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.36} />
          </mesh>
          <mesh castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.032, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.24} />
          </mesh>
          {[-0.020, 0.020].map((oy, bi) => (
            <mesh key={bi} position={[0, oy, 0]} castShadow>
              <cylinderGeometry args={[0.009, 0.009, 0.010, 6]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
            </mesh>
          ))}
          <mesh position={[0.020, 0.002, 0]} castShadow>
            <boxGeometry args={[0.028, 0.032, 0.028]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0.020, 0.021, 0]}>
            <sphereGeometry args={[0.0042, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.dosingValveBOpen ? '#22c55e' : '#ef4444'}
              emissive={telemetry.dosingValveBOpen ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.dosingValveBOpen ? 1.4 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* DEDICATED VERTICAL GRAVITY TUBING LINE A */}
      <ComponentModel
        id="tubing-a"
        explodeOffset={[0, 0.16, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        <mesh geometry={tubeAOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.45} roughness={0.25} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeACore} userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial ref={tubeADownLiquidRef} color={telemetry.colorA} transparent opacity={0.25} roughness={0.25} />
        </mesh>
        <FlowArrow
          position={[-0.095, 0.800, -0.056]}
          direction={[0.12, -0.99, 0]}
          color={telemetry.colorA}
          active={telemetry.dosingValveAOpen}
          scale={0.85}
        />
      </ComponentModel>

      {/* DEDICATED VERTICAL GRAVITY TUBING LINE B */}
      <ComponentModel
        id="tubing-b"
        explodeOffset={[0, 0.16, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        <mesh geometry={tubeBOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.45} roughness={0.25} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeBCore} userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial ref={tubeBDownLiquidRef} color={telemetry.colorB} transparent opacity={0.25} roughness={0.25} />
        </mesh>
        <FlowArrow
          position={[-0.005, 0.800, -0.056]}
          direction={[-0.12, -0.99, 0]}
          color={telemetry.colorB}
          active={telemetry.dosingValveBOpen}
          scale={0.85}
        />
      </ComponentModel>
    </group>
  );
};
