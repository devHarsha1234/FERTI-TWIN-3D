import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';
import {
  createBrushedMetalTexture,
  createConveyorBeltTexture,
  createTimingBeltTexture,
} from './materials';
import { getMeniscusHighlightColor } from '../../utils/liquidColorMixing';
import { MACHINE_LAYOUT } from '../../config/machineConfig';

interface ConveyorAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

/**
 * Molded semi-transparent food/chemical-compatible output container
 * scaled strictly to configurable bottle diameter/height (default ~67 x 138 mm).
 */
const MoldedContainer: React.FC<{
  position: [number, number, number];
  fillRatio: number;
  liquidColor?: string;
  capped?: boolean;
  diameterMm?: number;
  heightMm?: number;
}> = ({
  position,
  fillRatio,
  liquidColor = '#357C20',
  capped = false,
  diameterMm = 67,
  heightMm = 138,
}) => {
  const scaleXZ = diameterMm / 67;
  const scaleY = heightMm / 138;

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
    <group position={position} scale={[scaleXZ, scaleY, scaleXZ]}>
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

/**
 * 500 mm Laboratory Belt Conveyor with Coupled Mechanical Kinematics:
 * - Green continuous flat conveyor belt (upper & lower return surfaces)
 * - Silver T-slot aluminum extrusion frame + two metallic support legs (180 mm deck height)
 * - Left-side drive roller & right-side idle roller (40 mm diameter) with bearings & right-end tensioners
 * - External black toothed timing belt transmission on the left side + two metallic timing pulleys + motor
 * - Three threaded cylindrical M18 position sensors with blue faces on angled metallic brackets + cables
 * - Downstream stainless collection tray inside the 1000 x 600 mm envelope
 */
export const ConveyorAssembly: React.FC<ConveyorAssemblyProps> = ({
  interaction,
  telemetry,
}) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const beltTex = useMemo(() => createConveyorBeltTexture(), []);
  const timingBeltTex = useMemo(() => createTimingBeltTexture(), []);

  const driveRollerRef = useRef<THREE.Group>(null);
  const idleRollerRef = useRef<THREE.Group>(null);
  const drivingPulleyRef = useRef<THREE.Group>(null);
  const drivenPulleyRef = useRef<THREE.Group>(null);
  const motorShaftRef = useRef<THREE.Mesh>(null);

  const cfg = telemetry.conveyorConfig;
  const kin = telemetry.conveyorKinematics;

  const length = cfg.lengthMm / 1000; // 0.500 m provisional
  const beltWidth = cfg.beltWidthMm / 1000; // 0.120 m provisional
  const rollerR = cfg.rollerDiameterMm / 2000; // 0.020 m (Ø 40 mm)
  const deckY = cfg.deckHeightMm / 1000; // 0.180 m floor-to-top-belt
  const frameWidth = beltWidth + 0.028; // ~148 mm silver extruded side frame span

  const centerX = MACHINE_LAYOUT.conveyorCenterX; // -0.050 m aligned beneath nozzle
  const z = MACHINE_LAYOUT.conveyorZ; // +0.195 m
  const endRollerX = Math.max(0.08, length / 2 - rollerR); // ±0.230 m drum centers
  const rollerAxisY = deckY - rollerR - 0.002; // Top belt surface lands cleanly at deckY

  // Motor & timing pulley geometry on the left drive end
  const motorDropY = 0.080;
  const motorCenterY = rollerAxisY - motorDropY; // ~0.078 m
  const pulleyFrontZ = frameWidth / 2 + 0.016; // +0.090 m local (+0.285 m world < 0.300 m)
  const drivenPulleyR = Math.max(0.014, 0.020 * (cfg.drivenPulleyTeeth / 24));
  const drivingPulleyR = Math.max(
    0.011,
    drivenPulleyR * (cfg.drivingPulleyTeeth / Math.max(8, cfg.drivenPulleyTeeth))
  );

  // Physics-coupled animation loop (no geometry or texture allocations inside useFrame)
  useFrame((_, delta) => {
    if (!telemetry.conveyorRunning) return;
    const dRoller = delta * kin.rollerAngularVelRadS;
    const dMotor = delta * kin.motorAngularVelRadS;

    if (driveRollerRef.current) driveRollerRef.current.rotation.z -= dRoller;
    if (idleRollerRef.current) idleRollerRef.current.rotation.z -= dRoller;
    if (drivenPulleyRef.current) drivenPulleyRef.current.rotation.z -= dRoller;
    if (drivingPulleyRef.current) drivingPulleyRef.current.rotation.z -= dMotor;
    if (motorShaftRef.current) motorShaftRef.current.rotation.z -= dMotor;

    // Continuous linear UV scroll matching calculated belt velocity (m/s)
    beltTex.offset.x -= delta * kin.beltVelocityMps * 2.8;
    timingBeltTex.offset.x -= delta * kin.beltVelocityMps * 3.2;
  });

  // Pneumatic stopper gate extension: blocking bottle centered at X = -0.050 (right front edge -0.016 m)
  const extendFrac = telemetry.pneumaticGateExtendPct;
  const gatePlateZ = 0.125 + extendFrac * 0.068; // 0.125 (clear) -> 0.193 (across belt centerline Z = 0.195)
  const rodLength = 0.055 + extendFrac * 0.068;

  const legXs = [-length * 0.34, length * 0.34];
  const sensors = [
    {
      offsetMm: cfg.infeedSensorOffsetMm,
      active: telemetry.infeedPresenceDetected,
      name: 'infeed',
    },
    {
      offsetMm: cfg.fillingSensorOffsetMm,
      active: telemetry.fillingStationDetected,
      name: 'filling',
    },
    {
      offsetMm: cfg.outfeedSensorOffsetMm,
      active: telemetry.outfeedDetected,
      name: 'outfeed',
    },
  ];

  // Downstream tray starts directly after right idle roller outer drum edge
  const trayStartX = centerX + length / 2 + 0.008;
  const trayWidthX = 0.210;
  const trayCenterX = trayStartX + trayWidthX / 2;

  return (
    <group>
      {/* 500 mm LABORATORY CONVEYOR ASSEMBLY */}
      <ComponentModel
        id="conveyor-belt"
        explodeOffset={[0, 0, 0.07]}
        interaction={interaction}
      >
        <group position={[centerX, 0, z]}>
          {/* Green Continuous Top Belt Surface (exact Y = deckY) */}
          <mesh position={[0, deckY - 0.003, 0]} castShadow receiveShadow>
            <boxGeometry args={[endRollerX * 2, 0.006, beltWidth]} />
            <meshStandardMaterial map={beltTex} roughness={0.68} metalness={0.05} />
          </mesh>

          {/* Green Lower Return Belt Surface */}
          <mesh position={[0, rollerAxisY - rollerR + 0.003, 0]} receiveShadow>
            <boxGeometry args={[endRollerX * 2, 0.005, beltWidth - 0.004]} />
            <meshStandardMaterial map={beltTex} roughness={0.78} metalness={0.04} />
          </mesh>

          {/* Green Belt Wraps Around Left Drive Roller & Right Idle Roller */}
          {[-endRollerX, endRollerX].map((bx, bi) => (
            <mesh
              key={`wrap-${bi}`}
              position={[bx, rollerAxisY, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[rollerR + 0.001, rollerR + 0.001, beltWidth, 24]} />
              <meshStandardMaterial map={beltTex} roughness={0.70} metalness={0.05} />
            </mesh>
          ))}

          {/* Stainless Steel Slider Bed Supporting Upper Belt */}
          <mesh position={[0, deckY - 0.009, 0]} receiveShadow>
            <boxGeometry args={[endRollerX * 2 - 0.015, 0.005, beltWidth - 0.004]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.3} />
          </mesh>

          {/* Left-Side Drive Roller (Ø 40 mm) & Right-Side Idle Roller (Ø 40 mm) */}
          {[
            { x: -endRollerX, isDrive: true, ref: driveRollerRef },
            { x: endRollerX, isDrive: false, ref: idleRollerRef },
          ].map(({ x: rx, isDrive, ref }, idx) => (
            <group key={`roller-${idx}`} position={[rx, rollerAxisY, 0]}>
              <group ref={ref}>
                <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <cylinderGeometry args={[rollerR - 0.002, rollerR - 0.002, beltWidth + 0.006, 22]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
                </mesh>
                {/* Keyway rotation index marker on roller end so spin is visually clear */}
                <mesh position={[rollerR * 0.55, 0, beltWidth / 2 + 0.004]}>
                  <boxGeometry args={[0.006, 0.006, 0.004]} />
                  <meshStandardMaterial color="#334155" roughness={0.4} />
                </mesh>
              </group>

              {/* Stainless Roller Shaft (extends forward on left drive roller for timing pulley) */}
              <mesh
                position={[0, 0, isDrive ? 0.012 : 0]}
                rotation={[Math.PI / 2, 0, 0]}
                castShadow
              >
                <cylinderGeometry
                  args={[0.006, 0.006, frameWidth + (isDrive ? 0.044 : 0.020), 14]}
                />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.2} />
              </mesh>

              {/* Flanged Bearing Housings & Mounting Plates on Both Sides */}
              {[-frameWidth / 2 - 0.007, frameWidth / 2 + 0.007].map((pz, pi) => (
                <group key={pi} position={[0, 0, pz]}>
                  <mesh castShadow>
                    <boxGeometry args={[0.026, 0.026, 0.010]} />
                    <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.4} />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.009, 0.009, 0.012, 14]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.28} />
                  </mesh>
                </group>
              ))}

              {/* Belt Tension Adjustment Screws & Slotted Blocks on Right Idle Roller */}
              {!isDrive &&
                [-frameWidth / 2 - 0.007, frameWidth / 2 + 0.007].map((pz, ti) => (
                  <group key={`tens-${ti}`} position={[0.020, 0, pz]}>
                    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                      <cylinderGeometry args={[0.0032, 0.0032, 0.024, 10]} />
                      <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
                    </mesh>
                    <mesh position={[0.012, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.0055, 0.0055, 0.006, 6]} />
                      <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.35} />
                    </mesh>
                  </group>
                ))}
            </group>
          ))}

          {/* External Left-Side Driven Timing Pulley + Black Toothed Timing Belt Transmission */}
          <group position={[-endRollerX, rollerAxisY, pulleyFrontZ]}>
            <group ref={drivenPulleyRef}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[drivenPulleyR, drivenPulleyR, 0.014, 24]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.22} />
              </mesh>
              <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[drivenPulleyR + 0.003, drivenPulleyR + 0.003, 0.002, 24]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
              </mesh>
              <mesh position={[drivenPulleyR * 0.55, 0, 0.009]}>
                <boxGeometry args={[0.005, 0.005, 0.003]} />
                <meshStandardMaterial color="#C8102E" roughness={0.4} />
              </mesh>
            </group>
          </group>

          {/* Black Toothed Timing Belt Runs (vertical strands linking driven & driving pulleys) */}
          {[-1, 1].map((side, bi) => {
            const xOff =
              side * ((drivenPulleyR + drivingPulleyR) / 2);
            const tiltZ =
              side * Math.atan2(drivenPulleyR - drivingPulleyR, motorDropY);
            return (
              <mesh
                key={`tbelt-${bi}`}
                position={[-endRollerX + xOff, rollerAxisY - motorDropY / 2, pulleyFrontZ]}
                rotation={[0, 0, tiltZ]}
                castShadow
              >
                <boxGeometry args={[0.0045, motorDropY + 0.004, 0.011]} />
                <meshStandardMaterial map={timingBeltTex} roughness={0.82} />
              </mesh>
            );
          })}
          {/* Upper & lower toothed timing belt pulley wraps */}
          <mesh position={[-endRollerX, rollerAxisY, pulleyFrontZ]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry
              args={[drivenPulleyR + 0.0022, drivenPulleyR + 0.0022, 0.011, 24, 1, true, Math.PI, Math.PI]}
            />
            <meshStandardMaterial map={timingBeltTex} roughness={0.82} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[-endRollerX, motorCenterY, pulleyFrontZ]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry
              args={[drivingPulleyR + 0.0022, drivingPulleyR + 0.0022, 0.011, 24, 1, true, 0, Math.PI]}
            />
            <meshStandardMaterial map={timingBeltTex} roughness={0.82} side={THREE.DoubleSide} />
          </mesh>

          {/* Silver Aluminium Extrusion Side Frames + Adjustable Guide Rails */}
          {[-frameWidth / 2, frameWidth / 2].map((sz, i) => (
            <group key={`side-${i}`} position={[0, rollerAxisY, sz]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[length, 0.044, 0.012]} />
                <meshStandardMaterial
                  color="#cbd5e1"
                  metalness={0.84}
                  roughness={0.28}
                  roughnessMap={brushedTex}
                />
              </mesh>
              {/* T-slot top & bottom silver ribs */}
              <mesh position={[0, 0.019, sz > 0 ? 0.004 : -0.004]}>
                <boxGeometry args={[length, 0.005, 0.006]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
              </mesh>
              <mesh position={[0, -0.019, sz > 0 ? 0.004 : -0.004]}>
                <boxGeometry args={[length, 0.005, 0.006]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
              </mesh>
              {/* Compact stainless lateral guide rods keeping bottles centered on 120 mm belt */}
              <mesh
                position={[0, 0.056, sz > 0 ? -0.022 : 0.022]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.0032, 0.0032, length - 0.025, 12]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.18} />
              </mesh>
              {[-0.18, 0.18].map((gx, gi) => (
                <mesh key={gi} position={[gx, 0.038, sz > 0 ? -0.012 : 0.012]} castShadow>
                  <cylinderGeometry args={[0.004, 0.004, 0.040, 10]} />
                  <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
                </mesh>
              ))}
            </group>
          ))}

          {/* Two Metallic Support Legs (Left & Right H-Columns) Reaching Y = 0 Floor */}
          {legXs.map((lx, li) => (
            <group key={`cleg-${li}`} position={[lx, 0, 0]}>
              <mesh position={[0, rollerAxisY - 0.028, 0]} castShadow>
                <boxGeometry args={[0.024, 0.014, frameWidth - 0.006]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.055, 0]} castShadow>
                <boxGeometry args={[0.020, 0.018, frameWidth - 0.016]} />
                <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
              </mesh>
              {[-frameWidth / 2 + 0.010, frameWidth / 2 - 0.010].map((lz, lzi) => (
                <group key={`leg-${li}-${lzi}`} position={[0, 0, lz]}>
                  <mesh position={[0, (rollerAxisY - 0.026) / 2 + 0.008, 0]} castShadow>
                    <boxGeometry args={[0.024, rollerAxisY - 0.030, 0.024]} />
                    <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
                  </mesh>
                  <mesh position={[0, 0.006, 0]} receiveShadow>
                    <cylinderGeometry args={[0.016, 0.018, 0.012, 16]} />
                    <meshStandardMaterial color="#1f2937" roughness={0.85} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>

        {/* Compact Downstream Stainless Collection Tray (X = +208..+418 mm within 1000 mm skid) */}
        <group position={[trayCenterX, 0, z]}>
          <mesh position={[0, deckY - 0.008, 0]} castShadow receiveShadow>
            <boxGeometry args={[trayWidthX, 0.012, 0.168]} />
            <meshStandardMaterial
              color="#cbd5e1"
              metalness={0.85}
              roughness={0.28}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, deckY - 0.001, 0]} receiveShadow>
            <boxGeometry args={[trayWidthX - 0.014, 0.002, 0.152]} />
            <meshStandardMaterial color="#1e293b" roughness={0.82} />
          </mesh>
          <mesh position={[trayWidthX / 2 - 0.005, deckY + 0.012, 0]} castShadow>
            <boxGeometry args={[0.008, 0.030, 0.168]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
          </mesh>
          {[-0.080, 0.080].map((tz, i) => (
            <mesh key={i} position={[0, deckY + 0.012, tz]} castShadow>
              <boxGeometry args={[trayWidthX, 0.030, 0.008]} />
              <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
            </mesh>
          ))}
          {[-0.075, 0.075].map((tx, xi) =>
            [-0.064, 0.064].map((tz, zi) => (
              <group key={`tleg-${xi}-${zi}`} position={[tx, 0, tz]}>
                <mesh position={[0, (deckY - 0.014) / 2 + 0.006, 0]} castShadow>
                  <boxGeometry args={[0.018, deckY - 0.016, 0.018]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.006, 0]}>
                  <cylinderGeometry args={[0.014, 0.016, 0.012, 14]} />
                  <meshStandardMaterial color="#1f2937" roughness={0.85} />
                </mesh>
              </group>
            ))
          )}
        </group>

        <FlowArrow
          position={[centerX - 0.14, deckY + 0.025, z + 0.082]}
          direction={[1, 0, 0]}
          color="#16a34a"
          active={telemetry.conveyorRunning}
          scale={0.82}
        />
        <FlowArrow
          position={[centerX + 0.14, deckY + 0.025, z + 0.082]}
          direction={[1, 0, 0]}
          color="#16a34a"
          active={telemetry.conveyorRunning}
          scale={0.82}
        />
      </ComponentModel>

      {/* FIXED-SPEED GEARED CONVEYOR MOTOR + DRIVING TIMING PULLEY (No VFD / No Servo) */}
      <ComponentModel
        id="conveyor-motor"
        explodeOffset={[-0.08, -0.04, 0.04]}
        interaction={interaction}
      >
        <group position={[centerX - endRollerX, motorCenterY, z]}>
          <mesh position={[0, 0, 0.02]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.10, 0.085, 0.16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Motor mounting plate attached to left drive leg/frame */}
          <mesh position={[0.032, 0.026, frameWidth / 2 - 0.005]} castShadow>
            <boxGeometry args={[0.056, 0.072, 0.010]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.32} />
          </mesh>
          {/* Cylindrical geared motor barrel pointing along Z behind driving pulley */}
          <mesh position={[0, 0, 0.005]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.078, 22]} />
            <meshStandardMaterial color="#1e293b" metalness={0.62} roughness={0.4} />
          </mesh>
          {/* Aluminum gearbox head */}
          <mesh position={[0, 0, 0.052]} castShadow>
            <boxGeometry args={[0.050, 0.050, 0.028]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Terminal box & active status LED */}
          <mesh position={[-0.026, 0.015, -0.005]} castShadow>
            <boxGeometry args={[0.018, 0.024, 0.028]} />
            <meshStandardMaterial color="#334155" roughness={0.48} />
          </mesh>
          <mesh position={[-0.026, 0.029, -0.005]}>
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.conveyorRunning ? '#22c55e' : '#64748b'}
              emissive={telemetry.conveyorRunning ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.conveyorRunning ? 1.3 : 0}
            />
          </mesh>
          {/* Driving shaft + Metallic Driving Timing Pulley aligned directly beneath driven pulley */}
          <mesh
            ref={motorShaftRef}
            position={[0, 0, (0.066 + pulleyFrontZ) / 2]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.005, 0.005, pulleyFrontZ - 0.048, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.2} />
          </mesh>
          <group ref={drivingPulleyRef} position={[0, 0, pulleyFrontZ]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[drivingPulleyR, drivingPulleyR, 0.014, 24]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[drivingPulleyR + 0.003, drivingPulleyR + 0.003, 0.002, 24]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
            </mesh>
            <mesh position={[drivingPulleyR * 0.52, 0, 0.009]}>
              <boxGeometry args={[0.004, 0.004, 0.003]} />
              <meshStandardMaterial color="#2563eb" roughness={0.4} />
            </mesh>
          </group>
        </group>
      </ComponentModel>

      {/* FRL AIR PREPARATION UNIT */}
      <ComponentModel
        id="frl-unit"
        explodeOffset={[-0.06, -0.03, 0.05]}
        interaction={interaction}
      >
        <group position={[-0.225, 0.095, 0.070]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.088, 0.092, 0.062]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.026, -0.018]} castShadow>
            <boxGeometry args={[0.082, 0.038, 0.009]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.35} />
          </mesh>
          {[-0.022, 0.022].map((fx, i) => (
            <group key={i} position={[fx, 0, 0]}>
              <mesh position={[0, 0.018, 0]} castShadow>
                <boxGeometry args={[0.024, 0.020, 0.024]} />
                <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.012, 0]}>
                <cylinderGeometry args={[0.010, 0.009, 0.036, 14]} />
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
          <mesh position={[-0.022, 0.036, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.009, 0.015, 12]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.022, 0.018, 0.016]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.007, 16]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </mesh>
          <mesh position={[-0.044, 0.018, 0]}>
            <boxGeometry args={[0.018, 0.014, 0.018]} />
            <meshStandardMaterial color="#eab308" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 5/2 SOLENOID DIRECTIONAL VALVE */}
      <ComponentModel
        id="solenoid-valve-5-2"
        explodeOffset={[-0.03, -0.03, 0.05]}
        interaction={interaction}
      >
        <group position={[-0.115, 0.095, 0.070]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.080, 0.052, 0.052]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.046, 0.024, 0.024]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.28} />
          </mesh>
          <mesh position={[-0.032, 0.002, 0]} castShadow>
            <boxGeometry args={[0.020, 0.022, 0.020]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.032, 0.014, 0]}>
            <sphereGeometry args={[0.0038, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pneumatic52Energized ? '#22c55e' : '#f59e0b'}
              emissive={telemetry.pneumatic52Energized ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pneumatic52Energized ? 1.3 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* PNEUMATIC DOUBLE-ACTING CYLINDER (Mounted behind filling station at X = -15 mm) */}
      <ComponentModel
        id="pneumatic-cylinder"
        explodeOffset={[0.03, 0.05, -0.05]}
        interaction={interaction}
      >
        <group position={[-0.015, deckY + 0.032, 0.075]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.065, 0.095]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, -0.105, -0.012]} castShadow>
            <boxGeometry args={[0.024, 0.195, 0.024]} />
            <meshStandardMaterial color="#64748b" metalness={0.78} roughness={0.38} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.068, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.86} roughness={0.26} />
          </mesh>
          {[-0.034, 0.034].map((cz, ci) => (
            <mesh key={ci} position={[0, 0, cz]} castShadow>
              <boxGeometry args={[0.034, 0.034, 0.010]} />
              <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
          <mesh
            position={[0, 0, 0.034 + rodLength / 2]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.005, 0.005, rodLength, 14]} />
            <meshStandardMaterial color="#f1f5f9" metalness={0.95} roughness={0.14} />
          </mesh>
        </group>
      </ComponentModel>

      {/* FLOW-CONTROL THROTTLE VALVES */}
      <ComponentModel
        id="flow-control-valves"
        explodeOffset={[0.03, 0.08, -0.03]}
        interaction={interaction}
      >
        <group position={[-0.015, deckY + 0.056, 0.075]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.044, 0.032, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[-0.026, 0.026].map((fz, fi) => (
            <group key={fi} position={[0, 0, fz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.0055, 0.0055, 0.014, 12]} />
                <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.010, 0]}>
                <cylinderGeometry args={[0.004, 0.004, 0.007, 10]} />
                <meshStandardMaterial color="#2563eb" roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      </ComponentModel>

      {/* PNEUMATIC CYLINDER POSITION SENSORS (Reed Switches) */}
      <ComponentModel
        id="cylinder-position-sensors"
        explodeOffset={[0.08, 0.05, -0.03]}
        interaction={interaction}
      >
        <group position={[0.004, deckY + 0.032, 0.075]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.032, 0.036, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[
            { zOff: -0.020, active: telemetry.gateRetractedSensor },
            { zOff: 0.020, active: telemetry.gateExtendedSensor },
          ].map(({ zOff, active }, idx) => (
            <group key={idx} position={[0, 0, zOff]}>
              <mesh castShadow>
                <boxGeometry args={[0.009, 0.010, 0.020]} />
                <meshStandardMaterial color="#1e293b" roughness={0.45} />
              </mesh>
              <mesh position={[0.005, 0, 0]}>
                <sphereGeometry args={[0.0032, 10, 10]} />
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

      {/* PNEUMATIC STOPPER GATE */}
      <ComponentModel
        id="stopper-gate"
        explodeOffset={[0.05, 0.06, 0.06]}
        interaction={interaction}
      >
        <group position={[-0.015, deckY + 0.032, gatePlateZ]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.055, 0.045, 0.045]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.014, 0.032, 0.028]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.24} />
          </mesh>
          <mesh position={[-0.009, 0, 0]} castShadow>
            <boxGeometry args={[0.005, 0.028, 0.024]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 3 CYLINDRICAL THREADED POSITION SENSORS WITH BLUE SENSING FACES + ANGLED BRACKETS + CABLES */}
      <ComponentModel
        id="photoelectric-sensor"
        explodeOffset={[0, 0.05, 0.10]}
        interaction={interaction}
      >
        {sensors.map(({ offsetMm, active, name }) => {
          const sx = centerX + offsetMm / 1000;
          const sy = deckY + 0.042;
          const sz = z + frameWidth / 2 + 0.014;
          return (
            <group key={name} position={[sx, sy, sz]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.044, 0.062, 0.055]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              {/* Individual L-shaped angled metallic mounting bracket bolted to front extrusion */}
              <mesh position={[0, -0.022, -0.010]} castShadow>
                <boxGeometry args={[0.018, 0.036, 0.004]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.30} />
              </mesh>
              <mesh position={[0, -0.004, -0.002]} castShadow>
                <boxGeometry args={[0.018, 0.004, 0.020]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.84} roughness={0.30} />
              </mesh>
              {/* Threaded metallic M18 cylindrical barrel */}
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.0065, 0.0065, 0.028, 16]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.90} roughness={0.22} />
              </mesh>
              {/* Locknuts */}
              {[-0.005, 0.004].map((nz, ni) => (
                <mesh key={ni} position={[0, 0, nz]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.0085, 0.0085, 0.003, 6]} />
                  <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.3} />
                </mesh>
              ))}
              {/* Signature Blue Sensing Face facing container lane (-Z) */}
              <mesh position={[0, 0, -0.015]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.0058, 0.0058, 0.004, 16]} />
                <meshStandardMaterial color="#2563eb" roughness={0.32} />
              </mesh>
              {/* Rear trigger indicator LED */}
              <mesh position={[0, 0.002, 0.015]}>
                <sphereGeometry args={[0.0032, 10, 10]} />
                <meshStandardMaterial
                  color={active ? '#22c55e' : '#f59e0b'}
                  emissive={active ? '#22c55e' : '#f59e0b'}
                  emissiveIntensity={active ? 1.45 : 0.25}
                />
              </mesh>
              {/* Vertical sensor cable drop into lower cable loom */}
              <mesh position={[0, -0.056, 0.012]} castShadow>
                <cylinderGeometry args={[0.0022, 0.0022, 0.112, 8]} />
                <meshStandardMaterial color="#111827" roughness={0.8} />
              </mesh>
            </group>
          );
        })}
      </ComponentModel>

      {/* REUSABLE OUTPUT CONTAINERS (Infeed on 500 mm belt + Filling + Outfeed Collection Tray = 5-6 containers) */}
      <ComponentModel
        id="containers"
        explodeOffset={[0, 0.06, 0.10]}
        interaction={interaction}
      >
        {/* Infeed waiting bottles on left side of 500 mm belt */}
        {[centerX - 0.190, centerX - 0.115]
          .slice(0, telemetry.completedContainers.length >= 3 ? 1 : 2)
          .map((ix, idx) => (
            <MoldedContainer
              key={`infeed-${idx}`}
              position={[ix, deckY, z]}
              fillRatio={0}
              diameterMm={cfg.bottleDiameterMm}
              heightMm={cfg.bottleHeightMm}
            />
          ))}

        {/* Active process bottle controlled by belt kinematics & pneumatic stopper gate */}
        <MoldedContainer
          position={[telemetry.activeContainerX, deckY, z]}
          fillRatio={telemetry.activeContainerFill}
          liquidColor={telemetry.activeContainerColor}
          diameterMm={cfg.bottleDiameterMm}
          heightMm={cfg.bottleHeightMm}
        />

        {/* Completed bottles staged neatly on the downstream stainless collection tray */}
        {(
          [
            [trayStartX + 0.048, z - 0.036],
            [trayStartX + 0.048, z + 0.036],
            [trayStartX + 0.135, z - 0.036],
            [trayStartX + 0.135, z + 0.036],
          ] as [number, number][]
        )
          .slice(0, telemetry.completedContainers.length)
          .map(([cx, cz], idx) => {
            const rec = telemetry.completedContainers[idx];
            return (
              <MoldedContainer
                key={`done-${rec.batchNumber}-${idx}`}
                position={[cx, deckY - 0.002, cz]}
                fillRatio={rec.fillRatio}
                liquidColor={rec.color}
                capped
                diameterMm={cfg.bottleDiameterMm}
                heightMm={cfg.bottleHeightMm}
              />
            );
          })}
      </ComponentModel>
    </group>
  );
};
