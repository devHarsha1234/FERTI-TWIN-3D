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

export interface MachineEnvelopeSpec {
  targetLengthMm: number;
  targetWidthMm: number;
  targetHeightMm: number;
  absoluteMaxHeightMm: number;
  actualLengthMm: number;
  actualWidthMm: number;
  actualHeightMm: number;
}

export const MACHINE_ENVELOPE: MachineEnvelopeSpec = {
  targetLengthMm: 1000,
  targetWidthMm: 600,
  targetHeightMm: 1150,
  absoluteMaxHeightMm: 1219.2, // 4 ft hard height limit
  actualLengthMm: 970, // Left skid X=-485 to Right skid X=+485 mm (conveyor + tray stay within bounds)
  actualWidthMm: 575, // Rear column Z=-290 to Front conveyor bracket Z=+285 mm
  actualHeightMm: 1125, // Top of frame caps / conduit <= 1125 mm (< 1150 mm target & 1219.2 mm max)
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
  minOperatingSpeedRpm: 50,
  maxOperatingSpeedRpm: 400,
  defaultOperatingSpeedRpm: 200,
  transmissionRatio: '1:1 Direct Drive',
  communication: 'CC-Link IE Field Network Basic',
  motorBodyMm: { width: 60, heightProfile: 77.1, lengthBodyNoBrake: 106.6, pilotDia: 50, pilotDepth: 5, holePcd: 70, shaftDia: 14, shaftLen: 30 },
  driveBodyMm: { width: 40, height: 196, depth: 205 },
  mountingPlateMm: { length: 100, width: 100, thickness: 6 },
  couplingProposedMm: { motorBore: 14, shaftBore: 8, od: 32, length: 40 },
  mixingShaft: { material: 'SS316', diameterMm: 8 },
};

// Shared world placement coordinates (meters) inside 1000 x 600 x 1150 mm envelope
export const MACHINE_LAYOUT = {
  // Mixing bay & nozzle center (X = -50 mm) aligns directly over conveyor center!
  mixingX: -0.05,
  mixingZ: -0.135,
  tankAX: -0.405,
  tankBX: -0.265,
  tanksZ: -0.135,
  cabinetX: 0.285, // Spans X = +0.105 to +0.465 (width 360 mm inside columns +0.095..+0.475)
  cabinetZ: -0.135,
  conveyorCenterX: -0.05, // Belt X = -0.300 .. +0.200 (500 mm) centered directly under nozzle X=-0.050
  conveyorZ: 0.195, // Belt center Z = +195 mm (Z = +135..+255 belt, brackets max +282 mm <= 300 mm!)
  nozzleX: -0.05,
  nozzleZ: 0.195,
  collectionTrayX: 0.315, // Compact 210 mm tray X = +0.210 .. +0.420 immediately after belt exit
};
