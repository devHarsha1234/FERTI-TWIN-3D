import React, { useMemo } from 'react';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { createBrushedMetalTexture } from './materials';
import { MACHINE_LAYOUT, TankConfig } from '../../config/machineConfig';

interface FrameAssemblyProps {
  interaction: ComponentInteractionProps;
  tankConfig: TankConfig;
}

const CornerGusset: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ position, rotation = [0, 0, 0] }) => (
  <mesh position={position} rotation={rotation} castShadow>
    <boxGeometry args={[0.044, 0.004, 0.044]} />
    <meshStandardMaterial color="#475569" roughness={0.44} metalness={0.62} />
  </mesh>
);

/**
 * COMPACT TWO-PIECE DETACHABLE MILD STEEL (MS) FRAME ARCHITECTURE:
 * - ASSEMBLY A (`frame-lower-chassis`): Welded 30x30x2 mm MS SHS chassis spanning ONLY Mixing + Compact Cabinet bays
 *   (640 mm MS frame length, X = -215..+425 mm — eliminated old left tank bay!).
 *   Permanently retains Mixing Vessel, 1x Load Cell, unchanged HG-KNS23 Servo Portal, Conveyor Mount & Compact 300x260x860 Cabinet.
 * - HORIZONTAL SEPARATION (`frame-bolted-joints`): Clean 4-bolt M8 flange plane at Y = 920 mm directly above mixing bay.
 * - ASSEMBLY B (`frame-upper-assembly`): Simple detachable 4-post welded MS upper structure (Y = 920..1000 mm)
 *   carrying ONE common flat 290x275x4 mm MS tank platform centered over the mixing vessel + L-stops + SS straps.
 */
export const FrameAssembly: React.FC<FrameAssemblyProps> = ({ interaction, tankConfig }) => {
  const brushedTex = useMemo(() => createBrushedMetalTexture(), []);
  const b = 0.030; // 30 x 30 x 2 mm MS SHS section

  const msMatProps = {
    color: '#334155',
    roughness: 0.48,
    metalness: 0.52,
    roughnessMap: brushedTex,
  };

  const flangeMatProps = {
    color: '#475569',
    roughness: 0.38,
    metalness: 0.72,
  };

  // Compact column layout: Mixing Bay (-200..+90 mm) + Compact Cabinet Bay (+90..+410 mm)
  const colXs = [-0.200, 0.090, 0.410];
  const mixXs = [-0.200, 0.090];
  const colZs = [-0.275, 0.005];

  const sepY = MACHINE_LAYOUT.separationPlaneY; // 0.920 m
  const platY = MACHINE_LAYOUT.tankPlatformY; // 0.995 m

  const tankR = tankConfig.diameterMm / 2000;
  const tankAX = MACHINE_LAYOUT.tankAX; // -0.122 m
  const tankBX = MACHINE_LAYOUT.tankBX; // +0.022 m
  const tankZ = MACHINE_LAYOUT.tanksZ; // -0.135 m

  return (
    <group>
      {/* ===================================================================
          ASSEMBLY A: LOWER MAIN CHASSIS (Intact during Transport, Unchanged Servo/Mixer)
         =================================================================== */}
      <ComponentModel
        id="frame-lower-chassis"
        explodeOffset={[0, 0, 0]}
        transportOffset={[0, 0, 0]}
        interaction={interaction}
      >
        {/* 6 Adjustable Rubber Leveling Feet & Threaded Spindles under MS Columns (Y = 0..40 mm) */}
        {colXs.flatMap((x) => colZs.map((z) => [x, z] as [number, number])).map(([x, z], idx) => (
          <group key={`foot-${idx}`} position={[x, 0, z]}>
            <mesh position={[0, 0.007, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.022, 0.025, 0.014, 18]} />
              <meshStandardMaterial color="#111827" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.026, 0]} castShadow>
              <cylinderGeometry args={[0.006, 0.006, 0.026, 12]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.32} />
            </mesh>
          </group>
        ))}

        {/* Welded Bottom Longitudinal Base Rails (640 mm MS base span: X = -215..+425 mm, center +105 mm) */}
        {colZs.map((z, zi) => (
          <mesh key={`base-long-${zi}`} position={[0.105, 0.055, z]} castShadow receiveShadow>
            <boxGeometry args={[0.640, b, b]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}

        {/* 3 Welded Base Depth Cross-Members (250 mm clear between front/rear rails) */}
        {colXs.map((x, xi) => (
          <mesh key={`base-cross-${xi}`} position={[x, 0.055, -0.135]} castShadow receiveShadow>
            <boxGeometry args={[b, b, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}

        {/* Mixing Bay Vertical Columns (Y = 70..917 mm up to Y = 920 mm Horizontal Separation Flanges) */}
        {mixXs.flatMap((x) => colZs.map((z) => [x, z] as [number, number])).map(([x, z], idx) => (
          <mesh key={`mcol-${idx}`} position={[x, 0.4935, z]} castShadow receiveShadow>
            <boxGeometry args={[b, 0.847, b]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}

        {/* Mixing Bay Depth Cross-Members (Y = 380, 740, 902 mm) & Left/Rear Frame Tie Rails */}
        {[0.380, 0.740, 0.902].map((y) =>
          mixXs.map((x, xi) => (
            <mesh key={`mtie-d-${y}-${xi}`} position={[x, y, -0.135]} castShadow receiveShadow>
              <boxGeometry args={[b, b, 0.250]} />
              <meshStandardMaterial {...msMatProps} />
            </mesh>
          ))
        )}

        {/* Fixed Unchanged Mixing Bay Servo Portal Headers (Y = 905 mm) & Motor Rail Support Brackets */}
        {colZs.map((z, zi) => (
          <mesh key={`mid-hdr-${zi}`} position={[-0.055, 0.905, z]} castShadow receiveShadow>
            <boxGeometry args={[0.260, b, b]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}
        {/* Unchanged Internal Portal Brackets supporting Y = 834 mm Servo Frame Rail */}
        {[-0.175, 0.085].map((px, pi) => (
          <mesh key={`mport-${pi}`} position={[px, 0.870, -0.135]} castShadow>
            <boxGeometry args={[0.025, 0.095, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}

        {/* Compact Right Control Cabinet Tower Columns (1030 mm H: Y = 70..1100 mm, X = +410 mm) */}
        {[0.410].flatMap((x) => colZs.map((z) => [x, z] as [number, number])).map(([x, z], idx) => (
          <group key={`rcol-${idx}`} position={[x, 0.585, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[b, 1.030, b]} />
              <meshStandardMaterial {...msMatProps} />
            </mesh>
            <mesh position={[0, 0.525, 0]}>
              <boxGeometry args={[b + 0.002, 0.020, b + 0.002]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
          </group>
        ))}
        {/* Inner Divider Vertical Extension above separation flange to cabinet top (X = +90, Y = 925..1100 mm) */}
        {colZs.map((z, idx) => (
          <group key={`rcol-in-${idx}`} position={[0.090, 1.0125, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[b, 0.175, b]} />
              <meshStandardMaterial {...msMatProps} />
            </mesh>
            <mesh position={[0, 0.098, 0]}>
              <boxGeometry args={[b + 0.002, 0.020, b + 0.002]} />
              <meshStandardMaterial color="#0f172a" roughness={0.6} />
            </mesh>
          </group>
        ))}

        {/* Compact Right Cabinet Cross-Ties (X = +90..+410 mm -> 290 mm clear span at Y = 200 & 1090 mm) */}
        {[0.200, 1.090].flatMap((y) => [
          <mesh key={`rtie-d-${y}`} position={[0.410, y, -0.135]} castShadow receiveShadow>
            <boxGeometry args={[b, b, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>,
          ...colZs.map((z, zi) => (
            <mesh key={`rtie-l-${y}-${zi}`} position={[0.250, y, z]} castShadow receiveShadow>
              <boxGeometry args={[0.290, b, b]} />
              <meshStandardMaterial {...msMatProps} />
            </mesh>
          )),
        ])}

        {/* Wet-Side Stainless Splash Partition (between Mixing Bay & Compact Cabinet) + Compact Top Hood */}
        <mesh position={[0.095, 0.645, -0.140]} castShadow receiveShadow>
          <boxGeometry args={[0.004, 0.870, 0.270]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.32} />
        </mesh>
        <mesh position={[0.250, 1.088, -0.135]} rotation={[0.08, 0, 0]} castShadow>
          <boxGeometry args={[0.316, 0.008, 0.285]} />
          <meshStandardMaterial {...msMatProps} />
        </mesh>

        {/* Unchanged Central Slotted Vessel Weighing Bridge (Y = 396 mm — permanent base for 1x Single Load Cell) */}
        <group position={[-0.055, 0.396, -0.135]}>
          <mesh position={[0, 0, -0.078]} castShadow receiveShadow>
            <boxGeometry args={[0.260, 0.018, 0.090]} />
            <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.74} roughnessMap={brushedTex} />
          </mesh>
          <mesh position={[0, 0, 0.078]} castShadow receiveShadow>
            <boxGeometry args={[0.260, 0.018, 0.090]} />
            <meshStandardMaterial color="#475569" roughness={0.38} metalness={0.74} roughnessMap={brushedTex} />
          </mesh>
          <mesh position={[-0.118, -0.014, 0]} castShadow>
            <boxGeometry args={[0.026, 0.026, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
          <mesh position={[0.118, -0.014, 0]} castShadow>
            <boxGeometry args={[0.026, 0.026, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        </group>

        {/* Welded Front Conveyor Support Outriggers (Fixed to Assembly A under Conveyor H-Legs X = -220, +120 mm) */}
        {[-0.210, 0.120].map((lx, i) => (
          <mesh key={`conv-out-${i}`} position={[lx, 0.055, 0.105]} castShadow receiveShadow>
            <boxGeometry args={[0.030, 0.030, 0.195]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}
        <mesh position={[-0.045, 0.055, 0.115]} castShadow receiveShadow>
          <boxGeometry args={[0.360, 0.026, 0.026]} />
          <meshStandardMaterial {...msMatProps} />
        </mesh>

        {/* Welded Base Corner 4 mm Reinforcement Gussets */}
        {[
          [-0.170, -0.245],
          [-0.170, -0.025],
          [0.380, -0.245],
          [0.380, -0.025],
        ].map(([gx, gz], gi) => (
          <CornerGusset key={`bgus-${gi}`} position={[gx, 0.055, gz]} rotation={[0, Math.PI / 4, 0]} />
        ))}

        {/* Compact Base Spill Collection Drip Tray directly beneath Mixing & Gravity Valve zone (Y = 82 mm) */}
        <group position={[-0.055, 0.082, -0.135]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[0.255, 0.010, 0.250]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.88} roughnessMap={brushedTex} />
          </mesh>
          <mesh position={[0, 0.014, 0.120]}>
            <boxGeometry args={[0.255, 0.028, 0.008]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.014, -0.120]}>
            <boxGeometry args={[0.255, 0.028, 0.008]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.3} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          4 HORIZONTAL BOLTED FLANGE CONNECTIONS AT Y = 920 mm (M8 + Locating Pins)
         =================================================================== */}
      <ComponentModel
        id="frame-bolted-joints"
        explodeOffset={[0, 0.09, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        {mixXs.flatMap((x) => colZs.map((z) => [x, z] as [number, number])).map(([x, z], idx) => (
          <group key={`sep-flange-${idx}`} position={[x, sepY, z]}>
            <mesh userData={{ isHitBox: true }}>
              <boxGeometry args={[0.096, 0.056, 0.096]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            {/* Lower Welded 80x80x5 mm MS Connection Plate (on Assembly A top) */}
            <mesh position={[0, -0.003, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.080, 0.005, 0.080]} />
              <meshStandardMaterial {...flangeMatProps} />
            </mesh>
            {/* Upper Welded 80x80x5 mm MS Connection Plate (on Assembly B foot) */}
            <mesh position={[0, 0.003, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.080, 0.005, 0.080]} />
              <meshStandardMaterial {...flangeMatProps} />
            </mesh>
            {/* Center Chamfered Steel Locating / Alignment Shoulder Pin */}
            <mesh position={[0, 0, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.022, 12]} />
              <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* 4 × Removable M8 Hex Bolts + Bottom Hex Nuts */}
            {[
              [-0.027, -0.027],
              [0.027, -0.027],
              [-0.027, 0.027],
              [0.027, 0.027],
            ].map(([bx, bz], bi) => (
              <group key={`m8-${bi}`} position={[bx, 0, bz]}>
                <mesh position={[0, 0.009, 0]} castShadow>
                  <cylinderGeometry args={[0.006, 0.006, 0.006, 6]} />
                  <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.2} />
                </mesh>
                <mesh position={[0, -0.009, 0]} castShadow>
                  <cylinderGeometry args={[0.006, 0.006, 0.006, 6]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.24} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </ComponentModel>

      {/* ===================================================================
          ASSEMBLY B: UPPER DETACHABLE STRUCTURE CENTERED OVER MIXING VESSEL
          (Simple 4-Post MS Frame + Common Flat Tank Platform at Y = 995 mm)
         =================================================================== */}
      <ComponentModel
        id="frame-upper-assembly"
        explodeOffset={[0, 0.24, 0]}
        transportOffset={[-0.36, -0.920, 0.42]}
        interaction={interaction}
      >
        {/* 4 Simple 30x30x2 mm Vertical Posts (Y = 925..995 mm, clear of HG-KNS23 below!) */}
        {mixXs.flatMap((x) => colZs.map((z) => [x, z] as [number, number])).map(([x, z], idx) => (
          <group key={`upost-${idx}`} position={[x, 0.959, z]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[b, 0.072, b]} />
              <meshStandardMaterial {...msMatProps} />
            </mesh>
          </group>
        ))}

        {/* Welded Upper Perimeter Frame Rails & Cross-Members (Y = 980 mm) */}
        {colZs.map((z, zi) => (
          <mesh key={`ulong-${zi}`} position={[-0.055, 0.980, z]} castShadow receiveShadow>
            <boxGeometry args={[0.260, b, b]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}
        {mixXs.map((x, xi) => (
          <mesh key={`udep-${xi}`} position={[x, 0.980, -0.135]} castShadow receiveShadow>
            <boxGeometry args={[b, b, 0.250]} />
            <meshStandardMaterial {...msMatProps} />
          </mesh>
        ))}

        {/* Accessible Front Solenoid Valve Support Bracket Rail (Y = 932 mm, Z = -0.040 mm) */}
        <mesh position={[-0.050, 0.932, -0.040]} castShadow>
          <boxGeometry args={[0.260, 0.018, 0.018]} />
          <meshStandardMaterial {...msMatProps} />
        </mesh>

        {/* ONE Common Flat Rectangular MS Tank Support Platform (295 x 275 x 4 mm at Y = 997 mm) */}
        <mesh position={[-0.050, platY + 0.002, tankZ]} castShadow receiveShadow>
          <boxGeometry args={[0.295, 0.004, 0.275]} />
          <meshStandardMaterial {...flangeMatProps} />
        </mesh>

        {/* Chemically Compatible Black EPDM Rubber Liner Pads under Tanks */}
        {[tankAX, tankBX].map((tx, idx) => (
          <mesh key={`liner-${idx}`} position={[tx, platY + 0.0055, tankZ]} receiveShadow>
            <cylinderGeometry args={[tankR + 0.004, tankR + 0.004, 0.003, 24]} />
            <meshStandardMaterial color="#111827" roughness={0.92} />
          </mesh>
        ))}

        {/* 4 Simple Corner L-Retaining Stops + Stainless Steel Straps w/ Rubber Backing */}
        {[tankAX, tankBX].map((tx, tIdx) => (
          <group key={`ret-${tIdx}`} position={[tx, platY + 0.006, tankZ]}>
            {[-tankR - 0.006, tankR + 0.006].map((sz, bi) => (
              <mesh key={`lstop-${bi}`} position={[0, 0.014, sz]} castShadow>
                <boxGeometry args={[0.024, 0.028, 0.005]} />
                <meshStandardMaterial {...msMatProps} />
              </mesh>
            ))}
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[tankR + 0.0025, tankR + 0.0025, 0.018, 28, 1, true]} />
              <meshStandardMaterial color="#0f172a" roughness={0.92} side={2} />
            </mesh>
            <mesh position={[0, 0.095, 0]} castShadow>
              <cylinderGeometry args={[tankR + 0.0045, tankR + 0.0045, 0.014, 28, 1, true]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.22} side={2} />
            </mesh>
          </group>
        ))}
      </ComponentModel>

      {/* ===================================================================
          PROTECTIVE GUARDS & UNCHANGED ROTATING SHAFT SHROUD (Assembly A)
         =================================================================== */}
      <ComponentModel
        id="safety-guards"
        explodeOffset={[0, 0, 0]}
        transportOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[-0.055, 0.520, 0.024]}>
          <mesh userData={{ noRaycast: true }} raycast={() => null}>
            <boxGeometry args={[0.265, 0.420, 0.005]} />
            <meshPhysicalMaterial
              color="#e0f2fe"
              transparent
              opacity={0.09}
              roughness={0.1}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.205, 0]}>
            <boxGeometry args={[0.265, 0.014, 0.010]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
          <mesh position={[0, -0.205, 0]}>
            <boxGeometry args={[0.265, 0.014, 0.010]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.55} />
          </mesh>
        </group>

        {/* Unchanged stainless rotating coupling & shaft-bearing guard on Assembly A */}
        <mesh position={[-0.050, 0.785, -0.135]} castShadow>
          <cylinderGeometry args={[0.036, 0.036, 0.105, 22, 1, true, 0.8, Math.PI * 1.55]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} side={2} />
        </mesh>
      </ComponentModel>
    </group>
  );
};
