import type { PaletteRecord, PreviewScene, RoleSlots, ThemeMode, VisionMode } from '../types';
import { buildPreviewSvg } from './preview-scenes';

type PreviewExportOptions = {
  palette: PaletteRecord;
  roleSlots: RoleSlots;
  scene: PreviewScene;
  themeMode: ThemeMode;
  visionMode: VisionMode;
};

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function toSvgDataUri(svg: string) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function copyText(value: string) {
  await navigator.clipboard.writeText(value);
}

export function downloadText(filename: string, value: string, type = 'text/plain;charset=utf-8') {
  downloadBlob(filename, new Blob([value], { type }));
}

export function paletteToPlainText(palette: PaletteRecord) {
  const lines = [
    `${palette.name} (${palette.family})`,
    '',
    ...palette.colors.map((color) => `${color.label}: ${color.hex} | ${color.rgb} | ${color.hsl}`),
    '',
    ...palette.recommendedPairs.map((pair) => `${pair.label}: ${pair.ratio}:1 - ${pair.note}`),
  ];

  return lines.join('\n');
}

export function paletteToCssVariables(palette: PaletteRecord) {
  const entries = palette.colors.map((color) => `  --${color.label}: ${color.hex};`);
  return `:root {\n${entries.join('\n')}\n}`;
}

export function paletteToScssVariables(palette: PaletteRecord) {
  return palette.colors.map((color) => `$${color.label}: ${color.hex};`).join('\n');
}

export function paletteToTailwindSnippet(palette: PaletteRecord) {
  const colorMap = palette.colors.map((color) => `      ${color.label}: '${color.hex}',`).join('\n');

  return `export default {\n  theme: {\n    extend: {\n      colors: {\n${colorMap}\n      }\n    }\n  }\n};`;
}

export function paletteToJson(palette: PaletteRecord) {
  return JSON.stringify(
    {
      name: palette.name,
      family: palette.family,
      colors: palette.colors,
      brandSystem: palette.brandSystem,
      metrics: palette.metrics,
      notes: palette.accessibilityNotes,
    },
    null,
    2,
  );
}

export function downloadPreviewSvg(options: PreviewExportOptions) {
  const svg = buildPreviewSvg(options);
  downloadText(`${options.palette.name.replace(/\s+/g, '-').toLowerCase()}-${options.scene}.svg`, svg, 'image/svg+xml;charset=utf-8');
  return svg;
}

async function svgStringToPngBlob(svg: string, width = 1440, height = 1040) {
  const image = new Image();
  image.decoding = 'async';
  image.src = toSvgDataUri(svg);

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Preview export failed to load.'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas export is unavailable in this browser.');
  }

  context.drawImage(image, 0, 0, width, height);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG export failed.'));
        return;
      }

      resolve(blob);
    }, 'image/png');
  });
}

export async function downloadPreviewPng(options: PreviewExportOptions) {
  const svg = buildPreviewSvg(options);
  const blob = await svgStringToPngBlob(svg);
  downloadBlob(`${options.palette.name.replace(/\s+/g, '-').toLowerCase()}-${options.scene}.png`, blob);
}

function buildPaletteCardSvg(options: PreviewExportOptions) {
  const previewSvg = buildPreviewSvg(options);
  const previewDataUri = toSvgDataUri(previewSvg);
  const swatches = options.palette.colors
    .map(
      (color, index) => `
        <g transform="translate(${44 + index * 96} 594)">
          <rect width="74" height="74" rx="22" fill="${color.hex}" />
          <text x="0" y="102" font-family="Manrope, Arial, sans-serif" font-size="15" font-weight="700" fill="#101728">${color.label}</text>
          <text x="0" y="124" font-family="Manrope, Arial, sans-serif" font-size="13" fill="#4A5568">${color.hex}</text>
        </g>
      `,
    )
    .join('');

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
      <rect width="1200" height="900" rx="44" fill="#F6F2EC" />
      <rect x="36" y="36" width="1128" height="828" rx="36" fill="#FFFFFF" />
      <text x="56" y="92" font-family="Space Grotesk, Arial, sans-serif" font-size="34" font-weight="700" fill="#101728">${options.palette.name}</text>
      <text x="56" y="128" font-family="Manrope, Arial, sans-serif" font-size="18" fill="#526175">${options.palette.family}</text>
      <image href="${previewDataUri}" x="44" y="156" width="1112" height="388" preserveAspectRatio="xMidYMid meet" />
      ${swatches}
      <text x="56" y="790" font-family="Manrope, Arial, sans-serif" font-size="18" font-weight="700" fill="#101728">Recommended pairs</text>
      ${options.palette.recommendedPairs
        .slice(0, 3)
        .map(
          (pair, index) => `
            <text x="${56 + index * 350}" y="828" font-family="Manrope, Arial, sans-serif" font-size="14" fill="#526175">${pair.label}: ${pair.ratio}:1</text>
          `,
        )
        .join('')}
    </svg>
  `.trim();
}

export async function downloadPaletteCard(options: PreviewExportOptions) {
  const svg = buildPaletteCardSvg(options);
  const blob = await svgStringToPngBlob(svg, 1200, 900);
  downloadBlob(`${options.palette.name.replace(/\s+/g, '-').toLowerCase()}-card.png`, blob);
}
