import chroma from 'chroma-js';

import type {
  AccessibilityNote,
  BrandSystem,
  ColorDescriptor,
  ContrastPair,
  PaletteFamily,
  PaletteMetrics,
  PaletteRecord,
  RecommendedPair,
  SortMode,
  UseLabel,
} from '../types';
import {
  clamp,
  contrastGrade,
  contrastRatio,
  createSeededRandom,
  ensureContrast,
  hexToHslObject,
  mixColors,
  normalizeHex,
  paletteSignature,
  pickReadableText,
  shiftHue,
  toHslString,
  toRgbString,
  tuneColor,
  wrapHue,
} from './color-utils';

type PaletteSystem = Record<UseLabel, string>;

type EngineContext = {
  baseHex: string;
  seed: number;
  rand: () => number;
};

export const FAMILY_LABELS: Record<PaletteFamily, string> = {
  all: 'All families',
  complementary: 'Complementary',
  'split-complementary': 'Split Complementary',
  analogous: 'Analogous',
  triadic: 'Triadic',
  tetradic: 'Tetradic',
  monochromatic: 'Monochromatic',
  'warm-cool-balanced': 'Warm / Cool Balanced',
  'muted-premium': 'Muted Premium',
  'high-contrast': 'High Contrast',
  pastel: 'Pastel',
  'earthy-natural': 'Earthy / Natural',
  'luxury-editorial': 'Luxury / Editorial',
  'modern-tech': 'Modern Tech',
  'playful-vibrant': 'Playful Vibrant',
  'dark-mode-friendly': 'Dark Mode Friendly',
  'accessible-ui-palette': 'Accessible UI Palette',
};

export const FAMILY_DESCRIPTIONS: Record<PaletteFamily, string> = {
  all: 'Mix every curation family and sort the results by the mood you need.',
  complementary: 'Opposites on the wheel tuned to feel crisp, intentional, and editorial.',
  'split-complementary': 'Contrast with less visual tension than a straight complement.',
  analogous: 'Neighboring hues that feel cohesive and graceful in real layouts.',
  triadic: 'Three-way harmony with enough separation to feel alive without chaos.',
  tetradic: 'Four-corner balance that gives you range for interfaces and brand systems.',
  monochromatic: 'One hue family stretched across depth, tint, and emphasis.',
  'warm-cool-balanced': 'A poised blend of warmth and coolness for versatile compositions.',
  'muted-premium': 'Softened saturation, refined contrast, and a premium editorial finish.',
  'high-contrast': 'Bold structure and immediate readability for strong visual hierarchy.',
  pastel: 'Airy companions with a fresh, contemporary softness.',
  'earthy-natural': 'Grounded organic tones that feel calm, tactile, and trustworthy.',
  'luxury-editorial': 'Creams, inks, and polished accents that feel fashion-forward.',
  'modern-tech': 'Sharp slates, luminous accents, and a confident product feel.',
  'playful-vibrant': 'Energetic, bright, and expressive palettes for lively brands.',
  'dark-mode-friendly': 'Low-glare dark foundations with accents that still read clearly.',
  'accessible-ui-palette': 'Built for practical UI work with contrast-conscious roles.',
};

const COUNT_LABELS: Record<number, UseLabel[]> = {
  2: ['primary', 'accent'],
  3: ['primary', 'secondary', 'accent'],
  4: ['background', 'primary', 'secondary', 'accent'],
  5: ['background', 'surface', 'primary', 'secondary', 'accent'],
  6: ['background', 'surface', 'primary', 'secondary', 'accent', 'text'],
  7: ['background', 'surface', 'primary', 'secondary', 'accent', 'text', 'border'],
  8: ['background', 'surface', 'primary', 'secondary', 'accent', 'text', 'border', 'highlight'],
};

const FAMILY_ORDER: PaletteFamily[] = [
  'complementary',
  'split-complementary',
  'analogous',
  'triadic',
  'tetradic',
  'monochromatic',
  'warm-cool-balanced',
  'muted-premium',
  'high-contrast',
  'pastel',
  'earthy-natural',
  'luxury-editorial',
  'modern-tech',
  'playful-vibrant',
  'dark-mode-friendly',
  'accessible-ui-palette',
];

const PALETTE_NOUNS = ['Studio', 'Board', 'System', 'Direction', 'Kit', 'Set', 'Edit', 'Line'];

function neutralTone(baseHex: string, lightness: number, saturation = 10, hueShiftBy = 0) {
  return tuneColor(baseHex, {
    hueShift: hueShiftBy,
    saturation,
    lightness,
  });
}

function scaledTone(
  baseHex: string,
  options: {
    hueShift?: number;
    saturationBy?: number;
    lightnessBy?: number;
    saturation?: number;
    lightness?: number;
  },
) {
  return tuneColor(baseHex, options);
}

function randRange(rand: () => number, min: number, max: number) {
  return min + rand() * (max - min);
}

function buildBaseSystem(background: string, surface: string, primary: string, secondary: string, accent: string, text?: string): PaletteSystem {
  const resolvedBackground = normalizeHex(background);
  const resolvedSurface = normalizeHex(surface);
  const resolvedPrimary = normalizeHex(primary);
  const resolvedSecondary = normalizeHex(secondary);
  const resolvedAccent = normalizeHex(accent);
  const resolvedText = normalizeHex(text ?? ensureContrast(neutralTone(primary, 14, 12), resolvedBackground, 7));

  return {
    background: resolvedBackground,
    surface: resolvedSurface,
    primary: resolvedPrimary,
    secondary: resolvedSecondary,
    accent: resolvedAccent,
    text: ensureContrast(resolvedText, resolvedBackground, 7),
    border: mixColors(resolvedSurface, resolvedText, 0.16),
    highlight: mixColors(resolvedAccent, '#FFFFFF', 0.22),
  };
}

function buildFamilySystem(family: PaletteFamily, context: EngineContext) {
  const { baseHex, rand } = context;
  const baseHsl = hexToHslObject(baseHex);
  const isBaseLight = baseHsl.l > 58;
  const warmBase = baseHsl.h < 85 || baseHsl.h > 315;

  switch (family) {
    case 'complementary': {
      const companion = scaledTone(baseHex, {
        hueShift: 180 + randRange(rand, -10, 10),
        saturationBy: 8,
        lightnessBy: isBaseLight ? -10 : 8,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 97, 8),
        mixColors(neutralTone(baseHex, 97, 8), companion, 0.1),
        baseHex,
        mixColors(baseHex, companion, 0.38),
        scaledTone(companion, { saturationBy: 12, lightnessBy: isBaseLight ? -8 : 6 }),
      );
    }

    case 'split-complementary': {
      const left = scaledTone(baseHex, {
        hueShift: 150 + randRange(rand, -8, 8),
        saturationBy: 8,
        lightnessBy: 8,
      });
      const right = scaledTone(baseHex, {
        hueShift: -150 + randRange(rand, -8, 8),
        saturationBy: 10,
        lightnessBy: isBaseLight ? -6 : 10,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 97, 8),
        mixColors(left, '#FFFFFF', 0.84),
        baseHex,
        left,
        right,
      );
    }

    case 'analogous': {
      const secondary = scaledTone(baseHex, {
        hueShift: 28 + randRange(rand, -10, 8),
        saturationBy: 2,
        lightnessBy: 8,
      });
      const accent = scaledTone(baseHex, {
        hueShift: -24 + randRange(rand, -6, 10),
        saturationBy: 8,
        lightnessBy: isBaseLight ? -8 : 8,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 98, 7),
        mixColors(neutralTone(baseHex, 98, 7), secondary, 0.13),
        baseHex,
        secondary,
        accent,
      );
    }

    case 'triadic': {
      const secondary = scaledTone(baseHex, {
        hueShift: 118 + randRange(rand, -8, 8),
        saturationBy: 4,
        lightnessBy: 6,
      });
      const accent = scaledTone(baseHex, {
        hueShift: -122 + randRange(rand, -8, 8),
        saturationBy: 10,
        lightnessBy: isBaseLight ? -8 : 8,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 97, 9),
        mixColors(neutralTone(baseHex, 97, 9), baseHex, 0.08),
        baseHex,
        secondary,
        accent,
      );
    }

    case 'tetradic': {
      const secondary = scaledTone(baseHex, {
        hueShift: 58 + randRange(rand, -8, 8),
        saturationBy: -4,
        lightnessBy: 8,
      });
      const accent = scaledTone(baseHex, {
        hueShift: 182 + randRange(rand, -10, 10),
        saturationBy: 12,
        lightnessBy: isBaseLight ? -12 : 6,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 97, 8),
        mixColors(secondary, '#FFFFFF', 0.82),
        baseHex,
        secondary,
        accent,
      );
    }

    case 'monochromatic': {
      const secondary = scaledTone(baseHex, {
        saturationBy: -12,
        lightnessBy: isBaseLight ? -20 : 18,
      });
      const accent = scaledTone(baseHex, {
        saturationBy: 12,
        lightnessBy: isBaseLight ? -14 : 12,
      });

      return buildBaseSystem(
        neutralTone(baseHex, 98, 6),
        mixColors(neutralTone(baseHex, 98, 6), baseHex, 0.12),
        baseHex,
        secondary,
        accent,
      );
    }

    case 'warm-cool-balanced': {
      const targetHue = warmBase ? randRange(rand, 190, 240) : randRange(rand, 22, 58);
      const secondary = tuneColor(baseHex, {
        hueShift: wrapHue(targetHue - baseHsl.h),
        saturationBy: -8,
        lightnessBy: 8,
      });
      const accent = mixColors(baseHex, shiftHue(baseHex, 180), 0.5);

      return buildBaseSystem(
        neutralTone(baseHex, 97, warmBase ? 8 : 10, warmBase ? 12 : -10),
        mixColors(neutralTone(baseHex, 97, warmBase ? 8 : 10), secondary, 0.13),
        baseHex,
        secondary,
        scaledTone(accent, { saturationBy: 12, lightnessBy: 6 }),
      );
    }

    case 'muted-premium': {
      const secondary = mixColors(baseHex, '#6D6158', 0.58);
      const accent = mixColors(shiftHue(baseHex, warmBase ? 34 : 26), '#C6A36A', 0.58);

      return buildBaseSystem(
        mixColors(neutralTone(baseHex, 97, 8), '#F3EBDD', 0.5),
        mixColors('#FFFFFF', secondary, 0.9),
        tuneColor(baseHex, { saturationBy: -18, lightnessBy: 4 }),
        tuneColor(secondary, { saturationBy: -10, lightnessBy: 4 }),
        accent,
        '#1C1713',
      );
    }

    case 'high-contrast': {
      const background = isBaseLight ? '#09131F' : '#FCFBF7';
      const surface = isBaseLight ? mixColors('#0F1B2A', baseHex, 0.15) : mixColors('#FFFFFF', baseHex, 0.12);
      const primary = isBaseLight ? tuneColor(baseHex, { lightnessBy: -10, saturationBy: 8 }) : tuneColor(baseHex, { lightnessBy: 4, saturationBy: 6 });
      const secondary = isBaseLight ? '#F6F2E8' : '#121826';
      const accent = ensureContrast(shiftHue(baseHex, 180), background, 3.2);

      return buildBaseSystem(background, surface, primary, secondary, accent, pickReadableText(background));
    }

    case 'pastel': {
      const secondary = tuneColor(baseHex, {
        hueShift: 26 + randRange(rand, -6, 8),
        saturationBy: -12,
        lightness: 82,
      });
      const accent = tuneColor(baseHex, {
        hueShift: 178 + randRange(rand, -8, 8),
        saturation: 58,
        lightness: 72,
      });

      return buildBaseSystem(
        mixColors(neutralTone(baseHex, 99, 7), '#FFF7F0', 0.36),
        mixColors('#FFFFFF', secondary, 0.78),
        baseHex,
        secondary,
        accent,
        '#251A26',
      );
    }

    case 'earthy-natural': {
      const secondary = mixColors(shiftHue(baseHex, warmBase ? 84 : -78), '#7F8B61', 0.5);
      const accent = mixColors(shiftHue(baseHex, warmBase ? -26 : 22), '#B97D58', 0.55);

      return buildBaseSystem(
        mixColors(neutralTone(baseHex, 96, 10), '#EDE3D4', 0.42),
        mixColors('#F6F0E6', secondary, 0.88),
        tuneColor(baseHex, { saturationBy: -8, lightnessBy: 2 }),
        tuneColor(secondary, { saturationBy: -4, lightnessBy: -2 }),
        accent,
        '#2A221B',
      );
    }

    case 'luxury-editorial': {
      const secondary = mixColors(baseHex, '#171513', 0.72);
      const accent = mixColors(shiftHue(baseHex, warmBase ? 18 : -12), '#D0A66B', 0.62);

      return buildBaseSystem(
        mixColors('#F7F0E8', neutralTone(baseHex, 98, 8), 0.48),
        mixColors('#FFF8F2', secondary, 0.92),
        baseHex,
        secondary,
        accent,
        '#171513',
      );
    }

    case 'modern-tech': {
      const secondary = mixColors(shiftHue(baseHex, baseHsl.h > 160 && baseHsl.h < 280 ? -26 : 34), '#0FB7D6', 0.52);
      const accent = ensureContrast(mixColors(shiftHue(baseHex, 160), '#63F4CF', 0.5), '#F3F7FA', 3);

      return buildBaseSystem(
        '#F3F7FA',
        mixColors('#FFFFFF', '#0A1826', 0.08),
        tuneColor(baseHex, { saturationBy: 6, lightnessBy: -2 }),
        secondary,
        accent,
        '#0A1826',
      );
    }

    case 'playful-vibrant': {
      const secondary = tuneColor(baseHex, {
        hueShift: 78 + randRange(rand, -18, 18),
        saturationBy: 14,
        lightnessBy: 8,
      });
      const accent = tuneColor(baseHex, {
        hueShift: -126 + randRange(rand, -14, 14),
        saturationBy: 18,
        lightnessBy: 4,
      });

      return buildBaseSystem(
        mixColors('#FFF6EF', neutralTone(baseHex, 97, 10), 0.4),
        mixColors('#FFFFFF', secondary, 0.84),
        tuneColor(baseHex, { saturationBy: 10 }),
        secondary,
        accent,
        '#261A22',
      );
    }

    case 'dark-mode-friendly': {
      const background = mixColors('#09131F', baseHex, 0.12);
      const surface = mixColors('#132133', baseHex, 0.16);
      const primary = tuneColor(baseHex, {
        saturationBy: 6,
        lightness: clamp(baseHsl.l, 48, 66),
      });
      const secondary = tuneColor(baseHex, {
        hueShift: 28 + randRange(rand, -8, 8),
        saturationBy: -4,
        lightness: 58,
      });
      const accent = ensureContrast(
        tuneColor(shiftHue(baseHex, 164), { saturation: 74, lightness: 66 }),
        background,
        3.2,
      );

      return buildBaseSystem(background, surface, primary, secondary, accent, '#F4F7FB');
    }

    case 'accessible-ui-palette': {
      const background = isBaseLight ? '#F9FBFD' : '#F7F9FC';
      const surface = mixColors('#FFFFFF', baseHex, 0.08);
      const primary = ensureContrast(baseHex, background, 4.5);
      const secondary = ensureContrast(
        mixColors(baseHex, shiftHue(baseHex, 28), 0.5),
        background,
        3.2,
      );
      const accent = ensureContrast(
        mixColors(shiftHue(baseHex, 170), baseHex, 0.22),
        background,
        3.2,
      );

      return buildBaseSystem(background, surface, primary, secondary, accent, '#142130');
    }

    case 'all':
    default:
      return buildBaseSystem('#F7F7F7', '#FFFFFF', baseHex, shiftHue(baseHex, 20), shiftHue(baseHex, 180));
  }
}

function buildBrandSystem(system: PaletteSystem): BrandSystem {
  const background = system.background;
  const primary = ensureContrast(system.primary, background, 3.2);
  const secondary = ensureContrast(system.secondary, background, 3.2);
  const accent = ensureContrast(system.accent, background, 3.2);

  return {
    primary,
    secondary,
    accent,
    background,
    surface: system.surface,
    text: ensureContrast(system.text, background, 7),
    success: ensureContrast(mixColors(primary, '#3BB273', 0.68), background, 3.2),
    warning: ensureContrast(mixColors(accent, '#DD9A1C', 0.7), background, 3.2),
    error: ensureContrast(mixColors(primary, '#D44F5C', 0.66), background, 3.2),
  };
}

function buildColorDescriptors(system: PaletteSystem, count: number, lockedSlots: Array<string | null> = []) {
  const labels = COUNT_LABELS[clamp(count, 2, 8)] ?? COUNT_LABELS[5];

  return labels.map((label, index) => {
    const hex = normalizeHex(lockedSlots[index] ?? system[label]);
    return {
      hex,
      rgb: toRgbString(hex),
      hsl: toHslString(hex),
      label,
    } satisfies ColorDescriptor;
  });
}

function buildContrastPairs(colors: ColorDescriptor[]) {
  const pairs: ContrastPair[] = [];

  colors.forEach((foreground, foregroundIndex) => {
    colors.forEach((background, backgroundIndex) => {
      if (foregroundIndex === backgroundIndex) {
        return;
      }

      const ratio = contrastRatio(foreground.hex, background.hex);
      pairs.push({
        foreground: foregroundIndex,
        background: backgroundIndex,
        ratio,
        grade: contrastGrade(ratio),
        recommended: ratio >= 4.5,
      });
    });
  });

  return pairs.sort((left, right) => right.ratio - left.ratio);
}

function buildRecommendedPairs(colors: ColorDescriptor[], pairs: ContrastPair[]) {
  const backgrounds = colors
    .map((color, index) => ({ color, index }))
    .filter(({ color }) => ['background', 'surface', 'primary', 'secondary'].includes(color.label));

  const recommendations: RecommendedPair[] = backgrounds.map(({ color, index }) => {
    const bestPair = pairs.find((pair) => pair.background === index);
    const foreground = bestPair ? colors[bestPair.foreground] : colors[0];
    const ratio = bestPair?.ratio ?? contrastRatio(foreground.hex, color.hex);
    const note =
      ratio >= 7 ? 'Strong for AAA text' : ratio >= 4.5 ? 'Comfortable for body text' : ratio >= 3 ? 'Use for large type or controls' : 'Decorative only';

    return {
      label: `${foreground.label} on ${color.label}`,
      foreground: foreground.hex,
      background: color.hex,
      ratio,
      note,
    };
  });

  return recommendations.slice(0, 4);
}

function buildAccessibilityNotes(colors: ColorDescriptor[], pairs: ContrastPair[], family: PaletteFamily) {
  const notes: AccessibilityNote[] = [];
  const bestPair = pairs[0];
  const bestTextPair = pairs.find((pair) => pair.ratio >= 4.5);
  const accent = colors.find((color) => color.label === 'accent');
  const background = colors.find((color) => color.label === 'background') ?? colors[0];

  if (bestPair) {
    notes.push({
      tone: 'good',
      message: `${colors[bestPair.foreground].label} on ${colors[bestPair.background].label} hits ${bestPair.grade} at ${bestPair.ratio}:1.`,
    });
  }

  if (accent && contrastRatio(accent.hex, background.hex) < 3) {
    notes.push({
      tone: 'warning',
      message: 'Accent needs large sizing or extra weight on the dominant surface.',
    });
  }

  if (!bestTextPair) {
    notes.push({
      tone: 'warning',
      message: 'This palette is better for branding or illustration than dense UI text.',
    });
  } else {
    notes.push({
      tone: 'info',
      message: 'At least one reliable text/background pair is ready for interface use.',
    });
  }

  if (family === 'accessible-ui-palette') {
    notes.push({
      tone: 'good',
      message: 'This family intentionally tunes the palette toward practical UI contrast.',
    });
  }

  return notes.slice(0, 4);
}

function buildMetrics(colors: ColorDescriptor[], pairs: ContrastPair[]) {
  const hslValues = colors.map((color) => hexToHslObject(color.hex));
  const luminances = colors.map((color) => chroma(color.hex).luminance());
  const averageSaturation = hslValues.reduce((sum, value) => sum + value.s, 0) / hslValues.length;
  const averageLightness = hslValues.reduce((sum, value) => sum + value.l, 0) / hslValues.length;
  const hueSpread = Math.max(...hslValues.map((value) => value.h)) - Math.min(...hslValues.map((value) => value.h));
  const maxContrast = pairs[0]?.ratio ?? 1;
  const averageTopContrast = pairs.slice(0, 4).reduce((sum, pair) => sum + pair.ratio, 0) / Math.max(1, Math.min(4, pairs.length));
  const luminanceSpread = (Math.max(...luminances) - Math.min(...luminances)) * 100;
  const balance = clamp(72 + (100 - Math.abs(averageLightness - 52)) * 0.18 - Math.abs(hueSpread - 110) * 0.12, 35, 100);
  const vibrancy = clamp(averageSaturation * 0.82 + Math.min(hueSpread, 180) * 0.16, 15, 100);
  const premium = clamp(78 - Math.abs(averageSaturation - 42) * 0.65 + maxContrast * 2.1 + (100 - luminanceSpread) * 0.12, 15, 100);
  const accessibility = clamp(averageTopContrast * 13.5, 10, 100);
  const contrast = clamp(maxContrast * 10.5, 10, 100);
  const softness = clamp((100 - averageSaturation) * 0.68 + averageLightness * 0.32, 10, 100);
  const boldness = clamp(vibrancy * 0.62 + contrast * 0.38, 15, 100);

  return {
    balance: Math.round(balance),
    vibrancy: Math.round(vibrancy),
    premium: Math.round(premium),
    accessibility: Math.round(accessibility),
    contrast: Math.round(contrast),
    softness: Math.round(softness),
    boldness: Math.round(boldness),
  } satisfies PaletteMetrics;
}

function buildMoodTags(family: PaletteFamily, metrics: PaletteMetrics) {
  const baseTags: Record<PaletteFamily, string[]> = {
    all: ['modern', 'versatile'],
    complementary: ['modern', 'confident'],
    'split-complementary': ['balanced', 'bright'],
    analogous: ['calm', 'elegant'],
    triadic: ['energetic', 'playful'],
    tetradic: ['bold', 'dynamic'],
    monochromatic: ['trustworthy', 'clean'],
    'warm-cool-balanced': ['balanced', 'modern'],
    'muted-premium': ['luxury', 'calm'],
    'high-contrast': ['bold', 'trustworthy'],
    pastel: ['playful', 'calm'],
    'earthy-natural': ['earthy', 'trustworthy'],
    'luxury-editorial': ['luxury', 'elegant'],
    'modern-tech': ['modern', 'trustworthy'],
    'playful-vibrant': ['energetic', 'playful'],
    'dark-mode-friendly': ['modern', 'bold'],
    'accessible-ui-palette': ['modern', 'trustworthy'],
  };

  const tags = [...baseTags[family]];

  if (metrics.softness > 72) {
    tags.push('calm');
  }

  if (metrics.boldness > 76) {
    tags.push('energetic');
  }

  if (metrics.premium > 78) {
    tags.push('luxury');
  }

  return [...new Set(tags)].slice(0, 4);
}

function buildHarmonyExplanation(family: PaletteFamily, colors: ColorDescriptor[]) {
  const labelSummary = colors.map((color) => color.label).join(', ');
  return `${FAMILY_DESCRIPTIONS[family]} This version organizes the set around ${labelSummary}, so it reads like a usable system instead of isolated swatches.`;
}

function buildPaletteName(family: PaletteFamily, colors: ColorDescriptor[], seed: number) {
  const rand = createSeededRandom(`${family}-${seed}-${colors[0]?.hex ?? '#000000'}`);
  const noun = PALETTE_NOUNS[Math.floor(rand() * PALETTE_NOUNS.length)];
  const adjective = colors.some((color) => color.label === 'background') ? 'Layout' : 'Accent';
  return `${FAMILY_LABELS[family]} ${adjective} ${noun}`;
}

function buildRoleSlots(colors: ColorDescriptor[]) {
  const dominant = colors.findIndex((color) => color.label === 'background');
  const secondary = colors.findIndex((color) => color.label === 'surface' || color.label === 'secondary');
  const accent = colors.findIndex((color) => color.label === 'accent');

  return {
    dominant: dominant === -1 ? 0 : dominant,
    secondary: secondary === -1 ? Math.min(1, colors.length - 1) : secondary,
    accent: accent === -1 ? colors.length - 1 : accent,
  };
}

function composePalette(family: PaletteFamily, baseHex: string, count: number, seed: number, lockedSlots: Array<string | null>) {
  const rand = createSeededRandom(`${family}-${baseHex}-${count}-${seed}`);
  const system = buildFamilySystem(family, { baseHex, seed, rand });
  const brandSystem = buildBrandSystem(system);
  const colors = buildColorDescriptors(system, count, lockedSlots);
  const contrastPairs = buildContrastPairs(colors);
  const recommendedPairs = buildRecommendedPairs(colors, contrastPairs);
  const metrics = buildMetrics(colors, contrastPairs);
  const moodTags = buildMoodTags(family, metrics);
  const signature = paletteSignature(colors.map((color) => color.hex));

  return {
    id: `${family}-${signature}`,
    name: buildPaletteName(family, colors, seed),
    family,
    count,
    colors,
    roleSlots: buildRoleSlots(colors),
    moodTags,
    harmonyExplanation: buildHarmonyExplanation(family, colors),
    contrastPairs,
    accessibilityNotes: buildAccessibilityNotes(colors, contrastPairs, family),
    recommendedPairs,
    metrics,
    brandSystem,
    signature,
  } satisfies PaletteRecord;
}

export function generatePaletteSuggestions(
  baseHex: string,
  count: number,
  family: PaletteFamily,
  generationSeed: number,
  lockedSlots: Array<string | null> = [],
) {
  const families = family === 'all' ? FAMILY_ORDER : [family];
  const variantsPerFamily = family === 'all' ? 1 : 8;
  const suggestions: PaletteRecord[] = [];

  families.forEach((selectedFamily, familyIndex) => {
    for (let variantIndex = 0; variantIndex < variantsPerFamily; variantIndex += 1) {
      suggestions.push(
        composePalette(
          selectedFamily,
          normalizeHex(baseHex),
          clamp(count, 2, 8),
          generationSeed + familyIndex * 11 + variantIndex,
          lockedSlots,
        ),
      );
    }
  });

  return suggestions.filter((palette, index, list) => list.findIndex((item) => item.signature === palette.signature) === index);
}

export function sortPalettes(palettes: PaletteRecord[], sortMode: SortMode) {
  const keyByMode: Record<SortMode, keyof PaletteMetrics> = {
    'most-balanced': 'balance',
    'most-vibrant': 'vibrancy',
    'most-premium': 'premium',
    'most-accessible': 'accessibility',
    'highest-contrast': 'contrast',
    softest: 'softness',
    boldest: 'boldness',
  };

  const metricKey = keyByMode[sortMode];
  return [...palettes].sort((left, right) => right.metrics[metricKey] - left.metrics[metricKey]);
}

export function adjustPaletteForAccessibility(palette: PaletteRecord, generationSeed: number) {
  const backgroundIndex = palette.roleSlots.dominant;
  const backgroundHex = palette.colors[backgroundIndex]?.hex ?? palette.colors[0].hex;
  const adjustedLockedSlots = palette.colors.map((color) => {
    if (['background', 'surface', 'text'].includes(color.label)) {
      return color.hex;
    }

    return ensureContrast(color.hex, backgroundHex, color.label === 'accent' ? 3.2 : 4.5);
  });

  const retuned = composePalette('accessible-ui-palette', palette.colors[0].hex, palette.count, generationSeed + 97, adjustedLockedSlots);

  return {
    ...retuned,
    id: `accessible-${retuned.signature}`,
    name: `${FAMILY_LABELS[palette.family]} Accessible Tune`,
    family: palette.family,
    harmonyExplanation: `${palette.harmonyExplanation} The accessible tune keeps the palette mood while tightening UI-safe contrast.`,
  } satisfies PaletteRecord;
}
