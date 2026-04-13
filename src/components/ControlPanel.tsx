import { FAMILY_DESCRIPTIONS, FAMILY_LABELS } from '../lib/palette-engine';
import { copyText } from '../lib/exporters';
import { clamp, hslObjectToHex, rgbObjectToHex } from '../lib/color-utils';
import type { PaletteFamily, PaletteRecord, SortMode } from '../types';

type ControlPanelProps = {
  announce: (message: string) => void;
  baseHex: string;
  baseHsl: { h: number; s: number; l: number };
  baseRgb: { r: number; g: number; b: number };
  favorites: PaletteRecord[];
  familyFilter: PaletteFamily;
  onAccessibilityTune: () => void;
  onCopyPaletteText: (palette: PaletteRecord) => Promise<void>;
  onFamilyFilterChange: (family: PaletteFamily) => void;
  onFavoriteLoad: (palette: PaletteRecord) => void;
  onPinToggle: () => void;
  onRandomBase: () => void;
  onRecentColorPick: (color: string) => void;
  onSettingsReset: (nextBaseHex?: string) => void;
  onToggleBrandSystem: () => void;
  onUpdateBaseColor: (nextHex: string) => void;
  onUpdateCount: (count: number) => void;
  onUpdateSortMode: (sortMode: SortMode) => void;
  paletteCount: number;
  pinBaseColor: boolean;
  recentColors: string[];
  shareUrl: string;
  showBrandSystem: boolean;
  sortMode: SortMode;
};

const SORT_LABELS: Record<SortMode, string> = {
  'most-balanced': 'Most Balanced',
  'most-vibrant': 'Most Vibrant',
  'most-premium': 'Most Premium',
  'most-accessible': 'Most Accessible',
  'highest-contrast': 'Highest Contrast',
  softest: 'Softest',
  boldest: 'Boldest',
};

const FAMILY_OPTIONS: PaletteFamily[] = [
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
];

const SORT_OPTIONS: SortMode[] = [
  'most-balanced',
  'most-vibrant',
  'most-premium',
  'most-accessible',
  'highest-contrast',
  'softest',
  'boldest',
];

export function ControlPanel({
  announce,
  baseHex,
  baseHsl,
  baseRgb,
  favorites,
  familyFilter,
  onAccessibilityTune,
  onCopyPaletteText,
  onFamilyFilterChange,
  onFavoriteLoad,
  onPinToggle,
  onRandomBase,
  onRecentColorPick,
  onSettingsReset,
  onToggleBrandSystem,
  onUpdateBaseColor,
  onUpdateCount,
  paletteCount,
  pinBaseColor,
  recentColors,
  shareUrl,
  showBrandSystem,
  sortMode,
  onUpdateSortMode,
}: ControlPanelProps) {
  return (
    <aside className="panel control-panel">
      <section className="section-card">
        <div className="section-heading">
          <div>
            <p className="section-kicker">Base Color</p>
            <h2>Start with one anchor color.</h2>
          </div>
          <div className="base-swatch" style={{ background: baseHex }} />
        </div>

        <div className="color-input-row">
          <label className="field">
            <span>Picker</span>
            <input className="color-picker" onChange={(event) => onUpdateBaseColor(event.target.value)} type="color" value={baseHex} />
          </label>
          <label className="field">
            <span>HEX</span>
            <input defaultValue={baseHex} key={baseHex} onBlur={(event) => onUpdateBaseColor(event.target.value)} type="text" />
          </label>
        </div>

        <div className="triple-grid">
          {(['r', 'g', 'b'] as const).map((channel) => (
            <label className="field" key={channel}>
              <span>{channel.toUpperCase()}</span>
              <input
                max={255}
                min={0}
                onChange={(event) => {
                  const value = clamp(Number(event.target.value), 0, 255);
                  onUpdateBaseColor(
                    rgbObjectToHex({
                      r: channel === 'r' ? value : baseRgb.r,
                      g: channel === 'g' ? value : baseRgb.g,
                      b: channel === 'b' ? value : baseRgb.b,
                    }),
                  );
                }}
                type="number"
                value={baseRgb[channel]}
              />
            </label>
          ))}
        </div>

        <div className="triple-grid">
          {(['h', 's', 'l'] as const).map((channel) => (
            <label className="field" key={channel}>
              <span>{channel.toUpperCase()}</span>
              <input
                max={channel === 'h' ? 360 : 100}
                min={0}
                onChange={(event) => {
                  const value = clamp(Number(event.target.value), 0, channel === 'h' ? 360 : 100);
                  onUpdateBaseColor(
                    hslObjectToHex({
                      h: channel === 'h' ? value : baseHsl.h,
                      s: channel === 's' ? value : baseHsl.s,
                      l: channel === 'l' ? value : baseHsl.l,
                    }),
                  );
                }}
                type="number"
                value={baseHsl[channel]}
              />
            </label>
          ))}
        </div>

        <div className="action-row">
          <button className="ghost-button" onClick={onRandomBase} type="button">
            Random Base
          </button>
          <button className={pinBaseColor ? 'toggle-button active' : 'toggle-button'} onClick={onPinToggle} type="button">
            {pinBaseColor ? 'Base Pinned' : 'Pin Base Color'}
          </button>
        </div>

        <div className="chip-stack">
          {recentColors.map((color) => (
            <button className="recent-chip" key={color} onClick={() => onRecentColorPick(color)} style={{ ['--chip-color' as string]: color }} type="button">
              {color}
            </button>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading compact">
          <div>
            <p className="section-kicker">Generator</p>
            <h2>Curate how the engine explores.</h2>
          </div>
        </div>

        <label className="field">
          <span>Palette size</span>
          <input max={8} min={2} onChange={(event) => onUpdateCount(clamp(Number(event.target.value), 2, 8))} type="range" value={paletteCount} />
          <small>{paletteCount} colors per suggestion</small>
        </label>

        <label className="field">
          <span>Palette family</span>
          <select onChange={(event) => onFamilyFilterChange(event.target.value as PaletteFamily)} value={familyFilter}>
            {FAMILY_OPTIONS.map((family) => (
              <option key={family} value={family}>
                {FAMILY_LABELS[family]}
              </option>
            ))}
          </select>
          <small>{FAMILY_DESCRIPTIONS[familyFilter]}</small>
        </label>

        <label className="field">
          <span>Sort by</span>
          <select onChange={(event) => onUpdateSortMode(event.target.value as SortMode)} value={sortMode}>
            {SORT_OPTIONS.map((sort) => (
              <option key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </label>

        <div className="action-row">
          <button className="ghost-button" onClick={onAccessibilityTune} type="button">
            Auto-adjust for Accessibility
          </button>
          <button className="ghost-button" onClick={onToggleBrandSystem} type="button">
            {showBrandSystem ? 'Hide Brand System' : 'Generate Brand System'}
          </button>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading compact">
          <div>
            <p className="section-kicker">Share</p>
            <h2>Preserve the exact exploration state.</h2>
          </div>
        </div>
        <label className="field">
          <span>Shareable URL</span>
          <input readOnly type="text" value={shareUrl} />
        </label>
        <div className="action-row">
          <button
            className="ghost-button"
            onClick={async () => {
              await copyText(shareUrl);
              announce('Shareable URL copied.');
            }}
            type="button"
          >
            Copy Link
          </button>
          <button className="ghost-button" onClick={() => onSettingsReset(baseHex)} type="button">
            Reset Locks
          </button>
        </div>
      </section>

      <section className="section-card">
        <div className="section-heading compact">
          <div>
            <p className="section-kicker">Favorites</p>
            <h2>Saved palettes stay one click away.</h2>
          </div>
        </div>
        {favorites.length === 0 ? (
          <p className="empty-state">Save a palette to pin your best explorations here.</p>
        ) : (
          <div className="favorites-list">
            {favorites.slice(0, 6).map((palette) => (
              <button className="favorite-card" key={palette.signature} onClick={() => onFavoriteLoad(palette)} type="button">
                <div className="mini-swatches">
                  {palette.colors.slice(0, 5).map((color) => (
                    <span key={`${palette.signature}-${color.label}`} style={{ background: color.hex }} />
                  ))}
                </div>
                <strong>{palette.name}</strong>
                <small>{FAMILY_LABELS[palette.family]}</small>
              </button>
            ))}
          </div>
        )}
      </section>

      {favorites[0] && (
        <section className="section-card">
          <div className="section-heading compact">
            <div>
              <p className="section-kicker">Quick Actions</p>
              <h2>Reuse a favorite with one click.</h2>
            </div>
          </div>
          <div className="action-row">
            <button className="ghost-button" onClick={() => onFavoriteLoad(favorites[0])} type="button">
              Open Latest Favorite
            </button>
            <button className="ghost-button" onClick={() => void onCopyPaletteText(favorites[0])} type="button">
              Copy Favorite
            </button>
          </div>
        </section>
      )}
    </aside>
  );
}
