import React, { useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Layers,
  Cpu,
  Info,
  MousePointerClick,
  Focus,
  Eye,
  EyeOff,
  Box,
  Crosshair,
  Activity,
  Cable,
  BookOpen,
  FileText,
} from 'lucide-react';
import { useComponentInteraction } from './hooks/useComponentInteraction';
import { useMachineAnimation } from './hooks/useMachineAnimation';
import { MachineScene } from './components/MachineScene';
import { ComponentTooltip } from './components/ComponentTooltip';
import { ComponentInfoPanel } from './components/ComponentInfoPanel';
import { ViewSelector } from './components/ViewSelector';
import { LayerVisibility } from './components/LayerVisibility';
import { ProcessAnimation } from './components/ProcessAnimation';
import { DigitalTwinOverlay } from './components/DigitalTwinOverlay';
import { WiringLegendPanel } from './components/WiringLegendPanel';
import { EngineeringOutputsModal } from './components/EngineeringOutputsModal';
import { PRELIMINARY_DIMENSIONS_NOTICE } from './data/machineDimensions';

type RightPanelTab = 'inspector' | 'digital-twin' | 'wiring';

export function App() {
  const interaction = useComponentInteraction();
  const animation = useMachineAnimation();
  const [rightTab, setRightTab] = useState<RightPanelTab>('inspector');
  const [drawingsOpen, setDrawingsOpen] = useState(false);

  // Automatically reveal component dossier whenever a user selects a component in 3D or search
  useEffect(() => {
    if (interaction.selectedId) {
      setRightTab('inspector');
    }
  }, [interaction.selectedId]);

  const sceneInteractionProps = {
    selectedId: interaction.selectedId,
    hoveredId: interaction.hoveredId,
    isComponentVisible: interaction.isComponentVisible,
    onHover: interaction.handleHover,
    onSelect: interaction.handleSelect,
    viewMode: interaction.viewMode,
    disassemblyFactor: interaction.disassemblyFactor,
    inspectionVisibility: interaction.inspectionVisibility,
    showMajorLabels: interaction.showMajorLabels,
    showInspectionAids: interaction.showInspectionAids,
    showConnections: interaction.showConnections,
    showCallouts: interaction.showCallouts,
    activeStageComponents:
      animation.phase === 'active'
        ? animation.telemetry.stage.activeComponents
        : [],
  };

  const topStatusBadgeClass =
    animation.telemetry.machineStatus === 'RUNNING SEQUENCE'
      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
      : animation.telemetry.machineStatus === 'CYCLE COMPLETE'
      ? 'bg-sky-50 border-sky-300 text-sky-800'
      : animation.telemetry.machineStatus === 'PAUSED'
      ? 'bg-amber-50 border-amber-300 text-amber-800'
      : 'bg-slate-50 border-slate-200 text-slate-700';

  const topStatusDotClass =
    animation.telemetry.machineStatus === 'RUNNING SEQUENCE'
      ? 'bg-emerald-500 animate-pulse'
      : animation.telemetry.machineStatus === 'CYCLE COMPLETE'
      ? 'bg-sky-500'
      : animation.telemetry.machineStatus === 'PAUSED'
      ? 'bg-amber-500'
      : 'bg-slate-400';

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 text-slate-900 overflow-hidden">
      {/* TOP BAR */}
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded bg-slate-900 flex items-center justify-center shrink-0 border-b-2 border-brand-red">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm tracking-tight text-slate-900">
                FERTI-TWIN <span className="text-brand-red">3D</span>
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-600">
                AUTOMATIONX 2027 · GRAVIMETRIC DIGITAL TWIN
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate hidden md:block">
              KNO₃ + MKP Gravimetric Dosing · Dual EC + PT100 · FX5U PLC · Fixed-Speed Conveyor &amp;
              Pneumatic Stopper Gate
            </p>
          </div>
        </div>

        {/* Center/Right Top Bar Quick Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${topStatusBadgeClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${topStatusDotClass}`} />
            <span>{animation.telemetry.machineStatus}</span>
          </div>

          <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200">
            {(
              [
                ['assembled', 'Assembled'],
                ['exploded', 'Exploded'],
                ['transport', 'Transport'],
                ['transparent-vessel', 'Transparent'],
                ['panel-interior', 'Panel Interior'],
                ['sensor-placement', 'Sensors'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => interaction.changeViewMode(mode)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  interaction.viewMode === mode
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDrawingsOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-[11px] font-semibold"
          >
            <FileText className="w-3.5 h-3.5 text-brand-red" />
            <span>Drawings &amp; BOM (18)</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={animation.isPlaying ? animation.pauseDemo : animation.startDemo}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                animation.isPlaying
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-brand-red hover:bg-red-700 text-white'
              }`}
            >
              {animation.isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />{' '}
                  {animation.phase === 'complete'
                    ? 'Run Next Cycle'
                    : animation.phase === 'active'
                    ? 'Resume'
                    : 'Run Sequence'}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={animation.resetDemo}
              title="Reset sequence"
              className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-600"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT RAIL */}
        <aside className="w-64 lg:w-72 xl:w-80 shrink-0 bg-slate-50 border-r border-slate-200 flex flex-col h-full overflow-y-auto overflow-x-hidden p-3 space-y-4">
          <ViewSelector
            viewMode={interaction.viewMode}
            activePreset={interaction.activePreset}
            frameOnly={interaction.frameOnly}
            onToggleFrameOnly={interaction.toggleFrameOnly}
            disassemblyFactor={interaction.disassemblyFactor}
            onChangeDisassemblyFactor={interaction.setDisassemblyFactor}
            onChangeViewMode={interaction.changeViewMode}
            onCameraPreset={interaction.triggerCameraPreset}
            hasSelection={Boolean(interaction.selectedId)}
            onFocusSelected={() => {
              if (interaction.selectedId) interaction.focusComponent(interaction.selectedId);
            }}
            onResetCamera={() => interaction.triggerCameraPreset('iso')}
            showMajorLabels={interaction.showMajorLabels}
            onToggleMajorLabels={() => interaction.setShowMajorLabels((l) => !l)}
            showDimensions={interaction.showDimensions}
            onToggleDimensions={() => interaction.setShowDimensions((d) => !d)}
            showCallouts={interaction.showCallouts}
            onToggleCallouts={() => interaction.setShowCallouts((c) => !c)}
            showInspectionAids={interaction.showInspectionAids}
            onToggleInspectionAids={() => interaction.setShowInspectionAids((a) => !a)}
            showConnections={interaction.showConnections}
            onToggleConnections={() => interaction.setShowConnections((c) => !c)}
          />

          <div className="border-t border-slate-200 pt-3">
            <LayerVisibility
              visibleLayers={interaction.visibleLayers}
              onToggleLayer={interaction.toggleLayer}
              onSetAllLayers={interaction.setAllLayers}
              hiddenModules={interaction.hiddenModules}
              onToggleModuleVisibility={interaction.toggleModuleVisibility}
            />
          </div>

          <div className="border-t border-slate-200 pt-3">
            <ProcessAnimation
              phase={animation.phase}
              isPlaying={animation.isPlaying}
              stageIndex={animation.stageIndex}
              stageProgress={animation.stageProgress}
              recipe={animation.recipe}
              conveyorConfig={animation.conveyorConfig}
              tankConfig={animation.tankConfig}
              telemetry={animation.telemetry}
              onStart={animation.startDemo}
              onPause={animation.pauseDemo}
              onReset={animation.resetDemo}
              onNext={animation.nextStage}
              onJumpStage={animation.jumpToStage}
              onUpdateRecipe={animation.updateRecipe}
              onUpdateConveyorConfig={animation.updateConveyorConfig}
              onUpdateTankConfig={animation.updateTankConfig}
            />
          </div>

          <div className="border-t border-slate-200 pt-3">
            <DigitalTwinOverlay
              telemetry={animation.telemetry}
              anomalyScenario={animation.anomalyScenario}
              onChangeScenario={animation.setAnomalyScenario}
              compact
            />
          </div>
        </aside>

        {/* CENTER 3D VIEWPORT */}
        <main className="flex-1 relative min-w-0 h-full">
          <MachineScene
            interaction={sceneInteractionProps}
            cameraRequest={interaction.cameraRequest}
            telemetry={animation.telemetry}
            showDimensions={interaction.showDimensions}
            onUserCameraInteract={interaction.clearActivePreset}
          />

          <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none max-w-md z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/90 backdrop-blur-sm border border-slate-200 shadow-sm text-[11px] text-slate-700">
              <MousePointerClick className="w-3.5 h-3.5 text-brand-red shrink-0" />
              <span>
                <strong>Drag</strong> rotate · <strong>Scroll</strong> zoom ·{' '}
                <strong>Right-drag</strong> pan · <strong>Click</strong> inspect part
              </span>
            </div>

            {interaction.showDimensions && (
              <div className="flex items-start gap-1.5 px-2.5 py-1.5 rounded bg-amber-50/95 border border-amber-300 shadow-sm text-[10px] text-amber-950">
                <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                <span>{PRELIMINARY_DIMENSIONS_NOTICE}</span>
              </div>
            )}
          </div>

          {/* Bottom-left Active Mode & Inspection Bar */}
          <div className="absolute bottom-3 left-3 right-3 pointer-events-none z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <div className="px-2.5 py-1 rounded bg-slate-900/90 text-white text-[11px] font-medium flex items-center gap-1.5 shadow">
                <Layers className="w-3.5 h-3.5 text-brand-red" />
                <span>
                  Mode:{' '}
                  <strong className="capitalize">
                    {interaction.viewMode.replace('-', ' ')}
                  </strong>
                </span>
              </div>

              {(interaction.viewMode !== 'assembled' ||
                interaction.inspectionVisibility !== 'normal') && (
                <button
                  type="button"
                  onClick={interaction.returnToFullMachine}
                  className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-900 text-[11px] font-semibold shadow"
                >
                  <Box className="w-3.5 h-3.5 text-brand-red" />
                  Return to Full Machine
                </button>
              )}
            </div>

            {interaction.selectedComponent && (
              <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-2 py-1 rounded-lg bg-white/95 backdrop-blur-sm border border-slate-300 shadow-lg text-[11px]">
                <span className="font-mono font-bold text-brand-red px-1">
                  #{interaction.selectedComponent.calloutNumber}
                </span>
                <span className="font-semibold text-slate-900 pr-1 max-w-[160px] truncate">
                  {interaction.selectedComponent.shortName}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    interaction.focusComponent(interaction.selectedComponent!.id)
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-white hover:bg-slate-800 font-medium"
                >
                  <Crosshair className="w-3 h-3" /> Close-Up
                </button>

                <button
                  type="button"
                  onClick={() =>
                    interaction.setInspectionVisibility(
                      interaction.inspectionVisibility === 'isolate' ? 'normal' : 'isolate'
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium ${
                    interaction.inspectionVisibility === 'isolate'
                      ? 'bg-brand-red border-brand-red text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Focus className="w-3 h-3" /> Isolate
                </button>

                <button
                  type="button"
                  onClick={() =>
                    interaction.setInspectionVisibility(
                      interaction.inspectionVisibility === 'hide-surrounding'
                        ? 'normal'
                        : 'hide-surrounding'
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium ${
                    interaction.inspectionVisibility === 'hide-surrounding'
                      ? 'bg-slate-800 border-slate-800 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <EyeOff className="w-3 h-3" /> Hide Surround
                </button>

                <button
                  type="button"
                  onClick={() =>
                    interaction.setInspectionVisibility(
                      interaction.inspectionVisibility === 'transparent-surrounding'
                        ? 'normal'
                        : 'transparent-surrounding'
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-medium ${
                    interaction.inspectionVisibility === 'transparent-surrounding'
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Eye className="w-3 h-3" /> Ghost Surround
                </button>

                {interaction.inspectionVisibility !== 'normal' && (
                  <button
                    type="button"
                    onClick={interaction.restoreAllVisibility}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" /> Restore All
                  </button>
                )}
              </div>
            )}
          </div>
        </main>

        {/* RIGHT RAIL WITH TABBED WORKBENCH (INSPECTOR | DIGITAL TWIN | WIRING LEGEND) */}
        <aside className="w-72 lg:w-80 xl:w-96 shrink-0 bg-white border-l border-slate-200 flex flex-col h-full overflow-hidden">
          <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-100 p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setRightTab('inspector')}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-semibold transition-colors ${
                rightTab === 'inspector'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-brand-red" />
              <span>Inspector</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('digital-twin')}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-semibold transition-colors ${
                rightTab === 'digital-twin'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>Digital Twin</span>
            </button>
            <button
              type="button"
              onClick={() => setRightTab('wiring')}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-semibold transition-colors ${
                rightTab === 'wiring'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Cable className="w-3.5 h-3.5 text-sky-600" />
              <span>Wiring</span>
            </button>
          </div>

          {rightTab === 'inspector' && (
            <ComponentInfoPanel
              selectedComponent={interaction.selectedComponent}
              searchQuery={interaction.searchQuery}
              onSearchChange={interaction.setSearchQuery}
              searchResults={interaction.searchResults}
              onSelectComponent={interaction.handleSelect}
              onFocusComponent={interaction.focusComponent}
              inspectionVisibility={interaction.inspectionVisibility}
              onChangeInspectionVisibility={interaction.setInspectionVisibility}
              onRestoreAll={interaction.restoreAllVisibility}
              onReturnToFullMachine={interaction.returnToFullMachine}
              showConnections={interaction.showConnections}
              onToggleConnections={() => interaction.setShowConnections((c) => !c)}
            />
          )}

          {rightTab === 'digital-twin' && (
            <DigitalTwinOverlay
              telemetry={animation.telemetry}
              anomalyScenario={animation.anomalyScenario}
              onChangeScenario={animation.setAnomalyScenario}
            />
          )}

          {rightTab === 'wiring' && (
            <WiringLegendPanel
              showConnections={interaction.showConnections}
              onToggleConnections={() => interaction.setShowConnections((c) => !c)}
            />
          )}
        </aside>
      </div>

      <ComponentTooltip component={interaction.hoveredComponent} pos={interaction.hoverPos} />
      <EngineeringOutputsModal
        open={drawingsOpen}
        onClose={() => setDrawingsOpen(false)}
        tankConfig={animation.tankConfig}
        onCameraPreset={interaction.triggerCameraPreset}
        onChangeViewMode={interaction.changeViewMode}
      />
    </div>
  );
}

export default App;
