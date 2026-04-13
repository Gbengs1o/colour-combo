export const PALETTE_FAMILIES = [
  'all',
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
] as const;

export const PREVIEW_SCENES = [
  'hero',
  'mobile',
  'dashboard',
  'poster',
  'cards',
  'slide',
  'social',
] as const;

export const SORT_MODES = [
  'most-balanced',
  'most-vibrant',
  'most-premium',
  'most-accessible',
  'highest-contrast',
  'softest',
  'boldest',
] as const;

export const VISION_MODES = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const;
export const THEME_MODES = ['light', 'dark'] as const;

export type PaletteFamily = (typeof PALETTE_FAMILIES)[number];
export type PreviewScene = (typeof PREVIEW_SCENES)[number];
export type SortMode = (typeof SORT_MODES)[number];
export type VisionMode = (typeof VISION_MODES)[number];
export type ThemeMode = (typeof THEME_MODES)[number];

export type UseLabel =
  | 'background'
  | 'surface'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'text'
  | 'border'
  | 'highlight';

export type ColorDescriptor = {
  hex: string;
  rgb: string;
  hsl: string;
  label: UseLabel;
};

export type ContrastGrade = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export type ContrastPair = {
  foreground: number;
  background: number;
  ratio: number;
  grade: ContrastGrade;
  recommended: boolean;
};

export type RecommendedPair = {
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  note: string;
};

export type AccessibilityNote = {
  tone: 'good' | 'warning' | 'info';
  message: string;
};

export type RoleSlots = {
  dominant: number;
  secondary: number;
  accent: number;
};

export type PaletteMetrics = {
  balance: number;
  vibrancy: number;
  premium: number;
  accessibility: number;
  contrast: number;
  softness: number;
  boldness: number;
};

export type BrandSystem = {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  success: string;
  warning: string;
  error: string;
};

export type PaletteRecord = {
  id: string;
  name: string;
  family: PaletteFamily;
  count: number;
  colors: ColorDescriptor[];
  roleSlots: RoleSlots;
  moodTags: string[];
  harmonyExplanation: string;
  contrastPairs: ContrastPair[];
  accessibilityNotes: AccessibilityNote[];
  recommendedPairs: RecommendedPair[];
  metrics: PaletteMetrics;
  brandSystem: BrandSystem;
  signature: string;
};
