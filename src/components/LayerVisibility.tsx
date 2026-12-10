import React, { useMemo } from 'react';
import { Layers } from 'lucide-react';
import {
  ComponentCategory,
  CATEGORY_LABELS,
  MACHINE_COMPONENTS,
} from '../data/machineComponents';

interface LayerVisibilityProps {
  visibleLayers: Record<ComponentCategory, boolean>;
  onToggleLayer: (cat: ComponentCategory) => void;
  onSetAllLayers: (val: boolean) => void;
}

const ORDERED_CATEGORIES: ComponentCategory[] = [
  'mechanical',
  'fluid',
  'sensors',
  'conveyor-pneumatics',
  'electrical',
  'safety',
];

export const LayerVisibility: React.FC<LayerVisibilityProps> = ({
  visibleLayers,
  onToggleLayer,
  onSetAllLayers,
}) => {
  const counts = useMemo(() => {
    const map: Record<ComponentCategory, number> = {
      mechanical: 0,
      fluid: 0,
      sensors: 0,
      'conveyor-pneumatics': 0,
      electrical: 0,
      safety: 0,
    };
    MACHINE_COMPONENTS.forEach((c) => {
      map[c.category] += 1;
    });
    return map;
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <Layers className="w-3.5 h-3.5 text-slate-600" />
          <span>Subsystem Visibility</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-semibold">
          <button
            type="button"
            onClick={() => onSetAllLayers(true)}
            className="text-slate-600 hover:text-slate-900"
          >
            All
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={() => onSetAllLayers(false)}
            className="text-slate-600 hover:text-slate-900"
          >
            None
          </button>
        </div>
      </div>

      <div className="space-y-1">
        {ORDERED_CATEGORIES.map((cat) => {
          const checked = visibleLayers[cat];
          return (
            <label
              key={cat}
              className="flex items-center justify-between px-2 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer select-none"
            >
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleLayer(cat)}
                  className="rounded border-slate-300 text-brand-red focus:ring-brand-red"
                />
                <span className="text-[11px] font-medium text-slate-700">
                  {CATEGORY_LABELS[cat]}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">{counts[cat]}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};
