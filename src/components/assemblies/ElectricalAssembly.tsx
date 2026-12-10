import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ComponentModel, ComponentInteractionProps } from '../ComponentModel';
import { TelemetrySnapshot } from '../../hooks/useMachineAnimation';
import { createHmiScreenTexture, drawHmiScreenCanvas } from './materials';

interface ElectricalAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
}

const INTERIOR_PANEL_IDS = new Set([
  'mitsubishi-plc',
  'mxf100-pac',
  'mr-jet-20g',
  'esp32-sensor-node',
  'hx711-adc',
  'ec-interface-1',
  'ec-interface-2',
  'max31865-rtd',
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
 * Compact gasketed Electrical Enclosure (360 W x 960 H x 310 D mm) inside 1000 x 600 x 1150 mm skid:
 * - FX5U-32MT/ES PLC (150 x 90 x 83 mm verified)
 * - GS2107-WTBD-N HMI (206 x 155 x 50 mm verified)
 * - MXF100-16-N32 PAC (91 x 90 x 105 mm external size verified; necessity PROVISIONAL)
 * - ESP32 Sensor Node + HX711 + MAX31865 + Independent EC Interfaces 1 & 2 (Prototype)
 * - Lower fixed gland apron (Y = 115..335 mm) keeps hinged door swing clear of front collection tray!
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

  // Overhead dry conduit safely under Y = 1125 mm top envelope (peaks at Y = 1045 mm)
  const overheadConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.050, 0.720, -0.165),
      new THREE.Vector3(-0.050, 1.035, -0.225),
      new THREE.Vector3(0.080, 1.045, -0.225),
      new THREE.Vector3(0.240, 1.045, -0.215),
      new THREE.Vector3(0.240, 1.000, -0.215),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.0095, 10, false);
  }, []);

  // Lower field conduit to conveyor geared motor & pneumatic/sensor rail
  const lowerFieldConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.210, 0.130, -0.145),
      new THREE.Vector3(0.060, 0.095, 0.025),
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

  const cabX = 0.285;
  const cabY = 0.595; // Spans Y = 0.115 to 1.075 (height 0.960 m)
  const cabZ = -0.135; // Spans Z = -0.290 to +0.020 (depth 0.310 m)

  return (
    <group>
      {/* MAIN ELECTRICAL CONTROL ENCLOSURE (360 W x 960 H x 310 D mm) */}
      <ComponentModel
        id="electrical-enclosure"
        explodeOffset={[0.10, 0, -0.04]}
        interaction={interaction}
      >
        <group position={[cabX, cabY, cabZ]}>
          {/* Back wall */}
          <mesh position={[0, 0, -0.148]} castShadow receiveShadow>
            <boxGeometry args={[0.360, 0.960, 0.014]} />
            <meshStandardMaterial color="#d1d5db" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Left & Right walls */}
          <mesh position={[-0.173, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.014, 0.960, 0.296]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0.173, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.014, 0.960, 0.296]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Top & Bottom plates */}
          <mesh position={[0, 0.473, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.360, 0.014, 0.310]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.58} />
          </mesh>
          <mesh position={[0, -0.473, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.360, 0.014, 0.310]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.6} />
          </mesh>
          {/* Fixed lower gland/kick plate (Y world = 115..335 mm) clears front bottle tray */}
          <mesh position={[0, -0.370, 0.148]} castShadow receiveShadow>
            <boxGeometry args={[0.346, 0.210, 0.012]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Galvanized interior backplate */}
          <mesh position={[0, 0.01, -0.132]} receiveShadow>
            <boxGeometry args={[0.326, 0.880, 0.008]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.78} />
          </mesh>
          {/* 4 DIN rails */}
          {[0.365, 0.215, 0.045, -0.155].map((ry, i) => (
            <mesh key={i} position={[0, ry, -0.123]}>
              <boxGeometry args={[0.310, 0.020, 0.008]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          {/* Slotted PVC wiring ducts */}
          {[0.290, 0.130, -0.055, -0.255].map((dy, i) => (
            <mesh key={i} position={[0, dy, -0.114]}>
              <boxGeometry args={[0.310, 0.022, 0.028]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          ))}
          {/* Bottom entry IP cable glands */}
          {[-0.10, -0.04, 0.02, 0.08].map((gx, gi) => (
            <mesh key={gi} position={[gx, -0.480, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.020, 10]} />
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

        {/* Hinged Upper Front Door (Y = 340..1070 mm — unobstructed above front conveyor!) */}
        <group ref={doorPivotRef} position={[0.464, 0.705, 0.022]}>
          <mesh position={[-0.179, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.354, 0.728, 0.014]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.5} />
          </mesh>
          {[-0.22, 0.22].map((ly, i) => (
            <mesh key={i} position={[-0.332, ly, 0.010]} castShadow>
              <cylinderGeometry args={[0.008, 0.008, 0.010, 14]} />
              <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.7} />
            </mesh>
          ))}

          {/* MITSUBISHI GS2107-WTBD-N HMI (Exact verified external: 206 W x 155 H x 50 D mm) */}
          <ComponentModel
            id="mitsubishi-hmi"
            explodeOffset={[0, 0, 0.12]}
            interaction={interaction}
          >
            <group position={[-0.179, 0.165, 0.008]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.216, 0.165, 0.060]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              {/* Front bezel protrusion (+10 mm) + rear enclosure (-40 mm) = 50 mm total depth */}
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
          <ComponentModel id="e-stop" explodeOffset={[0, 0, 0.14]} interaction={interaction}>
            <group position={[-0.245, -0.215, 0.012]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.078, 0.078, 0.060]} />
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
          <ComponentModel id="main-isolator" explodeOffset={[0, 0, 0.14]} interaction={interaction}>
            <group position={[-0.125, -0.215, 0.012]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.078, 0.078, 0.060]} />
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
          RAIL 1 (Y = 0.960): FX5U-32MT/ES (150x90x83), ESP32 NODE, ETHERNET, RS-485
         =================================================================== */}

      {/* MITSUBISHI FX5U-32MT/ES PLC (Exact verified 150 W x 90 H x 83 D mm) */}
      <ComponentModel id="mitsubishi-plc" explodeOffset={[0.10, 0.04, 0.08]} interaction={interaction}>
        <group position={[0.195, 0.960, -0.236]}>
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

      {/* ESP32 SENSOR ACQUISITION SUBSYSTEM (PROTOTYPE MODBUS RTU SLAVE) */}
      <ComponentModel id="esp32-sensor-node" explodeOffset={[0.14, 0.04, 0.10]} interaction={interaction}>
        <group position={[0.318, 0.960, -0.244]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.100, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.056, 0.086, 0.064]} />
            <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.005, 0.034]}>
            <boxGeometry args={[0.040, 0.064, 0.004]} />
            <meshStandardMaterial color="#065f46" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.018, 0.037]}>
            <boxGeometry args={[0.020, 0.020, 0.004]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.038, 0.034]}>
            <boxGeometry args={[0.046, 0.006, 0.003]} />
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

      {/* ETHERNET INTERFACE / SWITCH MODULE (PLC <-> MR-JET-20G CC-Link IE Basic, HMI & DT) */}
      <ComponentModel id="ethernet-comms" explodeOffset={[0.18, 0.04, 0.10]} interaction={interaction}>
        <group position={[0.395, 0.960, -0.244]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.100, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.082, 0.062]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.033, 0.032]}>
            <boxGeometry args={[0.042, 0.006, 0.002]} />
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

      {/* RS-485 TRANSCEIVER & MODBUS RTU BUS (ESP32 Slave <-> FX5U Master) */}
      <ComponentModel id="rs485-interface" explodeOffset={[0.12, 0.03, 0.12]} interaction={interaction}>
        <group position={[0.265, 0.892, -0.236]}>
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
          RAIL 2 (Y = 0.810): ESP32 SENSOR FRONT-END INTERFACES (clear of MR-JET-20G bay)
         =================================================================== */}

      {/* HX711 LOAD-CELL ADC */}
      <ComponentModel id="hx711-adc" explodeOffset={[0.10, 0.03, 0.10]} interaction={interaction}>
        <group position={[0.155, 0.810, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.082, 0.070]} />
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

      {/* MAX31865 PT100 RTD INTERFACE */}
      <ComponentModel id="max31865-rtd" explodeOffset={[0.12, 0.03, 0.10]} interaction={interaction}>
        <group position={[0.215, 0.810, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.082, 0.070]} />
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

      {/* INDEPENDENT EC INTERFACE CIRCUIT #1 (UPPER PROBE) */}
      <ComponentModel id="ec-interface-1" explodeOffset={[0.14, 0.03, 0.10]} interaction={interaction}>
        <group position={[0.275, 0.810, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.082, 0.070]} />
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

      {/* INDEPENDENT EC INTERFACE CIRCUIT #2 (LOWER PROBE) */}
      <ComponentModel id="ec-interface-2" explodeOffset={[0.16, 0.03, 0.10]} interaction={interaction}>
        <group position={[0.335, 0.810, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.056, 0.082, 0.070]} />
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
          Verified body: 40 W x 196 H x 205 D mm; >125 mm top/bottom vent & cable clearance
         =================================================================== */}
      <ComponentModel id="mr-jet-20g" explodeOffset={[0.20, 0.02, 0.14]} interaction={interaction}>
        <group position={[0.420, 0.690, -0.165]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.062, 0.214, 0.222]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* Main white/light-grey MELSERVO-JET amplifier housing (40 x 196 x 205 mm) */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.040, 0.196, 0.205]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.22} />
          </mesh>
          {/* Rear aluminum heatsink chassis & fins */}
          <mesh position={[0, 0, -0.095]} castShadow>
            <boxGeometry args={[0.038, 0.190, 0.022]} />
            <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Front dark recessed bezel + Mitsubishi red stripe */}
          <mesh position={[0, 0.008, 0.103]}>
            <boxGeometry args={[0.032, 0.160, 0.003]} />
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.090, 0.103]}>
            <boxGeometry args={[0.036, 0.010, 0.003]} />
            <meshStandardMaterial color="#dc2626" roughness={0.32} />
          </mesh>
          {/* 5-digit LED readout / RUN indicator */}
          <mesh position={[0, 0.062, 0.105]}>
            <boxGeometry args={[0.022, 0.014, 0.002]} />
            <meshStandardMaterial
              color={telemetry.mixerActive ? '#22c55e' : '#38bdf8'}
              emissive={telemetry.mixerActive ? '#22c55e' : '#0ea5e9'}
              emissiveIntensity={telemetry.mixerActive ? 1.2 : 0.45}
            />
          </mesh>
          {/* Charge / Alarm status LED */}
          <mesh position={[-0.008, 0.038, 0.105]}>
            <sphereGeometry args={[0.0032, 10, 10]} />
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.85} />
          </mesh>
          {/* Top CN1A / CN1B CC-Link IE Field Network Basic RJ45 ports */}
          {[-0.016, 0.016].map((pz, pi) => (
            <mesh key={`cn1-${pi}`} position={[0, 0.099, 0.025 + pz]}>
              <boxGeometry args={[0.016, 0.008, 0.018]} />
              <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={0.45} />
            </mesh>
          ))}
          {/* Bottom CN2 22-bit encoder connector + U/V/W motor output block */}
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
          RAIL 3 (Y = 0.640): MXF100-16-N32 PAC (PROVISIONAL), RELAYS, CONTACTOR, OVERLOAD
         =================================================================== */}

      {/* MITSUBISHI MXF100-16-N32 PAC (91 W x 90 H x 105 D mm verified physical size; PROVISIONAL) */}
      <ComponentModel id="mxf100-pac" explodeOffset={[0.09, 0, 0.12]} interaction={interaction}>
        <group position={[0.168, 0.640, -0.226]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.100, 0.100, 0.115]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.091, 0.090, 0.105]} />
            <meshStandardMaterial color="#374151" roughness={0.42} metalness={0.45} />
          </mesh>
          {/* Provisional amber status stripe */}
          <mesh position={[0, 0.038, 0.053]}>
            <boxGeometry args={[0.080, 0.008, 0.003]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
          <mesh position={[-0.020, 0.014, 0.053]}>
            <boxGeometry args={[0.022, 0.010, 0.003]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* INTERPOSING RELAYS */}
      <ComponentModel id="interposing-relays" explodeOffset={[0.12, 0, 0.12]} interaction={interaction}>
        <group position={[0.246, 0.640, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.064, 0.095, 0.072]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3].map((ri) => (
            <mesh key={ri} position={[(ri - 1.5) * 0.012, 0, 0]} castShadow>
              <boxGeometry args={[0.009, 0.078, 0.052]} />
              <meshStandardMaterial color="#2563eb" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* CONVEYOR MOTOR CONTACTOR */}
      <ComponentModel id="motor-contactor" explodeOffset={[0.14, 0, 0.12]} interaction={interaction}>
        <group position={[0.304, 0.640, -0.246]}>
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
      <ComponentModel id="overload-protection" explodeOffset={[0.16, 0, 0.12]} interaction={interaction}>
        <group position={[0.354, 0.640, -0.248]}>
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
          RAIL 4 (Y = 0.440): 6 A / 16 A MCBs, 24V SMPS, SEGREGATED TERMINALS & PE EARTHING
         =================================================================== */}

      {/* MCBs (6 A / 16 A branch protection), FUSES & SURGE PROTECTION */}
      <ComponentModel id="mcbs-fuses" explodeOffset={[0.12, -0.04, 0.12]} interaction={interaction}>
        <group position={[0.175, 0.440, -0.250]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.098, 0.092, 0.070]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.084, 0.080, 0.056]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
          </mesh>
          {[-0.022, 0, 0.022].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0, 0.030]}>
              <boxGeometry args={[0.014, 0.014, 0.009]} />
              <meshStandardMaterial color={bi === 0 ? '#dc2626' : '#2563eb'} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 24V DC REGULATED INDUSTRIAL SMPS */}
      <ComponentModel id="smps-24v" explodeOffset={[0.15, -0.04, 0.12]} interaction={interaction}>
        <group position={[0.268, 0.440, -0.246]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.112, 0.078]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.054, 0.102, 0.060]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0.014, 0.032, 0.031]}>
            <sphereGeometry args={[0.0038, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </ComponentModel>

      {/* SEGREGATED TERMINAL BLOCKS & PE EARTHING BUSBAR */}
      <ComponentModel id="terminal-blocks" explodeOffset={[0.18, -0.04, 0.12]} interaction={interaction}>
        <group position={[0.372, 0.440, -0.252]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.115, 0.084, 0.070]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((ti) => (
            <mesh key={ti} position={[(ti - 4.5) * 0.009, 0, 0]} castShadow>
              <boxGeometry args={[0.007, 0.052, 0.044]} />
              <meshStandardMaterial
                color={
                  ti < 2
                    ? '#dc2626'
                    : ti < 4
                    ? '#ea580c'
                    : ti < 6
                    ? '#2563eb'
                    : ti < 8
                    ? '#16a34a'
                    : '#eab308'
                }
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
        {/* Bottom brass PE protective earth busbar */}
        <group position={[0.285, 0.245, -0.260]}>
          <mesh castShadow>
            <boxGeometry args={[0.200, 0.014, 0.014]} />
            <meshStandardMaterial color="#d97706" metalness={0.88} roughness={0.28} />
          </mesh>
        </group>
      </ComponentModel>
    </group>
  );
};
