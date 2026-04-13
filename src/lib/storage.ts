import type { PaletteRecord } from '../types';

const RECENT_COLORS_KEY = 'palette-studio-recent-colors';
const FAVORITES_KEY = 'palette-studio-favorites';

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') {
    return fallback;
  }

  try {
    const rawValue = window.localStorage.getItem(key);
    return rawValue ? (JSON.parse(rawValue) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function loadRecentColors() {
  return readJson<string[]>(RECENT_COLORS_KEY, []);
}

export function saveRecentColors(colors: string[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(RECENT_COLORS_KEY, JSON.stringify(colors.slice(0, 10)));
}

export function pushRecentColor(color: string) {
  const deduped = [color, ...loadRecentColors().filter((item) => item !== color)];
  saveRecentColors(deduped.slice(0, 10));
  return deduped.slice(0, 10);
}

export function loadFavoritePalettes() {
  return readJson<PaletteRecord[]>(FAVORITES_KEY, []);
}

export function saveFavoritePalettes(palettes: PaletteRecord[]) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(palettes.slice(0, 18)));
}

export function toggleFavoritePalette(palette: PaletteRecord) {
  const favorites = loadFavoritePalettes();
  const exists = favorites.some((item) => item.signature === palette.signature);
  const nextFavorites = exists
    ? favorites.filter((item) => item.signature !== palette.signature)
    : [palette, ...favorites];

  saveFavoritePalettes(nextFavorites);
  return nextFavorites;
}
