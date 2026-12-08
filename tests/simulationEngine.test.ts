import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceSimulation,
  computeTelemetrySnapshot,
  createInitialSimulationState,
  jumpSimulationToStage,
  pauseSimulation,
  resetSimulation,
  startSimulation,
  stepNextStage,
} from '../src/utils/simulationEngine.ts';
import { calculateMixtureColor } from '../src/utils/liquidColorMixing.ts';
import { PROCESS_STAGES } from '../src/data/processStages.ts';

test('initial IDLE state starts clean with empty vessel, empty containers, and stopped actuators', () => {
  const initial = createInitialSimulationState();
  const t = computeTelemetrySnapshot(initial);

  assert.equal(t.phase, 'idle');
  assert.equal(t.machineStatus, 'READY');
  assert.equal(t.vesselWeightG, 0);
  assert.equal(t.fillWeightG, 0);
  assert.equal(t.vesselLevel, 0);
  assert.equal(t.activeContainerFill, 0);
  assert.equal(t.completedContainers.length, 0);
  assert.equal(t.pumpAActive, false);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.mixerActive, false);
  assert.equal(t.solenoidOpen, false);
  assert.equal(t.infeedRunning, false);
  assert.equal(t.outfeedRunning, false);
});

test('full operating sequence transitions cleanly through all stages and preserves liquid colors', () => {
  const expectedMix = calculateMixtureColor(
    { color: '#2563EB', volumeMl: 500 },
    { color: '#FACC15', volumeMl: 500 }
  ).hex;

  let sim = startSimulation(createInitialSimulationState());
  assert.equal(sim.phase, 'active');
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'dosing-a');

  // Stage 1: Dosing A midpoint -> Pump A active, blue liquid entering, Tank A dropping
  sim = advanceSimulation(sim, 2.1); // ~50% of 4.2s
  // Advance carefully via small ticks
  sim = createInitialSimulationState();
  sim = startSimulation(sim);
  for (let i = 0; i < 21; i++) sim = advanceSimulation(sim, 0.1);
  let t = computeTelemetrySnapshot(sim);
  assert.equal(t.stage.id, 'dosing-a');
  assert.equal(t.pumpAActive, true);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.vesselUnifiedColor, '#2563EB');
  assert.ok(t.vesselWeightG > 200 && t.vesselWeightG < 300);

  // Advance through Stage 2 (dosing-b): Ingredient A remains intact beneath Ingredient B
  while (PROCESS_STAGES[sim.stageIndex].id === 'dosing-a') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'dosing-b');
  for (let i = 0; i < 21; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.pumpAActive, false);
  assert.equal(t.pumpBActive, true);
  assert.equal(t.isSeparatedIngredients, true);
  assert.ok(t.vesselLayerALevel > 0.3, 'Ingredient A layer must remain intact during B dosing');
  assert.ok(t.vesselLayerBLevel > 0.1, 'Ingredient B layer must grow during B dosing');
  assert.equal(t.vesselLayerAColor, '#2563EB');
  assert.equal(t.vesselLayerBColor, '#FACC15');

  // Advance into Stage 3 (mixing): agitator spins and mixBlend progresses smoothly 0 -> 1
  while (PROCESS_STAGES[sim.stageIndex].id === 'dosing-b') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'mixing');
  for (let i = 0; i < 25; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.mixerActive, true);
  assert.ok(t.rpm > 100);
  assert.ok(t.vesselMixBlend > 0.2 && t.vesselMixBlend < 0.8);

  // Advance to Stage 4 (final-mixture): homogeneous mixture color, mixer off
  while (PROCESS_STAGES[sim.stageIndex].id === 'mixing') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'final-mixture');
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.mixerActive, false);
  assert.equal(t.rpm, 0);
  assert.equal(t.isSeparatedIngredients, false);
  assert.equal(t.vesselUnifiedColor, expectedMix);
  assert.equal(t.vesselWeightG, 1000);

  // Advance to Stage 5 (container-positioning): servo advances container, solenoid still closed
  while (PROCESS_STAGES[sim.stageIndex].id === 'final-mixture') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'container-positioning');
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.infeedRunning, true);
  assert.equal(t.solenoidOpen, false);

  // Advance to Stage 6 (discharge-filling): mass conserved and mixture color retained
  while (PROCESS_STAGES[sim.stageIndex].id === 'container-positioning') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(PROCESS_STAGES[sim.stageIndex].id, 'discharge-filling');
  for (let i = 0; i < 24; i++) sim = advanceSimulation(sim, 0.1);
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.solenoidOpen, true);
  assert.equal(t.dischargeLiquidColor, expectedMix);
  assert.equal(t.activeContainerColor, expectedMix);
  assert.equal(t.activeContainerX, 0.02);
  assert.ok(Math.abs(t.vesselWeightG + t.fillWeightG - 1000) < 0.2);

  // Complete Stage 7 (outfeed-transport) -> CYCLE COMPLETE
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  t = computeTelemetrySnapshot(sim);
  assert.equal(t.phase, 'complete');
  assert.equal(t.machineStatus, 'CYCLE COMPLETE');
  assert.equal(t.solenoidOpen, false);
  assert.equal(t.outfeedRunning, false);
  assert.equal(t.completedContainers.length, 1);
  assert.equal(t.completedContainers[0].color, expectedMix);
});

test('pausing freezes all actuators without losing process progress or liquid levels', () => {
  let sim = startSimulation(createInitialSimulationState());
  for (let i = 0; i < 15; i++) sim = advanceSimulation(sim, 0.1);
  const beforePause = computeTelemetrySnapshot(sim);
  assert.equal(beforePause.pumpAActive, true);

  sim = pauseSimulation(sim);
  const paused = computeTelemetrySnapshot(sim);
  assert.equal(paused.machineStatus, 'PAUSED');
  assert.equal(paused.pumpAActive, false);
  assert.equal(paused.mixerActive, false);
  assert.equal(paused.solenoidOpen, false);
  assert.equal(paused.vesselWeightG, beforePause.vesselWeightG);
});

test('consecutive cycles preserve previous output containers and reset clears cleanly', () => {
  let sim = startSimulation(createInitialSimulationState());
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(sim.completedContainers.length, 1);

  // Change recipe for Cycle 2 (yellow-heavy)
  sim = {
    ...sim,
    recipe: { colorA: '#2563EB', volumeA: 200, colorB: '#FACC15', volumeB: 800 },
  };
  sim = startSimulation(sim);
  assert.equal(sim.batchNumber, 2);
  while (sim.phase === 'active') {
    sim = advanceSimulation(sim, 0.1);
  }
  assert.equal(sim.completedContainers.length, 2);
  assert.notEqual(sim.completedContainers[0].color, sim.completedContainers[1].color);

  // Reset wipes batch state back to IDLE
  sim = resetSimulation(sim);
  const resetSnap = computeTelemetrySnapshot(sim);
  assert.equal(resetSnap.phase, 'idle');
  assert.equal(resetSnap.completedContainers.length, 0);
  assert.equal(resetSnap.vesselWeightG, 0);
  assert.equal(resetSnap.tankALevel, 0.9);
  assert.equal(resetSnap.tankBLevel, 0.9);
});

test('zero-volume ingredient B keeps pump B inactive and mixture pure blue', () => {
  let sim = createInitialSimulationState({
    colorA: '#2563EB',
    volumeA: 500,
    colorB: '#FACC15',
    volumeB: 0,
  });
  sim = jumpSimulationToStage(sim, 1); // dosing-b
  sim = startSimulation(sim);
  const t = computeTelemetrySnapshot(sim);
  assert.equal(t.pumpBActive, false);
  assert.equal(t.finalMixtureColor, '#2563EB');

  const next = stepNextStage(createInitialSimulationState());
  assert.equal(next.stageIndex, 0);
  assert.equal(next.phase, 'active');
});
