'use client';

import React from 'react';
import type { ChibiAppearance } from '@/providers/OurhomeProvider';
import {
  CHIBI_HAIR_COLORS,
  CHIBI_OUTFITS,
  CHIBI_SKIN_TONES,
} from './chibiCatalog';

interface ChibiAvatarArtProps {
  appearance: ChibiAppearance;
  mood?: string | null;
  size?: number;
  flipX?: boolean;
  className?: string;
}

const OUTLINE = '#4A3631';

export function ChibiAvatarArt({
  appearance,
  mood = 'happy',
  size = 132,
  flipX = false,
  className = '',
}: ChibiAvatarArtProps) {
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

  const moodBubble =
    mood === 'missing_you'
      ? '💗'
      : mood === 'need_hug'
        ? '🫂'
        : mood === 'excited'
          ? '✨'
          : mood === 'relaxed'
            ? '☕'
            : mood === 'focused'
              ? '💻'
              : '😊';

  return (
    <div
      className={`relative inline-flex select-none items-center justify-center ${
        isExcited ? 'animate-bounce' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Floating Mood Bubble */}
      <span
        aria-hidden="true"
        className="absolute top-0 right-1 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#4A3631]/15 bg-white/95 text-sm shadow-sm dark:bg-[#162742]"
      >
        {moodBubble}
      </span>

      <svg
        viewBox="0 0 140 150"
        width={size}
        height={size}
        fill="none"
        style={flipX ? { transform: 'scaleX(-1)' } : undefined}
        role="img"
        aria-label="BNUS Ourhome Chibi"
      >
        {/* Ground pastel shadow */}
        <ellipse cx="70" cy="139" rx="28" ry="6.5" fill="#4A3631" opacity="0.1" />

        {/* Back hair layer for long / wavy / bob */}
        {appearance.hairStyle === 'long_silky' && (
          <path
            d="M34 62 C30 88 32 114 40 122 L100 122 C108 114 110 88 106 62 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {appearance.hairStyle === 'bob_bangs' && (
          <path
            d="M36 60 C33 80 35 95 43 101 L97 101 C105 95 107 80 104 60 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}
        {appearance.hairStyle === 'curly_fluff' && (
          <g fill={hairFill} stroke={OUTLINE} strokeWidth="2.2">
            <circle cx="38" cy="70" r="14" />
            <circle cx="102" cy="70" r="14" />
            <circle cx="42" cy="88" r="11" />
            <circle cx="98" cy="88" r="11" />
          </g>
        )}
        {appearance.hairStyle === 'messy_bun' && (
          <circle
            cx="70"
            cy="24"
            r="14"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
          />
        )}

        {/* Legs & cozy socks */}
        <rect x="54" y="119" width="11" height="17" rx="5.5" fill={skin.hex} stroke={OUTLINE} strokeWidth="2.2" />
        <rect x="75" y="119" width="11" height="17" rx="5.5" fill={skin.hex} stroke={OUTLINE} strokeWidth="2.2" />
        <path d="M54 129 H65 V134 C65 137 54 137 54 134 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" />
        <path d="M75 129 H86 V134 C86 137 75 137 75 134 Z" fill="#FFFFFF" stroke={OUTLINE} strokeWidth="2" />

        {/* Torso / Outfit */}
        {appearance.outfit === 'dress_linen' ? (
          <path
            d="M49 90 L91 90 L98 123 C82 127 58 127 42 123 Z"
            fill={outfit.primary}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : (
          <>
            {/* Pants/shorts */}
            <path
              d="M50 112 H90 L88 124 H73 L70 118 L67 124 H52 Z"
              fill={outfit.secondary}
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Top */}
            <path
              d="M48 90 C48 86 92 86 92 90 L94 114 C78 117 62 117 46 114 Z"
              fill={outfit.primary}
              stroke={OUTLINE}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Outfit details */}
        {appearance.outfit === 'apron_chef' && (
          <path
            d="M57 93 H83 L85 117 H55 Z"
            fill="#FFFFFF"
            stroke={OUTLINE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {appearance.outfit === 'pijama_cloud' && (
          <g fill="#FFFFFF" opacity="0.85">
            <circle cx="60" cy="100" r="2.2" />
            <circle cx="79" cy="106" r="2.2" />
            <circle cx="66" cy="110" r="1.8" />
          </g>
        )}
        {appearance.outfit === 'cardigan_warm' && (
          <line x1="70" y1="90" x2="70" y2="115" stroke={OUTLINE} strokeWidth="2" />
        )}
        {appearance.outfit === 'pijama_stripe' && (
          <g stroke="#FFFFFF" strokeWidth="2" opacity="0.75">
            <line x1="57" y1="90" x2="57" y2="114" />
            <line x1="70" y1="90" x2="70" y2="114" />
            <line x1="83" y1="90" x2="83" y2="114" />
          </g>
        )}
        {appearance.outfit === 'shirt_casual' && (
          <g stroke={OUTLINE} strokeWidth="1.8" strokeLinejoin="round">
            <path d="M62 88 L70 96 L78 88" fill="#FFFFFF" />
            <line x1="70" y1="96" x2="70" y2="115" />
          </g>
        )}

        {/* Arms (dynamic by Mood) */}
        {isNeedHug ? (
          <>
            <path
              d="M48 93 C36 89 31 83 34 78"
              stroke={skin.hex}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M48 93 C36 89 31 83 34 78"
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M92 93 C104 89 109 83 106 78"
              stroke={skin.hex}
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path
              d="M92 93 C104 89 109 83 106 78"
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <path
              d="M49 93 C42 99 41 107 45 111"
              stroke={outfit.primary}
              strokeWidth="9.5"
              strokeLinecap="round"
            />
            <path
              d="M49 93 C42 99 41 107 45 111"
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="45" cy="111" r="4.2" fill={skin.hex} stroke={OUTLINE} strokeWidth="2" />
            <path
              d="M91 93 C98 99 99 107 95 111"
              stroke={outfit.primary}
              strokeWidth="9.5"
              strokeLinecap="round"
            />
            <path
              d="M91 93 C98 99 99 107 95 111"
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="95" cy="111" r="4.2" fill={skin.hex} stroke={OUTLINE} strokeWidth="2" />
          </>
        )}

        {/* Relaxed warm mug prop */}
        {isRelaxed && (
          <g>
            <rect x="89" y="102" width="12" height="11" rx="3" fill="#FFFDF7" stroke={OUTLINE} strokeWidth="2" />
            <path d="M101 105 C105 105 105 110 101 110" stroke={OUTLINE} strokeWidth="1.8" />
          </g>
        )}

        {/* Ears */}
        <circle cx="38" cy="64" r="6" fill={skin.hex} stroke={OUTLINE} strokeWidth="2.2" />
        <circle cx="102" cy="64" r="6" fill={skin.hex} stroke={OUTLINE} strokeWidth="2.2" />

        {/* Chibi Head */}
        <ellipse
          cx="70"
          cy="61"
          rx="32"
          ry="29"
          fill={skin.hex}
          stroke={OUTLINE}
          strokeWidth="2.5"
        />

        {/* Soft cheeks */}
        <ellipse cx="50" cy="69" rx="5.5" ry="3.2" fill="#FF8FA3" opacity={isNeedHug || isMissing ? 0.65 : 0.45} />
        <ellipse cx="90" cy="69" rx="5.5" ry="3.2" fill="#FF8FA3" opacity={isNeedHug || isMissing ? 0.65 : 0.45} />

        {/* Eyes (Mood-reactive) */}
        {isRelaxed ? (
          <>
            <path d="M50 61 Q55 64 60 61" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M80 61 Q85 64 90 61" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : isExcited || mood === 'happy' ? (
          <>
            <path d="M50 62 Q55 56 60 62" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
            <path d="M80 62 Q85 56 90 62" stroke={OUTLINE} strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="55" cy="61" r="4.2" fill={OUTLINE} />
            <circle cx="85" cy="61" r="4.2" fill={OUTLINE} />
            <circle cx="56.5" cy="59.4" r="1.4" fill="#FFFFFF" />
            <circle cx="86.5" cy="59.4" r="1.4" fill="#FFFFFF" />
          </>
        )}

        {/* Mouth */}
        {isNeedHug ? (
          <path d="M67 72 Q70 70 73 72" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
        ) : isFocused ? (
          <line x1="66" y1="71" x2="74" y2="71" stroke={OUTLINE} strokeWidth="2.2" strokeLinecap="round" />
        ) : (
          <path d="M65 70 Q70 75 75 70" stroke={OUTLINE} strokeWidth="2.3" strokeLinecap="round" />
        )}

        {/* Front Hair Styles */}
        {appearance.hairStyle === 'parted_waves' ? (
          <path
            d="M37 58 C36 35 55 28 70 28 C85 28 104 35 103 58 C97 47 85 41 72 44 C64 47 52 46 37 58 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : appearance.hairStyle === 'male_layer' ? (
          <path
            d="M36 59 C35 33 52 25 70 25 C88 25 105 33 104 59 C97 48 89 46 81 51 L75 43 L66 53 L58 45 L48 53 C43 49 40 54 36 59 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : appearance.hairStyle === 'curly_fluff' || appearance.hairStyle === 'male_curly' ? (
          <path
            d="M37 56 C35 34 52 26 70 26 C88 26 105 34 103 56 C94 46 84 50 76 45 C68 51 58 46 49 51 C44 50 40 53 37 56 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M37 58 C37 35 53 27 70 27 C87 27 103 35 103 58 C95 48 86 44 76 47 L71 40 L65 48 C55 45 45 49 37 58 Z"
            fill={hairFill}
            stroke={OUTLINE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        )}

        {/* Hair Highlight Arc */}
        <path
          d="M55 36 Q70 32 85 36"
          stroke={hairHighlight}
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Accessories */}
        {(appearance.accessory === 'glasses_round' || isFocused) && (
          <g stroke={OUTLINE} strokeWidth="2" fill="rgba(255,255,255,0.2)">
            <circle cx="55" cy="61" r="8.2" />
            <circle cx="85" cy="61" r="8.2" />
            <line x1="63.2" y1="61" x2="76.8" y2="61" />
          </g>
        )}
        {appearance.accessory === 'hairpin_star' && (
          <path
            d="M89 41 L91 45 L95 45.5 L92 48 L93 52 L89 50 L85 52 L86 48 L83 45.5 L87 45 Z"
            fill="#FDE047"
            stroke={OUTLINE}
            strokeWidth="1.5"
          />
        )}
        {appearance.accessory === 'headband_cat' && (
          <g fill="#FFB3C6" stroke={OUTLINE} strokeWidth="2" strokeLinejoin="round">
            <path d="M44 37 L49 23 L59 32 Z" />
            <path d="M96 37 L91 23 L81 32 Z" />
          </g>
        )}
        {appearance.accessory === 'blush_bandaid' && (
          <rect
            x="84"
            y="66"
            width="10"
            height="4.5"
            rx="2"
            transform="rotate(-12 84 66)"
            fill="#FDE68A"
            stroke={OUTLINE}
            strokeWidth="1.3"
          />
        )}
        {appearance.accessory === 'headphones' && (
          <g>
            <path d="M36 62 C36 29 104 29 104 62" stroke="#334155" strokeWidth="4" strokeLinecap="round" fill="none" />
            <rect x="31" y="55" width="9" height="16" rx="4.5" fill="#08C9E8" stroke={OUTLINE} strokeWidth="2" />
            <rect x="100" y="55" width="9" height="16" rx="4.5" fill="#08C9E8" stroke={OUTLINE} strokeWidth="2" />
          </g>
        )}
        {appearance.accessory === 'beanie' && (
          <g>
            <path
              d="M40 42 C42 22 98 22 100 42 Z"
              fill="#64748B"
              stroke={OUTLINE}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect x="38" y="38" width="64" height="9" rx="4.5" fill="#475569" stroke={OUTLINE} strokeWidth="2" />
          </g>
        )}
        {appearance.accessory === 'ribbon_bow' && (
          <g fill="#FF7FA3" stroke={OUTLINE} strokeWidth="1.6" strokeLinejoin="round">
            <path d="M88 42 L80 37 L82 46 Z" />
            <path d="M88 42 L97 38 L95 47 Z" />
            <circle cx="88.5" cy="42.5" r="2.5" fill="#FFE4EC" />
          </g>
        )}
      </svg>
    </div>
  );
}
