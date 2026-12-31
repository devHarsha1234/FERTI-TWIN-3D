import React from 'react';
import {
  Camera,
  Box,
  Layers,
  Eye,
  Cpu,
  Gauge,
  Ruler,
  Hash,
  Crosshair,
  RotateCcw,
  Target,
  Cable,
  Tag,
  Truck,
  Grid as GridIcon,
} from 'lucide-react';
import { CameraPreset, ViewMode } from '../hooks/useComponentInteraction';

interface ViewSelectorProps {
  viewMode: ViewMode;
  activePreset: CameraPreset | null;
  frameOnly: boolean;
  onToggleFrameOnly: () => void;
  disassemblyFactor: number;
  onChangeDisassemblyFactor: (val: number) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  hasSelection: boolean;
  onFocusSelected: () => void;
  onResetCamera: () => void;
  showMajorLabels: boolean;
  onToggleMajorLabels: () => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  showCallouts: boolean;
  onToggleCallouts: () => void;
  showInspectionAids: boolean;
  onToggleInspectionAids: () => void;
  showConnections: boolean;
  onToggleConnections: () => void;
}

const PRESENTATION_VIEWS: { id: CameraPreset; label: string }[] = [
  { id: 'iso', label: '1. Full Machine' },
  { id: 'dosing', label: '2. Tanks & Dosing' },
  { id: 'mixing', label: '3. Mixing & Servo' },
  { id: 'filling', label: '4. Nozzle & Gate' },
  { id: 'conveyor', label: '5. Conveyor & Air' },
  { id: 'panel', label: '6. Electrical Cabinet' },
];

const ORTHO_VIEWS: { id: CameraPreset; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'rear', label: 'Rear' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'top', label: 'Top' },
  { id: 'closeup', label: 'Close-Up' },
];

const VIEW_MODES: { id: ViewMode; label: string; icon: React.ReactNode }[] = [
  { id: 'assembled', label: 'Assembled', icon: <Box className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'exploded', label: 'Exploded', icon: <Layers className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'transport', label: 'Transport', icon: <Truck className="w-3.5 h-3.5 shrink-0" /> },
  {
    id: 'transparent-vessel',
    label: 'Transparent',
    icon: <Eye className="w-3.5 h-3.5 shrink-0" />,
  },
  { id: 'panel-interior', label: 'Panel Interior', icon: <Cpu className="w-3.5 h-3.5 shrink-0" /> },
  { id: 'sensor-placement', label: 'Sensors View', icon: <Gauge className="w-3.5 h-3.5 shrink-0" /> },
];

export const ViewSelector: React.FC<ViewSelectorProps> = ({
  viewMode,
  activePreset,
  frameOnly,
  onToggleFrameOnly,
  disassemblyFactor,
  onChangeDisassemblyFactor,
  onChangeViewMode,
  onCameraPreset,
  hasSelection,
  onFocusSelected,
  onResetCamera,
  showMajorLabels,
  onToggleMajorLabels,
  showDimensions,
  onToggleDimensions,
  showCallouts,
  onToggleCallouts,
  showInspectionAids,
  onToggleInspectionAids,
  showConnections,
  onToggleConnections,
}) => {
  return (
    <div className="space-y-3">
      {/* 6 Station Camera Views */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Camera className="w-3.5 h-3.5 text-slate-600" />
            <span>Station Views</span>
          </div>
          <button
            type="button"
            onClick={onResetCamera}
            className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-brand-red"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 mb-1.5">
          {PRESENTATION_VIEWS.map((btn) => {
            const isActive = activePreset === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onCameraPreset(btn.id)}
                className={`px-2 py-1 rounded border text-[10px] font-semibold transition-colors text-left truncate ${
                  isActive
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-4 gap-1">
          {ORTHO_VIEWS.map((btn) => {
            const isActive = activePreset === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onCameraPreset(btn.id)}
                className={`px-1 py-1 rounded border text-[10px] font-medium whitespace-nowrap transition-colors text-center ${
                  isActive
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
          <button
            type="button"
            disabled={!hasSelection}
            onClick={onFocusSelected}
            className={`col-span-2 px-1.5 py-1 rounded border text-[10px] font-medium flex items-center justify-center gap-1 transition-colors ${
              hasSelection
                ? 'border-brand-red/40 bg-red-50 text-brand-red hover:bg-red-100'
                : 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Crosshair className="w-3 h-3" /> Focus Selected
          </button>
        </div>
      </div>

      {/* Assembly Modes */}
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
          Assembly &amp; Inspection Modes
        </div>
        <div className="grid grid-cols-2 gap-1">
          {VIEW_MODES.map((m) => {
            const active = viewMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeViewMode(m.id)}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded border text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {m.icon}
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>

        {(viewMode === 'exploded' || viewMode === 'transport') && (
          <div className="mt-1.5 p-2 rounded border border-slate-200 bg-white space-y-1 text-[10px]">
            <div className="flex items-center justify-between font-semibold text-slate-700">
              <span>{viewMode === 'transport' ? 'Module Pack Animation' : 'Explode Spread'}</span>
              <span className="font-mono text-brand-red">{Math.round(disassemblyFactor * 100)}%</span>
            </div>
            <input
              type="range"
              aria-label="Assembly disassembly factor"
              min={0}
              max={1}
              step={0.05}
              value={disassemblyFactor}
              onChange={(e) => onChangeDisassemblyFactor(Number(e.target.value))}
              className="w-full accent-brand-red"
            />
          </div>
        )}
      </div>

      {/* Label & Overlay Toggles */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleFrameOnly}
          className={`col-span-2 flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors ${
            frameOnly
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <GridIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Frame-Only View (2-Piece MS Structure)</span>
        </button>
        <button
          type="button"
          onClick={onToggleMajorLabels}
          className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded border text-[10px] font-medium whitespace-nowrap transition-colors ${
            showMajorLabels
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Tag className="w-3.5 h-3.5 shrink-0" />
          <span>Show Labels</span>
        </button>
        <button
          type="button"
          onClick={onToggleConnections}
          className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded border text-[10px] font-medium whitespace-nowrap transition-colors ${
            showConnections
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Cable className="w-3.5 h-3.5 shrink-0" />
          <span>Connections</span>
        </button>
        <button
          type="button"
          onClick={onToggleDimensions}
          className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border text-[11px] font-medium transition-colors ${
            showDimensions
              ? 'bg-brand-red border-brand-red text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Dimensions</span>
        </button>
        <button
          type="button"
          onClick={onToggleCallouts}
          className={`flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border text-[11px] font-medium transition-colors ${
            showCallouts
              ? 'bg-brand-red border-brand-red text-white'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Hash className="w-3.5 h-3.5" />
          <span>Callouts</span>
        </button>
        <button
          type="button"
          onClick={onToggleInspectionAids}
          className={`col-span-2 flex items-center justify-center gap-1.5 px-2 py-1 rounded border text-[10px] font-medium transition-colors ${
            showInspectionAids
              ? 'bg-emerald-700 border-emerald-700 text-white'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Target className="w-3 h-3" />
          <span>Small-Part Locator Rings ({showInspectionAids ? 'On' : 'Off'})</span>
        </button>
      </div>
    </div>
  );
};
