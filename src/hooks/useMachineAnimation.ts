import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  advanceSimulation,
  AnomalyScenarioId,
  BatchRecipe,
  computeTelemetrySnapshot,
  createInitialSimulationState,
  jumpSimulationToStage,
  pauseSimulation,
  resetSimulation,
  SimulationState,
  startSimulation,
  stepNextStage,
  TelemetrySnapshot,
} from '../utils/simulationEngine';
import { ConveyorConfig, DEFAULT_CONVEYOR_CONFIG } from '../config/machineConfig';
import { normalizeHexColor } from '../utils/liquidColorMixing';

export type {
  TelemetrySnapshot,
  BatchRecipe,
  CompletedContainerRecord,
  AnomalyScenarioId,
} from '../utils/simulationEngine';

export function useMachineAnimation() {
  const [simState, setSimState] = useState<SimulationState>(() =>
    createInitialSimulationState()
  );
  const [conveyorConfig, setConveyorConfig] = useState<ConveyorConfig>(
    () => ({ ...DEFAULT_CONVEYOR_CONFIG })
  );

  useEffect(() => {
    if (!simState.isPlaying || simState.phase !== 'active') return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      setSimState((prev) => advanceSimulation(prev, dt));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [simState.isPlaying, simState.phase]);

  const startDemo = useCallback(() => {
    setSimState((prev) => startSimulation(prev));
  }, []);

  const pauseDemo = useCallback(() => {
    setSimState((prev) => pauseSimulation(prev));
  }, []);

  const resetDemo = useCallback(() => {
    setSimState((prev) => resetSimulation(prev));
  }, []);

  const nextStage = useCallback(() => {
    setSimState((prev) => stepNextStage(prev));
  }, []);

  const jumpToStage = useCallback((idx: number) => {
    setSimState((prev) => jumpSimulationToStage(prev, idx));
  }, []);

  const updateRecipe = useCallback((partial: Partial<BatchRecipe>) => {
    setSimState((prev) => {
      if (prev.phase === 'active') return prev;
      const nextRecipe: BatchRecipe = {
        ...prev.recipe,
        colorA:
          partial.colorA !== undefined
            ? normalizeHexColor(partial.colorA)
            : prev.recipe.colorA,
        colorB:
          partial.colorB !== undefined
            ? normalizeHexColor(partial.colorB)
            : prev.recipe.colorB,
        targetBatchMassG:
          partial.targetBatchMassG !== undefined
            ? Math.max(100, Math.min(1200, partial.targetBatchMassG))
            : prev.recipe.targetBatchMassG,
        ratioA:
          partial.ratioA !== undefined
            ? Math.max(0, Math.min(5, partial.ratioA))
            : prev.recipe.ratioA,
        ratioB:
          partial.ratioB !== undefined
            ? Math.max(0, Math.min(5, partial.ratioB))
            : prev.recipe.ratioB,
        mixerSpeedRpm:
          partial.mixerSpeedRpm !== undefined
            ? Math.max(50, Math.min(400, partial.mixerSpeedRpm))
            : prev.recipe.mixerSpeedRpm ?? 200,
        heatingEnabled: false,
        tempLowLimitC:
          partial.tempLowLimitC !== undefined
            ? partial.tempLowLimitC
            : prev.recipe.tempLowLimitC,
        tempHighLimitC:
          partial.tempHighLimitC !== undefined
            ? partial.tempHighLimitC
            : prev.recipe.tempHighLimitC,
      };
      if (nextRecipe.ratioA + nextRecipe.ratioB <= 0) {
        return prev;
      }
      return { ...prev, recipe: nextRecipe };
    });
  }, []);

  const updateConveyorConfig = useCallback((partial: Partial<ConveyorConfig>) => {
    setConveyorConfig((prev) => ({
      ...prev,
      lengthMm:
        partial.lengthMm !== undefined
          ? Math.max(350, Math.min(620, partial.lengthMm))
          : prev.lengthMm,
      beltWidthMm:
        partial.beltWidthMm !== undefined
          ? Math.max(80, Math.min(160, partial.beltWidthMm))
          : prev.beltWidthMm,
      rollerDiameterMm:
        partial.rollerDiameterMm !== undefined
          ? Math.max(24, Math.min(60, partial.rollerDiameterMm))
          : prev.rollerDiameterMm,
      deckHeightMm:
        partial.deckHeightMm !== undefined
          ? Math.max(130, Math.min(260, partial.deckHeightMm))
          : prev.deckHeightMm,
      motorRpm:
        partial.motorRpm !== undefined
          ? Math.max(15, Math.min(180, partial.motorRpm))
          : prev.motorRpm,
      drivingPulleyTeeth:
        partial.drivingPulleyTeeth !== undefined
          ? Math.max(10, Math.min(40, partial.drivingPulleyTeeth))
          : prev.drivingPulleyTeeth,
      drivenPulleyTeeth:
        partial.drivenPulleyTeeth !== undefined
          ? Math.max(10, Math.min(48, partial.drivenPulleyTeeth))
          : prev.drivenPulleyTeeth,
      sensorDetectionRangeMm:
        partial.sensorDetectionRangeMm !== undefined
          ? Math.max(8, Math.min(45, partial.sensorDetectionRangeMm))
          : prev.sensorDetectionRangeMm,
      infeedSensorOffsetMm:
        partial.infeedSensorOffsetMm ?? prev.infeedSensorOffsetMm,
      fillingSensorOffsetMm:
        partial.fillingSensorOffsetMm ?? prev.fillingSensorOffsetMm,
      outfeedSensorOffsetMm:
        partial.outfeedSensorOffsetMm ?? prev.outfeedSensorOffsetMm,
      bottleDiameterMm: partial.bottleDiameterMm ?? prev.bottleDiameterMm,
      bottleHeightMm: partial.bottleHeightMm ?? prev.bottleHeightMm,
    }));
  }, []);

  const setAnomalyScenario = useCallback((scenario: AnomalyScenarioId) => {
    setSimState((prev) => ({
      ...prev,
      anomalyScenario: scenario,
    }));
  }, []);

  const telemetry: TelemetrySnapshot = useMemo(
    () => computeTelemetrySnapshot(simState, conveyorConfig),
    [simState, conveyorConfig]
  );

  return {
    phase: simState.phase,
    isPlaying: simState.isPlaying,
    stageIndex: simState.stageIndex,
    stageProgress: simState.stageProgress,
    recipe: simState.recipe,
    conveyorConfig,
    anomalyScenario: simState.anomalyScenario,
    telemetry,
    startDemo,
    pauseDemo,
    resetDemo,
    nextStage,
    jumpToStage,
    updateRecipe,
    updateConveyorConfig,
    setAnomalyScenario,
  };
}
