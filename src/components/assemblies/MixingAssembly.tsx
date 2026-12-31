import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { createBrushedMetalTexture } from './materials';
import {
  getMeniscusHighlightColor,
  interpolateOpticalLiquidColor,
} from '../../utils/liquidColorMixing';

interface MixingAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

const VESSEL_INTERIOR_IDS = new Set([
  'temp-sensor',
  'conductivity-probe-1',
  'conductivity-probe-2',
  'mixer-shaft',
  'impeller',
]);

/**
 * Servo-Driven Vertical Mixing Assembly (Top to Bottom inside 1000 x 600 x 1150 mm envelope):
 * 1. Mitsubishi HG-KNS23 AC Servo Motor (200 W, 200 V, 22-bit encoder, NO brake; 60x60x106.6 mm, Ø14x30 mm shaft)
 * 2. Motor Mounting Plate (100 x 100 x 6 mm proposed, rigid frame bridge support)
 * 3. Flexible Shaft Coupling (14 mm motor bore -> 8 mm shaft bore, Ø 32 x 40 mm proposed)
 * 4. Separate Shaft-Support Bearing Housing (above tank entry; isolates radial load & vibration from servo)
 * 5. SS316 Mixing Shaft (Ø 8 mm, 1:1 direct transmission)
 * 6. Tank Entry Shaft Seal Assembly (on vessel lid boss)
 * 7. Four-Blade Pitched-Blade Impeller
 * 8. 2-3 L Common Mixing Vessel on 4-Point Strain-Gauge Load Cells
 */
export const MixingAssembly: React.FC<MixingAssemblyProps> = ({ interaction, telemetry }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const agitatorRef = useRef<THREE.Group>(null);
  const swirlRef = useRef<THREE.Group>(null);
  const streamARef = useRef<THREE.Mesh>(null);
  const streamBRef = useRef<THREE.Mesh>(null);

  const vx = -0.050;
  const vz = -0.135;
  const vr = 0.084; // Ø 168 mm OD (~2-3 L gross)
  const vy0 = 0.466;
  const vh = 0.215;
  const usableLiquidH = vh - 0.030;

  const isInspectingInterior =
    interaction.selectedId !== null && VESSEL_INTERIOR_IDS.has(interaction.selectedId);

  const isTransparent =
    interaction.viewMode === 'transparent-vessel' ||
    interaction.viewMode === 'sensor-placement' ||
    isInspectingInterior;

  useFrame((state, delta) => {
    if (agitatorRef.current && telemetry.mixerActive) {
      // Exact 1:1 direct-drive angular velocity from servo RPM (50-400 RPM)
      const radPerSec = (telemetry.rpm * Math.PI * 2) / 60;
      agitatorRef.current.rotation.y += delta * Math.max(2.6, radPerSec * 0.45);
    }
    if (swirlRef.current && telemetry.mixerActive) {
      swirlRef.current.rotation.y += delta * Math.max(2.5, (telemetry.rpm / 60) * 1.4);
    }
    const pulse = 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 18);
    if (streamARef.current) {
      streamARef.current.scale.x = pulse;
      streamARef.current.scale.z = pulse;
    }
    if (streamBRef.current) {
      streamBRef.current.scale.x = pulse;
      streamBRef.current.scale.z = pulse;
    }
  });

  const hasLiquid = telemetry.vesselLevel > 0.005;
  const totalH = Math.max(0, usableLiquidH * telemetry.vesselLevel);
  const hA = Math.max(0, usableLiquidH * telemetry.vesselLayerALevel);
  const hB = Math.max(0, usableLiquidH * telemetry.vesselLayerBLevel);

  const liquidRadius = vr - 0.0055;
  const baseOpacity = isTransparent ? 0.62 : 0.84;

  const liquidSurfaceY = 0.015 + totalH;
  const streamAHeight = Math.max(0.018, vh - liquidSurfaceY);
  const streamBHeight = Math.max(0.018, vh - liquidSurfaceY);

  const interfaceColor = interpolateOpticalLiquidColor(
    telemetry.vesselLayerAColor,
    telemetry.vesselLayerBColor,
    0.5
  );
  const swirlAccentColor = interpolateOpticalLiquidColor(
    telemetry.colorB,
    telemetry.finalMixtureColor,
    Math.min(1, 0.25 + telemetry.vesselMixBlend * 0.75)
  );
  const topMeniscusColor = getMeniscusHighlightColor(
    telemetry.isSeparatedIngredients
      ? telemetry.vesselLayerBColor
      : telemetry.vesselUnifiedColor,
    0.26
  );

  // Bolt hole positions on Ø 70 mm PCD (radius 0.035 m at 45° corners = ±0.02475 m)
  const pcdCorner = 0.02475;

  return (
    <group>
      {/* 15. SINGLE CENTRAL LOAD CELL ASSEMBLY (1x Cantilevered Strain-Gauge Beam + Isolation + Overload Stop) */}
      <ComponentModel
        id="load-cell"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[vx, 0.405, vz]}>
          <mesh position={[0, 0.028, -0.02]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.195, 0.065, 0.195]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rear bridge anchor mount bolted to slotted MS vessel bridge (clear of central drain hole!) */}
          <mesh position={[0, 0.006, -0.062]} castShadow receiveShadow>
            <boxGeometry args={[0.072, 0.012, 0.068]} />
            <meshStandardMaterial color="#475569" roughness={0.42} metalness={0.8} />
          </mesh>
          {/* Elastomer vibration-damping isolation pad */}
          <mesh position={[0, 0.014, -0.062]}>
            <boxGeometry args={[0.052, 0.005, 0.044]} />
            <meshStandardMaterial color="#1e293b" roughness={0.88} />
          </mesh>
          {/* Single Central Strain-Gauge Bending/Shear Beam Load Cell (130 x 30 x 22 mm) */}
          <mesh position={[0, 0.028, -0.038]} castShadow>
            <boxGeometry args={[0.030, 0.022, 0.115]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.88} />
          </mesh>
          {/* Hermetic Silicone Shear-Core Potting Band */}
          <mesh position={[0, 0.028, -0.038]}>
            <boxGeometry args={[0.032, 0.014, 0.034]} />
            <meshStandardMaterial color="#9333ea" roughness={0.42} />
          </mesh>
          {/* Twin M6 Load-Cell Mounting Cap Screws (fixed dead end + live platen end) */}
          {[-0.076, -0.004].map((bz, bi) => (
            <mesh key={`lc-bolt-${bi}`} position={[0, 0.041, bz]} castShadow>
              <cylinderGeometry args={[0.0045, 0.0045, 0.006, 6]} />
              <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.25} />
            </mesh>
          ))}
          {/* Mechanical Overload Stop Pin protecting single load cell from shock over-travel */}
          <mesh position={[0.048, 0.024, 0.022]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.026, 12]} />
            <meshStandardMaterial color="#C8102E" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Upper SS316 Annular Weighing Ring Platen (64 mm central bore clears flexible drain boot!) */}
          <mesh position={[0, 0.049, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.088, 0.088, 0.012, 32]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.25}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 8. COMMON MIXING VESSEL (2-3 L SS316 vertical cylindrical vessel) */}
      <ComponentModel
        id="mixing-vessel"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[vx, vy0, vz]}>
          <mesh position={[0, 0.010, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[vr + 0.007, vr + 0.007, 0.020, 36]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, vh - 0.009, 0]} castShadow>
            <cylinderGeometry args={[vr + 0.008, vr + 0.008, 0.018, 36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.88} />
          </mesh>

          {isTransparent ? (
            <mesh
              position={[0, vh / 2, 0]}
              userData={{ noRaycast: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[vr, vr, vh - 0.018, 36, 1, true]} />
              <meshPhysicalMaterial
                color="#f8fafc"
                transparent
                opacity={0.14}
                roughness={0.08}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          ) : (
            <group>
              <mesh position={[0, vh / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[vr, vr, vh - 0.020, 36, 1, true, 0.85, Math.PI * 2 - 1.70]}
                />
                <meshStandardMaterial
                  color="#cbd5e1"
                  roughness={0.26}
                  metalness={0.88}
                  roughnessMap={brushedTex}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                position={[0, vh / 2, 0]}
                userData={{ noRaycast: true }}
                raycast={() => null}
              >
                <cylinderGeometry
                  args={[vr - 0.001, vr - 0.001, vh - 0.024, 24, 1, true, -0.85, 1.70]}
                />
                <meshPhysicalMaterial
                  color="#f8fafc"
                  transparent
                  opacity={0.14}
                  roughness={0.06}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}

          {hasLiquid && (
            <group>
              {telemetry.isSeparatedIngredients ? (
                <>
                  {hA > 0.003 && (
                    <mesh
                      position={[0, 0.015 + hA / 2, 0]}
                      userData={{ noRaycast: true, dynamicLiquid: true }}
                      raycast={() => null}
                    >
                      <cylinderGeometry args={[liquidRadius, liquidRadius, hA, 32]} />
                      <meshStandardMaterial
                        color={telemetry.vesselLayerAColor}
                        emissive={telemetry.vesselLayerAColor}
                        emissiveIntensity={0.08}
                        transparent
                        opacity={baseOpacity}
                        roughness={0.16}
                      />
                    </mesh>
                  )}
                  {hA > 0.003 && hB > 0.003 && (
                    <mesh
                      position={[0, 0.015 + hA, 0]}
                      userData={{ noRaycast: true, dynamicLiquid: true }}
                      raycast={() => null}
                    >
                      <cylinderGeometry args={[liquidRadius, liquidRadius, 0.006, 32]} />
                      <meshStandardMaterial
                        color={interfaceColor}
                        emissive={interfaceColor}
                        emissiveIntensity={0.12}
                        transparent
                        opacity={Math.min(0.92, baseOpacity + 0.08)}
                        roughness={0.15}
                      />
                    </mesh>
                  )}
                  {hB > 0.003 && (
                    <mesh
                      position={[0, 0.015 + hA + hB / 2, 0]}
                      userData={{ noRaycast: true, dynamicLiquid: true }}
                      raycast={() => null}
                    >
                      <cylinderGeometry args={[liquidRadius, liquidRadius, hB, 32]} />
                      <meshStandardMaterial
                        color={telemetry.vesselLayerBColor}
                        emissive={telemetry.vesselLayerBColor}
                        emissiveIntensity={0.08}
                        transparent
                        opacity={baseOpacity}
                        roughness={0.16}
                      />
                    </mesh>
                  )}
                </>
              ) : (
                <mesh
                  position={[0, 0.015 + totalH / 2, 0]}
                  userData={{ noRaycast: true, dynamicLiquid: true }}
                  raycast={() => null}
                >
                  <cylinderGeometry args={[liquidRadius, liquidRadius, totalH, 32]} />
                  <meshStandardMaterial
                    color={telemetry.vesselUnifiedColor}
                    emissive={telemetry.vesselUnifiedColor}
                    emissiveIntensity={0.10}
                    transparent
                    opacity={baseOpacity}
                    roughness={0.15}
                  />
                </mesh>
              )}

              <mesh
                position={[0, liquidSurfaceY + 0.001, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                userData={{ noRaycast: true, dynamicLiquid: true }}
                raycast={() => null}
              >
                <circleGeometry args={[liquidRadius, 32]} />
                <meshStandardMaterial
                  color={topMeniscusColor}
                  emissive={topMeniscusColor}
                  emissiveIntensity={0.12}
                  transparent
                  opacity={Math.min(0.94, baseOpacity + 0.1)}
                  roughness={0.1}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}

          {telemetry.streamAActive && (
            <mesh
              ref={streamARef}
              position={[-0.034, liquidSurfaceY + streamAHeight / 2, 0.065]}
              userData={{ noRaycast: true, dynamicLiquid: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[0.0030, 0.0034, streamAHeight, 10]} />
              <meshStandardMaterial
                color={telemetry.colorA}
                emissive={telemetry.colorA}
                emissiveIntensity={0.45}
                transparent
                opacity={0.92}
              />
            </mesh>
          )}

          {telemetry.streamBActive && (
            <mesh
              ref={streamBRef}
              position={[0.034, liquidSurfaceY + streamBHeight / 2, 0.065]}
              userData={{ noRaycast: true, dynamicLiquid: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[0.0030, 0.0034, streamBHeight, 10]} />
              <meshStandardMaterial
                color={telemetry.colorB}
                emissive={telemetry.colorB}
                emissiveIntensity={0.45}
                transparent
                opacity={0.92}
              />
            </mesh>
          )}

          {hasLiquid && telemetry.mixerActive && (
            <group ref={swirlRef} position={[0, liquidSurfaceY + 0.002, 0]}>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                userData={{ noRaycast: true, dynamicLiquid: true }}
                raycast={() => null}
              >
                <ringGeometry args={[0.018, 0.058, 26, 1, 0, Math.PI * 1.4]} />
                <meshStandardMaterial
                  color={swirlAccentColor}
                  emissive={swirlAccentColor}
                  emissiveIntensity={0.25}
                  transparent
                  opacity={0.78}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}
        </group>
      </ComponentModel>

      {/* VESSEL LID */}
      <ComponentModel id="vessel-lid" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[vx, vy0 + vh + 0.010, vz]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[vr + 0.010, vr + 0.010, 0.020, 36]} />
            <meshStandardMaterial
              color="#94a3b8"
              roughness={0.28}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 6. TANK ENTRY SHAFT SEALING ARRANGEMENT (SS316 / PTFE Lip Seal Gland on Vessel Lid) */}
      <ComponentModel id="shaft-seal" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[vx, 0.714, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.024, 0.024, 0.036, 14]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Lower bolted SS316 seal flange */}
          <mesh position={[0, -0.008, 0]} castShadow>
            <cylinderGeometry args={[0.020, 0.020, 0.008, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.24} />
          </mesh>
          {/* PTFE sanitary rotary lip-seal collar & compression cap */}
          <mesh position={[0, 0.004, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.016, 18]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.013, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.004, 18]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 4. SEPARATE SHAFT-SUPPORT BEARING ARRANGEMENT (Above Tank Entry, Isolates Radial Load from Servo) */}
      <ComponentModel id="shaft-bearing" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[vx, 0.758, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.075, 0.048, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rigid support cross-arm tying bearing housing back to frame columns (isolated from vessel lid!) */}
          <mesh position={[-0.005, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.255, 0.012, 0.044]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.34} />
          </mesh>
          {/* Machined flanged pillow-block bearing housing */}
          <mesh castShadow>
            <cylinderGeometry args={[0.019, 0.019, 0.030, 22]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.24} />
          </mesh>
          {/* Sealed ball-bearing inner cartridge & locking set collar */}
          <mesh position={[0, 0.016, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.005, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.016, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.005, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 5 & 7. SS316 Ø 8 mm MIXING SHAFT & FOUR-BLADE PITCHED IMPELLER (1:1 Direct Drive) */}
      <group ref={agitatorRef} position={[vx, 0, vz]}>
        <ComponentModel id="mixer-shaft" explodeOffset={[0, 0, 0]} interaction={interaction}>
          <mesh position={[0, 0.658, 0]} userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.014, 0.014, 0.280, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Exact Ø 8 mm SS316 Vertical Mixing Shaft (radius 0.004 m, Y = 0.518..0.798 m) */}
          <mesh position={[0, 0.658, 0]} castShadow>
            <cylinderGeometry args={[0.004, 0.004, 0.280, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.16} />
          </mesh>
          {/* Target trigger collar beneath support bearing */}
          <mesh position={[0, 0.736, 0]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.012, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
        </ComponentModel>

        <ComponentModel
          id="impeller"
          explodeOffset={[0, 0, 0]}
          interaction={interaction}
        >
          {/* Proposed ~40 mm OD, 4-blade SS316 pitched turbine @ 45 degrees */}
          <group position={[0, 0.518, 0]}>
            <mesh userData={{ isHitBox: true }}>
              <cylinderGeometry args={[0.032, 0.032, 0.028, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.0085, 0.0085, 0.014, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3].map((bi) => (
              <group key={bi} rotation={[0, (bi * Math.PI) / 2, 0]}>
                <mesh position={[0.013, 0, 0]} rotation={[Math.PI / 4, 0, 0]} castShadow>
                  <boxGeometry args={[0.014, 0.003, 0.011]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.2} />
                </mesh>
              </group>
            ))}
          </group>
        </ComponentModel>
      </group>

      {/* 2 & 3. MOTOR MOUNTING PLATE (100x100x6 mm) & FLEXIBLE SHAFT COUPLING (14->8 mm bores, Ø32x40 mm) */}
      <ComponentModel
        id="mixer-coupling"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        {/* Frame support rail carrying the 100 x 100 x 6 mm plate */}
        <mesh position={[-0.055, 0.834, vz]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.012, 0.115]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.36} metalness={0.8} />
        </mesh>
        {/* Proposed 100 x 100 x 6 mm Motor Mounting Plate centered on motor axis */}
        <mesh position={[vx, 0.843, vz]} castShadow receiveShadow>
          <boxGeometry args={[0.100, 0.006, 0.100]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.28}
            metalness={0.86}
            roughnessMap={brushedTex}
          />
        </mesh>

        {/* Flexible Shaft Coupling (Ø 32 x 40 mm proposed: upper 14 mm motor bore, lower 8 mm SS316 shaft bore) */}
        <group position={[vx, 0.806, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.024, 0.024, 0.052, 16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Upper aluminum hub (14 mm bore clamping HG-KNS23 shaft) */}
          <mesh position={[0, 0.012, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.016, 22]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.26} />
          </mesh>
          {/* Elastomer jaw spider (vibration isolator) */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.0165, 0.0165, 0.008, 22]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
          {/* Lower aluminum hub (8 mm bore clamping SS316 mixing shaft) */}
          <mesh position={[0, -0.012, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.016, 22]} />
            <meshStandardMaterial color="#64748b" metalness={0.88} roughness={0.28} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 1. MITSUBISHI HG-KNS23 AC SERVO MOTOR (NO BRAKE: 60x60x106.6 mm, Ø14x30 mm straight shaft) */}
      <ComponentModel id="mixer-motor" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[vx, 0.846, vz]}>
          <mesh position={[0, 0.054, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.095, 0.130, 0.095]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Ø 50 x 5 mm locating spigot nesting into mounting plate */}
          <mesh position={[0, -0.0025, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.005, 24]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Straight Ø 14 x 30 mm downward motor shaft extending into upper coupling bore */}
          <mesh position={[0, -0.015, 0]} castShadow>
            <cylinderGeometry args={[0.007, 0.007, 0.030, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.16} />
          </mesh>
          {/* 60 x 60 x 8 mm square aluminum mounting flange */}
          <mesh position={[0, 0.004, 0]} castShadow>
            <boxGeometry args={[0.060, 0.008, 0.060]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.30} />
          </mesh>
          {/* 4 × M5 socket-head bolts on Ø 70 mm PCD */}
          {[
            [-pcdCorner, -pcdCorner],
            [pcdCorner, -pcdCorner],
            [-pcdCorner, pcdCorner],
            [pcdCorner, pcdCorner],
          ].map(([bx, bz], bi) => (
            <mesh key={bi} position={[bx, 0.010, bz]} castShadow>
              <cylinderGeometry args={[0.0032, 0.0032, 0.005, 10]} />
              <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.28} />
            </mesh>
          ))}
          {/* Main 60 x 60 mm servo stator body (total height w/o brake = 106.6 mm -> Y = 0.846..0.953 m) */}
          <mesh position={[0, 0.0533, 0]} castShadow>
            <boxGeometry args={[0.060, 0.0906, 0.060]} />
            <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.45} />
          </mesh>
          {/* Side power + 22-bit encoder connector housing boss giving verified 70 W x 81 H mm radial envelope */}
          <mesh position={[0.005, 0.072, -0.036]} castShadow>
            <boxGeometry args={[0.048, 0.026, 0.012]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.4} />
          </mesh>
          {/* Mitsubishi MELSERVO-JET red brand band & front active badge */}
          <mesh position={[0, 0.092, 0.0308]}>
            <boxGeometry args={[0.054, 0.006, 0.002]} />
            <meshStandardMaterial color="#C8102E" roughness={0.38} />
          </mesh>
          {/* 22-bit Absolute Encoder rear cap (without brake!) */}
          <mesh position={[0, 0.102, 0]} castShadow>
            <cylinderGeometry args={[0.027, 0.029, 0.010, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.5} />
          </mesh>
          {/* IP65 Power + 22-bit Encoder side connectors (77.1 mm overall profile depth) */}
          <mesh position={[0.022, 0.075, -0.026]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.007, 0.007, 0.018, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[-0.018, 0.075, -0.026]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.006, 0.006, 0.018, 12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.38} />
          </mesh>
        </group>
      </ComponentModel>

      {/* AUXILIARY PHYSICAL SHAFT RPM SENSOR (Independent slip check downstream of coupling) */}
      <ComponentModel id="rpm-sensor" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[vx + 0.028, 0.736, vz + 0.010]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.048, 0.052]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0.014, 0.015, -0.008]} castShadow>
            <boxGeometry args={[0.010, 0.036, 0.018]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.006, 0.006, 0.034, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[-0.018, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.005, 0.005, 0.005, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.35} />
          </mesh>
          <mesh position={[0.018, 0.004, 0]}>
            <sphereGeometry args={[0.0036, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.mixerActive ? '#f59e0b' : '#64748b'}
              emissive={telemetry.mixerActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={telemetry.mixerActive ? 1.5 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* PT100 TEMPERATURE PROBE */}
      <ComponentModel id="temp-sensor" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[-0.084, 0.600, -0.102]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.018, 0.018, 0.22, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.105, 0]} castShadow>
            <cylinderGeometry args={[0.009, 0.009, 0.014, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.120, 0]} castShadow>
            <cylinderGeometry args={[0.0085, 0.0085, 0.022, 14]} />
            <meshStandardMaterial color="#d97706" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.0042, 0.0042, 0.190, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.095, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.014, 12]} />
            <meshStandardMaterial color="#d97706" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* UPPER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-1"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[-0.100, 0.642, -0.145]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.018, 0.018, 0.135, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.062, 0]} castShadow>
            <cylinderGeometry args={[0.0085, 0.0085, 0.014, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.078, 0]} castShadow>
            <cylinderGeometry args={[0.0085, 0.0085, 0.022, 14]} />
            <meshStandardMaterial color="#16a34a" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.005, 0]} castShadow>
            <cylinderGeometry args={[0.0044, 0.0044, 0.100, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.048, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.016, 12]} />
            <meshStandardMaterial color="#15803d" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* LOWER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-2"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[0.008, 0.595, -0.135]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.018, 0.018, 0.225, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.108, 0]} castShadow>
            <cylinderGeometry args={[0.0085, 0.0085, 0.014, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.124, 0]} castShadow>
            <cylinderGeometry args={[0.0085, 0.0085, 0.022, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[0.0044, 0.0044, 0.195, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.098, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.016, 12]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>
    </group>
  );
};
