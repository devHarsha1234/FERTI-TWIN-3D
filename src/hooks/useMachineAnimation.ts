import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  advanceSimulation,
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

export type { TelemetrySnapshot, BatchRecipe, CompletedContainerRecord } from '../utils/simulationEngine';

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
      // Allow recipe edits cleanly when IDLE or CYCLE COMPLETE
      if (prev.phase === 'active') return prev;
      const nextRecipe: BatchRecipe = {
        colorA:
          partial.colorA !== undefined
            ? normalizeHexColor(partial.colorA)
            : prev.recipe.colorA,
        volumeA:
          partial.volumeA !== undefined
            ? Math.max(0, Math.min(800, partial.volumeA))
            : prev.recipe.volumeA,
        colorB:
          partial.colorB !== undefined
            ? normalizeHexColor(partial.colorB)
            : prev.recipe.colorB,
        volumeB:
          partial.volumeB !== undefined
            ? Math.max(0, Math.min(800, partial.volumeB))
            : prev.recipe.volumeB,
      };
      // Prevent both volumes being simultaneously zero
      if (nextRecipe.volumeA + nextRecipe.volumeB <= 0) {
        return prev;
      }
      return {
        ...prev,
        recipe: nextRecipe,
      };
    });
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
    telemetry,
    startDemo,
    pauseDemo,
    resetDemo,
    nextStage,
    jumpToStage,
    updateRecipe,
  };
}
