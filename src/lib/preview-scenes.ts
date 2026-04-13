import type { PaletteRecord, PreviewScene, RoleSlots, ThemeMode, VisionMode } from '../types';
import { alpha, mixColors, pickReadableText, simulateVision, themeSurface } from './color-utils';

type PreviewInput = {
  palette: PaletteRecord;
  roleSlots: RoleSlots;
  scene: PreviewScene;
  themeMode: ThemeMode;
  visionMode: VisionMode;
};

function escapeAttribute(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
}

function buildPaletteRoleColors({ palette, roleSlots, themeMode, visionMode }: Omit<PreviewInput, 'scene'>) {
  const visibleColors = palette.colors.map((color) => simulateVision(color.hex, visionMode));
  const dominant = visibleColors[roleSlots.dominant] ?? visibleColors[0];
  const secondary = visibleColors[roleSlots.secondary] ?? visibleColors[1] ?? visibleColors[0];
  const accent = visibleColors[roleSlots.accent] ?? visibleColors.at(-1) ?? visibleColors[0];
  const detail =
    visibleColors.find((_, index) => ![roleSlots.dominant, roleSlots.secondary, roleSlots.accent].includes(index)) ??
    mixColors(secondary, accent, 0.5);

  return {
    canvas: themeSurface(themeMode),
    dominant,
    secondary,
    accent,
    detail,
    textOnDominant: pickReadableText(dominant),
    textOnSecondary: pickReadableText(secondary),
  };
}

function heroScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="36" y="36" width="648" height="448" rx="32" fill="${colors.dominant}" />
    <circle cx="596" cy="130" r="84" fill="${alpha(colors.accent, 0.22)}" />
    <circle cx="114" cy="410" r="74" fill="${alpha(colors.secondary, 0.22)}" />
    <rect x="72" y="88" width="262" height="22" rx="11" fill="${alpha(colors.textOnDominant, 0.14)}" />
    <rect x="72" y="136" width="352" height="78" rx="22" fill="${alpha(colors.textOnDominant, 0.16)}" />
    <rect x="72" y="238" width="208" height="16" rx="8" fill="${alpha(colors.textOnDominant, 0.18)}" />
    <rect x="72" y="266" width="244" height="16" rx="8" fill="${alpha(colors.textOnDominant, 0.1)}" />
    <rect x="72" y="316" width="160" height="56" rx="18" fill="${colors.accent}" />
    <rect x="456" y="98" width="172" height="118" rx="28" fill="${colors.secondary}" />
    <rect x="456" y="238" width="172" height="68" rx="24" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="456" y="326" width="172" height="96" rx="24" fill="${colors.secondary}" />
    <rect x="480" y="124" width="86" height="12" rx="6" fill="${alpha(colors.textOnSecondary, 0.14)}" />
    <rect x="480" y="148" width="112" height="38" rx="14" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="484" y="354" width="88" height="10" rx="5" fill="${alpha(colors.textOnSecondary, 0.14)}" />
    <rect x="484" y="378" width="118" height="10" rx="5" fill="${alpha(colors.textOnSecondary, 0.1)}" />
    <rect x="484" y="400" width="78" height="22" rx="11" fill="${colors.accent}" />
  `;
}

function mobileScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="74" y="42" width="246" height="436" rx="54" fill="${colors.secondary}" />
    <rect x="90" y="58" width="214" height="404" rx="42" fill="${colors.dominant}" />
    <rect x="152" y="72" width="88" height="10" rx="5" fill="${alpha(colors.textOnDominant, 0.2)}" />
    <rect x="112" y="108" width="168" height="108" rx="28" fill="${colors.accent}" />
    <rect x="112" y="236" width="168" height="78" rx="24" fill="${alpha(colors.textOnDominant, 0.1)}" />
    <rect x="112" y="330" width="168" height="78" rx="24" fill="${colors.secondary}" />
    <rect x="374" y="74" width="276" height="154" rx="34" fill="${colors.dominant}" />
    <rect x="410" y="112" width="128" height="14" rx="7" fill="${alpha(colors.textOnDominant, 0.18)}" />
    <rect x="410" y="140" width="188" height="54" rx="18" fill="${alpha(colors.textOnDominant, 0.12)}" />
    <rect x="374" y="252" width="276" height="98" rx="30" fill="${colors.secondary}" />
    <rect x="374" y="370" width="276" height="74" rx="30" fill="${colors.accent}" />
    <circle cx="604" cy="128" r="36" fill="${alpha(colors.accent, 0.24)}" />
  `;
}

function dashboardScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="34" y="34" width="652" height="452" rx="32" fill="${colors.dominant}" />
    <rect x="58" y="58" width="152" height="404" rx="24" fill="${colors.secondary}" />
    <rect x="234" y="58" width="428" height="88" rx="24" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="234" y="164" width="204" height="132" rx="28" fill="${colors.secondary}" />
    <rect x="458" y="164" width="204" height="132" rx="28" fill="${colors.secondary}" />
    <rect x="234" y="316" width="428" height="146" rx="30" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="82" y="112" width="104" height="14" rx="7" fill="${alpha(colors.textOnSecondary, 0.16)}" />
    <rect x="82" y="148" width="78" height="12" rx="6" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="82" y="182" width="94" height="12" rx="6" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="82" y="216" width="86" height="12" rx="6" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <path d="M280 248 C320 210, 350 248, 392 214 S468 278, 516 224 S590 244, 618 188" stroke="${colors.accent}" stroke-width="18" fill="none" stroke-linecap="round" />
    <rect x="280" y="352" width="94" height="74" rx="24" fill="${colors.secondary}" />
    <rect x="392" y="332" width="94" height="94" rx="24" fill="${colors.accent}" />
    <rect x="504" y="372" width="94" height="54" rx="24" fill="${colors.detail}" />
  `;
}

function posterScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="44" y="44" width="632" height="432" rx="30" fill="${colors.dominant}" />
    <rect x="72" y="72" width="194" height="194" rx="28" fill="${colors.accent}" />
    <rect x="290" y="72" width="358" height="116" rx="28" fill="${colors.secondary}" />
    <rect x="290" y="210" width="176" height="238" rx="28" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="490" y="210" width="158" height="238" rx="28" fill="${colors.secondary}" />
    <rect x="98" y="304" width="128" height="18" rx="9" fill="${alpha(colors.textOnDominant, 0.16)}" />
    <rect x="98" y="336" width="114" height="18" rx="9" fill="${alpha(colors.textOnDominant, 0.1)}" />
    <rect x="98" y="370" width="104" height="46" rx="16" fill="${colors.accent}" />
    <circle cx="592" cy="124" r="42" fill="${alpha(colors.accent, 0.24)}" />
  `;
}

function cardsScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="40" y="40" width="640" height="440" rx="28" fill="${colors.dominant}" />
    <rect x="74" y="84" width="178" height="140" rx="24" fill="${colors.secondary}" />
    <rect x="272" y="84" width="178" height="140" rx="24" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="470" y="84" width="178" height="140" rx="24" fill="${colors.secondary}" />
    <rect x="74" y="244" width="178" height="188" rx="24" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="272" y="244" width="178" height="188" rx="24" fill="${colors.secondary}" />
    <rect x="470" y="244" width="178" height="188" rx="24" fill="${colors.accent}" />
    <rect x="102" y="114" width="82" height="10" rx="5" fill="${alpha(colors.textOnSecondary, 0.14)}" />
    <rect x="102" y="138" width="98" height="28" rx="12" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="302" y="272" width="98" height="10" rx="5" fill="${alpha(colors.textOnSecondary, 0.14)}" />
    <rect x="302" y="296" width="126" height="36" rx="16" fill="${alpha(colors.textOnSecondary, 0.1)}" />
  `;
}

function slideScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="38" y="38" width="644" height="444" rx="28" fill="${colors.dominant}" />
    <rect x="72" y="78" width="194" height="314" rx="30" fill="${colors.secondary}" />
    <rect x="294" y="78" width="348" height="94" rx="26" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="294" y="194" width="164" height="198" rx="26" fill="${colors.secondary}" />
    <rect x="478" y="194" width="164" height="198" rx="26" fill="${colors.accent}" />
    <rect x="90" y="102" width="110" height="14" rx="7" fill="${alpha(colors.textOnSecondary, 0.16)}" />
    <rect x="90" y="132" width="132" height="56" rx="18" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="90" y="208" width="98" height="44" rx="16" fill="${colors.accent}" />
  `;
}

function socialScene(input: PreviewInput) {
  const colors = buildPaletteRoleColors(input);
  return `
    <rect x="0" y="0" width="720" height="520" rx="40" fill="${colors.canvas}" />
    <rect x="102" y="42" width="516" height="436" rx="38" fill="${colors.dominant}" />
    <rect x="136" y="78" width="448" height="218" rx="32" fill="${colors.secondary}" />
    <rect x="136" y="322" width="226" height="122" rx="30" fill="${alpha(colors.textOnDominant, 0.08)}" />
    <rect x="386" y="322" width="198" height="122" rx="30" fill="${colors.accent}" />
    <circle cx="542" cy="144" r="66" fill="${alpha(colors.accent, 0.22)}" />
    <rect x="168" y="118" width="132" height="12" rx="6" fill="${alpha(colors.textOnSecondary, 0.14)}" />
    <rect x="168" y="146" width="190" height="52" rx="18" fill="${alpha(colors.textOnSecondary, 0.12)}" />
    <rect x="168" y="342" width="126" height="12" rx="6" fill="${alpha(colors.textOnDominant, 0.14)}" />
    <rect x="168" y="368" width="138" height="44" rx="16" fill="${colors.secondary}" />
  `;
}

export function buildPreviewSvg({ palette, roleSlots, scene, themeMode, visionMode }: PreviewInput) {
  const title = escapeAttribute(`${palette.name} preview`);
  const sceneMarkup: Record<PreviewScene, string> = {
    hero: heroScene({ palette, roleSlots, scene, themeMode, visionMode }),
    mobile: mobileScene({ palette, roleSlots, scene, themeMode, visionMode }),
    dashboard: dashboardScene({ palette, roleSlots, scene, themeMode, visionMode }),
    poster: posterScene({ palette, roleSlots, scene, themeMode, visionMode }),
    cards: cardsScene({ palette, roleSlots, scene, themeMode, visionMode }),
    slide: slideScene({ palette, roleSlots, scene, themeMode, visionMode }),
    social: socialScene({ palette, roleSlots, scene, themeMode, visionMode }),
  };

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 520" width="720" height="520" role="img" aria-label="${title}">
      <title>${title}</title>
      ${sceneMarkup[scene]}
    </svg>
  `.trim();
}
