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
  'COMPACT PROTOTYPE ENVELOPE: 1000 L × 600 W × 1150 H mm (Actual top height 1125 mm; Absolute max limit 1219.2 mm / 4 ft). Provisional concept dimensions.';

export const MACHINE_DIMENSIONS: DimensionSpec[] = [
  {
    id: 'overall-length',
    label: 'Overall Machine Length',
    value: '970 mm frame (1000 mm Envelope)',
    start: [-0.485, 0.02, 0.32],
    end: [0.485, 0.02, 0.32],
    labelPos: [0.0, 0.045, 0.36],
    note: 'Compact skid spanning dosing/mixing bays, electrical cabinet, 500 mm conveyor & collection tray.',
  },
  {
    id: 'overall-depth',
    label: 'Overall Machine Width',
    value: '575 mm actual (600 mm Envelope)',
    start: [0.515, 0.02, -0.29],
    end: [0.515, 0.02, 0.285],
    labelPos: [0.58, 0.045, 0.0],
    note: 'Rear 3030 process/panel skid (310 mm) + front 500 mm conveyor corridor (max limit 600 mm).',
  },
  {
    id: 'overall-height',
    label: 'Overall Machine Height',
    value: '1125 mm actual (≤1150 mm / 1219.2 mm Max)',
    start: [-0.51, 0.0, -0.29],
    end: [-0.51, 1.125, -0.29],
    labelPos: [-0.52, 0.62, -0.29],
    note: 'Measured floor-to-highest top frame rail & end cap (70 mm+ below 1219.2 mm 4-ft hard limit).',
  },
  {
    id: 'conveyor-length',
    label: 'Laboratory Conveyor',
    value: '500 L × 120 W × Ø40 Roller (Prov.)',
    start: [-0.30, 0.185, 0.295],
    end: [0.20, 0.185, 0.295],
    labelPos: [-0.05, 0.24, 0.32],
    note: 'Green flat PVC belt, silver aluminum frame, external left-side timing belt & 3 blue-face sensors.',
  },
  {
    id: 'conveyor-height',
    label: 'Conveyor Deck Height',
    value: '180 mm (Provisional)',
    start: [-0.315, 0.0, 0.195],
    end: [-0.315, 0.18, 0.195],
    labelPos: [-0.41, 0.09, 0.22],
    note: 'Floor to upper green belt surface directly beneath overhead orange dispensing nozzle.',
  },
  {
    id: 'vessel-capacity',
    label: 'Common Mixing Tank',
    value: 'Ø168 × 215 mm (2–3 L Prop.)',
    start: [0.06, 0.466, -0.135],
    end: [0.06, 0.681, -0.135],
    labelPos: [0.13, 0.57, -0.135],
    note: 'Supported strictly on 4-point strain-gauge load cells with flexible pipe isolation.',
  },
  {
    id: 'panel-bay',
    label: 'Control Cabinet',
    value: '360 W × 960 H × 310 D mm',
    start: [0.105, 1.095, -0.135],
    end: [0.465, 1.095, -0.135],
    labelPos: [0.285, 1.14, -0.135],
    note: 'Houses FX5U-32MT/ES (150×90×83), MR-JET-20G (40×196×205), MXF100 PAC (Prov.), ESP32 node, 6A/16A MCBs & 24V SMPS.',
  },
];
