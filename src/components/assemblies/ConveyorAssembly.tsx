import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';
import { createBrushedMetalTexture, createConveyorBeltTexture } from './materials';
import { getMeniscusHighlightColor } from '../../utils/liquidColorMixing';

interface ConveyorAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

/**
 * Molded semi-transparent food/chemical-compatible output container
 * with chamfered heel, grip waist, volume ticks, neck collar, and liquid column.
 */
const MoldedContainer: React.FC<{
  position: [number, number, number];
  fillRatio: number;
  liquidColor?: string;
  capped?: boolean;
}> = ({ position, fillRatio, liquidColor = '#357C20', capped = false }) => {
  const bottleGeom = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.0305, 0.0),
      new THREE.Vector2(0.0335, 0.006),
      new THREE.Vector2(0.0335, 0.044),
      new THREE.Vector2(0.032, 0.048),
      new THREE.Vector2(0.0335, 0.052),
      new THREE.Vector2(0.0335, 0.096),
      new THREE.Vector2(0.0265, 0.112),
      new THREE.Vector2(0.016, 0.121),
      new THREE.Vector2(0.016, 0.132),
      new THREE.Vector2(0.0185, 0.134),
      new THREE.Vector2(0.016, 0.136),
      new THREE.Vector2(0.0138, 0.136),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  const clampedFill = Math.max(0, Math.min(1, fillRatio));
  const liquidHeight = 0.092 * clampedFill;
  const meniscusColor = getMeniscusHighlightColor(liquidColor, 0.28);

  return (
    <group position={position}>
      <mesh geometry={bottleGeom} castShadow>
        <meshPhysicalMaterial
          color="#f8fafc"
          transparent
          opacity={0.40}
          roughness={0.16}
          metalness={0.02}
          clearcoat={0.45}
          clearcoatRoughness={0.15}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0.126, 0]}>
        <cylinderGeometry args={[0.0172, 0.0172, 0.004, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>
      {[0.03, 0.055, 0.08].map((ty, i) => (
        <mesh key={i} position={[0, ty, 0.0336]}>
          <boxGeometry args={[0.01, 0.0014, 0.001]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
      {capped && (
        <mesh position={[0, 0.135, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.013, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
      )}
      {clampedFill > 0.15 && (
        <mesh position={[0, 0.072, 0]}>
          <cylinderGeometry args={[0.0339, 0.0339, 0.024, 28, 1, true, -0.85, 1.7]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.58} side={THREE.DoubleSide} />
        </mesh>
      )}
      {clampedFill > 0.015 && (
        <>
          <mesh position={[0, 0.004 + liquidHeight / 2, 0]} userData={{ dynamicLiquid: true }}>
            <cylinderGeometry args={[0.0308, 0.0308, liquidHeight, 24]} />
            <meshStandardMaterial
              color={liquidColor}
              emissive={liquidColor}
              emissiveIntensity={0.1}
              transparent
              opacity={0.86}
              roughness={0.16}
            />
          </mesh>
          <mesh
            position={[0, 0.004 + liquidHeight, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            userData={{ dynamicLiquid: true }}
          >
            <circleGeometry args={[0.0308, 24]} />
            <meshStandardMaterial
              color={meniscusColor}
              emissive={meniscusColor}
              emissiveIntensity={0.12}
              transparent
              opacity={0.92}
              roughness={0.12}
            />
          </mesh>
        </>
      )}
    </group>
  );
};

export const ConveyorAssembly: React.FC<ConveyorAssemblyProps> = ({
  interaction,
  telemetry,
}) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const beltTex = useMemo(() => createConveyorBeltTexture(), []);
  const rollerRefs = useRef<THREE.Mesh[]>([]);
  const pulleyWheelRef = useRef<THREE.Mesh>(null);

  const length = 1.56; // Continuous conveyor X = -0.80 .. +0.76 (center -0.02)
  const centerX = -0.02;
  const width = 0.16;
  const beltWidth = width - 0.028;
  const deckY = 0.24;
  const z = 0.24;
  const endRollerX = length / 2 - 0.022;
  const rollerXs = [-endRollerX, -0.42, -0.14, 0.14, 0.42, endRollerX];
  const legXs = [-0.68, -0.18, 0.26, 0.66];

  useFrame((_, delta) => {
    if (!telemetry.conveyorRunning) return;
    beltTex.offset.x -= delta * 0.9;
    rollerRefs.current.forEach((r) => {
      if (r) r.rotation.z -= delta * 6.0;
    });
    if (pulleyWheelRef.current) {
      pulleyWheelRef.current.rotation.z -= delta * 6.0;
    }
  });

  // Pneumatic stopper gate extension:
  // Cylinder mounted at Z = 0.085, piston rod extends in +Z across belt centerline (Z = 0.24)
  // Retracted stroke: stop blade at Z = 0.165 (clear of container radius 0.034 at Z = 0.24)
  // Extended stroke: stop blade at Z = 0.232 directly blocking bottle at X = +0.056 (bottle center X=+0.02 + R=0.034)
  const extendFrac = telemetry.pneumaticGateExtendPct;
  const gatePlateZ = 0.162 + extendFrac * 0.072; // 0.162 (clear) -> 0.234 (blocking at centerline)
  const rodLength = 0.075 + extendFrac * 0.072;

  return (
    <group>
      {/* 33. CONTINUOUS FIXED-SPEED FLAT-BELT OUTPUT CONVEYOR + COLLECTION TRAY */}
      <ComponentModel
        id="conveyor-belt"
        explodeOffset={[0, 0, 0.08]}
        interaction={interaction}
      >
        <group position={[centerX, 0, z]}>
          {/* Continuous top belt surface */}
          <mesh position={[0, deckY - 0.006, 0]} castShadow receiveShadow>
            <boxGeometry args={[length - 0.044, 0.01, beltWidth]} />
            <meshStandardMaterial map={beltTex} roughness={0.74} metalness={0.08} />
          </mesh>
          {/* Rounded end drum belt wraps */}
          {[-endRollerX, endRollerX].map((bx, bi) => (
            <mesh
              key={`wrap-${bi}`}
              position={[bx, deckY - 0.021, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[0.02, 0.02, beltWidth, 24]} />
              <meshStandardMaterial color="#1f2937" roughness={0.76} metalness={0.06} />
            </mesh>
          ))}
          {/* Stainless slider bed */}
          <mesh position={[0, deckY - 0.014, 0]} receiveShadow>
            <boxGeometry args={[length - 0.052, 0.006, beltWidth - 0.004]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.3} />
          </mesh>
          {/* Return belt */}
          <mesh position={[0, deckY - 0.038, 0]}>
            <boxGeometry args={[length - 0.052, 0.006, beltWidth - 0.006]} />
            <meshStandardMaterial color="#111827" roughness={0.85} />
          </mesh>

          {/* Rollers & pillow blocks */}
          {rollerXs.map((rx, idx) => {
            const isEnd = idx === 0 || idx === rollerXs.length - 1;
            const rRadius = isEnd ? 0.0175 : 0.01;
            const rY = isEnd ? deckY - 0.021 : deckY - 0.038;
            return (
              <group key={idx} position={[rx, rY, 0]}>
                <mesh
                  ref={(el) => {
                    if (el) rollerRefs.current[idx] = el;
                  }}
                  rotation={[Math.PI / 2, 0, 0]}
                  castShadow
                >
                  <cylinderGeometry args={[rRadius, rRadius, beltWidth + 0.008, 20]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.005, 0.005, width + 0.016, 12]} />
                  <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.35} />
                </mesh>
                {isEnd &&
                  [-width / 2 - 0.007, width / 2 + 0.007].map((pz, pi) => (
                    <mesh key={pi} position={[0, 0, pz]} castShadow>
                      <boxGeometry args={[0.024, 0.024, 0.01]} />
                      <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
                    </mesh>
                  ))}
              </group>
            );
          })}

          {/* Extruded C-channel side frames + adjustable dual stainless container guide rails */}
          {[-width / 2, width / 2].map((sz, i) => (
            <group key={`side-${i}`} position={[0, deckY - 0.024, sz]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[length, 0.054, 0.012]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  metalness={0.84}
                  roughness={0.28}
                  roughnessMap={brushedTex}
                />
              </mesh>
              <mesh position={[0, 0.025, sz > 0 ? -0.005 : 0.005]}>
                <boxGeometry args={[length, 0.006, 0.018]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
              </mesh>
              <mesh position={[0, -0.025, sz > 0 ? -0.005 : 0.005]}>
                <boxGeometry args={[length, 0.006, 0.018]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
              </mesh>
              {/* Dual stainless guide rods */}
              <mesh
                position={[0, 0.072, sz > 0 ? -0.016 : 0.016]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.0038, 0.0038, length - 0.032, 12]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.18} />
              </mesh>
              <mesh position={[0, 0.044, sz > 0 ? -0.016 : 0.016]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.003, 0.003, length - 0.032, 10]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
              </mesh>
              {[-0.68, -0.25, 0.22, 0.68].map((gx, gi) => (
                <group key={gi} position={[gx, 0.048, sz > 0 ? -0.008 : 0.008]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.0045, 0.0045, 0.056, 10]} />
                    <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
                  </mesh>
                  <mesh position={[0, 0.022, sz > 0 ? -0.006 : 0.006]}>
                    <boxGeometry args={[0.014, 0.014, 0.018]} />
                    <meshStandardMaterial color="#1e293b" roughness={0.45} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* Conveyor Support Legs & Cross-Braces */}
          {legXs.map((lx, li) => (
            <group key={`cleg-${li}`} position={[lx, 0, 0]}>
              <mesh position={[0, deckY - 0.046, 0]} castShadow>
                <boxGeometry args={[0.026, 0.018, width - 0.008]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.072, 0]} castShadow>
                <boxGeometry args={[0.022, 0.022, width - 0.02]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
              </mesh>
              {[-width / 2 + 0.012, width / 2 - 0.012].map((lz, lzi) => (
                <group key={`leg-${li}-${lzi}`} position={[0, 0, lz]}>
                  <mesh position={[0, (deckY - 0.046) / 2 + 0.014, 0]} castShadow>
                    <boxGeometry args={[0.026, deckY - 0.042, 0.026]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
                  </mesh>
                  <mesh position={[0, 0.007, 0]} receiveShadow>
                    <cylinderGeometry args={[0.019, 0.021, 0.014, 16]} />
                    <meshStandardMaterial color="#1f2937" roughness={0.85} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>

        {/* Stainless Output Collection Tray at discharge end (X = +0.76..+1.08) */}
        <group position={[0.92, 0, z]}>
          <mesh position={[0, 0.232, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.016, 0.21]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.85}
              roughness={0.28}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, 0.2395, 0]} receiveShadow>
            <boxGeometry args={[0.30, 0.002, 0.19]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <mesh position={[0.155, 0.256, 0]} castShadow>
            <boxGeometry args={[0.01, 0.036, 0.21]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
          </mesh>
          {[-0.10, 0.10].map((tz, i) => (
            <mesh key={i} position={[0, 0.256, tz]} castShadow>
              <boxGeometry args={[0.32, 0.036, 0.01]} />
              <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
            </mesh>
          ))}
          {[-0.12, 0.12].map((tx, xi) =>
            [-0.08, 0.08].map((tz, zi) => (
              <group key={`tleg-${xi}-${zi}`} position={[tx, 0, tz]}>
                <mesh position={[0, 0.116, 0]} castShadow>
                  <boxGeometry args={[0.022, 0.22, 0.022]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.007, 0]}>
                  <cylinderGeometry args={[0.017, 0.019, 0.014, 14]} />
                  <meshStandardMaterial color="#1f2937" roughness={0.85} />
                </mesh>
              </group>
            ))
          )}
        </group>

        <FlowArrow
          position={[-0.45, 0.265, 0.35]}
          direction={[1, 0, 0]}
          color="#0284c7"
          active={telemetry.conveyorRunning}
        />
        <FlowArrow
          position={[0.45, 0.265, 0.35]}
          direction={[1, 0, 0]}
          color="#16a34a"
          active={telemetry.conveyorRunning}
        />
      </ComponentModel>

      {/* 34. FIXED-SPEED GEARED CONVEYOR MOTOR (No Servo / No VFD) */}
      <ComponentModel
        id="conveyor-motor"
        explodeOffset={[-0.10, -0.04, 0.04]}
        interaction={interaction}
      >
        <group position={[-0.72, 0.168, 0.15]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.14, 0.09, 0.11]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Geared head */}
          <mesh position={[0.035, 0.005, 0]} castShadow>
            <boxGeometry args={[0.052, 0.056, 0.056]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
          </mesh>
          {/* Motor barrel */}
          <mesh position={[-0.025, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.028, 0.028, 0.075, 22]} />
            <meshStandardMaterial color="#1e293b" metalness={0.62} roughness={0.4} />
          </mesh>
          {/* Terminal box & contactor-fed status LED */}
          <mesh position={[-0.02, 0.033, 0]} castShadow>
            <boxGeometry args={[0.032, 0.018, 0.032]} />
            <meshStandardMaterial color="#334155" roughness={0.48} />
          </mesh>
          <mesh position={[-0.02, 0.044, 0]}>
            <sphereGeometry args={[0.0045, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.conveyorRunning ? '#22c55e' : '#64748b'}
              emissive={telemetry.conveyorRunning ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.conveyorRunning ? 1.3 : 0}
            />
          </mesh>
          {/* Side drive guard linking motor to left conveyor drum */}
          <mesh
            ref={pulleyWheelRef}
            position={[0.02, 0.03, 0.025]}
            rotation={[0.45, 0, 0]}
            castShadow
          >
            <boxGeometry args={[0.055, 0.055, 0.02]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.38} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 38. FRL AIR PREPARATION UNIT (Filter, Regulator, Lubricator + Pressure Gauge & Lockout) */}
      <ComponentModel
        id="frl-unit"
        explodeOffset={[-0.08, -0.04, 0.06]}
        interaction={interaction}
      >
        <group position={[-0.24, 0.135, 0.08]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.10, 0.11, 0.07]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Mounting bracket */}
          <mesh position={[0, 0.032, -0.022]} castShadow>
            <boxGeometry args={[0.095, 0.045, 0.01]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.35} />
          </mesh>
          {/* Filter + Regulator + Lubricator header blocks */}
          {[-0.025, 0.025].map((fx, i) => (
            <group key={i} position={[fx, 0, 0]}>
              <mesh position={[0, 0.02, 0]} castShadow>
                <boxGeometry args={[0.028, 0.024, 0.028]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.015, 0]}>
                <cylinderGeometry args={[0.012, 0.011, 0.044, 14]} />
                <meshPhysicalMaterial
                  color="#f8fafc"
                  transparent
                  opacity={0.48}
                  roughness={0.12}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
          {/* Regulator top knob + pressure gauge */}
          <mesh position={[-0.025, 0.042, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.018, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.025, 0.022, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.008, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          {/* Red/Yellow pneumatic lockout slide */}
          <mesh position={[-0.052, 0.02, 0]}>
            <boxGeometry args={[0.02, 0.016, 0.022]} />
            <meshStandardMaterial color="#eab308" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 37. 5/2 SOLENOID DIRECTIONAL VALVE */}
      <ComponentModel
        id="solenoid-valve-5-2"
        explodeOffset={[-0.04, -0.04, 0.06]}
        interaction={interaction}
      >
        <group position={[-0.10, 0.14, 0.08]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.09, 0.06, 0.06]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.028, 0.026]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.28} />
          </mesh>
          {/* 24V DC Solenoid Pilot Coil */}
          <mesh position={[-0.036, 0.002, 0]} castShadow>
            <boxGeometry args={[0.022, 0.024, 0.022]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.036, 0.016, 0]}>
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pneumatic52Energized ? '#22c55e' : '#f59e0b'}
              emissive={telemetry.pneumatic52Energized ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pneumatic52Energized ? 1.3 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 35. PNEUMATIC DOUBLE-ACTING CYLINDER (Mounted behind Conveyor Filling Station) */}
      <ComponentModel
        id="pneumatic-cylinder"
        explodeOffset={[0.04, 0.06, -0.06]}
        interaction={interaction}
      >
        <group position={[0.056, 0.278, 0.085]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.075, 0.07, 0.11]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rigid support stanchion from floor */}
          <mesh position={[0, -0.14, -0.015]} castShadow>
            <boxGeometry args={[0.03, 0.25, 0.028]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
          </mesh>
          {/* Aluminum ISO cylinder barrel */}
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.075, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.26} />
          </mesh>
          {/* Front & rear anodized end caps */}
          {[-0.038, 0.038].map((cz, ci) => (
            <mesh key={ci} position={[0, 0, cz]} castShadow>
              <boxGeometry args={[0.038, 0.038, 0.012]} />
              <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
          {/* Extending chrome piston rod */}
          <mesh
            position={[0, 0, 0.038 + rodLength / 2]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.0055, 0.0055, rodLength, 14]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.14} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 39. FLOW-CONTROL THROTTLE VALVES (On Cylinder Extend & Retract Ports) */}
      <ComponentModel
        id="flow-control-valves"
        explodeOffset={[0.04, 0.10, -0.04]}
        interaction={interaction}
      >
        <group position={[0.056, 0.304, 0.085]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.05, 0.036, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[-0.03, 0.03].map((fz, fi) => (
            <group key={fi} position={[0, 0, fz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.006, 0.006, 0.016, 12]} />
                <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.011, 0]}>
                <cylinderGeometry args={[0.0045, 0.0045, 0.008, 10]} />
                <meshStandardMaterial color="#2563eb" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      </ComponentModel>

      {/* 40. PNEUMATIC CYLINDER POSITION SENSORS (Retracted & Extended Reed Switches) */}
      <ComponentModel
        id="cylinder-position-sensors"
        explodeOffset={[0.10, 0.06, -0.04]}
        interaction={interaction}
      >
        <group position={[0.078, 0.278, 0.085]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.036, 0.04, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[
            { zOff: -0.022, active: telemetry.gateRetractedSensor },
            { zOff: 0.022, active: telemetry.gateExtendedSensor },
          ].map(({ zOff, active }, idx) => (
            <group key={idx} position={[0, 0, zOff]}>
              <mesh castShadow>
                <boxGeometry args={[0.01, 0.012, 0.022]} />
                <meshStandardMaterial color="#1e293b" roughness={0.45} />
              </mesh>
              <mesh position={[0.006, 0, 0]}>
                <sphereGeometry args={[0.0035, 10, 10]} />
                <meshStandardMaterial
                  color={active ? '#22c55e' : '#64748b'}
                  emissive={active ? '#22c55e' : '#000000'}
                  emissiveIntensity={active ? 1.4 : 0}
                />
              </mesh>
            </group>
          ))}
        </group>
      </ComponentModel>

      {/* 36. PNEUMATIC STOPPER GATE (& Optional Upstream Accumulation Gate) */}
      <ComponentModel
        id="stopper-gate"
        explodeOffset={[0.06, 0.08, 0.08]}
        interaction={interaction}
      >
        {/* Cushioned main filling-station stopper arm moved dynamically by piston rod */}
        <group position={[0.056, 0.278, gatePlateZ]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.06, 0.05, 0.05]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Steel stopper arm */}
          <mesh castShadow>
            <boxGeometry args={[0.016, 0.036, 0.032]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.24} />
          </mesh>
          {/* Cushioned red/black impact bumper facing incoming container */}
          <mesh position={[-0.01, 0, 0]} castShadow>
            <boxGeometry args={[0.006, 0.032, 0.028]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>

        {/* Optional Upstream Accumulation Gate Bracket (Ghost/Slate dashed style to mark Optional) */}
        <group position={[-0.22, 0.285, 0.145]}>
          <mesh castShadow>
            <boxGeometry args={[0.014, 0.028, 0.026]} />
            <meshStandardMaterial color="#94a3b8" transparent opacity={0.65} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, -0.025]}>
            <boxGeometry args={[0.024, 0.024, 0.034]} />
            <meshStandardMaterial color="#64748b" transparent opacity={0.65} roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 41. PHOTOELECTRIC CONTAINER-DETECTION SENSORS (Approach, Filling Presence, Outfeed) */}
      <ComponentModel
        id="photoelectric-sensor"
        explodeOffset={[0, 0.06, 0.12]}
        interaction={interaction}
      >
        {[
          { x: -0.15, active: telemetry.infeedPresenceDetected },
          { x: 0.015, active: telemetry.fillingStationDetected },
          { x: 0.68, active: telemetry.outfeedDetected },
        ].map(({ x, active }, idx) => (
          <group key={idx} position={[x, 0.295, 0.33]}>
            <mesh userData={{ isHitBox: true }}>
              <boxGeometry args={[0.055, 0.065, 0.055]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <boxGeometry args={[0.014, 0.06, 0.014]} />
              <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.022, 0.024, 0.026]} />
              <meshStandardMaterial color="#1e293b" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0, -0.014]}>
              <cylinderGeometry args={[0.0055, 0.0055, 0.006, 12]} />
              <meshStandardMaterial
                color={active ? '#22c55e' : '#f59e0b'}
                emissive={active ? '#22c55e' : '#f59e0b'}
                emissiveIntensity={active ? 1.35 : 0.25}
              />
            </mesh>
          </group>
        ))}
      </ComponentModel>

      {/* 42. OUTPUT CONTAINERS (6 reusable translucent bottles) */}
      <ComponentModel
        id="containers"
        explodeOffset={[0, 0.08, 0.14]}
        interaction={interaction}
      >
        {[-0.72, -0.58, -0.44, -0.32]
          .slice(0, Math.min(4, Math.max(1, 5 - telemetry.completedContainers.length)))
          .map((ix, idx) => (
            <MoldedContainer key={`infeed-${idx}`} position={[ix, 0.24, 0.24]} fillRatio={0} />
          ))}

        <MoldedContainer
          position={[telemetry.activeContainerX, 0.24, 0.24]}
          fillRatio={telemetry.activeContainerFill}
          liquidColor={telemetry.activeContainerColor}
        />

        {(
          [
            [0.81, 0.195],
            [0.90, 0.285],
            [0.99, 0.195],
            [1.00, 0.285],
          ] as [number, number][]
        )
          .slice(0, telemetry.completedContainers.length)
          .map(([cx, cz], idx) => {
            const rec = telemetry.completedContainers[idx];
            return (
              <MoldedContainer
                key={`done-${rec.batchNumber}-${idx}`}
                position={[cx, 0.24, cz]}
                fillRatio={rec.fillRatio}
                liquidColor={rec.color}
                capped
              />
            );
          })}
      </ComponentModel>
    </group>
  );
};
