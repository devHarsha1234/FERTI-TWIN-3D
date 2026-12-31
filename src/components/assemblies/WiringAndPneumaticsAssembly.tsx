import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { MACHINE_LAYOUT } from '../../config/machineConfig';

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
 * Distinct color-coded 3D routing overlay aligned to compact 730 x 560 x 1202 mm machine & 300 x 260 x 860 mm enclosure:
 * Electrical wiring stays segregated in rear ducts (-Z) and dry bay, physically separate from front gravity liquid piping.
 */
export const WiringAndPneumaticsAssembly: React.FC<WiringAndPneumaticsAssemblyProps> = ({
  visible,
  telemetry,
}) => {
  const routes = useMemo(() => {
    return {
      // RED: Main AC Power (MCBs -> SMPS, Safety Relay / Contactor & MR-JET-20G 200-240 V AC)
      acToSmps: makeWire(
        [
          [0.165, 0.420, -0.212],
          [0.224, 0.420, -0.212],
        ],
        0.0028
      ),
      acToContactor: makeWire(
        [
          [0.154, 0.455, -0.216],
          [0.154, 0.530, -0.216],
          [0.242, 0.530, -0.216],
          [0.242, 0.595, -0.216],
        ],
        0.0028
      ),
      acToServoDrive: makeWire(
        [
          [0.165, 0.455, -0.212],
          [0.165, 0.515, -0.212],
          [0.358, 0.515, -0.195],
          [0.358, 0.542, -0.180],
        ],
        0.0028
      ),
      // ORANGE: Motor Power (Contactor -> Overload -> Conveyor Motor; MR-JET-20G U/V/W -> HG-KNS23)
      motorToConveyor: makeWire(
        [
          [0.242, 0.640, -0.205],
          [0.290, 0.640, -0.205],
          [0.290, 0.225, -0.165],
          [0.200, 0.215, -0.145],
          [0.060, 0.115, 0.025],
          [-0.140, 0.090, 0.125],
          [-0.280, 0.088, 0.175],
        ],
        0.0030
      ),
      motorToAgitator: makeWire(
        [
          [0.358, 0.542, -0.168],
          [0.382, 0.525, -0.215],
          [0.382, 1.035, -0.225],
          [0.085, 1.035, -0.225],
          [-0.028, 0.960, -0.185],
          [-0.028, 0.920, -0.160],
        ],
        0.0028
      ),
      // BLUE: 24V DC Control Power, Safety Relay loop, Gravity Valve coils & CN2 22-bit Absolute Encoder Cable
      dcSmpsToPlc: makeWire([
        [0.224, 0.470, -0.210],
        [0.202, 0.545, -0.210],
        [0.192, 0.915, -0.210],
      ]),
      safetyRelayLoop: makeWire([
        [0.138, 0.600, -0.210],
        [0.188, 0.600, -0.210],
        [0.242, 0.600, -0.210],
      ]),
      servoEncoderCn2: makeWire(
        [
          [-0.068, 0.920, -0.160],
          [-0.068, 1.022, -0.215],
          [0.085, 1.022, -0.215],
          [0.372, 1.022, -0.215],
          [0.372, 0.515, -0.205],
          [0.358, 0.542, -0.114],
        ],
        0.0024
      ),
      // Solenoid coil harness routed neatly from cabinet upper duct around back of valves (physically separated from front drop pipes!)
      dcRelaysToGravityValves: makeWire([
        [0.188, 0.640, -0.205],
        [0.188, 0.975, -0.205],
        [0.055, 0.975, -0.195],
        [MACHINE_LAYOUT.valveBX + 0.020, MACHINE_LAYOUT.valveY + 0.016, MACHINE_LAYOUT.valveZ - 0.018],
        [MACHINE_LAYOUT.valveAX - 0.020, MACHINE_LAYOUT.valveY + 0.016, MACHINE_LAYOUT.valveZ - 0.018],
      ]),
      dcRelaysToPneumatic52: makeWire([
        [0.188, 0.600, -0.205],
        [0.188, 0.240, -0.185],
        [0.065, 0.115, 0.015],
        [-0.120, 0.095, 0.070],
      ]),
      // GREEN: Single Load Cell -> HX711, PT100 -> MAX31865, EC 1&2 -> Independent Interfaces -> ESP32
      singleCellToHx711: makeWire([
        [-0.050, 0.433, -0.173],
        [0.125, 0.433, -0.215],
        [0.142, 0.780, -0.215],
      ]),
      servoDriveToJunction: makeWire([
        [0.358, 0.542, -0.168],
        [0.354, 0.450, -0.215],
      ]),
      pt100ToMax31865: makeWire([
        [-0.084, 0.715, -0.102],
        [-0.050, 0.970, -0.215],
        [0.192, 0.970, -0.215],
        [0.192, 0.850, -0.215],
      ]),
      ec1ToInterface1: makeWire([
        [-0.100, 0.715, -0.145],
        [-0.050, 0.980, -0.220],
        [0.242, 0.980, -0.220],
        [0.242, 0.850, -0.215],
      ]),
      ec2ToInterface2: makeWire([
        [0.008, 0.715, -0.135],
        [0.025, 0.985, -0.220],
        [0.292, 0.985, -0.220],
        [0.292, 0.850, -0.215],
      ]),
      interfacesToEsp32: makeWire([
        [0.142, 0.850, -0.215],
        [0.192, 0.850, -0.215],
        [0.242, 0.850, -0.215],
        [0.292, 0.850, -0.215],
        [0.356, 0.918, -0.215],
      ]),
      // PURPLE: RS-485 Modbus RTU (ESP32 Slave <-> RS-485 Transceiver <-> FX5U Master)
      esp32ToRs485Plc: makeWire(
        [
          [0.356, 0.920, -0.205],
          [0.265, 0.895, -0.205],
          [0.192, 0.920, -0.205],
        ],
        0.0028
      ),
      // CYAN: Ethernet & CC-Link IE Field Network Basic (FX5U <-> Switch <-> MR-JET-20G, HMI & DT)
      ethernetPlcToSwitchHmi: makeWire(
        [
          [0.245, 0.960, -0.195],
          [0.298, 0.960, -0.195],
          [0.298, 0.870, -0.095],
          [0.250, 0.860, 0.005],
        ],
        0.0026
      ),
      cclinkSwitchToServo: makeWire(
        [
          [0.298, 0.945, -0.195],
          [0.358, 0.840, -0.155],
          [0.358, 0.738, -0.132],
        ],
        0.0025
      ),
      ethernetToDigitalTwin: makeWire(
        [
          [0.312, 0.960, -0.195],
          [0.340, 1.020, -0.195],
          [0.365, 1.045, -0.195],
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

      {/* ORANGE: Motor & Servo Power */}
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
      <mesh geometry={routes.servoDriveToJunction}>
        <meshStandardMaterial
          color="#EA580C"
          emissive={telemetry.mixerActive ? '#EA580C' : '#000000'}
          emissiveIntensity={telemetry.mixerActive ? 0.4 : 0}
          roughness={0.38}
        />
      </mesh>

      {/* BLUE: 24 V DC Control Power, Safety Relay Loop & CN2 Encoder */}
      <mesh geometry={routes.dcSmpsToPlc}>
        <meshStandardMaterial color="#2563EB" roughness={0.4} />
      </mesh>
      <mesh geometry={routes.safetyRelayLoop}>
        <meshStandardMaterial color="#2563EB" roughness={0.4} />
      </mesh>
      <mesh geometry={routes.dcRelaysToGravityValves}>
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
      <mesh geometry={routes.singleCellToHx711}>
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
        <meshStandardMaterial color="#06B6D4" roughness={0.35} />
      </mesh>
      <mesh geometry={routes.cclinkSwitchToServo}>
        <meshStandardMaterial
          color="#06B6D4"
          emissive={telemetry.mixerActive ? '#06B6D4' : '#000000'}
          emissiveIntensity={telemetry.mixerActive ? 0.45 : 0}
          roughness={0.35}
        />
      </mesh>
      <mesh geometry={routes.ethernetToDigitalTwin}>
        <meshStandardMaterial color="#06B6D4" roughness={0.35} />
      </mesh>

      {/* YELLOW: Pneumatic Air Tubes */}
      <mesh geometry={routes.pneumaticFrlTo52}>
        <meshStandardMaterial color="#EAB308" roughness={0.42} />
      </mesh>
      <mesh geometry={routes.pneumatic52ToExtend}>
        <meshStandardMaterial
          color="#EAB308"
          emissive={telemetry.gateExtendedSensor ? '#EAB308' : '#000000'}
          emissiveIntensity={telemetry.gateExtendedSensor ? 0.25 : 0}
          roughness={0.42}
        />
      </mesh>
      <mesh geometry={routes.pneumatic52ToRetract}>
        <meshStandardMaterial
          color="#EAB308"
          emissive={telemetry.gateRetractedSensor ? '#EAB308' : '#000000'}
          emissiveIntensity={telemetry.gateRetractedSensor ? 0.25 : 0}
          roughness={0.42}
        />
      </mesh>
    </group>
  );
};
