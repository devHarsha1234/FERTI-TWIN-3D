import React, { useState } from 'react';
import { X, FileText, Camera, CheckCircle2, Clock, AlertTriangle, Package } from 'lucide-react';
import { MACHINE_COMPONENTS } from '../data/machineComponents';
import {
  ASSEMBLY_SEQUENCE_STEPS,
  DIMENSION_SCHEDULES_SUMMARY,
  FRAME_CUT_LIST,
  PLATE_AND_FASTENER_SCHEDULE,
  PRELIMINARY_FABRICATION_CHECKLIST,
  STRUCTURAL_DESIGN_ASSUMPTIONS,
} from '../data/structuralModules';
import { MACHINE_ENVELOPE, MIXER_SERVO_SPEC, MS_FRAME_SPEC, TankConfig } from '../config/machineConfig';
import { CameraPreset, ViewMode } from '../hooks/useComponentInteraction';

interface EngineeringOutputsModalProps {
  open: boolean;
  onClose: () => void;
  tankConfig: TankConfig;
  onCameraPreset: (preset: CameraPreset) => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

type DrawingTab = 'drawings' | 'details' | 'schedules' | 'transport' | 'checklist';

const DimBadge: React.FC<{ text: string; status?: 'VERIFIED' | 'PROVISIONAL' | 'UNKNOWN' }> = ({
  text,
  status = 'PROVISIONAL',
}) => {
  const cls =
    status === 'VERIFIED'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
      : status === 'UNKNOWN'
      ? 'bg-rose-50 text-rose-800 border-rose-300'
      : 'bg-amber-50 text-amber-900 border-amber-300';
  return (
    <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${cls}`}>
      {text}
    </span>
  );
};

export const EngineeringOutputsModal: React.FC<EngineeringOutputsModalProps> = ({
  open,
  onClose,
  tankConfig,
  onCameraPreset,
  onChangeViewMode,
}) => {
  const [tab, setTab] = useState<DrawingTab>('drawings');

  if (!open) return null;

  const jumpTo3D = (preset: CameraPreset, mode?: ViewMode) => {
    if (mode) onChangeViewMode(mode);
    onCameraPreset(preset);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-300 shadow-2xl w-full max-w-6xl h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-brand-red" />
            <div>
              <h2 className="text-sm font-bold tracking-tight">
                FERTI-TWIN Refined CAD Dossier — Centered Overhead Tanks &amp; Compact Cabinet (Units: mm)
              </h2>
              <p className="text-[11px] text-slate-300">
                Overall: {MACHINE_ENVELOPE.actualLengthMm} W × {MACHINE_ENVELOPE.actualWidthMm} D × {MACHINE_ENVELOPE.actualHeightMm} H mm ({MACHINE_ENVELOPE.msFrameLengthMm} mm MS Frame) · HG-KNS23 Unchanged · Cabinet {MACHINE_ENVELOPE.cabinetEnvelopeMm.width}×{MACHINE_ENVELOPE.cabinetEnvelopeMm.depth}×{MACHINE_ENVELOPE.cabinetEnvelopeMm.height} mm
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Close Engineering Outputs"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 border-b border-slate-200 bg-slate-100 flex flex-wrap gap-1.5 shrink-0 text-xs font-semibold">
          {(
            [
              ['drawings', '1–6. Elevations, Centered Tanks & Exploded View'],
              ['details', '7–11. Flange Joint, Tank Platform, Servo Clearances & Cabinet'],
              ['transport', '12 & 16. Disassembly & Assembly Sequence'],
              ['schedules', '13–15. Dimension Schedules, Cut List & Fasteners'],
              ['checklist', '17–18. Clearances, Verification & Structural Warnings'],
            ] as [DrawingTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-md border transition-colors ${
                tab === id
                  ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50 space-y-5 text-xs text-slate-800">
          {tab === 'drawings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 1. Isometric & Exploded Vertical Tank Separation */}
              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">1. Centered Overhead Tank Concept &amp; Exploded Assembly B</h3>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => jumpTo3D('iso', 'assembled')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> 3D Iso
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpTo3D('iso', 'exploded')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-brand-red text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> Exploded B ↑
                    </button>
                  </div>
                </div>
                <svg viewBox="0 0 460 230" className="w-full bg-slate-50 border border-slate-200 rounded">
                  {/* Assembly B centered over mixing bay */}
                  <rect x="92" y="14" width="138" height="36" fill="none" stroke="#b91c1c" strokeWidth="3" strokeDasharray="5,2" />
                  <rect x="96" y="10" width="130" height="5" fill="#334155" />
                  <rect x="108" y="0" width="38" height="10" fill="#93c5fd" stroke="#1d4ed8" />
                  <rect x="176" y="0" width="38" height="10" fill="#fde047" stroke="#ca8a04" />
                  <text x="236" y="24" fontSize="8.5" fill="#b91c1c" fontWeight="bold">Assembly B Centered @ Y=995 (No Left Bay!)</text>

                  {/* Y=920 Separation Plane */}
                  <line x1="76" y1="60" x2="255" y2="60" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="6,3" />
                  <text x="236" y="56" fontSize="8.5" fill="#dc2626" fontFamily="monospace">Y = 920 mm 4× M8 Flange Plane</text>

                  {/* Lower Chassis A Mixing + Compact Right Cabinet */}
                  <rect x="92" y="68" width="138" height="118" fill="none" stroke="#1e293b" strokeWidth="4" />
                  <rect x="148" y="72" width="24" height="24" fill="#0f172a" stroke="#dc2626" />
                  <rect x="128" y="114" width="62" height="44" rx="4" fill="#cbd5e1" stroke="#334155" />
                  <rect x="150" y="160" width="18" height="8" fill="#9333ea" />

                  <rect x="236" y="42" width="128" height="144" fill="#e2e8f0" stroke="#1e293b" strokeWidth="4" />
                  <rect x="255" y="62" width="90" height="42" fill="#0f172a" stroke="#dc2626" />
                  <rect x="60" y="176" width="220" height="12" fill="#16a34a" stroke="#14532d" />
                  <rect x="284" y="172" width="84" height="16" fill="#cbd5e1" stroke="#475569" />

                  <line x1="60" y1="205" x2="368" y2="205" stroke="#1e293b" strokeWidth="1.2" />
                  <text x="95" y="219" fontSize="9.5" fill="#1e293b" fontFamily="monospace">730 W × 560 D × 1202 H mm Overall (MS Base 640 mm)</text>
                </svg>
                <div className="flex flex-wrap gap-1.5">
                  <DimBadge text="-240 mm Overall Width (730 vs 970 mm)" />
                  <DimBadge text="HG-KNS23 Servo Position Unchanged" status="VERIFIED" />
                </div>
              </div>

              {/* 2. Front Elevation */}
              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">2. Front Elevation (Servo + Overhead Tank Clearance)</h3>
                  <button
                    type="button"
                    onClick={() => jumpTo3D('front', 'assembled')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px]"
                  >
                    <Camera className="w-3 h-3" /> 3D Front
                  </button>
                </div>
                <svg viewBox="0 0 460 230" className="w-full bg-slate-50 border border-slate-200 rounded">
                  <line x1="25" y1="188" x2="435" y2="188" stroke="#64748b" strokeWidth="1" />
                  <rect x="108" y="42" width="132" height="22" fill="none" stroke="#b91c1c" strokeWidth="3" />
                  <rect x="106" y="40" width="136" height="5" fill="#334155" />
                  <rect x="116" y="10" width="44" height="30" fill="#93c5fd" stroke="#1d4ed8" />
                  <rect x="188" y="10" width="44" height="30" fill="#fde047" stroke="#ca8a04" />

                  <rect x="104" y="63" width="140" height="5" fill="#dc2626" />
                  <rect x="108" y="68" width="132" height="120" fill="none" stroke="#334155" strokeWidth="4" />
                  <rect x="160" y="50" width="28" height="22" fill="#0f172a" stroke="#dc2626" />
                  <rect x="142" y="108" width="64" height="42" fill="#cbd5e1" stroke="#334155" />
                  <rect x="165" y="152" width="18" height="8" fill="#9333ea" />

                  {/* Compact cabinet on right */}
                  <rect x="246" y="40" width="116" height="148" fill="#e2e8f0" stroke="#334155" strokeWidth="4" />
                  <rect x="262" y="56" width="84" height="42" fill="#1e293b" stroke="#dc2626" />
                  <rect x="70" y="174" width="215" height="12" fill="#16a34a" stroke="#14532d" />

                  <line x1="18" y1="10" x2="18" y2="188" stroke="#dc2626" strokeWidth="1.2" />
                  <text x="5" y="114" fontSize="8.5" fill="#dc2626" fontFamily="monospace" transform="rotate(-90 13 114)">1202 mm Caps (≤1219)</text>
                  <text x="128" y="96" fontSize="8" fill="#0f172a" fontFamily="monospace">42mm Top Clear over HG-KNS23</text>
                  <text x="264" y="50" fontSize="8" fill="#1e293b" fontFamily="monospace">300×260×860 Cabinet</text>
                </svg>
                <div className="flex flex-wrap gap-1.5">
                  <DimBadge text="Flat Platform Y = 995 mm (Above Servo)" />
                  <DimBadge text="Valves A/B @ Y=912, Z=-68 mm" status="UNKNOWN" />
                  <DimBadge text="GS2107 206×155×50 mm" status="VERIFIED" />
                </div>
              </div>

              {/* 3. Side & Rear Elevations */}
              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">3. Side Elevation &amp; 5. Rear Elevation</h3>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => jumpTo3D('left', 'assembled')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> Left Side
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpTo3D('rear', 'assembled')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-700 text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> Rear
                    </button>
                  </div>
                </div>
                <svg viewBox="0 0 460 205" className="w-full bg-slate-50 border border-slate-200 rounded">
                  <rect x="75" y="25" width="145" height="32" fill="none" stroke="#b91c1c" strokeWidth="3" />
                  <rect x="71" y="57" width="153" height="6" fill="#dc2626" />
                  <rect x="75" y="63" width="145" height="112" fill="none" stroke="#334155" strokeWidth="4" />
                  <rect x="220" y="142" width="140" height="14" fill="#16a34a" stroke="#14532d" />
                  <circle cx="240" cy="149" r="10" fill="#cbd5e1" stroke="#334155" />
                  <circle cx="340" cy="149" r="10" fill="#cbd5e1" stroke="#334155" />
                  <line x1="75" y1="190" x2="365" y2="190" stroke="#dc2626" strokeWidth="1.2" />
                  <text x="115" y="202" fontSize="9.5" fill="#dc2626" fontFamily="monospace">560 mm Depth (310 MS Chassis + Fixed Front Conveyor)</text>
                  <text x="82" y="18" fontSize="8.5" fill="#b91c1c" fontFamily="monospace">Front Piping (Z=-70) Clear of Rear Ducts (Z=-220)</text>
                </svg>
              </div>

              {/* 4. Top Plan View */}
              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">4. Top Plan View (Centered Tanks &amp; Compact Bay)</h3>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => jumpTo3D('top', 'assembled')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> Top
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpTo3D('dosing', 'assembled')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-600 text-white text-[10px]"
                    >
                      <Camera className="w-3 h-3" /> Tanks Close-Up
                    </button>
                  </div>
                </div>
                <svg viewBox="0 0 460 205" className="w-full bg-slate-50 border border-slate-200 rounded">
                  <rect x="115" y="28" width="265" height="82" fill="none" stroke="#334155" strokeWidth="4" />
                  <rect x="120" y="32" width="124" height="74" fill="#fef2f2" stroke="#b91c1c" strokeDasharray="3,2" />
                  <circle cx="152" cy="69" r="22" fill="#93c5fd" stroke="#1e293b" />
                  <circle cx="212" cy="69" r="22" fill="#fde047" stroke="#1e293b" />
                  <rect x="255" y="32" width="120" height="74" fill="#e2e8f0" stroke="#334155" />
                  <rect x="95" y="132" width="215" height="36" fill="#16a34a" stroke="#14532d" />
                  <rect x="316" y="128" width="66" height="44" fill="#cbd5e1" stroke="#475569" />
                  <text x="122" y="154" fontSize="9" fill="#ffffff" fontFamily="monospace">500×120 Belt (Unchanged)</text>
                  <text x="124" y="22" fontSize="8.5" fill="#b91c1c" fontFamily="monospace">Tanks Centered Over Vessel (X=-50)</text>
                  <text x="262" y="72" fontSize="8.5" fill="#0f172a" fontFamily="monospace">Cabinet 300×260</text>
                </svg>
              </div>
            </div>
          )}

          {tab === 'details' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">7. Bolted Flange Separation Plane (4× @ Y = 920 mm)</h3>
                  <DimBadge text="80×80×5 mm | 4×M8 + Ø8 Pin" />
                </div>
                <p className="text-[11px] text-slate-600">
                  Four horizontal {MS_FRAME_SPEC.tubeSectionMm.width}×{MS_FRAME_SPEC.tubeSectionMm.depth}×{MS_FRAME_SPEC.tubeSectionMm.wallThickness} mm corner joints mate across 5 mm welded MS flange plates atop the mixing bay columns (`X = -200/+90`, `Z = -275/+5`, `Y = 920 mm`) with Ø8 locating pins and 16 removable M8 bolts — leaving the Y = 846 mm servo plate completely untouched below.
                </p>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">8. Flat Tank Support &amp; Short Vertical Piping</h3>
                  <DimBadge text={`Ø${tankConfig.diameterMm}×${tankConfig.heightMm}mm (${tankConfig.capacityLiters}L) | Y=995`} />
                </div>
                <p className="text-[11px] text-slate-600">
                  Both ~2 L HDPE tanks (`X = -122` &amp; `+22 mm`) rest side by side on <strong>one flat 295 × 275 × 4 mm MS plate</strong> lined with EPDM rubber at <strong>Y = 995 mm</strong>, clamped with 4 simple L-stops and SS straps. Front bottom bulkheads (`Z = -95 mm`) feed accessible NC Solenoid Valves (`Y = 912, Z = -68 mm`) and drop almost vertically (`197 mm`) into vessel lid ports (`[-84/-16, 695, -70]`), completely clear of servo, probes, and rear wiring ducts (`Z = -220 mm`).
                </p>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">9. Unchanged HG-KNS23 Servo Stack &amp; Clearances</h3>
                  <DimBadge text="HG-KNS23 + Ø40 45° + 1× Load Cell" status="VERIFIED" />
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
                  <li><strong>Unchanged Position:</strong> Servo flange at `[-50, 846, -135]`, 100×100×6 plate at `843 mm`, 14/8 coupling, separate bearing at `758 mm`, Ø8 SS316 shaft &amp; Ø40 45° impeller preserved verbatim.</li>
                  <li><strong>Clearance Audit:</strong> `42 mm` gap above encoder cap (`953 → 995 mm` platform); `74 mm` above side servo connectors (`921 → 995 mm`); `≥7.5 mm` forward offset of gravity lines in front of the `Z = -77.5 mm` motor support rail.</li>
                </ul>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">10–11. Minimized 300 × 260 × 860 mm Control Cabinet</h3>
                  <DimBadge text="FX5U · GS2107 · MR-JET-20G · Safety Relay" status="VERIFIED" />
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
                  <li><strong>Dimensions Reduced -37% Volume:</strong> Width `360 → 300 mm`, Depth `310 → 260 mm`, Height `960 → 860 mm` (`Y = 215..1075 mm`, `145 mm` behind conveyor tray).</li>
                  <li><strong>Verified Clearances Inside:</strong> FX5U (`150×90×83`) + Ethernet + ESP32 on Rail 1 (`114 mm` behind door GS2107 `206×155×50`); MR-JET-20G (`40×196×205`) on right with `117 mm` top &amp; `92 mm` bottom clearance (`≥70 mm` spec); Safety Relay + Interposing Relays + Contactor + Overload on Rail 3; MCBs, 24V SMPS, Terminals &amp; `63×60` Servo Junction on Rail 4.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'transport' && (
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2 text-amber-950">
                <Package className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <strong>12. Two-Piece Disassembly &amp; Compact Footprint:</strong> Removing the left tank bay shrank overall width from <strong>970 mm → 730 mm</strong> (`640 mm` MS chassis). <strong>Assembly A</strong> preserves mixer servo, vessel, 1× load cell, conveyor &amp; compact cabinet intact; <strong>Assembly B</strong> (`320 × 310 × 80 mm`) and empty Tanks A &amp; B detach across `Y = 920 mm`.
                </div>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-100 text-[10px] uppercase text-slate-600">
                    <tr>
                      <th className="p-2 border-b">Sub-Assembly</th>
                      <th className="p-2 border-b">Envelope (L/W × D × H mm)</th>
                      <th className="p-2 border-b">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {DIMENSION_SCHEDULES_SUMMARY.filter((s) => !s.scope.startsWith('1.')).map((s) => (
                      <tr key={s.scope}>
                        <td className="p-2 font-semibold text-slate-900">{s.scope}</td>
                        <td className="p-2 font-mono font-bold text-brand-red">
                          {s.lengthMm} × {s.widthMm} × {s.heightMm} mm
                        </td>
                        <td className="p-2 text-slate-600">{s.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-4">
                <h3 className="font-bold text-slate-900 mb-2">16. Assembly / Reassembly Sequence</h3>
                <ol className="space-y-1.5 text-[11px] text-slate-700">
                  {ASSEMBLY_SEQUENCE_STEPS.map((s, idx) => (
                    <li key={idx} className="leading-relaxed">{s}</li>
                  ))}
                </ol>
              </div>
            </div>
          )}

          {tab === 'schedules' && (
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b font-bold text-slate-800">
                  Dimension Schedule Summary (6 Envelopes)
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2 border-b">Scope</th>
                      <th className="p-2 border-b">Dimensions (mm)</th>
                      <th className="p-2 border-b">Engineering Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {DIMENSION_SCHEDULES_SUMMARY.map((row) => (
                      <tr key={row.scope}>
                        <td className="p-2 font-semibold text-slate-900">{row.scope}</td>
                        <td className="p-2 font-mono font-bold text-slate-800">
                          {row.lengthMm} × {row.widthMm} × {row.heightMm}
                        </td>
                        <td className="p-2 text-slate-600">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b font-bold text-slate-800">
                  14. MS Frame Cut List (30 × 30 × 2 mm SHS)
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2 border-b">Item</th>
                      <th className="p-2 border-b">Assembly</th>
                      <th className="p-2 border-b">Description</th>
                      <th className="p-2 border-b">Length (mm)</th>
                      <th className="p-2 border-b">Qty</th>
                      <th className="p-2 border-b">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {FRAME_CUT_LIST.map((row) => (
                      <tr key={row.itemNo}>
                        <td className="p-2 font-mono font-bold">{row.itemNo}</td>
                        <td className="p-2 font-medium">{row.assembly}</td>
                        <td className="p-2 text-slate-700">{row.description}</td>
                        <td className="p-2 font-mono font-bold">{row.lengthMm}</td>
                        <td className="p-2 font-mono">{row.qty}</td>
                        <td className="p-2 text-slate-600">{row.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b font-bold text-slate-800">
                  15. Connection Plate, Locating Pin, Flat Tank Platform &amp; Fastener Schedule
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2 border-b">Item</th>
                      <th className="p-2 border-b">Part Name</th>
                      <th className="p-2 border-b">Spec &amp; Thickness</th>
                      <th className="p-2 border-b">Qty</th>
                      <th className="p-2 border-b">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PLATE_AND_FASTENER_SCHEDULE.map((pf) => (
                      <tr key={pf.itemNo}>
                        <td className="p-2 font-mono font-bold">{pf.itemNo}</td>
                        <td className="p-2 font-medium">{pf.partName}</td>
                        <td className="p-2 text-slate-600">{pf.spec} ({pf.thicknessMm})</td>
                        <td className="p-2 font-mono">{pf.qty}</td>
                        <td className="p-2 font-semibold">{pf.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b font-bold text-slate-800">
                  13. Complete Component Dimension Schedule ({MACHINE_COMPONENTS.length} Components — Single Source of Truth)
                </div>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead className="bg-slate-50 uppercase text-slate-500">
                    <tr>
                      <th className="p-1.5 border-b">#</th>
                      <th className="p-1.5 border-b">Component</th>
                      <th className="p-1.5 border-b">L × W × H / Ø (mm)</th>
                      <th className="p-1.5 border-b">Material</th>
                      <th className="p-1.5 border-b">Parent Assembly</th>
                      <th className="p-1.5 border-b">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {MACHINE_COMPONENTS.map((c) => (
                      <tr key={c.id}>
                        <td className="p-1.5 font-mono">{c.calloutNumber}</td>
                        <td className="p-1.5 font-semibold">{c.shortName}</td>
                        <td className="p-1.5 font-mono">
                          {c.dimensions.lengthMm ?? '—'} × {c.dimensions.widthMm ?? '—'} × {c.dimensions.heightMm ?? '—'}
                          {c.dimensions.diameterMm ? ` (Ø${c.dimensions.diameterMm})` : ''}
                        </td>
                        <td className="p-1.5 text-slate-600">{c.dimensions.material}</td>
                        <td className="p-1.5 text-slate-600">{c.dimensions.parentAssembly}</td>
                        <td className="p-1.5 font-semibold">{c.dimensions.dimensionStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'checklist' && (
            <div className="space-y-4">
              <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                <div className="px-3 py-2 bg-slate-100 border-b font-bold text-slate-800">
                  17. Interference, Clearance &amp; Verification Checklist
                </div>
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2 border-b">Category</th>
                      <th className="p-2 border-b">Check / Verification Item</th>
                      <th className="p-2 border-b">Current Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {PRELIMINARY_FABRICATION_CHECKLIST.map((row, idx) => (
                      <tr key={idx}>
                        <td className="p-2 font-semibold">{row.category}</td>
                        <td className="p-2 text-slate-700">{row.item}</td>
                        <td className="p-2">
                          <span className="inline-flex items-center gap-1 font-bold">
                            {row.status.startsWith('Verified') ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : row.status === 'Not Yet Performed' ? (
                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                            ) : (
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-rose-50 rounded-lg border border-rose-200 p-4 space-y-2">
                <h3 className="font-bold text-rose-950">18. Preliminary Design Assumptions &amp; Physical Verification Requirements</h3>
                <ul className="list-disc pl-4 space-y-1.5 text-[11px] text-rose-950">
                  {STRUCTURAL_DESIGN_ASSUMPTIONS.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
