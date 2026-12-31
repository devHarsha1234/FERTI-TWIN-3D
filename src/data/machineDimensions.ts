import { MACHINE_ENVELOPE, MS_FRAME_SPEC, DEFAULT_TANK_CONFIG, MIXER_SERVO_SPEC } from '../config/machineConfig';

export interface DimensionSpec {
  id: string;
  label: string;
  value: string;
  start: [number, number, number];
  end: [number, number, number];
  labelPos: [number, number, number];
  note: string;
  status: 'VERIFIED' | 'PROVISIONAL' | 'UNKNOWN';
}

export const PRELIMINARY_DIMENSIONS_NOTICE =
  `COMPACT TWO-PIECE REFINEMENT: ${MACHINE_ENVELOPE.actualLengthMm} W × ${MACHINE_ENVELOPE.actualWidthMm} D × ${MACHINE_ENVELOPE.actualHeightMm} H mm overall (${MACHINE_ENVELOPE.msFrameLengthMm} mm MS chassis). Tanks A & B centered over mixing vessel at Y = ${MS_FRAME_SPEC.tankPlatformYMm} mm; HG-KNS23 servo untouched; Compact cabinet ${MACHINE_ENVELOPE.cabinetEnvelopeMm.width}×${MACHINE_ENVELOPE.cabinetEnvelopeMm.depth}×${MACHINE_ENVELOPE.cabinetEnvelopeMm.height} mm.`;

export const MACHINE_DIMENSIONS: DimensionSpec[] = [
  {
    id: 'overall-width',
    label: 'Overall Width (Incl. Fixed Conveyor & Tray)',
    value: `${MACHINE_ENVELOPE.actualLengthMm} mm (-240 mm vs prior)`,
    start: [-0.312, 0.02, 0.31],
    end: [0.418, 0.02, 0.31],
    labelPos: [0.05, 0.048, 0.35],
    note: 'Removed left tank bay; welded MS frame spans 640 mm (X = -215..+425 mm).',
    status: 'PROVISIONAL',
  },
  {
    id: 'overall-depth',
    label: 'Overall Depth (Rear Rail to Conveyor)',
    value: `${MACHINE_ENVELOPE.actualWidthMm} mm (Provisional)`,
    start: [0.445, 0.02, -0.29],
    end: [0.445, 0.02, 0.27],
    labelPos: [0.51, 0.048, 0.0],
    note: '310 mm MS chassis depth + front 500 mm conveyor assembly (HG-KNS23 & conveyor unchanged).',
    status: 'PROVISIONAL',
  },
  {
    id: 'overall-height',
    label: 'Overall Height (Upper Tank Caps)',
    value: `${MACHINE_ENVELOPE.actualHeightMm} mm (≤1219 mm Max)`,
    start: [-0.23, 0.0, -0.29],
    end: [-0.23, 1.202, -0.29],
    labelPos: [-0.26, 0.64, -0.29],
    note: 'Tanks sit centered above HG-KNS23 servo on Y=995 mm flat platform; Assembly A is 1125 mm H.',
    status: 'PROVISIONAL',
  },
  {
    id: 'horizontal-separation',
    label: 'Horizontal Separation Plane (Upper Assembly B)',
    value: `Y = ${MS_FRAME_SPEC.separationPlaneYMm} mm (4× M8 Flanges)`,
    start: [-0.20, 0.92, 0.045],
    end: [0.09, 0.92, 0.045],
    labelPos: [-0.055, 0.945, 0.11],
    note: 'Bolted at Y = 920 mm directly atop mixing bay columns; clears untouched HG-KNS23 servo.',
    status: 'PROVISIONAL',
  },
  {
    id: 'upper-tanks',
    label: 'Centered Flat Tank Platform',
    value: `Y = ${MS_FRAME_SPEC.tankPlatformYMm} mm | Ø${DEFAULT_TANK_CONFIG.diameterMm}×${DEFAULT_TANK_CONFIG.heightMm} (Prov.)`,
    start: [-0.19, 1.002, -0.24],
    end: [-0.19, 1.182, -0.24],
    labelPos: [-0.27, 1.10, -0.24],
    note: '2× ~2 L HDPE tanks centered over X = -50 mm mixing axis on flat MS plate + L-stops + SS straps.',
    status: 'PROVISIONAL',
  },
  {
    id: 'conveyor-length',
    label: 'Conveyor Assembly (Unchanged)',
    value: '500 L × 120 W × Ø40 Roller (Prov.)',
    start: [-0.30, 0.185, 0.295],
    end: [0.20, 0.185, 0.295],
    labelPos: [-0.05, 0.24, 0.32],
    note: 'Retained fixed belt position centered under filling nozzle at X = -50, Z = +195 mm.',
    status: 'PROVISIONAL',
  },
  {
    id: 'vessel-capacity',
    label: 'Mixing Vessel & Unchanged HG-KNS23 Servo',
    value: `Ø168×215 · Ø${MIXER_SERVO_SPEC.impellerProposed.diameterMm} 45° Imp. (Prov.)`,
    start: [0.06, 0.466, -0.135],
    end: [0.06, 0.681, -0.135],
    labelPos: [0.13, 0.57, -0.135],
    note: 'Servo motor, 100×100×6 plate, coupling, bearing, vessel & 1× load cell remain completely unchanged.',
    status: 'VERIFIED',
  },
  {
    id: 'panel-bay',
    label: 'Compact Dry Electrical Cabinet',
    value: '300 W × 260 D × 860 H mm (-37% Vol.)',
    start: [0.100, 1.095, -0.140],
    end: [0.400, 1.095, -0.140],
    labelPos: [0.250, 1.14, -0.140],
    note: 'FX5U (150×90×83), GS2107 (206×155×50), MR-JET-20G (40×196×205), Safety Relay, 63×60 junction block.',
    status: 'VERIFIED',
  },
];
