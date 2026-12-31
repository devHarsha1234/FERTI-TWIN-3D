export interface ConveyorConfig {
  lengthMm: number; // Provisional: 500 mm
  beltWidthMm: number; // Provisional: 120 mm
  rollerDiameterMm: number; // Provisional: 40 mm
  deckHeightMm: number; // Provisional: 180 mm (floor to top belt surface)
  motorRpm: number; // Provisional configurable fixed-speed geared motor RPM
  drivingPulleyTeeth: number; // Driving timing pulley tooth count
  drivenPulleyTeeth: number; // Driven roller timing pulley tooth count
  bottleDiameterMm: number; // Provisional reusable bottle OD
  bottleHeightMm: number; // Provisional reusable bottle height
  sensorDetectionRangeMm: number; // ± radial detection window around optical face
  infeedSensorOffsetMm: number; // Relative to belt center (mm)
  fillingSensorOffsetMm: number; // Aligned with nozzle centerline relative to belt center (mm)
  outfeedSensorOffsetMm: number; // Outfeed detection relative to belt center (mm)
}

export interface TankConfig {
  capacityLiters: number; // Nominal capacity (~2.0 L default, configurable)
  diameterMm: number; // Nominal outer diameter (mm)
  heightMm: number; // Nominal body height (mm)
  material: string;
}

export interface MachineEnvelopeSpec {
  targetLengthMm: number;
  targetWidthMm: number;
  targetHeightMm: number;
  absoluteMaxHeightMm: number;
  actualLengthMm: number;
  actualWidthMm: number;
  actualHeightMm: number;
  lowerChassisHeightMm: number;
  upperFrameHeightMm: number;
  msFrameLengthMm: number;
  cabinetEnvelopeMm: { width: number; depth: number; height: number };
}

export const MACHINE_ENVELOPE: MachineEnvelopeSpec = {
  targetLengthMm: 760, // Reduced overall width target after removing left tank tower
  targetWidthMm: 575,
  targetHeightMm: 1219,
  absoluteMaxHeightMm: 1219, // 4 ft absolute max ceiling (1219.2 mm)
  actualLengthMm: 730, // Overall width (fixed 500 mm conveyor X=-312 to +210 tray X=+418 mm; down from 970 mm)
  actualWidthMm: 560, // Rear MS rail Z = -290 .. Front conveyor timing housing Z = +270 mm (down from 575 mm)
  actualHeightMm: 1202, // Tank caps top Y = 1202 mm (<= 1219 mm); Lower Chassis top = 1125 mm
  lowerChassisHeightMm: 1125, // Assembly A stays intact <= 1125 mm
  upperFrameHeightMm: 80, // Assembly B upper 4-post detachable frame (Y = 920..1000 mm; 282 mm tall w/ tanks)
  msFrameLengthMm: 640, // Welded MS frame rails alone (X = -215..+425 mm; 330 mm shorter than prior 970 mm chassis)
  cabinetEnvelopeMm: { width: 300, depth: 260, height: 860 }, // Reduced from 360 x 310 x 960 mm
};

export const MS_FRAME_SPEC = {
  material: 'Mild Steel (MS) 30 × 30 × 2 mm SHS — Anti-Corrosion Primer + Dark Powder Coat',
  tubeSectionMm: { width: 30, depth: 30, wallThickness: 2 },
  connectionPlateThicknessMm: { min: 4, max: 5, nominalFlange: 5, tankPlatform: 4, gusset: 4 },
  fastenerStandard: 'M8 Hex Head Bolt + Flat & Spring Lock Washer + Nut (preliminary)',
  separationPlaneYMm: 920,
  tankPlatformYMm: 995,
  connectionCoordsMm: [
    [-200, 920, -275],
    [-200, 920, 5],
    [90, 920, -275],
    [90, 920, 5],
  ] as [number, number, number][],
  longestIndividualMemberMm: 1030, // Right electrical bay vertical column (Y = 70..1100 mm)
};

export const DEFAULT_TANK_CONFIG: TankConfig = {
  capacityLiters: 2.0,
  diameterMm: 122, // Low-profile ~2 L chemical HDPE drum fitting cleanly above HG-KNS23 under 1219 mm
  heightMm: 180,
  material: 'Chemically Compatible HDPE (Translucent)',
};

export const DEFAULT_CONVEYOR_CONFIG: ConveyorConfig = {
  lengthMm: 500,
  beltWidthMm: 120,
  rollerDiameterMm: 40,
  deckHeightMm: 180,
  motorRpm: 54,
  drivingPulleyTeeth: 18,
  drivenPulleyTeeth: 24,
  bottleDiameterMm: 67,
  bottleHeightMm: 138,
  sensorDetectionRangeMm: 24,
  infeedSensorOffsetMm: -135,
  fillingSensorOffsetMm: 0,
  outfeedSensorOffsetMm: 155,
};

export const MIXER_SERVO_SPEC = {
  motorModel: 'HG-KNS23', // Standard without brake (NOT HG-KNS23B)
  driveModel: 'MR-JET-20G',
  ratedPowerW: 200,
  ratedVoltageV: 200,
  ratedSpeedRpm: 3000,
  maxSpeedRpm: 6000,
  ratedTorqueNm: 0.637,
  maxTorqueNm: 1.9,
  encoderResolution: '22-bit absolute',
  encoderCableLengthM: 2,
  minOperatingSpeedRpm: 50,
  maxOperatingSpeedRpm: 400,
  defaultOperatingSpeedRpm: 200,
  transmissionRatio: '1:1 Direct Drive',
  communication: 'CC-Link IE Field Network Basic',
  motorBodyMm: {
    width: 70,
    heightProfile: 81,
    housingSquare: 60,
    lengthBodyNoBrake: 106.6,
    pilotDia: 50,
    pilotDepth: 5,
    holeCount: 4,
    holeDia: 5.8,
    holePcd: 70,
    shaftDia: 14,
    shaftLen: 30,
  },
  driveBodyMm: { width: 40, height: 196, depth: 205, topBottomWiringClearanceMm: 70 },
  hmiBodyMm: { width: 206, height: 155, depth: 50, cutoutWidth: 191, cutoutHeight: 137 },
  plcBodyMm: { width: 150, height: 90, depth: 83 },
  servoJunctionBlockMm: { width: 63, height: 60, depth: 48 },
  mountingPlateMm: { length: 100, width: 100, thickness: 6 },
  couplingProposedMm: { motorBore: 14, shaftBore: 8, od: 32, length: 40 },
  mixingShaft: { material: 'SS316', diameterMm: 8 },
  impellerProposed: { diameterMm: 40, blades: 4, inclinationDeg: 45, material: 'SS316' },
};

// Single source of truth world coordinates (meters)
export const MACHINE_LAYOUT = {
  // Mixing vessel, 1x Load Cell & HG-KNS23 Servo remain UNCHANGED & permanently on Lower Main Chassis A
  mixingX: -0.050,
  mixingZ: -0.135,
  // Horizontal separation plane directly above fixed mixing bay (X = -200..+90 mm)
  separationPlaneY: 0.920,
  // Flat rectangular MS tank platform inside Upper Detachable Assembly B (42 mm clear above HG-KNS23 cap)
  tankPlatformY: 0.995,
  tanksBaseY: 1.002,
  // Tanks centered symmetrically around mixingX = -0.050 ((-0.122 + 0.022)/2 = -0.050)
  tankAX: -0.122,
  tankBX: 0.022,
  tanksZ: -0.135,
  // Accessible front-of-rail gravity-fed NC Solenoid Valves clear of motor plate & servo rail
  valveY: 0.912,
  valveAX: -0.112,
  valveBX: 0.012,
  valveZ: -0.068,
  // Compact Dry Electrical Cabinet (300 W x 260 D x 860 H mm) on Right side of Lower Chassis A
  cabinetX: 0.250,
  cabinetZ: -0.140,
  // Conveyor Assembly & Nozzle remain UNCHANGED on Lower Main Chassis A
  conveyorCenterX: -0.050,
  conveyorZ: 0.195,
  nozzleX: -0.050,
  nozzleZ: 0.195,
  collectionTrayX: 0.315,
};
