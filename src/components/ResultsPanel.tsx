import { FAMILY_LABELS } from '../lib/palette-engine';
import type { PaletteFamily, PaletteRecord, SortMode } from '../types';

type ResultsPanelProps = {
  activePalette?: PaletteRecord;
  baseHex: string;
  compareMode: boolean;
  comparedSignatures: string[];
  familyFilter: PaletteFamily;
  favorites: PaletteRecord[];
  lockedSlots: Array<string | null>;
  onCompareToggle: (signature: string) => void;
  onFavoriteToggle: (palette: PaletteRecord) => void;
  onLockToggle: (index: number) => void;
  onPaletteSelect: (paletteId: string) => void;
  paletteCount: number;
  palettes: PaletteRecord[];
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

function formatMetric(metric: number) {
  return `${metric}/100`;
}

export function ResultsPanel({
  activePalette,
  baseHex,
  compareMode,
  comparedSignatures,
  familyFilter,
  favorites,
  lockedSlots,
  onCompareToggle,
  onFavoriteToggle,
  onLockToggle,
  onPaletteSelect,
  paletteCount,
  palettes,
  sortMode,
}: ResultsPanelProps) {
  const compareSet = activePalette
    ? [activePalette, ...palettes.filter((palette) => comparedSignatures.includes(palette.signature) && palette.id !== activePalette.id)]
    : [];

  return (
    <section className="panel results-panel">
      <section className="section-card intro-card">
        <div className="results-heading">
          <div>
            <p className="section-kicker">Palette Results</p>
            <h2>
              {palettes.length} curated options from <span style={{ color: baseHex }}>{baseHex}</span>
            </h2>
            <p className="lede compact">
              Each suggestion is tuned for practical use, with harmony notes, contrast guidance, and fast comparison.
            </p>
          </div>
          <div className="metric-cluster">
            <div>
              <strong>{paletteCount}</strong>
              <span>colors</span>
            </div>
            <div>
              <strong>{familyFilter === 'all' ? 'All' : FAMILY_LABELS[familyFilter]}</strong>
              <span>family</span>
            </div>
            <div>
              <strong>{SORT_LABELS[sortMode]}</strong>
              <span>ranking</span>
            </div>
          </div>
        </div>
      </section>

      {compareMode && (
        <section className="section-card compare-tray">
          <div className="section-heading compact">
            <div>
              <p className="section-kicker">Compare Mode</p>
              <h2>Keep a short list of contenders in view.</h2>
            </div>
          </div>
          {compareSet.length === 0 ? (
            <p className="empty-state">Add palettes to compare from any card.</p>
          ) : (
            <div className="compare-grid">
              {compareSet.map((palette) => (
                <button
                  className={palette.id === activePalette?.id ? 'compare-card active' : 'compare-card'}
                  key={palette.signature}
                  onClick={() => onPaletteSelect(palette.id)}
                  type="button"
                >
                  <div className="mini-swatches">
                    {palette.colors.slice(0, 5).map((color) => (
                      <span key={`${palette.signature}-${color.label}`} style={{ background: color.hex }} />
                    ))}
                  </div>
                  <strong>{palette.name}</strong>
                  <small>{formatMetric(palette.metrics.balance)} balance</small>
                  <small>{formatMetric(palette.metrics.accessibility)} accessibility</small>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="palette-grid">
        {palettes.map((palette) => {
          const isActive = palette.id === activePalette?.id;
          const isFavorite = favorites.some((item) => item.signature === palette.signature);
          const isCompared = comparedSignatures.includes(palette.signature);

          return (
            <article className={isActive ? 'palette-card active' : 'palette-card'} key={palette.id} onClick={() => onPaletteSelect(palette.id)}>
              <div className="palette-card-header">
                <div>
                  <p className="family-pill">{FAMILY_LABELS[palette.family]}</p>
                  <h3>{palette.name}</h3>
                </div>
                <div className="card-actions">
                  <button
                    className={isFavorite ? 'tiny-button active' : 'tiny-button'}
                    onClick={(event) => {
                      event.stopPropagation();
                      onFavoriteToggle(palette);
                    }}
                    type="button"
                  >
                    {isFavorite ? 'Saved' : 'Save'}
                  </button>
                  <button
                    className={isCompared ? 'tiny-button active' : 'tiny-button'}
                    onClick={(event) => {
                      event.stopPropagation();
                      onCompareToggle(palette.signature);
                    }}
                    type="button"
                  >
                    {isCompared ? 'Comparing' : 'Compare'}
                  </button>
                </div>
              </div>

              <div className="swatch-row">
                {palette.colors.map((color, index) => (
                  <div className={lockedSlots[index] && isActive ? 'swatch-block locked' : 'swatch-block'} key={`${palette.signature}-${color.label}`} style={{ background: color.hex }}>
                    <span>{color.label}</span>
                    {isActive && (
                      <button
                        className="lock-button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onLockToggle(index);
                        }}
                        type="button"
                      >
                        {lockedSlots[index] ? 'Locked' : 'Lock'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <p className="card-copy">{palette.harmonyExplanation}</p>

              <div className="tag-row">
                {palette.moodTags.map((tag) => (
                  <span className="tag" key={`${palette.signature}-${tag}`}>
                    {tag}
                  </span>
                ))}
              </div>

              <div className="metric-grid">
                <div>
                  <span>Balance</span>
                  <strong>{palette.metrics.balance}</strong>
                </div>
                <div>
                  <span>Premium</span>
                  <strong>{palette.metrics.premium}</strong>
                </div>
                <div>
                  <span>Accessibility</span>
                  <strong>{palette.metrics.accessibility}</strong>
                </div>
                <div>
                  <span>Contrast</span>
                  <strong>{palette.metrics.contrast}</strong>
                </div>
              </div>

              <div className="pair-list compact">
                {palette.recommendedPairs.slice(0, 2).map((pair) => (
                  <div className="pair-row" key={`${palette.signature}-${pair.label}`}>
                    <span>{pair.label}</span>
                    <strong>{pair.ratio}:1</strong>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </section>
    </section>
  );
}
