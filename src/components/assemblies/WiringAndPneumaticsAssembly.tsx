import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';

interface WiringAndPneumaticsAssemblyProps {
  visible: boolean;
  telemetry: TelemetrySnapshot;
}

function makeWire(pts: [number, number, number][], radius = 0.0025): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.18
  );
  return new THREE.TubeGeometry(curve, 28, radius, 8, false);
}

/**
 * Distinct color-coded 3D routing overlay aligned to the compact 1000 x 600 x 1150 mm skid:
 * - RED (#DC2626): Main AC Power (MCBs -> 24V SMPS & Motor Contactor)
 * - ORANGE (#EA580C): Motor Power (Contactor -> Overload -> Fixed-Speed Conveyor Motor & Agitator)
 * - BLUE (#2563EB): 24 V DC Control Power & Discrete I/O
 * - GREEN (#16A34A): Sensor Front-End Leads (HX711, MAX31865, EC 1&2 -> ESP32)
 * - PURPLE (#9333EA): RS-485 Modbus RTU (ESP32 Slave <-> FX5U Master)
 * - CYAN (#06B6D4): Ethernet Communication (FX5U <-> HMI & Digital Twin Backend)
 * - YELLOW (#EAB308): Pneumatic Air Lines (FRL -> 5/2 Valve -> Flow Controls -> Cylinder)
 */
export const WiringAndPneumaticsAssembly: React.FC<WiringAndPneumaticsAssemblyProps> = ({
  visible,
  telemetry,
}) => {
  const routes = useMemo(() => {
    return {
      // RED: Main AC Power (MCBs -> SMPS & Contactor)
      acToSmps: makeWire(
        [
          [0.195, 0.475, -0.238],
          [0.195, 0.560, -0.238],
          [0.418, 0.560, -0.238],
          [0.418, 0.590, -0.238],
        ],
        0.0028
      ),
      acToContactor: makeWire(
        [
          [0.215, 0.475, -0.238],
          [0.215, 0.545, -0.238],
          [0.316, 0.545, -0.238],
          [0.316, 0.595, -0.238],
        ],
        0.0028
      ),
      // ORANGE: Motor Power (Contactor -> Overload -> Conveyor Geared Motor & Mixer Motor)
      motorToConveyor: makeWire(
        [
          [0.316, 0.640, -0.220],
          [0.366, 0.640, -0.220],
          [0.366, 0.145, -0.180],
          [0.210, 0.130, -0.145],
          [0.060, 0.095, 0.025],
          [-0.140, 0.090, 0.125],
          [-0.280, 0.088, 0.175],
        ],
        0.0030
      ),
      motorToAgitator: makeWire(
        [
          [0.254, 0.675, -0.220],
          [0.240, 1.035, -0.215],
          [0.080, 1.035, -0.225],
          [-0.050, 1.015, -0.215],
          [-0.015, 0.905, -0.135],
        ],
        0.0026
      ),
      // BLUE: 24V DC Control Power & Discrete Control I/O
      dcSmpsToPlc: makeWire([
        [0.418, 0.690, -0.225],
        [0.418, 0.720, -0.225],
        [0.195, 0.720, -0.225],
        [0.195, 0.915, -0.225],
      ]),
      dcRelaysToPumps: makeWire([
        [0.254, 0.640, -0.215],
        [0.240, 1.020, -0.215],
        [-0.200, 1.020, -0.215],
        [-0.235, 0.540, -0.185],
        [-0.395, 0.515, -0.165],
      ]),
      dcRelaysToPneumatic52: makeWire([
        [0.254, 0.595, -0.215],
        [0.254, 0.220, -0.195],
        [0.085, 0.095, 0.015],
        [-0.120, 0.095, 0.070],
      ]),
      // GREEN: Sensor Acquisition Loops -> Front-End Interfaces -> ESP32 Node
      cellsToJbox: makeWire([
        [0.015, 0.435, -0.070],
        [0.062, 0.445, -0.175],
      ]),
      jboxToHx711: makeWire([
        [0.062, 0.445, -0.175],
        [0.145, 0.445, -0.235],
        [0.165, 0.775, -0.235],
      ]),
      pt100ToMax31865: makeWire([
        [-0.084, 0.715, -0.102],
        [-0.050, 1.030, -0.220],
        [0.230, 1.035, -0.220],
        [0.238, 0.845, -0.235],
      ]),
      ec1ToInterface1: makeWire([
        [-0.100, 0.715, -0.145],
        [-0.050, 1.035, -0.225],
        [0.295, 1.040, -0.225],
        [0.310, 0.845, -0.235],
      ]),
      ec2ToInterface2: makeWire([
        [0.008, 0.715, -0.135],
        [0.025, 1.035, -0.225],
        [0.365, 1.040, -0.225],
        [0.382, 0.845, -0.235],
      ]),
      interfacesToEsp32: makeWire([
        [0.165, 0.845, -0.235],
        [0.238, 0.845, -0.235],
        [0.310, 0.845, -0.235],
        [0.382, 0.845, -0.235],
        [0.318, 0.918, -0.235],
      ]),
      // PURPLE: RS-485 Modbus RTU (ESP32 Slave <-> RS-485 Transceiver <-> FX5U Master)
      esp32ToRs485Plc: makeWire(
        [
          [0.318, 0.925, -0.225],
          [0.265, 0.892, -0.225],
          [0.195, 0.925, -0.225],
        ],
        0.0028
      ),
      // CYAN: Ethernet Comms (FX5U <-> Ethernet Port <-> HMI & Digital Twin Backend)
      ethernetPlcToSwitchHmi: makeWire(
        [
          [0.255, 0.960, -0.210],
          [0.398, 0.960, -0.210],
          [0.398, 0.880, -0.095],
          [0.285, 0.870, 0.008],
        ],
        0.0026
      ),
      ethernetToDigitalTwin: makeWire(
        [
          [0.415, 0.960, -0.210],
          [0.435, 1.020, -0.210],
          [0.455, 1.045, -0.210],
        ],
        0.0026
      ),
      // YELLOW: Pneumatic Air Lines (FRL -> 5/2 Valve -> Flow Controls -> Double-Acting Cylinder)
      pneumaticFrlTo52: makeWire(
        [
          [-0.215, 0.095, 0.070],
          [-0.120, 0.095, 0.070],
        ],
        0.0032
      ),
      pneumatic52ToExtend: makeWire(
        [
          [-0.088, 0.105, 0.070],
          [-0.045, 0.185, 0.070],
          [-0.015, 0.226, 0.055],
        ],
        0.0028
      ),
      pneumatic52ToRetract: makeWire(
        [
          [-0.080, 0.105, 0.082],
          [-0.035, 0.185, 0.088],
          [-0.015, 0.226, 0.100],
        ],
        0.0028
      ),
    };
  }, []);

  if (!visible) return null;

  return (
    <group>
      {/* RED: Main AC Power */}
      <mesh geometry={routes.acToSmps}>
        <meshStandardMaterial color="#DC2626" roughness={0.4} />
      </mesh>
      <mesh geometry={routes.acToContactor}>
        <meshStandardMaterial color="#DC2626" roughness={0.4} />
      </mesh>

      {/* ORANGE: Motor Power */}
      <mesh geometry={routes.motorToConveyor}>
        <meshStandardMaterial
          color="#EA580C"
          emissive={telemetry.conveyorRunning ? '#EA580C' : '#000000'}
          emissiveIntensity={telemetry.conveyorRunning ? 0.45 : 0}
          roughness={0.4}
        />
      </mesh>
      <mesh geometry={routes.motorToAgitator}>
        <meshStandardMaterial
          color="#EA580C"
          emissive={telemetry.mixerActive ? '#EA580C' : '#000000'}
          emissiveIntensity={telemetry.mixerActive ? 0.45 : 0}
          roughness={0.4}
        />
      </mesh>

      {/* BLUE: 24 V DC Control Power & Discrete I/O */}
      <mesh geometry={routes.dcSmpsToPlc}>
        <meshStandardMaterial color="#2563EB" roughness={0.4} />
      </mesh>
      <mesh geometry={routes.dcRelaysToPumps}>
        <meshStandardMaterial color="#2563EB" roughness={0.4} />
      </mesh>
      <mesh geometry={routes.dcRelaysToPneumatic52}>
        <meshStandardMaterial color="#2563EB" roughness={0.4} />
      </mesh>

      {/* GREEN: ESP32 Sensor Acquisition Loops */}
      <mesh geometry={routes.cellsToJbox}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.jboxToHx711}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.pt100ToMax31865}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.ec1ToInterface1}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.ec2ToInterface2}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.interfacesToEsp32}>
        <meshStandardMaterial color="#16A34A" roughness={0.35} />
      </mesh>

      {/* PURPLE: RS-485 Modbus RTU */}
      <mesh geometry={routes.esp32ToRs485Plc}>
        <meshStandardMaterial
          color="#9333EA"
          emissive="#9333EA"
          emissiveIntensity={telemetry.isPlaying ? 0.55 : 0.25}
          roughness={0.35}
        />
      </mesh>

      {/* CYAN: Ethernet Communication */}
      <mesh geometry={routes.ethernetPlcToSwitchHmi}>
        <meshStandardMaterial
          color="#06B6D4"
          emissive="#06B6D4"
          emissiveIntensity={0.28}
          roughness={0.35}
        />
      </mesh>
      <mesh geometry={routes.ethernetToDigitalTwin}>
        <meshStandardMaterial
          color="#06B6D4"
          emissive="#06B6D4"
          emissiveIntensity={0.35}
          roughness={0.35}
        />
      </mesh>

      {/* YELLOW: Pneumatic Air Lines */}
      <mesh geometry={routes.pneumaticFrlTo52}>
        <meshStandardMaterial color="#EAB308" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.pneumatic52ToExtend}>
        <meshStandardMaterial
          color="#EAB308"
          emissive={telemetry.gateExtendedSensor ? '#EAB308' : '#000000'}
          emissiveIntensity={telemetry.gateExtendedSensor ? 0.35 : 0}
          roughness={0.35}
        />
      </mesh>
      <mesh geometry={routes.pneumatic52ToRetract}>
        <meshStandardMaterial
          color="#EAB308"
          emissive={telemetry.pneumatic52Energized ? '#EAB308' : '#000000'}
          emissiveIntensity={telemetry.pneumatic52Energized ? 0.45 : 0}
          roughness={0.35}
        />
      </mesh>
    </group>
  );
};
