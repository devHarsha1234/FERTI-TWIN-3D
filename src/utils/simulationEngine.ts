import { PROCESS_STAGES, type ProcessStageSpec } from '../data/processStages.ts';
import {
  calculateMixtureColor,
  DEFAULT_INGREDIENT_A_COLOR,
  DEFAULT_INGREDIENT_B_COLOR,
  interpolateOpticalLiquidColor,
  normalizeHexColor,
} from './liquidColorMixing.ts';

export type SimulationPhase = 'idle' | 'active' | 'complete';

export interface BatchRecipe {
  colorA: string;
  volumeA: number; // mL (and approx g)
  colorB: string;
  volumeB: number; // mL (and approx g)
}

export interface CompletedContainerRecord {
  batchNumber: number;
  color: string;
  fillRatio: number;
  volumeMl: number;
}

export interface SimulationState {
  phase: SimulationPhase;
  stageIndex: number;
  stageProgress: number;
  isPlaying: boolean;
  batchNumber: number;
  recipe: BatchRecipe;
  completedContainers: CompletedContainerRecord[];
}

export interface TelemetrySnapshot {
  phase: SimulationPhase;
  isIdle: boolean;
  isComplete: boolean;
  isPlaying: boolean;
  batchNumber: number;
  stage: ProcessStageSpec;
  stageProgress: number; // 0..1
  vesselWeightG: number;
  fillWeightG: number;
  rpm: number;
  temperatureC: number;
  upperConductivity: number;
  lowerConductivity: number;
  machineStatus: 'READY' | 'RUNNING SEQUENCE' | 'PAUSED' | 'CYCLE COMPLETE';
  tankALevel: number;
  tankBLevel: number;
  vesselLevel: number;
  // Liquid composition & mixing color state
  recipe: BatchRecipe;
  colorA: string;
  colorB: string;
  finalMixtureColor: string;
  vesselLayerALevel: number;
  vesselLayerBLevel: number;
  vesselLayerAColor: string;
  vesselLayerBColor: string;
  vesselMixBlend: number; // 0 = separated layers, 1 = completely homogeneous
  isSeparatedIngredients: boolean;
  vesselUnifiedColor: string;
  streamAActive: boolean;
  streamBActive: boolean;
  dischargeLiquidColor: string;
  // Actuators & sensors
  fillingBottleLevel: number;
  pumpAActive: boolean;
  pumpBActive: boolean;
  mixerActive: boolean;
  solenoidOpen: boolean;
  infeedRunning: boolean;
  outfeedRunning: boolean;
  servoMoving: boolean;
  infeedPresenceDetected: boolean;
  fillingStationDetected: boolean;
  outfeedDetected: boolean;
  servoOffsetX: number;
  activeContainerX: number;
  activeContainerFill: number;
  activeContainerColor: string;
  completedContainers: CompletedContainerRecord[];
}

export const DEFAULT_RECIPE: BatchRecipe = {
  colorA: DEFAULT_INGREDIENT_A_COLOR,
  volumeA: 500,
  colorB: DEFAULT_INGREDIENT_B_COLOR,
  volumeB: 500,
};

export const INITIAL_TANK_VOLUME_ML = 1000;
export const MAX_VESSEL_WORKING_ML = 1400;
export const CONTAINER_NOMINAL_FILL_ML = 450;
export const CONTAINER_FULL_CAPACITY_ML = 550;

export function createInitialSimulationState(
  recipe: BatchRecipe = DEFAULT_RECIPE
): SimulationState {
  return {
    phase: 'idle',
    stageIndex: 0,
    stageProgress: 0,
    isPlaying: false,
    batchNumber: 1,
    recipe: {
      colorA: normalizeHexColor(recipe.colorA),
      volumeA: Math.max(0, recipe.volumeA),
      colorB: normalizeHexColor(recipe.colorB),
      volumeB: Math.max(0, recipe.volumeB),
    },
    completedContainers: [],
  };
}

function getFillTargetMl(recipe: BatchRecipe): number {
  const total = Math.max(0, recipe.volumeA) + Math.max(0, recipe.volumeB);
  if (total <= 0) return 0;
  return Math.min(CONTAINER_NOMINAL_FILL_ML, total);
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
  return {
    ...state,
    isPlaying: true,
  };
}

export function pauseSimulation(state: SimulationState): SimulationState {
  return {
    ...state,
    isPlaying: false,
  };
}

export function resetSimulation(state: SimulationState): SimulationState {
  return createInitialSimulationState(state.recipe);
}

export function advanceSimulation(
  state: SimulationState,
  deltaSec: number
): SimulationState {
  if (!state.isPlaying || state.phase !== 'active') return state;

  const currentStage = PROCESS_STAGES[state.stageIndex];
  const dt = Math.max(0, Math.min(deltaSec, 0.1));
  const nextProgress = state.stageProgress + dt / currentStage.durationSec;

  if (nextProgress < 1) {
    return {
      ...state,
      stageProgress: nextProgress,
    };
  }

  if (state.stageIndex < PROCESS_STAGES.length - 1) {
    return {
      ...state,
      stageIndex: state.stageIndex + 1,
      stageProgress: 0,
    };
  }

  // Final stage completed -> record filled container and mark CYCLE COMPLETE
  const mix = calculateMixtureColor(
    { color: state.recipe.colorA, volumeMl: state.recipe.volumeA },
    { color: state.recipe.colorB, volumeMl: state.recipe.volumeB }
  );
  const fillTargetMl = getFillTargetMl(state.recipe);
  const fillRatio = fillTargetMl / CONTAINER_FULL_CAPACITY_ML;

  const updatedContainers =
    fillTargetMl > 0
      ? appendCompletedContainer(state.completedContainers, {
          batchNumber: state.batchNumber,
          color: mix.hex,
          fillRatio,
          volumeMl: fillTargetMl,
        })
      : state.completedContainers;

  return {
    ...state,
    phase: 'complete',
    stageProgress: 1,
    isPlaying: false,
    completedContainers: updatedContainers,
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

  const mix = calculateMixtureColor(
    { color: state.recipe.colorA, volumeMl: state.recipe.volumeA },
    { color: state.recipe.colorB, volumeMl: state.recipe.volumeB }
  );
  const fillTargetMl = getFillTargetMl(state.recipe);
  const fillRatio = fillTargetMl / CONTAINER_FULL_CAPACITY_ML;

  return {
    ...state,
    phase: 'complete',
    stageProgress: 1,
    isPlaying: false,
    completedContainers:
      fillTargetMl > 0
        ? appendCompletedContainer(state.completedContainers, {
            batchNumber: state.batchNumber,
            color: mix.hex,
            fillRatio,
            volumeMl: fillTargetMl,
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

export function computeTelemetrySnapshot(state: SimulationState): TelemetrySnapshot {
  const stage = PROCESS_STAGES[state.stageIndex];
  const p = state.phase === 'idle' ? 0 : state.phase === 'complete' ? 1 : state.stageProgress;
  const { recipe } = state;
  const volA = Math.max(0, recipe.volumeA);
  const volB = Math.max(0, recipe.volumeB);
  const totalBatchMl = volA + volB;

  const colorA = normalizeHexColor(recipe.colorA);
  const colorB = normalizeHexColor(recipe.colorB);
  const mixture = calculateMixtureColor(
    { color: colorA, volumeMl: volA },
    { color: colorB, volumeMl: volB }
  );
  const finalMixtureColor = mixture.hex;

  const vesselFullLevel = Math.min(0.88, totalBatchMl / MAX_VESSEL_WORKING_ML);
  const fullLayerALevel = totalBatchMl > 0 ? vesselFullLevel * (volA / totalBatchMl) : 0;
  const fullLayerBLevel = totalBatchMl > 0 ? vesselFullLevel * (volB / totalBatchMl) : 0;

  const fillTargetMl = getFillTargetMl(recipe);
  const maxContainerFillRatio = fillTargetMl / CONTAINER_FULL_CAPACITY_ML;

  const initialTankA = 0.90;
  const initialTankB = 0.90;
  const drawnTankA = (volA / INITIAL_TANK_VOLUME_ML) * 0.85;
  const drawnTankB = (volB / INITIAL_TANK_VOLUME_ML) * 0.85;

  let tankALevel = initialTankA;
  let tankBLevel = initialTankB;
  let vesselWeightG = 0;
  let fillWeightG = 0;
  let rpm = 0;
  const temperatureC = 24.8;
  let cUp = 0.0;
  let cLow = 0.0;

  let vesselLayerALevel = 0;
  let vesselLayerBLevel = 0;
  let vesselMixBlend = 0;
  let activeContainerX = -0.20;
  let activeContainerFill = 0;
  let servoOffsetX = -0.14;

  if (state.phase === 'idle') {
    // Clean IDLE state: empty vessel, full tanks, empty container staged on infeed
    tankALevel = initialTankA;
    tankBLevel = initialTankB;
  } else {
    switch (stage.id) {
      case 'dosing-a': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA * p);
        tankBLevel = initialTankB;
        vesselWeightG = volA * p;
        vesselLayerALevel = fullLayerALevel * p;
        vesselLayerBLevel = 0;
        vesselMixBlend = 0;
        cUp = 0.8 * p;
        cLow = 1.0 * p;
        break;
      }
      case 'dosing-b': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB * p);
        vesselWeightG = volA + volB * p;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel * p;
        vesselMixBlend = 0;
        cUp = (volA > 0 ? 1.0 : 0.2) + 0.5 * p;
        cLow = (volA > 0 ? 1.1 : 0.2) + 4.1 * p;
        break;
      }
      case 'mixing': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB);
        vesselWeightG = totalBatchMl;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel;
        vesselMixBlend = smoothstep01(p);
        // Smooth ramp up and gentle settle near end of mixing
        rpm =
          p < 0.85
            ? Math.round(360 * Math.min(1, p * 3.2))
            : Math.round(360 * (1 - (p - 0.85) / 0.15));
        const gap = Math.exp(-3.4 * p);
        cUp = 3.4 - 1.9 * gap;
        cLow = 3.4 + 1.8 * gap;
        break;
      }
      case 'final-mixture': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB);
        vesselWeightG = totalBatchMl;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel;
        vesselMixBlend = 1;
        rpm = 0;
        cUp = 3.4;
        cLow = 3.4;
        break;
      }
      case 'container-positioning': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB);
        vesselWeightG = totalBatchMl;
        vesselLayerALevel = fullLayerALevel;
        vesselLayerBLevel = fullLayerBLevel;
        vesselMixBlend = 1;
        cUp = 3.4;
        cLow = 3.4;
        const moveP = smoothstep01(p);
        activeContainerX = -0.20 + 0.22 * moveP; // -0.20 -> +0.02
        servoOffsetX = -0.14 + 0.16 * moveP; // -0.14 -> +0.02
        break;
      }
      case 'discharge-filling': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB);
        activeContainerX = 0.02;
        servoOffsetX = 0.02;
        vesselMixBlend = 1;
        cUp = 3.4;
        cLow = 3.4;
        const dischargedMl = fillTargetMl * p;
        const remainingRatio =
          totalBatchMl > 0 ? Math.max(0, (totalBatchMl - dischargedMl) / totalBatchMl) : 0;
        vesselWeightG = totalBatchMl - dischargedMl;
        fillWeightG = dischargedMl;
        vesselLayerALevel = fullLayerALevel * remainingRatio;
        vesselLayerBLevel = fullLayerBLevel * remainingRatio;
        activeContainerFill = maxContainerFillRatio * p;
        break;
      }
      case 'outfeed-transport': {
        tankALevel = Math.max(0.04, initialTankA - drawnTankA);
        tankBLevel = Math.max(0.04, initialTankB - drawnTankB);
        vesselMixBlend = 1;
        cUp = 3.4;
        cLow = 3.4;
        const remainingRatio =
          totalBatchMl > 0 ? Math.max(0, (totalBatchMl - fillTargetMl) / totalBatchMl) : 0;
        vesselWeightG = totalBatchMl - fillTargetMl;
        vesselLayerALevel = fullLayerALevel * remainingRatio;
        vesselLayerBLevel = fullLayerBLevel * remainingRatio;
        activeContainerFill = maxContainerFillRatio;
        fillWeightG = p < 0.25 ? fillTargetMl : 0;

        if (p < 0.35) {
          const k = smoothstep01(p / 0.35);
          activeContainerX = 0.02 + 0.16 * k;
          servoOffsetX = 0.02 + 0.16 * k;
        } else {
          const k = smoothstep01((p - 0.35) / 0.65);
          activeContainerX = 0.18 + 0.50 * k;
          servoOffsetX = 0.18 - 0.32 * k;
        }
        break;
      }
    }
  }

  const vesselLevel = vesselLayerALevel + vesselLayerBLevel;

  // Color blending during mixing:
  // If mixing is occurring (0 < vesselMixBlend < 1), transition each layer smoothly
  // toward finalMixtureColor until homogeneous.
  const vesselLayerAColor =
    volA > 0 ? interpolateOpticalLiquidColor(colorA, finalMixtureColor, vesselMixBlend) : colorB;
  const vesselLayerBColor =
    volB > 0 ? interpolateOpticalLiquidColor(colorB, finalMixtureColor, vesselMixBlend) : colorA;

  const isSeparatedIngredients =
    state.phase !== 'idle' &&
    volA > 0 &&
    volB > 0 &&
    (stage.id === 'dosing-b' || (stage.id === 'mixing' && vesselMixBlend < 0.96));

  const vesselUnifiedColor =
    stage.id === 'dosing-a' && volA > 0
      ? colorA
      : stage.id === 'dosing-b' && volA === 0 && volB > 0
      ? colorB
      : interpolateOpticalLiquidColor(
          volA >= volB ? colorA : colorB,
          finalMixtureColor,
          vesselMixBlend
        );

  const runningActuators = state.phase === 'active' && state.isPlaying;
  const pumpAActive = runningActuators && stage.id === 'dosing-a' && volA > 0;
  const pumpBActive = runningActuators && stage.id === 'dosing-b' && volB > 0;
  const mixerActive = runningActuators && stage.id === 'mixing' && totalBatchMl > 0;
  const solenoidOpen =
    runningActuators && stage.id === 'discharge-filling' && fillTargetMl > 0;
  const infeedRunning = runningActuators && stage.id === 'container-positioning';
  const outfeedRunning =
    runningActuators && stage.id === 'outfeed-transport' && p >= 0.25;
  const servoMoving =
    runningActuators &&
    (stage.id === 'container-positioning' ||
      (stage.id === 'outfeed-transport' && p < 0.95));

  const infeedPresenceDetected = activeContainerX >= -0.21 && activeContainerX <= -0.10;
  const fillingStationDetected = Math.abs(activeContainerX - 0.02) < 0.03;
  const outfeedDetected = activeContainerX >= 0.62;

  let machineStatus: TelemetrySnapshot['machineStatus'] = 'READY';
  if (state.phase === 'complete') {
    machineStatus = 'CYCLE COMPLETE';
  } else if (state.phase === 'active') {
    machineStatus = state.isPlaying ? 'RUNNING SEQUENCE' : 'PAUSED';
  }

  return {
    phase: state.phase,
    isIdle: state.phase === 'idle',
    isComplete: state.phase === 'complete',
    isPlaying: state.isPlaying,
    batchNumber: state.batchNumber,
    stage,
    stageProgress: p,
    vesselWeightG: Number(vesselWeightG.toFixed(1)),
    fillWeightG: Number(fillWeightG.toFixed(1)),
    rpm,
    temperatureC,
    upperConductivity: Number(cUp.toFixed(2)),
    lowerConductivity: Number(cLow.toFixed(2)),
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
    streamAActive: pumpAActive,
    streamBActive: pumpBActive,
    dischargeLiquidColor: finalMixtureColor,
    fillingBottleLevel: activeContainerFill,
    pumpAActive,
    pumpBActive,
    mixerActive,
    solenoidOpen,
    infeedRunning,
    outfeedRunning,
    servoMoving,
    infeedPresenceDetected,
    fillingStationDetected,
    outfeedDetected,
    servoOffsetX,
    activeContainerX,
    activeContainerFill,
    activeContainerColor: finalMixtureColor,
    completedContainers: state.completedContainers,
  };
}
