'use client';

import React, { useMemo } from 'react';
import type { ChibiAppearance } from '@/providers/OurhomeProvider';
import { buildChibiDataUri } from './chibiSvgBuilder';

interface ChibiAvatarArtProps {
  appearance: ChibiAppearance;
  mood?: string | null;
  size?: number;
  flipX?: boolean;
  className?: string;
}

export function ChibiAvatarArt({
  appearance,
  mood = 'happy',
  size = 148,
  flipX = false,
  className = '',
}: ChibiAvatarArtProps) {
  const dataUri = useMemo(() => buildChibiDataUri(appearance, mood), [appearance, mood]);
  const isExcited = mood === 'excited';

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
      style={{ width: size, height: Math.round(size * 1.12) }}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 right-2 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-[#6E564B]/20 bg-white/95 text-sm shadow-sm dark:bg-[#162742]"
      >
        {moodBubble}
      </span>
      <img
        src={dataUri}
        alt="BNUS Ourhome Character"
        draggable={false}
        className="h-full w-full object-contain"
        style={flipX ? { transform: 'scaleX(-1)' } : undefined}
      />
    </div>
  );
}
