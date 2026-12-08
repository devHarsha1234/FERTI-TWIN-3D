import React, { useState, useMemo } from 'react';
import {
  Search,
  Crosshair,
  X,
  ShieldAlert,
  Cpu,
  Wrench,
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  ChevronLeft,
  Eye,
  EyeOff,
  Focus,
  RotateCcw,
  Box,
  Hash,
  Cable,
} from 'lucide-react';
import {
  MachineComponentMeta,
  MACHINE_COMPONENTS,
  CATEGORY_LABELS,
} from '../data/machineComponents';
import { InspectionVisibilityMode } from '../hooks/useComponentInteraction';

interface ComponentInfoPanelProps {
  selectedComponent: MachineComponentMeta | null;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchResults: MachineComponentMeta[];
  onSelectComponent: (id: string | null) => void;
  onFocusComponent: (id: string) => void;
  inspectionVisibility: InspectionVisibilityMode;
  onChangeInspectionVisibility: (mode: InspectionVisibilityMode) => void;
  onRestoreAll: () => void;
  onReturnToFullMachine: () => void;
  showConnections: boolean;
  onToggleConnections: () => void;
}

export const ComponentInfoPanel: React.FC<ComponentInfoPanelProps> = ({
  selectedComponent,
  searchQuery,
  onSearchChange,
  searchResults,
  onSelectComponent,
  onFocusComponent,
  inspectionVisibility,
  onChangeInspectionVisibility,
  onRestoreAll,
  onReturnToFullMachine,
  showConnections,
  onToggleConnections,
}) => {
  const [directoryFilter, setDirectoryFilter] = useState<'all' | 'sensors-small' | 'specified'>(
    'all'
  );

  const specifiedCount = useMemo(
    () => MACHINE_COMPONENTS.filter((c) => c.selectionStatus === 'Specified').length,
    []
  );

  const smallCount = useMemo(
    () =>
      MACHINE_COMPONENTS.filter((c) => c.isSmallComponent || c.category === 'sensors').length,
    []
  );

  const displayedList = useMemo(() => {
    if (directoryFilter === 'specified') {
      return searchResults.filter((c) => c.selectionStatus === 'Specified');
    }
    if (directoryFilter === 'sensors-small') {
      return searchResults.filter((c) => c.isSmallComponent || c.category === 'sensors');
    }
    return searchResults;
  }, [searchResults, directoryFilter]);

  const statusBadge = (status: MachineComponentMeta['selectionStatus']) => {
    if (status === 'Specified') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> Specified
        </span>
      );
    }
    if (status === 'Provisional') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
          <Clock className="w-3 h-3" /> Provisional
        </span>
      );
    }
    if (status === 'To be finalised') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-300">
          <Clock className="w-3 h-3" /> To be finalised
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
        <AlertCircle className="w-3 h-3" /> Standard Industrial
      </span>
    );
  };

  return (
    <aside className="w-72 lg:w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex flex-col h-full overflow-hidden">
      {/* Search Header */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {selectedComponent ? 'Component Inspection' : 'Component Directory'}
          </h2>
          <span className="text-[11px] font-mono text-slate-500">
            {MACHINE_COMPONENTS.length} items
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search PT100, EC, FX5U, HG-KNS-23, MR-JET, conveyor..."
            className="w-full pl-8 pr-7 py-1.5 text-xs rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-brand-red/30 focus:border-brand-red"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {searchQuery.trim().length > 0 && selectedComponent && (
          <div className="mt-2 max-h-36 overflow-y-auto rounded border border-slate-200 bg-white divide-y divide-slate-100 shadow-sm">
            {searchResults.length === 0 ? (
              <div className="p-2 text-[11px] text-slate-500">No matching components</div>
            ) : (
              searchResults.slice(0, 8).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onFocusComponent(c.id)}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-slate-50 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium text-slate-800 truncate">
                    #{c.calloutNumber} {c.shortName}
                  </span>
                  <span className="text-[10px] text-brand-red font-semibold shrink-0">
                    Inspect
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Selected Component Details OR Component Directory */}
      {selectedComponent ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectComponent(null)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Deselect / Directory
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onFocusComponent(selectedComponent.id)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-semibold transition-colors"
              >
                <Crosshair className="w-3 h-3" /> Close-Up
              </button>
              <button
                type="button"
                onClick={onReturnToFullMachine}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-semibold transition-colors"
              >
                <Box className="w-3 h-3" /> Full Machine
              </button>
            </div>
          </div>

          {/* 1. Component Name & 2. Category/Subsystem */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-mono font-bold text-brand-red">
                #{selectedComponent.calloutNumber} · {selectedComponent.id}
              </span>
              {statusBadge(selectedComponent.selectionStatus)}
            </div>
            <h3 className="text-sm font-bold text-slate-900 leading-snug">
              {selectedComponent.name}
            </h3>
            <div className="mt-1.5 text-[11px] text-slate-600 font-medium">
              Category / Subsystem: <strong>{CATEGORY_LABELS[selectedComponent.category]}</strong>
            </div>
            {selectedComponent.statusDetail && (
              <div className="mt-1.5 px-2 py-1 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-900">
                {selectedComponent.statusDetail}
              </div>
            )}
          </div>

          {/* Inspection Visibility Controls */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Inspection Visibility
              </span>
              {inspectionVisibility !== 'normal' && (
                <button
                  type="button"
                  onClick={onRestoreAll}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-brand-red hover:underline"
                >
                  <RotateCcw className="w-3 h-3" /> Restore All
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => onChangeInspectionVisibility('isolate')}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  inspectionVisibility === 'isolate'
                    ? 'bg-brand-red border-brand-red text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Focus className="w-3 h-3" /> Isolate Selected
              </button>
              <button
                type="button"
                onClick={() => onChangeInspectionVisibility('hide-surrounding')}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  inspectionVisibility === 'hide-surrounding'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <EyeOff className="w-3 h-3" /> Hide Surrounding
              </button>
              <button
                type="button"
                onClick={() => onChangeInspectionVisibility('transparent-surrounding')}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  inspectionVisibility === 'transparent-surrounding'
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Eye className="w-3 h-3" /> Ghost Surrounding
              </button>
              <button
                type="button"
                onClick={onRestoreAll}
                className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded border text-[10px] font-semibold transition-colors ${
                  inspectionVisibility === 'normal'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <RotateCcw className="w-3 h-3" /> Restore All
              </button>
            </div>

            <label className="flex items-center justify-between pt-1 border-t border-slate-200 text-[11px] text-slate-700 cursor-pointer">
              <span className="font-medium">Show mounting &amp; connection points</span>
              <input
                type="checkbox"
                checked={showConnections}
                onChange={onToggleConnections}
                className="rounded border-slate-300 text-brand-red focus:ring-brand-red"
              />
            </label>
          </div>

          {/* Structured Component Dossier */}
          <div className="space-y-2.5 text-xs">
            <InfoField
              icon={<Activity className="w-3.5 h-3.5 text-brand-red" />}
              label="Purpose"
              value={`${selectedComponent.purpose} ${selectedComponent.systemRole}`}
            />
            <InfoField
              icon={<Wrench className="w-3.5 h-3.5 text-slate-600" />}
              label="Proposed Specifications"
              value={selectedComponent.technicalSpecs || 'To be finalised'}
            />
            <InfoField
              icon={<Hash className="w-3.5 h-3.5 text-slate-600" />}
              label="Quantity"
              value={selectedComponent.quantity || 'To be finalised'}
            />
            <InfoField
              icon={<Cable className="w-3.5 h-3.5 text-sky-600" />}
              label="Connections & Interface Information"
              value={`${selectedComponent.controllerInterface} | Signal/Power: ${selectedComponent.signalType}`}
            />
            <InfoField
              icon={<Cpu className="w-3.5 h-3.5 text-indigo-600" />}
              label="Working Principle & Location"
              value={`${selectedComponent.workingPrinciple} Location: ${selectedComponent.physicalLocation}`}
            />
            <InfoField
              icon={<AlertCircle className="w-3.5 h-3.5 text-amber-600" />}
              label="Mechanical & Electrical Notes"
              value={selectedComponent.considerations}
            />
            <div className="rounded-md border border-red-200 bg-red-50/70 p-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-red-800 mb-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Safety Considerations
              </div>
              <p className="text-[11px] text-red-950 leading-relaxed">
                {selectedComponent.safetyConsiderations}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto flex flex-col">
          <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1 bg-white sticky top-0 z-10">
            <button
              type="button"
              onClick={() => setDirectoryFilter('all')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                directoryFilter === 'all'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All ({MACHINE_COMPONENTS.length})
            </button>
            <button
              type="button"
              onClick={() => setDirectoryFilter('sensors-small')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                directoryFilter === 'sensors-small'
                  ? 'bg-emerald-700 border-emerald-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Sensors &amp; Small ({smallCount})
            </button>
            <button
              type="button"
              onClick={() => setDirectoryFilter('specified')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                directoryFilter === 'specified'
                  ? 'bg-sky-700 border-sky-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Mitsubishi ({specifiedCount})
            </button>
          </div>

          <div className="px-3 py-1.5 bg-slate-50/60 border-b border-slate-100 text-[10px] text-slate-500">
            Click any 3D component or choose from the directory to inspect details.
          </div>

          <div className="divide-y divide-slate-100">
            {displayedList.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onFocusComponent(c.id)}
                className="w-full text-left px-3 py-2 hover:bg-slate-50 transition-colors flex items-start justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold text-slate-400">
                      #{c.calloutNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 group-hover:text-brand-red truncate">
                      {c.shortName}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    {CATEGORY_LABELS[c.category]} · {c.quantity}
                  </div>
                </div>
                <Crosshair className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-red shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};

const InfoField: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <div className="rounded-md border border-slate-200/80 bg-white p-2.5">
    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
      {icon}
      <span>{label}</span>
    </div>
    <p className="text-[11px] text-slate-700 leading-relaxed">{value}</p>
  </div>
);
