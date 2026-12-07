import React from 'react';
import { Play, Pause, RotateCcw, SkipForward, CheckCircle2 } from 'lucide-react';
import { PROCESS_STAGES } from '../data/processStages';

interface ProcessAnimationProps {
  isPlaying: boolean;
  stageIndex: number;
  stageProgress: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onNext: () => void;
  onJumpStage: (idx: number) => void;
}

export const ProcessAnimation: React.FC<ProcessAnimationProps> = ({
  isPlaying,
  stageIndex,
  stageProgress,
  onStart,
  onPause,
  onReset,
  onNext,
  onJumpStage,
}) => {
  const currentStage = PROCESS_STAGES[stageIndex];

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Operating Sequence Demo
        </span>
        <span className="text-[10px] font-mono text-slate-500">
          Stage {stageIndex + 1}/{PROCESS_STAGES.length}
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
            <Play className="w-3.5 h-3.5" /> Start Sequence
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
          title="Next operating stage"
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5" /> Next
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Reset sequence"
          className="flex items-center justify-center gap-1 py-1.5 px-2 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-medium transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Active Stage Description */}
      <div className="rounded-md border border-slate-200 bg-white p-2">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-800 mb-1">
          <span>{currentStage.title}</span>
          <span className="font-mono text-[10px] text-slate-500">
            {Math.round(stageProgress * 100)}%
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden mb-1.5">
          <div
            className="h-full bg-brand-red transition-all duration-150"
            style={{ width: `${Math.round(stageProgress * 100)}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-600 leading-snug">{currentStage.description}</p>
        <p className="text-[10px] text-slate-500 mt-1 font-mono">{currentStage.sequenceSteps}</p>
      </div>

      {/* 6-Stage Quick Stepper */}
      <div className="grid grid-cols-3 gap-1">
        {PROCESS_STAGES.map((st, idx) => {
          const done = idx < stageIndex;
          const active = idx === stageIndex;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => onJumpStage(idx)}
              className={`px-1.5 py-1 rounded border text-[10px] font-medium truncate transition-colors ${
                active
                  ? 'bg-brand-red text-white border-brand-red'
                  : done
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
              title={st.title}
            >
              {done && <CheckCircle2 className="w-2.5 h-2.5 inline mr-0.5" />}
              {st.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
};
