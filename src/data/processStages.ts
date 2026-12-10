export type ProcessStageId =
  | 'fill-a'
  | 'fill-b'
  | 'mix-heat'
  | 'discharge'
  | 'convey';

export interface ProcessStageSpec {
  id: ProcessStageId;
  index: number;
  code: 'FILL A' | 'FILL B' | 'MIX + MONITOR' | 'DISCHARGE' | 'CONVEY';
  title: string;
  shortLabel: string;
  durationSec: number;
  description: string;
  sequenceSteps: string;
  activeComponents: string[];
}

export const PROCESS_STAGES: ProcessStageSpec[] = [
  {
    id: 'fill-a',
    index: 0,
    code: 'FILL A',
    title: '2. FILL A — KNO₃ Dosing, Pause & Stable Weight Capture',
    shortLabel: 'FILL A',
    durationSec: 4.6,
    description:
      'FX5U PLC commands Pump A & Valve A to dose KNO₃ (Liquid A) from Tank A (~2 L) into the mixing tank. Load cells → Junction Box → HX711 → ESP32 (Modbus Slave) report mass to FX5U (Master), then pause for settling & stable capture before computing Target B.',
    sequenceSteps: 'Tank A (~2L) → Pump A → Load Cells → HX711 → ESP32 → RS-485 → FX5U (Settle & Capture A)',
    activeComponents: [
      'tank-a',
      'tank-a-level-sensor',
      'pump-a',
      'dosing-valves',
      'tubing-a',
      'mixing-vessel',
      'load-cells',
      'load-cell-junction-box',
      'hx711-adc',
      'esp32-sensor-node',
      'rs485-interface',
      'mitsubishi-plc',
    ],
  },
  {
    id: 'fill-b',
    index: 1,
    code: 'FILL B',
    title: '3. FILL B — MKP Ratio Dosing, Settling & Capture',
    shortLabel: 'FILL B',
    durationSec: 4.6,
    description:
      'Using captured stable KNO₃ mass and configured ratio (e.g. 3:2), FX5U computes required MKP mass and runs Pump B from Tank B (~2 L). Upon cutoff, dosing pauses for fluid settling while ESP32 verifies stability and captures authoritative total batch weight.',
    sequenceSteps: 'FX5U Target B = Stable A × (B/A) → Pump B (~2L) → HX711/ESP32 Settle & Capture Batch Mass',
    activeComponents: [
      'tank-b',
      'tank-b-level-sensor',
      'pump-b',
      'dosing-valves',
      'tubing-b',
      'mixing-vessel',
      'load-cells',
      'load-cell-junction-box',
      'hx711-adc',
      'esp32-sensor-node',
      'rs485-interface',
      'mitsubishi-plc',
    ],
  },
  {
    id: 'mix-heat',
    index: 2,
    code: 'MIX + MONITOR',
    title: '4. MIX + MONITOR — HG-KNS23 Servo Agitation & Analytical Monitoring',
    shortLabel: 'MIX + MON',
    durationSec: 5.5,
    description:
      'FX5U commands Mitsubishi MR-JET-20G servo amplifier over CC-Link IE Field Network Basic to drive the HG-KNS23 (200 W, no brake) in 1:1 direct drive (50–400 RPM, default 200 RPM; NO PWM/VFD/gearbox). Independent EC circuits 1 & 2 plus MAX31865 PT100 feed ESP32 → RS-485 → FX5U while load-cell counts are flagged vibration-affected.',
    sequenceSteps: 'FX5U (CC-Link IE Basic) ↔ MR-JET-20G → HG-KNS23 (1:1) | EC + PT100 → ESP32 → FX5U',
    activeComponents: [
      'mr-jet-20g',
      'mixer-motor',
      'mixer-coupling',
      'shaft-bearing',
      'mixer-shaft',
      'shaft-seal',
      'impeller',
      'rpm-sensor',
      'temp-sensor',
      'max31865-rtd',
      'conductivity-probe-1',
      'conductivity-probe-2',
      'ec-interface-1',
      'ec-interface-2',
      'esp32-sensor-node',
      'rs485-interface',
      'ethernet-comms',
      'mixing-vessel',
    ],
  },
  {
    id: 'discharge',
    index: 3,
    code: 'DISCHARGE',
    title: '5. DISCHARGE — Homogeneous Batch Ready & Nozzle Staging',
    shortLabel: 'DISCHARGE',
    durationSec: 2.6,
    description:
      'Mixing endpoint criteria are satisfied and agitation stops. The finished KNO₃ + MKP solution stages above the NC solenoid valve and orange dispensing nozzle while FX5U waits for position sensor and pneumatic gate lock.',
    sequenceSteps: 'Uniform Mixture Ready → Discharge Line → Orange Nozzle Staging',
    activeComponents: [
      'mixing-vessel',
      'discharge-pipe',
      'discharge-valve',
      'filling-nozzle',
      'photoelectric-sensor',
    ],
  },
  {
    id: 'convey',
    index: 4,
    code: 'CONVEY',
    title: '6. CONVEY — 500 mm Timing-Belt Conveyor, Gate Fill & Collection',
    shortLabel: 'CONVEY',
    durationSec: 7.5,
    description:
      'Fixed-speed geared motor drives left timing pulley & toothed timing belt to run the 500 mm green flat belt (180 mm deck); 3 blue-face sensors detect bottle entry/fill/exit, pneumatic stopper gate arrests bottle under orange nozzle, NC valve dispenses, and bottle moves to collection tray.',
    sequenceSteps: 'Contactor → Motor/Timing Belt → Blue-Face Sensor → Gate + Fill → Release → Collection Tray',
    activeComponents: [
      'conveyor-motor',
      'motor-contactor',
      'overload-protection',
      'interposing-relays',
      'conveyor-belt',
      'photoelectric-sensor',
      'frl-unit',
      'solenoid-valve-5-2',
      'flow-control-valves',
      'pneumatic-cylinder',
      'cylinder-position-sensors',
      'stopper-gate',
      'discharge-valve',
      'filling-nozzle',
      'containers',
    ],
  },
];
