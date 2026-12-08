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
  'mitsubishi-pac',
  'mitsubishi-servo-amp',
  'pwm-controller',
  'psu-24v',
  'vessel-load-cell-transmitter',
  'filling-load-cell-transmitter',
  'rtd-ec-transmitters',
  'plc-analog-interface',
  'protective-devices',
  'terminal-blocks',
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
    ].join('|');
    if (key === lastHmiKeyRef.current) return;
    lastHmiKeyRef.current = key;
    drawHmiScreenCanvas(hmi.canvas, {
      machineStatus: telemetry.machineStatus,
      stageLabel: telemetry.stage.shortLabel,
      stageIndex: telemetry.stage.index,
      isIdle: telemetry.isIdle,
      vesselWeightG: telemetry.vesselWeightG,
      fillWeightG: telemetry.fillWeightG,
      rpm: telemetry.rpm,
      temperatureC: telemetry.temperatureC,
      upperEc: telemetry.upperConductivity,
      lowerEc: telemetry.lowerConductivity,
      mixtureColor: telemetry.finalMixtureColor,
      servoActive: telemetry.servoMoving,
    });
    hmi.texture.needsUpdate = true;
  }, [hmi, telemetry]);

  const shouldOpenDoor =
    interaction.viewMode === 'panel-interior' ||
    interaction.viewMode === 'exploded' ||
    interaction.viewMode === 'sensor-placement' ||
    (interaction.selectedId !== null && INTERIOR_PANEL_IDS.has(interaction.selectedId));

  // Overhead dry conduit from mixer/probes into top of electrical cabinet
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

  // Servo motor & encoder cable conduit from MR-JET-20G to servo motor
  const servoConduitGeom = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.43, 0.19, -0.15),
      new THREE.Vector3(0.28, 0.14, -0.04),
      new THREE.Vector3(-0.08, 0.14, 0.04),
      new THREE.Vector3(-0.15, 0.25, 0.08),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.007, 10, false);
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

  // Cabinet bay: X = 0.32..0.74 (W=0.42, center=0.53), Y = 0.18..1.38 (H=1.20, center=0.78), Z = -0.34..+0.04 (D=0.38, center=-0.15)
  const cabX = 0.53;
  const cabY = 0.78;
  const cabZ = -0.15;

  return (
    <group>
      {/* 35. ELECTRICAL CONTROL CABINET & CABLE CONDUITS */}
      <ComponentModel
        id="electrical-enclosure"
        explodeOffset={[0.14, 0, -0.05]}
        interaction={interaction}
      >
        <group position={[cabX, cabY, cabZ]}>
          {/* Back wall */}
          <mesh position={[0, 0, -0.182]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 1.20, 0.016]} />
            <meshStandardMaterial color="#d1d5db" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Left & Right walls */}
          <mesh position={[-0.202, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.016, 1.20, 0.36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          <mesh position={[0.202, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.016, 1.20, 0.36]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.42} metalness={0.55} />
          </mesh>
          {/* Top & Bottom */}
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
          {/* 4 DIN rails on backplate */}
          {[0.39, 0.24, 0.08, -0.24].map((ry, i) => (
            <mesh key={i} position={[0, ry, -0.145]}>
              <boxGeometry args={[0.35, 0.022, 0.008]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Overhead dry conduit & servo cable tray */}
        <mesh geometry={overheadConduitGeom} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
        <mesh geometry={servoConduitGeom} castShadow>
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>

        {/* Hinged Front Door (pivots from right edge X = 0.736, Z = +0.036) */}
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

          {/* 37. MITSUBISHI GS2107-WTBD-N HMI (Mounted on cabinet door) */}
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

          {/* 3. EMERGENCY-STOP PUSH BUTTON & MAIN ISOLATOR (Mounted on cabinet door) */}
          <ComponentModel id="e-stop" explodeOffset={[0, 0, 0.16]} interaction={interaction}>
            <group position={[-0.206, -0.06, 0.014]}>
              <mesh userData={{ isHitBox: true }}>
                <boxGeometry args={[0.22, 0.08, 0.06]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>
              <mesh position={[-0.065, 0, 0]} castShadow>
                <boxGeometry args={[0.058, 0.058, 0.014]} />
                <meshStandardMaterial color="#facc15" roughness={0.35} />
              </mesh>
              <mesh position={[-0.065, 0, 0.018]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.019, 0.015, 0.024, 22]} />
                <meshStandardMaterial color="#dc2626" roughness={0.32} />
              </mesh>
              <mesh position={[0.055, 0, 0]} castShadow>
                <boxGeometry args={[0.062, 0.062, 0.014]} />
                <meshStandardMaterial color="#facc15" roughness={0.38} />
              </mesh>
              <mesh position={[0.055, 0, 0.016]} rotation={[0, 0, 0.45]} castShadow>
                <boxGeometry args={[0.016, 0.044, 0.022]} />
                <meshStandardMaterial color="#dc2626" roughness={0.35} />
              </mesh>
            </group>
          </ComponentModel>
        </group>
      </ComponentModel>

      {/* ===================================================================
          INTERIOR DIN-RAIL HARDWARE (Z = -0.26)
         =================================================================== */}

      {/* 36. MITSUBISHI FX5U-32MT/ES PLC (Main Process Controller) */}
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
                color={i < 2 ? '#22c55e' : '#475569'}
                emissive={i < 2 ? '#22c55e' : '#000000'}
                emissiveIntensity={i < 2 ? 1.2 : 0}
              />
            </mesh>
          ))}
        </group>
      </ComponentModel>

      {/* 39. MITSUBISHI MXF100-16-N32 PAC (Provisional pending motion architecture confirmation) */}
      <ComponentModel id="mitsubishi-pac" explodeOffset={[0.20, 0.06, 0.12]} interaction={interaction}>
        <group position={[0.595, 1.17, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.13, 0.11, 0.09]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.115, 0.09, 0.072]} />
            <meshStandardMaterial color="#1f2937" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.038, 0.037]}>
            <boxGeometry args={[0.105, 0.008, 0.002]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.008, 0.037]}>
            <boxGeometry args={[0.045, 0.014, 0.002]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 43. VESSEL LOAD-CELL WEIGHING TRANSMITTER (Y = 1.02) */}
      <ComponentModel
        id="vessel-load-cell-transmitter"
        explodeOffset={[0.16, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.38, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.055, 0.09, 0.07]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.078, 0.058]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.016, 0.03]}>
            <boxGeometry args={[0.024, 0.012, 0.003]} />
            <meshStandardMaterial color="#C8102E" emissive="#C8102E" emissiveIntensity={0.5} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 44. CONTAINER WEIGHING TRANSMITTER (Separate from vessel transmitter) */}
      <ComponentModel
        id="filling-load-cell-transmitter"
        explodeOffset={[0.18, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.45, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.055, 0.09, 0.07]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.044, 0.078, 0.058]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.016, 0.03]}>
            <boxGeometry args={[0.024, 0.012, 0.003]} />
            <meshStandardMaterial color="#C8102E" emissive="#C8102E" emissiveIntensity={0.5} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 45. PT100 RTD & DUAL-CHANNEL EC TRANSMITTERS */}
      <ComponentModel
        id="rtd-ec-transmitters"
        explodeOffset={[0.20, 0.04, 0.12]}
        interaction={interaction}
      >
        {[0.52, 0.59].map((tx, i) => (
          <group key={i} position={[tx, 1.02, -0.265]}>
            <mesh userData={{ isHitBox: true }}>
              <boxGeometry args={[0.055, 0.09, 0.07]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh castShadow>
              <boxGeometry args={[0.044, 0.078, 0.058]} />
              <meshStandardMaterial color="#1e293b" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.016, 0.03]}>
              <boxGeometry args={[0.024, 0.012, 0.003]} />
              <meshStandardMaterial
                color={i === 0 ? '#d97706' : '#16a34a'}
                emissive={i === 0 ? '#d97706' : '#16a34a'}
                emissiveIntensity={0.5}
              />
            </mesh>
          </group>
        ))}
      </ComponentModel>

      {/* 46. PLC ANALOGUE INPUT EXPANSION INTERFACE */}
      <ComponentModel
        id="plc-analog-interface"
        explodeOffset={[0.22, 0.04, 0.12]}
        interaction={interaction}
      >
        <group position={[0.66, 1.02, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.055, 0.09, 0.07]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.046, 0.078, 0.058]} />
            <meshStandardMaterial color="#334155" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.016, 0.03]}>
            <boxGeometry args={[0.024, 0.012, 0.003]} />
            <meshStandardMaterial color="#2563eb" emissive="#2563eb" emissiveIntensity={0.5} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 39. MITSUBISHI MR-JET-20G SERVO AMPLIFIER (Middle Rail Y = 0.86) */}
      <ComponentModel
        id="mitsubishi-servo-amp"
        explodeOffset={[0.16, 0.0, 0.14]}
        interaction={interaction}
      >
        <group position={[0.42, 0.86, -0.25]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.11, 0.14, 0.10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, -0.025]} castShadow>
            <boxGeometry args={[0.075, 0.13, 0.024]} />
            <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.015]} castShadow>
            <boxGeometry args={[0.072, 0.125, 0.066]} />
            <meshStandardMaterial color="#1e293b" roughness={0.42} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0.048, 0.049]}>
            <boxGeometry args={[0.062, 0.008, 0.002]} />
            <meshStandardMaterial color="#C8102E" roughness={0.4} />
          </mesh>
          {/* Servo ready / active positioning display */}
          <mesh position={[0, 0.015, 0.049]}>
            <boxGeometry args={[0.036, 0.02, 0.003]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={telemetry.servoMoving ? '#22c55e' : '#38bdf8'}
              emissiveIntensity={telemetry.servoMoving ? 1.1 : 0.7}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 41. 24V DC PWM MOTOR SPEED CONTROLLER (For 24V DC Geared Mixer Motor) */}
      <ComponentModel
        id="pwm-controller"
        explodeOffset={[0.20, 0.0, 0.14]}
        interaction={interaction}
      >
        <group position={[0.535, 0.86, -0.26]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.08, 0.12, 0.08]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.066, 0.105, 0.06]} />
            <meshStandardMaterial color="#334155" roughness={0.42} metalness={0.45} />
          </mesh>
          <mesh position={[0, 0.02, 0.031]}>
            <boxGeometry args={[0.034, 0.018, 0.003]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={telemetry.mixerActive ? '#f59e0b' : '#475569'}
              emissiveIntensity={telemetry.mixerActive ? 0.9 : 0.2}
            />
          </mesh>
        </group>
      </ComponentModel>

      {/* 41. 24V DC INDUSTRIAL POWER SUPPLY */}
      <ComponentModel id="psu-24v" explodeOffset={[0.24, 0.0, 0.14]} interaction={interaction}>
        <group position={[0.64, 0.86, -0.26]}>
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

      {/* 43. PROTECTIVE DEVICES (MCBs, RCCB, Safety Relay & PE Busbar) */}
      <ComponentModel
        id="protective-devices"
        explodeOffset={[0.16, -0.05, 0.14]}
        interaction={interaction}
      >
        {/* MCB & RCCB Breakers */}
        <group position={[0.40, 0.54, -0.265]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.085, 0.10, 0.075]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.07, 0.084, 0.058]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
          </mesh>
          <mesh position={[-0.016, 0, 0.031]}>
            <boxGeometry args={[0.016, 0.014, 0.01]} />
            <meshStandardMaterial color="#2563eb" roughness={0.4} />
          </mesh>
          <mesh position={[0.016, 0, 0.031]}>
            <boxGeometry args={[0.016, 0.014, 0.01]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
        </group>
        {/* Dual-Channel Safety Relay */}
        <group position={[0.495, 0.54, -0.265]}>
          <mesh castShadow>
            <boxGeometry args={[0.048, 0.095, 0.06]} />
            <meshStandardMaterial color="#eab308" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.01, 0.031]}>
            <sphereGeometry args={[0.004, 10, 10]} />
            <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.0} />
          </mesh>
        </group>
        {/* Bottom Brass PE Busbar */}
        <group position={[0.53, 0.34, -0.28]}>
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.016, 0.014]} />
            <meshStandardMaterial color="#d97706" metalness={0.88} roughness={0.28} />
          </mesh>
        </group>
      </ComponentModel>

      {/* 44. TERMINAL BLOCKS & CABLE DUCTS */}
      <ComponentModel
        id="terminal-blocks"
        explodeOffset={[0.24, -0.05, 0.14]}
        interaction={interaction}
      >
        <group position={[0.625, 0.54, -0.27]}>
          <mesh userData={{ isHitBox: true }}>
            <boxGeometry args={[0.10, 0.08, 0.07]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((ti) => (
            <mesh key={ti} position={[(ti - 3.5) * 0.009, 0, 0]} castShadow>
              <boxGeometry args={[0.007, 0.056, 0.046]} />
              <meshStandardMaterial
                color={ti === 7 ? '#22c55e' : ti >= 5 ? '#3b82f6' : '#94a3b8'}
                roughness={0.5}
              />
            </mesh>
          ))}
        </group>
        {/* Slotted PVC wiring ducts */}
        {[1.09, 0.94, 0.72, 0.42].map((dy, i) => (
          <mesh key={i} position={[0.53, dy, -0.285]}>
            <boxGeometry args={[0.35, 0.028, 0.032]} />
            <meshStandardMaterial color="#64748b" roughness={0.65} />
          </mesh>
        ))}
      </ComponentModel>
    </group>
  );
};
