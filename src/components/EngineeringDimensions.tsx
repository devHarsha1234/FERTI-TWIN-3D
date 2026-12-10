import React from 'react';
import { Line, Html } from '@react-three/drei';
import { MACHINE_DIMENSIONS } from '../data/machineDimensions';

interface EngineeringDimensionsProps {
  visible: boolean;
}

export const EngineeringDimensions: React.FC<EngineeringDimensionsProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <group>
      {MACHINE_DIMENSIONS.map((dim) => (
        <group key={dim.id}>
          <Line
            points={[dim.start, dim.end]}
            color="#C8102E"
            lineWidth={1.6}
            dashed
            dashSize={0.03}
            gapSize={0.015}
          />
          <mesh position={dim.start}>
            <sphereGeometry args={[0.008, 10, 10]} />
            <meshBasicMaterial color="#C8102E" />
          </mesh>
          <mesh position={dim.end}>
            <sphereGeometry args={[0.008, 10, 10]} />
            <meshBasicMaterial color="#C8102E" />
          </mesh>
          <Html position={dim.labelPos} center distanceFactor={1.65} zIndexRange={[15, 0]}>
            <div className="px-1.5 py-0.5 rounded bg-white/95 border border-brand-red/40 shadow-sm text-center pointer-events-none whitespace-nowrap">
              <div className="text-[8px] font-semibold uppercase tracking-wide text-slate-500 leading-tight">
                {dim.label}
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
