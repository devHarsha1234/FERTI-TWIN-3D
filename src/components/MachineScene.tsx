import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, ContactShadows, Grid } from '@react-three/drei';
import { CameraControls } from './CameraControls';
import { MachineAssembly } from './MachineAssembly';
import { ComponentInteractionProps } from './ComponentModel';
import { CameraRequest } from '../hooks/useComponentInteraction';
import { TelemetrySnapshot } from '../hooks/useMachineAnimation';

interface MachineSceneProps {
  interaction: ComponentInteractionProps;
  cameraRequest: CameraRequest;
  telemetry: TelemetrySnapshot;
  showDimensions: boolean;
  onUserCameraInteract?: () => void;
}

export const MachineScene: React.FC<MachineSceneProps> = ({
  interaction,
  cameraRequest,
  telemetry,
  showDimensions,
  onUserCameraInteract,
}) => {
  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-100 to-slate-200">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [1.28, 1.04, 1.62], fov: 37, near: 0.05, far: 30 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onPointerMissed={() => {
          interaction.onSelect(null);
        }}
      >
        <color attach="background" args={['#eef2f6']} />

        {/* Three-point benchtop studio industrial lighting */}
        <ambientLight intensity={0.45} />
        <directionalLight
          position={[3.6, 5.4, 4.2]}
          intensity={1.38}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={0.5}
          shadow-camera-far={15}
          shadow-camera-left={-2.0}
          shadow-camera-right={2.0}
          shadow-camera-top={2.0}
          shadow-camera-bottom={-0.6}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-3.2, 2.6, -2.5]} intensity={0.55} color="#dbeafe" />
        <directionalLight position={[0.6, 2.0, -3.6]} intensity={0.45} color="#f8fafc" />

        {/* Offline procedural studio reflection environment */}
        <Suspense fallback={null}>
          <Environment resolution={256}>
            <group rotation={[-Math.PI / 3, 0, 1]}>
              <Lightformer
                form="rect"
                intensity={2.2}
                position={[0, 5, -9]}
                scale={[10, 5, 1]}
                color="#ffffff"
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                position={[-5, 2, 2]}
                rotation-y={Math.PI / 2}
                scale={[8, 3, 1]}
                color="#e2e8f0"
              />
              <Lightformer
                form="rect"
                intensity={1.5}
                position={[6, 2, 3]}
                rotation-y={-Math.PI / 2}
                scale={[8, 3, 1]}
                color="#f8fafc"
              />
              <Lightformer
                form="ring"
                intensity={0.9}
                position={[0, 8, 0]}
                rotation-x={Math.PI / 2}
                scale={6}
                color="#ffffff"
              />
            </group>
          </Environment>
        </Suspense>

        {/* Clean studio floor & engineering grid */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
          <planeGeometry args={[14, 14]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} metalness={0.05} />
        </mesh>

        <Grid
          position={[0, 0.001, 0]}
          args={[8, 8]}
          cellSize={0.2}
          cellThickness={0.5}
          cellColor="#cbd5e1"
          sectionSize={1.0}
          sectionThickness={1.0}
          sectionColor="#94a3b8"
          fadeDistance={7}
          fadeStrength={1.2}
        />

        <ContactShadows
          position={[0, 0.002, 0]}
          opacity={0.35}
          scale={4.0}
          blur={1.8}
          far={1.8}
        />

        <MachineAssembly
          interaction={interaction}
          telemetry={telemetry}
          showDimensions={showDimensions}
        />

        <CameraControls
          cameraRequest={cameraRequest}
          onUserInteract={onUserCameraInteract}
        />
      </Canvas>
    </div>
  );
};
