import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  FlaskConical,
  Cog,
} from 'lucide-react';
import { PROCESS_STAGES } from '../data/processStages';
import {
  BatchRecipe,
  DEFAULT_RECIPE,
  SimulationPhase,
  TelemetrySnapshot,
} from '../utils/simulationEngine';
import {
  ConveyorConfig,
  DEFAULT_CONVEYOR_CONFIG,
  DEFAULT_TANK_CONFIG,
  TankConfig,
} from '../config/machineConfig';
import { calculateMixtureColor } from '../utils/liquidColorMixing';

interface ProcessAnimationProps {
  phase: SimulationPhase;
  isPlaying: boolean;
  stageIndex: number;
  stageProgress: number;
  recipe: BatchRecipe;
  conveyorConfig: ConveyorConfig;
  tankConfig: TankConfig;
  telemetry: TelemetrySnapshot;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onNext: () => void;
  onJumpStage: (idx: number) => void;
  onUpdateRecipe: (partial: Partial<BatchRecipe>) => void;
  onUpdateConveyorConfig: (partial: Partial<ConveyorConfig>) => void;
  onUpdateTankConfig: (partial: Partial<TankConfig>) => void;
}

export const ProcessAnimation: React.FC<ProcessAnimationProps> = ({
  phase,
  isPlaying,
  stageIndex,
  stageProgress,
  recipe,
  conveyorConfig,
  tankConfig,
  telemetry,
  onStart,
  onPause,
  onReset,
  onNext,
  onJumpStage,
  onUpdateRecipe,
  onUpdateConveyorConfig,
  onUpdateTankConfig,
}) => {
  const currentStage = PROCESS_STAGES[stageIndex];
  const isIdle = phase === 'idle';
  const isComplete = phase === 'complete';
  const recipeLocked = phase === 'active';

  const mixResult = calculateMixtureColor(
    { color: recipe.colorA, volumeMl: telemetry.targetMassAG },
    { color: recipe.colorB, volumeMl: telemetry.plannedTargetMassBG }
  );

  const isDefaultRecipe =
    recipe.targetBatchMassG === DEFAULT_RECIPE.targetBatchMassG &&
    recipe.ratioA === DEFAULT_RECIPE.ratioA &&
    recipe.ratioB === DEFAULT_RECIPE.ratioB &&
    recipe.mixerSpeedRpm === DEFAULT_RECIPE.mixerSpeedRpm &&
    recipe.colorA === DEFAULT_RECIPE.colorA &&
    recipe.colorB === DEFAULT_RECIPE.colorB;

  const startLabel = isComplete
    ? 'Run Next Cycle'
    : phase === 'active'
    ? 'Resume'
    : 'Start Sequence';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          PLC Process Sequence
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {isIdle
            ? '1. IDLE (Ready)'
            : isComplete
            ? `Cycle #${telemetry.batchNumber} Complete`
            : `${currentStage.code} (${stageIndex + 1}/${PROCESS_STAGES.length})`}
        </span>
      </div>

      {/* Transport Controls */}
      <div className="grid grid-cols-4 gap-1">
        {!isPlaying ? (
          <button
            type="button"
            onClick={onStart}
            className="col-span-2 flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold transition-colors"
          >
            <Play className="w-3.5 h-3.5" /> {startLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={onPause}
            className="col-span-2 flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold transition-colors"
          >
            <Pause className="w-3.5 h-3.5" /> Pause
          </button>
        )}

        <button
          type="button"
          onClick={onNext}
          title="Step to next PLC stage"
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5" /> Next
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset batch sequence, tank levels, vessel, and containers"
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Active Stage Description */}
      <div className="rounded-md border border-slate-200 bg-white p-2">
        {isIdle ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-800 mb-1">
              <span>1. IDLE — Tank Empty, Gate Safe</span>
              <span className="font-mono text-[10px] text-slate-400">0%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1.5">
              <div className="h-full bg-slate-300 w-0" />
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Common mixing tank empty ({telemetry.tareWeightG.toFixed(1)} g tare), KNO₃ &amp; MKP
              tanks ready, conveyor stopped, and pneumatic stopper gate in safe block position.
            </p>
          </>
        ) : isComplete ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800 mb-1">
              <span>CYCLE COMPLETE — {telemetry.batchIdLabel}</span>
              <span className="font-mono text-[10px] text-emerald-600">100%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-emerald-100 overflow-hidden mb-1.5">
              <div className="h-full bg-emerald-600 w-full" />
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Gated bottle filled &amp; conveyed to collection ({telemetry.completedContainers.length}{' '}
              completed). Press <strong>Run Next Cycle</strong> or <strong>Reset</strong>.
            </p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-800 mb-1">
              <span>{currentStage.title}</span>
              <span className="font-mono text-[10px] text-slate-500">
                {Math.round(stageProgress * 100)}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1.5">
              <div
                className="h-full bg-brand-red transition-all duration-100"
                style={{ width: `${Math.round(stageProgress * 100)}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">{currentStage.description}</p>
            {telemetry.isDosingSettling && (
              <div className="mt-1.5 rounded bg-sky-50 border border-sky-200 px-2 py-1 text-[9px] font-semibold text-sky-900">
                Dosing Paused · Fluid Settling ({telemetry.weightStabilityState}) via HX711 → ESP32
              </div>
            )}
            {telemetry.weightStabilityState === 'VIBRATION-AFFECTED' && (
              <div className="mt-1.5 rounded bg-amber-50 border border-amber-200 px-2 py-1 text-[9px] font-semibold text-amber-900">
                Mixing Vibration Active — Live Load Cell Non-Authoritative (Locked Batch Mass:{' '}
                {telemetry.capturedBatchMassG.toFixed(1)} g)
              </div>
            )}
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {currentStage.sequenceSteps}
            </p>
          </>
        )}
      </div>

      {/* Stage Quick Stepper */}
      <div className="grid grid-cols-2 gap-1">
        {PROCESS_STAGES.map((st, idx) => {
          const done = isComplete || (!isIdle && idx < stageIndex);
          const active = !isIdle && !isComplete && idx === stageIndex;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onJumpStage(idx)}
              className={`px-2 py-1 rounded border text-[10px] font-medium truncate transition-colors text-left flex items-center gap-1 ${
                active
                  ? 'bg-brand-red text-white border-brand-red'
                  : done
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title={st.title}
            >
              {done && <CheckCircle2 className="w-3 h-3 shrink-0" />}
              <span className="truncate">
                {idx + 2}. {st.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Gravimetric Mass-Ratio Recipe Configuration */}
      <div className="rounded-md border border-slate-200 bg-white p-2 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            <FlaskConical className="w-3 h-3 text-brand-red" />
            <span>Mass Recipe (KNO₃ : MKP)</span>
          </div>
          {!isDefaultRecipe && !recipeLocked && (
            <button
              type="button"
              onClick={() => onUpdateRecipe(DEFAULT_RECIPE)}
              className="text-[10px] font-semibold text-brand-red hover:underline"
            >
              Default 3:2 (500g)
            </button>
          )}
        </div>

        <div className="space-y-1.5 text-[10px]">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <span className="font-medium text-slate-700 shrink-0">Batch Mass</span>
            <input
              type="range"
              aria-label="Target batch mass grams"
              min={200}
              max={1000}
              step={50}
              disabled={recipeLocked}
              value={recipe.targetBatchMassG}
              onChange={(e) => onUpdateRecipe({ targetBatchMassG: Number(e.target.value) })}
              className="flex-1 min-w-[40px] accent-slate-800 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-slate-800 whitespace-nowrap shrink-0">
              {recipe.targetBatchMassG} g
            </span>
          </div>

          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <label className="flex items-center gap-1 font-medium text-slate-700 shrink-0">
              <input
                type="color"
                aria-label="KNO3 visualization color"
                disabled={recipeLocked}
                value={recipe.colorA}
                onChange={(e) => onUpdateRecipe({ colorA: e.target.value })}
                className="w-3.5 h-3.5 rounded border border-slate-300 cursor-pointer disabled:opacity-50 p-0 bg-transparent"
              />
              <span>KNO₃</span>
            </label>
            <input
              type="range"
              aria-label="KNO3 ratio part"
              min={1}
              max={5}
              step={1}
              disabled={recipeLocked}
              value={recipe.ratioA}
              onChange={(e) => onUpdateRecipe({ ratioA: Number(e.target.value) })}
              className="flex-1 min-w-[40px] accent-blue-600 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-blue-700 whitespace-nowrap shrink-0">
              {recipe.ratioA} ({telemetry.targetMassAG.toFixed(0)}g)
            </span>
          </div>

          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <label className="flex items-center gap-1 font-medium text-slate-700 shrink-0">
              <input
                type="color"
                aria-label="MKP visualization color"
                disabled={recipeLocked}
                value={recipe.colorB}
                onChange={(e) => onUpdateRecipe({ colorB: e.target.value })}
                className="w-3.5 h-3.5 rounded border border-slate-300 cursor-pointer disabled:opacity-50 p-0 bg-transparent"
              />
              <span>MKP</span>
            </label>
            <input
              type="range"
              aria-label="MKP ratio part"
              min={0}
              max={5}
              step={1}
              disabled={recipeLocked}
              value={recipe.ratioB}
              onChange={(e) => onUpdateRecipe({ ratioB: Number(e.target.value) })}
              className="flex-1 min-w-[40px] accent-yellow-500 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-amber-700 whitespace-nowrap shrink-0">
              {recipe.ratioB} ({telemetry.plannedTargetMassBG.toFixed(0)}g)
            </span>
          </div>

          <div className="flex items-center gap-1.5 pt-0.5 text-[10px]">
            <span className="font-semibold text-slate-700 whitespace-nowrap shrink-0">
              Servo Speed:
            </span>
            <input
              type="range"
              aria-label="HG-KNS23 Servo Mixing Speed"
              min={50}
              max={400}
              step={10}
              disabled={recipeLocked}
              value={recipe.mixerSpeedRpm}
              onChange={(e) => onUpdateRecipe({ mixerSpeedRpm: Number(e.target.value) })}
              className="flex-1 min-w-[40px] accent-rose-600 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-slate-800 whitespace-nowrap shrink-0">
              {recipe.mixerSpeedRpm} RPM
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span
              className="w-4 h-4 rounded border border-slate-300 shrink-0 shadow-inner"
              style={{ backgroundColor: mixResult.hex }}
            />
            <span className="font-semibold text-slate-800">
              Ratio {recipe.ratioA}:{recipe.ratioB}
            </span>
            <span className="font-mono text-slate-500">{mixResult.hex}</span>
          </div>
          <span className="text-[9px] text-slate-500">HG-KNS23 1:1 Direct Servo</span>
        </div>

        {recipeLocked && (
          <div className="text-[9px] text-amber-700 font-medium">
            Recipe locked mid-cycle — Reset or finish cycle to edit mass ratio.
          </div>
        )}
      </div>

      {/* Configurable 500 mm Conveyor Kinematics & Sensor Controls */}
      <div className="rounded-md border border-slate-200 bg-white p-2 space-y-1.5 text-[10px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600">
            <Cog className="w-3 h-3 text-emerald-700" />
            <span>500 mm Conveyor Kinematics</span>
          </div>
          <button
            type="button"
            onClick={() => onUpdateConveyorConfig(DEFAULT_CONVEYOR_CONFIG)}
            className="text-[9px] font-semibold text-emerald-700 hover:underline"
          >
            Default Spec
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 font-mono text-[9px] bg-slate-50 rounded p-1.5 border border-slate-100">
          <div>
            Belt: <strong>{conveyorConfig.lengthMm}×{conveyorConfig.beltWidthMm}mm</strong>
          </div>
          <div>
            Deck/Ø: <strong>{conveyorConfig.deckHeightMm}/{conveyorConfig.rollerDiameterMm}mm</strong>
          </div>
          <div>
            Roller: <strong>{telemetry.conveyorKinematics.rollerRpm} RPM</strong>
          </div>
          <div>
            Vel: <strong>{telemetry.conveyorKinematics.beltVelocityMps.toFixed(3)} m/s</strong>
          </div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-700 shrink-0">Motor RPM</span>
          <input
            type="range"
            aria-label="Conveyor motor RPM"
            min={20}
            max={120}
            step={2}
            value={conveyorConfig.motorRpm}
            onChange={(e) => onUpdateConveyorConfig({ motorRpm: Number(e.target.value) })}
            className="flex-1 min-w-[40px] accent-emerald-700"
          />
          <span className="font-mono font-bold text-slate-800 shrink-0">
            {conveyorConfig.motorRpm}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-700 shrink-0">Pulley Teeth</span>
          <span className="font-mono text-slate-800">
            {conveyorConfig.drivingPulleyTeeth}T → {conveyorConfig.drivenPulleyTeeth}T
          </span>
        </div>

        <div className="text-[9px] text-slate-500">
          Belt fits {telemetry.conveyorKinematics.maxBottlesOnBeltOnly} tight (+210mm tray = 5–6)
        </div>
      </div>

      {/* Configurable HDPE Ingredient Tank Dimensions (Provisional) */}
      <div className="rounded-md border border-slate-200 bg-white p-2 space-y-1.5 text-[10px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 font-bold uppercase tracking-wider text-slate-600">
            <FlaskConical className="w-3 h-3 text-sky-700" />
            <span>HDPE Tank Size (Prov.)</span>
          </div>
          <button
            type="button"
            onClick={() => onUpdateTankConfig(DEFAULT_TANK_CONFIG)}
            className="text-[9px] font-semibold text-sky-700 hover:underline"
          >
            Reset ~2L
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 font-mono text-[9px] bg-slate-50 rounded p-1.5 border border-slate-100">
          <div>Cap: <strong>{tankConfig.capacityLiters.toFixed(1)} L × 2</strong></div>
          <div>Dims: <strong>Ø{tankConfig.diameterMm}×{tankConfig.heightMm}mm</strong></div>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-700 shrink-0">Ø mm</span>
          <input
            type="range"
            aria-label="Tank outer diameter"
            min={90}
            max={125}
            step={2}
            value={tankConfig.diameterMm}
            onChange={(e) => onUpdateTankConfig({ diameterMm: Number(e.target.value) })}
            className="flex-1 min-w-[40px] accent-sky-700"
          />
          <span className="font-mono font-bold text-slate-800 shrink-0">{tankConfig.diameterMm}</span>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <span className="text-slate-700 shrink-0">H mm</span>
          <input
            type="range"
            aria-label="Tank body height"
            min={170}
            max={245}
            step={5}
            value={tankConfig.heightMm}
            onChange={(e) => onUpdateTankConfig({ heightMm: Number(e.target.value) })}
            className="flex-1 min-w-[40px] accent-sky-700"
          />
          <span className="font-mono font-bold text-slate-800 shrink-0">{tankConfig.heightMm}</span>
        </div>
      </div>
    </div>
  );
};
