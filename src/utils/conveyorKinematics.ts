import { type ConveyorConfig, DEFAULT_CONVEYOR_CONFIG } from '../config/machineConfig.ts';

export interface ConveyorKinematics {
  rollerRpm: number;
  rollerCircumferenceM: number;
  beltVelocityMps: number;
  motorAngularVelRadS: number;
  rollerAngularVelRadS: number;
  pulleyRatio: number;
  usableFlatBeltMm: number;
  maxBottlesOnBeltOnly: number;
  totalStagedContainersWithTray: number;
}

export function computeConveyorKinematics(
  cfg: ConveyorConfig = DEFAULT_CONVEYOR_CONFIG
): ConveyorKinematics {
  const safeDriving = Math.max(8, cfg.drivingPulleyTeeth);
  const safeDriven = Math.max(8, cfg.drivenPulleyTeeth);
  const pulleyRatio = safeDriving / safeDriven;
  const rollerRpm = cfg.motorRpm * pulleyRatio;
  const rollerDiameterM = Math.max(0.015, cfg.rollerDiameterMm / 1000);
  const rollerCircumferenceM = Math.PI * rollerDiameterM;
  const beltVelocityMps = (rollerCircumferenceM * rollerRpm) / 60;
  const motorAngularVelRadS = (cfg.motorRpm * 2 * Math.PI) / 60;
  const rollerAngularVelRadS = (rollerRpm * 2 * Math.PI) / 60;

  // Flat top span leaves end drum radii clear
  const usableFlatBeltMm = Math.max(100, cfg.lengthMm - cfg.rollerDiameterMm);
  const minPitchMm = cfg.bottleDiameterMm + 16; // +16 mm gap for sensor & stopper gate clearance
  const maxBottlesOnBeltOnly = Math.max(1, Math.floor(usableFlatBeltMm / minPitchMm));

  return {
    rollerRpm: Number(rollerRpm.toFixed(2)),
    rollerCircumferenceM: Number(rollerCircumferenceM.toFixed(4)),
    beltVelocityMps: Number(beltVelocityMps.toFixed(4)),
    motorAngularVelRadS: Number(motorAngularVelRadS.toFixed(3)),
    rollerAngularVelRadS: Number(rollerAngularVelRadS.toFixed(3)),
    pulleyRatio: Number(pulleyRatio.toFixed(3)),
    usableFlatBeltMm,
    maxBottlesOnBeltOnly,
    totalStagedContainersWithTray: 6, // Belt bottles + downstream stainless collection tray
  };
}

export function isBottleWithinSensorRange(
  bottleLocalXMm: number,
  sensorLocalXMm: number,
  detectionRangeMm: number
): boolean {
  return Math.abs(bottleLocalXMm - sensorLocalXMm) <= detectionRangeMm;
}
