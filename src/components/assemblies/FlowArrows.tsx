import React from 'react';
import * as THREE from 'three';

interface FlowArrowProps {
  position: [number, number, number];
  direction: [number, number, number];
  color: string;
  active?: boolean;
  scale?: number;
}

const UP = new THREE.Vector3(0, 1, 0);

export const FlowArrow: React.FC<FlowArrowProps> = ({
  position,
  direction,
  color,
  active = false,
  scale = 1,
}) => {
  const dirVec = new THREE.Vector3(...direction).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, dirVec);

  return (
    <group position={position} quaternion={quat} scale={scale}>
      {/* Arrow shaft */}
      <mesh position={[0, -0.012, 0]} userData={{ noRaycast: true }} raycast={() => null}>
        <cylinderGeometry args={[0.003, 0.003, 0.024, 10]} />
        <meshStandardMaterial
          color={color}
          emissive={active ? color : '#000000'}
          emissiveIntensity={active ? 0.9 : 0}
        />
      </mesh>
      {/* Arrow cone head */}
      <mesh position={[0, 0.009, 0]} userData={{ noRaycast: true }} raycast={() => null}>
        <coneGeometry args={[0.0085, 0.018, 12]} />
        <meshStandardMaterial
          color={color}
          emissive={active ? color : '#000000'}
          emissiveIntensity={active ? 0.9 : 0}
        />
      </mesh>
    </group>
  );
};
