export type ProcessStageId =
  | 'dosing-a'
  | 'dosing-b'
  | 'mixing'
  | 'infeed-positioning'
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
    title: '1–2. Ingredient A Dosing & Vessel Weighing',
    shortLabel: 'Dosing A',
    durationSec: 4.5,
    description:
      'Dosing Pump A transfers Ingredient A from Tank A through an independent inlet line into the mixing vessel while the vessel load cell measures the quantity added.',
    sequenceSteps: 'Steps 1–2: Tank A → Dosing Pump A → Vessel Load Cell cutoff',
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
    title: '3–4. Ingredient B Dosing & Vessel Weighing',
    shortLabel: 'Dosing B',
    durationSec: 4.0,
    description:
      'Dosing Pump B transfers Ingredient B from Tank B through a separate inlet line while the vessel load cell verifies the second ingredient quantity.',
    sequenceSteps: 'Steps 3–4: Tank B → Dosing Pump B → Vessel Load Cell cutoff',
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
    title: '5–7. Agitation, PT100 Temp & Dual EC Measurement',
    shortLabel: 'Mixing',
    durationSec: 5.5,
    description:
      'The 24V DC geared mixer motor (via PWM speed controller and RPM sensor) rotates the shaft and impeller while the PT100 probe measures temperature and the upper and lower EC probes measure conductivity.',
    sequenceSteps: 'Steps 5–7: 24V Geared Mixer + PT100 + Upper/Lower EC Probes',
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
    ],
  },
  {
    id: 'infeed-positioning',
    index: 3,
    title: 'Infeed Transport & Servo Container Positioning',
    shortLabel: 'Infeed & Servo',
    durationSec: 4.0,
    description:
      'An empty container advances along the Infeed Conveyor past the presence sensor, and the Mitsubishi servo positioning mechanism (HG-KNS-23 / MR-JET-20G) seats it onto the stationary isolated weighing nest against the physical stopper.',
    sequenceSteps: 'Infeed Belt → Presence Sensor → Servo Nesting (HG-KNS-23 / MR-JET-20G)',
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
    index: 4,
    title: '8–10. Solenoid Discharge & Stationary Container Filling',
    shortLabel: 'Discharge & Fill',
    durationSec: 5.0,
    description:
      'With the filling-station sensor confirming a seated container, the normally closed 24V DC solenoid valve opens, liquid flows by gravity through the discharge pipe and filling nozzle into the stationary container, and the isolated filling load cell measures fill weight.',
    sequenceSteps: 'Steps 8–10: NC Solenoid Valve → Gravity Nozzle → Stationary Load-Cell Weighing',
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
    index: 5,
    title: '11–12. Servo Release & Outfeed Conveyor',
    shortLabel: 'Outfeed',
    durationSec: 4.5,
    description:
      'Once filling completes, the solenoid closes, the servo mechanism indexes the filled container off the weighing nest, and the Outfeed Conveyor transports it past the filled-container sensor to collection.',
    sequenceSteps: 'Steps 11–12: Servo Release → Outfeed Belt → Outfeed Sensor',
    activeComponents: [
      'servo-motor',
      'servo-positioning',
      'outfeed-conveyor',
      'outfeed-sensor',
      'containers',
    ],
  },
];
