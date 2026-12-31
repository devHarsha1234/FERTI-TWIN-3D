import React from 'react';
import { Cable, ArrowRight, ShieldCheck } from 'lucide-react';

interface WiringLegendPanelProps {
  showConnections: boolean;
  onToggleConnections: () => void;
}

const WIRING_LEGEND = [
  {
    color: '#DC2626',
    name: 'RED — Main AC Power',
    path: 'Main Isolator → MCBs / RCCB → 24V SMPS, Motor Contactor & MR-JET-20G (200–240 V AC)',
    status: 'Finalized / Ratings pending load calc',
  },
  {
    color: '#EA580C',
    name: 'ORANGE — Motor & Servo Drive Power',
    path: 'MR-JET-20G (U/V/W) → HG-KNS23 (200W) | Contactor → Overload → Fixed-Speed Conveyor Motor',
    status: 'Finalized servo mixer + fixed-speed conveyor',
  },
  {
    color: '#2563EB',
    name: 'BLUE — 24 V DC Control, Discrete I/O & CN2 Encoder',
    path: '24V SMPS → FX5U PLC → Relays → Gravity NC Solenoid Valves A/B, Discharge Valve, 5/2 Valve | CN2 ↔ MR-JET-20G',
    status: 'Finalized (Gravity-fed NC dosing valves; no pumps)',
  },
  {
    color: '#16A34A',
    name: 'GREEN — Prototype Sensor Acquisition Front-Ends',
    path: '1× Single-Point Load Cell → HX711 ADC | EC Probes 1&2 → Independent EC Interfaces | PT100 → MAX31865 → ESP32 Node',
    status: 'Prototype Arrangement (Pending calibration & repeatability testing)',
  },
  {
    color: '#9333EA',
    name: 'PURPLE — RS-485 / Modbus RTU (ESP32 Slave ↔ FX5U Master)',
    path: 'ESP32 Sensor Subsystem (Slave) ↔ RS-485 Transceiver ↔ FX5U-32MT/ES Built-in RS-485 Port (Master)',
    status: 'Proposed Sensor Telemetry Bus (FX5U remains sole main sequence controller)',
  },
  {
    color: '#06B6D4',
    name: 'CYAN — Ethernet / CC-Link IE Field Basic',
    path: 'FX5U-32MT/ES PLC ↔ Ethernet Switch ↔ MR-JET-20G, GS2107 HMI & DT Backend',
    status: 'Finalized (Telemetry read-only by default)',
  },
  {
    color: '#EAB308',
    name: 'YELLOW — Pneumatic Air Lines',
    path: 'Compressed Air → FRL Unit → 5/2 Solenoid Valve → Flow-Control Valves → Double-Acting Cylinder',
    status: 'Proposed (Air lines physically separated from electrical ducts)',
  },
  {
    color: '#64748B',
    name: 'GREY — Mechanical Linkages',
    path: 'Tank Platen → 1× Single-Point Load Cell | HG-KNS23 → 14/8 Coupling → Bearing → SS316 Ø8 Shaft (Ø40 45° Impeller) | Cylinder → Gate',
    status: 'Mechanical Assembly',
  },
];

const SIGNAL_CHAINS = [
  {
    title: 'Servo Mixing Drive Chain (1:1 Direct)',
    chain: 'FX5U-32MT/ES (CC-Link IE Field Basic) ↔ MR-JET-20G (200W) → 63×60 Junction Block + 2m CN2 Encoder ↔ HG-KNS23 (50–400 RPM)',
  },
  {
    title: 'Gravimetric Weighing Chain (Single Load Cell)',
    chain: '1× Single-Point Load Cell (mV/V) → HX711 ADC → ESP32 (Filter/Stability) → RS-485 Modbus RTU → FX5U Master',
  },
  {
    title: 'Dual EC & PT100 Thermal Chain (Prototype)',
    chain: 'EC Probes 1&2 → EC Interfaces 1&2 & PT100 → MAX31865 → ESP32 → RS-485 Modbus RTU → FX5U Master',
  },
  {
    title: 'Conveyor Motor Control Chain',
    chain: 'FX5U PLC DO → Interposing Relay → Motor Contactor → Overload Relay → Geared Conveyor Motor',
  },
  {
    title: 'Pneumatic Stopper Gate Chain',
    chain: 'FRL → 5/2 Valve (PLC DO) → Flow Controls → Cylinder ↔ Reed Sensors (Ext/Ret) → FX5U PLC DI',
  },
  {
    title: 'Digital Twin Data Flow',
    chain: 'ESP32 (Slave) → FX5U PLC (Sole Main Controller) → Ethernet → Backend/API → Digital Twin UI (AI Advisory Only)',
  },
];

export const WiringLegendPanel: React.FC<WiringLegendPanelProps> = ({
  showConnections,
  onToggleConnections,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Cable className="w-4 h-4 text-sky-700" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Wiring &amp; Signal Architecture
          </h2>
        </div>
        <button
          type="button"
          onClick={onToggleConnections}
          className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
            showConnections
              ? 'bg-sky-700 border-sky-700 text-white'
              : 'bg-white border-slate-300 text-slate-700'
          }`}
        >
          {showConnections ? '3D Lines: ON' : '3D Lines: OFF'}
        </button>
      </div>

      <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
          Color-Coded Connection Legend (Electrical &amp; Pneumatic Segregated)
        </div>
        <div className="space-y-1.5">
          {WIRING_LEGEND.map((item) => (
            <div
              key={item.name}
              className="rounded border border-slate-200 bg-white p-2 space-y-0.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3.5 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-bold text-[11px] text-slate-900">{item.name}</span>
              </div>
              <div className="text-[10px] text-slate-700 pl-5">{item.path}</div>
              <div className="text-[9px] font-mono text-slate-500 pl-5">
                Status: {item.status}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-md border border-slate-200 bg-white p-2.5 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
          Signal-Conditioning &amp; Control Paths
        </div>
        {SIGNAL_CHAINS.map((sc) => (
          <div key={sc.title} className="border-t border-slate-100 pt-1.5 first:border-t-0 first:pt-0">
            <div className="text-[10px] font-semibold text-slate-800 flex items-center gap-1">
              <ArrowRight className="w-3 h-3 text-brand-red shrink-0" />
              {sc.title}
            </div>
            <div className="text-[10px] font-mono text-slate-600 pl-4 leading-snug">
              {sc.chain}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-md border border-amber-300 bg-amber-50/80 p-2.5 text-[10px] text-amber-950">
        <strong>Prototype Sensor Subsystem Notice:</strong> The ESP32 + HX711 + EC interfaces +
        MAX31865 acquisition path is a prototype arrangement pending calibration and repeatability
        testing. No hardware is claimed as purchased or validated; FX5U-32MT/ES remains sole main
        sequence controller.
      </div>

      <div className="rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-[10px] text-emerald-950 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <strong>PLC Safety Authority:</strong> Monitoring is read-only by default. Any
          operator-approved recipe update sent to the PLC undergoes FX5U limit validation and
          hardware safety interlocks; AI recommendations never bypass PLC safety logic.
        </div>
      </div>
    </div>
  );
};
