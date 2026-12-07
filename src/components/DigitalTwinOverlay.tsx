import React from 'react';
import { TelemetrySnapshot } from '../hooks/useMachineAnimation';

interface ProcessTelemetryOverlayProps {
  telemetry: TelemetrySnapshot;
}

export const DigitalTwinOverlay: React.FC<ProcessTelemetryOverlayProps> = ({ telemetry }) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Physical Instrument Readout
        </span>
        <span className="text-[9px] font-medium text-slate-500">Illustrative Sequence</span>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-2 space-y-1 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Machine State</span>
          <span
            className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded ${
              telemetry.machineStatus === 'RUNNING SEQUENCE'
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {telemetry.machineStatus}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Active Step</span>
          <span className="font-semibold text-slate-800">{telemetry.stage.shortLabel}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <MetricCard
          label="Vessel Load Cell"
          value={`${telemetry.vesselWeightG.toFixed(1)} g`}
          highlight
        />
        <MetricCard
          label="Filling Load Cell"
          value={`${telemetry.fillWeightG.toFixed(1)} g`}
          highlight
        />
        <MetricCard label="24V Mixer Speed" value={`${telemetry.rpm} RPM`} />
        <MetricCard label="PT100 Temp" value={`${telemetry.temperatureC.toFixed(1)} °C`} />
        <MetricCard
          label="Upper EC Probe"
          value={`${telemetry.upperConductivity.toFixed(2)} mS/cm`}
        />
        <MetricCard
          label="Lower EC Probe"
          value={`${telemetry.lowerConductivity.toFixed(2)} mS/cm`}
        />
      </div>
    </div>
  );
};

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
    <div className={`text-[9px] font-medium ${highlight ? 'text-slate-300' : 'text-slate-500'}`}>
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
