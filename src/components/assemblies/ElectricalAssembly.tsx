import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { createHmiScreenTexture, drawHmiScreenCanvas } from './materials';
import { MACHINE_LAYOUT } from '../../config/machineConfig';

interface ElectricalAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

const INTERIOR_PANEL_IDS = new Set([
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

/**
 * Compact Gasketed Electrical Enclosure (300 W x 860 H x 260 D mm — 37% volume reduction from 360x960x310):
 * - Retains ONLY necessary control, protection & sensor-interface hardware:
 *   FX5U-32MT/ES (150x90x83 verified), GS2107-WTBD-N HMI (206x155x50 verified), MR-JET-20G (40x196x205 verified),
 *   63x60 Servo Junction Block, Safety Relay, 24V SMPS, MCBs, Contactor/Overload, Relays, Terminals, Ethernet,
 *   plus ESP32 + HX711 + MAX31865 + EC 1&2 + RS-485 sensor acquisition modules.
 * - Mounted clear above conveyor deck height (Y = 215..1075 mm; Z = -270..-10 mm -> 145 mm behind bottle tray).
 */
export const ElectricalAssembly: React.FC<ElectricalAssemblyProps> = ({
  interaction,
  telemetry,
}) => {
  const hmi = useMemo(() => createHmiScreenTexture(), []);
  const doorPivotRef = useRef<THREE.Group>(null);
  const lastHmiKeyRef = useRef<string>('');

  useEffect(() => {
    const quantizedProgress = Math.round(telemetry.stageProgress * 10);
    const key = [
      telemetry.machineStatus,
      telemetry.stage.id,
      telemetry.isIdle ? 1 : 0,
      quantizedProgress,
      telemetry.finalMixtureColor,
      telemetry.intelligence.scenario,
      telemetry.weightStabilityState,
    ].join('|');
    if (key === lastHmiKeyRef.current) return;
    lastHmiKeyRef.current = key;
    drawHmiScreenCanvas(hmi.canvas, {
      machineStatus: telemetry.machineStatus,
      stageLabel: telemetry.stage.shortLabel,
      stageIndex: telemetry.stage.index,
      isIdle: telemetry.isIdle,
      vesselWeightG: telemetry.vesselWeightG,
      fillWeightG: telemetry.actualMassBG,
      rpm: telemetry.rpm,
      temperatureC: telemetry.temperatureC,
      upperEc: telemetry.upperConductivity,
      lowerEc: telemetry.lowerConductivity,
      mixtureColor: telemetry.finalMixtureColor,
      servoActive: telemetry.mixerActive,
      weightStabilityState: telemetry.weightStabilityState,
    });
    hmi.texture.needsUpdate = true;
  }, [hmi, telemetry]);

  const shouldOpenDoor =
    interaction.viewMode === 'panel-interior' ||
    interaction.viewMode === 'exploded' ||
    interaction.viewMode === 'sensor-placement' ||
    (interaction.selectedId !== null && INTERIOR_PANEL_IDS.has(interaction.selectedId));

  // Overhead dry electrical conduit kept along rear side (-Z = -0.220) cleanly clear of front gravity piping (-0.070)
  const overheadConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.050, 0.720, -0.175),
      new THREE.Vector3(-0.050, 0.960, -0.225),
      new THREE.Vector3(0.095, 1.035, -0.225),
      new THREE.Vector3(0.215, 1.035, -0.225),
      new THREE.Vector3(0.215, 0.995, -0.225),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.009, 10, false);
  }, []);

  // Lower field conduit to conveyor geared motor & pneumatic/sensor rail
  const lowerFieldConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.200, 0.215, -0.145),
      new THREE.Vector3(0.060, 0.115, 0.025),
      new THREE.Vector3(-0.140, 0.090, 0.125),
      new THREE.Vector3(-0.280, 0.088, 0.175),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.007, 10, false);
  }, []);

  useFrame((_, delta) => {
    if (doorPivotRef.current) {
      const targetAngle = shouldOpenDoor ? 2.22 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 8)
      );
    }
  });

  const cabX = MACHINE_LAYOUT.cabinetX; // 0.250 m -> spans +0.100..+0.400 (300 mm W)
  const cabY = 0.645; // Spans Y = 0.215..1.075 (860 mm H)
  const cabZ = MACHINE_LAYOUT.cabinetZ; // -0.140 m -> spans -0.270..-0.010 (260 mm D)

  return (
    <group>
      {/* COMPACT GASKETED ELECTRICAL CONTROL ENCLOSURE (300 W x 860 H x 260 D mm) */}
      <ComponentModel
        id="electrical-enclosure"
        explodeOffset={[0, 0, 0]}
        interaction={interaction}
      >
        <group position={[cabX, cabY, cabZ]}>
          {/* Back wall */}
          <mesh position={[0, 0, -0.123]} castShadow receiveShadow>
            <boxGeometry args={[0.300, 0.860, 0.014]} />
            <meshStandardMaterial color="#d1d5db" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Left & Right walls */}
          <mesh position={[-0.143, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.014, 0.860, 0.246]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0.143, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.014, 0.860, 0.246]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Top & Bottom plates */}
          <mesh position={[0, 0.423, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.300, 0.014, 0.260]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.58} />
          </mesh>
          <mesh position={[0, -0.423, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.300, 0.014, 0.260]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.6} />
          </mesh>
          {/* Galvanized interior backplate (270 W x 790 H mm) */}
          <mesh position={[0, 0.005, -0.110]} receiveShadow>
            <boxGeometry args={[0.270, 0.790, 0.008]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.78} />
          </mesh>
          {/* 4 DIN rails */}
          {[0.315, 0.170, -0.005, -0.225].map((ry, i) => (
            <mesh key={i} position={[0, ry, -0.101]}>
              <boxGeometry args={[0.258, 0.018, 0.008]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          {/* Slotted PVC wiring ducts separating low-voltage signals from AC/servo power */}
          {[0.250, 0.085, -0.115, -0.295].map((dy, i) => (
            <mesh key={i} position={[0, dy, -0.092]}>
              <boxGeometry args={[0.258, 0.020, 0.026]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          ))}
          {/* Bottom entry IP cable glands */}
          {[-0.09, -0.03, 0.03, 0.09].map((gx, gi) => (
            <mesh key={gi} position={[gx, -0.432, 0]}>
              <cylinderGeometry args={[0.0085, 0.0085, 0.020, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.45} />
            </mesh>
          ))}
        </group>

        <mesh geometry={overheadConduitGeom} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh geometry={lowerFieldConduitGeom} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>

        {/* Full Hinged Front Door (294 W x 846 H mm at Z = -0.008 — 145 mm behind bottle tray) */}
        <group ref={doorPivotRef} position={[0.398, 0.645, -0.008]}>
          <mesh position={[-0.148, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.294, 0.846, 0.014]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.5} />
          </mesh>
          {[-0.26, 0.26].map((ly, i) => (
            <mesh key={i} position={[-0.275, ly, 0.010]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.010, 14]} />
              <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.7} />
            </mesh>
          ))}

          {/* MITSUBISHI GS2107-WTBD-N HMI (Exact 206 W x 155 H x 50 D mm centered on 294 mm door) */}
          <ComponentModel
            id="mitsubishi-hmi"
            explodeOffset={[0, 0, 0]}
            interaction={interaction}
          >
            <group position={[-0.148, 0.215, 0.022]} rotation={[-0.18, 0, 0]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.216, 0.165, 0.068]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh position={[0, 0, -0.012]} castShadow>
                <boxGeometry args={[0.214, 0.162, 0.024]} />
                <meshStandardMaterial color="#334155" roughness={0.44} metalness={0.55} />
              </mesh>
              <mesh position={[0, 0, -0.015]} castShadow>
                <boxGeometry args={[0.206, 0.155, 0.050]} />
                <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.4} />
              </mesh>
              <mesh position={[0, 0.070, 0.011]}>
                <boxGeometry args={[0.188, 0.005, 0.002]} />
                <meshStandardMaterial color="#C8102E" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.004, 0.011]}>
                <planeGeometry args={[0.172, 0.110]} />
                <meshStandardMaterial
                  map={hmi.texture}
                  emissiveMap={hmi.texture}
                  emissive="#ffffff"
                  emissiveIntensity={0.42}
                  roughness={0.2}
                />
              </mesh>
            </group>
          </ComponentModel>

          {/* EMERGENCY-STOP PUSH BUTTON */}
          <ComponentModel id="e-stop" explodeOffset={[0, 0, 0]} interaction={interaction}>
            <group position={[-0.205, -0.255, 0.012]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.074, 0.074, 0.060]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh castShadow>
                <boxGeometry args={[0.054, 0.054, 0.012]} />
                <meshStandardMaterial color="#facc15" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0, 0.016]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.018, 0.014, 0.022, 22]} />
                <meshStandardMaterial color="#dc2626" roughness={0.32} />
              </mesh>
            </group>
          </ComponentModel>

          {/* MAIN ROTARY ELECTRICAL ISOLATOR */}
          <ComponentModel id="main-isolator" explodeOffset={[0, 0, 0]} interaction={interaction}>
            <group position={[-0.090, -0.255, 0.012]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.074, 0.074, 0.060]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh castShadow>
                <boxGeometry args={[0.058, 0.058, 0.012]} />
                <meshStandardMaterial color="#facc15" roughness={0.38} />
              </mesh>
              <mesh position={[0, 0, 0.014]} rotation={[0, 0, 0.45]} castShadow>
                <boxGeometry args={[0.014, 0.040, 0.020]} />
                <meshStandardMaterial color="#dc2626" roughness={0.35} />
              </mesh>
            </group>
          </ComponentModel>
        </group>
      </ComponentModel>

      {/* ===================================================================
          RAIL 1 (Y = 0.960): FX5U-32MT/ES (150x90x83), ETHERNET, ESP32 NODE
         =================================================================== */}

      {/* MITSUBISHI FX5U-32MT/ES PLC (Exact verified 150 W x 90 H x 83 D mm) */}
      <ComponentModel id="mitsubishi-plc" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.192, 0.960, -0.214]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.158, 0.102, 0.095]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.150, 0.090, 0.083]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.038, 0.042]}>
            <boxGeometry args={[0.138, 0.008, 0.002]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
          {[-0.045, -0.030, -0.015].map((lx, i) => (
            <mesh key={i} position={[lx, 0.015, 0.042]}>
              <boxGeometry args={[0.006, 0.004, 0.002]} />
              <meshStandardMaterial
                color={i < 2 ? '#22c55e' : telemetry.isPlaying ? '#38bdf8' : '#475569'}
                emissive={i < 2 ? '#22c55e' : telemetry.isPlaying ? '#38bdf8' : '#000000'}
                emissiveIntensity={i < 2 ? 1.2 : telemetry.isPlaying ? 0.9 : 0}
              />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* ETHERNET INTERFACE / SWITCH MODULE (FX5U <-> MR-JET-20G CC-Link IE Basic, HMI & DT) */}
      <ComponentModel id="ethernet-comms" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.298, 0.960, -0.224]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.062, 0.096, 0.080]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.048, 0.082, 0.062]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.033, 0.032]}>
            <boxGeometry args={[0.038, 0.006, 0.002]} />
            <meshStandardMaterial color="#06b6d4" roughness={0.35} />
          </mesh>
          {[-0.010, 0.010].map((px, pi) => (
            <mesh key={pi} position={[px, -0.008, 0.032]}>
              <boxGeometry args={[0.012, 0.012, 0.003]} />
              <meshStandardMaterial color="#0891b2" emissive="#06b6d4" emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* ESP32 SENSOR ACQUISITION SUBSYSTEM (PROTOTYPE MODBUS RTU SLAVE) */}
      <ComponentModel id="esp32-sensor-node" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.356, 0.960, -0.223]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.064, 0.098, 0.080]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.054, 0.086, 0.064]} />
            <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.005, 0.034]}>
            <boxGeometry args={[0.038, 0.064, 0.004]} />
            <meshStandardMaterial color="#065f46" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.018, 0.037]}>
            <boxGeometry args={[0.020, 0.020, 0.004]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.038, 0.034]}>
            <boxGeometry args={[0.044, 0.006, 0.003]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
          <mesh position={[-0.010, -0.015, 0.037]}>
            <boxGeometry args={[0.005, 0.004, 0.003]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.95} />
          </mesh>
          <mesh position={[0.010, -0.015, 0.037]}>
            <boxGeometry args={[0.005, 0.004, 0.003]} />
            <meshStandardMaterial
              color={telemetry.isPlaying ? '#a855f7' : '#475569'}
              emissive={telemetry.isPlaying ? '#a855f7' : '#000000'}
              emissiveIntensity={telemetry.isPlaying ? 1.1 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* RS-485 TRANSCEIVER & MODBUS RTU BUS (ESP32 Slave <-> FX5U Master) */}
      <ComponentModel id="rs485-interface" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.265, 0.895, -0.220]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.065, 0.042, 0.048]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.024, 0.030]} />
            <meshStandardMaterial color="#9333ea" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <boxGeometry args={[0.034, 0.009, 0.003]} />
            <meshStandardMaterial
              color="#e9d5ff"
              emissive="#9333ea"
              emissiveIntensity={telemetry.isPlaying ? 1.0 : 0.55}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          RAIL 2 (Y = 0.815): ESP32 SENSOR FRONT-END INTERFACES
         =================================================================== */}

      <ComponentModel id="hx711-adc" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.142, 0.815, -0.228]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.054, 0.082, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.070, 0.052]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.004, 0.027]}>
            <boxGeometry args={[0.032, 0.052, 0.004]} />
            <meshStandardMaterial color="#15803d" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.016, 0.030]}>
            <boxGeometry args={[0.020, 0.012, 0.003]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      <ComponentModel id="max31865-rtd" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.192, 0.815, -0.228]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.054, 0.082, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.070, 0.052]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.004, 0.027]}>
            <boxGeometry args={[0.032, 0.052, 0.004]} />
            <meshStandardMaterial color="#9a3412" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.016, 0.030]}>
            <boxGeometry args={[0.020, 0.012, 0.003]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </ComponentModel>

      <ComponentModel id="ec-interface-1" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.242, 0.815, -0.228]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.054, 0.082, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.070, 0.052]} />
            <meshStandardMaterial color="#1e293b" roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.004, 0.027]}>
            <boxGeometry args={[0.032, 0.052, 0.004]} />
            <meshStandardMaterial color="#1e40af" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.016, 0.030]}>
            <boxGeometry args={[0.020, 0.012, 0.003]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      <ComponentModel id="ec-interface-2" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.292, 0.815, -0.228]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.054, 0.082, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.070, 0.052]} />
            <meshStandardMaterial color="#1e293b" roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.004, 0.027]}>
            <boxGeometry args={[0.032, 0.052, 0.004]} />
            <meshStandardMaterial color="#0f766e" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.016, 0.030]}>
            <boxGeometry args={[0.020, 0.012, 0.003]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          RIGHT SERVO BAY: MITSUBISHI MR-JET-20G SERVO AMPLIFIER
          Verified body: 40 W x 196 H x 205 D mm; >= 92 mm bottom & >117 mm top clearance
         =================================================================== */}
      <ComponentModel id="mr-jet-20g" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.358, 0.640, -0.156]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.062, 0.214, 0.222]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.040, 0.196, 0.205]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.22} />
          </mesh>
          <mesh position={[0, 0, -0.095]} castShadow>
            <boxGeometry args={[0.038, 0.190, 0.022]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.008, 0.103]}>
            <boxGeometry args={[0.032, 0.160, 0.003]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.090, 0.103]}>
            <boxGeometry args={[0.036, 0.010, 0.003]} />
            <meshStandardMaterial color="#dc2626" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.062, 0.105]}>
            <boxGeometry args={[0.022, 0.014, 0.002]} />
            <meshStandardMaterial
              color={telemetry.mixerActive ? '#22c55e' : '#38bdf8'}
              emissive={telemetry.mixerActive ? '#22c55e' : '#0ea5e9'}
              emissiveIntensity={telemetry.mixerActive ? 1.2 : 0.45}
            />
          </mesh>
          <mesh position={[-0.008, 0.038, 0.105]}>
            <sphereGeometry args={[0.0032, 10, 10]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.85} />
          </mesh>
          {[-0.016, 0.016].map((pz, pi) => (
            <mesh key={`cn1-${pi}`} position={[0, 0.099, 0.025 + pz]}>
              <boxGeometry args={[0.016, 0.008, 0.018]} />
              <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.45} />
            </mesh>
          ))}
          <mesh position={[0, -0.099, 0.042]}>
            <boxGeometry args={[0.020, 0.010, 0.024]} />
            <meshStandardMaterial color="#2563eb" roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.099, -0.012]}>
            <boxGeometry args={[0.026, 0.010, 0.038]} />
            <meshStandardMaterial color="#ea580c" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          RAIL 3 (Y = 0.640): SAFETY RELAY, INTERPOSING RELAYS, CONTACTOR, OVERLOAD
         =================================================================== */}

      {/* DUAL-CHANNEL SAFETY RELAY MODULE (E-Stop STO / Contactor Safety Loop) */}
      <ComponentModel id="safety-relay" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.138, 0.640, -0.225]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.048, 0.092, 0.072]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.036, 0.078, 0.058]} />
            <meshStandardMaterial color="#facc15" roughness={0.36} metalness={0.18} />
          </mesh>
          <mesh position={[0, 0.012, 0.030]}>
            <boxGeometry args={[0.024, 0.022, 0.003]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[-0.006, -0.016, 0.030]}>
            <sphereGeometry args={[0.0032, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.1} />
          </mesh>
        </group>
      </ComponentModel>

      {/* INTERPOSING RELAYS */}
      <ComponentModel id="interposing-relays" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.188, 0.640, -0.228]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.058, 0.092, 0.070]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3].map((ri) => (
            <mesh key={ri} position={[(ri - 1.5) * 0.011, 0, 0]} castShadow>
              <boxGeometry args={[0.0085, 0.078, 0.052]} />
              <meshStandardMaterial color="#2563eb" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* CONVEYOR MOTOR CONTACTOR */}
      <ComponentModel id="motor-contactor" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.242, 0.640, -0.223]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.054, 0.095, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.084, 0.062]} />
            <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.016, 0.032]}>
            <boxGeometry args={[0.020, 0.012, 0.003]} />
            <meshStandardMaterial
              color={telemetry.conveyorContactorEngaged ? '#ea580c' : '#64748b'}
              emissive={telemetry.conveyorContactorEngaged ? '#ea580c' : '#000000'}
              emissiveIntensity={telemetry.conveyorContactorEngaged ? 1.0 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* MOTOR THERMAL OVERLOAD PROTECTION */}
      <ComponentModel id="overload-protection" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.290, 0.640, -0.225]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.046, 0.090, 0.072]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.036, 0.078, 0.058]} />
            <meshStandardMaterial color="#1f2937" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.010, 0.030]}>
            <cylinderGeometry args={[0.007, 0.007, 0.005, 12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          RAIL 4 (Y = 0.420): 6 A / 16 A MCBs, 24V SMPS, TERMINALS & SERVO JUNCTION
         =================================================================== */}

      <ComponentModel id="mcbs-fuses" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.154, 0.420, -0.226]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.082, 0.092, 0.070]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.072, 0.080, 0.056]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
          </mesh>
          {[-0.020, 0, 0.020].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0, 0.030]}>
              <boxGeometry args={[0.013, 0.014, 0.009]} />
              <meshStandardMaterial color={bi === 0 ? '#dc2626' : '#2563eb'} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      <ComponentModel id="smps-24v" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.224, 0.420, -0.224]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.064, 0.112, 0.076]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.102, 0.060]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0.014, 0.032, 0.031]}>
            <sphereGeometry args={[0.0038, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </ComponentModel>

      <ComponentModel id="terminal-blocks" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.286, 0.420, -0.232]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.074, 0.084, 0.068]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((ti) => (
            <mesh key={ti} position={[(ti - 3.5) * 0.0076, 0, 0]} castShadow>
              <boxGeometry args={[0.0062, 0.052, 0.044]} />
              <meshStandardMaterial
                color={
                  ti < 2
                    ? '#dc2626'
                    : ti < 4
                    ? '#ea580c'
                    : ti < 6
                    ? '#2563eb'
                    : '#16a34a'
                }
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
        {/* Bottom brass PE protective earth busbar */}
        <group position={[0.250, 0.305, -0.240]}>
          <mesh castShadow>
            <boxGeometry args={[0.180, 0.014, 0.014]} />
            <meshStandardMaterial color="#d97706" metalness={0.88} roughness={0.28} />
          </mesh>
        </group>
      </ComponentModel>

      {/* SUPPLIED SERVO JUNCTION TERMINAL BLOCK (63 W x 60 H mm front outline, 92 mm clear below MR-JET-20G) */}
      <ComponentModel id="servo-junction-block" explodeOffset={[0, 0, 0]} interaction={interaction}>
        <group position={[0.354, 0.420, -0.230]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.072, 0.072, 0.062]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.063, 0.060, 0.048]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.022, 0.025]}>
            <boxGeometry args={[0.056, 0.008, 0.002]} />
            <meshStandardMaterial color="#ea580c" roughness={0.38} />
          </mesh>
          {[-0.018, -0.006, 0.006, 0.018].map((tx, ti) => (
            <mesh key={ti} position={[tx, -0.006, 0.025]}>
              <boxGeometry args={[0.008, 0.024, 0.004]} />
              <meshStandardMaterial color={ti === 3 ? '#eab308' : '#cbd5e1'} metalness={0.7} roughness={0.35} />
            </mesh>
          ))}
        </group>
      </ComponentModel>
    </group>
  );
};
