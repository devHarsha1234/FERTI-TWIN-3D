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
 * Central ~2-3 L Mixing Vessel, 4-point Load-Cell Support, 24V DC Geared Mixer (PWM, NO VFD/Heater),
 * PT100 probe, Upper/Lower EC probes, and RPM feedback sensor inside 1000 x 600 x 1150 mm envelope.
 */
export const MixingAssembly: React.FC<MixingAssemblyProps> = ({ interaction, telemetry }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const agitatorRef = useRef<THREE.Group>(null);
  const swirlRef = useRef<THREE.Group>(null);
  const streamARef = useRef<THREE.Mesh>(null);
  const streamBRef = useRef<THREE.Mesh>(null);

  const vx = -0.050;
  const vz = -0.135;
  const vr = 0.084; // Ø 168 mm OD (~Ø 160 x 175 mm internal working height = 2-3 L gross)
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

  return (
    <group>
      {/* 15. MIXING TANK LOAD CELLS (4-Point Strain-Gauge Support + Overload Stop + Vibration Pads) */}
      <ComponentModel
        id="load-cells"
        explodeOffset={[0, -0.04, 0]}
        interaction={interaction}
      >
        <group position={[vx, 0.414, vz]}>
          <mesh position={[0, 0.026, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.215, 0.056, 0.215]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rigid lower slotted frame bolted to support bridge */}
          <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.195, 0.012, 0.195]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.78} />
          </mesh>
          {/* 4 Individual Corner Shear-Beam Load Cells + Vibration Pads */}
          {[
            [-0.072, -0.072],
            [0.072, -0.072],
            [-0.072, 0.072],
            [0.072, 0.072],
          ].map(([lx, lz], i) => (
            <group key={`lc-${i}`} position={[lx, 0.026, lz]}>
              <mesh position={[0, -0.011, 0]}>
                <boxGeometry args={[0.030, 0.006, 0.030]} />
                <meshStandardMaterial color="#1e293b" roughness={0.85} />
              </mesh>
              <mesh castShadow>
                <boxGeometry args={[0.028, 0.020, 0.036]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.25} metalness={0.86} />
              </mesh>
              <mesh position={[lx > 0 ? 0.015 : -0.015, 0, 0]}>
                <boxGeometry args={[0.003, 0.012, 0.018]} />
                <meshStandardMaterial color="#9333ea" roughness={0.4} />
              </mesh>
            </group>
          ))}
          {/* Center mechanical overload limit ring */}
          <mesh position={[0.042, 0.024, 0.042]} castShadow>
            <cylinderGeometry args={[0.009, 0.009, 0.024, 12]} />
            <meshStandardMaterial color="#C8102E" metalness={0.7} roughness={0.35} />
          </mesh>
          {/* Upper stainless tank weighing ring */}
          <mesh position={[0, 0.046, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.188, 0.012, 0.188]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.25}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 16. LOAD-CELL SUMMING JUNCTION BOX */}
      <ComponentModel
        id="load-cell-junction-box"
        explodeOffset={[0.08, -0.02, 0.04]}
        interaction={interaction}
      >
        <group position={[0.062, 0.445, -0.175]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.062, 0.058, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[-0.025, -0.022, 0]} castShadow>
            <boxGeometry args={[0.036, 0.010, 0.040]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.038, 0.062]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0.023, 0, 0]}>
            <boxGeometry args={[0.003, 0.028, 0.048]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 13. COMMON MIXING VESSEL (2-3 L vertical cylindrical vessel — NO heater!) */}
      <ComponentModel id="mixing-vessel" explodeOffset={[0, 0.02, 0]} interaction={interaction}>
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
              position={[-0.055, liquidSurfaceY + streamAHeight / 2, -0.035]}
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
              position={[-0.058, liquidSurfaceY + streamBHeight / 2, 0.030]}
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

      {/* 14. VESSEL LID */}
      <ComponentModel id="vessel-lid" explodeOffset={[0, 0.09, 0]} interaction={interaction}>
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
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.020, 0.014, 20]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 19 & 20. VERTICAL ROTATING SHAFT & IMPELLER */}
      <group ref={agitatorRef} position={[vx, 0, vz]}>
        <ComponentModel id="mixer-shaft" explodeOffset={[0, 0.12, 0]} interaction={interaction}>
          <mesh position={[0, 0.642, 0]} userData={{ isHitBox: true }}>
            <cylinderGeometry args={[0.016, 0.016, 0.252, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.642, 0]} castShadow>
            <cylinderGeometry args={[0.0055, 0.0055, 0.252, 16]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.736, 0]} castShadow>
            <cylinderGeometry args={[0.014, 0.014, 0.014, 12]} />
            <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.3} />
          </mesh>
        </ComponentModel>

        <ComponentModel id="impeller" explodeOffset={[0, 0.06, 0]} interaction={interaction}>
          <group position={[0, 0.518, 0]}>
            <mesh userData={{ isHitBox: true }}>
              <cylinderGeometry args={[0.048, 0.048, 0.032, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh castShadow>
              <cylinderGeometry args={[0.013, 0.013, 0.018, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3].map((bi) => (
              <group key={bi} rotation={[0, (bi * Math.PI) / 2, 0]}>
                <mesh position={[0.025, 0, 0]} rotation={[0.55, 0, 0]} castShadow>
                  <boxGeometry args={[0.032, 0.004, 0.018]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
                </mesh>
              </group>
            ))}
          </group>
        </ComponentModel>
      </group>

      {/* 22. MECHANICAL SHAFT COUPLING & MOTOR MOUNTING PLATE */}
      <ComponentModel
        id="mixer-coupling"
        explodeOffset={[0, 0.16, 0]}
        interaction={interaction}
      >
        <mesh position={[-0.055, 0.798, vz]} castShadow receiveShadow>
          <boxGeometry args={[0.255, 0.016, 0.125]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.32}
            metalness={0.82}
            roughnessMap={brushedTex}
          />
        </mesh>
        <group position={[vx, 0.768, vz]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.032, 20]} />
            <meshStandardMaterial color="#64748b" metalness={0.85} roughness={0.3} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.019, 0.019, 0.008, 20]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 21. 24V DC GEARED MIXER MOTOR (PWM speed controlled, NO VFD) */}
      <ComponentModel id="mixer-motor" explodeOffset={[0, 0.22, 0]} interaction={interaction}>
        <group position={[vx, 0.875, vz]}>
          <mesh position={[0, -0.044, 0]} castShadow>
            <cylinderGeometry args={[0.034, 0.034, 0.046, 24]} />
            <meshStandardMaterial color="#64748b" roughness={0.38} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.024, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.095, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.076, 0]} castShadow>
            <cylinderGeometry args={[0.030, 0.032, 0.014, 24]} />
            <meshStandardMaterial color="#0f172a" roughness={0.5} />
          </mesh>
          <mesh position={[0.038, 0.030, 0]} castShadow>
            <boxGeometry args={[0.018, 0.028, 0.026]} />
            <meshStandardMaterial color="#334155" roughness={0.45} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 23. HALL-EFFECT / PROXIMITY RPM FEEDBACK SENSOR */}
      <ComponentModel id="rpm-sensor" explodeOffset={[0.06, 0.14, 0.04]} interaction={interaction}>
        <group position={[vx + 0.030, 0.736, vz + 0.01]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.056, 0.052]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0.014, 0.030, -0.008]} castShadow>
            <boxGeometry args={[0.010, 0.060, 0.020]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.4} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.0065, 0.0065, 0.038, 14]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
          <mesh position={[-0.020, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.0055, 0.0055, 0.005, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.35} />
          </mesh>
          <mesh position={[0.020, 0.004, 0]}>
            <sphereGeometry args={[0.0036, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.mixerActive ? '#f59e0b' : '#64748b'}
              emissive={telemetry.mixerActive ? '#f59e0b' : '#000000'}
              emissiveIntensity={telemetry.mixerActive ? 1.5 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 28. PT100 TEMPERATURE PROBE (Clear of impeller & walls) */}
      <ComponentModel id="temp-sensor" explodeOffset={[-0.04, 0.14, 0.04]} interaction={interaction}>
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

      {/* 24. UPPER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-1"
        explodeOffset={[-0.06, 0.14, 0.05]}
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

      {/* 25. LOWER CONDUCTIVITY (EC) PROBE */}
      <ComponentModel
        id="conductivity-probe-2"
        explodeOffset={[0.06, 0.14, 0.05]}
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
