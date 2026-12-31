import { MACHINE_ENVELOPE, MS_FRAME_SPEC, MIXER_SERVO_SPEC } from '../config/machineConfig.ts';

export interface FrameMemberCutItem {
  itemNo: string;
  assembly: 'Assembly A — Lower Main Chassis' | 'Assembly B — Upper Detachable Structure';
  description: string;
  profile: string;
  lengthMm: number;
  qty: number;
  notes: string;
}

export interface PlateAndFastenerItem {
  itemNo: string;
  partName: string;
  spec: string;
  thicknessMm: string;
  qty: number;
  location: string;
  status: 'PROVISIONAL';
}

export interface DimensionScheduleSummary {
  scope: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  notes: string;
}

export const DIMENSION_SCHEDULES_SUMMARY: DimensionScheduleSummary[] = [
  {
    scope: '1. Complete Assembled Machine (With Upper Tanks Centered Over Mixer)',
    lengthMm: MACHINE_ENVELOPE.actualLengthMm,
    widthMm: MACHINE_ENVELOPE.actualWidthMm,
    heightMm: MACHINE_ENVELOPE.actualHeightMm,
    notes: '730 W × 560 D × 1202 H mm overall (-240 mm width vs prior 970 mm; ≤ 1219.2 mm ceiling).',
  },
  {
    scope: '2. Assembly A — Compact Lower Main Chassis (Intact Transport Core)',
    lengthMm: 730,
    widthMm: 560,
    heightMm: 1125,
    notes: '640 mm MS base retaining HG-KNS23 servo, vessel, 1× load cell, 500 mm conveyor & compact 300×260×860 cabinet.',
  },
  {
    scope: '3. Assembly B — Centered Upper Detachable Tank Frame (Empty Frame Alone)',
    lengthMm: 320,
    widthMm: 310,
    heightMm: 80,
    notes: 'Bolted at Y = 920 mm directly above mixing bay (Y = 920..1000 mm; ~282 mm H w/ tanks installed).',
  },
  {
    scope: '4. Individual Removable Tank A / Tank B (Empty HDPE Vessel)',
    lengthMm: 122,
    widthMm: 122,
    heightMm: 200,
    notes: 'Low-profile ~2 L HDPE reservoir unstrapped cleanly from flat 295×275×4 mm MS plate for transport/cleaning.',
  },
  {
    scope: '5. Longest Single Structural Frame Member',
    lengthMm: 30,
    widthMm: 30,
    heightMm: MS_FRAME_SPEC.longestIndividualMemberMm,
    notes: '1030 mm MS right-side cabinet vertical column (welded inside Assembly A; base rails reduced from 970 to 640 mm).',
  },
  {
    scope: '6. Compact Electrical Control Cabinet (Minimized Volume)',
    lengthMm: MACHINE_ENVELOPE.cabinetEnvelopeMm.width,
    widthMm: MACHINE_ENVELOPE.cabinetEnvelopeMm.depth,
    heightMm: MACHINE_ENVELOPE.cabinetEnvelopeMm.height,
    notes: '300 W × 260 D × 860 H mm (-60 mm W, -50 mm D, -100 mm H; -37% volume vs prior 360×310×960 mm).',
  },
];

export const FRAME_CUT_LIST: FrameMemberCutItem[] = [
  {
    itemNo: 'A-01',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Lower Base Longitudinal Rails (Front & Rear)',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 640,
    qty: 2,
    notes: 'Welded floor datum X = -215..+425 mm at Z = -275 & +5 mm (330 mm shorter after removing left bay)',
  },
  {
    itemNo: 'A-02',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Base & Mixing Bay Depth Cross-Members',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 250,
    qty: 9,
    notes: 'Welded between front/rear rails at X = -200, +90, +410 mm (Y = 55, 380, 740, 902 mm)',
  },
  {
    itemNo: 'A-03',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Mixing Bay Vertical Columns (Up to Separation Plane)',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 847,
    qty: 4,
    notes: 'Y = 70..917 mm at X = -200, +90 mm; capped with 5 mm horizontal flange plates at Y = 920 mm',
  },
  {
    itemNo: 'A-04',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Compact Right Cabinet Outer Vertical Columns',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 1030,
    qty: 2,
    notes: 'Y = 70..1100 mm (caps 1125 mm) at X = +410 mm — longest single vertical member',
  },
  {
    itemNo: 'A-05',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Center Mixing Bay Bridge & Unchanged HG-KNS23 Servo Portal Headers',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 260,
    qty: 4,
    notes: 'Carries permanent 1× Load Cell bridge (Y = 396 mm) & unchanged HG-KNS23 servo plate (Y = 840 mm)',
  },
  {
    itemNo: 'A-06',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Inner Divider Upper Column Extensions (Above Y = 920 mm)',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 175,
    qty: 2,
    notes: 'Y = 925..1100 mm at X = +90 mm carrying compact cabinet hood',
  },
  {
    itemNo: 'A-07',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Compact Right Cabinet Cross-Ties (X = +90..+410 mm)',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 290,
    qty: 4,
    notes: 'Welded top & bottom cabinet frame ties inside 320 mm right bay',
  },
  {
    itemNo: 'A-08',
    assembly: 'Assembly A — Lower Main Chassis',
    description: 'Front Conveyor Support Outriggers & Cross-Tie',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 195,
    qty: 2,
    notes: 'Welded front base lugs supporting unchanged 500 mm conveyor H-legs at X = -210, +120 mm',
  },
  {
    itemNo: 'B-01',
    assembly: 'Assembly B — Upper Detachable Structure',
    description: 'Centered Upper 4-Post Detachable Vertical Posts',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 72,
    qty: 4,
    notes: 'Y = 923..995 mm above 4 horizontal bolted flanges at X = -200, +90 mm (clears HG-KNS23 by 42 mm)',
  },
  {
    itemNo: 'B-02',
    assembly: 'Assembly B — Upper Detachable Structure',
    description: 'Upper Perimeter Platform Rails (Longitudinal)',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 260,
    qty: 2,
    notes: 'Welded front/rear top rails supporting common flat tank platform at Y = 995 mm',
  },
  {
    itemNo: 'B-03',
    assembly: 'Assembly B — Upper Detachable Structure',
    description: 'Upper Platform End Ties & Front Solenoid Valve Rail',
    profile: '30 × 30 × 2 mm MS SHS',
    lengthMm: 250,
    qty: 3,
    notes: '2× end depth ties + front 18×18 mm NC valve bracket bar at Y = 932 mm, Z = -40 mm',
  },
];

export const PLATE_AND_FASTENER_SCHEDULE: PlateAndFastenerItem[] = [
  {
    itemNo: 'PF-01',
    partName: 'Horizontal Separation Bolted Flange Plates',
    spec: '80 × 80 mm Welded MS Plate (4 × Ø9 mm M8 holes + 1 × Ø8 mm locating pin hole)',
    thicknessMm: '5 mm',
    qty: 8,
    location: '4 pairs at Y = 920 mm horizontal plane joining Assembly A & centered Assembly B',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-02',
    partName: 'Horizontal Joint Alignment Dowel / Shoulder Pins',
    spec: 'Ø8 × 22 mm Chamfered Steel Locating Pin',
    thicknessMm: 'Ø8 mm',
    qty: 4,
    location: 'One locating pin per horizontal bolted connection plate for repeatable alignment',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-03',
    partName: 'Removable M8 Flange Bolts, Washers & Nuts',
    spec: 'M8 × 25 Hex Bolt + Flat Washer + Spring Lock Washer + Hex Nut',
    thicknessMm: 'M8 thread',
    qty: 16,
    location: '4 × M8 bolts per separation corner (16 total — wrench-accessible at Y = 920 mm)',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-04',
    partName: 'Corner Reinforcement Gusset Plates',
    spec: '60 × 60 mm Welded MS Triangular Gussets',
    thicknessMm: '4 mm',
    qty: 8,
    location: 'Base chassis corners & lower mixing bay joints',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-05',
    partName: 'Centered Flat Rectangular MS Tank Support Platform',
    spec: '295 × 275 mm Welded Flat MS Plate (with front bulkhead outlet relief holes)',
    thicknessMm: '4 mm',
    qty: 1,
    location: 'Atop Assembly B (Y = 995 mm) supporting Tank A & Tank B centered over X = -50 mm',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-06',
    partName: 'Simple Tank Retaining Brackets / Stops + Rubber Liner',
    spec: '24 × 28 × 5 mm MS L-Stops (4×) + EPDM Chemical-Resistant Liner Pads',
    thicknessMm: '5 mm steel + 3 mm rubber',
    qty: 4,
    location: 'Bolted on flat tank platform perimeter locating Tanks A & B cleanly',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-07',
    partName: 'Stainless Steel Retaining Straps',
    spec: '18 × 1.2 mm SS304 Strap Clamps with EPDM Rubber Backing',
    thicknessMm: '1.2 mm SS',
    qty: 2,
    location: 'Clamps Tank A & Tank B solidly onto Assembly B stops',
    status: 'PROVISIONAL',
  },
  {
    itemNo: 'PF-08',
    partName: 'Unchanged HG-KNS23 Servo Motor Mounting Plate',
    spec: '100 × 100 mm Machined MS/Steel Plate (Ø50 pilot, 4 × Ø5.8 mm on Ø70 PCD)',
    thicknessMm: '6 mm',
    qty: 1,
    location: 'Permanent unchanged overhead mixer portal on Assembly A (Y = 843 mm)',
    status: 'PROVISIONAL',
  },
];

export const ASSEMBLY_SEQUENCE_STEPS = [
  '1. Position Compact Lower Main Chassis (Assembly A: 640 mm MS frame, 730 mm overall w/ conveyor) on floor/benchtop and level all 6 rubber feet. Mixing vessel, 1× load cell, untouched HG-KNS23 servo, conveyor & compact 300×260×860 cabinet remain permanently mounted.',
  '2. Verify all 4 horizontal flange pads at Y = 920 mm atop the mixing bay columns are clean with Ø8 locating pins intact.',
  '3. Lower Upper Detachable Structure (Assembly B — centered 4-post MS frame with flat platform & front-mounted NC solenoid valves) onto the 4 locating pins cleanly clearing the HG-KNS23 encoder cap below.',
  '4. Install and tighten all 16 × M8 bolts, washers, and nuts across the 4 Y = 920 mm flanges.',
  '5. Strap empty HDPE Tanks A & B onto the rubber-lined flat 295×275×4 mm platform between the 4 simple L-stops and lock both SS304 bands.',
  '6. Connect short straight vertical gravity tubes from Tank A/B front bulkheads → Solenoid Valves A/B (Z = -68 mm) → Mixing Vessel Lid Ports A/B (Z = -70 mm) maintaining flexible slack so zero pipe force bypasses the 1× load cell.',
  '7. Route solenoid valve 24 V DC quick-plugs along the rear frame duct (Z = -195 mm), physically separated from the front liquid lines, into the compact electrical cabinet.',
];

export const PRELIMINARY_FABRICATION_CHECKLIST = [
  { category: 'Interference Check', item: 'Verified 42 mm gap above HG-KNS23 encoder cap (953 → 995 mm platform) & ≥7.5 mm front clearance past Y=834 servo support rail', status: 'Verified CAD Clearance' },
  { category: 'Compact Cabinet', item: 'Verified FX5U (150×90×83), GS2107 HMI (206×155×50), MR-JET-20G (40×196×205 w/ ≥92 mm clearance), Safety Relay & 63×60 block inside 300×260×860 mm enclosure', status: 'Verified Envelope' },
  { category: 'Structural Math', item: 'Verify 30×30×2 mm SHS load & center-of-gravity stability w/ elevated 4–5 kg filled tanks at Y = 1002 mm (calculations NOT yet performed)', status: 'Not Yet Performed' },
  { category: 'Gravity Valves', item: 'Select & bench-test 24 V DC NC direct-acting zero-differential solenoid valves for low-head gravity flow + closing overshoot', status: 'Pending Selection' },
  { category: 'Load Cell', item: 'Select 1× single-point load cell capacity, calibrate HX711 + verify flexible gravity drop tubes exert zero shunt force', status: 'Pending Selection' },
  { category: 'Enclosure Thermal', item: 'Verify natural/fan thermal dissipation for MR-JET-20G (200 W) inside reduced 300×260×860 mm cabinet volume', status: 'Pending Bench Test' },
];

export const STRUCTURAL_DESIGN_ASSUMPTIONS = [
  `Centered Two-Piece Refinement: Relocating Tanks A & B to X = -122 / +22 mm directly over the mixing vessel (X = -50 mm) removes the entire left tank bay, reducing overall width from 970 mm to ${MACHINE_ENVELOPE.actualLengthMm} mm (-240 mm) and MS chassis length to ${MACHINE_ENVELOPE.msFrameLengthMm} mm (-330 mm).`,
  `Servo & Mixing Preservation: Mitsubishi HG-KNS23 servo motor ([-50, 846, -135] mm), 100×100×6 plate, flexible coupling, bearing, Ø8 shaft, impeller, mixing vessel, 1× load cell & conveyor remain 100% unchanged.`,
  `Compact Electrical Enclosure: Cabinet shrunk from 360×310×960 mm to ${MACHINE_ENVELOPE.cabinetEnvelopeMm.width}×${MACHINE_ENVELOPE.cabinetEnvelopeMm.depth}×${MACHINE_ENVELOPE.cabinetEnvelopeMm.height} mm (-37% volume) by retaining essential automation/safety/sensor hardware and replacing the unvalidated provisional MXF100 slot with a dedicated Safety Relay.`,
  'Structural Calculations Notice: Elevated liquid tank load (~4–5 kg @ Y = 1002 mm), 30×30×2 mm SHS tubes, 4–5 mm plates, and M8 fasteners are preliminary design proposals. Structural stress, tipping margin, weld, and deflection calculations have NOT yet been performed.',
  'Gravity-Fed Valve Caveat: Ordinary pilot solenoid valves fail under ~300–480 mm static tank head; direct-acting zero-differential chemical-compatible NC valves are required and pending physical selection & bench verification.',
];
