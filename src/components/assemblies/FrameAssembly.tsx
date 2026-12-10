import React, { useMemo } from 'react';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { createBrushedMetalTexture } from './materials';

interface FrameAssemblyProps {
  interaction: ComponentInteractionProps;
}

/**
 * Compact 3030 T-slot extruded aluminum machine skid inside 1000 x 600 x 1150 mm envelope:
 * - Frame outer X: -485 to +485 mm (970 mm)
 * - Rear process/panel bay Z: -290 to +20 mm (310 mm); front conveyor extends to +285 mm (575 mm total width)
 * - Overall top height including leveling feet & end-caps: 1125 mm (< 1150 mm target & 1219.2 mm ceiling)
 */
export const FrameAssembly: React.FC<FrameAssemblyProps> = ({ interaction }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);

  const b = 0.030; // 3030 aluminum extrusion profile (30 mm)
  const colXs = [-0.470, -0.200, 0.090, 0.470];
  const colZs = [-0.275, 0.005];
  const colPositions: [number, number][] = colXs.flatMap((x) =>
    colZs.map((z) => [x, z] as [number, number])
  );

  return (
    <group>
      {/* 1. COMPACT MACHINE FRAME, LEVELING FEET, SHELVES & DRIP TRAY */}
      <ComponentModel id="machine-frame" explodeOffset={[0, -0.04, -0.04]} interaction={interaction}>
        {/* Rubber leveling feet under all 8 columns (Y = 0..30 mm) */}
        {colPositions.map(([x, z], idx) => (
          <group key={`foot-${idx}`} position={[x, 0, z]}>
            <mesh position={[0, 0.007, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.022, 0.025, 0.014, 18]} />
              <meshStandardMaterial color="#1f2937" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.022, 0]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.020, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.35} />
            </mesh>
          </group>
        ))}

        {/* 8 Vertical 3030 Aluminum Columns (Y = 30..1120 mm, end caps to 1125 mm) */}
        {colPositions.map(([x, z], idx) => (
          <group key={`col-${idx}`} position={[x, 0.575, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[b, 1.090, b]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.34}
                metalness={0.8}
                roughnessMap={brushedTex}
              />
            </mesh>
            <mesh position={[0, 0.5475, 0]}>
              <boxGeometry args={[b + 0.002, 0.005, b + 0.002]} />
              <meshStandardMaterial color="#1e293b" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Top & Bottom Longitudinal Rails (970 mm total outer span) */}
        {[0.055, 1.105].map((y) =>
          colZs.map((z, zi) => (
            <mesh key={`lhr-${y}-${zi}`} position={[0, y, z]} castShadow receiveShadow>
              <boxGeometry args={[0.970, b, b]} />
              <meshStandardMaterial
                color="#cbd5e1"
                roughness={0.35}
                metalness={0.78}
                roughnessMap={brushedTex}
              />
            </mesh>
          ))
        )}

        {/* Depth Cross-Rails connecting Rear & Front Skid Columns */}
        {[0.055, 1.105].map((y) =>
          colXs.map((x, xi) => (
            <mesh key={`dcr-${y}-${xi}`} position={[x, y, -0.135]} castShadow receiveShadow>
              <boxGeometry args={[b, b, 0.250]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.38} metalness={0.78} />
            </mesh>
          ))
        )}

        {/* Upper ~2 L Ingredient Tank Shelf (X = -455..-215 mm, Top Y = 732 mm) */}
        <mesh position={[-0.335, 0.725, -0.135]} castShadow receiveShadow>
          <boxGeometry args={[0.240, 0.014, 0.250]} />
          <meshStandardMaterial
            color="#dbe3eb"
            roughness={0.3}
            metalness={0.84}
            roughnessMap={brushedTex}
          />
        </mesh>

        {/* Mid Dosing Pump Shelf (X = -455..-215 mm, Top Y = 447 mm) */}
        <mesh position={[-0.335, 0.440, -0.135]} castShadow receiveShadow>
          <boxGeometry args={[0.240, 0.014, 0.250]} />
          <meshStandardMaterial
            color="#dbe3eb"
            roughness={0.3}
            metalness={0.84}
            roughnessMap={brushedTex}
          />
        </mesh>

        {/* Elevated Mixing Vessel Support Bridge with central discharge pass-through slot */}
        <group position={[-0.055, 0.405, -0.135]}>
          {/* Front & rear slotted mounting plates leaving 60 mm center bore for discharge drop */}
          <mesh position={[0, 0, -0.075]} castShadow receiveShadow>
            <boxGeometry args={[0.260, 0.018, 0.095]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.32}
              metalness={0.84}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, 0, 0.075]} castShadow receiveShadow>
            <boxGeometry args={[0.260, 0.018, 0.095]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.32}
              metalness={0.84}
              roughnessMap={brushedTex}
            />
          </mesh>
          {/* Left & right stiffening side channels */}
          <mesh position={[-0.115, -0.016, 0]} castShadow>
            <boxGeometry args={[0.028, 0.028, 0.250]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.4} />
          </mesh>
          <mesh position={[0.115, -0.016, 0]} castShadow>
            <boxGeometry args={[0.028, 0.028, 0.250]} />
            <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.4} />
          </mesh>
        </group>

        {/* Stainless Drip Tray under Wet Process Bays (X = -455..+75 mm, Y = 76 mm) */}
        <group position={[-0.190, 0.076, -0.135]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[0.530, 0.010, 0.250]} />
            <meshStandardMaterial
              color="#cbd5e1"
              roughness={0.28}
              metalness={0.88}
              roughnessMap={brushedTex}
            />
          </mesh>
          <mesh position={[0, 0.014, 0.120]}>
            <boxGeometry args={[0.530, 0.028, 0.008]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.014, -0.120]}>
            <boxGeometry args={[0.530, 0.028, 0.008]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 2. PROTECTIVE GUARDS & COUPLING SHROUD */}
      <ComponentModel id="safety-guards" explodeOffset={[0, 0.03, 0.12]} interaction={interaction}>
        {/* Clear polycarbonate splash shield over dosing/vessel bay (raycast pass-through on pane) */}
        <group position={[-0.190, 0.765, 0.024]}>
          <mesh userData={{ noRaycast: true }} raycast={() => null}>
            <boxGeometry args={[0.550, 0.650, 0.005]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              transparent
              opacity={0.09}
              roughness={0.1}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.320, 0]}>
            <boxGeometry args={[0.550, 0.014, 0.010]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0, -0.320, 0]}>
            <boxGeometry args={[0.550, 0.014, 0.010]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0.255, 0, 0.012]} castShadow>
            <boxGeometry args={[0.012, 0.068, 0.018]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
        </group>

        {/* Stainless rotating coupling guard around 40 mm flexible servo coupling & support bearing */}
        <mesh position={[-0.050, 0.795, -0.135]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.088, 22, 1, true, 0.8, Math.PI * 1.55]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} side={2} />
        </mesh>
      </ComponentModel>
    </group>
  );
};
