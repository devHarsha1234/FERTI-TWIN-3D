import { useState, useCallback, useMemo } from 'react';
import {
  ComponentCategory,
  MACHINE_COMPONENTS,
  COMPONENT_BY_ID,
  MachineComponentMeta,
} from '../data/machineComponents';

export type ViewMode =
  | 'assembled'
  | 'exploded'
  | 'transport'
  | 'transparent-vessel'
  | 'panel-interior'
  | 'sensor-placement';

export type InspectionVisibilityMode =
  | 'normal'
  | 'isolate'
  | 'hide-surrounding'
  | 'transparent-surrounding';

export type CameraPreset =
  | 'iso'
  | 'dosing'
  | 'mixing'
  | 'filling'
  | 'conveyor'
  | 'panel'
  | 'front'
  | 'rear'
  | 'left'
  | 'right'
  | 'top'
  | 'closeup'
  | 'transport'
  | 'custom-focus';

export interface CameraRequest {
  id: number;
  preset: CameraPreset;
  target?: [number, number, number];
  position?: [number, number, number];
}

const DEFAULT_LAYERS: Record<ComponentCategory, boolean> = {
  mechanical: true,
  fluid: true,
  sensors: true,
  'conveyor-pneumatics': true,
  electrical: true,
  safety: true,
};

export function useComponentInteraction() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLayers, setVisibleLayers] =
    useState<Record<ComponentCategory, boolean>>(DEFAULT_LAYERS);
  const [viewMode, setViewMode] = useState<ViewMode>('assembled');
  const [frameOnly, setFrameOnly] = useState(false);
  const [disassemblyFactor, setDisassemblyFactor] = useState(1);
  const [hiddenModules, setHiddenModules] = useState<Record<string, boolean>>({});
  const [inspectionVisibility, setInspectionVisibility] =
    useState<InspectionVisibilityMode>('normal');
  const [showMajorLabels, setShowMajorLabels] = useState(false);
  const [showInspectionAids, setShowInspectionAids] = useState(false);
  const [showConnections, setShowConnections] = useState(true);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showCallouts, setShowCallouts] = useState(false);
  const [cameraRequest, setCameraRequest] = useState<CameraRequest>({
    id: 1,
    preset: 'iso',
  });
  const [activePreset, setActivePreset] = useState<CameraPreset | null>('iso');

  const selectedComponent = useMemo(
    () => (selectedId ? COMPONENT_BY_ID[selectedId] ?? null : null),
    [selectedId]
  );

  const hoveredComponent = useMemo(
    () => (hoveredId ? COMPONENT_BY_ID[hoveredId] ?? null : null),
    [hoveredId]
  );

  const handleHover = useCallback((id: string | null, clientX?: number, clientY?: number) => {
    setHoveredId(id);
    if (id && clientX !== undefined && clientY !== undefined) {
      setHoverPos({ x: clientX, y: clientY });
    }
  }, []);

  const focusComponent = useCallback((id: string) => {
    const comp = COMPONENT_BY_ID[id];
    if (!comp) return;
    setSelectedId(id);
    setActivePreset('custom-focus');
    setVisibleLayers((prev) =>
      prev[comp.category] ? prev : { ...prev, [comp.category]: true }
    );
    setCameraRequest((prev) => ({
      id: prev.id + 1,
      preset: 'custom-focus',
      target: comp.focusTarget,
      position: [
        comp.focusTarget[0] + comp.focusCameraOffset[0],
        comp.focusTarget[1] + comp.focusCameraOffset[1],
        comp.focusTarget[2] + comp.focusCameraOffset[2],
      ],
    }));
  }, []);

  const handleSelect = useCallback(
    (id: string | null) => {
      if (!id) {
        setSelectedId(null);
        if (inspectionVisibility !== 'normal') {
          setInspectionVisibility('normal');
        }
        return;
      }
      focusComponent(id);
    },
    [focusComponent, inspectionVisibility]
  );

  const triggerCameraPreset = useCallback(
    (
      preset: CameraPreset,
      targetOverride?: [number, number, number],
      posOverride?: [number, number, number]
    ) => {
      if (preset === 'closeup' && selectedId && COMPONENT_BY_ID[selectedId]) {
        focusComponent(selectedId);
        return;
      }
      if (preset === 'panel') {
        setViewMode('panel-interior');
      } else if (preset === 'mixing') {
        setViewMode('transparent-vessel');
      } else if (
        preset === 'iso' &&
        (viewMode === 'panel-interior' || viewMode === 'transparent-vessel')
      ) {
        setViewMode('assembled');
      }
      setActivePreset(preset);
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset,
        target: targetOverride,
        position: posOverride,
      }));
    },
    [selectedId, focusComponent, viewMode]
  );

  const clearActivePreset = useCallback(() => {
    setActivePreset(null);
  }, []);

  const toggleLayer = useCallback((cat: ComponentCategory) => {
    setVisibleLayers((prev) => ({ ...prev, [cat]: !prev[cat] }));
  }, []);

  const setAllLayers = useCallback((val: boolean) => {
    setVisibleLayers({
      mechanical: val,
      fluid: val,
      sensors: val,
      'conveyor-pneumatics': val,
      electrical: val,
      safety: val,
    });
  }, []);

  const restoreAllVisibility = useCallback(() => {
    setInspectionVisibility('normal');
    setFrameOnly(false);
    setHiddenModules({});
    setAllLayers(true);
  }, [setAllLayers]);

  const returnToFullMachine = useCallback(() => {
    setInspectionVisibility('normal');
    setFrameOnly(false);
    setHiddenModules({});
    setAllLayers(true);
    setViewMode('assembled');
    setDisassemblyFactor(0);
    setActivePreset('iso');
    setCameraRequest((prev) => ({
      id: prev.id + 1,
      preset: 'iso',
    }));
  }, [setAllLayers]);

  const toggleModuleVisibility = useCallback((id: string) => {
    setHiddenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const toggleFrameOnly = useCallback(() => {
    setFrameOnly((prev) => !prev);
  }, []);

  const changeViewMode = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'exploded' || mode === 'transport') {
      setDisassemblyFactor(1);
    } else if (mode === 'assembled') {
      setDisassemblyFactor(0);
    }
    if (mode === 'transport') {
      setFrameOnly(false);
      setActivePreset('transport');
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset: 'transport',
      }));
    } else if (mode === 'panel-interior') {
      setFrameOnly(false);
      setVisibleLayers((prev) => ({ ...prev, electrical: true, safety: true }));
      setActivePreset('panel');
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset: 'panel',
      }));
    } else if (mode === 'transparent-vessel') {
      setFrameOnly(false);
      setVisibleLayers((prev) => ({ ...prev, fluid: true, sensors: true, mechanical: true }));
      setActivePreset('mixing');
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset: 'mixing',
      }));
    } else if (mode === 'sensor-placement') {
      setFrameOnly(false);
      setVisibleLayers((prev) => ({ ...prev, sensors: true }));
      setActivePreset('iso');
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset: 'iso',
      }));
    } else if (mode === 'assembled') {
      setActivePreset('iso');
      setCameraRequest((prev) => ({
        id: prev.id + 1,
        preset: 'iso',
      }));
    }
  }, []);

  const isComponentVisible = useCallback(
    (meta: MachineComponentMeta): boolean => {
      if (hiddenModules[meta.id]) return false;
      if (frameOnly) {
        return meta.id.startsWith('frame-');
      }
      if (visibleLayers[meta.category]) return true;
      if (meta.secondaryCategories?.some((c) => visibleLayers[c])) return true;
      return false;
    },
    [visibleLayers, frameOnly, hiddenModules]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return MACHINE_COMPONENTS;
    return MACHINE_COMPONENTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.shortName.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.purpose.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  return {
    selectedId,
    hoveredId,
    hoverPos,
    selectedComponent,
    hoveredComponent,
    searchQuery,
    setSearchQuery,
    searchResults,
    visibleLayers,
    toggleLayer,
    setAllLayers,
    isComponentVisible,
    viewMode,
    changeViewMode,
    frameOnly,
    toggleFrameOnly,
    disassemblyFactor,
    setDisassemblyFactor,
    hiddenModules,
    toggleModuleVisibility,
    inspectionVisibility,
    setInspectionVisibility,
    showMajorLabels,
    setShowMajorLabels,
    showInspectionAids,
    setShowInspectionAids,
    showConnections,
    setShowConnections,
    restoreAllVisibility,
    returnToFullMachine,
    showDimensions,
    setShowDimensions,
    showCallouts,
    setShowCallouts,
    cameraRequest,
    activePreset,
    clearActivePreset,
    triggerCameraPreset,
    handleHover,
    handleSelect,
    focusComponent,
  };
}
