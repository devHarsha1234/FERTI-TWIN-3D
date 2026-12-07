import { useState, useEffect, useCallback, useMemo } from 'react';
import { PROCESS_STAGES, ProcessStageSpec } from '../data/processStages';

export interface TelemetrySnapshot {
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
  fillingBottleLevel: number;
  pumpAActive: boolean;
  pumpBActive: boolean;
  mixerActive: boolean;
  solenoidOpen: boolean;
  infeedRunning: boolean;
  outfeedRunning: boolean;
  servoOffsetX: number; // -0.14 (infeed) -> 0.02 (nest) -> +0.18 (outfeed)
  activeContainerX: number; // active container position along Z = +0.24
  activeContainerFill: number; // 0..1
}

export function useMachineAnimation() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      setStageProgress((prev) => {
        const currentStage = PROCESS_STAGES[stageIndex];
        const next = prev + dt / currentStage.durationSec;

        if (next >= 1) {
          if (stageIndex < PROCESS_STAGES.length - 1) {
            setStageIndex((idx) => idx + 1);
            return 0;
          } else {
            setIsPlaying(false);
            return 1;
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, stageIndex]);

  const startDemo = useCallback(() => {
    if (stageIndex === PROCESS_STAGES.length - 1 && stageProgress >= 1) {
      setStageIndex(0);
      setStageProgress(0);
    }
    setIsPlaying(true);
  }, [stageIndex, stageProgress]);

  const pauseDemo = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const resetDemo = useCallback(() => {
    setIsPlaying(false);
    setStageIndex(0);
    setStageProgress(0);
  }, []);

  const nextStage = useCallback(() => {
    setStageIndex((prev) => {
      if (prev < PROCESS_STAGES.length - 1) {
        setStageProgress(0);
        return prev + 1;
      }
      setStageProgress(1);
      setIsPlaying(false);
      return prev;
    });
  }, []);

  const jumpToStage = useCallback((idx: number) => {
    setStageIndex(Math.max(0, Math.min(idx, PROCESS_STAGES.length - 1)));
    setStageProgress(0.35);
  }, []);

  const telemetry: TelemetrySnapshot = useMemo(() => {
    const stage = PROCESS_STAGES[stageIndex];
    const p = stageProgress;

    let vesselWeightG = 0;
    let fillWeightG = 0;
    let rpm = 0;
    const temperatureC = 24.8;
    let cUp = 0.1;
    let cLow = 0.1;
    let tankA = 0.82;
    let tankB = 0.78;
    let vessel = 0.04;
    let activeContainerX = 0.02;
    let activeContainerFill = 0.0;
    let servoOffsetX = 0.02;

    switch (stage.id) {
      case 'dosing-a': {
        vesselWeightG = 800 * p;
        tankA = 0.82 - 0.34 * p;
        vessel = 0.04 + 0.42 * p;
        cUp = 0.9 * p;
        cLow = 1.0 * p;
        // Static resting pose showing container waiting on infeed & one at nest
        activeContainerX = -0.18;
        servoOffsetX = -0.12;
        break;
      }
      case 'dosing-b': {
        vesselWeightG = 800 + 400 * p;
        tankA = 0.48;
        tankB = 0.78 - 0.24 * p;
        vessel = 0.46 + 0.24 * p;
        cUp = 1.1 + 0.4 * p;
        cLow = 1.2 + 4.1 * p;
        activeContainerX = -0.16;
        servoOffsetX = -0.12;
        break;
      }
      case 'mixing': {
        vesselWeightG = 1200;
        tankA = 0.48;
        tankB = 0.54;
        vessel = 0.70;
        rpm = Math.round(360 * Math.min(1, p * 3.0));
        const gap = Math.exp(-3.2 * p);
        cUp = 3.4 - 1.9 * gap;
        cLow = 3.4 + 1.9 * gap;
        activeContainerX = -0.15;
        servoOffsetX = -0.12;
        break;
      }
      case 'infeed-positioning': {
        vesselWeightG = 1200;
        tankA = 0.48;
        tankB = 0.54;
        vessel = 0.70;
        cUp = 3.4;
        cLow = 3.4;
        // Container moves from infeed (-0.16) onto stationary isolated nest (+0.02) via servo
        activeContainerX = -0.16 + 0.18 * p;
        servoOffsetX = -0.14 + 0.16 * p;
        break;
      }
      case 'discharge-filling': {
        // Container is 100% STATIONARY at X = 0.02 on isolated weighing nest
        activeContainerX = 0.02;
        servoOffsetX = 0.02;
        tankA = 0.48;
        tankB = 0.54;
        vesselWeightG = 1200 - 450 * p;
        fillWeightG = 450 * p;
        vessel = 0.70 - 0.28 * p;
        activeContainerFill = 0.82 * p;
        cUp = 3.4;
        cLow = 3.4;
        break;
      }
      case 'outfeed-transport': {
        tankA = 0.48;
        tankB = 0.54;
        vesselWeightG = 750;
        fillWeightG = p < 0.25 ? 450 : 0;
        vessel = 0.42;
        cUp = 3.4;
        cLow = 3.4;
        activeContainerFill = 0.82;
        // Servo pushes filled container from nest (+0.02) onto outfeed (+0.18), then belt carries it toward +0.58
        if (p < 0.35) {
          const k = p / 0.35;
          activeContainerX = 0.02 + 0.16 * k;
          servoOffsetX = 0.02 + 0.16 * k;
        } else {
          const k = (p - 0.35) / 0.65;
          activeContainerX = 0.18 + 0.44 * k;
          servoOffsetX = 0.18 - 0.28 * k; // servo carriage returns to home
        }
        break;
      }
    }

    let status: TelemetrySnapshot['machineStatus'] = 'READY';
    if (stage.id === 'outfeed-transport' && stageProgress >= 1 && !isPlaying) {
      status = 'CYCLE COMPLETE';
    } else if (isPlaying) {
      status = 'RUNNING SEQUENCE';
    } else if (stageIndex > 0 || stageProgress > 0) {
      status = 'PAUSED';
    }

    return {
      stage,
      stageProgress,
      vesselWeightG: Number(vesselWeightG.toFixed(1)),
      fillWeightG: Number(fillWeightG.toFixed(1)),
      rpm,
      temperatureC,
      upperConductivity: Number(cUp.toFixed(2)),
      lowerConductivity: Number(cLow.toFixed(2)),
      machineStatus: status,
      tankALevel: tankA,
      tankBLevel: tankB,
      vesselLevel: vessel,
      fillingBottleLevel: activeContainerFill,
      pumpAActive: stage.id === 'dosing-a' && (isPlaying || stageProgress > 0),
      pumpBActive: stage.id === 'dosing-b' && (isPlaying || stageProgress > 0),
      mixerActive: stage.id === 'mixing' && (isPlaying || stageProgress > 0),
      solenoidOpen: stage.id === 'discharge-filling' && (isPlaying || stageProgress > 0),
      infeedRunning: stage.id === 'infeed-positioning' && (isPlaying || stageProgress > 0),
      outfeedRunning: stage.id === 'outfeed-transport' && (isPlaying || stageProgress > 0),
      servoOffsetX,
      activeContainerX,
      activeContainerFill,
    };
  }, [stageIndex, stageProgress, isPlaying]);

  return {
    isPlaying,
    stageIndex,
    stageProgress,
    telemetry,
    startDemo,
    pauseDemo,
    resetDemo,
    nextStage,
    jumpToStage,
  };
}
