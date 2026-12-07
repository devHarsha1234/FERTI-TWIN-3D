import React, { useMemo } from 'react';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { createBrushedMetalTexture } from './materials';

interface FrameAssemblyProps {
  interaction: ComponentInteractionProps;
}

export const FrameAssembly: React.FC<FrameAssemblyProps> = ({ interaction }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);

  const b = 0.038;
  // Rear process & control skid: X = -0.66..+0.74, Z = -0.34..+0.02, H = 1.48
  const colPositions: [number, number][] = [
    [-0.64, -0.34],
    [-0.64, 0.02],
    [-0.18, -0.34],
    [-0.18, 0.02],
    [0.28, -0.34],
    [0.28, 0.02],
    [0.74, -0.34],
    [0.74, 0.02],
  ];

  return (
    <group>
      {/* 1. MACHINE FRAME, LEVELING FEET, SHELVES & DRIP TRAY */}
      <ComponentModel id="machine-frame" explodeOffset={[0, -0.05, -0.05]} interaction={interaction}>
        {/* Leveling feet under skid columns */}
        {colPositions.map(([x, z], idx) => (
          <group key={`foot-${idx}`} position={[x, 0, z]}>
            <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.026, 0.029, 0.016, 20]} />
              <meshStandardMaterial color="#1f2937" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.028, 0]} castShadow>
              <cylinderGeometry args={[0.007, 0.007, 0.028, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* 8 Vertical 4040 Extruded Aluminum Columns */}
        {colPositions.map(([x, z], idx) => (
          <group key={`col-${idx}`} position={[x, 0.76, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[b, 1.44, b]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.34}
                metalness={0.8}
                roughnessMap={brushedTex}
              />
            </mesh>
            <mesh position={[0, 0.722, 0]}>
              <boxGeometry args={[b + 0.002, 0.006, b + 0.002]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Long Horizontal Front/Rear Frame Rails (X = 1.42 m) at bottom & top */}
        {[0.06, 1.46].map((y) =>
          [-0.34, 0.02].map((z, zi) => (
            <mesh key={`lhr-${y}-${zi}`} position={[0.05, y, z]} castShadow receiveShadow>
              <boxGeometry args={[1.42, b, b]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.35}
                metalness={0.78}
                roughnessMap={brushedTex}
              />
            </mesh>
          ))
        )}

        {/* Depth cross-rails connecting rear & front columns */}
        {[0.06, 1.46].map((y) =>
          [-0.64, -0.18, 0.28, 0.74].map((x, xi) => (
            <mesh key={`dcr-${y}-${xi}`} position={[x, y, -0.16]} castShadow receiveShadow>
              <boxGeometry args={[b, b, 0.34]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.38} metalness={0.78} />
            </mesh>
          ))
        )}

        {/* Upper Storage Tank Shelf (X = -0.62..-0.20, Y = 1.045) */}
        <mesh position={[-0.41, 1.045, -0.16]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.016, 0.34]} />
          <meshStandardMaterial
            color="#dbe3eb"
            roughness={0.3}
            metalness={0.84}
            roughnessMap={brushedTex}
          />
        </mesh>

        {/* Mid Dosing Pump Shelf (X = -0.62..-0.20, Y = 0.655) */}
        <mesh position={[-0.41, 0.655, -0.16]} castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.016, 0.34]} />
          <meshStandardMaterial
            color="#dbe3eb"
            roughness={0.3}
            metalness={0.84}
            roughnessMap={brushedTex}
          />
        </mesh>

        {/* Elevated Mixing Vessel Support Bridge (X = -0.16..+0.26, Y = 0.435) */}
        <group position={[0.05, 0.435, -0.16]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.022, 0.34]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.32}
              metalness={0.84}
              roughnessMap={brushedTex}
            />
          </mesh>
          {/* Side cross-beams supporting vessel bridge */}
          <mesh position={[-0.20, -0.02, 0]} castShadow>
            <boxGeometry args={[0.036, 0.036, 0.34]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[0.20, -0.02, 0]} castShadow>
            <boxGeometry args={[0.036, 0.036, 0.34]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.4} />
          </mesh>
        </group>

        {/* Stainless Drip Tray under Process Bay (X = -0.62..+0.26, Y = 0.086) */}
        <group position={[-0.18, 0.086, -0.16]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[0.88, 0.012, 0.34]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.28}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, 0.018, 0.165]}>
            <boxGeometry args={[0.88, 0.036, 0.01]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.018, -0.165]}>
            <boxGeometry args={[0.88, 0.036, 0.01]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 2. PROTECTIVE GUARDS & COUPLING SHROUD */}
      <ComponentModel id="safety-guards" explodeOffset={[0, 0.04, 0.14]} interaction={interaction}>
        {/* Clear front polycarbonate splash shield over upper dosing/vessel bay (raycast pass-through on pane) */}
        <group position={[-0.18, 0.94, 0.032]}>
          <mesh userData={{ noRaycast: true }} raycast={() => null}>
            <boxGeometry args={[0.88, 0.96, 0.005]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              transparent
              opacity={0.09}
              roughness={0.1}
              depthWrite={false}
            />
          </mesh>
          {/* Top & bottom aluminum guard rails */}
          <mesh position={[0, 0.478, 0]}>
            <boxGeometry args={[0.88, 0.016, 0.012]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0, -0.478, 0]}>
            <boxGeometry args={[0.88, 0.016, 0.012]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0.41, 0, 0.014]} castShadow>
            <boxGeometry args={[0.014, 0.08, 0.02]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
        </group>

        {/* Stainless rotating coupling guard around mixer shaft coupling */}
        <mesh position={[0.02, 0.97, -0.14]} castShadow>
          <cylinderGeometry args={[0.042, 0.042, 0.13, 24, 1, true, 0.8, Math.PI * 1.55]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} side={2} />
        </mesh>
      </ComponentModel>
    </group>
  );
};
