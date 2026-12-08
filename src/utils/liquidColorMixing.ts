/**
 * Pure, framework-independent liquid color-mixing utility for FERTI-TWIN 3D.
 *
 * Uses Kubelka-Munk / linear-light optical-density subtractive mixing so that
 * transparent/dyed liquids combine physically (e.g., Blue #2563EB + Yellow #FACC15
 * in equal proportions produce a recognizable Green) rather than muddy grey from
 * naive sRGB averaging.
 */

export interface LiquidIngredient {
  color: string;
  volumeMl: number;
}

export interface MixtureColorResult {
  hex: string;
  rgb: { r: number; g: number; b: number };
  ratioA: number;
  ratioB: number;
  totalVolumeMl: number;
}

export const DEFAULT_INGREDIENT_A_COLOR = '#2563EB';
export const DEFAULT_INGREDIENT_B_COLOR = '#FACC15';
export const EMPTY_LIQUID_FALLBACK_COLOR = '#CBD5E1';

const EPSILON_TRANSMITTANCE = 0.004;

export function normalizeHexColor(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('')
      .toUpperCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return EMPTY_LIQUID_FALLBACK_COLOR;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clampByte(r), clampByte(g), clampByte(b)]
      .map((n) => n.toString(16).padStart(2, '0').toUpperCase())
      .join('')
  );
}

/** IEC 61966-2-1 sRGB byte [0..255] -> linear-light reflectance/transmittance [0..1] */
export function srgbByteToLinear(byteVal: number): number {
  const c = Math.max(0, Math.min(255, byteVal)) / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Linear-light [0..1] -> sRGB byte [0..255] */
export function linearToSrgbByte(linear: number): number {
  const clamped = Math.max(0, Math.min(1, linear));
  const s =
    clamped <= 0.0031308
      ? clamped * 12.92
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(s * 255);
}

/** Kubelka-Munk absorption/scattering ratio K/S = (1 - R)^2 / (2R) */
function reflectanceToKS(reflectance: number): number {
  const r = Math.max(EPSILON_TRANSMITTANCE, Math.min(0.996, reflectance));
  return ((1 - r) * (1 - r)) / (2 * r);
}

/** Inverse Kubelka-Munk: R = 1 + K/S - sqrt((K/S)^2 + 2(K/S)) */
function ksToReflectance(ks: number): number {
  const k = Math.max(0, ks);
  return Math.max(0, Math.min(1, 1 + k - Math.sqrt(k * k + 2 * k)));
}

/**
 * Calculates the physically plausible mixed liquid color for two ingredients
 * given their colors and actual dosed volumes using Kubelka-Munk optical-density
 * blending in linear light.
 */
export function calculateMixtureColor(
  ingredientA: LiquidIngredient,
  ingredientB: LiquidIngredient
): MixtureColorResult {
  const volA = Number.isFinite(ingredientA.volumeMl) ? Math.max(0, ingredientA.volumeMl) : 0;
  const volB = Number.isFinite(ingredientB.volumeMl) ? Math.max(0, ingredientB.volumeMl) : 0;
  const totalVolumeMl = volA + volB;

  const normA = normalizeHexColor(ingredientA.color);
  const normB = normalizeHexColor(ingredientB.color);

  if (totalVolumeMl <= 0) {
    const rgb = hexToRgb(EMPTY_LIQUID_FALLBACK_COLOR);
    return {
      hex: EMPTY_LIQUID_FALLBACK_COLOR,
      rgb,
      ratioA: 0,
      ratioB: 0,
      totalVolumeMl: 0,
    };
  }

  if (volA > 0 && volB === 0) {
    return {
      hex: normA,
      rgb: hexToRgb(normA),
      ratioA: 1,
      ratioB: 0,
      totalVolumeMl: volA,
    };
  }

  if (volB > 0 && volA === 0) {
    return {
      hex: normB,
      rgb: hexToRgb(normB),
      ratioA: 0,
      ratioB: 1,
      totalVolumeMl: volB,
    };
  }

  const ratioA = volA / totalVolumeMl;
  const ratioB = volB / totalVolumeMl;

  const rgbA = hexToRgb(normA);
  const rgbB = hexToRgb(normB);

  const linA = {
    r: srgbByteToLinear(rgbA.r),
    g: srgbByteToLinear(rgbA.g),
    b: srgbByteToLinear(rgbA.b),
  };
  const linB = {
    r: srgbByteToLinear(rgbB.r),
    g: srgbByteToLinear(rgbB.g),
    b: srgbByteToLinear(rgbB.b),
  };

  const mixLinR = ksToReflectance(
    ratioA * reflectanceToKS(linA.r) + ratioB * reflectanceToKS(linB.r)
  );
  const mixLinG = ksToReflectance(
    ratioA * reflectanceToKS(linA.g) + ratioB * reflectanceToKS(linB.g)
  );
  const mixLinB = ksToReflectance(
    ratioA * reflectanceToKS(linA.b) + ratioB * reflectanceToKS(linB.b)
  );

  const outRgb = {
    r: linearToSrgbByte(mixLinR),
    g: linearToSrgbByte(mixLinG),
    b: linearToSrgbByte(mixLinB),
  };

  return {
    hex: rgbToHex(outRgb.r, outRgb.g, outRgb.b),
    rgb: outRgb,
    ratioA,
    ratioB,
    totalVolumeMl,
  };
}

/**
 * Smoothly transitions between two liquid colors (t in [0, 1]) in optical-density space
 * so intermediate mixing steps never desaturate into grey.
 */
export function interpolateOpticalLiquidColor(
  fromHex: string,
  toHex: string,
  t: number
): string {
  const clampedT = Math.max(0, Math.min(1, t));
  if (clampedT <= 0) return normalizeHexColor(fromHex);
  if (clampedT >= 1) return normalizeHexColor(toHex);
  return calculateMixtureColor(
    { color: fromHex, volumeMl: 1 - clampedT },
    { color: toHex, volumeMl: clampedT }
  ).hex;
}

/**
 * Produces a brighter highlight / meniscus tint of a liquid hex color for liquid surfaces.
 */
export function getMeniscusHighlightColor(hex: string, lift = 0.28): string {
  const { r, g, b } = hexToRgb(hex);
  const t = Math.max(0, Math.min(1, lift));
  return rgbToHex(r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t);
}
