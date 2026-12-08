export type ProcessStageId =
  | 'dosing-a'
  | 'dosing-b'
  | 'mixing'
  | 'final-mixture'
  | 'container-positioning'
  | 'discharge-filling'
  | 'outfeed-transport';

export interface ProcessStageSpec {
  id: ProcessStageId;
  index: number;
  title: string;
  shortLabel: string;
  durationSec: number;
  description: string;
  sequenceSteps: string;
  activeComponents: string[];
}

export const PROCESS_STAGES: ProcessStageSpec[] = [
  {
    id: 'dosing-a',
    index: 0,
    title: '1–2. Ingredient A Dosing & Weighing',
    shortLabel: 'Dosing A',
    durationSec: 4.2,
    description:
      'Dosing Pump A transfers Ingredient A from Tank A through Line A into the mixing vessel while the vessel load cell tracks the added mass.',
    sequenceSteps: 'Tank A → Dosing Pump A → Vessel Load Cell cutoff',
    activeComponents: [
      'tank-a',
      'tank-a-level-sensor',
      'pump-a',
      'tubing-a',
      'vessel-load-cell',
      'mixing-vessel',
    ],
  },
  {
    id: 'dosing-b',
    index: 1,
    title: '3–4. Ingredient B Dosing & Layering',
    shortLabel: 'Dosing B',
    durationSec: 4.2,
    description:
      'Dosing Pump B transfers Ingredient B through its independent inlet line into the vessel holding Ingredient A without replacing or overwriting it.',
    sequenceSteps: 'Tank B → Dosing Pump B → Vessel Load Cell verification',
    activeComponents: [
      'tank-b',
      'tank-b-level-sensor',
      'pump-b',
      'tubing-b',
      'vessel-load-cell',
      'mixing-vessel',
    ],
  },
  {
    id: 'mixing',
    index: 2,
    title: '5–6. Mixing, Agitation & Smooth Blending',
    shortLabel: 'Mixing',
    durationSec: 5.2,
    description:
      'The 24V DC geared mixer motor rotates the shaft and impeller, agitating both ingredients while smoothly transitioning from separated layers to the calculated mixture color.',
    sequenceSteps: '24V Geared Mixer + PWM + RPM Sensor + PT100 + Dual EC',
    activeComponents: [
      'mixer-motor',
      'pwm-controller',
      'mixer-coupling',
      'rpm-sensor',
      'mixer-shaft',
      'impeller',
      'temp-sensor',
      'conductivity-probe-1',
      'conductivity-probe-2',
      'mixing-vessel',
    ],
  },
  {
    id: 'final-mixture',
    index: 3,
    title: '7. Final Homogeneous Mixture Ready',
    shortLabel: 'Final Mixture',
    durationSec: 2.2,
    description:
      'Agitation completes with a uniform mixed batch at the target weight and stabilized upper/lower conductivity readings, ready for container filling.',
    sequenceSteps: 'Homogeneous Batch Color Verified → Dual EC Equilibrated',
    activeComponents: [
      'mixing-vessel',
      'vessel-load-cell',
      'temp-sensor',
      'conductivity-probe-1',
      'conductivity-probe-2',
    ],
  },
  {
    id: 'container-positioning',
    index: 4,
    title: '8. Container Positioning (Infeed & Servo)',
    shortLabel: 'Positioning',
    durationSec: 3.5,
    description:
      'An empty container travels along the Infeed Conveyor past the presence sensor, and the Mitsubishi HG-KNS-23 servo mechanism seats it onto the stationary isolated weighing nest.',
    sequenceSteps: 'Infeed Belt → Presence Sensor → Servo Nesting → Fill Sensor',
    activeComponents: [
      'infeed-conveyor',
      'container-presence-sensor',
      'servo-motor',
      'servo-positioning',
      'mitsubishi-servo-amp',
      'filling-station-sensor',
      'filling-load-cell',
    ],
  },
  {
    id: 'discharge-filling',
    index: 5,
    title: '9–10. Solenoid Discharge & Container Filling',
    shortLabel: 'Discharge & Fill',
    durationSec: 4.8,
    description:
      'With the container confirmed stationary on the isolated nest, the 24V NC solenoid valve opens and discharges the final mixture by gravity through the nozzle while the filling load cell measures fill weight.',
    sequenceSteps: 'NC Solenoid Open → Discharge Pipe & Nozzle → Container Fill',
    activeComponents: [
      'discharge-pipe',
      'discharge-valve',
      'filling-nozzle',
      'filling-station-sensor',
      'filling-load-cell',
      'containers',
    ],
  },
  {
    id: 'outfeed-transport',
    index: 6,
    title: '11–12. Outfeed Conveyor Movement',
    shortLabel: 'Outfeed',
    durationSec: 4.0,
    description:
      'The solenoid closes, the servo carriage indexes the filled container off the weighing nest, and the Outfeed Conveyor transports it past the outfeed sensor to the collection deck.',
    sequenceSteps: 'Servo Release → Outfeed Belt → Outfeed Sensor → Collection',
    activeComponents: [
      'servo-motor',
      'servo-positioning',
      'outfeed-conveyor',
      'outfeed-sensor',
      'containers',
    ],
  },
];
