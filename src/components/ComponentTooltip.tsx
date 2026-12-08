import React from 'react';
import { MachineComponentMeta, CATEGORY_LABELS } from '../data/machineComponents';

interface ComponentTooltipProps {
  component: MachineComponentMeta | null;
  pos: { x: number; y: number };
}

export const ComponentTooltip: React.FC<ComponentTooltipProps> = ({ component, pos }) => {
  if (!component) return null;

  const tooltipW = 300;
  const tooltipH = 225;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
  const rightSafeMargin = vw >= 1280 ? 396 : vw >= 1024 ? 332 : 296;

  // Prefer keeping the tooltip inside the 3D viewport area without covering the right directory
  const maxRight = Math.max(tooltipW + 16, vw - rightSafeMargin);
  const preferredLeft =
    pos.x + 18 + tooltipW > maxRight ? pos.x - tooltipW - 14 : pos.x + 18;
  const left = Math.min(Math.max(12, preferredLeft), vw - tooltipW - 16);
  const top = Math.min(pos.y + 18, vh - tooltipH - 16);

  return (
    <div
      className="fixed z-50 pointer-events-none w-[300px] rounded-lg bg-white/95 backdrop-blur-sm border border-slate-300 shadow-xl p-3 text-xs text-slate-800"
      style={{ left, top: Math.max(12, top) }}
    >
      <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-slate-200">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            #{component.calloutNumber} · {CATEGORY_LABELS[component.category]}
          </div>
          <div className="font-semibold text-slate-900 text-[13px] leading-snug">
            {component.name}
          </div>
        </div>
        <span className="shrink-0 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-mono">
          Qty: {component.quantity}
        </span>
      </div>

      <div className="mt-2 space-y-1.5 leading-relaxed text-[11px]">
        <div>
          <span className="font-semibold text-slate-900">Status: </span>
          <span className="text-slate-700 font-medium">
            {component.statusDetail ?? component.selectionStatus}
          </span>
        </div>
        <div>
          <span className="font-semibold text-slate-900">Purpose: </span>
          <span className="text-slate-600">{component.purpose}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900">Proposed Specs: </span>
          <span className="text-slate-600 line-clamp-2">{component.technicalSpecs}</span>
        </div>
        <div>
          <span className="font-semibold text-slate-900">Interface: </span>
          <span className="text-slate-600">{component.controllerInterface}</span>
        </div>
      </div>

      <div className="mt-2 pt-1 border-t border-slate-100 text-[10px] font-medium text-brand-red">
        Click component to inspect full specifications
      </div>
    </div>
  );
};
