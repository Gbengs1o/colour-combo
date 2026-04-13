import { startTransition, useEffect, useState } from 'react';

import {
  copyText,
  downloadPaletteCard,
  downloadPreviewPng,
  downloadPreviewSvg,
  downloadText,
  paletteToCssVariables,
  paletteToJson,
  paletteToPlainText,
  paletteToScssVariables,
  paletteToTailwindSnippet,
} from './lib/exporters';
import {
  adjustPaletteForAccessibility,
  generatePaletteSuggestions,
  sortPalettes,
} from './lib/palette-engine';
import { buildPreviewSvg } from './lib/preview-scenes';
import { loadFavoritePalettes, loadRecentColors, pushRecentColor, toggleFavoritePalette } from './lib/storage';
import {
  clamp,
  hexToHslObject,
  hexToRgbObject,
  normalizeHex,
  randomBaseColor,
} from './lib/color-utils';
import { ControlPanel } from './components/ControlPanel';
import { PreviewPanel } from './components/PreviewPanel';
import { ResultsPanel } from './components/ResultsPanel';
import {
  PALETTE_FAMILIES,
  PREVIEW_SCENES,
  SORT_MODES,
  THEME_MODES,
  VISION_MODES,
  type PaletteFamily,
  type PaletteRecord,
  type PreviewScene,
  type RoleSlots,
  type SortMode,
  type ThemeMode,
  type VisionMode,
} from './types';

const EMPTY_LOCKS = Array.from({ length: 8 }, () => null as string | null);

function isPaletteFamily(value: string | null): value is PaletteFamily {
  return !!value && PALETTE_FAMILIES.includes(value as PaletteFamily);
}

function isSortMode(value: string | null): value is SortMode {
  return !!value && SORT_MODES.includes(value as SortMode);
}

function isPreviewScene(value: string | null): value is PreviewScene {
  return !!value && PREVIEW_SCENES.includes(value as PreviewScene);
}

function isThemeMode(value: string | null): value is ThemeMode {
  return !!value && THEME_MODES.includes(value as ThemeMode);
}

function isVisionMode(value: string | null): value is VisionMode {
  return !!value && VISION_MODES.includes(value as VisionMode);
}

function dedupePalettes(palettes: PaletteRecord[]) {
  return palettes.filter((palette, index, list) => list.findIndex((item) => item.signature === palette.signature) === index);
}

function parseInitialState() {
  const search = new URLSearchParams(window.location.search);
  return {
    baseHex: normalizeHex(search.get('base') ?? '#5166F6'),
    count: clamp(Number(search.get('count') ?? 5), 2, 8),
    family: isPaletteFamily(search.get('family')) ? (search.get('family') as PaletteFamily) : 'all',
    sortMode: isSortMode(search.get('sort')) ? (search.get('sort') as SortMode) : 'most-balanced',
    scene: isPreviewScene(search.get('scene')) ? (search.get('scene') as PreviewScene) : 'hero',
    themeMode: isThemeMode(search.get('theme')) ? (search.get('theme') as ThemeMode) : 'light',
    visionMode: isVisionMode(search.get('vision')) ? (search.get('vision') as VisionMode) : 'normal',
    generationSeed: Number(search.get('seed') ?? 0) || 0,
    pinBaseColor: search.get('pin') !== '0',
  };
}

export default function App() {
  const initialState = parseInitialState();
  const [baseHex, setBaseHex] = useState(initialState.baseHex);
  const [paletteCount, setPaletteCount] = useState(initialState.count);
  const [familyFilter, setFamilyFilter] = useState<PaletteFamily>(initialState.family);
  const [sortMode, setSortMode] = useState<SortMode>(initialState.sortMode);
  const [themeMode, setThemeMode] = useState<ThemeMode>(initialState.themeMode);
  const [scene, setScene] = useState<PreviewScene>(initialState.scene);
  const [visionMode, setVisionMode] = useState<VisionMode>(initialState.visionMode);
  const [generationSeed, setGenerationSeed] = useState(initialState.generationSeed);
  const [pinBaseColor, setPinBaseColor] = useState(initialState.pinBaseColor);
  const [recentColors, setRecentColors] = useState<string[]>(() => loadRecentColors());
  const [favorites, setFavorites] = useState<PaletteRecord[]>(() => loadFavoritePalettes());
  const [activePaletteId, setActivePaletteId] = useState('');
  const [roleSlots, setRoleSlots] = useState<RoleSlots>({ dominant: 0, secondary: 1, accent: 2 });
  const [compareMode, setCompareMode] = useState(false);
  const [comparedSignatures, setComparedSignatures] = useState<string[]>([]);
  const [lockedSlots, setLockedSlots] = useState<Array<string | null>>([...EMPTY_LOCKS]);
  const [extraPalettes, setExtraPalettes] = useState<PaletteRecord[]>([]);
  const [showBrandSystem, setShowBrandSystem] = useState(true);
  const [toast, setToast] = useState('');

  const baseRgb = hexToRgbObject(baseHex);
  const baseHsl = hexToHslObject(baseHex);
  const generatedPalettes = sortPalettes(
    generatePaletteSuggestions(baseHex, paletteCount, familyFilter, generationSeed, lockedSlots),
    sortMode,
  );
  const palettes = dedupePalettes([...extraPalettes, ...generatedPalettes]);
  const activePalette = palettes.find((palette) => palette.id === activePaletteId) ?? palettes[0];
  const previewSvg = activePalette
    ? buildPreviewSvg({ palette: activePalette, roleSlots, scene, themeMode, visionMode })
    : '';

  useEffect(() => {
    if (activePalette && activePalette.id !== activePaletteId) {
      setActivePaletteId(activePalette.id);
    }
  }, [activePalette, activePaletteId]);

  useEffect(() => {
    if (activePalette) {
      setRoleSlots(activePalette.roleSlots);
    }
  }, [activePalette?.id]);

  useEffect(() => {
    const params = new URLSearchParams();
    params.set('base', baseHex.replace('#', ''));
    params.set('count', String(paletteCount));
    params.set('family', familyFilter);
    params.set('sort', sortMode);
    params.set('scene', scene);
    params.set('theme', themeMode);
    params.set('vision', visionMode);
    params.set('seed', String(generationSeed));
    params.set('pin', pinBaseColor ? '1' : '0');
    window.history.replaceState({}, '', `${window.location.pathname}?${params.toString()}`);
  }, [baseHex, paletteCount, familyFilter, sortMode, scene, themeMode, visionMode, generationSeed, pinBaseColor]);

  useEffect(() => {
    setRecentColors(pushRecentColor(baseHex));
  }, [baseHex]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timeout = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTypingTarget = !!target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

      if (isTypingTarget) {
        return;
      }

      if (event.key.toLowerCase() === 'r') {
        event.preventDefault();
        handleShuffle();
      }

      if (event.key.toLowerCase() === 'c' && activePalette) {
        event.preventDefault();
        void handleCopyPaletteText(activePalette);
      }

      if (event.key.toLowerCase() === 'm') {
        event.preventDefault();
        setCompareMode((value) => !value);
      }

      if (event.key.toLowerCase() === 'f' && activePalette) {
        event.preventDefault();
        const nextFavorites = toggleFavoritePalette(activePalette);
        setFavorites(nextFavorites);
        announce(nextFavorites.some((palette) => palette.signature === activePalette.signature) ? 'Palette saved to favorites.' : 'Palette removed from favorites.');
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        cycleScene(1);
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        cycleScene(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePalette, scene, pinBaseColor, generationSeed]);

  function announce(message: string) {
    setToast(message);
  }

  function cycleScene(direction: number) {
    const currentIndex = PREVIEW_SCENES.indexOf(scene);
    const nextIndex = (currentIndex + direction + PREVIEW_SCENES.length) % PREVIEW_SCENES.length;
    setScene(PREVIEW_SCENES[nextIndex]);
  }

  function resetExploration(nextBaseHex?: string) {
    setExtraPalettes([]);
    setComparedSignatures([]);
    setLockedSlots([...EMPTY_LOCKS]);
    if (nextBaseHex) {
      setBaseHex(normalizeHex(nextBaseHex));
    }
  }

  function handleShuffle() {
    startTransition(() => {
      setExtraPalettes([]);
      setComparedSignatures([]);
      setGenerationSeed((current) => current + 1);
      if (!pinBaseColor) {
        setBaseHex(randomBaseColor(`${Date.now()}-${generationSeed}`));
      }
    });
    announce(pinBaseColor ? 'Generated a fresh set around the same base color.' : 'Generated a new base color and fresh palette set.');
  }

  async function handleCopyPaletteText(palette: PaletteRecord) {
    await copyText(paletteToPlainText(palette));
    announce('Copied the full palette details.');
  }

  async function handleExport(type: 'svg' | 'png' | 'json' | 'css' | 'scss' | 'tailwind' | 'card') {
    if (!activePalette) {
      return;
    }

    const options = { palette: activePalette, roleSlots, scene, themeMode, visionMode };

    if (type === 'svg') {
      downloadPreviewSvg(options);
      announce('SVG preview downloaded.');
      return;
    }

    if (type === 'png') {
      await downloadPreviewPng(options);
      announce('PNG preview downloaded.');
      return;
    }

    if (type === 'json') {
      downloadText(`${activePalette.name.replace(/\s+/g, '-').toLowerCase()}.json`, paletteToJson(activePalette), 'application/json;charset=utf-8');
      announce('Palette JSON downloaded.');
      return;
    }

    if (type === 'css') {
      downloadText(`${activePalette.name.replace(/\s+/g, '-').toLowerCase()}.css`, paletteToCssVariables(activePalette));
      announce('CSS variables downloaded.');
      return;
    }

    if (type === 'scss') {
      downloadText(`${activePalette.name.replace(/\s+/g, '-').toLowerCase()}.scss`, paletteToScssVariables(activePalette));
      announce('SCSS variables downloaded.');
      return;
    }

    if (type === 'tailwind') {
      downloadText(`${activePalette.name.replace(/\s+/g, '-').toLowerCase()}-tailwind.ts`, paletteToTailwindSnippet(activePalette));
      announce('Tailwind snippet downloaded.');
      return;
    }

    await downloadPaletteCard(options);
    announce('Palette card downloaded.');
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />
      <header className="topbar">
        <div>
          <p className="eyebrow">Palette Studio</p>
          <h1>Designer-grade palette generation with live 60-30-10 composition previews.</h1>
          <p className="lede">
            Pick one base color, explore curated harmony families, stress-test them across realistic SVG scenes, and
            export production-ready color systems.
          </p>
        </div>
        <div className="topbar-actions">
          <button className="ghost-button" onClick={() => setCompareMode((value) => !value)} type="button">
            {compareMode ? 'Hide Compare' : 'Compare Palettes'}
          </button>
          <button className="primary-button" onClick={handleShuffle} type="button">
            Shuffle / Regenerate
          </button>
        </div>
      </header>

      <main className="workspace">
        <ControlPanel
          baseHex={baseHex}
          baseHsl={baseHsl}
          baseRgb={baseRgb}
          favorites={favorites}
          familyFilter={familyFilter}
          onCopyPaletteText={handleCopyPaletteText}
          onFamilyFilterChange={(family) => {
            setFamilyFilter(family);
            setExtraPalettes([]);
          }}
          onFavoriteLoad={(palette) => {
            setExtraPalettes((current) => dedupePalettes([palette, ...current]));
            setActivePaletteId(palette.id);
            setRoleSlots(palette.roleSlots);
            announce('Loaded a favorite palette into the workspace.');
          }}
          onRandomBase={() => {
            resetExploration(randomBaseColor(`${Date.now()}`));
            announce('Random base color selected.');
          }}
          onRecentColorPick={(color) => resetExploration(color)}
          onSettingsReset={resetExploration}
          onToggleBrandSystem={() => setShowBrandSystem((value) => !value)}
          onUpdateBaseColor={resetExploration}
          onUpdateCount={(value) => {
            setPaletteCount(value);
            setExtraPalettes([]);
            setLockedSlots([...EMPTY_LOCKS]);
          }}
          onUpdateSortMode={setSortMode}
          paletteCount={paletteCount}
          pinBaseColor={pinBaseColor}
          recentColors={recentColors}
          shareUrl={window.location.href}
          showBrandSystem={showBrandSystem}
          sortMode={sortMode}
          onPinToggle={() => setPinBaseColor((value) => !value)}
          onAccessibilityTune={() => {
            if (!activePalette) {
              return;
            }
            const adjustedPalette = adjustPaletteForAccessibility(activePalette, generationSeed);
            setExtraPalettes((current) => dedupePalettes([adjustedPalette, ...current]));
            setActivePaletteId(adjustedPalette.id);
            setRoleSlots(adjustedPalette.roleSlots);
            setShowBrandSystem(true);
            announce('Added an accessibility-tuned version of the active palette.');
          }}
          announce={announce}
        />

        <ResultsPanel
          activePalette={activePalette}
          compareMode={compareMode}
          comparedSignatures={comparedSignatures}
          familyFilter={familyFilter}
          favorites={favorites}
          lockedSlots={lockedSlots}
          onCompareToggle={(signature) =>
            setComparedSignatures((current) =>
              current.includes(signature) ? current.filter((item) => item !== signature) : [...current, signature],
            )
          }
          onFavoriteToggle={(palette) => {
            const nextFavorites = toggleFavoritePalette(palette);
            setFavorites(nextFavorites);
            announce(nextFavorites.some((item) => item.signature === palette.signature) ? 'Palette saved to favorites.' : 'Palette removed from favorites.');
          }}
          onLockToggle={(index) => {
            if (!activePalette) {
              return;
            }

            setLockedSlots((current) => {
              const next = [...current];
              next[index] = next[index] ? null : activePalette.colors[index]?.hex ?? null;
              return next;
            });
          }}
          onPaletteSelect={setActivePaletteId}
          paletteCount={paletteCount}
          palettes={palettes}
          sortMode={sortMode}
          baseHex={baseHex}
        />

        <PreviewPanel
          activePalette={activePalette}
          announce={announce}
          isFavorite={!!activePalette && favorites.some((palette) => palette.signature === activePalette.signature)}
          onCopyPaletteText={handleCopyPaletteText}
          onExport={handleExport}
          onFavoriteToggle={(palette) => {
            const nextFavorites = toggleFavoritePalette(palette);
            setFavorites(nextFavorites);
            announce(nextFavorites.some((item) => item.signature === palette.signature) ? 'Palette saved to favorites.' : 'Palette removed from favorites.');
          }}
          onRoleSlotsChange={setRoleSlots}
          onSceneChange={setScene}
          onSceneCycle={cycleScene}
          onThemeChange={setThemeMode}
          onVisionChange={setVisionMode}
          previewSvg={previewSvg}
          roleSlots={roleSlots}
          scene={scene}
          showBrandSystem={showBrandSystem}
          themeMode={themeMode}
          visionMode={visionMode}
        />
      </main>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
