import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSimulation,
  computeTelemetrySnapshot,
  createInitialSimulationState,
  DEFAULT_RECIPE,
  jumpSimulationToStage,
  pauseSimulation,
  resetSimulation,
  startSimulation,
  stepNextStage,
} from '../src/utils/simulationEngine.ts';
import { calculateMixtureColor } from '../src/utils/liquidColorMixing.ts';
import { PROCESS_STAGES } from '../src/data/processStages.ts';
import {
  DEFAULT_CONVEYOR_CONFIG,
  DEFAULT_TANK_CONFIG,
  MACHINE_ENVELOPE,
  MIXER_SERVO_SPEC,
  MS_FRAME_SPEC,
} from '../src/config/machineConfig.ts';
import {
  DIMENSION_SCHEDULES_SUMMARY,
  FRAME_CUT_LIST,
  PLATE_AND_FASTENER_SCHEDULE,
  PRELIMINARY_FABRICATION_CHECKLIST,
} from '../src/data/structuralModules.ts';
import {
  computeConveyorKinematics,
  isBottleWithinSensorRange,
} from '../src/utils/conveyorKinematics.ts';

test('initial IDLE state starts clean with empty tank, safe gate, and stopped conveyor', () => {
  const initial = createInitialSimulationState();
  const t = computeTelemetrySnapshot(initial);

  assert.equal(t.phase, 'idle');
  assert.equal(t.machineStatus, 'READY');
  assert.equal(t.targetBatchMassG, 500);
  assert.equal(t.targetMassAG, 300);
  assert.equal(t.plannedTargetMassBG, 200);
  assert.equal(t.configuredRatioLabel, '3:2');
  assert.equal(t.vesselWeightG, 0);
  assert.equal(t.vesselLevel, 0);
  assert.equal(t.activeContainerFill, 0);
  assert.equal(t.completedContainers.length, 0);
  assert.equal(t.pumpAActive, false);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.mixerActive, false);
  assert.equal(t.solenoidOpen, false);
  assert.equal(t.conveyorRunning, false);
  assert.equal(t.gateExtendedSensor, true);
});

test('full 3:2 mass-based KNO3+MKP sequence completes with pneumatic gating & consistent green fill', () => {
  const expectedMix = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 300 },
    { color: '#FACC15', volumeMl: 200 }
  ).hex;

  let sim = startSimulation(createInitialSimulationState());
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'fill-a');

  // Stage 2: FILL A midpoint -> Gravity Dosing Valve A open, no dosing pumps, Tank A dropping, Blue liquid
  for (let i = 0; i < 21; i++) sim = advanceSimulation(sim, 0.1);
  let t = computeTelemetrySnapshot(sim);
  assert.equal(t.stage.id, 'fill-a');
  assert.equal(t.pumpAActive, false);
  assert.equal(t.dosingValveAOpen, true);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.vesselUnifiedColor, '#2563EB');
  assert.ok(t.actualMassAG > 120 && t.actualMassAG < 180);

  // Advance into FILL B: Liquid A stays intact beneath Liquid B; PLC calculates Target B = 200 g
  while (PROCESS_STAGES[sim.stageIndex].id === 'fill-a') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'fill-b');
  for (let i = 0; i < 21; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.dosingValveBOpen, true);
  assert.equal(t.plcCalculatedTargetBG, 200);
  assert.equal(t.isSeparatedIngredients, true);
  assert.ok(t.vesselLayerALevel > 0.2, 'KNO3 layer must remain intact beneath MKP');
  assert.ok(t.vesselLayerBLevel > 0.05, 'MKP layer must accumulate on top');

  // Advance into MIX + HEAT: Agitator & heater operate, EC trend populates, liquid blends smoothly
  while (PROCESS_STAGES[sim.stageIndex].id === 'fill-b') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'mix-heat');
  for (let i = 0; i < 28; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.mixerActive, true);
  assert.equal(t.heaterActive, false); // No physical heater included per finalized mechanical design
  assert.ok(t.rpm > 100);
  assert.ok(t.ecTrend.length >= 3);
  assert.ok(t.vesselMixBlend > 0.3 && t.vesselMixBlend < 0.9);

  // Advance to DISCHARGE: uniform mixture ready, valve still waits for bottle gate lock
  while (PROCESS_STAGES[sim.stageIndex].id === 'mix-heat') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'discharge');
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.isSeparatedIngredients, false);
  assert.equal(t.vesselUnifiedColor, expectedMix);
  assert.equal(t.vesselWeightG, 500);
  assert.equal(t.solenoidOpen, false);

  // Advance into CONVEY: during fill sub-window (p ~ 0.45), gate is extended, PE active, valve open
  while (PROCESS_STAGES[sim.stageIndex].id === 'discharge') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'convey');
  for (let i = 0; i < 34; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.gateExtendedSensor, true);
  assert.equal(t.fillingStationDetected, true);
  assert.equal(t.solenoidOpen, true);
  assert.equal(t.conveyorContactorEngaged, false);
  assert.equal(t.dischargeLiquidColor, expectedMix);
  assert.equal(t.activeContainerColor, expectedMix);
  assert.ok(t.activeContainerFill > 0.2);

  // Complete cycle
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.phase, 'complete');
  assert.equal(t.machineStatus, 'CYCLE COMPLETE');
  assert.equal(t.solenoidOpen, false);
  assert.equal(t.conveyorRunning, false);
  assert.equal(t.completedContainers.length, 1);
  assert.equal(t.completedContainers[0].color, expectedMix);
});

test('PLC compensates Target B proportionally during slow-dosing-a anomaly and raises DT alert', () => {
  let sim = createInitialSimulationState(undefined, 'slow-dosing-a');
  sim = jumpSimulationToStage(sim, 1); // FILL B
  const t = computeTelemetrySnapshot(sim);
  // In slow-dosing-a, actual A = 300 * 0.92 = 276.0 g, so PLC B target = 276 * (2/3) = 184.0 g
  assert.equal(t.postFillAWeightG, 276);
  assert.equal(t.plcCalculatedTargetBG, 184);
  assert.equal(t.intelligence.dosingStatus, 'ABNORMAL DOSING RATE');
  assert.ok(t.intelligence.activeAlarms.length >= 1);
});

test('pausing stops all active dosing valves, agitator, heater, valve, and conveyor contactor', () => {
  let sim = startSimulation(createInitialSimulationState());
  for (let i = 0; i < 15; i++) sim = advanceSimulation(sim, 0.1);
  const running = computeTelemetrySnapshot(sim);
  assert.equal(running.dosingValveAOpen, true);
  assert.equal(running.pumpAActive, false);

  sim = pauseSimulation(sim);
  const paused = computeTelemetrySnapshot(sim);
  assert.equal(paused.machineStatus, 'PAUSED');
  assert.equal(paused.pumpAActive, false);
  assert.equal(paused.dosingValveAOpen, false);
  assert.equal(paused.dosingValveBOpen, false);
  assert.equal(paused.mixerActive, false);
  assert.equal(paused.heaterActive, false);
  assert.equal(paused.solenoidOpen, false);
  assert.equal(paused.conveyorContactorEngaged, false);
  assert.equal(paused.vesselWeightG, running.vesselWeightG);
});

test('consecutive cycles preserve previous output containers and reset restores clean IDLE', () => {
  let sim = startSimulation(createInitialSimulationState());
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(sim.completedContainers.length, 1);

  sim = {
    ...sim,
    recipe: { ...sim.recipe, ratioA: 1, ratioB: 4 },
  };
  sim = startSimulation(sim);
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(sim.completedContainers.length, 2);
  assert.notEqual(sim.completedContainers[0].color, sim.completedContainers[1].color);

  sim = resetSimulation(sim);
  const resetSnap = computeTelemetrySnapshot(sim);
  assert.equal(resetSnap.phase, 'idle');
  assert.equal(resetSnap.completedContainers.length, 0);
  assert.equal(resetSnap.vesselWeightG, 0);
});

test('ec-non-uniformity and temp-deviation scenarios flag correct Digital Twin alerts', () => {
  const nonUniform = computeTelemetrySnapshot(
    jumpSimulationToStage(createInitialSimulationState(undefined, 'ec-non-uniformity'), 2)
  );
  assert.equal(nonUniform.intelligence.uniformityStatus, 'NON-UNIFORMITY ALERT');
  assert.equal(nonUniform.mixingEndpointStatus, 'NON-UNIFORM');

  const overTemp = computeTelemetrySnapshot(
    jumpSimulationToStage(createInitialSimulationState(undefined, 'temp-deviation'), 2)
  );
  assert.equal(overTemp.intelligence.thermalStatus, 'LIMIT DEVIATION');
  assert.equal(overTemp.heaterActive, false);

  const stepped = stepNextStage(createInitialSimulationState());
  assert.equal(stepped.phase, 'active');
  assert.equal(stepped.stageIndex, 0);
});

test('dosing pause & settling captures stable weight before Target B; mixing marks live load cell vibration-affected', () => {
  // Check settling window in FILL A (p = 0.82 -> gravity valve closes while fluid settles)
  let sim = startSimulation(createInitialSimulationState());
  sim = { ...sim, stageIndex: 0, stageProgress: 0.82 };
  let t = computeTelemetrySnapshot(sim);
  assert.equal(t.pumpAActive, false);
  assert.equal(t.dosingValveAOpen, false, 'Gravity Dosing Valve A must close during settling window');
  assert.equal(t.isDosingSettling, true);
  assert.equal(t.weightStabilityState, 'SETTLING');
  assert.equal(t.actualMassAG, 300);

  // Late FILL A settling (p = 0.94 -> STABLE CAPTURED)
  sim = { ...sim, stageProgress: 0.94 };
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.weightStabilityState, 'STABLE CAPTURED');
  assert.equal(t.isWeightAuthoritative, true);
  assert.equal(t.capturedBatchMassG, 300);

  // Active mixing (MIX + MONITOR at p = 0.52) -> load cell flagged vibration-affected & non-authoritative
  sim = { ...sim, stageIndex: 2, stageProgress: 0.52 };
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.weightStabilityState, 'VIBRATION-AFFECTED');
  assert.equal(t.isWeightAuthoritative, false);
  assert.equal(t.capturedBatchMassG, 500);
});

test('compact machine envelope reduces overall width to 730 mm and shrinks cabinet while staying <= 1219.2 mm limit', () => {
  assert.equal(MACHINE_ENVELOPE.targetLengthMm, 760);
  assert.equal(MACHINE_ENVELOPE.targetWidthMm, 575);
  assert.equal(MACHINE_ENVELOPE.targetHeightMm, 1219);
  assert.equal(MACHINE_ENVELOPE.absoluteMaxHeightMm, 1219);
  assert.equal(MACHINE_ENVELOPE.msFrameLengthMm, 640);
  assert.deepEqual(MACHINE_ENVELOPE.cabinetEnvelopeMm, { width: 300, depth: 260, height: 860 });
  assert.ok(MACHINE_ENVELOPE.actualLengthMm <= MACHINE_ENVELOPE.targetLengthMm);
  assert.ok(MACHINE_ENVELOPE.actualWidthMm <= MACHINE_ENVELOPE.targetWidthMm);
  assert.ok(MACHINE_ENVELOPE.lowerChassisHeightMm <= 1150);
  assert.ok(MACHINE_ENVELOPE.actualHeightMm <= MACHINE_ENVELOPE.targetHeightMm);
  assert.ok(MACHINE_ENVELOPE.actualHeightMm <= 1219.2);
});

test('500 mm laboratory conveyor pulley kinematics and sensor detection range calculate accurately', () => {
  const kin = computeConveyorKinematics(DEFAULT_CONVEYOR_CONFIG);
  assert.equal(DEFAULT_CONVEYOR_CONFIG.lengthMm, 500);
  assert.equal(DEFAULT_CONVEYOR_CONFIG.beltWidthMm, 120);
  assert.equal(DEFAULT_CONVEYOR_CONFIG.rollerDiameterMm, 40);
  assert.equal(DEFAULT_CONVEYOR_CONFIG.deckHeightMm, 180);

  // 54 RPM * (18 / 24) = 40.5 roller RPM
  assert.equal(kin.rollerRpm, 40.5);
  // Velocity = pi * 0.040 * 40.5 / 60 = 0.0848 m/s
  assert.ok(Math.abs(kin.beltVelocityMps - 0.0848) < 0.001);

  assert.equal(isBottleWithinSensorRange(0, 0, 24), true);
  assert.equal(isBottleWithinSensorRange(24, 0, 24), true);
  assert.equal(isBottleWithinSensorRange(25, 0, 24), false);
});

test('HG-KNS23 & MR-JET-20G direct 1:1 servo mixer supports configurable 50–400 RPM (default 200 RPM)', () => {
  assert.equal(MIXER_SERVO_SPEC.motorModel, 'HG-KNS23');
  assert.equal(MIXER_SERVO_SPEC.motorBodyMm.lengthBodyNoBrake, 106.6);
  assert.equal(MIXER_SERVO_SPEC.driveModel, 'MR-JET-20G');
  assert.equal(MIXER_SERVO_SPEC.communication, 'CC-Link IE Field Network Basic');
  assert.equal(MIXER_SERVO_SPEC.transmissionRatio, '1:1 Direct Drive');
  assert.equal(MIXER_SERVO_SPEC.defaultOperatingSpeedRpm, 200);
  assert.equal(DEFAULT_RECIPE.mixerSpeedRpm, 200);

  const runMixAt = (targetRpm: number) =>
    computeTelemetrySnapshot({
      ...startSimulation(createInitialSimulationState({ ...DEFAULT_RECIPE, mixerSpeedRpm: targetRpm })),
      stageIndex: 2,
      stageProgress: 0.6,
    });

  const lowClamp = runMixAt(10);
  assert.equal(lowClamp.rpm, 50);

  const highClamp = runMixAt(900);
  assert.equal(highClamp.rpm, 400);

  const mixSnap = runMixAt(320);
  assert.equal(mixSnap.mixerActive, true);
  assert.equal(mixSnap.rpm, 320);
  assert.equal(mixSnap.servoDriveReady, true);
  assert.equal(mixSnap.servoCommLink, 'CC-Link IE Field Basic');
  assert.ok(mixSnap.servoTorquePct > 0);
});

test('portable modular MS frame, single load cell, Ø40 45° impeller, 63x60 servo block & configurable tank dims', () => {
  assert.equal(MS_FRAME_SPEC.tubeSectionMm.width, 30);
  assert.equal(MS_FRAME_SPEC.tubeSectionMm.depth, 30);
  assert.equal(MS_FRAME_SPEC.tubeSectionMm.wallThickness, 2);
  assert.equal(MIXER_SERVO_SPEC.impellerProposed.diameterMm, 40);
  assert.equal(MIXER_SERVO_SPEC.impellerProposed.blades, 4);
  assert.equal(MIXER_SERVO_SPEC.impellerProposed.inclinationDeg, 45);
  assert.equal(MIXER_SERVO_SPEC.servoJunctionBlockMm.width, 63);
  assert.equal(MIXER_SERVO_SPEC.servoJunctionBlockMm.height, 60);
  assert.equal(MIXER_SERVO_SPEC.driveBodyMm.topBottomWiringClearanceMm, 70);

  assert.equal(DIMENSION_SCHEDULES_SUMMARY.length, 6);
  assert.equal(MS_FRAME_SPEC.longestIndividualMemberMm, 1030);
  assert.ok(FRAME_CUT_LIST.length >= 11);
  assert.ok(PLATE_AND_FASTENER_SCHEDULE.some((p) => p.itemNo === 'PF-01' && p.partName.includes('Horizontal Separation')));
  assert.ok(PLATE_AND_FASTENER_SCHEDULE.some((p) => p.itemNo === 'PF-02' && p.partName.includes('Pin')));
  assert.ok(PRELIMINARY_FABRICATION_CHECKLIST.some((c) => c.category === 'Structural Math' && c.status === 'Not Yet Performed'));

  // Configurable tank capacity scales tank drawdown proportionally
  const stdCap = computeTelemetrySnapshot(
    jumpSimulationToStage(createInitialSimulationState(), 2),
    DEFAULT_CONVEYOR_CONFIG,
    DEFAULT_TANK_CONFIG
  );
  const largerCap = computeTelemetrySnapshot(
    jumpSimulationToStage(createInitialSimulationState(), 2),
    DEFAULT_CONVEYOR_CONFIG,
    { ...DEFAULT_TANK_CONFIG, capacityLiters: 3.0 }
  );
  assert.ok(largerCap.tankALevel > stdCap.tankALevel);
});
