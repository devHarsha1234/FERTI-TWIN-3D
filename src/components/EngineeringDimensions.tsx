import React, { useMemo } from 'react';
import { Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import { MACHINE_DIMENSIONS } from '../data/machineDimensions';

interface EngineeringDimensionsProps {
  visible: boolean;
}

const DimensionArrowHead: React.FC<{
  position: [number, number, number];
  pointToward: [number, number, number];
}> = ({ position, pointToward }) => {
  const quaternion = useMemo(() => {
    const dir = new THREE.Vector3(
      position[0] - pointToward[0],
      position[1] - pointToward[1],
      position[2] - pointToward[2]
    ).normalize();
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return q;
  }, [position, pointToward]);

  return (
    <mesh position={position} quaternion={quaternion}>
      <coneGeometry args={[0.009, 0.022, 10]} />
      <meshBasicMaterial color="#C8102E" />
    </mesh>
  );
};

export const EngineeringDimensions: React.FC<EngineeringDimensionsProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <group>
      {MACHINE_DIMENSIONS.map((dim) => (
        <group key={dim.id}>
          <Line
            points={[dim.start, dim.end]}
            color="#C8102E"
            lineWidth={1.7}
            dashed
            dashSize={0.028}
            gapSize={0.014}
          />
          <DimensionArrowHead position={dim.start} pointToward={dim.end} />
          <DimensionArrowHead position={dim.end} pointToward={dim.start} />
          <Html position={dim.labelPos} center distanceFactor={1.65} zIndexRange={[15, 0]}>
            <div className="px-1.5 py-0.5 rounded bg-white/95 border border-brand-red/40 shadow-sm text-center pointer-events-none whitespace-nowrap">
              <div className="text-[8px] font-semibold uppercase tracking-wide text-slate-500 leading-tight flex items-center justify-center gap-1">
                <span>{dim.label}</span>
                <span className="text-[7px] px-1 rounded bg-slate-100 text-slate-600">{dim.status}</span>
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-900 leading-tight">
                {dim.value}
              </div>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
};
