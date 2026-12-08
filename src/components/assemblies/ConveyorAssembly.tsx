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

const BeltSection: React.FC<{
  centerX: number;
  length: number;
  width?: number;
  deckY?: number;
  z?: number;
  running: boolean;
  driveSide?: 'left' | 'right';
  transitionSide?: 'right' | 'left';
}> = ({
  centerX,
  length,
  width = 0.16,
  deckY = 0.24,
  z = 0.24,
  running,
  driveSide = 'left',
  transitionSide = 'right',
}) => {
  const beltTex = useMemo(() => createConveyorBeltTexture(), []);
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const rollerRefs = useRef<THREE.Mesh[]>([]);

  useFrame((_, delta) => {
    if (!running) return;
    beltTex.offset.x -= delta * 0.85;
    rollerRefs.current.forEach((r) => {
      if (r) r.rotation.z -= delta * 6.0;
    });
  });

  const beltWidth = width - 0.028;
  const endRollerX = length / 2 - 0.022;
  const rollerXs = [-endRollerX, -length / 4, 0, length / 4, endRollerX];
  const legXs = [-length / 2 + 0.07, length / 2 - 0.07];
  const motorX = driveSide === 'left' ? -endRollerX + 0.045 : endRollerX - 0.045;
  const deadPlateX = transitionSide === 'right' ? length / 2 + 0.008 : -length / 2 - 0.008;
  const flareSign = transitionSide === 'right' ? 1 : -1;
  const flareX = transitionSide === 'right' ? length / 2 - 0.004 : -length / 2 + 0.004;

  return (
    <group position={[centerX, 0, z]}>
      {/* Main Top Belt Surface with Industrial Ribbed Texture */}
      <mesh position={[0, deckY - 0.006, 0]} castShadow receiveShadow>
        <boxGeometry args={[length - 0.044, 0.01, beltWidth]} />
        <meshStandardMaterial map={beltTex} roughness={0.74} metalness={0.08} />
      </mesh>
      {/* Rounded Belt Wraps around End Drums for Seamless Continuous Loop */}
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
      {/* Stainless Belt Slider Bed under top belt */}
      <mesh position={[0, deckY - 0.014, 0]} receiveShadow>
        <boxGeometry args={[length - 0.052, 0.006, beltWidth - 0.004]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.3} />
      </mesh>
      {/* Return Belt Loop */}
      <mesh position={[0, deckY - 0.038, 0]}>
        <boxGeometry args={[length - 0.052, 0.006, beltWidth - 0.006]} />
        <meshStandardMaterial color="#111827" roughness={0.85} />
      </mesh>

      {/* Crowned End Drums + Intermediate Return Idlers + Flanged Pillow-Block Bearings */}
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
            {/* Steel axle */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.005, 0.005, width + 0.016, 12]} />
              <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.35} />
            </mesh>
            {/* End bearing pillow-block housings */}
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

      {/* Tucked-under Compact Conveyor Drive Housing + Timing Cover (provisional drive arrangement) */}
      <group position={[motorX, deckY - 0.068, -0.02]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.068, 20]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.55} />
        </mesh>
        {/* Anodized mounting bracket up to side channel */}
        <mesh position={[0, 0.022, -0.042]} castShadow>
          <boxGeometry args={[0.042, 0.036, 0.012]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
        </mesh>
        {/* Side belt/chain drive guard linking motor to end drum */}
        <mesh
          position={[driveSide === 'left' ? -0.022 : 0.022, 0.024, -0.056]}
          rotation={[0, 0, driveSide === 'left' ? 0.85 : -0.85]}
          castShadow
        >
          <boxGeometry args={[0.066, 0.026, 0.012]} />
          <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} />
        </mesh>
      </group>

      {/* C-Channel Extruded Side Frames (Front & Rear) */}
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
          {/* Outer tension take-up adjuster blocks */}
          {[-length / 2 + 0.014, length / 2 - 0.014].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.004, sz > 0 ? 0.008 : -0.008]} castShadow>
              <boxGeometry args={[0.024, 0.028, 0.01]} />
              <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.36} />
            </mesh>
          ))}

          {/* Dual Adjustable Polished Stainless Guide Rods */}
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
          {/* Flared Guide Lead-In Horns facing central filling station */}
          <mesh
            position={[flareX, 0.072, sz > 0 ? -0.012 : 0.012]}
            rotation={[0, sz > 0 ? flareSign * 0.28 : -flareSign * 0.28, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.0035, 0.0035, 0.026, 10]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.18} />
          </mesh>

          {/* Machined Guide Rail Stanchions & Clamping Blocks */}
          {[-length / 2 + 0.075, 0, length / 2 - 0.075].map((gx, gi) => (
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

      {/* Under-Frame Structural Cross-Tie Bars */}
      {legXs.map((lx, i) => (
        <mesh key={`tie-${i}`} position={[lx, deckY - 0.046, 0]} castShadow>
          <boxGeometry args={[0.026, 0.018, width - 0.008]} />
          <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
        </mesh>
      ))}

      {/* Frame-Mounted Transition Dead-Plate (physically separated from weighing nest) */}
      <mesh position={[deadPlateX, deckY - 0.006, 0]} castShadow>
        <boxGeometry args={[0.02, 0.008, beltWidth - 0.008]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* Tubular Support Legs, Horizontal Cross Braces & Leveling Feet */}
      {legXs.map((lx, li) => (
        <group key={`legpair-${li}`} position={[lx, 0, 0]}>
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
              <mesh position={[0, 0.016, 0]}>
                <boxGeometry args={[0.036, 0.006, 0.036]} />
                <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.35} />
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
  );
};

/**
 * Molded semi-transparent food-compatible industrial liquid collection container
 * with chamfered heel, grip waist, volume tick bands, contoured shoulder,
 * threaded collar, pouring rim/opening, and internal liquid fill.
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
      {/* Molded semi-transparent neutral food-compatible container shell */}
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

      {/* Container neck collar ring */}
      <mesh position={[0, 0.126, 0]}>
        <cylinderGeometry args={[0.0172, 0.0172, 0.004, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>

      {/* Graduated level tick marks */}
      {[0.03, 0.055, 0.08].map((ty, i) => (
        <mesh key={i} position={[0, ty, 0.0336]}>
          <boxGeometry args={[0.01, 0.0014, 0.001]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}

      {/* Clean industrial screw cap on finished staged output containers */}
      {capped && (
        <mesh position={[0, 0.135, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.013, 24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.45} />
        </mesh>
      )}

      {/* Subtle product wrap band on filled containers */}
      {clampedFill > 0.15 && (
        <mesh position={[0, 0.072, 0]}>
          <cylinderGeometry args={[0.0339, 0.0339, 0.024, 28, 1, true, -0.85, 1.7]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.58} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Internal liquid level + crisp meniscus ring (NEVER shown on empty containers) */}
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
          <mesh position={[0, 0.004 + liquidHeight, 0]} rotation={[-Math.PI / 2, 0, 0]} userData={{ dynamicLiquid: true }}>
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

  return (
    <group>
      {/* 27. INFEED BELT CONVEYOR (X = -0.82 to -0.12) */}
      <ComponentModel
        id="infeed-conveyor"
        explodeOffset={[-0.14, 0, 0.08]}
        interaction={interaction}
      >
        <BeltSection
          centerX={-0.47}
          length={0.70}
          running={telemetry.infeedRunning}
          driveSide="left"
          transitionSide="right"
        />
        <FlowArrow
          position={[-0.48, 0.265, 0.35]}
          direction={[1, 0, 0]}
          color="#0284c7"
          active={telemetry.infeedRunning}
        />
      </ComponentModel>

      {/* 28. INFEED CONTAINER PRESENCE SENSOR */}
      <ComponentModel
        id="container-presence-sensor"
        explodeOffset={[-0.08, 0.06, 0.12]}
        interaction={interaction}
      >
        <group position={[-0.15, 0.295, 0.33]}>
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
              color={telemetry.infeedPresenceDetected ? '#22c55e' : '#ef4444'}
              emissive={telemetry.infeedPresenceDetected ? '#22c55e' : '#ef4444'}
              emissiveIntensity={telemetry.infeedPresenceDetected ? 1.25 : 0.25}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 31. STATIONARY ISOLATED FILLING & WEIGHING STATION (Mechanically separate from moving belts) */}
      <ComponentModel
        id="filling-load-cell"
        explodeOffset={[0, -0.06, 0.10]}
        interaction={interaction}
      >
        <group position={[0.02, 0, 0.24]}>
          <mesh position={[0, 0.18, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.18, 0.12, 0.18]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Bolted floor flange plate with 4 corner hex anchor bolts */}
          <mesh position={[0, 0.01, 0]} receiveShadow castShadow>
            <boxGeometry args={[0.165, 0.02, 0.165]} />
            <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.38} />
          </mesh>
          {[
            [-0.068, -0.068],
            [0.068, -0.068],
            [-0.068, 0.068],
            [0.068, 0.068],
          ].map(([bx, bz], i) => (
            <mesh key={i} position={[bx, 0.023, bz]}>
              <cylinderGeometry args={[0.006, 0.006, 0.008, 6]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
          {/* Rigid isolated column pedestal */}
          <mesh position={[0, 0.088, 0]} castShadow>
            <boxGeometry args={[0.064, 0.132, 0.064]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.34} />
          </mesh>
          {/* Container Load-Cell strain beam + protective side plate */}
          <mesh position={[0, 0.178, 0]} castShadow>
            <boxGeometry args={[0.098, 0.036, 0.052]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.24} />
          </mesh>
          <mesh position={[0, 0.178, 0.027]}>
            <boxGeometry args={[0.044, 0.02, 0.004]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
          {/* Stationary stainless weighing platen (clear mechanical air-gap from Infeed & Outfeed dead-plates) */}
          <mesh position={[0, 0.228, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.148, 0.018, 0.124]} />
            <meshStandardMaterial
              color="#e2e8f0"
              metalness={0.88}
              roughness={0.22}
              roughnessMap={brushedTex}
            />
          </mesh>
          {/* Chamfered container seating nest ring */}
          <mesh position={[0, 0.239, 0]}>
            <cylinderGeometry args={[0.039, 0.042, 0.005, 24]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 29. MITSUBISHI HG-KNS-23 SERVO MOTOR (Conceptual housing + mounting flange + helical coupling) */}
      <ComponentModel
        id="servo-motor"
        explodeOffset={[-0.08, 0.08, -0.04]}
        interaction={interaction}
      >
        <group position={[-0.20, 0.268, 0.085]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.11, 0.08, 0.08]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Servo motor body */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <boxGeometry args={[0.05, 0.078, 0.05]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.52} />
          </mesh>
          {/* Rear encoder housing */}
          <mesh position={[-0.046, 0, 0]} castShadow>
            <boxGeometry args={[0.02, 0.046, 0.046]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          {/* Mitsubishi red accent band */}
          <mesh position={[0.026, 0, 0]}>
            <boxGeometry args={[0.01, 0.052, 0.052]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
          {/* Machined L-flange motor mounting bracket */}
          <mesh position={[0.034, -0.01, 0]} castShadow>
            <boxGeometry args={[0.01, 0.064, 0.062]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
          </mesh>
          {/* Helical flexible coupling to linear screw */}
          <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.024, 18]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0.05, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0145, 0.0145, 0.006, 18]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 30. SERVO INDEXING MECHANISM & PHYSICAL STOPPER (Provisional ball-screw linear guide) */}
      <ComponentModel
        id="servo-positioning"
        explodeOffset={[0, 0.08, 0.06]}
        interaction={interaction}
      >
        <group position={[0.02, 0.268, 0.085]}>
          {/* Structural aluminum actuator rail base */}
          <mesh position={[0, -0.018, 0]} castShadow>
            <boxGeometry args={[0.32, 0.016, 0.056]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Machined end-bearing pillow blocks */}
          {[-0.15, 0.15].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0, 0]} castShadow>
              <boxGeometry args={[0.022, 0.048, 0.058]} />
              <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.35} />
            </mesh>
          ))}
          {/* Twin precision chrome linear guide rods */}
          {[-0.018, 0.018].map((rz, ri) => (
            <mesh key={ri} position={[0, 0, rz]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.0045, 0.0045, 0.30, 12]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
            </mesh>
          ))}
          {/* Central ball-screw drive shaft */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0055, 0.0055, 0.30, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.28} />
          </mesh>
          {/* Rigid floor stanchions under actuator */}
          {[-0.13, 0.13].map((px, i) => (
            <mesh key={i} position={[px, -0.145, 0]} castShadow>
              <boxGeometry args={[0.026, 0.24, 0.032]} />
              <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
            </mesh>
          ))}
        </group>

        {/* Moving Servo Indexing Carriage & Dual-Prong Stainless Bottle Yoke */}
        <group position={[telemetry.servoOffsetX, 0.274, 0.085]}>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.042, 0.058]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.36} />
          </mesh>
          {/* Indexing arm extending forward */}
          <mesh position={[0, 0.004, 0.06]} castShadow>
            <boxGeometry args={[0.018, 0.014, 0.086]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.26} />
          </mesh>
          {/* Sleek dual-prong cradle bar */}
          <mesh position={[0, 0.004, 0.104]} castShadow>
            <boxGeometry args={[0.068, 0.016, 0.01]} />
            <meshStandardMaterial color="#C8102E" roughness={0.42} />
          </mesh>
          {[-0.03, 0.03].map((px, pi) => (
            <mesh key={pi} position={[px, 0.004, 0.114]} castShadow>
              <boxGeometry args={[0.008, 0.016, 0.016]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
          ))}
        </group>

        {/* Independent Front Physical Positioning Guide / Stopper with cushioned U-face */}
        <group position={[0.02, 0.278, 0.326]}>
          <mesh castShadow>
            <boxGeometry args={[0.098, 0.024, 0.014]} />
            <meshStandardMaterial color="#475569" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, -0.009]}>
            <boxGeometry args={[0.072, 0.018, 0.006]} />
            <meshStandardMaterial color="#1e293b" roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.14, 0]} castShadow>
            <boxGeometry args={[0.024, 0.26, 0.02]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 32. FILLING-STATION CONTAINER DETECTION SENSOR */}
      <ComponentModel
        id="filling-station-sensor"
        explodeOffset={[0.04, 0.06, 0.12]}
        interaction={interaction}
      >
        <group position={[0.07, 0.295, 0.33]}>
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
              color={telemetry.fillingStationDetected ? '#22c55e' : '#f59e0b'}
              emissive={telemetry.fillingStationDetected ? '#22c55e' : '#f59e0b'}
              emissiveIntensity={telemetry.fillingStationDetected ? 1.35 : 0.3}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 33. OUTFEED BELT CONVEYOR + COLLECTION STAGING TRAY */}
      <ComponentModel
        id="outfeed-conveyor"
        explodeOffset={[0.14, 0, 0.08]}
        interaction={interaction}
      >
        <BeltSection
          centerX={0.45}
          length={0.58}
          running={telemetry.outfeedRunning}
          driveSide="right"
          transitionSide="left"
        />
        <FlowArrow
          position={[0.45, 0.265, 0.35]}
          direction={[1, 0, 0]}
          color="#16a34a"
          active={telemetry.outfeedRunning}
        />

        {/* Stainless Output Collection Staging Deck at end of Outfeed Conveyor (X = 0.76..1.08) */}
        <group position={[0.92, 0, 0.24]}>
          <mesh position={[0, 0.232, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.32, 0.016, 0.21]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.85}
              roughness={0.28}
              roughnessMap={brushedTex}
            />
          </mesh>
          {/* Rubberized anti-slip collection tray liner */}
          <mesh position={[0, 0.2395, 0]} receiveShadow>
            <boxGeometry args={[0.30, 0.002, 0.19]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          {/* Perimeter containment rails around collection tray */}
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
          {/* Support legs under collection staging tray */}
          {[-0.12, 0.12].map((tx, xi) =>
            [-0.08, 0.08].map((tz, zi) => (
              <group key={`cleg-${xi}-${zi}`} position={[tx, 0, tz]}>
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
      </ComponentModel>

      {/* 34. OUTFEED CONTAINER DETECTION SENSOR */}
      <ComponentModel
        id="outfeed-sensor"
        explodeOffset={[0.14, 0.06, 0.12]}
        interaction={interaction}
      >
        <group position={[0.68, 0.295, 0.33]}>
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
              color={telemetry.outfeedDetected ? '#22c55e' : '#64748b'}
              emissive={telemetry.outfeedDetected ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.outfeedDetected ? 1.3 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 35. REUSABLE INDUSTRIAL LIQUID COLLECTION CONTAINERS (6 total: staged empty on infeed, 1 active, completed on deck) */}
      <ComponentModel
        id="containers"
        explodeOffset={[0, 0.08, 0.14]}
        interaction={interaction}
      >
        {/* Empty containers staged on Infeed Conveyor (never show liquid while empty) */}
        {[-0.72, -0.58, -0.44, -0.32]
          .slice(0, Math.max(1, 5 - telemetry.completedContainers.length))
          .map((ix, idx) => (
            <MoldedContainer key={`infeed-${idx}`} position={[ix, 0.24, 0.24]} fillRatio={0} />
          ))}

        {/* 1 Active container: Infeed -> Stationary Isolated Weighing Nest -> Outfeed */}
        <MoldedContainer
          position={[telemetry.activeContainerX, 0.24, 0.24]}
          fillRatio={telemetry.activeContainerFill}
          liquidColor={telemetry.activeContainerColor}
        />

        {/* Completed containers neatly staged on Outfeed Collection Deck retaining each batch's exact mixture color */}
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
