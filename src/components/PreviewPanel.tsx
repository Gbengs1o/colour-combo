import { copyText } from '../lib/exporters';
import { contrastRatio } from '../lib/color-utils';
import { PREVIEW_SCENES, THEME_MODES, VISION_MODES, type PaletteRecord, type PreviewScene, type RoleSlots, type ThemeMode, type VisionMode } from '../types';

type PreviewPanelProps = {
  activePalette?: PaletteRecord;
  announce: (message: string) => void;
  isFavorite: boolean;
  onCopyPaletteText: (palette: PaletteRecord) => Promise<void>;
  onExport: (type: 'svg' | 'png' | 'json' | 'css' | 'scss' | 'tailwind' | 'card') => Promise<void>;
  onFavoriteToggle: (palette: PaletteRecord) => void;
  onRoleSlotsChange: (roleSlots: RoleSlots) => void;
  onSceneChange: (scene: PreviewScene) => void;
  onSceneCycle: (direction: number) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onVisionChange: (vision: VisionMode) => void;
  previewSvg: string;
  roleSlots: RoleSlots;
  scene: PreviewScene;
  showBrandSystem: boolean;
  themeMode: ThemeMode;
  visionMode: VisionMode;
};

const SCENE_LABELS: Record<PreviewScene, string> = {
  hero: 'Hero',
  mobile: 'Mobile',
  dashboard: 'Dashboard',
  poster: 'Poster',
  cards: 'Card Grid',
  slide: 'Slide',
  social: 'Social',
};

const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Light preview',
  dark: 'Dark preview',
};

const VISION_LABELS: Record<VisionMode, string> = {
  normal: 'Normal',
  protanopia: 'Protanopia',
  deuteranopia: 'Deuteranopia',
  tritanopia: 'Tritanopia',
};

export function PreviewPanel({
  activePalette,
  announce,
  isFavorite,
  onCopyPaletteText,
  onExport,
  onFavoriteToggle,
  onRoleSlotsChange,
  onSceneChange,
  onSceneCycle,
  onThemeChange,
  onVisionChange,
  previewSvg,
  roleSlots,
  scene,
  showBrandSystem,
  themeMode,
  visionMode,
}: PreviewPanelProps) {
  const dominantHex = activePalette ? activePalette.colors[roleSlots.dominant]?.hex ?? activePalette.colors[0].hex : '#FFFFFF';

  return (
    <aside className="panel preview-panel">
      {activePalette ? (
        <>
          <section className="section-card preview-card">
            <div className="section-heading">
              <div>
                <p className="section-kicker">Live 60-30-10 Preview</p>
                <h2>{activePalette.name}</h2>
              </div>
              <button className={isFavorite ? 'tiny-button active' : 'tiny-button'} onClick={() => onFavoriteToggle(activePalette)} type="button">
                {isFavorite ? 'Saved' : 'Save'}
              </button>
            </div>

            <div className="preview-stage" dangerouslySetInnerHTML={{ __html: previewSvg }} />

            <div className="scene-toolbar">
              <button className="tiny-button" onClick={() => onSceneCycle(-1)} type="button">
                Prev
              </button>
              <div className="chip-stack">
                {PREVIEW_SCENES.map((item) => (
                  <button className={item === scene ? 'scene-chip active' : 'scene-chip'} key={item} onClick={() => onSceneChange(item)} type="button">
                    {SCENE_LABELS[item]}
                  </button>
                ))}
              </div>
              <button className="tiny-button" onClick={() => onSceneCycle(1)} type="button">
                Next
              </button>
            </div>

            <div className="role-grid">
              {(['dominant', 'secondary', 'accent'] as const).map((slot) => (
                <label className="field" key={slot}>
                  <span>{slot}</span>
                  <select
                    onChange={(event) => onRoleSlotsChange({ ...roleSlots, [slot]: Number(event.target.value) })}
                    value={roleSlots[slot]}
                  >
                    {activePalette.colors.map((color, index) => (
                      <option key={`${slot}-${color.label}-${index}`} value={index}>
                        {color.label} · {color.hex}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>

            <div className="segmented-row">
              {THEME_MODES.map((item) => (
                <button className={item === themeMode ? 'segmented-button active' : 'segmented-button'} key={item} onClick={() => onThemeChange(item)} type="button">
                  {THEME_LABELS[item]}
                </button>
              ))}
            </div>

            <div className="segmented-row">
              {VISION_MODES.map((item) => (
                <button className={item === visionMode ? 'segmented-button active' : 'segmented-button'} key={item} onClick={() => onVisionChange(item)} type="button">
                  {VISION_LABELS[item]}
                </button>
              ))}
            </div>
          </section>

          <section className="section-card">
            <div className="section-heading compact">
              <div>
                <p className="section-kicker">Color Breakdown</p>
                <h2>Usage labels, values, and fast copy actions.</h2>
              </div>
            </div>
            <div className="color-detail-list">
              {activePalette.colors.map((color) => (
                <article className="color-detail-card" key={`${activePalette.signature}-${color.label}`}>
                  <div className="color-chip" style={{ background: color.hex }} />
                  <div>
                    <strong>{color.label}</strong>
                    <p>{color.hex}</p>
                    <small>
                      {color.rgb} · {color.hsl}
                    </small>
                  </div>
                  <div className="color-meta">
                    <small>{contrastRatio(color.hex, dominantHex)}:1 on dominant</small>
                    <div className="mini-actions">
                      <button
                        className="tiny-button"
                        onClick={async () => {
                          await copyText(color.hex);
                          announce(`${color.hex} copied.`);
                        }}
                        type="button"
                      >
                        HEX
                      </button>
                      <button
                        className="tiny-button"
                        onClick={async () => {
                          await copyText(color.rgb);
                          announce(`${color.label} RGB copied.`);
                        }}
                        type="button"
                      >
                        RGB
                      </button>
                      <button
                        className="tiny-button"
                        onClick={async () => {
                          await copyText(color.hsl);
                          announce(`${color.label} HSL copied.`);
                        }}
                        type="button"
                      >
                        HSL
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="section-card">
            <div className="section-heading compact">
              <div>
                <p className="section-kicker">Accessibility</p>
                <h2>Recommended text/background pairings and notes.</h2>
              </div>
            </div>
            <div className="pair-list">
              {activePalette.recommendedPairs.map((pair) => (
                <div className="pair-row" key={`${activePalette.signature}-${pair.label}`}>
                  <div>
                    <strong>{pair.label}</strong>
                    <small>{pair.note}</small>
                  </div>
                  <span>{pair.ratio}:1</span>
                </div>
              ))}
            </div>
            <div className="note-stack">
              {activePalette.accessibilityNotes.map((note, index) => (
                <div className={`note ${note.tone}`} key={`${activePalette.signature}-note-${index}`}>
                  {note.message}
                </div>
              ))}
            </div>
          </section>

          {showBrandSystem && (
            <section className="section-card">
              <div className="section-heading compact">
                <div>
                  <p className="section-kicker">Brand System</p>
                  <h2>One-click role mapping for product work.</h2>
                </div>
              </div>
              <div className="brand-grid">
                {Object.entries(activePalette.brandSystem).map(([key, value]) => (
                  <div className="brand-token" key={`${activePalette.signature}-${key}`}>
                    <span className="brand-preview" style={{ background: value }} />
                    <div>
                      <strong>{key}</strong>
                      <small>{value}</small>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="section-card">
            <div className="section-heading compact">
              <div>
                <p className="section-kicker">Export</p>
                <h2>Move from exploration to production fast.</h2>
              </div>
            </div>
            <div className="export-grid">
              <button className="ghost-button" onClick={() => void onCopyPaletteText(activePalette)} type="button">
                Copy Palette Text
              </button>
              <button className="ghost-button" onClick={() => void onExport('svg')} type="button">
                Download SVG
              </button>
              <button className="ghost-button" onClick={() => void onExport('png')} type="button">
                Download PNG
              </button>
              <button className="ghost-button" onClick={() => void onExport('json')} type="button">
                Download JSON
              </button>
              <button className="ghost-button" onClick={() => void onExport('css')} type="button">
                CSS Variables
              </button>
              <button className="ghost-button" onClick={() => void onExport('tailwind')} type="button">
                Tailwind Snippet
              </button>
              <button className="ghost-button" onClick={() => void onExport('scss')} type="button">
                SCSS Variables
              </button>
              <button className="ghost-button" onClick={() => void onExport('card')} type="button">
                Download Palette Card
              </button>
            </div>
          </section>
        </>
      ) : (
        <section className="section-card">
          <p className="empty-state">No palette available. Change the base color or regenerate to begin.</p>
        </section>
      )}

      <section className="section-card shortcuts-card">
        <div className="section-heading compact">
          <div>
            <p className="section-kicker">Shortcuts</p>
            <h2>Faster workflow for repeat exploration.</h2>
          </div>
        </div>
        <div className="shortcut-list">
          <div>
            <strong>R</strong>
            <span>Shuffle or regenerate</span>
          </div>
          <div>
            <strong>C</strong>
            <span>Copy active palette</span>
          </div>
          <div>
            <strong>M</strong>
            <span>Toggle compare mode</span>
          </div>
          <div>
            <strong>F</strong>
            <span>Save or unsave active palette</span>
          </div>
          <div>
            <strong>← →</strong>
            <span>Cycle preview scenes</span>
          </div>
        </div>
      </section>
    </aside>
  );
}
