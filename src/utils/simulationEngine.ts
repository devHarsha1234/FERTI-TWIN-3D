import { PROCESS_STAGES, type ProcessStageSpec } from '../data/processStages.ts';
import {
  DEFAULT_CONVEYOR_CONFIG,
  DEFAULT_TANK_CONFIG,
  MACHINE_LAYOUT,
  type ConveyorConfig,
  type TankConfig,
} from '../config/machineConfig.ts';
import {
  computeConveyorKinematics,
  isBottleWithinSensorRange,
  type ConveyorKinematics,
} from './conveyorKinematics.ts';
import {
  calculateMixtureColor,
  DEFAULT_INGREDIENT_A_COLOR,
  DEFAULT_INGREDIENT_B_COLOR,
  interpolateOpticalLiquidColor,
  normalizeHexColor,
} from './liquidColorMixing.ts';

export type SimulationPhase = 'idle' | 'active' | 'complete';

export type AnomalyScenarioId =
  | 'normal'
  | 'slow-dosing-a'
  | 'ec-non-uniformity'
  | 'temp-deviation';

export interface BatchRecipe {
  colorA: string; // Visualization color only (Liquid A: KNO3)
  colorB: string; // Visualization color only (Liquid B: MKP)
  targetBatchMassG: number; // Configurable mass setpoint (default 500 g)
  ratioA: number; // Mass ratio part A (default 3)
  ratioB: number; // Mass ratio part B (default 2)
  mixerSpeedRpm: number; // HG-KNS23 direct 1:1 target speed (50-400 RPM, default 200 RPM)
  heatingEnabled: boolean; // Optional heating arrangement
  tempLowLimitC: number; // Configured illustrative lower limit
  tempHighLimitC: number; // Configured illustrative upper limit
}

export interface CompletedContainerRecord {
  batchNumber: number;
  color: string;
  fillRatio: number;
  estimatedMassG: number;
}

export interface EcTrendSample {
  progressPct: number;
  upperEc: number;
  lowerEc: number;
}

export interface DigitalTwinIntelligence {
  scenario: AnomalyScenarioId;
  predictedCycleTimeSec: number;
  elapsedTimeSec: number;
  dosingStatus: 'NOMINAL' | 'ABNORMAL DOSING RATE' | 'WAITING';
  uniformityStatus: 'NOT STARTED' | 'CONVERGING' | 'ENDPOINT MET' | 'NON-UNIFORMITY ALERT';
  thermalStatus: 'WITHIN LIMITS' | 'LIMIT DEVIATION';
  activeAlarms: string[];
  optimizationNotes: string[];
}

export interface SimulationState {
  phase: SimulationPhase;
  stageIndex: number;
  stageProgress: number;
  isPlaying: boolean;
  batchNumber: number;
  recipe: BatchRecipe;
  anomalyScenario: AnomalyScenarioId;
  completedContainers: CompletedContainerRecord[];
}

export interface TelemetrySnapshot {
  phase: SimulationPhase;
  isIdle: boolean;
  isComplete: boolean;
  isPlaying: boolean;
  batchNumber: number;
  batchIdLabel: string;
  stage: ProcessStageSpec;
  stageProgress: number;
  // Gravimetric batch accounting (Mass-based)
  targetBatchMassG: number;
  targetMassAG: number;
  plannedTargetMassBG: number;
  plcCalculatedTargetBG: number;
  actualMassAG: number;
  actualMassBG: number;
  vesselWeightG: number; // Current live tank load-cell net mass (g)
  tareWeightG: number;
  postFillAWeightG: number;
  capturedBatchMassG: number; // Locked settled batch mass prior to vibration-affected mixing
  weightStabilityState:
    | 'IDLE'
    | 'LIVE DOSING'
    | 'SETTLING'
    | 'STABLE CAPTURED'
    | 'VIBRATION-AFFECTED';
  isWeightAuthoritative: boolean;
  isDosingSettling: boolean;
  esp32FaultStatus: 'OK (PROTOTYPE)' | 'PLAUSIBILITY WARNING';
  configuredRatioLabel: string;
  actualRatioLabel: string;
  ratioDeviationPct: number;
  // Analytical & Thermal sensors
  rpm: number;
  temperatureC: number;
  upperConductivity: number;
  lowerConductivity: number;
  conductivityDiff: number;
  ecTrend: EcTrendSample[];
  mixingDurationSec: number;
  mixingEndpointStatus: 'IDLE' | 'MIXING' | 'CONVERGING' | 'ENDPOINT READY' | 'NON-UNIFORM';
  // Machine state
  machineStatus: 'READY' | 'RUNNING SEQUENCE' | 'PAUSED' | 'CYCLE COMPLETE';
  tankALevel: number;
  tankBLevel: number;
  vesselLevel: number;
  // Liquid optical colors
  recipe: BatchRecipe;
  colorA: string;
  colorB: string;
  finalMixtureColor: string;
  vesselLayerALevel: number;
  vesselLayerBLevel: number;
  vesselLayerAColor: string;
  vesselLayerBColor: string;
  vesselMixBlend: number;
  isSeparatedIngredients: boolean;
  vesselUnifiedColor: string;
  streamAActive: boolean;
  streamBActive: boolean;
  dischargeLiquidColor: string;
  // Actuators & Discrete Feedback
  pumpAActive: boolean;
  pumpBActive: boolean;
  dosingValveAOpen: boolean;
  dosingValveBOpen: boolean;
  mixerActive: boolean;
  servoDriveReady: boolean;
  servoTorquePct: number;
  servoCommLink: string;
  heaterActive: boolean;
  solenoidOpen: boolean; // Bottom discharge/filling valve
  conveyorRunning: boolean;
  conveyorContactorEngaged: boolean;
  // Pneumatic Stopper Gate (Replaces Servo)
  pneumaticGateExtendPct: number; // 0 = retracted (clear), 1 = extended (blocking)
  pneumatic52Energized: boolean; // 5/2 valve command
  gateExtendedSensor: boolean; // Reed sensor confirming gate locked
  gateRetractedSensor: boolean; // Reed sensor confirming gate clear
  // Conveyor Photoelectric Sensors, Config & Kinematics
  tankConfig: TankConfig;
  conveyorConfig: ConveyorConfig;
  conveyorKinematics: ConveyorKinematics;
  infeedPresenceDetected: boolean;
  fillingStationDetected: boolean;
  outfeedDetected: boolean;
  activeContainerX: number;
  activeContainerFill: number;
  activeContainerColor: string;
  completedContainers: CompletedContainerRecord[];
  // Digital Twin Intelligence
  intelligence: DigitalTwinIntelligence;
}

export const DEFAULT_RECIPE: BatchRecipe = {
  colorA: DEFAULT_INGREDIENT_A_COLOR, // Visualization color only (KNO3)
  colorB: DEFAULT_INGREDIENT_B_COLOR, // Visualization color only (MKP)
  targetBatchMassG: 500,
  ratioA: 3,
  ratioB: 2,
  mixerSpeedRpm: 200, // HG-KNS23 1:1 direct-drive speed (50-400 RPM, default 200 RPM)
  heatingEnabled: false, // Ambient mixing; NO heater installed per finalized mechanical design
  tempLowLimitC: 20.0,
  tempHighLimitC: 38.0,
};

export const INITIAL_TANK_CAPACITY_G = 2000; // ~2 L nominal per ingredient tank
export const MAX_VESSEL_WORKING_G = 1200;
export const NOMINAL_BOTTLE_DISPENSE_G = 220; // Illustrative single small-bottle dispense (method under validation)
export const BOTTLE_CAPACITY_G = 270;

export function getRecipeMassTargets(recipe: BatchRecipe): {
  targetBatchMassG: number;
  targetMassAG: number;
  targetMassBG: number;
} {
  const total = Math.max(100, Math.min(1200, recipe.targetBatchMassG));
  const rA = Math.max(0, recipe.ratioA);
  const rB = Math.max(0, recipe.ratioB);
  const sum = rA + rB;
  if (sum <= 0) {
    return { targetBatchMassG: total, targetMassAG: total, targetMassBG: 0 };
  }
  const targetMassAG = Number(((total * rA) / sum).toFixed(1));
  const targetMassBG = Number((total - targetMassAG).toFixed(1));
  return { targetBatchMassG: total, targetMassAG, targetMassBG };
}

export function createInitialSimulationState(
  recipe: BatchRecipe = DEFAULT_RECIPE,
  anomalyScenario: AnomalyScenarioId = 'normal'
): SimulationState {
  return {
    phase: 'idle',
    stageIndex: 0,
    stageProgress: 0,
    isPlaying: false,
    batchNumber: 1,
    recipe: {
      ...recipe,
      colorA: normalizeHexColor(recipe.colorA),
      colorB: normalizeHexColor(recipe.colorB),
    },
    anomalyScenario,
    completedContainers: [],
  };
}

function getBottleDispenseTargetG(totalBatchG: number): number {
  if (totalBatchG <= 0) return 0;
  return Math.min(NOMINAL_BOTTLE_DISPENSE_G, totalBatchG);
}

function appendCompletedContainer(
  existing: CompletedContainerRecord[],
  record: CompletedContainerRecord
): CompletedContainerRecord[] {
  const next = [...existing, record];
  return next.length > 4 ? next.slice(next.length - 4) : next;
}

export function startSimulation(state: SimulationState): SimulationState {
  if (state.phase === 'complete') {
    return {
      ...state,
      phase: 'active',
      stageIndex: 0,
      stageProgress: 0,
      isPlaying: true,
      batchNumber: state.batchNumber + 1,
    };
  }
  if (state.phase === 'idle') {
    return {
      ...state,
      phase: 'active',
      stageIndex: 0,
      stageProgress: 0,
      isPlaying: true,
    };
  }
  return { ...state, isPlaying: true };
}

export function pauseSimulation(state: SimulationState): SimulationState {
  return { ...state, isPlaying: false };
}

export function resetSimulation(state: SimulationState): SimulationState {
  return createInitialSimulationState(state.recipe, state.anomalyScenario);
}

export function advanceSimulation(
  state: SimulationState,
  deltaSec: number
): SimulationState {
  if (!state.isPlaying || state.phase !== 'active') return state;

  const currentStage = PROCESS_STAGES[state.stageIndex];
  const dt = Math.max(0, Math.min(deltaSec, 0.1));
  // Slow dosing rate anomaly visibly extends FILL A duration
  const durationMultiplier =
    state.anomalyScenario === 'slow-dosing-a' && currentStage.id === 'fill-a' ? 1.45 : 1;
  const nextProgress = state.stageProgress + dt / (currentStage.durationSec * durationMultiplier);

  if (nextProgress < 1) {
    return { ...state, stageProgress: nextProgress };
  }

  if (state.stageIndex < PROCESS_STAGES.length - 1) {
    return {
      ...state,
      stageIndex: state.stageIndex + 1,
      stageProgress: 0,
    };
  }

  const { targetBatchMassG, targetMassAG, targetMassBG } = getRecipeMassTargets(state.recipe);
  const mix = calculateMixtureColor(
    { color: state.recipe.colorA, volumeMl: targetMassAG },
    { color: state.recipe.colorB, volumeMl: targetMassBG }
  );
  const dispenseG = getBottleDispenseTargetG(targetBatchMassG);
  const fillRatio = dispenseG / BOTTLE_CAPACITY_G;

  return {
    ...state,
    phase: 'complete',
    stageProgress: 1,
    isPlaying: false,
    completedContainers:
      dispenseG > 0
        ? appendCompletedContainer(state.completedContainers, {
            batchNumber: state.batchNumber,
            color: mix.hex,
            fillRatio,
            estimatedMassG: dispenseG,
          })
        : state.completedContainers,
  };
}

export function stepNextStage(state: SimulationState): SimulationState {
  if (state.phase === 'idle') {
    return {
      ...state,
      phase: 'active',
      stageIndex: 0,
      stageProgress: 0.65,
      isPlaying: false,
    };
  }
  if (state.phase === 'complete') {
    return {
      ...state,
      phase: 'active',
      stageIndex: 0,
      stageProgress: 0.65,
      isPlaying: false,
      batchNumber: state.batchNumber + 1,
    };
  }
  if (state.stageIndex < PROCESS_STAGES.length - 1) {
    return {
      ...state,
      stageIndex: state.stageIndex + 1,
      stageProgress: 0.65,
      isPlaying: false,
    };
  }

  const { targetBatchMassG, targetMassAG, targetMassBG } = getRecipeMassTargets(state.recipe);
  const mix = calculateMixtureColor(
    { color: state.recipe.colorA, volumeMl: targetMassAG },
    { color: state.recipe.colorB, volumeMl: targetMassBG }
  );
  const dispenseG = getBottleDispenseTargetG(targetBatchMassG);
  const fillRatio = dispenseG / BOTTLE_CAPACITY_G;

  return {
    ...state,
    phase: 'complete',
    stageProgress: 1,
    isPlaying: false,
    completedContainers:
      dispenseG > 0
        ? appendCompletedContainer(state.completedContainers, {
            batchNumber: state.batchNumber,
            color: mix.hex,
            fillRatio,
            estimatedMassG: dispenseG,
          })
        : state.completedContainers,
  };
}

export function jumpSimulationToStage(
  state: SimulationState,
  targetIndex: number
): SimulationState {
  const clamped = Math.max(0, Math.min(targetIndex, PROCESS_STAGES.length - 1));
  return {
    ...state,
    phase: 'active',
    stageIndex: clamped,
    stageProgress: 0.65,
    isPlaying: false,
  };
}

export function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function computeTelemetrySnapshot(
  state: SimulationState,
  conveyorConfig: ConveyorConfig = DEFAULT_CONVEYOR_CONFIG,
  tankConfig: TankConfig = DEFAULT_TANK_CONFIG
): TelemetrySnapshot {
  const stage = PROCESS_STAGES[state.stageIndex];
  const p = state.phase === 'idle' ? 0 : state.phase === 'complete' ? 1 : state.stageProgress;
  const { recipe, anomalyScenario } = state;
  const conveyorKinematics = computeConveyorKinematics(conveyorConfig);
  const convCenterX = MACHINE_LAYOUT.conveyorCenterX;
  const infeedStartX = convCenterX - Math.max(0.14, (conveyorConfig.lengthMm / 1000) * 0.34);
  const fillTargetX = convCenterX + conveyorConfig.fillingSensorOffsetMm / 1000;
  const outfeedEndX = convCenterX + Math.max(0.24, (conveyorConfig.lengthMm / 1000) * 0.56);

  const { targetBatchMassG, targetMassAG, targetMassBG } = getRecipeMassTargets(recipe);
  // In slow-dosing anomaly, actual A lags slight target deficit while PLC adapts B target proportionally
  const finalActualA =
    anomalyScenario === 'slow-dosing-a' && targetMassAG > 0
      ? Number((targetMassAG * 0.92).toFixed(1))
      : targetMassAG;
  const plcCalculatedTargetBG =
    recipe.ratioA > 0 && finalActualA > 0
      ? Number((finalActualA * (recipe.ratioB / recipe.ratioA)).toFixed(1))
      : targetMassBG;
  const finalActualB = plcCalculatedTargetBG;
  const finalTotalMassG = finalActualA + finalActualB;

  const colorA = normalizeHexColor(recipe.colorA);
  const colorB = normalizeHexColor(recipe.colorB);
  const mixture = calculateMixtureColor(
    { color: colorA, volumeMl: finalActualA },
    { color: colorB, volumeMl: finalActualB }
  );
  const finalMixtureColor = mixture.hex;

  const vesselFullLevel = Math.min(0.88, finalTotalMassG / MAX_VESSEL_WORKING_G);
  const fullLayerALevel = finalTotalMassG > 0 ? vesselFullLevel * (finalActualA / finalTotalMassG) : 0;
  const fullLayerBLevel = finalTotalMassG > 0 ? vesselFullLevel * (finalActualB / finalTotalMassG) : 0;

  const bottleDispenseG = getBottleDispenseTargetG(finalTotalMassG);
  const maxContainerFillRatio = bottleDispenseG / BOTTLE_CAPACITY_G;

  const tankCapG = Math.max(500, tankConfig.capacityLiters * 1000);
  const initialTankA = 0.90;
  const initialTankB = 0.90;
  const drawnTankA = (finalActualA / tankCapG) * 0.85;
  const drawnTankB = (finalActualB / tankCapG) * 0.85;

  let tankALevel = initialTankA;
  let tankBLevel = initialTankB;
  let actualMassAG = 0;
  let actualMassBG = 0;
  let vesselWeightG = 0;
  let capturedBatchMassG = 0;
  let weightStabilityState: TelemetrySnapshot['weightStabilityState'] = 'IDLE';
  let isWeightAuthoritative = true;
  let isDosingSettling = false;
  let rpm = 0;
  let temperatureC = 24.4;
  let cUp = 0.0;
  let cLow = 0.0;
  let mixingDurationSec = 0;

  let vesselLayerALevel = 0;
  let vesselLayerBLevel = 0;
  let vesselMixBlend = 0;

  // Conveyor & Pneumatic Gate initial safe blocking position (Gate extended at filling stop line)
  let pneumaticGateExtendPct = 1;
  let activeContainerX = infeedStartX;
  let activeContainerFill = 0;

  // Build EC time-series samples dynamically across MIX + HEAT progress
  const ecTrend: EcTrendSample[] = [];

  const nonUniformityAnomaly = anomalyScenario === 'ec-non-uniformity';
  const tempDeviationAnomaly = anomalyScenario === 'temp-deviation';

  if (state.phase !== 'idle') {
    switch (stage.id) {
      case 'fill-a': {
        // [0.00..0.78]: Active KNO3 dosing; [0.78..1.00]: Dosing pause, settling & stable capture
        const doseFracA = Math.min(1, p / 0.78);
        isDosingSettling = p >= 0.78;
        weightStabilityState =
          p < 0.78 ? 'LIVE DOSING' : p < 0.90 ? 'SETTLING' : 'STABLE CAPTURED';
        isWeightAuthoritative = p >= 0.90;
        actualMassAG = finalActualA * doseFracA;
        tankALevel = Math.max(0.05, initialTankA - drawnTankA * doseFracA);
        vesselWeightG = actualMassAG;
        capturedBatchMassG = p >= 0.90 ? finalActualA : 0;
        vesselLayerALevel = fullLayerALevel * doseFracA;
        cUp = 0.6 * doseFracA;
        cLow = 0.9 * doseFracA;
        break;
      }
      case 'fill-b': {
        // [0.00..0.78]: Active MKP dosing from settled A; [0.78..1.00]: Dosing pause, settling & stable batch capture
        const doseFracB = Math.min(1, p / 0.78);
        isDosingSettling = p >= 0.78;
        weightStabilityState =
          p < 0.78 ? 'LIVE DOSING' : p < 0.90 ? 'SETTLING' : 'STABLE CAPTURED';
        isWeightAuthoritative = p >= 0.90;
        actualMassAG = finalActualA;
        actualMassBG = finalActualB * doseFracB;
        tankALevel = Math.max(0.05, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.05, initialTankB - drawnTankB * doseFracB);
        vesselWeightG = actualMassAG + actualMassBG;
        capturedBatchMassG = p >= 0.90 ? finalTotalMassG : finalActualA;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel * doseFracB;
        cUp = (finalActualA > 0 ? 1.0 : 0.2) + 0.5 * doseFracB;
        cLow = (finalActualA > 0 ? 1.1 : 0.2) + 4.3 * doseFracB;
        break;
      }
      case 'mix-heat': {
        actualMassAG = finalActualA;
        actualMassBG = finalActualB;
        tankALevel = Math.max(0.05, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.05, initialTankB - drawnTankB);
        capturedBatchMassG = finalTotalMassG;
        // During active agitation, live load-cell counts are vibration-affected & non-authoritative
        const agitationActiveNow = p < 0.95;
        weightStabilityState = agitationActiveNow ? 'VIBRATION-AFFECTED' : 'STABLE CAPTURED';
        isWeightAuthoritative = !agitationActiveNow;
        const vibrationOffset = agitationActiveNow
          ? Number((Math.sin(p * Math.PI * 16) * 2.4).toFixed(1))
          : 0;
        vesselWeightG = Math.max(0, finalTotalMassG + vibrationOffset);
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel;

        const blendCap = nonUniformityAnomaly ? 0.58 : 1.0;
        vesselMixBlend = smoothstep01(p) * blendCap;
        mixingDurationSec = Number((p * stage.durationSec).toFixed(1));
        const targetMixerRpm = Math.max(50, Math.min(400, recipe.mixerSpeedRpm ?? 200));
        rpm = nonUniformityAnomaly
          ? Math.round(Math.max(50, targetMixerRpm * 0.45) * Math.min(1, p * 2.5))
          : p < 0.88
          ? Math.round(targetMixerRpm * Math.min(1, p * 3.2))
          : Math.round(targetMixerRpm * (1 - (p - 0.88) / 0.12));

        if (tempDeviationAnomaly) {
          temperatureC = Number((24.4 + 16.8 * smoothstep01(p)).toFixed(1)); // Exceeds 38.0 °C limit!
        } else if (recipe.heatingEnabled) {
          temperatureC = Number((24.4 + 6.4 * smoothstep01(p)).toFixed(1)); // ~30.8 °C within limits
        }

        const gapCurve = (t: number) =>
          nonUniformityAnomaly ? 1.9 * Math.exp(-0.9 * t) : 1.9 * Math.exp(-3.6 * t);

        cUp = Number((3.45 - gapCurve(p)).toFixed(2));
        cLow = Number((3.45 + gapCurve(p)).toFixed(2));

        const steps = Math.max(2, Math.round(p * 12));
        for (let i = 0; i <= steps; i++) {
          const frac = (i / 12) * Math.max(0.05, p);
          ecTrend.push({
            progressPct: Math.round(frac * 100),
            upperEc: Number((3.45 - gapCurve(frac)).toFixed(2)),
            lowerEc: Number((3.45 + gapCurve(frac)).toFixed(2)),
          });
        }
        break;
      }
      case 'discharge': {
        actualMassAG = finalActualA;
        actualMassBG = finalActualB;
        tankALevel = Math.max(0.05, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.05, initialTankB - drawnTankB);
        vesselWeightG = finalTotalMassG;
        capturedBatchMassG = finalTotalMassG;
        weightStabilityState = 'STABLE CAPTURED';
        isWeightAuthoritative = true;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel;
        vesselMixBlend = nonUniformityAnomaly ? 0.65 : 1;
        mixingDurationSec = stage.durationSec;
        temperatureC = tempDeviationAnomaly ? 41.2 : recipe.heatingEnabled ? 30.8 : 24.4;
        cUp = nonUniformityAnomaly ? 2.75 : 3.45;
        cLow = nonUniformityAnomaly ? 4.15 : 3.45;
        for (let i = 0; i <= 12; i++) {
          const frac = i / 12;
          const gap = nonUniformityAnomaly
            ? 1.9 * Math.exp(-0.9 * frac)
            : 1.9 * Math.exp(-3.6 * frac);
          ecTrend.push({
            progressPct: Math.round(frac * 100),
            upperEc: Number((3.45 - gap).toFixed(2)),
            lowerEc: Number((3.45 + gap).toFixed(2)),
          });
        }
        break;
      }
      case 'convey': {
        actualMassAG = finalActualA;
        actualMassBG = finalActualB;
        tankALevel = Math.max(0.05, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.05, initialTankB - drawnTankB);
        vesselMixBlend = 1;
        mixingDurationSec = PROCESS_STAGES[2].durationSec;
        temperatureC = tempDeviationAnomaly ? 41.2 : recipe.heatingEnabled ? 30.8 : 24.4;
        cUp = 3.45;
        cLow = 3.45;
        for (let i = 0; i <= 12; i++) {
          const frac = i / 12;
          const gap = 1.9 * Math.exp(-3.6 * frac);
          ecTrend.push({
            progressPct: Math.round(frac * 100),
            upperEc: Number((3.45 - gap).toFixed(2)),
            lowerEc: Number((3.45 + gap).toFixed(2)),
          });
        }

        // Sub-sequence inside CONVEY stage on 500 mm laboratory belt:
        // [0.00..0.24]: Belt translates empty bottle from infeedStartX -> fillTargetX; Gate blocks it
        // [0.24..0.70]: Sensor confirms bottle & Reed confirms Gate Extended -> Filling Valve opens
        // [0.70..0.82]: Filling Valve closes -> 5/2 valve retracts Pneumatic Gate
        // [0.82..1.00]: Belt translates filled bottle past outfeed sensor onto collection tray
        let fillFraction = 0;
        if (p < 0.24) {
          const k = smoothstep01(p / 0.24);
          activeContainerX = infeedStartX + (fillTargetX - infeedStartX) * k;
          pneumaticGateExtendPct = Math.min(1, k * 1.4);
          fillFraction = 0;
        } else if (p < 0.70) {
          activeContainerX = fillTargetX;
          pneumaticGateExtendPct = 1;
          fillFraction = smoothstep01((p - 0.24) / 0.46);
        } else if (p < 0.82) {
          activeContainerX = fillTargetX;
          const k = smoothstep01((p - 0.70) / 0.12);
          pneumaticGateExtendPct = 1 - k;
          fillFraction = 1;
        } else {
          const k = smoothstep01((p - 0.82) / 0.18);
          activeContainerX = fillTargetX + (outfeedEndX - fillTargetX) * k;
          pneumaticGateExtendPct = k > 0.7 ? (k - 0.7) / 0.3 : 0; // Safe re-arm after container clears
          fillFraction = 1;
        }

        const dispensedG = bottleDispenseG * fillFraction;
        const remainingRatio =
          finalTotalMassG > 0
            ? Math.max(0, (finalTotalMassG - dispensedG) / finalTotalMassG)
            : 0;
        vesselWeightG = Math.max(0, finalTotalMassG - dispensedG);
        capturedBatchMassG = finalTotalMassG;
        weightStabilityState = 'STABLE CAPTURED';
        isWeightAuthoritative = true;
        vesselLayerALevel = fullLayerALevel * remainingRatio;
        vesselLayerBLevel = fullLayerBLevel * remainingRatio;
        activeContainerFill = maxContainerFillRatio * fillFraction;
        break;
      }
    }
  }

  const vesselLevel = vesselLayerALevel + vesselLayerBLevel;

  const vesselLayerAColor =
    finalActualA > 0
      ? interpolateOpticalLiquidColor(colorA, finalMixtureColor, vesselMixBlend)
      : colorB;
  const vesselLayerBColor =
    finalActualB > 0
      ? interpolateOpticalLiquidColor(colorB, finalMixtureColor, vesselMixBlend)
      : colorA;

  const isSeparatedIngredients =
    state.phase !== 'idle' &&
    finalActualA > 0 &&
    finalActualB > 0 &&
    (stage.id === 'fill-b' ||
      ((stage.id === 'mix-heat' || stage.id === 'discharge') && vesselMixBlend < 0.96));

  const vesselUnifiedColor =
    stage.id === 'fill-a' && finalActualA > 0
      ? colorA
      : stage.id === 'fill-b' && finalActualA === 0 && finalActualB > 0
      ? colorB
      : interpolateOpticalLiquidColor(
          finalActualA >= finalActualB ? colorA : colorB,
          finalMixtureColor,
          vesselMixBlend
        );

  // Actuator & sensor states synchronized strictly with playing/phase state (gravity-fed NC valves, zero pumps)
  const runningActuators = state.phase === 'active' && state.isPlaying;
  const dosingValveAOpen = runningActuators && stage.id === 'fill-a' && finalActualA > 0 && p < 0.78;
  const dosingValveBOpen = runningActuators && stage.id === 'fill-b' && finalActualB > 0 && p < 0.78;
  const pumpAActive = false;
  const pumpBActive = false;
  const mixerActive = runningActuators && stage.id === 'mix-heat' && finalTotalMassG > 0;
  const heaterActive = false; // No physical heater included per finalized mechanical architecture

  const gateExtendedSensor = pneumaticGateExtendPct >= 0.85;
  const gateRetractedSensor = pneumaticGateExtendPct <= 0.15;
  const bottleLocalXMm = (activeContainerX - convCenterX) * 1000;
  const infeedPresenceDetected = isBottleWithinSensorRange(
    bottleLocalXMm,
    conveyorConfig.infeedSensorOffsetMm,
    conveyorConfig.sensorDetectionRangeMm
  );
  const fillingStationDetected = isBottleWithinSensorRange(
    bottleLocalXMm,
    conveyorConfig.fillingSensorOffsetMm,
    conveyorConfig.sensorDetectionRangeMm
  );
  const outfeedDetected = isBottleWithinSensorRange(
    bottleLocalXMm,
    conveyorConfig.outfeedSensorOffsetMm,
    conveyorConfig.sensorDetectionRangeMm
  );

  const solenoidOpen =
    runningActuators &&
    stage.id === 'convey' &&
    p >= 0.24 &&
    p < 0.70 &&
    fillingStationDetected &&
    gateExtendedSensor &&
    bottleDispenseG > 0;

  const conveyorRunning =
    runningActuators &&
    stage.id === 'convey' &&
    (p < 0.24 || p >= 0.82);

  const conveyorContactorEngaged = conveyorRunning;
  const pneumatic52Energized = state.phase === 'active' && stage.id === 'convey' && p >= 0.70 && p < 0.88;

  // Mass Ratio telemetry
  const configuredRatioLabel = `${recipe.ratioA}:${recipe.ratioB}`;
  let actualRatioLabel = '—';
  let ratioDeviationPct = 0;
  if (actualMassAG > 0 && actualMassBG > 0) {
    const scale = recipe.ratioA + recipe.ratioB;
    const tot = actualMassAG + actualMassBG;
    const partA = (actualMassAG / tot) * scale;
    const partB = (actualMassBG / tot) * scale;
    actualRatioLabel = `${partA.toFixed(2)}:${partB.toFixed(2)}`;
    const expectedRatio = recipe.ratioA / Math.max(0.01, recipe.ratioB);
    const actualRatio = actualMassAG / actualMassBG;
    ratioDeviationPct = Number((((actualRatio - expectedRatio) / expectedRatio) * 100).toFixed(1));
  }

  const ecDiff = Number(Math.abs(cUp - cLow).toFixed(2));
  let mixingEndpointStatus: TelemetrySnapshot['mixingEndpointStatus'] = 'IDLE';
  if (state.phase !== 'idle') {
    if (stage.id === 'mix-heat') {
      mixingEndpointStatus = nonUniformityAnomaly
        ? 'NON-UNIFORM'
        : ecDiff <= 0.15
        ? 'ENDPOINT READY'
        : p > 0.55
        ? 'CONVERGING'
        : 'MIXING';
    } else if (stage.index >= 3) {
      mixingEndpointStatus = nonUniformityAnomaly ? 'NON-UNIFORM' : 'ENDPOINT READY';
    }
  }

  let machineStatus: TelemetrySnapshot['machineStatus'] = 'READY';
  if (state.phase === 'complete') machineStatus = 'CYCLE COMPLETE';
  else if (state.phase === 'active') {
    machineStatus = state.isPlaying ? 'RUNNING SEQUENCE' : 'PAUSED';
  }

  // Digital Twin Intelligence Evaluation (Advises operator; never bypasses PLC)
  const baseTotalDuration = PROCESS_STAGES.reduce((acc, s) => acc + s.durationSec, 0);
  const predictedCycleTimeSec = Number(
    (
      baseTotalDuration +
      (anomalyScenario === 'slow-dosing-a' ? 1.9 : 0) +
      (nonUniformityAnomaly ? 3.5 : 0)
    ).toFixed(1)
  );
  const elapsedBefore = PROCESS_STAGES.slice(0, state.stageIndex).reduce(
    (acc, s) => acc + s.durationSec,
    0
  );
  const elapsedTimeSec =
    state.phase === 'idle'
      ? 0
      : state.phase === 'complete'
      ? predictedCycleTimeSec
      : Number((elapsedBefore + stage.durationSec * p).toFixed(1));

  const activeAlarms: string[] = [];
  const optimizationNotes: string[] = [];

  if (anomalyScenario === 'slow-dosing-a') {
    activeAlarms.push('Abnormal KNO₃ dosing rate detected (Tank A line restriction / low flow)');
    optimizationNotes.push(
      'PLC compensated Target B gravimetrically to protect 3:2 ratio; inspect gravity valve A head & orifice.'
    );
  }
  if (nonUniformityAnomaly) {
    activeAlarms.push(
      `EC gradient remains elevated (Δ = ${ecDiff.toFixed(2)} mS/cm) — endpoint criteria not met`
    );
    optimizationNotes.push(
      'Hold discharge interlock and extend MIX + HEAT duration until Upper/Lower EC stabilize.'
    );
  }
  if (tempDeviationAnomaly) {
    activeAlarms.push(
      `PT100 (${temperatureC.toFixed(1)} °C) exceeded configured high limit (${recipe.tempHighLimitC.toFixed(1)} °C)`
    );
    optimizationNotes.push(
      'PLC heater interlock opened; verify optional heater SSR & hardware over-temperature thermal cutoff.'
    );
  }
  if (activeAlarms.length === 0) {
    optimizationNotes.push(
      'Gravimetric mass ratio tracking nominal; monitoring-only Digital Twin ready for operator-approved recipe optimization.'
    );
  }

  return {
    phase: state.phase,
    isIdle: state.phase === 'idle',
    isComplete: state.phase === 'complete',
    isPlaying: state.isPlaying,
    batchNumber: state.batchNumber,
    batchIdLabel: `FT-2027-${String(state.batchNumber).padStart(3, '0')}`,
    stage,
    stageProgress: p,
    targetBatchMassG,
    targetMassAG,
    plannedTargetMassBG: targetMassBG,
    plcCalculatedTargetBG,
    actualMassAG: Number(actualMassAG.toFixed(1)),
    actualMassBG: Number(actualMassBG.toFixed(1)),
    vesselWeightG: Number(vesselWeightG.toFixed(1)),
    tareWeightG: 0.0,
    postFillAWeightG: Number(finalActualA.toFixed(1)),
    capturedBatchMassG: Number(capturedBatchMassG.toFixed(1)),
    weightStabilityState,
    isWeightAuthoritative,
    isDosingSettling,
    esp32FaultStatus: anomalyScenario !== 'normal' ? 'PLAUSIBILITY WARNING' : 'OK (PROTOTYPE)',
    configuredRatioLabel,
    actualRatioLabel,
    ratioDeviationPct,
    rpm,
    temperatureC,
    upperConductivity: cUp,
    lowerConductivity: cLow,
    conductivityDiff: ecDiff,
    ecTrend,
    mixingDurationSec,
    mixingEndpointStatus,
    machineStatus,
    tankALevel,
    tankBLevel,
    vesselLevel,
    recipe,
    colorA,
    colorB,
    finalMixtureColor,
    vesselLayerALevel,
    vesselLayerBLevel,
    vesselLayerAColor,
    vesselLayerBColor,
    vesselMixBlend,
    isSeparatedIngredients,
    vesselUnifiedColor,
    streamAActive: dosingValveAOpen,
    streamBActive: dosingValveBOpen,
    dischargeLiquidColor: finalMixtureColor,
    pumpAActive,
    pumpBActive,
    dosingValveAOpen,
    dosingValveBOpen,
    mixerActive,
    servoDriveReady: state.phase !== 'idle',
    servoTorquePct: mixerActive ? Number(Math.min(100, 18 + (rpm / 400) * 32).toFixed(1)) : 0,
    servoCommLink: 'CC-Link IE Field Basic',
    heaterActive,
    solenoidOpen,
    conveyorRunning,
    conveyorContactorEngaged,
    pneumaticGateExtendPct,
    pneumatic52Energized,
    gateExtendedSensor,
    gateRetractedSensor,
    tankConfig,
    conveyorConfig,
    conveyorKinematics,
    infeedPresenceDetected,
    fillingStationDetected,
    outfeedDetected,
    activeContainerX,
    activeContainerFill,
    activeContainerColor: finalMixtureColor,
    completedContainers: state.completedContainers,
    intelligence: {
      scenario: anomalyScenario,
      predictedCycleTimeSec,
      elapsedTimeSec,
      dosingStatus:
        state.phase === 'idle'
          ? 'WAITING'
          : anomalyScenario === 'slow-dosing-a'
          ? 'ABNORMAL DOSING RATE'
          : 'NOMINAL',
      uniformityStatus:
        state.phase === 'idle'
          ? 'NOT STARTED'
          : nonUniformityAnomaly
          ? 'NON-UNIFORMITY ALERT'
          : mixingEndpointStatus === 'ENDPOINT READY'
          ? 'ENDPOINT MET'
          : 'CONVERGING',
      thermalStatus: tempDeviationAnomaly ? 'LIMIT DEVIATION' : 'WITHIN LIMITS',
      activeAlarms,
      optimizationNotes,
    },
  };
}
