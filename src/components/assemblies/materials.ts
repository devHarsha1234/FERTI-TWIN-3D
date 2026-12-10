import * as THREE from 'three';

/**
 * Procedural brushed-metal roughness texture for stainless steel and aluminum.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c8cfd6';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const shade = 185 + Math.floor(Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 26);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Green continuous industrial PVC/PU conveyor belt texture with subtle weave ribs
 * and splice seams (matches laboratory conveyor specification).
 */
export function createConveyorBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Industrial emerald/forest green PVC belt base
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle longitudinal traction weave
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#16a34a' : '#14532d';
    ctx.fillRect(0, y, 512, 3);
  }

  // White/light-green guide edge stripes on outer belt edges
  ctx.fillStyle = '#86efac';
  ctx.fillRect(0, 4, 512, 5);
  ctx.fillRect(0, 247, 512, 5);

  // Transverse vulcanized pitch markers every 64 px for clearly visible belt motion
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(x + 4, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * External black toothed timing belt texture showing clearly visible cogs/teeth during motion.
 */
export function createTimingBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 256, 64);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, 0, 7, 64);
    ctx.fillStyle = '#030712';
    ctx.fillRect(x + 7, 0, 2, 64);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface HmiDisplayData {
  machineStatus: string;
  stageLabel: string;
  stageIndex: number;
  isIdle: boolean;
  vesselWeightG: number;
  fillWeightG: number;
  rpm: number;
  temperatureC: number;
  upperEc: number;
  lowerEc: number;
  mixtureColor: string;
  servoActive: boolean;
  weightStabilityState?: string;
}

export function drawHmiScreenCanvas(
  canvas: HTMLCanvasElement,
  data?: HmiDisplayData
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const status = data?.machineStatus ?? 'READY';
  const vesselG = data?.vesselWeightG ?? 0;
  const fillG = data?.fillWeightG ?? 0;
  const rpm = data?.rpm ?? 0;
  const temp = data?.temperatureC ?? 24.8;
  const ecUp = data?.upperEc ?? 0.0;
  const ecLow = data?.lowerEc ?? 0.0;
  const mixHex = data?.mixtureColor ?? '#357C20';
  const activeIdx = data && !data.isIdle ? data.stageIndex : -1;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#C8102E';
  ctx.fillRect(0, 40, 512, 3);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FERTI-TWIN | GS2107-WTBD-N HMI', 16, 27);

  ctx.fillStyle =
    status === 'RUNNING SEQUENCE'
      ? '#22C55E'
      : status === 'CYCLE COMPLETE'
      ? '#38BDF8'
      : status === 'PAUSED'
      ? '#F59E0B'
      : '#94A3B8';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(status, 372, 26);

  const cards = [
    {
      x: 16,
      y: 56,
      w: 150,
      h: 72,
      title:
        data?.weightStabilityState === 'VIBRATION-AFFECTED'
          ? 'HX711 (VIB NOISE)'
          : 'VESSEL LOAD CELL',
      val: `${vesselG.toFixed(1)} g`,
      col: data?.weightStabilityState === 'VIBRATION-AFFECTED' ? '#FBBF24' : '#38BDF8',
    },
    {
      x: 180,
      y: 56,
      w: 156,
      h: 72,
      title: 'EC UP / LOW (mS)',
      val: `${ecUp.toFixed(1)} / ${ecLow.toFixed(1)}`,
      col: '#34D399',
    },
    {
      x: 350,
      y: 56,
      w: 146,
      h: 72,
      title: 'PT100 / MIXER',
      val: `${temp.toFixed(1)}C | ${rpm}`,
      col: '#FBBF24',
    },
  ];
  cards.forEach((c) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(c.title, c.x + 10, c.y + 21);
    ctx.fillStyle = c.col;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(c.val, c.x + 10, c.y + 50);
  });

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 142, 318, 162);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(16, 142, 318, 162);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('AUTOMATED BATCH & FILLING SEQUENCE', 26, 162);

  const steps = [
    '1. FILL A: KNO3 (HX711/ESP32)',
    '2. FILL B: MKP (RATIO TARGET B)',
    '3. SERVO MIX (MR-JET-20G + EC/PT100)',
    '4. PNEUMATIC GATE + NOZZLE FILL',
  ];
  const groupIdx =
    activeIdx < 0
      ? -1
      : activeIdx === 0
      ? 0
      : activeIdx === 1
      ? 1
      : activeIdx === 2
      ? 2
      : 3;

  steps.forEach((s, i) => {
    ctx.fillStyle =
      i === groupIdx ? '#38BDF8' : groupIdx > i || status === 'CYCLE COMPLETE' ? '#34D399' : '#94A3B8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(s, 26, 192 + i * 26);
  });

  // Right-side status cards + live mixture swatch
  ctx.fillStyle = data?.isIdle ? '#334155' : status === 'RUNNING SEQUENCE' ? '#15803D' : '#0284C7';
  ctx.fillRect(348, 142, 148, 44);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(data?.stageLabel ? `STEP: ${data.stageLabel.toUpperCase()}` : 'SYSTEM READY', 358, 168);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(348, 196, 148, 46);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(348, 196, 148, 46);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('MKP DOSED (CALC)', 358, 214);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(`${fillG.toFixed(1)} g`, 358, 234);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(348, 252, 148, 52);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(348, 252, 148, 52);
  ctx.fillStyle = mixHex;
  ctx.fillRect(358, 262, 26, 32);
  ctx.strokeStyle = '#CBD5E1';
  ctx.strokeRect(358, 262, 26, 32);
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('MIX COLOR', 394, 273);
  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(mixHex, 394, 291);
}

/**
 * Dynamic CanvasTexture for the Mitsubishi GS2107-WTBD-N HMI screen.
 */
export function createHmiScreenTexture(): {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  drawHmiScreenCanvas(canvas);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return { canvas, texture };
}
