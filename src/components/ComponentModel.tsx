import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { COMPONENT_BY_ID, MachineComponentMeta } from '../data/machineComponents';
import {
  InspectionVisibilityMode,
  ViewMode,
} from '../hooks/useComponentInteraction';

export interface ComponentInteractionProps {
  selectedId: string | null;
  hoveredId: string | null;
  isComponentVisible: (meta: MachineComponentMeta) => boolean;
  onHover: (id: string | null, clientX?: number, clientY?: number) => void;
  onSelect: (id: string | null) => void;
  viewMode: ViewMode;
  disassemblyFactor?: number;
  inspectionVisibility: InspectionVisibilityMode;
  showMajorLabels: boolean;
  showInspectionAids: boolean;
  showConnections: boolean;
  showCallouts: boolean;
  activeStageComponents?: string[];
}

interface ComponentModelProps {
  id: string;
  explodeOffset?: [number, number, number];
  transportOffset?: [number, number, number];
  calloutOffset?: [number, number, number];
  interaction: ComponentInteractionProps;
  children: React.ReactNode;
}

const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {};

const VESSEL_INTERIOR_IDS = new Set([
  'temp-sensor',
  'conductivity-probe-1',
  'conductivity-probe-2',
  'mixer-shaft',
  'impeller',
]);

const CABINET_INTERIOR_IDS = new Set([
  'mitsubishi-plc',
  'mr-jet-20g',
  'servo-junction-block',
  'esp32-sensor-node',
  'hx711-adc',
  'ec-interface-1',
  'ec-interface-2',
  'max31865-rtd',
  'safety-relay',
  'interposing-relays',
  'motor-contactor',
  'overload-protection',
  'smps-24v',
  'mcbs-fuses',
  'terminal-blocks',
  'rs485-interface',
  'ethernet-comms',
]);

const CONNECTION_COLORS: Record<
  'mount' | 'fluid' | 'signal' | 'power' | 'pneumatic' | 'comms',
  string
> = {
  mount: '#64748B',
  fluid: '#0284C7',
  signal: '#16A34A',
  power: '#DC2626',
  pneumatic: '#EAB308',
  comms: '#9333EA',
};

export const ComponentModel: React.FC<ComponentModelProps> = ({
  id,
  explodeOffset = [0, 0, 0],
  transportOffset,
  calloutOffset,
  interaction,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const beaconRef = useRef<THREE.Group>(null);
  const meta = COMPONENT_BY_ID[id];
  const layerVisible = meta ? interaction.isComponentVisible(meta) : true;

  const isSelected = interaction.selectedId === id;
  const isHovered = interaction.hoveredId === id;
  const isActiveProcess = interaction.activeStageComponents?.includes(id) ?? false;

  const hiddenByInspection = useMemo(() => {
    const sel = interaction.selectedId;
    if (!sel) return false;
    if (id === sel) return false;

    if (interaction.inspectionVisibility === 'isolate') {
      return true;
    }

    if (interaction.inspectionVisibility === 'hide-surrounding') {
      if (id === 'safety-guards' || id.startsWith('frame-')) {
        return true;
      }
      if (VESSEL_INTERIOR_IDS.has(sel)) {
        if (id === 'mixing-vessel' || id === 'electrical-enclosure') {
          return true;
        }
        return !VESSEL_INTERIOR_IDS.has(id) && id !== 'vessel-lid';
      }
      if (CABINET_INTERIOR_IDS.has(sel)) {
        return !CABINET_INTERIOR_IDS.has(id);
      }
      if (sel === 'load-cell') {
        return id !== 'mixing-vessel' && id !== 'hx711-adc';
      }
      if (sel === 'stopper-gate' || sel === 'pneumatic-cylinder') {
        return (
          id !== 'containers' &&
          id !== 'conveyor-belt' &&
          id !== 'cylinder-position-sensors' &&
          id !== 'flow-control-valves'
        );
      }
      if (sel === 'rpm-sensor') {
        return id !== 'mixer-shaft' && id !== 'mixer-coupling' && id !== 'mixer-motor';
      }
      const selMeta = COMPONENT_BY_ID[sel];
      if (selMeta && meta) {
        return selMeta.category !== meta.category;
      }
      return true;
    }

    return false;
  }, [id, interaction.selectedId, interaction.inspectionVisibility, meta]);

  const visible = layerVisible && !hiddenByInspection;

  const isGhostSurrounding = useMemo(() => {
    if (!interaction.selectedId || id === interaction.selectedId) return false;
    return interaction.inspectionVisibility === 'transparent-surrounding';
  }, [id, interaction.selectedId, interaction.inspectionVisibility]);

  const targetOffset = useMemo(() => {
    const scale = interaction.disassemblyFactor ?? 1;
    if (interaction.viewMode === 'transport') {
      const vec = transportOffset ?? [0, 0, 0];
      return new THREE.Vector3(vec[0] * scale, vec[1] * scale, vec[2] * scale);
    }
    if (interaction.viewMode === 'exploded') {
      return new THREE.Vector3(
        explodeOffset[0] * scale,
        explodeOffset[1] * scale,
        explodeOffset[2] * scale
      );
    }
    return new THREE.Vector3(0, 0, 0);
  }, [interaction.viewMode, interaction.disassemblyFactor, explodeOffset, transportOffset]);

  const isDimmedByView = useMemo(() => {
    if (!meta) return false;
    if (interaction.viewMode === 'sensor-placement') {
      return meta.category !== 'sensors' && !meta.secondaryCategories?.includes('sensors');
    }
    return false;
  }, [interaction.viewMode, meta]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return;

    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material;
        if (!mat || Array.isArray(mat)) return;

        if (!mesh.userData.__origSaved) {
          mesh.userData.__origSaved = true;
          const std = mat as THREE.MeshStandardMaterial;
          mesh.userData.__origEmissive = std.emissive
            ? std.emissive.clone()
            : new THREE.Color(0x000000);
          mesh.userData.__origEmissiveIntensity = std.emissiveIntensity ?? 0;
          mesh.userData.__origOpacity = std.opacity ?? 1;
          mesh.userData.__origTransparent = std.transparent ?? false;
          mesh.userData.__origDepthWrite = std.depthWrite ?? true;
          mesh.userData.__isHitBox = Boolean(mesh.userData.isHitBox);
          mesh.userData.__alwaysNoRaycast = Boolean(mesh.userData.noRaycast);
          mesh.userData.__wasOverridden = false;
        }

        if (mesh.userData.__isHitBox) {
          if (isGhostSurrounding) {
            mesh.raycast = NOOP_RAYCAST;
          } else if (!mesh.userData.__alwaysNoRaycast) {
            delete (mesh as unknown as { raycast?: THREE.Object3D['raycast'] }).raycast;
          }
          return;
        }

        const std = mesh.material as THREE.MeshStandardMaterial;
        const isDynamicLiquid = Boolean(mesh.userData.dynamicLiquid);

        if (std.emissive && !isDynamicLiquid) {
          if (isSelected) {
            std.emissive.set('#C8102E');
            std.emissiveIntensity = 0.40;
            mesh.userData.__wasOverridden = true;
          } else if (isHovered) {
            std.emissive.set('#2563EB');
            std.emissiveIntensity = 0.34;
            mesh.userData.__wasOverridden = true;
          } else if (isActiveProcess) {
            std.emissive.set('#0284C7');
            std.emissiveIntensity = 0.14;
            mesh.userData.__wasOverridden = true;
          } else if (mesh.userData.__wasOverridden) {
            std.emissive.copy(mesh.userData.__origEmissive);
            std.emissiveIntensity = mesh.userData.__origEmissiveIntensity;
            mesh.userData.__wasOverridden = false;
          }
        }

        if (isGhostSurrounding) {
          std.transparent = true;
          std.opacity = Math.min(mesh.userData.__origOpacity, 0.12);
          std.depthWrite = false;
          mesh.raycast = NOOP_RAYCAST;
        } else if (isDimmedByView && !isSelected && !isHovered) {
          std.transparent = true;
          std.opacity = Math.min(mesh.userData.__origOpacity, 0.22);
          std.depthWrite = mesh.userData.__origDepthWrite;
          if (!mesh.userData.__alwaysNoRaycast) {
            delete (mesh as unknown as { raycast?: THREE.Object3D['raycast'] }).raycast;
          }
        } else if (!isDynamicLiquid) {
          std.transparent = mesh.userData.__origTransparent;
          std.opacity =
            (isSelected || isHovered) && mesh.userData.__origTransparent
              ? Math.min(0.75, mesh.userData.__origOpacity + 0.14)
              : mesh.userData.__origOpacity;
          std.depthWrite = mesh.userData.__origDepthWrite;
          if (!mesh.userData.__alwaysNoRaycast) {
            delete (mesh as unknown as { raycast?: THREE.Object3D['raycast'] }).raycast;
          }
        } else {
          std.transparent = mesh.userData.__origTransparent;
          std.depthWrite = mesh.userData.__origDepthWrite;
          if (!mesh.userData.__alwaysNoRaycast) {
            delete (mesh as unknown as { raycast?: THREE.Object3D['raycast'] }).raycast;
          }
        }

        if (mesh.userData.__alwaysNoRaycast) {
          mesh.raycast = NOOP_RAYCAST;
        }

        std.needsUpdate = true;
      }
    });
  }, [isSelected, isHovered, isActiveProcess, isDimmedByView, isGhostSurrounding]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const speed = Math.min(1, delta * 7);
      groupRef.current.position.lerp(targetOffset, speed);
    }
    if (beaconRef.current && meta) {
      const targetWorld = new THREE.Vector3(...meta.focusTarget);
      if (groupRef.current) {
        targetWorld.add(groupRef.current.position);
      }
      const dist = state.camera.position.distanceTo(targetWorld);
      const s = THREE.MathUtils.clamp(dist * 0.4, 0.32, 1.2);
      beaconRef.current.scale.setScalar(s);
      beaconRef.current.lookAt(state.camera.position);
    }
  });

  if (!visible) return null;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (isGhostSurrounding) return;
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    interaction.onHover(id, e.nativeEvent.clientX, e.nativeEvent.clientY);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (isGhostSurrounding) return;
    e.stopPropagation();
    interaction.onHover(id, e.nativeEvent.clientX, e.nativeEvent.clientY);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    if (interaction.hoveredId === id) {
      interaction.onHover(null);
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (isGhostSurrounding) return;
    e.stopPropagation();
    interaction.onSelect(id);
  };

  const pinPos = calloutOffset ?? (meta ? meta.focusTarget : [0, 0, 0]);
  const showSensorBeacon =
    meta &&
    meta.isSmallComponent &&
    !isGhostSurrounding &&
    interaction.showInspectionAids;

  const beaconColor = isSelected
    ? '#C8102E'
    : isHovered
    ? '#2563EB'
    : meta?.category === 'sensors'
    ? '#059669'
    : '#0284C7';

  // Show major component name label if configured and enabled, gating interior labels on open view
  const isCabinetInterior = CABINET_INTERIOR_IDS.has(id);
  const isVesselInterior = VESSEL_INTERIOR_IDS.has(id);
  const canShowInCurrentView =
    (!isCabinetInterior ||
      interaction.viewMode === 'panel-interior' ||
      interaction.viewMode === 'exploded' ||
      interaction.viewMode === 'sensor-placement') &&
    (!isVesselInterior ||
      interaction.viewMode === 'transparent-vessel' ||
      interaction.viewMode === 'sensor-placement' ||
      interaction.viewMode === 'exploded');

  const showMajorLabel =
    interaction.showMajorLabels &&
    meta?.majorLabelPos &&
    canShowInCurrentView &&
    !isSelected &&
    !isGhostSurrounding &&
    interaction.inspectionVisibility === 'normal';

  return (
    <group
      ref={groupRef}
      name={`comp-${id}`}
      onPointerOver={handlePointerOver}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}

      {/* Optional Sensor Aid Ring (OFF by default) */}
      {showSensorBeacon && (
        <group ref={beaconRef} position={meta.focusTarget}>
          <mesh userData={{ noRaycast: true }} raycast={NOOP_RAYCAST}>
            <ringGeometry args={[0.016, 0.021, 24]} />
            <meshBasicMaterial
              color={beaconColor}
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
              depthTest={false}
            />
          </mesh>
        </group>
      )}

      {/* Readable Major Component Label positioned close to component */}
      {showMajorLabel && meta?.majorLabelPos && (
        <Html position={meta.majorLabelPos} center zIndexRange={[10, 0]}>
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              interaction.onSelect(id);
            }}
            className="px-1.5 py-0.5 rounded bg-white/95 hover:bg-slate-900 hover:text-white text-slate-900 border border-slate-300 shadow-sm text-[10px] font-semibold whitespace-nowrap transition-colors"
          >
            {meta.shortName}
          </button>
        </Html>
      )}

      {/* Selected Component Name & Callout Banner in 3D Viewport */}
      {isSelected && meta && (
        <Html
          position={[pinPos[0], pinPos[1] + 0.055, pinPos[2]]}
          center
          zIndexRange={[30, 0]}
        >
          <div className="pointer-events-none px-2 py-0.5 rounded-md bg-slate-900/95 text-white border border-brand-red shadow-lg whitespace-nowrap flex items-center gap-1.5">
            <span className="px-1 rounded bg-brand-red text-[9px] font-mono font-bold">
              #{meta.calloutNumber}
            </span>
            <span className="text-[11px] font-semibold">{meta.shortName}</span>
          </div>
        </Html>
      )}

      {/* Mounting & Connection Points overlay during inspection */}
      {isSelected &&
        interaction.showConnections &&
        meta?.connectionPoints?.map((cp, idx) => (
          <group key={idx} position={cp.position}>
            <mesh raycast={NOOP_RAYCAST} userData={{ noRaycast: true }}>
              <sphereGeometry args={[0.008, 14, 14]} />
              <meshBasicMaterial color={CONNECTION_COLORS[cp.kind]} depthTest={false} />
            </mesh>
            <Html position={[0, 0.022, 0]} center zIndexRange={[25, 0]}>
              <div className="pointer-events-none px-1.5 py-0.5 rounded bg-white/95 border border-slate-300 shadow text-[9px] font-semibold text-slate-800 whitespace-nowrap">
                <span
                  className="inline-block w-1.5 h-1.5 rounded-full mr-1"
                  style={{ backgroundColor: CONNECTION_COLORS[cp.kind] }}
                />
                {cp.label}
              </div>
            </Html>
          </group>
        ))}

      {/* Optional numbered callout pins for all parts */}
      {interaction.showCallouts && !isSelected && !isGhostSurrounding && meta && (
        <Html position={pinPos} center distanceFactor={2.4} zIndexRange={[20, 0]}>
          <button
            type="button"
            onClick={(ev) => {
              ev.stopPropagation();
              interaction.onSelect(id);
            }}
            title={meta.name}
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-bold border shadow-sm transition-transform hover:scale-110 select-none ${
              isHovered
                ? 'bg-blue-600 text-white border-white'
                : 'bg-slate-900/90 text-white border-slate-300'
            }`}
          >
            {meta.calloutNumber}
          </button>
        </Html>
      )}
    </group>
  );
};
