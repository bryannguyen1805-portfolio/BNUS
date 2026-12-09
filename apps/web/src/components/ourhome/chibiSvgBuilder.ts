import type { ChibiAppearance } from '@/providers/OurhomeProvider';
import {
  CHIBI_HAIR_COLORS,
  CHIBI_OUTFITS,
  CHIBI_SKIN_TONES,
} from './chibiCatalog';

const OUTLINE = '#6E564B';

/**
 * Generates an Adorable-Home-proportioned hand-drawn pastel character SVG data URI
 * (slender 1:2.3 head-to-body ratio, fine 1.4px warm-brown linework, gentle eyes).
 */
export function buildChibiDataUri(
  appearance: ChibiAppearance,
  mood: string | null | undefined = 'happy'
): string {
  const skin =
    CHIBI_SKIN_TONES.find((s) => s.id === appearance.skinTone) ?? CHIBI_SKIN_TONES[1];
  const hairColorObj =
    CHIBI_HAIR_COLORS.find((c) => c.id === appearance.hairColor) ?? CHIBI_HAIR_COLORS[0];
  const outfit =
    CHIBI_OUTFITS.find((o) => o.id === appearance.outfit) ?? CHIBI_OUTFITS[0];

  const hairFill = hairColorObj.hex;
  const hairHighlight = hairColorObj.highlight;
  const isNeedHug = mood === 'need_hug';
  const isRelaxed = mood === 'relaxed';
  const isExcited = mood === 'excited';
  const isMissing = mood === 'missing_you';
  const isFocused = mood === 'focused';

  // Back hair layer (refined for slender head centered at 70, 56)
  const backHair =
    appearance.hairStyle === 'long_silky'
      ? `<path d="M46 54 C42 84 42 118 48 134 C58 138 82 138 92 134 C98 118 98 84 94 54 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/>`
      : appearance.hairStyle === 'bob_bangs'
        ? `<path d="M46 52 C43 72 44 88 51 95 L89 95 C96 88 97 72 94 52 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/>`
        : appearance.hairStyle === 'curly_fluff'
          ? `<g fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.4"><circle cx="48" cy="64" r="10"/><circle cx="92" cy="64" r="10"/><circle cx="49" cy="80" r="9"/><circle cx="91" cy="80" r="9"/></g>`
          : appearance.hairStyle === 'messy_bun'
            ? `<circle cx="70" cy="28" r="10.5" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.4"/>`
            : '';

  // Legs & house slippers (slender legs y: 132..182)
  const legs = `
    <path d="M58 132 L57 174 C57 177 66 177 66 174 L67 132 Z" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.4"/>
    <path d="M73 132 L74 174 C74 177 83 177 83 174 L82 132 Z" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.4"/>
    <path d="M55 173 C55 169 67 169 67 174 L67 180 C67 183 54 183 54 179 Z" fill="#FFFDF8" stroke="${OUTLINE}" stroke-width="1.4"/>
    <path d="M73 174 C73 169 85 169 85 173 L86 179 C86 183 73 183 73 180 Z" fill="#FFFDF8" stroke="${OUTLINE}" stroke-width="1.4"/>
  `;

  // Torso & outfit (slender proportions y: 84..148)
  const outfitBase =
    appearance.outfit === 'dress_linen'
      ? `<path d="M54 88 C58 84 82 84 86 88 L96 146 C80 151 60 151 44 146 Z" fill="${outfit.primary}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>`
      : `
        <path d="M54 122 L86 122 L85 154 C85 157 74 157 73 153 L70 138 L67 153 C66 157 55 157 55 154 Z" fill="${outfit.secondary}" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M53 88 C57 84 83 84 87 88 L90 126 C78 129 62 129 50 126 Z" fill="${outfit.primary}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>
      `;

  const outfitDetail =
    appearance.outfit === 'apron_chef'
      ? `<path d="M59 92 H81 L83 132 H57 Z" fill="#FFFDF9" stroke="${OUTLINE}" stroke-width="1.3" stroke-linejoin="round"/>`
      : appearance.outfit === 'pijama_cloud'
        ? `<g fill="#FFFFFF" opacity="0.82"><circle cx="62" cy="102" r="2"/><circle cx="77" cy="111" r="2.2"/><circle cx="65" cy="118" r="1.6"/></g>`
        : appearance.outfit === 'cardigan_warm'
          ? `<line x1="70" y1="87" x2="70" y2="127" stroke="${OUTLINE}" stroke-width="1.3"/><rect x="55" y="110" width="8" height="8" rx="2" fill="none" stroke="${OUTLINE}" stroke-width="1.1"/><rect x="77" y="110" width="8" height="8" rx="2" fill="none" stroke="${OUTLINE}" stroke-width="1.1"/>`
          : appearance.outfit === 'pijama_stripe'
            ? `<g stroke="#FFFFFF" stroke-width="1.5" opacity="0.72"><line x1="60" y1="88" x2="59" y2="126"/><line x1="70" y1="87" x2="70" y2="127"/><line x1="80" y1="88" x2="81" y2="126"/></g>`
            : appearance.outfit === 'shirt_casual'
              ? `<g stroke="${OUTLINE}" stroke-width="1.25" stroke-linejoin="round"><path d="M64 85 L70 93 L76 85" fill="#FFFFFF"/><line x1="70" y1="93" x2="70" y2="127"/></g>`
              : appearance.outfit === 'hoodie_cozy'
                ? `<path d="M62 86 Q70 92 78 86" stroke="${OUTLINE}" stroke-width="1.3" fill="none"/><line x1="66" y1="89" x2="65" y2="101" stroke="#FFFDF9" stroke-width="1.4" stroke-linecap="round"/><line x1="74" y1="89" x2="75" y2="101" stroke="#FFFDF9" stroke-width="1.4" stroke-linecap="round"/>`
                : '';

  // Slender arms
  const arms = isNeedHug
    ? `
      <path d="M53 91 C43 87 38 80 41 75" stroke="${skin.hex}" stroke-width="6.2" stroke-linecap="round"/>
      <path d="M53 91 C43 87 38 80 41 75" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M87 91 C97 87 102 80 99 75" stroke="${skin.hex}" stroke-width="6.2" stroke-linecap="round"/>
      <path d="M87 91 C97 87 102 80 99 75" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
    `
    : `
      <path d="M53 90 C46 99 45 113 48 122" stroke="${outfit.primary}" stroke-width="7.2" stroke-linecap="round"/>
      <path d="M53 90 C46 99 45 113 48 122" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="48" cy="123" r="3.2" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.3"/>
      <path d="M87 90 C94 99 95 113 92 122" stroke="${outfit.primary}" stroke-width="7.2" stroke-linecap="round"/>
      <path d="M87 90 C94 99 95 113 92 122" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="92" cy="123" r="3.2" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.3"/>
    `;

  const mug = isRelaxed
    ? `<g><rect x="87" y="114" width="10" height="10" rx="2.5" fill="#FFFDF8" stroke="${OUTLINE}" stroke-width="1.3"/><path d="M97 117 C100 117 100 121 97 121" stroke="${OUTLINE}" stroke-width="1.2"/></g>`
    : '';

  // Gentle Adorable Home eyes (small, soft, wide-set)
  const eyes = isRelaxed
    ? `<path d="M56 57 Q59.5 59.5 63 57" stroke="${OUTLINE}" stroke-width="1.5" stroke-linecap="round"/><path d="M77 57 Q80.5 59.5 84 57" stroke="${OUTLINE}" stroke-width="1.5" stroke-linecap="round"/>`
    : isExcited || mood === 'happy'
      ? `<path d="M56 58 Q59.5 54 63 58" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/><path d="M77 58 Q80.5 54 84 58" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<circle cx="59.5" cy="57" r="2.2" fill="${OUTLINE}"/><circle cx="80.5" cy="57" r="2.2" fill="${OUTLINE}"/>`;

  const mouth = isNeedHug
    ? `<path d="M68 65 Q70 63.5 72 65" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>`
    : isFocused
      ? `<line x1="67.5" y1="64.5" x2="72.5" y2="64.5" stroke="${OUTLINE}" stroke-width="1.4" stroke-linecap="round"/>`
      : `<path d="M67 63.5 Q70 66.5 73 63.5" stroke="${OUTLINE}" stroke-width="1.45" stroke-linecap="round"/>`;

  const frontHair =
    appearance.hairStyle === 'parted_waves'
      ? `<path d="M47 54 C46 37 59 32 70 32 C81 32 94 37 93 54 C88 45 80 41 72 44 C66 47 57 46 47 54 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>`
      : appearance.hairStyle === 'male_layer'
        ? `<path d="M46 55 C46 36 58 30 70 30 C82 30 94 36 94 55 C89 46 83 45 78 49 L73 42 L67 50 L62 44 L55 50 C51 47 49 51 46 55 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>`
        : appearance.hairStyle === 'curly_fluff' || appearance.hairStyle === 'male_curly'
          ? `<path d="M47 53 C45 36 57 30 70 30 C83 30 95 36 93 53 C87 45 80 48 74 44 C69 49 62 45 55 49 C51 48 49 51 47 53 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>`
          : `<path d="M47 54 C47 36 58 31 70 31 C82 31 93 36 93 54 C87 46 81 43 74 46 L70 40 L66 46 C59 43 53 47 47 54 Z" fill="${hairFill}" stroke="${OUTLINE}" stroke-width="1.45" stroke-linejoin="round"/>`;

  let acc = '';
  if (appearance.accessory === 'glasses_round' || isFocused) {
    acc += `<g stroke="${OUTLINE}" stroke-width="1.35" fill="rgba(255,255,255,0.18)"><circle cx="59.5" cy="57" r="5.6"/><circle cx="80.5" cy="57" r="5.6"/><line x1="65.1" y1="57" x2="74.9" y2="57"/></g>`;
  }
  if (appearance.accessory === 'hairpin_star') {
    acc += `<path d="M84 41 L85.3 43.8 L88.3 44.1 L86 46 L86.8 49 L84 47.4 L81.2 49 L82 46 L79.7 44.1 L82.7 43.8 Z" fill="#FDE047" stroke="${OUTLINE}" stroke-width="1.1"/>`;
  }
  if (appearance.accessory === 'headband_cat') {
    acc += `<g fill="#FFB3C6" stroke="${OUTLINE}" stroke-width="1.35" stroke-linejoin="round"><path d="M51 39 L55 28 L62 35 Z"/><path d="M89 39 L85 28 L78 35 Z"/></g>`;
  }
  if (appearance.accessory === 'blush_bandaid') {
    acc += `<rect x="79" y="60" width="7.5" height="3.2" rx="1.5" transform="rotate(-10 79 60)" fill="#FDE68A" stroke="${OUTLINE}" stroke-width="1"/>`;
  }
  if (appearance.accessory === 'headphones') {
    acc += `<g><path d="M46 57 C46 33 94 33 94 57" stroke="#475569" stroke-width="2.6" stroke-linecap="round" fill="none"/><rect x="43" y="52" width="5.5" height="11" rx="2.7" fill="#08C9E8" stroke="${OUTLINE}" stroke-width="1.3"/><rect x="91.5" y="52" width="5.5" height="11" rx="2.7" fill="#08C9E8" stroke="${OUTLINE}" stroke-width="1.3"/></g>`;
  }
  if (appearance.accessory === 'beanie') {
    acc += `<g><path d="M49 42 C51 27 89 27 91 42 Z" fill="#94A3B8" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/><rect x="48" y="39" width="44" height="6.5" rx="3" fill="#64748B" stroke="${OUTLINE}" stroke-width="1.3"/></g>`;
  }
  if (appearance.accessory === 'ribbon_bow') {
    acc += `<g fill="#FF8FA3" stroke="${OUTLINE}" stroke-width="1.2" stroke-linejoin="round"><path d="M83 41 L77 37.5 L78.5 44 Z"/><path d="M83 41 L89.5 38 L88 44.5 Z"/><circle cx="83" cy="41.2" r="1.8" fill="#FFE4EC"/></g>`;
  }

  const blushOpacity = isNeedHug || isMissing ? '0.52' : '0.32';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 205" width="280" height="410" fill="none">
    <ellipse cx="70" cy="184" rx="20" ry="4.8" fill="#6E564B" opacity="0.1"/>
    ${backHair}
    ${legs}
    ${outfitBase}
    ${outfitDetail}
    ${arms}
    ${mug}
    <rect x="65.5" y="75" width="9" height="11" rx="4" fill="${skin.shade}" stroke="${OUTLINE}" stroke-width="1.2"/>
    <circle cx="48" cy="59" r="4" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.35"/>
    <circle cx="92" cy="59" r="4" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.35"/>
    <ellipse cx="70" cy="56" rx="21.5" ry="20.5" fill="${skin.hex}" stroke="${OUTLINE}" stroke-width="1.45"/>
    <ellipse cx="55.5" cy="61.5" rx="3.8" ry="2.2" fill="#FF8FA3" opacity="${blushOpacity}"/>
    <ellipse cx="84.5" cy="61.5" rx="3.8" ry="2.2" fill="#FF8FA3" opacity="${blushOpacity}"/>
    ${eyes}
    ${mouth}
    ${frontHair}
    <path d="M60 38 Q70 35.5 80 38" stroke="${hairHighlight}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
    ${acc}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
