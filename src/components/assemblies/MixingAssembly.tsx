import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { createBrushedMetalTexture } from './materials';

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

  const vx = 0.02;
  const vz = -0.14;
  const vr = 0.105;
  const vy0 = 0.52;
  const vh = 0.34;

  const isInspectingInterior =
    interaction.selectedId !== null && VESSEL_INTERIOR_IDS.has(interaction.selectedId);

  const isTransparent =
    interaction.viewMode === 'transparent-vessel' ||
    interaction.viewMode === 'sensor-placement' ||
    isInspectingInterior;

  useFrame((_, delta) => {
    if (agitatorRef.current && telemetry.mixerActive) {
      const speed = (telemetry.rpm / 60) * Math.PI * 0.45;
      agitatorRef.current.rotation.y += delta * Math.max(3.5, speed);
    }
    if (swirlRef.current && telemetry.mixerActive) {
      swirlRef.current.rotation.y += delta * 4.2;
    }
  });

  const liquidH = Math.max(0.015, (vh - 0.03) * telemetry.vesselLevel);

  return (
    <group>
      {/* 20. VESSEL LOAD CELL / WEIGHING PLATFORM (Beneath vessel, above vessel bridge) */}
      <ComponentModel
        id="vessel-load-cell"
        explodeOffset={[0, -0.05, 0]}
        interaction={interaction}
      >
        <group position={[vx, 0.446, vz]}>
          <mesh position={[0, 0.038, 0]} userData={{ isHitBox: true }}>
            <boxGeometry args={[0.26, 0.065, 0.26]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Rigid lower base plate bolted to bridge */}
          <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.24, 0.016, 0.24]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.78} />
          </mesh>
          {/* Precision shear-beam load-cell block */}
          <mesh position={[0, 0.036, 0]} castShadow>
            <boxGeometry args={[0.078, 0.036, 0.13]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.26} metalness={0.86} />
          </mesh>
          <mesh position={[0.04, 0.036, 0]}>
            <boxGeometry args={[0.004, 0.022, 0.056]} />
            <meshStandardMaterial color="#C8102E" roughness={0.45} />
          </mesh>
          {/* Overload stop pins */}
          {[
            [-0.085, -0.085],
            [0.085, -0.085],
            [-0.085, 0.085],
            [0.085, 0.085],
          ].map(([ox, oz], i) => (
            <mesh key={i} position={[ox, 0.035, oz]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.032, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.4} />
            </mesh>
          ))}
          {/* Upper weighing platter supporting mixing vessel */}
          <mesh position={[0, 0.064, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.22, 0.016, 0.22]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.25}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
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
                color="#bae6fd"
                transparent
                opacity={0.18}
                roughness={0.08}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          ) : (
            <group>
              {/* Stainless outer shell with wide front sight window centered on +Z */}
              <mesh position={[0, vh / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry
                  args={[vr, vr, vh - 0.024, 36, 1, true, 0.72, Math.PI * 2 - 1.44]}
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
                  args={[vr - 0.001, vr - 0.001, vh - 0.028, 20, 1, true, -0.72, 1.44]}
                />
                <meshPhysicalMaterial
                  color="#e0f2fe"
                  transparent
                  opacity={0.20}
                  roughness={0.06}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}

          {/* Working volume liquid inside vessel */}
          <mesh
            position={[0, 0.018 + liquidH / 2, 0]}
            userData={{ noRaycast: true }}
            raycast={() => null}
          >
            <cylinderGeometry args={[vr - 0.006, vr - 0.006, liquidH, 32]} />
            <meshStandardMaterial
              color="#0ea5e9"
              transparent
              opacity={isTransparent ? 0.34 : 0.46}
              roughness={0.18}
              depthWrite={false}
            />
          </mesh>

          <group ref={swirlRef} position={[0, 0.018 + liquidH, 0]}>
            {telemetry.mixerActive && (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                userData={{ noRaycast: true }}
                raycast={() => null}
              >
                <ringGeometry args={[0.022, 0.052, 24]} />
                <meshStandardMaterial
                  color="#7dd3fc"
                  transparent
                  opacity={0.68}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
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
          {/* RPM target collar on shaft */}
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
        {/* Overhead cantilevered motor mounting plate anchored to columns */}
        <mesh position={[0.05, 1.055, vz]} castShadow receiveShadow>
          <boxGeometry args={[0.46, 0.02, 0.14]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.32}
            metalness={0.82}
            roughnessMap={brushedTex}
          />
        </mesh>
        {/* Flexible jaw coupling between DC geared motor and mixer shaft */}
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
          {/* Compact cylindrical DC gearbox base */}
          <mesh position={[0, -0.055, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.055, 24]} />
            <meshStandardMaterial color="#64748b" roughness={0.38} metalness={0.78} />
          </mesh>
          {/* 24V DC permanent-magnet motor barrel */}
          <mesh position={[0, 0.025, 0]} castShadow>
            <cylinderGeometry args={[0.038, 0.038, 0.11, 24]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Rear end-cap & 24V DC terminal housing */}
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
