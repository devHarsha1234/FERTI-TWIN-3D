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
        heatingEnabled:
          partial.heatingEnabled !== undefined
            ? partial.heatingEnabled
            : prev.recipe.heatingEnabled,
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

  const setAnomalyScenario = useCallback((scenario: AnomalyScenarioId) => {
    setSimState((prev) => ({
      ...prev,
      anomalyScenario: scenario,
    }));
  }, []);

  const telemetry: TelemetrySnapshot = useMemo(
    () => computeTelemetrySnapshot(simState),
    [simState]
  );

  return {
    phase: simState.phase,
    isPlaying: simState.isPlaying,
    stageIndex: simState.stageIndex,
    stageProgress: simState.stageProgress,
    recipe: simState.recipe,
    anomalyScenario: simState.anomalyScenario,
    telemetry,
    startDemo,
    pauseDemo,
    resetDemo,
    nextStage,
    jumpToStage,
    updateRecipe,
    setAnomalyScenario,
  };
}
