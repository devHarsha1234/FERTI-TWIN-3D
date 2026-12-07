import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { FlowArrow } from './FlowArrows';

interface DosingAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

function makeTubeGeom(pts: [number, number, number][], radius = 0.0052): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.22
  );
  return new THREE.TubeGeometry(curve, 44, radius, 12, false);
}

export const DosingAssembly: React.FC<DosingAssemblyProps> = ({ interaction, telemetry }) => {
  const rotorARef = useRef<THREE.Group>(null);
  const rotorBRef = useRef<THREE.Group>(null);
  const tubeAMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const tubeBMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const tankH = 0.175;
  const tankR = 0.056;
  const tankY = 1.053;

  // Independent Line A: Tank A (-0.52, 1.04, -0.14) -> Pump A -> Vessel Lid Port A (-0.06, 0.885, -0.17)
  const tubeASuctionGeom = useMemo(
    () =>
      makeTubeGeom([
        [-0.52, 1.04, -0.14],
        [-0.52, 0.88, -0.12],
        [-0.565, 0.78, -0.092],
        [-0.565, 0.725, -0.088],
      ]),
    []
  );

  const tubeADeliveryGeom = useMemo(
    () =>
      makeTubeGeom([
        [-0.475, 0.725, -0.088],
        [-0.435, 0.725, -0.088],
        [-0.41, 0.81, -0.19],
        [-0.18, 0.92, -0.19],
        [-0.055, 0.92, -0.175],
        [-0.055, 0.885, -0.175],
      ]),
    []
  );

  // Independent Line B: Tank B (-0.30, 1.04, -0.14) -> Pump B -> Vessel Lid Port B (-0.06, 0.885, -0.115)
  const tubeBSuctionGeom = useMemo(
    () =>
      makeTubeGeom([
        [-0.30, 1.04, -0.14],
        [-0.30, 0.88, -0.12],
        [-0.345, 0.78, -0.092],
        [-0.345, 0.725, -0.088],
      ]),
    []
  );

  const tubeBDeliveryGeom = useMemo(
    () =>
      makeTubeGeom([
        [-0.255, 0.725, -0.088],
        [-0.21, 0.725, -0.088],
        [-0.17, 0.82, -0.115],
        [-0.095, 0.915, -0.115],
        [-0.058, 0.915, -0.115],
        [-0.058, 0.885, -0.115],
      ]),
    []
  );

  useFrame((state, delta) => {
    if (rotorARef.current && telemetry.pumpAActive) {
      rotorARef.current.rotation.z -= delta * 4.8;
    }
    if (rotorBRef.current && telemetry.pumpBActive) {
      rotorBRef.current.rotation.z -= delta * 4.8;
    }
    const pulse = 0.35 + 0.25 * Math.sin(state.clock.elapsedTime * 8);
    if (tubeAMatRef.current) {
      tubeAMatRef.current.emissive.set(telemetry.pumpAActive ? '#2563EB' : '#000000');
      tubeAMatRef.current.emissiveIntensity = telemetry.pumpAActive ? pulse : 0;
    }
    if (tubeBMatRef.current) {
      tubeBMatRef.current.emissive.set(telemetry.pumpBActive ? '#D97706' : '#000000');
      tubeBMatRef.current.emissiveIntensity = telemetry.pumpBActive ? pulse : 0;
    }
  });

  const liquidAH = Math.max(0.02, (tankH - 0.03) * telemetry.tankALevel);
  const liquidBH = Math.max(0.02, (tankH - 0.03) * telemetry.tankBLevel);

  return (
    <group>
      {/* 4. INGREDIENT A STORAGE TANK */}
      <ComponentModel id="tank-a" explodeOffset={[-0.14, 0.14, -0.06]} interaction={interaction}>
        <group position={[-0.52, tankY, -0.14]}>
          <mesh position={[0, 0.008, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.016, 28]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, tankH / 2 + 0.012, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              transparent
              opacity={0.34}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.016 + liquidAH / 2, 0]}>
            <cylinderGeometry args={[tankR - 0.005, tankR - 0.005, liquidAH, 24]} />
            <meshStandardMaterial color="#2563eb" transparent opacity={0.78} roughness={0.2} />
          </mesh>
          <mesh position={[0, tankH + 0.022, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.005, tankR + 0.005, 0.026, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.04, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.012, 14]} />
            <meshStandardMaterial color="#2563eb" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 5. INGREDIENT B STORAGE TANK */}
      <ComponentModel id="tank-b" explodeOffset={[-0.08, 0.14, 0.06]} interaction={interaction}>
        <group position={[-0.30, tankY, -0.14]}>
          <mesh position={[0, 0.008, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.016, 28]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0, tankH / 2 + 0.012, 0]} castShadow>
            <cylinderGeometry args={[tankR, tankR, tankH, 28]} />
            <meshPhysicalMaterial
              color="#fef3c7"
              transparent
              opacity={0.34}
              roughness={0.08}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.016 + liquidBH / 2, 0]}>
            <cylinderGeometry args={[tankR - 0.005, tankR - 0.005, liquidBH, 24]} />
            <meshStandardMaterial color="#d97706" transparent opacity={0.80} roughness={0.2} />
          </mesh>
          <mesh position={[0, tankH + 0.022, 0]} castShadow>
            <cylinderGeometry args={[tankR + 0.005, tankR + 0.005, 0.026, 28]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} />
          </mesh>
          <mesh position={[0, tankH + 0.04, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.012, 14]} />
            <meshStandardMaterial color="#d97706" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 6. TANK A LOW-LEVEL SENSOR */}
      <ComponentModel
        id="tank-a-level-sensor"
        explodeOffset={[-0.20, 0.14, 0]}
        interaction={interaction}
      >
        <group position={[-0.58, 1.09, -0.14]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.048, 0.048, 0.048]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.016, 0.028, 0.022]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.007, 0.007, 0.012, 12]} />
            <meshStandardMaterial color="#22c55e" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 7. TANK B LOW-LEVEL SENSOR */}
      <ComponentModel
        id="tank-b-level-sensor"
        explodeOffset={[-0.04, 0.14, 0]}
        interaction={interaction}
      >
        <group position={[-0.24, 1.09, -0.14]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.048, 0.048, 0.048]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.016, 0.028, 0.022]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.007, 0.007, 0.012, 12]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 8. DOSING PUMP A (24V DC Peristaltic Pump) */}
      <ComponentModel id="pump-a" explodeOffset={[-0.14, 0.02, 0.06]} interaction={interaction}>
        <group position={[-0.52, 0.663, -0.14]}>
          <mesh position={[0, 0.006, 0]} castShadow>
            <boxGeometry args={[0.105, 0.012, 0.09]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.056, -0.01]} castShadow>
            <boxGeometry args={[0.088, 0.088, 0.078]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0.032, 0.088, 0.03]}>
            <sphereGeometry args={[0.0045, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pumpAActive ? '#22c55e' : '#64748b'}
              emissive={telemetry.pumpAActive ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pumpAActive ? 1.4 : 0}
            />
          </mesh>
          <group position={[0, 0.06, 0.048]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.03, 24]} />
              <meshStandardMaterial color="#1e40af" roughness={0.38} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.016]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.004, 24]} />
              <meshPhysicalMaterial
                color="#dbeafe"
                transparent
                opacity={0.45}
                roughness={0.1}
                depthWrite={false}
              />
            </mesh>
            <group ref={rotorARef} position={[0, 0, 0.005]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.013, 0.013, 0.016, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
              </mesh>
              {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, ri) => (
                <mesh
                  key={ri}
                  position={[Math.cos(ang) * 0.021, Math.sin(ang) * 0.021, 0.002]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.0065, 0.0065, 0.014, 12]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>
            <mesh position={[-0.04, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0065, 0.0065, 0.016, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.04, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0065, 0.0065, 0.016, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </group>
      </ComponentModel>

      {/* 9. DOSING PUMP B (24V DC Peristaltic Pump) */}
      <ComponentModel id="pump-b" explodeOffset={[-0.08, 0.02, 0.06]} interaction={interaction}>
        <group position={[-0.30, 0.663, -0.14]}>
          <mesh position={[0, 0.006, 0]} castShadow>
            <boxGeometry args={[0.105, 0.012, 0.09]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.056, -0.01]} castShadow>
            <boxGeometry args={[0.088, 0.088, 0.078]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0.032, 0.088, 0.03]}>
            <sphereGeometry args={[0.0045, 10, 10]} />
            <meshStandardMaterial
              color={telemetry.pumpBActive ? '#22c55e' : '#64748b'}
              emissive={telemetry.pumpBActive ? '#22c55e' : '#000000'}
              emissiveIntensity={telemetry.pumpBActive ? 1.4 : 0}
            />
          </mesh>
          <group position={[0, 0.06, 0.048]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.03, 24]} />
              <meshStandardMaterial color="#b45309" roughness={0.38} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0, 0.016]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.032, 0.032, 0.004, 24]} />
              <meshPhysicalMaterial
                color="#fef3c7"
                transparent
                opacity={0.45}
                roughness={0.1}
                depthWrite={false}
              />
            </mesh>
            <group ref={rotorBRef} position={[0, 0, 0.005]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.013, 0.013, 0.016, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
              </mesh>
              {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((ang, ri) => (
                <mesh
                  key={ri}
                  position={[Math.cos(ang) * 0.021, Math.sin(ang) * 0.021, 0.002]}
                  rotation={[Math.PI / 2, 0, 0]}
                >
                  <cylinderGeometry args={[0.0065, 0.0065, 0.014, 12]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.25} />
                </mesh>
              ))}
            </group>
            <mesh position={[-0.04, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0065, 0.0065, 0.016, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.04, 0, 0.004]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.0065, 0.0065, 0.016, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </group>
      </ComponentModel>

      {/* 10. INGREDIENT A TUBING & FLOW ARROWS */}
      <ComponentModel id="tubing-a" explodeOffset={[-0.10, 0.08, -0.04]} interaction={interaction}>
        <mesh geometry={tubeASuctionGeom} castShadow>
          <meshStandardMaterial
            ref={tubeAMatRef}
            color="#3b82f6"
            roughness={0.28}
            transparent
            opacity={0.88}
          />
        </mesh>
        <mesh geometry={tubeADeliveryGeom} castShadow>
          <meshStandardMaterial
            color="#3b82f6"
            emissive={telemetry.pumpAActive ? '#2563eb' : '#000000'}
            emissiveIntensity={telemetry.pumpAActive ? 0.4 : 0}
            roughness={0.28}
            transparent
            opacity={0.88}
          />
        </mesh>
        {/* Direction arrows showing Tank A -> Pump A -> Mixing Vessel */}
        <FlowArrow
          position={[-0.53, 0.90, -0.10]}
          direction={[0, -1, 0]}
          color="#2563eb"
          active={telemetry.pumpAActive}
        />
        <FlowArrow
          position={[-0.27, 0.91, -0.19]}
          direction={[1, 0.12, 0]}
          color="#2563eb"
          active={telemetry.pumpAActive}
        />
      </ComponentModel>

      {/* 11. INGREDIENT B TUBING & FLOW ARROWS */}
      <ComponentModel id="tubing-b" explodeOffset={[-0.06, 0.08, 0.04]} interaction={interaction}>
        <mesh geometry={tubeBSuctionGeom} castShadow>
          <meshStandardMaterial
            ref={tubeBMatRef}
            color="#f59e0b"
            roughness={0.28}
            transparent
            opacity={0.88}
          />
        </mesh>
        <mesh geometry={tubeBDeliveryGeom} castShadow>
          <meshStandardMaterial
            color="#f59e0b"
            emissive={telemetry.pumpBActive ? '#d97706' : '#000000'}
            emissiveIntensity={telemetry.pumpBActive ? 0.4 : 0}
            roughness={0.28}
            transparent
            opacity={0.88}
          />
        </mesh>
        <FlowArrow
          position={[-0.31, 0.90, -0.10]}
          direction={[0, -1, 0]}
          color="#d97706"
          active={telemetry.pumpBActive}
        />
        <FlowArrow
          position={[-0.14, 0.89, -0.115]}
          direction={[1, 0.35, 0]}
          color="#d97706"
          active={telemetry.pumpBActive}
        />
      </ComponentModel>

      {/* 12. PIPE FITTINGS, TANK OUTLETS & INLINE CHECK VALVES */}
      <ComponentModel id="pipe-fittings" explodeOffset={[-0.08, 0.06, 0]} interaction={interaction}>
        {/* Tank bottom bulkheads */}
        {[-0.52, -0.30].map((tx, idx) => (
          <mesh key={`tb-${idx}`} position={[tx, 1.032, -0.14]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.018, 6]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.25} />
          </mesh>
        ))}
        {/* Inline check valves downstream of Pumps A & B */}
        {[-0.455, -0.235].map((cx, idx) => (
          <group key={`cv-${idx}`} position={[cx, 0.725, -0.088]}>
            <mesh userData={{ isHitBox: true }}>
              <boxGeometry args={[0.05, 0.04, 0.04]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.011, 0.011, 0.036, 6]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.28} />
            </mesh>
          </group>
        ))}
        {/* Separate Vessel Lid Inlet Bulkhead Fittings (Port A & Port B) */}
        {[
          [-0.055, 0.888, -0.175],
          [-0.058, 0.888, -0.115],
        ].map(([fx, fy, fz], idx) => (
          <mesh key={`lf-${idx}`} position={[fx, fy, fz]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.016, 6]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
      </ComponentModel>
    </group>
  );
};
