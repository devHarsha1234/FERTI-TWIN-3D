import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';
import { getMeniscusHighlightColor } from '../../utils/liquidColorMixing';

interface DosingAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

function makeTubeGeom(pts: [number, number, number][], radius = 0.0046): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.22
  );
  return new THREE.TubeGeometry(curve, 44, radius, 12, false);
}

/**
 * Rear Upper Storage & Mid Peristaltic Dosing Section inside 1000 x 600 x 1150 mm envelope:
 * - Two ~2 L nominal Ingredient Tanks (Ø 114 x 215 mm body + cap = 248 mm total) on Y = 732 mm shelf
 * - Two independent 24 V DC peristaltic pumps directly beneath on Y = 447 mm shelf
 * - Independent tubing paths A and B feeding mixing vessel lid at X = -50 mm
 */
export const DosingAssembly: React.FC<DosingAssemblyProps> = ({ interaction, telemetry }) => {
  const rotorARef = useRef<THREE.Group>(null);
  const rotorBRef = useRef<THREE.Group>(null);
  const tubeASuctionLiquidRef = useRef<THREE.MeshStandardMaterial>(null);
  const tubeADeliveryLiquidRef = useRef<THREE.MeshStandardMaterial>(null);
  const tubeBSuctionLiquidRef = useRef<THREE.MeshStandardMaterial>(null);
  const tubeBDeliveryLiquidRef = useRef<THREE.MeshStandardMaterial>(null);

  // ~2 L nominal cylinder (inner ~Ø 108 x 215 mm ≈ 1.97 L working / 2 L bottle)
  const tankH = 0.215;
  const tankR = 0.056;
  const tankY = 0.732;

  const tankAPos: [number, number, number] = [-0.395, tankY, -0.155];
  const tankBPos: [number, number, number] = [-0.275, tankY, -0.115];

  const lineAPointsSuction: [number, number, number][] = useMemo(
    () => [
      [-0.395, 0.720, -0.155],
      [-0.415, 0.610, -0.125],
      [-0.435, 0.540, -0.095],
      [-0.435, 0.505, -0.095],
    ],
    []
  );

  const lineAPointsDelivery: [number, number, number][] = useMemo(
    () => [
      [-0.355, 0.505, -0.095],
      [-0.335, 0.505, -0.095],
      [-0.320, 0.595, -0.205],
      [-0.220, 0.745, -0.205],
      [-0.105, 0.745, -0.170],
      [-0.105, 0.695, -0.170],
    ],
    []
  );

  const lineBPointsSuction: [number, number, number][] = useMemo(
    () => [
      [-0.275, 0.720, -0.115],
      [-0.295, 0.610, -0.095],
      [-0.315, 0.540, -0.075],
      [-0.315, 0.505, -0.075],
    ],
    []
  );

  const lineBPointsDelivery: [number, number, number][] = useMemo(
    () => [
      [-0.235, 0.505, -0.075],
      [-0.215, 0.505, -0.075],
      [-0.185, 0.605, -0.085],
      [-0.135, 0.735, -0.105],
      [-0.108, 0.735, -0.105],
      [-0.108, 0.695, -0.105],
    ],
    []
  );

  const tubeASuctionOuter = useMemo(() => makeTubeGeom(lineAPointsSuction, 0.0050), [lineAPointsSuction]);
  const tubeADeliveryOuter = useMemo(() => makeTubeGeom(lineAPointsDelivery, 0.0050), [lineAPointsDelivery]);
  const tubeBSuctionOuter = useMemo(() => makeTubeGeom(lineBPointsSuction, 0.0050), [lineBPointsSuction]);
  const tubeBDeliveryOuter = useMemo(() => makeTubeGeom(lineBPointsDelivery, 0.0050), [lineBPointsDelivery]);

  const tubeASuctionCore = useMemo(() => makeTubeGeom(lineAPointsSuction, 0.0033), [lineAPointsSuction]);
  const tubeADeliveryCore = useMemo(() => makeTubeGeom(lineAPointsDelivery, 0.0033), [lineAPointsDelivery]);
  const tubeBSuctionCore = useMemo(() => makeTubeGeom(lineBPointsSuction, 0.0033), [lineBPointsSuction]);
  const tubeBDeliveryCore = useMemo(() => makeTubeGeom(lineBPointsDelivery, 0.0033), [lineBPointsDelivery]);

  useFrame((state, delta) => {
    if (rotorARef.current && telemetry.pumpAActive) {
      rotorARef.current.rotation.z -= delta * 5.2;
    }
    if (rotorBRef.current && telemetry.pumpBActive) {
      rotorBRef.current.rotation.z -= delta * 5.2;
    }

    const pulse = 0.42 + 0.32 * Math.sin(state.clock.elapsedTime * 9);
    const applyTubePulse = (
      mat: THREE.MeshStandardMaterial | null,
      active: boolean,
      colorHex: string,
      alwaysPrimed: boolean
    ) => {
      if (!mat) return;
      mat.color.set(colorHex);
      mat.emissive.set(active ? colorHex : '#000000');
      mat.emissiveIntensity = active ? pulse : 0;
      mat.opacity = active ? 0.96 : alwaysPrimed ? 0.45 : 0.14;
    };

    applyTubePulse(tubeASuctionLiquidRef.current, telemetry.pumpAActive, telemetry.colorA, true);
    applyTubePulse(tubeADeliveryLiquidRef.current, telemetry.pumpAActive, telemetry.colorA, false);
    applyTubePulse(tubeBSuctionLiquidRef.current, telemetry.pumpBActive, telemetry.colorB, true);
    applyTubePulse(tubeBDeliveryLiquidRef.current, telemetry.pumpBActive, telemetry.colorB, false);
  });

  const liquidAH = Math.max(0.01, (tankH - 0.025) * telemetry.tankALevel);
  const liquidBH = Math.max(0.01, (tankH - 0.025) * telemetry.tankBLevel);
  const meniscusA = getMeniscusHighlightColor(telemetry.colorA, 0.28);
  const meniscusB = getMeniscusHighlightColor(telemetry.colorB, 0.28);
  const tankALow = telemetry.tankALevel < 0.25;
  const tankBLow = telemetry.tankBLevel < 0.25;

  return (
    <group>
      {/* 4. INGREDIENT A STORAGE TANK (~2 L) */}
      <ComponentModel id="tank-a" explodeOffset={[-0.10, 0.10, -0.04]} interaction={interaction}>
        <group position={tankAPos}>
          <mesh position={[0, 0.008, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.003, tankR + 0.003, 0.015, 28]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, tankH / 2 + 0.012, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              transparent
              opacity={0.30}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.015 + liquidAH / 2, 0]} userData={{ dynamicLiquid: true }}>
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
          <mesh position={[0, 0.015 + liquidAH, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ dynamicLiquid: true }}>
            <circleGeometry args={[tankR - 0.005, 24]} />
            <meshStandardMaterial color={meniscusA} transparent opacity={0.92} roughness={0.12} />
          </mesh>
          <mesh position={[0, tankH + 0.020, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.022, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.036, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 14]} />
            <meshStandardMaterial color={telemetry.colorA} roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 5. INGREDIENT B STORAGE TANK (~2 L) */}
      <ComponentModel id="tank-b" explodeOffset={[-0.04, 0.10, 0.04]} interaction={interaction}>
        <group position={tankBPos}>
          <mesh position={[0, 0.008, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.003, tankR + 0.003, 0.015, 28]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, tankH / 2 + 0.012, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#f8fafc"
              transparent
              opacity={0.30}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.015 + liquidBH / 2, 0]} userData={{ dynamicLiquid: true }}>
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
          <mesh position={[0, 0.015 + liquidBH, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ dynamicLiquid: true }}>
            <circleGeometry args={[tankR - 0.005, 24]} />
            <meshStandardMaterial color={meniscusB} transparent opacity={0.94} roughness={0.12} />
          </mesh>
          <mesh position={[0, tankH + 0.020, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.022, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.036, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.012, 14]} />
            <meshStandardMaterial color={telemetry.colorB} roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 6. TANK A LOW-LEVEL SENSOR */}
      <ComponentModel
        id="tank-a-level-sensor"
        explodeOffset={[-0.14, 0.10, 0]}
        interaction={interaction}
      >
        <group position={[-0.452, 0.778, -0.155]}>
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

      {/* 7. TANK B LOW-LEVEL SENSOR */}
      <ComponentModel
        id="tank-b-level-sensor"
        explodeOffset={[-0.02, 0.10, 0]}
        interaction={interaction}
      >
        <group position={[-0.218, 0.778, -0.115]}>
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

      {/* 8. DOSING PUMP A (24V DC Peristaltic Pump) */}
      <ComponentModel id="pump-a" explodeOffset={[-0.10, 0.02, 0.05]} interaction={interaction}>
        <group position={[-0.395, 0.447, -0.145]}>
          <mesh position={[0, 0.005, 0]} castShadow>
            <boxGeometry args={[0.095, 0.010, 0.084]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.052, -0.008]} castShadow>
            <boxGeometry args={[0.082, 0.084, 0.072]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0.030, 0.082, 0.028]}>
            <sphereGeometry args={[0.0042, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pumpAActive ? '#22c55e' : '#64748b'}
              emissive={telemetry.pumpAActive ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pumpAActive ? 1.4 : 0}
            />
          </mesh>
          <group position={[0, 0.058, 0.045]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.026, 24]} />
              <meshStandardMaterial color="#1e40af" roughness={0.38} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.029, 0.029, 0.004, 24]} />
              <meshPhysicalMaterial
                color="#dbeafe"
                transparent
                opacity={0.45}
                roughness={0.1}
                depthWrite={false}
              />
            </mesh>
            <group ref={rotorARef} position={[0, 0, 0.004]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.014, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
              </mesh>
              {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, ri) => (
                <mesh
                  key={ri}
                  position={[Math.cos(ang) * 0.019, Math.sin(ang) * 0.019, 0.002]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.006, 0.006, 0.012, 12]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>
            <mesh position={[-0.036, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.014, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.036, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.014, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </group>
      </ComponentModel>

      {/* 9. DOSING PUMP B (24V DC Peristaltic Pump) */}
      <ComponentModel id="pump-b" explodeOffset={[-0.04, 0.02, 0.05]} interaction={interaction}>
        <group position={[-0.275, 0.447, -0.125]}>
          <mesh position={[0, 0.005, 0]} castShadow>
            <boxGeometry args={[0.095, 0.010, 0.084]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.052, -0.008]} castShadow>
            <boxGeometry args={[0.082, 0.084, 0.072]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0.030, 0.082, 0.028]}>
            <sphereGeometry args={[0.0042, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pumpBActive ? '#22c55e' : '#64748b'}
              emissive={telemetry.pumpBActive ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pumpBActive ? 1.4 : 0}
            />
          </mesh>
          <group position={[0, 0.058, 0.045]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.032, 0.032, 0.026, 24]} />
              <meshStandardMaterial color="#ca8a04" roughness={0.38} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.014]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.029, 0.029, 0.004, 24]} />
              <meshPhysicalMaterial
                color="#fef9c3"
                transparent
                opacity={0.45}
                roughness={0.1}
                depthWrite={false}
              />
            </mesh>
            <group ref={rotorBRef} position={[0, 0, 0.004]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.014, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
              </mesh>
              {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, ri) => (
                <mesh
                  key={ri}
                  position={[Math.cos(ang) * 0.019, Math.sin(ang) * 0.019, 0.002]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.006, 0.006, 0.012, 12]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>
            <mesh position={[-0.036, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.014, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.036, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, 0.014, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </group>
      </ComponentModel>

      {/* 10. INGREDIENT A TUBING & FLOW ARROWS */}
      <ComponentModel id="tubing-a" explodeOffset={[-0.08, 0.06, -0.04]} interaction={interaction}>
        <mesh geometry={tubeASuctionOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.38} roughness={0.2} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeADeliveryOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.38} roughness={0.2} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeASuctionCore} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={tubeASuctionLiquidRef}
            color={telemetry.colorA}
            roughness={0.24}
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh geometry={tubeADeliveryCore} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={tubeADeliveryLiquidRef}
            color={telemetry.colorA}
            roughness={0.24}
            transparent
            opacity={0.14}
          />
        </mesh>
        <FlowArrow
          position={[-0.422, 0.625, -0.112]}
          direction={[0, -1, 0]}
          color={telemetry.colorA}
          active={telemetry.pumpAActive}
          scale={0.88}
        />
        <FlowArrow
          position={[-0.185, 0.745, -0.195]}
          direction={[1, 0, 0]}
          color={telemetry.colorA}
          active={telemetry.pumpAActive}
          scale={0.88}
        />
      </ComponentModel>

      {/* 11. INGREDIENT B TUBING & FLOW ARROWS */}
      <ComponentModel id="tubing-b" explodeOffset={[-0.04, 0.06, 0.04]} interaction={interaction}>
        <mesh geometry={tubeBSuctionOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.38} roughness={0.2} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeBDeliveryOuter}>
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.38} roughness={0.2} depthWrite={false} />
        </mesh>
        <mesh geometry={tubeBSuctionCore} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={tubeBSuctionLiquidRef}
            color={telemetry.colorB}
            roughness={0.24}
            transparent
            opacity={0.45}
          />
        </mesh>
        <mesh geometry={tubeBDeliveryCore} castShadow userData={{ dynamicLiquid: true }}>
          <meshStandardMaterial
            ref={tubeBDeliveryLiquidRef}
            color={telemetry.colorB}
            roughness={0.24}
            transparent
            opacity={0.14}
          />
        </mesh>
        <FlowArrow
          position={[-0.300, 0.625, -0.090]}
          direction={[0, -1, 0]}
          color={telemetry.colorB}
          active={telemetry.pumpBActive}
          scale={0.88}
        />
        <FlowArrow
          position={[-0.165, 0.690, -0.095]}
          direction={[0.85, 0.5, 0]}
          color={telemetry.colorB}
          active={telemetry.pumpBActive}
          scale={0.88}
        />
      </ComponentModel>

      {/* 12. DOSING VALVES & CHECK VALVES (Lines A & B) */}
      <ComponentModel id="dosing-valves" explodeOffset={[-0.06, 0.05, 0]} interaction={interaction}>
        {[
          [-0.395, 0.720, -0.155],
          [-0.275, 0.720, -0.115],
        ].map(([tx, ty, tz], idx) => (
          <mesh key={`tb-${idx}`} position={[tx, ty, tz]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.016, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
        ))}
        {[
          { x: -0.335, z: -0.095, active: telemetry.dosingValveAOpen },
          { x: -0.215, z: -0.075, active: telemetry.dosingValveBOpen },
        ].map(({ x, z, active }, idx) => (
          <group key={`cv-${idx}`} position={[x, 0.505, z]}>
            <mesh userData={{ isHitBox: true }}>
              <boxGeometry args={[0.048, 0.048, 0.045]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.010, 0.010, 0.032, 8]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.016, 0]} castShadow>
              <boxGeometry args={[0.020, 0.018, 0.020]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.027, 0]}>
              <sphereGeometry args={[0.0038, 10, 10]} />
              <meshStandardMaterial
                color={active ? '#22c55e' : '#ef4444'}
                emissive={active ? '#22c55e' : '#000000'}
                emissiveIntensity={active ? 1.2 : 0}
              />
            </mesh>
          </group>
        ))}
        {[
          [-0.105, 0.703, -0.170],
          [-0.108, 0.703, -0.105],
        ].map(([fx, fy, fz], idx) => (
          <mesh key={`lf-${idx}`} position={[fx, fy, fz]} castShadow>
            <cylinderGeometry args={[0.009, 0.009, 0.014, 6]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
      </ComponentModel>
    </group>
  );
};
