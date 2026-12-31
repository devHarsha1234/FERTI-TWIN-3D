import React from 'react';
import { AlertTriangle, Activity, Sparkles, ShieldCheck, Gauge, FlaskConical } from 'lucide-react';
import {
  AnomalyScenarioId,
  TelemetrySnapshot,
} from '../hooks/useMachineAnimation';

interface DigitalTwinOverlayProps {
  telemetry: TelemetrySnapshot;
  anomalyScenario: AnomalyScenarioId;
  onChangeScenario: (scenario: AnomalyScenarioId) => void;
  compact?: boolean;
}

const SCENARIO_OPTIONS: { id: AnomalyScenarioId; label: string }[] = [
  { id: 'normal', label: 'Normal Operation (3:2 Mass)' },
  { id: 'slow-dosing-a', label: 'Anomaly: Slow KNO₃ Dosing' },
  { id: 'ec-non-uniformity', label: 'Anomaly: EC Non-Uniformity' },
  { id: 'temp-deviation', label: 'Anomaly: Temp Limit Deviation' },
];

export const DigitalTwinOverlay: React.FC<DigitalTwinOverlayProps> = ({
  telemetry,
  anomalyScenario,
  onChangeScenario,
  compact = false,
}) => {
  const statusStyle =
    telemetry.machineStatus === 'RUNNING SEQUENCE'
      ? 'bg-emerald-100 text-emerald-700'
      : telemetry.machineStatus === 'CYCLE COMPLETE'
      ? 'bg-sky-100 text-sky-800'
      : telemetry.machineStatus === 'PAUSED'
      ? 'bg-amber-100 text-amber-800'
      : 'bg-slate-100 text-slate-700';

  const activeStepLabel = telemetry.isIdle
    ? '1. IDLE (Ready)'
    : telemetry.isComplete
    ? 'CYCLE COMPLETE'
    : telemetry.stage.code;

  if (compact) {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Live Telemetry Summary
          </span>
          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[9px] font-bold text-amber-800">
            DEMO / SIM DATA
          </span>
        </div>

        <div className="rounded-md border border-slate-200 bg-white p-2 space-y-1 text-[10px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Batch ID / Stage</span>
            <span className="font-mono font-bold text-slate-800">
              {telemetry.batchIdLabel} · {activeStepLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">KNO₃ / MKP Actual</span>
            <span className="font-mono font-semibold text-slate-800">
              {telemetry.actualMassAG.toFixed(1)} g / {telemetry.actualMassBG.toFixed(1)} g
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Ratio (Cfg {telemetry.configuredRatioLabel})</span>
            <span className="font-mono font-semibold text-slate-800">
              {telemetry.actualRatioLabel} ({telemetry.ratioDeviationPct >= 0 ? '+' : ''}
              {telemetry.ratioDeviationPct.toFixed(1)}%)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <MetricCard
            label={
              telemetry.weightStabilityState === 'VIBRATION-AFFECTED'
                ? 'Load Cell (Vib-Affected)'
                : telemetry.isDosingSettling
                ? `Load Cell (${telemetry.weightStabilityState})`
                : 'Tank Load Cell (HX711)'
            }
            value={`${telemetry.vesselWeightG.toFixed(1)} g`}
            highlight
          />
          <MetricCard
            label="Agitator / PT100 (MAX31865)"
            value={`${telemetry.rpm} RPM · ${telemetry.temperatureC.toFixed(1)}°C`}
            highlight
          />
          <MetricCard
            label="Upper EC (Ch 1)"
            value={`${telemetry.upperConductivity.toFixed(2)} mS/cm`}
          />
          <MetricCard
            label="Lower EC (Ch 2)"
            value={`${telemetry.lowerConductivity.toFixed(2)} mS/cm`}
          />
        </div>

        <div className="rounded border border-amber-200 bg-amber-50/70 px-2 py-1 text-[9px] text-amber-950">
          Prototype ESP32 + HX711 + MAX31865 + EC Node (RS-485 Slave → FX5U Master) · Pending calibration
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
      {/* Mandatory DEMO vs LIVE PLC Data Banner */}
      <div className="rounded-md border border-amber-300 bg-amber-50 p-2 text-[10px] text-amber-950 space-y-1">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase tracking-wider">
            DEMO / SIMULATION DATA (Not Live PLC Readings)
          </span>
          <span className={`font-mono font-bold px-1.5 py-0.5 rounded ${statusStyle}`}>
            {telemetry.machineStatus}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-emerald-900 font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
          <span>Read-only monitoring · FX5U PLC sole main controller</span>
        </div>
        <div className="text-[9px] text-amber-900 border-t border-amber-200/80 pt-1">
          <strong>Prototype Sensor Subsystem:</strong> ESP32 + HX711 + EC Circuits + MAX31865 via
          RS-485 Modbus RTU (pending calibration &amp; repeatability testing; no hardware claimed
          validated).
        </div>
      </div>

      {/* 1. BATCH INFORMATION (Gravimetric Mass-Based KNO3 + MKP) */}
      <section className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
            <FlaskConical className="w-3.5 h-3.5 text-brand-red" />
            <span>Batch Gravimetric Telemetry</span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
              telemetry.weightStabilityState === 'STABLE CAPTURED'
                ? 'bg-emerald-100 text-emerald-800'
                : telemetry.weightStabilityState === 'SETTLING'
                ? 'bg-sky-100 text-sky-800'
                : telemetry.weightStabilityState === 'VIBRATION-AFFECTED'
                ? 'bg-amber-100 text-amber-900'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {telemetry.weightStabilityState}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="rounded bg-slate-900 text-white p-2">
            <div className="text-slate-300 text-[9px]">
              {telemetry.isWeightAuthoritative
                ? 'Tank Load-Cell Net Mass'
                : 'Live Load Cell (Vib-Affected)'}
            </div>
            <div className="font-mono font-bold text-sm tabular-nums">
              {telemetry.vesselWeightG.toFixed(1)} g
            </div>
            <div className="text-[9px] text-slate-400">
              {telemetry.capturedBatchMassG > 0
                ? `Settled Lock: ${telemetry.capturedBatchMassG.toFixed(1)} g`
                : `Target: ${telemetry.targetBatchMassG.toFixed(1)} g (Tare 0.0 g)`}
            </div>
          </div>

          <div className="rounded border border-slate-200 bg-slate-50 p-2">
            <div className="text-slate-500 text-[9px]">Actual vs Target Ratio</div>
            <div className="font-mono font-bold text-sm text-slate-900">
              {telemetry.actualRatioLabel}
            </div>
            <div className="text-[9px] text-slate-600">
              Cfg {telemetry.configuredRatioLabel} · Dev:{' '}
              <strong>
                {telemetry.ratioDeviationPct >= 0 ? '+' : ''}
                {telemetry.ratioDeviationPct.toFixed(1)}%
              </strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="rounded border border-blue-200 bg-blue-50/50 p-1.5">
            <div className="flex items-center gap-1 font-semibold text-blue-900">
              <span
                className="w-2.5 h-2.5 rounded-sm border border-slate-300"
                style={{ backgroundColor: telemetry.colorA }}
              />
              Liquid A (KNO₃)
            </div>
            <div className="font-mono text-slate-800 mt-0.5">
              Actual: <strong>{telemetry.actualMassAG.toFixed(1)} g</strong>
            </div>
            <div className="text-[9px] text-slate-500">
              Target: {telemetry.targetMassAG.toFixed(1)} g
            </div>
          </div>

          <div className="rounded border border-amber-200 bg-amber-50/50 p-1.5">
            <div className="flex items-center gap-1 font-semibold text-amber-900">
              <span
                className="w-2.5 h-2.5 rounded-sm border border-slate-300"
                style={{ backgroundColor: telemetry.colorB }}
              />
              Liquid B (MKP)
            </div>
            <div className="font-mono text-slate-800 mt-0.5">
              Actual: <strong>{telemetry.actualMassBG.toFixed(1)} g</strong>
            </div>
            <div className="text-[9px] text-slate-500">
              PLC Calc Target: {telemetry.plcCalculatedTargetBG.toFixed(1)} g
            </div>
          </div>
        </div>

        <div className="text-[9px] text-slate-500 leading-snug">
          KNO₃ and MKP solutions are configurable candidate blends; colors are visualization-only
          and concentrations require experimental validation.
        </div>
      </section>

      {/* 2. MIXING INFORMATION & CONDUCTIVITY TREND */}
      <section className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700">
            <Activity className="w-3.5 h-3.5 text-emerald-700" />
            <span>Mixing Uniformity &amp; PT100 Thermal</span>
          </div>
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
              telemetry.mixingEndpointStatus === 'ENDPOINT READY'
                ? 'bg-emerald-100 text-emerald-800'
                : telemetry.mixingEndpointStatus === 'NON-UNIFORM'
                ? 'bg-red-100 text-red-800'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {telemetry.mixingEndpointStatus}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[10px]">
          <MetricCard
            label="Upper EC"
            value={`${telemetry.upperConductivity.toFixed(2)} mS`}
          />
          <MetricCard
            label="Lower EC"
            value={`${telemetry.lowerConductivity.toFixed(2)} mS`}
          />
          <MetricCard
            label="Δ EC Diff"
            value={`${telemetry.conductivityDiff.toFixed(2)} mS`}
          />
        </div>

        {/* Live EC Convergence Trend SVG Chart */}
        <div className="rounded border border-slate-200 bg-slate-50 p-2">
          <div className="flex items-center justify-between text-[9px] text-slate-600 mb-1">
            <span className="font-semibold">Upper vs Lower EC Trend (Time)</span>
            <div className="flex items-center gap-2 font-mono">
              <span className="text-emerald-700">● Upper</span>
              <span className="text-blue-700">● Lower</span>
            </div>
          </div>
          <EcTrendChart samples={telemetry.ecTrend} />
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
          <MetricCard
            label={`PT100 (${telemetry.recipe.tempLowLimitC}–${telemetry.recipe.tempHighLimitC}°C)`}
            value={`${telemetry.temperatureC.toFixed(1)} °C`}
          />
          <MetricCard
            label="Mixing Duration"
            value={`${telemetry.mixingDurationSec.toFixed(1)} s (${telemetry.rpm} RPM)`}
          />
        </div>

        <div className="text-[9px] text-slate-500 leading-snug">
          Scientific limitation: Converging EC suggests possible uniformity only and does not
          directly prove nutrient composition without calibrated gravimetric samples.
        </div>
      </section>

      {/* 3. MACHINE INFORMATION & PNEUMATIC GATE STATUS */}
      <section className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1.5 text-[10px]">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-1">
          <Gauge className="w-3.5 h-3.5 text-slate-700" />
          <span>PLC Field Equipment States</span>
        </div>
        <StatusRow label="Process Stage" value={activeStepLabel} />
        <StatusRow
          label="Gravity Solenoid Valves A & B"
          value={
            telemetry.dosingValveAOpen
              ? 'Valve A OPEN (Gravity KNO₃)'
              : telemetry.dosingValveBOpen
              ? 'Valve B OPEN (Gravity MKP)'
              : telemetry.isDosingSettling
              ? `Closed · ${telemetry.weightStabilityState}`
              : 'Idle / NC Sealed'
          }
        />
        <StatusRow
          label="ESP32 Node (RS-485 Slave)"
          value={`${telemetry.esp32FaultStatus} → FX5U Master`}
        />
        <StatusRow
          label="HG-KNS23 / MR-JET-20G (1:1)"
          value={
            telemetry.mixerActive
              ? `Running (${telemetry.rpm} RPM · ${telemetry.servoTorquePct.toFixed(0)}% Trq)`
              : telemetry.servoDriveReady
              ? `Ready · ${telemetry.servoCommLink}`
              : 'Standby'
          }
        />
        <StatusRow
          label="Filling Valve & Nozzle"
          value={`${telemetry.solenoidOpen ? 'OPEN (Dispensing)' : 'CLOSED'} · Under Validation`}
        />
        <StatusRow
          label="Conveyor Geared Motor"
          value={
            telemetry.conveyorContactorEngaged
              ? 'Contactor ON (Fixed Speed)'
              : 'Contactor OFF'
          }
        />
        <StatusRow
          label="Pneumatic Stopper Gate"
          value={
            telemetry.gateExtendedSensor
              ? 'EXTENDED (Reed Confirmed)'
              : telemetry.gateRetractedSensor
              ? 'RETRACTED (Reed Confirmed)'
              : 'TRANSITIONING'
          }
        />
        <StatusRow
          label="Photoelectric Bottle Sensors"
          value={
            telemetry.fillingStationDetected
              ? 'Bottle Confirmed at Station'
              : telemetry.infeedPresenceDetected
              ? 'Approaching Infeed'
              : telemetry.outfeedDetected
              ? 'Outfeed Exited'
              : 'Clear'
          }
        />
      </section>

      {/* 4. DIGITAL TWIN INTELLIGENCE (WHAT-IF & ANOMALY DETECTION) */}
      <section className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-2 text-[10px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-800">
            <Sparkles className="w-3.5 h-3.5 text-brand-red" />
            <span>Digital Twin Intelligence &amp; What-If</span>
          </div>
          <span className="font-mono text-slate-600">
            Cycle: {telemetry.intelligence.elapsedTimeSec}s /{' '}
            <strong>{telemetry.intelligence.predictedCycleTimeSec}s est.</strong>
          </span>
        </div>

        <label className="block space-y-1">
          <span className="text-[9px] font-semibold uppercase text-slate-500">
            Simulated Operating / Anomaly Scenario
          </span>
          <select
            value={anomalyScenario}
            onChange={(e) => onChangeScenario(e.target.value as AnomalyScenarioId)}
            className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 focus:outline-none focus:border-brand-red"
          >
            {SCENARIO_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        {telemetry.intelligence.activeAlarms.length > 0 && (
          <div className="rounded border border-red-300 bg-red-50 p-2 space-y-1 text-red-900">
            <div className="flex items-center gap-1 font-bold text-[10px]">
              <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
              <span>Detected Anomalies</span>
            </div>
            {telemetry.intelligence.activeAlarms.map((al, i) => (
              <div key={i} className="leading-snug">
                • {al}
              </div>
            ))}
          </div>
        )}

        <div className="rounded border border-sky-200 bg-white p-2 space-y-1 text-slate-700">
          <div className="font-bold text-[10px] text-sky-900">
            Operator-Approved Optimisation Advisory (Non-Bypassing)
          </div>
          {telemetry.intelligence.optimizationNotes.map((note, i) => (
            <div key={i} className="leading-snug">
              • {note}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const EcTrendChart: React.FC<{ samples: TelemetrySnapshot['ecTrend'] }> = ({ samples }) => {
  const w = 260;
  const h = 58;
  if (samples.length < 2) {
    return (
      <div className="h-[58px] flex items-center justify-center text-[10px] text-slate-400 font-mono">
        EC trend starts during Stage 4 (MIX + HEAT)
      </div>
    );
  }
  const toPts = (key: 'upperEc' | 'lowerEc') =>
    samples
      .map((s) => {
        const x = 6 + (s.progressPct / 100) * (w - 12);
        const normY = Math.max(0, Math.min(1, (s[key] - 1.0) / 5.0));
        const y = h - 6 - normY * (h - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[58px] bg-white rounded border border-slate-100">
      <line x1="6" y1={h / 2} x2={w - 6} y2={h / 2} stroke="#E2E8F0" strokeDasharray="3 3" />
      <polyline fill="none" stroke="#15803D" strokeWidth="2" points={toPts('upperEc')} />
      <polyline fill="none" stroke="#1D4ED8" strokeWidth="2" points={toPts('lowerEc')} />
    </svg>
  );
};

const StatusRow: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-2 border-b border-slate-50 pb-1 last:border-b-0 last:pb-0">
    <span className="text-slate-500">{label}</span>
    <span className="font-mono font-semibold text-slate-800 text-right">{value}</span>
  </div>
);

const MetricCard: React.FC<{ label: string; value: string; highlight?: boolean }> = ({
  label,
  value,
  highlight,
}) => (
  <div
    className={`rounded border p-1.5 ${
      highlight ? 'border-slate-300 bg-slate-900 text-white' : 'border-slate-200 bg-white'
    }`}
  >
    <div className={`text-[9px] font-medium truncate ${highlight ? 'text-slate-300' : 'text-slate-500'}`}>
      {label}
    </div>
    <div
      className={`text-[11px] font-mono font-bold tabular-nums ${
        highlight ? 'text-white' : 'text-slate-900'
      }`}
    >
      {value}
    </div>
  </div>
);
