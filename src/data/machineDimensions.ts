export interface DimensionSpec {
  id: string;
  label: string;
  value: string;
  start: [number, number, number];
  end: [number, number, number];
  labelPos: [number, number, number];
  note: string;
}

export const PRELIMINARY_DIMENSIONS_NOTICE =
  'PROVISIONAL CONCEPT DIMENSIONS — Indicative envelope for physical layout visualisation only. Not a certified fabrication drawing.';

export const MACHINE_DIMENSIONS: DimensionSpec[] = [
  {
    id: 'overall-conveyor-span',
    label: 'Conveyor Line Span',
    value: '~1680 mm (Provisional)',
    start: [-0.84, 0.02, 0.44],
    end: [0.84, 0.02, 0.44],
    labelPos: [0.0, 0.05, 0.50],
    note: 'Covers continuous fixed-speed flat-belt conveyor from infeed to collection deck.',
  },
  {
    id: 'overall-depth',
    label: 'Skid Depth',
    value: '~840 mm (Provisional)',
    start: [0.92, 0.02, -0.40],
    end: [0.92, 0.02, 0.44],
    labelPos: [1.02, 0.05, 0.02],
    note: 'Includes rear process/control skid and front gated filling conveyor.',
  },
  {
    id: 'overall-height',
    label: 'Overall Height',
    value: '~1500 mm (Provisional)',
    start: [-0.66, 0.0, -0.34],
    end: [-0.66, 1.50, -0.34],
    labelPos: [-0.78, 0.75, -0.34],
    note: 'Includes leveling feet through top frame rail.',
  },
  {
    id: 'vessel-capacity',
    label: 'Common Mixing Tank',
    value: 'Ø ~210 × 340 mm (2–3 L Prov.)',
    start: [0.16, 0.52, -0.14],
    end: [0.16, 0.86, -0.14],
    labelPos: [0.24, 0.69, -0.14],
    note: 'Supported by matched load-cell assembly & overload stops.',
  },
  {
    id: 'conveyor-height',
    label: 'Conveyor Deck Height',
    value: '~240 mm (Provisional)',
    start: [-0.84, 0.0, 0.24],
    end: [-0.84, 0.24, 0.24],
    labelPos: [-0.94, 0.12, 0.24],
    note: 'Continuous belt deck aligned beneath filling nozzle and pneumatic stopper gate.',
  },
  {
    id: 'panel-bay',
    label: 'Control Cabinet',
    value: '~420 W × 1200 H mm',
    start: [0.32, 1.42, -0.15],
    end: [0.74, 1.42, -0.15],
    labelPos: [0.53, 1.47, -0.15],
    note: 'Houses FX5U PLC, ESP32 acquisition subsystem (HX711, MAX31865, EC interfaces), RS-485, relays, contactor & 24V SMPS.',
  },
];
