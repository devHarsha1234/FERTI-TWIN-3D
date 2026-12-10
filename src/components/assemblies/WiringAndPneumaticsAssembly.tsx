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
 * - RED (#DC2626): Main AC Power (MCBs -> 24V SMPS, Motor Contactor & MR-JET-20G 200-240V AC)
 * - ORANGE (#EA580C): Motor & Servo Power (Contactor -> Conveyor Motor; MR-JET-20G U/V/W -> HG-KNS23)
 * - BLUE (#2563EB): 24 V DC Control Power, Discrete I/O & CN2 22-bit Absolute Encoder Feedback
 * - GREEN (#16A34A): Sensor Front-End Leads (HX711, MAX31865, EC 1&2 -> ESP32)
 * - PURPLE (#9333EA): RS-485 Modbus RTU (ESP32 Slave <-> FX5U Master)
 * - CYAN (#06B6D4): Ethernet & CC-Link IE Field Network Basic (FX5U <-> Switch <-> MR-JET-20G, HMI & DT)
 * - YELLOW (#EAB308): Pneumatic Air Lines (FRL -> 5/2 Valve -> Flow Controls -> Cylinder)
 */
export const WiringAndPneumaticsAssembly: React.FC<WiringAndPneumaticsAssemblyProps> = ({
  visible,
  telemetry,
}) => {
  const routes = useMemo(() => {
    return {
      // RED: Main AC Power (MCBs -> SMPS, Contactor & MR-JET-20G 200-240 V AC)
      acToSmps: makeWire(
        [
          [0.175, 0.440, -0.232],
          [0.268, 0.440, -0.232],
        ],
        0.0028
      ),
      acToContactor: makeWire(
        [
          [0.195, 0.475, -0.238],
          [0.195, 0.545, -0.238],
          [0.304, 0.545, -0.238],
          [0.304, 0.595, -0.238],
        ],
        0.0028
      ),
      acToServoDrive: makeWire(
        [
          [0.185, 0.475, -0.232],
          [0.185, 0.528, -0.232],
          [0.420, 0.528, -0.220],
          [0.420, 0.592, -0.200],
        ],
        0.0028
      ),
      // ORANGE: Motor Power (Contactor -> Overload -> Conveyor Motor; MR-JET-20G U/V/W -> HG-KNS23)
      motorToConveyor: makeWire(
        [
          [0.304, 0.640, -0.220],
          [0.354, 0.640, -0.220],
          [0.354, 0.145, -0.180],
          [0.210, 0.130, -0.145],
          [0.060, 0.095, 0.025],
          [-0.140, 0.090, 0.125],
          [-0.280, 0.088, 0.175],
        ],
        0.0030
      ),
      motorToAgitator: makeWire(
        [
          [0.420, 0.592, -0.177],
          [0.442, 0.555, -0.225],
          [0.442, 1.045, -0.225],
          [0.080, 1.045, -0.225],
          [-0.028, 0.990, -0.175],
          [-0.028, 0.920, -0.155],
        ],
        0.0028
      ),
      // BLUE: 24V DC Control Power, Discrete I/O & CN2 22-bit Absolute Encoder Cable
      dcSmpsToPlc: makeWire([
        [0.268, 0.490, -0.225],
        [0.240, 0.560, -0.225],
        [0.195, 0.915, -0.225],
      ]),
      servoEncoderCn2: makeWire(
        [
          [-0.068, 0.920, -0.155],
          [-0.068, 1.028, -0.215],
          [0.080, 1.028, -0.215],
          [0.432, 1.028, -0.215],
          [0.432, 0.548, -0.215],
          [0.420, 0.592, -0.123],
        ],
        0.0024
      ),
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
      // CYAN: Ethernet & CC-Link IE Field Network Basic (FX5U <-> Switch <-> MR-JET-20G, HMI & DT)
      ethernetPlcToSwitchHmi: makeWire(
        [
          [0.255, 0.960, -0.210],
          [0.395, 0.960, -0.210],
          [0.395, 0.880, -0.095],
          [0.285, 0.870, 0.008],
        ],
        0.0026
      ),
      cclinkSwitchToServo: makeWire(
        [
          [0.395, 0.945, -0.210],
          [0.420, 0.860, -0.160],
          [0.420, 0.788, -0.140],
        ],
        0.0025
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
      <mesh geometry={routes.acToServoDrive}>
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
      <mesh geometry={routes.servoEncoderCn2}>
        <meshStandardMaterial
          color="#2563EB"
          emissive={telemetry.mixerActive ? '#38bdf8' : '#000000'}
          emissiveIntensity={telemetry.mixerActive ? 0.4 : 0}
          roughness={0.38}
        />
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
      <mesh geometry={routes.cclinkSwitchToServo}>
        <meshStandardMaterial
          color="#06B6D4"
          emissive={telemetry.mixerActive ? '#06B6D4' : '#0891b2'}
          emissiveIntensity={telemetry.mixerActive ? 0.6 : 0.25}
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
