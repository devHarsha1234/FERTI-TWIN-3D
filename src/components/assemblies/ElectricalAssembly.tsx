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
      servoActive: telemetry.conveyorRunning,
      weightStabilityState: telemetry.weightStabilityState,
    });
    hmi.texture.needsUpdate = true;
  }, [hmi, telemetry]);

  const shouldOpenDoor =
    interaction.viewMode === 'panel-interior' ||
    interaction.viewMode === 'exploded' ||
    interaction.viewMode === 'sensor-placement' ||
    (interaction.selectedId !== null && INTERIOR_PANEL_IDS.has(interaction.selectedId));

  // Overhead dry conduit from process bay probes into top of electrical cabinet
  const overheadConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.92, -0.20),
      new THREE.Vector3(0.02, 1.32, -0.25),
      new THREE.Vector3(0.22, 1.40, -0.25),
      new THREE.Vector3(0.45, 1.40, -0.22),
      new THREE.Vector3(0.45, 1.35, -0.22),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.011, 10, false);
  }, []);

  // Segregated lower field conduit to conveyor geared motor & photoelectric/pneumatic manifold
  const lowerFieldConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.19, -0.15),
      new THREE.Vector3(0.26, 0.11, -0.05),
      new THREE.Vector3(-0.08, 0.10, 0.04),
      new THREE.Vector3(-0.64, 0.12, 0.14),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.008, 10, false);
  }, []);

  useFrame((_, delta) => {
    if (doorPivotRef.current) {
      const targetAngle = shouldOpenDoor ? 2.28 : 0;
      doorPivotRef.current.rotation.y = THREE.MathUtils.lerp(
        doorPivotRef.current.rotation.y,
        targetAngle,
        Math.min(1, delta * 8)
      );
    }
  });

  const cabX = 0.53;
  const cabY = 0.78;
  const cabZ = -0.15;

  return (
    <group>
      {/* 43. MAIN ELECTRICAL CONTROL ENCLOSURE & CABLE GLANDS */}
      <ComponentModel
        id="electrical-enclosure"
        explodeOffset={[0.14, 0, -0.05]}
        interaction={interaction}
      >
        <group position={[cabX, cabY, cabZ]}>
          <mesh position={[0, 0, -0.182]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 1.20, 0.016]} />
            <meshStandardMaterial color="#d1d5db" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[-0.202, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.016, 1.20, 0.36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0.202, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.016, 1.20, 0.36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.592, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.016, 0.38]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.38} metalness={0.58} />
          </mesh>
          <mesh position={[0, -0.592, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.016, 0.38]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.45} metalness={0.6} />
          </mesh>
          {/* Galvanized backplate */}
          <mesh position={[0, 0, -0.155]} receiveShadow>
            <boxGeometry args={[0.38, 1.10, 0.008]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.78} />
          </mesh>
          {/* 4 DIN rails */}
          {[0.39, 0.24, 0.08, -0.24].map((ry, i) => (
            <mesh key={i} position={[0, ry, -0.145]}>
              <boxGeometry args={[0.35, 0.022, 0.008]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
          {/* Slotted PVC wiring ducts */}
          {[0.31, 0.16, -0.06, -0.36].map((dy, i) => (
            <mesh key={i} position={[0, dy, -0.135]}>
              <boxGeometry args={[0.35, 0.026, 0.032]} />
              <meshStandardMaterial color="#64748b" roughness={0.65} />
            </mesh>
          ))}
          {/* Bottom entry IP cable glands */}
          {[-0.12, -0.05, 0.02, 0.09].map((gx, gi) => (
            <mesh key={gi} position={[gx, -0.60, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.022, 10]} />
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

        {/* Hinged Front Door */}
        <group ref={doorPivotRef} position={[0.736, cabY, 0.036]}>
          <mesh position={[-0.206, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.412, 1.17, 0.016]} />
            <meshStandardMaterial color="#e5e7eb" roughness={0.38} metalness={0.5} />
          </mesh>
          {[-0.3, 0.3].map((ly, i) => (
            <mesh key={i} position={[-0.385, ly, 0.012]} castShadow>
              <cylinderGeometry args={[0.009, 0.009, 0.01, 14]} />
              <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.7} />
            </mesh>
          ))}

          {/* 46. MITSUBISHI GS2107-WTBD-N HMI */}
          <ComponentModel
            id="mitsubishi-hmi"
            explodeOffset={[0, 0, 0.14]}
            interaction={interaction}
          >
            <group position={[-0.206, 0.18, 0.014]}>
              <mesh castShadow>
                <boxGeometry args={[0.23, 0.165, 0.016]} />
                <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.4} />
              </mesh>
              <mesh position={[0, 0.074, 0.009]}>
                <boxGeometry args={[0.21, 0.005, 0.002]} />
                <meshStandardMaterial color="#C8102E" roughness={0.4} />
              </mesh>
              <mesh position={[0, -0.004, 0.009]}>
                <planeGeometry args={[0.195, 0.125]} />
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

          {/* 3. EMERGENCY-STOP PUSH BUTTON */}
          <ComponentModel id="e-stop" explodeOffset={[0, 0, 0.16]} interaction={interaction}>
            <group position={[-0.271, -0.06, 0.014]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.085, 0.085, 0.065]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh castShadow>
                <boxGeometry args={[0.058, 0.058, 0.014]} />
                <meshStandardMaterial color="#facc15" roughness={0.35} />
              </mesh>
              <mesh position={[0, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.019, 0.015, 0.024, 22]} />
                <meshStandardMaterial color="#dc2626" roughness={0.32} />
              </mesh>
            </group>
          </ComponentModel>

          {/* 4. MAIN ROTARY ELECTRICAL ISOLATOR */}
          <ComponentModel id="main-isolator" explodeOffset={[0, 0, 0.16]} interaction={interaction}>
            <group position={[-0.151, -0.06, 0.014]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.085, 0.085, 0.065]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh castShadow>
                <boxGeometry args={[0.062, 0.062, 0.014]} />
                <meshStandardMaterial color="#facc15" roughness={0.38} />
              </mesh>
              <mesh position={[0, 0, 0.016]} rotation={[0, 0, 0.45]} castShadow>
                <boxGeometry args={[0.016, 0.044, 0.022]} />
                <meshStandardMaterial color="#dc2626" roughness={0.35} />
              </mesh>
            </group>
          </ComponentModel>
        </group>
      </ComponentModel>

      {/* ===================================================================
          TOP DIN RAIL (Y = 1.17): FX5U PLC, ESP32 NODE, ETHERNET, RS-485
         =================================================================== */}

      {/* 44. MITSUBISHI FX5U-32MT/ES PLC */}
      <ComponentModel id="mitsubishi-plc" explodeOffset={[0.14, 0.06, 0.10]} interaction={interaction}>
        <group position={[0.425, 1.17, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.14, 0.11, 0.09]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.13, 0.09, 0.072]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.038, 0.037]}>
            <boxGeometry args={[0.118, 0.008, 0.002]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
          {[-0.04, -0.026, -0.012].map((lx, i) => (
            <mesh key={i} position={[lx, 0.015, 0.037]}>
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

      {/* 46. ESP32 SENSOR ACQUISITION SUBSYSTEM (PROTOTYPE MODBUS RTU SLAVE) */}
      <ComponentModel id="esp32-sensor-node" explodeOffset={[0.18, 0.06, 0.12]} interaction={interaction}>
        <group position={[0.545, 1.17, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.072, 0.11, 0.09]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {/* DIN carrier housing */}
          <mesh castShadow>
            <boxGeometry args={[0.060, 0.090, 0.068]} />
            <meshStandardMaterial color="#0f172a" roughness={0.42} metalness={0.35} />
          </mesh>
          {/* ESP32 PCB & RF shield can */}
          <mesh position={[0, 0.006, 0.036]}>
            <boxGeometry args={[0.044, 0.068, 0.005]} />
            <meshStandardMaterial color="#065f46" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.020, 0.040]}>
            <boxGeometry args={[0.022, 0.022, 0.005]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Prototype amber identification stripe */}
          <mesh position={[0, 0.040, 0.036]}>
            <boxGeometry args={[0.050, 0.007, 0.003]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.35} />
          </mesh>
          {/* Active & Modbus TX/RX LEDs */}
          <mesh position={[-0.012, -0.016, 0.040]}>
            <boxGeometry args={[0.006, 0.005, 0.003]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.95} />
          </mesh>
          <mesh position={[0.010, -0.016, 0.040]}>
            <boxGeometry args={[0.006, 0.005, 0.003]} />
            <meshStandardMaterial
              color={telemetry.isPlaying ? '#a855f7' : '#475569'}
              emissive={telemetry.isPlaying ? '#a855f7' : '#000000'}
              emissiveIntensity={telemetry.isPlaying ? 1.1 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 54. ETHERNET INTERFACE / SWITCH MODULE (PLC ↔ HMI & Digital Twin) */}
      <ComponentModel id="ethernet-comms" explodeOffset={[0.22, 0.06, 0.12]} interaction={interaction}>
        <group position={[0.645, 1.17, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.075, 0.11, 0.09]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.058, 0.086, 0.066]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.035, 0.034]}>
            <boxGeometry args={[0.048, 0.007, 0.002]} />
            <meshStandardMaterial color="#06b6d4" roughness={0.35} />
          </mesh>
          {[-0.012, 0.012].map((px, pi) => (
            <mesh key={pi} position={[px, -0.008, 0.034]}>
              <boxGeometry args={[0.014, 0.014, 0.003]} />
              <meshStandardMaterial color="#0891b2" emissive="#06b6d4" emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 54. RS-485 TRANSCEIVER & MODBUS RTU BUS (ESP32 Slave ↔ FX5U Master) */}
      <ComponentModel id="rs485-interface" explodeOffset={[0.16, 0.04, 0.14]} interaction={interaction}>
        <group position={[0.485, 1.095, -0.25]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.072, 0.046, 0.052]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.058, 0.026, 0.034]} />
            <meshStandardMaterial color="#9333ea" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <boxGeometry args={[0.038, 0.01, 0.003]} />
            <meshStandardMaterial
              color="#e9d5ff"
              emissive="#9333ea"
              emissiveIntensity={telemetry.isPlaying ? 1.0 : 0.55}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          INSTRUMENTATION RAIL (Y = 1.02): ESP32 SENSOR FRONT-END INTERFACES
          (Prototype Arrangement — Pending Calibration & Repeatability Testing)
         =================================================================== */}

      {/* 17. HX711 LOAD-CELL ADC MODULE */}
      <ComponentModel
        id="hx711-adc"
        explodeOffset={[0.14, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.375, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.09, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.076, 0.056]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.004, 0.029]}>
            <boxGeometry args={[0.038, 0.056, 0.004]} />
            <meshStandardMaterial color="#15803d" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.018, 0.032]}>
            <boxGeometry args={[0.024, 0.014, 0.003]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 30. MAX31865 PT100 RTD INTERFACE */}
      <ComponentModel
        id="max31865-rtd"
        explodeOffset={[0.16, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.455, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.068, 0.09, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.052, 0.076, 0.056]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.004, 0.029]}>
            <boxGeometry args={[0.038, 0.056, 0.004]} />
            <meshStandardMaterial color="#9a3412" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.018, 0.032]}>
            <boxGeometry args={[0.024, 0.014, 0.003]} />
            <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 27. INDEPENDENT EC INTERFACE CIRCUIT #1 (UPPER PROBE) */}
      <ComponentModel
        id="ec-interface-1"
        explodeOffset={[0.18, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.530, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.064, 0.09, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.048, 0.076, 0.056]} />
            <meshStandardMaterial color="#1e293b" roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.004, 0.029]}>
            <boxGeometry args={[0.034, 0.056, 0.004]} />
            <meshStandardMaterial color="#1e40af" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.018, 0.032]}>
            <boxGeometry args={[0.022, 0.014, 0.003]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 28. INDEPENDENT EC INTERFACE CIRCUIT #2 (LOWER PROBE) */}
      <ComponentModel
        id="ec-interface-2"
        explodeOffset={[0.20, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.605, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.064, 0.09, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.048, 0.076, 0.056]} />
            <meshStandardMaterial color="#1e293b" roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.004, 0.029]}>
            <boxGeometry args={[0.034, 0.056, 0.004]} />
            <meshStandardMaterial color="#0f766e" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.018, 0.032]}>
            <boxGeometry args={[0.022, 0.014, 0.003]} />
            <meshStandardMaterial color="#14b8a6" emissive="#14b8a6" emissiveIntensity={0.65} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          MIDDLE DIN RAIL (Y = 0.86): RELAYS, CONTACTOR, OVERLOAD, 24V SMPS
         =================================================================== */}

      {/* 48. INTERPOSING RELAYS */}
      <ComponentModel
        id="interposing-relays"
        explodeOffset={[0.14, 0, 0.14]}
        interaction={interaction}
      >
        <group position={[0.405, 0.86, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.085, 0.11, 0.08]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3, 4].map((ri) => (
            <mesh key={ri} position={[(ri - 2) * 0.013, 0, 0]} castShadow>
              <boxGeometry args={[0.01, 0.085, 0.056]} />
              <meshStandardMaterial color="#2563eb" roughness={0.45} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 49. CONVEYOR MOTOR CONTACTOR */}
      <ComponentModel
        id="motor-contactor"
        explodeOffset={[0.18, 0, 0.14]}
        interaction={interaction}
      >
        <group position={[0.505, 0.86, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.072, 0.11, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.058, 0.095, 0.068]} />
            <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.018, 0.035]}>
            <boxGeometry args={[0.024, 0.014, 0.003]} />
            <meshStandardMaterial
              color={telemetry.conveyorContactorEngaged ? '#ea580c' : '#64748b'}
              emissive={telemetry.conveyorContactorEngaged ? '#ea580c' : '#000000'}
              emissiveIntensity={telemetry.conveyorContactorEngaged ? 1.0 : 0}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 50. MOTOR THERMAL OVERLOAD PROTECTION */}
      <ComponentModel
        id="overload-protection"
        explodeOffset={[0.20, 0, 0.14]}
        interaction={interaction}
      >
        <group position={[0.565, 0.86, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.062, 0.10, 0.08]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.085, 0.062]} />
            <meshStandardMaterial color="#1f2937" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.012, 0.032]}>
            <cylinderGeometry args={[0.008, 0.008, 0.006, 12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 47. 24V DC REGULATED INDUSTRIAL SMPS */}
      <ComponentModel id="smps-24v" explodeOffset={[0.24, 0, 0.14]} interaction={interaction}>
        <group position={[0.645, 0.86, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.09, 0.125, 0.085]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.072, 0.115, 0.064]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.32} />
          </mesh>
          <mesh position={[0.018, 0.036, 0.033]}>
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
          </mesh>
        </group>
      </ComponentModel>

      {/* ===================================================================
          LOWER DIN RAIL (Y = 0.54): MCBs / FUSES & SEGREGATED TERMINALS / PE
         =================================================================== */}

      {/* 51. MCBs, FUSES & SURGE PROTECTION */}
      <ComponentModel
        id="mcbs-fuses"
        explodeOffset={[0.16, -0.05, 0.14]}
        interaction={interaction}
      >
        <group position={[0.42, 0.54, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.12, 0.10, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.095, 0.084, 0.058]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
          </mesh>
          {[-0.028, 0, 0.028].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0, 0.031]}>
              <boxGeometry args={[0.016, 0.014, 0.01]} />
              <meshStandardMaterial color={bi === 0 ? '#dc2626' : '#2563eb'} roughness={0.4} />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 52. SEGREGATED TERMINAL BLOCKS & PE EARTHING BUSBAR */}
      <ComponentModel
        id="terminal-blocks"
        explodeOffset={[0.24, -0.05, 0.14]}
        interaction={interaction}
      >
        <group position={[0.59, 0.54, -0.27]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.13, 0.09, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((ti) => (
            <mesh key={ti} position={[(ti - 4.5) * 0.01, 0, 0]} castShadow>
              <boxGeometry args={[0.008, 0.056, 0.046]} />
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
        <group position={[0.53, 0.34, -0.28]}>
          <mesh castShadow>
            <boxGeometry args={[0.22, 0.016, 0.014]} />
            <meshStandardMaterial color="#d97706" metalness={0.88} roughness={0.28} />
          </mesh>
        </group>
      </ComponentModel>
    </group>
  );
};
