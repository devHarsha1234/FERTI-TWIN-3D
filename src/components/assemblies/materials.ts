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
 * Procedural industrial PVC/PU conveyor belt texture with fine longitudinal ribs
 * and subtle transverse cleat/splice lines.
 */
export function createConveyorBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Matte dark charcoal industrial belt base
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle longitudinal traction ribs
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#273244' : '#18202c';
    ctx.fillRect(0, y, 512, 4);
  }

  // Transverse textured grip cleats every 64 px
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(x, 0, 4, 256);
    ctx.fillStyle = '#111827';
    ctx.fillRect(x + 4, 0, 2, 256);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Dynamic CanvasTexture for the Mitsubishi GS2107-WTBD-N HMI screen.
 */
export function createHmiScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#C8102E';
  ctx.fillRect(0, 40, 512, 3);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('FERTI-TWIN | GS2107-WTBD-N HMI', 16, 27);

  ctx.fillStyle = '#22C55E';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('FX5U-32MT/ES', 392, 26);

  const cards = [
    { x: 16, y: 58, w: 148, h: 74, title: 'VESSEL LOAD CELL', val: '1,200.0 g', col: '#38BDF8' },
    { x: 178, y: 58, w: 156, h: 74, title: 'EC UPPER / LOWER', val: '3.4 / 3.4 mS', col: '#34D399' },
    { x: 348, y: 58, w: 148, h: 74, title: 'PT100 / MIXER', val: '24.8 °C | 360', col: '#FBBF24' },
  ];
  cards.forEach((c) => {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x, c.y, c.w, c.h);
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(c.title, c.x + 10, c.y + 22);
    ctx.fillStyle = c.col;
    ctx.font = 'bold 17px monospace';
    ctx.fillText(c.val, c.x + 10, c.y + 52);
  });

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 148, 318, 152);
  ctx.strokeStyle = '#334155';
  ctx.strokeRect(16, 148, 318, 152);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('BATCH MIXING & FILLING SEQUENCE', 26, 170);

  const steps = [
    '1. DOSING PUMP A (LOAD CELL)',
    '2. DOSING PUMP B (LOAD CELL)',
    '3. 24V GEARED MIXER + PT100 / EC',
    '4. SERVO NEST + SOLENOID FILL',
  ];
  steps.forEach((s, i) => {
    ctx.fillStyle = i === 2 ? '#38BDF8' : '#94A3B8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(s, 28, 198 + i * 24);
  });

  const btns = [
    { y: 148, label: 'START SEQUENCE', bg: '#0284C7' },
    { y: 200, label: 'FILLING: 450.0 g', bg: '#334155' },
    { y: 252, label: 'SERVO: MR-JET-20G', bg: '#15803D' },
  ];
  btns.forEach((b) => {
    ctx.fillStyle = b.bg;
    ctx.fillRect(348, b.y, 148, 42);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(b.label, 358, b.y + 26);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
