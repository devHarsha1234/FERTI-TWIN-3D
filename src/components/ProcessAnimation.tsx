import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import { PROCESS_STAGES } from '../data/processStages';
import {
  BatchRecipe,
  DEFAULT_RECIPE,
  SimulationPhase,
  TelemetrySnapshot,
} from '../utils/simulationEngine';
import { calculateMixtureColor } from '../utils/liquidColorMixing';

interface ProcessAnimationProps {
  phase: SimulationPhase;
  isPlaying: boolean;
  stageIndex: number;
  stageProgress: number;
  recipe: BatchRecipe;
  telemetry: TelemetrySnapshot;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onNext: () => void;
  onJumpStage: (idx: number) => void;
  onUpdateRecipe: (partial: Partial<BatchRecipe>) => void;
}

export const ProcessAnimation: React.FC<ProcessAnimationProps> = ({
  phase,
  isPlaying,
  stageIndex,
  stageProgress,
  recipe,
  telemetry,
  onStart,
  onPause,
  onReset,
  onNext,
  onJumpStage,
  onUpdateRecipe,
}) => {
  const currentStage = PROCESS_STAGES[stageIndex];
  const isIdle = phase === 'idle';
  const isComplete = phase === 'complete';
  const recipeLocked = phase === 'active';

  const mixResult = calculateMixtureColor(
    { color: recipe.colorA, volumeMl: recipe.volumeA },
    { color: recipe.colorB, volumeMl: recipe.volumeB }
  );

  const isDefaultRecipe =
    recipe.colorA === DEFAULT_RECIPE.colorA &&
    recipe.colorB === DEFAULT_RECIPE.colorB &&
    recipe.volumeA === DEFAULT_RECIPE.volumeA &&
    recipe.volumeB === DEFAULT_RECIPE.volumeB;

  const startLabel = isComplete
    ? 'Run Next Cycle'
    : phase === 'active'
    ? 'Resume'
    : 'Start Sequence';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Operating Sequence
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          {isIdle
            ? 'IDLE (Ready)'
            : isComplete
            ? `Cycle #${telemetry.batchNumber} Complete`
            : `Stage ${stageIndex + 1}/${PROCESS_STAGES.length}`}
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
          title="Step to next operating stage"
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
              <span>IDLE — Ready for Batch #{telemetry.batchNumber}</span>
              <span className="font-mono text-[10px] text-slate-400">0%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1.5">
              <div className="h-full bg-slate-300 w-0" />
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Mixing vessel empty, Tanks A &amp; B full, solenoid closed, and empty containers
              staged on Infeed Conveyor. Press <strong>Start Sequence</strong> or{' '}
              <strong>Next</strong> to run.
            </p>
          </>
        ) : isComplete ? (
          <>
            <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800 mb-1">
              <span>CYCLE COMPLETE — Batch #{telemetry.batchNumber} Delivered</span>
              <span className="font-mono text-[10px] text-emerald-600">100%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-emerald-100 overflow-hidden mb-1.5">
              <div className="h-full bg-emerald-600 w-full" />
            </div>
            <p className="text-[10px] text-slate-600 leading-snug">
              Container filled with mixture <span className="font-mono">{mixResult.hex}</span> and
              indexed onto the Collection Deck ({telemetry.completedContainers.length} completed).
              Press <strong>Run Next Cycle</strong> or <strong>Reset</strong>.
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
            <p className="text-[10px] text-slate-500 mt-1 font-mono">
              {currentStage.sequenceSteps}
            </p>
          </>
        )}
      </div>

      {/* 7-Stage Stepper */}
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
                {idx + 1}. {st.shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Batch Recipe & Optical-Density Mixing Preview */}
      <div className="rounded-md border border-slate-200 bg-white p-2 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">
            <FlaskConical className="w-3 h-3 text-brand-red" />
            <span>Batch Recipe &amp; Mixing</span>
          </div>
          {!isDefaultRecipe && !recipeLocked && (
            <button
              type="button"
              onClick={() => onUpdateRecipe(DEFAULT_RECIPE)}
              className="text-[10px] font-semibold text-brand-red hover:underline"
            >
              Default 1:1
            </button>
          )}
        </div>

        <div className="space-y-1.5 text-[10px]">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 font-medium text-slate-700 shrink-0">
              <input
                type="color"
                aria-label="Ingredient A color"
                disabled={recipeLocked}
                value={recipe.colorA}
                onChange={(e) => onUpdateRecipe({ colorA: e.target.value })}
                className="w-4 h-4 rounded border border-slate-300 cursor-pointer disabled:opacity-50 p-0 bg-transparent"
              />
              <span>Ing. A</span>
            </label>
            <input
              type="range"
              aria-label="Ingredient A volume"
              min={0}
              max={800}
              step={50}
              disabled={recipeLocked}
              value={recipe.volumeA}
              onChange={(e) => onUpdateRecipe({ volumeA: Number(e.target.value) })}
              className="flex-1 accent-blue-600 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-slate-700 w-12 text-right">
              {recipe.volumeA} mL
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 font-medium text-slate-700 shrink-0">
              <input
                type="color"
                aria-label="Ingredient B color"
                disabled={recipeLocked}
                value={recipe.colorB}
                onChange={(e) => onUpdateRecipe({ colorB: e.target.value })}
                className="w-4 h-4 rounded border border-slate-300 cursor-pointer disabled:opacity-50 p-0 bg-transparent"
              />
              <span>Ing. B</span>
            </label>
            <input
              type="range"
              aria-label="Ingredient B volume"
              min={0}
              max={800}
              step={50}
              disabled={recipeLocked}
              value={recipe.volumeB}
              onChange={(e) => onUpdateRecipe({ volumeB: Number(e.target.value) })}
              className="flex-1 accent-yellow-500 disabled:opacity-50"
            />
            <span className="font-mono font-semibold text-slate-700 w-12 text-right">
              {recipe.volumeB} mL
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 text-[10px]">
          <div className="flex items-center gap-1.5">
            <span
              className="w-4 h-4 rounded border border-slate-300 shrink-0 shadow-inner"
              style={{ backgroundColor: mixResult.hex }}
              title={`Calculated mixture color ${mixResult.hex}`}
            />
            <span className="font-semibold text-slate-800">Mixture</span>
            <span className="font-mono text-slate-500">{mixResult.hex}</span>
          </div>
          <span className="font-mono text-slate-600">
            {Math.round(mixResult.ratioA * 100)}/{Math.round(mixResult.ratioB * 100)}% ·{' '}
            {mixResult.totalVolumeMl} mL
          </span>
        </div>

        {recipeLocked && (
          <div className="text-[9px] text-amber-700 font-medium">
            Recipe locked mid-cycle — Reset or finish cycle to edit proportions.
          </div>
        )}
      </div>
    </div>
  );
};
