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

export const MixingAssembly: React.FC<MixingAssemblyProps> = ({ interaction, telemetry }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const agitatorRef = useRef<THREE.Group>(null);
  const swirlRef = useRef<THREE.Group>(null);
  const streamARef = useRef<THREE.Mesh>(null);
  const streamBRef = useRef<THREE.Mesh>(null);

  const vx = 0.02;
  const vz = -0.14;
  const vr = 0.105;
  const vy0 = 0.52;
  const vh = 0.34;
  const usableLiquidH = vh - 0.032;

  const isInspectingInterior =
    interaction.selectedId !== null && VESSEL_INTERIOR_IDS.has(interaction.selectedId);

  const isTransparent =
    interaction.viewMode === 'transparent-vessel' ||
    interaction.viewMode === 'sensor-placement' ||
    isInspectingInterior;

  useFrame((state, delta) => {
    if (agitatorRef.current && telemetry.mixerActive) {
      const speed = (telemetry.rpm / 60) * Math.PI * 0.45;
      agitatorRef.current.rotation.y += delta * Math.max(3.6, speed);
    }
    if (swirlRef.current && telemetry.mixerActive) {
      swirlRef.current.rotation.y += delta * 4.8;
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

  // Entry nozzle local offsets inside vessel group [vx, vy0, vz]
  // Port A world (-0.055, 0.885, -0.175) -> local (-0.075, 0.345, -0.035)
  // Port B world (-0.058, 0.885, -0.115) -> local (-0.078, 0.345, +0.025)
  const liquidSurfaceY = 0.018 + totalH;
  const streamAHeight = Math.max(0.02, 0.34 - liquidSurfaceY);
  const streamBHeight = Math.max(0.02, 0.34 - liquidSurfaceY);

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

  return (
    <group>
      {/* 15. MIXING TANK LOAD CELLS (4-Point Strain-Gauge Support + Overload Stops + Vibration Pads) */}
      <ComponentModel
        id="load-cells"
        explodeOffset={[0, -0.05, 0]}
        interaction={interaction}
      >
        <group position={[vx, 0.446, vz]}>
          <mesh position={[0, 0.038, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.26, 0.072, 0.26]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rigid lower load-distribution frame bolted above vessel bridge */}
          <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.016, 0.24]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.78} />
          </mesh>
          {/* 4 Individual Corner Strain-Gauge Load Cells + Elastomer Vibration Isolators */}
          {[
            [-0.088, -0.088],
            [0.088, -0.088],
            [-0.088, 0.088],
            [0.088, 0.088],
          ].map(([lx, lz], i) => (
            <group key={`lc-${i}`} position={[lx, 0.036, lz]}>
              {/* Elastomer vibration isolation pad */}
              <mesh position={[0, -0.015, 0]}>
                <boxGeometry args={[0.036, 0.008, 0.036]} />
                <meshStandardMaterial color="#1e293b" roughness={0.85} />
              </mesh>
              {/* Machined aluminum shear-beam load-cell block */}
              <mesh castShadow>
                <boxGeometry args={[0.034, 0.028, 0.044]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.86} />
              </mesh>
              {/* Strain-gauge sealing potting badge */}
              <mesh position={[lx > 0 ? 0.018 : -0.018, 0, 0]}>
                <boxGeometry args={[0.003, 0.016, 0.022]} />
                <meshStandardMaterial color="#9333ea" roughness={0.4} />
              </mesh>
            </group>
          ))}
          {/* Center mechanical overload protection stop column */}
          <mesh position={[0, 0.034, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.034, 14]} />
            <meshStandardMaterial color="#C8102E" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Upper stainless tank weighing ring supporting mixing vessel */}
          <mesh position={[0, 0.064, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.23, 0.016, 0.23]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.25}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 16. LOAD-CELL SUMMING JUNCTION BOX (Mounted beside weighing bridge) */}
      <ComponentModel
        id="load-cell-junction-box"
        explodeOffset={[0.10, -0.02, 0.04]}
        interaction={interaction}
      >
        <group position={[0.215, 0.485, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.075, 0.075, 0.095]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Mounting bracket arm */}
          <mesh position={[-0.045, -0.03, 0]} castShadow>
            <boxGeometry args={[0.06, 0.012, 0.05]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
          </mesh>
          {/* IP-rated shielded junction box */}
          <mesh castShadow>
            <boxGeometry args={[0.054, 0.046, 0.078]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0.028, 0, 0]}>
            <boxGeometry args={[0.004, 0.034, 0.062]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          {/* Sealed cable glands */}
          {[-0.022, 0, 0.022].map((gz, gi) => (
            <mesh key={gi} position={[-0.03, 0, gz]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0045, 0.0045, 0.01, 10]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 24. OPTIONAL VESSEL HEATING ARRANGEMENT & THERMAL CUTOFF COLLAR */}
      <ComponentModel
        id="heater-element"
        explodeOffset={[0.08, -0.02, 0.06]}
        interaction={interaction}
      >
        <group position={[vx, 0.56, vz]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[vr + 0.018, vr + 0.018, 0.055, 24]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Wrap-around optional band collar leaving front sight window unobstructed */}
          <mesh castShadow>
            <cylinderGeometry
              args={[vr + 0.006, vr + 0.006, 0.038, 32, 1, true, 0.92, Math.PI * 2 - 1.84]}
            />
            <meshStandardMaterial
              color={telemetry.heaterActive ? '#ea580c' : '#64748b'}
              emissive={telemetry.heaterActive ? '#ea580c' : '#000000'}
              emissiveIntensity={telemetry.heaterActive ? 0.55 : 0}
              metalness={0.65}
              roughness={0.38}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Independent hardware over-temperature cutoff housing */}
          <mesh position={[vr + 0.012, 0.008, -0.02]} castShadow>
            <boxGeometry args={[0.02, 0.03, 0.028]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 13. MIXING VESSEL (2-3 L vertical cylindrical vessel) */}
      <ComponentModel id="mixing-vessel" explodeOffset={[0, 0.02, 0]} interaction={interaction}>
        <group position={[vx, vy0, vz]}>
          {/* Bottom dished flange on load-cell platter */}
          <mesh position={[0, 0.012, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[vr + 0.008, vr + 0.008, 0.024, 36]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.88} />
          </mesh>
          <mesh position={[0, vh - 0.01, 0]} castShadow>
            <cylinderGeometry args={[vr + 0.01, vr + 0.01, 0.02, 36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.88} />
          </mesh>

          {isTransparent ? (
            <mesh
              position={[0, vh / 2, 0]}
              userData={{ noRaycast: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[vr, vr, vh - 0.02, 36, 1, true]} />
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
              {/* Stainless outer jacket with wide front sight window centered on +Z */}
              <mesh position={[0, vh / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[vr, vr, vh - 0.024, 36, 1, true, 0.85, Math.PI * 2 - 1.70]}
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
                  args={[vr - 0.001, vr - 0.001, vh - 0.028, 24, 1, true, -0.85, 1.70]}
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

          {/* WORKING VOLUME LIQUID INSIDE VESSEL */}
          {hasLiquid && (
            <group>
              {telemetry.isSeparatedIngredients ? (
                <>
                  {/* Ingredient A lower column (stays intact when Ingredient B enters!) */}
                  {hA > 0.003 && (
                    <mesh
                      position={[0, 0.018 + hA / 2, 0]}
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

                  {/* Interaction / diffusion interface band where Ingredient B meets Ingredient A */}
                  {hA > 0.003 && hB > 0.003 && (
                    <mesh
                      position={[0, 0.018 + hA, 0]}
                      userData={{ noRaycast: true, dynamicLiquid: true }}
                      raycast={() => null}
                    >
                      <cylinderGeometry args={[liquidRadius, liquidRadius, 0.008, 32]} />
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

                  {/* Ingredient B upper column rising smoothly above Ingredient A */}
                  {hB > 0.003 && (
                    <mesh
                      position={[0, 0.018 + hA + hB / 2, 0]}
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
                /* Single Homogeneous Liquid Body (Stage 1 Dosing A, Final Mixture, Discharge) */
                <mesh
                  position={[0, 0.018 + totalH / 2, 0]}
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

              {/* Crisp Liquid Surface Meniscus */}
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

          {/* Animated Liquid Dosing Inlet Streams Entering Vessel */}
          {telemetry.streamAActive && (
            <mesh
              ref={streamARef}
              position={[-0.075, liquidSurfaceY + streamAHeight / 2, -0.035]}
              userData={{ noRaycast: true, dynamicLiquid: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[0.0034, 0.0038, streamAHeight, 10]} />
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
              position={[-0.078, liquidSurfaceY + streamBHeight / 2, 0.025]}
              userData={{ noRaycast: true, dynamicLiquid: true }}
              raycast={() => null}
            >
              <cylinderGeometry args={[0.0034, 0.0038, streamBHeight, 10]} />
              <meshStandardMaterial
                color={telemetry.colorB}
                emissive={telemetry.colorB}
                emissiveIntensity={0.45}
                transparent
                opacity={0.92}
              />
            </mesh>
          )}

          {/* Agitation Vortex / Mixing Swirl Streaks during Active Mixing */}
          {hasLiquid && telemetry.mixerActive && (
            <group ref={swirlRef} position={[0, liquidSurfaceY + 0.003, 0]}>
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                userData={{ noRaycast: true, dynamicLiquid: true }}
                raycast={() => null}
              >
                <ringGeometry args={[0.02, 0.068, 28, 1, 0, Math.PI * 1.4]} />
                <meshStandardMaterial
                  color={swirlAccentColor}
                  emissive={swirlAccentColor}
                  emissiveIntensity={0.25}
                  transparent
                  opacity={0.78}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh
                position={[0, -Math.min(0.06, totalH * 0.4), 0]}
                rotation={[-Math.PI / 2, 0, Math.PI]}
                userData={{ noRaycast: true, dynamicLiquid: true }}
                raycast={() => null}
              >
                <ringGeometry args={[0.024, 0.076, 24, 1, 0, Math.PI * 1.1]} />
                <meshStandardMaterial
                  color={telemetry.finalMixtureColor}
                  emissive={telemetry.finalMixtureColor}
                  emissiveIntensity={0.2}
                  transparent
                  opacity={0.62}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}
        </group>
      </ComponentModel>

      {/* 14. VESSEL LID */}
      <ComponentModel id="vessel-lid" explodeOffset={[0, 0.12, 0]} interaction={interaction}>
        <group position={[vx, vy0 + vh + 0.012, vz]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[vr + 0.012, vr + 0.012, 0.024, 36]} />
            <meshStandardMaterial
              color="#94a3b8"
              roughness={0.28}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, 0.018, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.024, 0.018, 20]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 17 & 18. VERTICAL ROTATING SHAFT & IMPELLER */}
      <group ref={agitatorRef} position={[vx, 0, vz]}>
        <ComponentModel id="mixer-shaft" explodeOffset={[0, 0.16, 0]} interaction={interaction}>
          <mesh position={[0, 0.795, 0]} userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.018, 0.018, 0.44, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.795, 0]} castShadow>
            <cylinderGeometry args={[0.0065, 0.0065, 0.44, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.96, 0]} castShadow>
            <cylinderGeometry args={[0.016, 0.016, 0.016, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
        </ComponentModel>

        <ComponentModel id="impeller" explodeOffset={[0, 0.08, 0]} interaction={interaction}>
          <group position={[0, 0.585, 0]}>
            <mesh userData={{ isHitBox: true }}>
              <cylinderGeometry args={[0.06, 0.06, 0.04, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.015, 0.015, 0.022, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3].map((bi) => (
              <group key={bi} rotation={[0, (bi * Math.PI) / 2, 0]}>
                <mesh position={[0.035, 0, 0]} rotation={[0.55, 0, 0]} castShadow>
                  <boxGeometry args={[0.046, 0.005, 0.022]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>
            ))}
          </group>
        </ComponentModel>
      </group>

      {/* 16. MECHANICAL SHAFT COUPLING & MOTOR BRACKET */}
      <ComponentModel
        id="mixer-coupling"
        explodeOffset={[0, 0.22, 0]}
        interaction={interaction}
      >
        <mesh position={[0.05, 1.055, vz]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.02, 0.14]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.32}
            metalness={0.82}
            roughnessMap={brushedTex}
          />
        </mesh>
        <group position={[vx, 1.015, vz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.036, 20]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.021, 0.021, 0.01, 20]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 15. 24V DC GEARED MIXER MOTOR */}
      <ComponentModel id="mixer-motor" explodeOffset={[0, 0.30, 0]} interaction={interaction}>
        <group position={[vx, 1.15, vz]}>
          <mesh position={[0, -0.055, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.055, 24]} />
            <meshStandardMaterial color="#64748b" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.025, 0]} castShadow>
            <cylinderGeometry args={[0.038, 0.038, 0.11, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.085, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.038, 0.016, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          <mesh position={[0.044, 0.035, 0]} castShadow>
            <boxGeometry args={[0.022, 0.034, 0.032]} />
            <meshStandardMaterial color="#334155" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 19. HALL-EFFECT / PROXIMITY RPM FEEDBACK SENSOR */}
      <ComponentModel id="rpm-sensor" explodeOffset={[0.08, 0.18, 0.04]} interaction={interaction}>
        <group position={[vx + 0.035, 0.96, vz + 0.01]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.068, 0.06]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0.016, 0.04, -0.01]} castShadow>
            <boxGeometry args={[0.012, 0.08, 0.024]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.0075, 0.0075, 0.044, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[-0.024, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0065, 0.0065, 0.006, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.35} />
          </mesh>
          <mesh position={[0.023, 0.005, 0]}>
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.mixerActive ? '#f59e0b' : '#64748b'}
              emissive={telemetry.mixerActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={telemetry.mixerActive ? 1.5 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 21. PT100 TEMPERATURE PROBE */}
      <ComponentModel id="temp-sensor" explodeOffset={[-0.05, 0.20, 0.04]} interaction={interaction}>
        <group position={[-0.025, 0.765, -0.11]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.02, 0.02, 0.29, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.011, 0.011, 0.016, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.028, 14]} />
            <meshStandardMaterial color="#d97706" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.005, 0]} castShadow>
            <cylinderGeometry args={[0.0048, 0.0048, 0.245, 12]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, -0.125, 0]}>
            <cylinderGeometry args={[0.0055, 0.0055, 0.016, 12]} />
            <meshStandardMaterial color="#d97706" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 22. UPPER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-1"
        explodeOffset={[-0.08, 0.20, 0.06]}
        interaction={interaction}
      >
        <group position={[-0.045, 0.815, -0.08]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.02, 0.02, 0.20, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.016, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.09, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.028, 14]} />
            <meshStandardMaterial color="#16a34a" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.005, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.155, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.08, 0]}>
            <cylinderGeometry args={[0.0068, 0.0068, 0.02, 12]} />
            <meshStandardMaterial color="#15803d" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 23. LOWER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-2"
        explodeOffset={[0.08, 0.20, 0.06]}
        interaction={interaction}
      >
        <group position={[0.068, 0.745, -0.08]}>
          <mesh userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.02, 0.02, 0.34, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.016, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.028, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.32} />
          </mesh>
          <mesh position={[0, -0.005, 0]} castShadow>
            <cylinderGeometry args={[0.005, 0.005, 0.295, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.15, 0]}>
            <cylinderGeometry args={[0.0068, 0.0068, 0.02, 12]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>
    </group>
  );
};
