export type ProcessStageId =
  | 'fill-a'
  | 'fill-b'
  | 'mix-heat'
  | 'discharge'
  | 'convey';

export interface ProcessStageSpec {
  id: ProcessStageId;
  index: number;
  code: 'FILL A' | 'FILL B' | 'MIX + HEAT' | 'DISCHARGE' | 'CONVEY';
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
      'FX5U PLC commands Pump A & Valve A to dose KNO₃ (Liquid A) into the mixing tank. Matched load cells → Junction Box → HX711 ADC → ESP32 (Modbus Slave) report filtered mass to FX5U (Master), then pause for settling & stable weight capture before computing Target B.',
    sequenceSteps: 'Tank A → Pump A → Load Cells → HX711 → ESP32 → RS-485 → FX5U (Settle & Capture A)',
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
      'Using captured stable KNO₃ mass and configured ratio (e.g. 3:2), FX5U computes required MKP mass and runs Pump B. Upon cutoff, dosing pauses for fluid settling while ESP32 verifies stability and captures authoritative total batch weight.',
    sequenceSteps: 'FX5U Target B = Stable A × (B/A) → Pump B → HX711/ESP32 Settle & Capture Batch Mass',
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
    code: 'MIX + HEAT',
    title: '4. MIX + HEAT — Agitation & ESP32 Analytical Monitoring',
    shortLabel: 'MIX + HEAT',
    durationSec: 5.5,
    description:
      'FX5U starts agitator motor (and optional heater within thermal limits). Two independent EC interface circuits and MAX31865 PT100 interface feed ESP32 → RS-485 → FX5U. Live load-cell readings are flagged vibration-affected while prior captured mass remains authoritative.',
    sequenceSteps: 'Agitator + Heater → EC Circuits (1 & 2) + MAX31865 → ESP32 → RS-485 → FX5U',
    activeComponents: [
      'mixer-motor',
      'mixer-coupling',
      'mixer-shaft',
      'impeller',
      'rpm-sensor',
      'heater-element',
      'temp-sensor',
      'max31865-rtd',
      'conductivity-probe-1',
      'conductivity-probe-2',
      'ec-interface-1',
      'ec-interface-2',
      'esp32-sensor-node',
      'rs485-interface',
      'mixing-vessel',
    ],
  },
  {
    id: 'discharge',
    index: 3,
    code: 'DISCHARGE',
    title: '5. DISCHARGE — Homogeneous Batch Ready & Valve Staging',
    shortLabel: 'DISCHARGE',
    durationSec: 2.6,
    description:
      'Mixing endpoint criteria are satisfied and agitation stops. The discharge route stages at the nozzle while FX5U waits for photoelectric container confirmation and pneumatic gate lock before opening the filling valve.',
    sequenceSteps: 'Uniform Mixture Ready → Discharge Line → Filling-Station Interlock Check',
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
    title: '6. CONVEY — Pneumatic Gate Positioning, Filling & Outfeed',
    shortLabel: 'CONVEY',
    durationSec: 7.5,
    description:
      'Fixed-speed geared motor + contactor advance container until photoelectric detection; 5/2 valve extends pneumatic stopper gate (reed-confirmed); filling valve fills bottle (FILLING METHOD UNDER VALIDATION), gate retracts and conveyor transports bottle to collection.',
    sequenceSteps: 'Contactor → Conveyor → PE Sensor → 5/2 Valve + Gate → Fill → Reed Release → Outfeed',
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
