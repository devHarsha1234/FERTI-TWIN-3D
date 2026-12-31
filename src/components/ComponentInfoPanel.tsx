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
  HelpCircle,
  Sliders,
  AlertTriangle,
  Network,
  Ruler,
} from 'lucide-react';
import {
  MachineComponentMeta,
  MACHINE_COMPONENTS,
  CATEGORY_LABELS,
} from '../data/machineComponents';
import { MACHINE_ENVELOPE } from '../config/machineConfig';
import { type DimensionStatus } from '../data/componentDimensions';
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
  const [directoryFilter, setDirectoryFilter] = useState<'all' | 'sensors-small' | 'finalized'>(
    'all'
  );

  const finalizedCount = useMemo(
    () => MACHINE_COMPONENTS.filter((c) => c.selectionStatus === 'Finalized').length,
    []
  );

  const smallCount = useMemo(
    () =>
      MACHINE_COMPONENTS.filter((c) => c.isSmallComponent || c.category === 'sensors').length,
    []
  );

  const displayedList = useMemo(() => {
    if (directoryFilter === 'finalized') {
      return searchResults.filter((c) => c.selectionStatus === 'Finalized');
    }
    if (directoryFilter === 'sensors-small') {
      return searchResults.filter((c) => c.isSmallComponent || c.category === 'sensors');
    }
    return searchResults;
  }, [searchResults, directoryFilter]);

  const statusBadge = (status: MachineComponentMeta['selectionStatus']) => {
    if (status === 'Finalized') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3 h-3" /> Finalized
        </span>
      );
    }
    if (status === 'Proposed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200">
          <AlertCircle className="w-3 h-3" /> Proposed
        </span>
      );
    }
    if (status === 'Optional') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
          <Clock className="w-3 h-3" /> Optional
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3 h-3" /> Pending specification
      </span>
    );
  };

  const dimStatusBadge = (status: DimensionStatus) => {
    if (status === 'VERIFIED') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
          VERIFIED
        </span>
      );
    }
    if (status === 'UNKNOWN') {
      return (
        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
          UNKNOWN
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
        PROVISIONAL
      </span>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Search Header */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/70 shrink-0">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {selectedComponent ? 'Component Engineering Dossier' : 'Component Directory'}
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
            placeholder="Search KNO3, MKP, HX711, ESP32, MAX31865, EC, FX5U..."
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

      {/* Selected 12-Point Component Card OR Directory List */}
      {selectedComponent ? (
        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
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

          {/* 1 & 12. Name & Status */}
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
            <div className="mt-1 text-[11px] text-slate-600 font-medium">
              Subsystem: <strong>{CATEGORY_LABELS[selectedComponent.category]}</strong> · Qty:{' '}
              <strong>{selectedComponent.quantity}</strong>
            </div>
            {selectedComponent.statusDetail && (
              <div className="mt-1.5 px-2 py-1 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-900">
                {selectedComponent.statusDetail}
              </div>
            )}
          </div>

          {/* MANDATORY DIMENSION DISPLAY PANEL (Section 8) */}
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-950">
                <Ruler className="w-3.5 h-3.5 text-indigo-700" /> Physical Dimensions
              </div>
              {dimStatusBadge(selectedComponent.dimensions.dimensionStatus)}
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px] bg-white rounded border border-indigo-100 p-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-500">Component ID</span>
                <span className="font-mono font-semibold text-slate-800">{selectedComponent.id}</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-500">Quantity</span>
                <span className="font-semibold text-slate-800">{selectedComponent.quantity}</span>
              </div>
              <div className="col-span-2 flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-500">Manufacturer</span>
                <span className="font-semibold text-slate-800 text-right">
                  {selectedComponent.dimensions.manufacturer}
                </span>
              </div>
              <div className="col-span-2 flex items-center justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-500">Model / Type</span>
                <span className="font-semibold text-slate-800 text-right">
                  {selectedComponent.dimensions.modelNumber}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px]">Length (mm)</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedComponent.dimensions.lengthMm ?? '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px]">Width (mm)</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedComponent.dimensions.widthMm ?? '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[9px]">Height (mm)</span>
                <span className="font-mono font-bold text-slate-900">
                  {selectedComponent.dimensions.heightMm ?? '—'}
                </span>
              </div>
              {selectedComponent.dimensions.diameterMm !== undefined && (
                <div>
                  <span className="text-slate-500 block text-[9px]">Diameter (mm)</span>
                  <span className="font-mono font-bold text-slate-900">
                    {selectedComponent.dimensions.diameterMm}
                  </span>
                </div>
              )}
              {selectedComponent.dimensions.capacity && (
                <div className="col-span-2 border-t border-slate-100 pt-1">
                  <span className="text-slate-500 block text-[9px]">Capacity</span>
                  <span className="font-semibold text-slate-800">
                    {selectedComponent.dimensions.capacity}
                  </span>
                </div>
              )}
              {selectedComponent.dimensions.material && (
                <div className="col-span-2 border-t border-slate-100 pt-1">
                  <span className="text-slate-500 block text-[9px]">Material</span>
                  <span className="font-semibold text-slate-800">
                    {selectedComponent.dimensions.material}
                  </span>
                </div>
              )}
              {selectedComponent.dimensions.parentAssembly && (
                <div className="col-span-2 border-t border-slate-100 pt-1">
                  <span className="text-slate-500 block text-[9px]">Parent Structural Assembly</span>
                  <span className="font-semibold text-slate-800">
                    {selectedComponent.dimensions.parentAssembly}
                  </span>
                </div>
              )}
              {selectedComponent.dimensions.mountingMethod && (
                <div className="col-span-2 border-t border-slate-100 pt-1">
                  <span className="text-slate-500 block text-[9px]">Mounting Method</span>
                  <span className="text-slate-700 leading-snug">
                    {selectedComponent.dimensions.mountingMethod}
                  </span>
                </div>
              )}
              <div className="col-span-2 border-t border-slate-100 pt-1">
                <span className="text-slate-500 block text-[9px]">Mounting Position</span>
                <span className="text-slate-700 leading-snug">
                  {selectedComponent.dimensions.mounting}
                </span>
              </div>
              {selectedComponent.dimensions.note && (
                <div className="col-span-2 border-t border-slate-100 pt-1 text-[9px] text-indigo-900 font-medium">
                  {selectedComponent.dimensions.note}
                </div>
              )}
            </div>
          </div>

          {/* 3. WHY THIS COMPONENT? */}
          <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-900 mb-1">
              <HelpCircle className="w-3.5 h-3.5 text-sky-700" /> Why This Component?
            </div>
            <p className="text-[11px] text-slate-800 leading-relaxed">
              {selectedComponent.whySelected}
            </p>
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
              <span className="font-medium">Show 3D power, signal &amp; pneumatic wiring</span>
              <input
                type="checkbox"
                checked={showConnections}
                onChange={onToggleConnections}
                className="rounded border-slate-300 text-brand-red focus:ring-brand-red"
              />
            </label>
          </div>

          {/* Structured 12-Point Dossier */}
          <div className="space-y-2 text-xs">
            <InfoField
              icon={<Activity className="w-3.5 h-3.5 text-brand-red" />}
              label="2. Exact Role in FERTI-TWIN"
              value={`${selectedComponent.purpose} ${selectedComponent.systemRole}`}
            />
            <InfoField
              icon={<CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
              label="4. Problem It Solves"
              value={selectedComponent.problemSolved}
            />
            <InfoField
              icon={<Wrench className="w-3.5 h-3.5 text-slate-600" />}
              label="5. How It Works & Location"
              value={`${selectedComponent.workingPrinciple} Location: ${selectedComponent.physicalLocation}`}
            />
            <InfoField
              icon={<Cable className="w-3.5 h-3.5 text-sky-600" />}
              label="6. Connections to Other Components"
              value={selectedComponent.connectionsSummary}
            />
            <InfoField
              icon={<Hash className="w-3.5 h-3.5 text-indigo-600" />}
              label="7. Input & Output Signals"
              value={`${selectedComponent.signalType} (${selectedComponent.controllerInterface})`}
            />
            <InfoField
              icon={<Cpu className="w-3.5 h-3.5 text-slate-700" />}
              label="8. How the PLC Uses / Controls It"
              value={selectedComponent.plcUsage}
            />
            <InfoField
              icon={<Network className="w-3.5 h-3.5 text-cyan-600" />}
              label="9. How the Digital Twin Uses It"
              value={selectedComponent.digitalTwinUsage}
            />
            <InfoField
              icon={<Sliders className="w-3.5 h-3.5 text-slate-600" />}
              label="10. Important Selection Criteria & Specs"
              value={`${selectedComponent.selectionCriteria} (${selectedComponent.technicalSpecs})`}
            />
            <InfoField
              icon={<AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
              label="11. Technical Limitations"
              value={selectedComponent.technicalLimitations}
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
              onClick={() => setDirectoryFilter('finalized')}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                directoryFilter === 'finalized'
                  ? 'bg-sky-700 border-sky-700 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Finalized ({finalizedCount})
            </button>
          </div>

          <div className="px-3 py-2 bg-slate-900 text-white border-b border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1">
                <Ruler className="w-3.5 h-3.5 text-brand-red" /> Machine Envelope
              </span>
              <span className="font-mono text-emerald-400 font-semibold">≤ 4 ft Validated</span>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10px] font-mono">
              <div>L: <strong>{MACHINE_ENVELOPE.targetLengthMm} mm</strong> ({MACHINE_ENVELOPE.actualLengthMm})</div>
              <div>W: <strong>{MACHINE_ENVELOPE.targetWidthMm} mm</strong> ({MACHINE_ENVELOPE.actualWidthMm})</div>
              <div>H: <strong>{MACHINE_ENVELOPE.targetHeightMm} mm</strong> ({MACHINE_ENVELOPE.actualHeightMm})</div>
              <div>Max: <strong>{MACHINE_ENVELOPE.absoluteMaxHeightMm} mm</strong></div>
            </div>
            <div className="text-[9px] text-slate-300 leading-snug border-t border-slate-700/80 pt-1">
              MS Frame: 640×310×1125 mm · Compact Cabinet: 300×260×860 mm · Conveyor: 500×120×Ø40 (180 mm deck)
            </div>
          </div>

          <div className="px-3 py-1.5 bg-slate-50/60 border-b border-slate-100 text-[10px] text-slate-500">
            Click any 3D component or choose from the directory to open its dimensions &amp; 12-point dossier.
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
                    {c.selectionStatus} · {CATEGORY_LABELS[c.category]}
                  </div>
                </div>
                <Crosshair className="w-3.5 h-3.5 text-slate-300 group-hover:text-brand-red shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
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
