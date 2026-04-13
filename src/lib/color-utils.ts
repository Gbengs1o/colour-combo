import chroma from 'chroma-js';

import type { ContrastGrade, ThemeMode, VisionMode } from '../types';

type RgbObject = { r: number; g: number; b: number };
type HslObject = { h: number; s: number; l: number };

const FALLBACK_HEX = '#5f6bff';

const VISION_MATRICES: Record<Exclude<VisionMode, 'normal'>, number[][]> = {
  protanopia: [
    [0.56667, 0.43333, 0],
    [0.55833, 0.44167, 0],
    [0, 0.24167, 0.75833],
  ],
  deuteranopia: [
    [0.625, 0.375, 0],
    [0.7, 0.3, 0],
    [0, 0.3, 0.7],
  ],
  tritanopia: [
    [0.95, 0.05, 0],
    [0, 0.43333, 0.56667],
    [0, 0.475, 0.525],
  ],
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, decimals = 0) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function wrapHue(value: number) {
  const wrapped = value % 360;
  return wrapped < 0 ? wrapped + 360 : wrapped;
}

export function normalizeHex(value: string) {
  const input = value.trim().replace(/[^0-9a-fA-F]/g, '');
  if (input.length === 3) {
    const expanded = input
      .split('')
      .map((item) => `${item}${item}`)
      .join('');
    return `#${expanded}`.toUpperCase();
  }

  if (input.length === 6 && chroma.valid(`#${input}`)) {
    return `#${input}`.toUpperCase();
  }

  return FALLBACK_HEX;
}

export function isValidHex(value: string) {
  return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());
}

export function hexToRgbObject(hex: string): RgbObject {
  const [r, g, b] = chroma(normalizeHex(hex)).rgb();
  return { r: round(r), g: round(g), b: round(b) };
}

export function hexToHslObject(hex: string): HslObject {
  const [rawHue, saturation, lightness] = chroma(normalizeHex(hex)).hsl();
  return {
    h: Number.isNaN(rawHue) ? 220 : round(wrapHue(rawHue)),
    s: round(clamp(saturation * 100, 0, 100)),
    l: round(clamp(lightness * 100, 0, 100)),
  };
}

export function rgbObjectToHex(rgb: RgbObject) {
  return chroma(clamp(rgb.r, 0, 255), clamp(rgb.g, 0, 255), clamp(rgb.b, 0, 255))
    .hex()
    .toUpperCase();
}

export function hslObjectToHex(hsl: HslObject) {
  return chroma.hsl(wrapHue(hsl.h), clamp(hsl.s, 0, 100) / 100, clamp(hsl.l, 0, 100) / 100)
    .hex()
    .toUpperCase();
}

export function toRgbString(hex: string) {
  const { r, g, b } = hexToRgbObject(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export function toHslString(hex: string) {
  const { h, s, l } = hexToHslObject(hex);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function createSeededRandom(seed: string) {
  let hash = 2166136261;

  for (const character of seed) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }

  return () => {
    hash += 0x6d2b79f5;
    let mixed = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function alpha(hex: string, value: number) {
  return chroma(normalizeHex(hex)).alpha(clamp(value, 0, 1)).hex('rgba');
}

export function mixColors(colorA: string, colorB: string, ratio: number, mode: chroma.InterpolationMode = 'oklch') {
  return chroma.mix(normalizeHex(colorA), normalizeHex(colorB), clamp(ratio, 0, 1), mode).hex().toUpperCase();
}

export function shiftHue(hex: string, degrees: number) {
  const hsl = hexToHslObject(hex);
  return hslObjectToHex({ ...hsl, h: hsl.h + degrees });
}

export function tuneColor(
  hex: string,
  adjustments: { hueShift?: number; saturation?: number; lightness?: number; saturationBy?: number; lightnessBy?: number },
) {
  const hsl = hexToHslObject(hex);
  return hslObjectToHex({
    h: hsl.h + (adjustments.hueShift ?? 0),
    s: adjustments.saturation ?? clamp(hsl.s + (adjustments.saturationBy ?? 0), 0, 100),
    l: adjustments.lightness ?? clamp(hsl.l + (adjustments.lightnessBy ?? 0), 0, 100),
  });
}

export function contrastRatio(foreground: string, background: string) {
  return round(chroma.contrast(normalizeHex(foreground), normalizeHex(background)), 2);
}

export function contrastGrade(ratio: number): ContrastGrade {
  if (ratio >= 7) {
    return 'AAA';
  }

  if (ratio >= 4.5) {
    return 'AA';
  }

  if (ratio >= 3) {
    return 'AA Large';
  }

  return 'Fail';
}

export function pickReadableText(background: string) {
  const dark = '#09131F';
  const light = '#F8FBFF';
  return contrastRatio(dark, background) >= contrastRatio(light, background) ? dark : light;
}

export function ensureContrast(foreground: string, background: string, minimum = 4.5) {
  let current = normalizeHex(foreground);
  let ratio = contrastRatio(current, background);

  if (ratio >= minimum) {
    return current;
  }

  const backgroundLuminance = chroma(background).luminance();
  const direction = backgroundLuminance > 0.45 ? -1 : 1;

  for (let index = 0; index < 18; index += 1) {
    current = tuneColor(current, { lightnessBy: direction * 4 });
    ratio = contrastRatio(current, background);

    if (ratio >= minimum) {
      return current;
    }
  }

  return pickReadableText(background);
}

export function simulateVision(hex: string, mode: VisionMode) {
  if (mode === 'normal') {
    return normalizeHex(hex);
  }

  const matrix = VISION_MATRICES[mode];
  const [r, g, b] = chroma(normalizeHex(hex))
    .rgb()
    .map((value: number) => value / 255);

  const next = [
    clamp(matrix[0][0] * r + matrix[0][1] * g + matrix[0][2] * b, 0, 1),
    clamp(matrix[1][0] * r + matrix[1][1] * g + matrix[1][2] * b, 0, 1),
    clamp(matrix[2][0] * r + matrix[2][1] * g + matrix[2][2] * b, 0, 1),
  ];

  return chroma(next[0] * 255, next[1] * 255, next[2] * 255).hex().toUpperCase();
}

export function paletteSignature(colors: string[]) {
  return colors.map((item) => normalizeHex(item).replace('#', '')).join('-');
}

export function themeSurface(themeMode: ThemeMode) {
  return themeMode === 'dark' ? '#0B1523' : '#F8F5EF';
}

export function randomBaseColor(seed = `${Date.now()}`) {
  const rand = createSeededRandom(seed);
  return hslObjectToHex({
    h: rand() * 360,
    s: 52 + rand() * 34,
    l: 38 + rand() * 26,
  });
}
