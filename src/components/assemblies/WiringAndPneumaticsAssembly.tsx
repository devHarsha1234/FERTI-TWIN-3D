import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';

interface WiringAndPneumaticsAssemblyProps {
  visible: boolean;
  telemetry: TelemetrySnapshot;
}

function makeWire(pts: [number, number, number][], radius = 0.0028): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.18
  );
  return new THREE.TubeGeometry(curve, 28, radius, 8, false);
}

/**
 * Distinct color-coded 3D routing overlay following Section 13 Wiring Legend:
 * - RED (#DC2626): Main AC Power
 * - ORANGE (#EA580C): Motor Power
 * - BLUE (#2563EB): 24 V DC Control Power & Discrete I/O
 * - GREEN (#16A34A): Sensor Front-End Leads & ESP32 Acquisition Interfaces (HX711, EC 1&2, MAX31865)
 * - PURPLE (#9333EA): RS-485 / Modbus RTU (ESP32 Slave ↔ FX5U Master)
 * - CYAN (#06B6D4): Ethernet Communication
 * - YELLOW (#EAB308): Pneumatic Air Lines
 */
export const WiringAndPneumaticsAssembly: React.FC<WiringAndPneumaticsAssemblyProps> = ({
  visible,
  telemetry,
}) => {
  const routes = useMemo(() => {
    return {
      // RED: Main AC Power (MCBs -> 24V SMPS & Motor Contactor)
      acToSmps: makeWire(
        [
          [0.40, 0.57, -0.25],
          [0.40, 0.72, -0.25],
          [0.645, 0.72, -0.25],
          [0.645, 0.81, -0.25],
        ],
        0.0032
      ),
      acToContactor: makeWire(
        [
          [0.43, 0.57, -0.25],
          [0.43, 0.72, -0.25],
          [0.505, 0.72, -0.25],
          [0.505, 0.81, -0.25],
        ],
        0.0032
      ),
      // ORANGE: Motor Power (Contactor -> Overload -> Conveyor Motor & Agitator Starter)
      motorToConveyor: makeWire(
        [
          [0.505, 0.86, -0.23],
          [0.565, 0.86, -0.23],
          [0.565, 0.42, -0.24],
          [0.42, 0.19, -0.15],
          [0.26, 0.11, -0.05],
          [-0.08, 0.10, 0.04],
          [-0.64, 0.12, 0.14],
          [-0.72, 0.17, 0.15],
        ],
        0.0034
      ),
      motorToAgitator: makeWire(
        [
          [0.42, 0.90, -0.23],
          [0.45, 1.38, -0.22],
          [0.22, 1.38, -0.24],
          [0.06, 1.30, -0.22],
          [0.064, 1.16, -0.14],
        ],
        0.0030
      ),
      // BLUE: 24V DC Control Power & Discrete Control Outputs
      dcSmpsToPlc: makeWire([
        [0.645, 0.91, -0.24],
        [0.645, 0.94, -0.24],
        [0.425, 0.94, -0.24],
        [0.425, 1.13, -0.24],
      ]),
      dcRelaysToPumps: makeWire([
        [0.405, 0.86, -0.23],
        [0.36, 0.86, -0.23],
        [0.36, 1.36, -0.23],
        [-0.22, 1.36, -0.23],
        [-0.30, 0.72, -0.20],
        [-0.52, 0.72, -0.20],
      ]),
      dcRelaysToPneumatic52: makeWire([
        [0.405, 0.82, -0.23],
        [0.405, 0.42, -0.23],
        [0.24, 0.12, -0.04],
        [-0.12, 0.14, 0.07],
      ]),
      // GREEN: Sensor Acquisition Loops -> Front-End Interfaces -> ESP32 Node
      cellsToJbox: makeWire([
        [0.10, 0.485, -0.06],
        [0.215, 0.485, -0.14],
      ]),
      jboxToHx711: makeWire([
        [0.215, 0.485, -0.14],
        [0.345, 0.485, -0.24],
        [0.375, 0.98, -0.24],
      ]),
      pt100ToMax31865: makeWire([
        [-0.025, 0.90, -0.11],
        [0.01, 1.31, -0.24],
        [0.44, 1.38, -0.22],
        [0.455, 1.06, -0.24],
      ]),
      ec1ToInterface1: makeWire([
        [-0.045, 0.95, -0.10],
        [0.03, 1.33, -0.23],
        [0.48, 1.40, -0.22],
        [0.530, 1.06, -0.24],
      ]),
      ec2ToInterface2: makeWire([
        [0.085, 0.92, -0.12],
        [0.12, 1.34, -0.23],
        [0.54, 1.41, -0.22],
        [0.605, 1.06, -0.24],
      ]),
      interfacesToEsp32: makeWire([
        [0.375, 1.06, -0.24],
        [0.455, 1.06, -0.24],
        [0.530, 1.06, -0.24],
        [0.605, 1.06, -0.24],
        [0.545, 1.13, -0.24],
      ]),
      // PURPLE: RS-485 Modbus RTU (ESP32 Slave <-> RS-485 Transceiver <-> FX5U Master)
      esp32ToRs485Plc: makeWire(
        [
          [0.545, 1.14, -0.23],
          [0.485, 1.095, -0.23],
          [0.425, 1.14, -0.23],
        ],
        0.0032
      ),
      // CYAN: Ethernet Comms (FX5U <-> Ethernet Port <-> HMI & Digital Twin Backend)
      ethernetPlcToSwitchHmi: makeWire(
        [
          [0.47, 1.17, -0.22],
          [0.645, 1.17, -0.22],
          [0.645, 1.06, -0.10],
          [0.56, 0.96, 0.01],
        ],
        0.0030
      ),
      ethernetToDigitalTwin: makeWire(
        [
          [0.66, 1.17, -0.22],
          [0.72, 1.38, -0.22],
          [0.78, 1.46, -0.22],
        ],
        0.0030
      ),
      // YELLOW: Pneumatic Air Lines (FRL -> 5/2 Valve -> Flow Controls -> Double-Acting Cylinder)
      pneumaticFrlTo52: makeWire(
        [
          [-0.21, 0.14, 0.08],
          [-0.12, 0.14, 0.08],
        ],
        0.0036
      ),
      pneumatic52ToExtend: makeWire(
        [
          [-0.08, 0.15, 0.08],
          [0.01, 0.24, 0.08],
          [0.056, 0.304, 0.056],
        ],
        0.0032
      ),
      pneumatic52ToRetract: makeWire(
        [
          [-0.07, 0.15, 0.095],
          [0.02, 0.24, 0.105],
          [0.056, 0.304, 0.115],
        ],
        0.0032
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

      {/* GREEN: ESP32 Sensor Acquisition Loops (HX711, PT100/MAX31865, EC 1&2 -> ESP32) */}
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

      {/* PURPLE: RS-485 Modbus RTU (ESP32 Slave <-> FX5U Master) */}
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
