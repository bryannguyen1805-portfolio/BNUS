'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { AlbumPhoto } from '@/providers/MemoriesProvider';

interface MemoryLightboxProps {
  photo: AlbumPhoto | null;
  index: number | null;
  total: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function MemoryLightbox({
  photo,
  index,
  total,
  onClose,
  onPrev,
  onNext,
}: MemoryLightboxProps) {
  if (!photo || index === null) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <Card elevated onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl overflow-hidden p-0">
        <div
          className="relative flex h-80 items-center justify-between bg-cover bg-center p-4 sm:h-[440px]"
          style={{
            backgroundImage: photo.previewUrl ? `url(${photo.previewUrl})` : photo.fallbackGradient,
          }}
        >
          <button
            type="button"
            aria-label="Previous photo"
            disabled={index === 0}
            onClick={onPrev}
            className="cursor-pointer rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={onClose}
            className="absolute top-4 right-4 cursor-pointer rounded-full bg-black/50 p-2 text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            disabled={index >= total - 1}
            onClick={onNext}
            className="cursor-pointer rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-1.5 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-bold text-[var(--text-primary)]">{photo.caption}</p>
            <Badge tone="emerald">{photo.sizeLabel}</Badge>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {photo.takenAt} · {photo.authorName} · {photo.filename} ({index + 1}/{total})
          </p>
        </div>
      </Card>
    </div>
  );
}
