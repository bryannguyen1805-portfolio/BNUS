'use client';

import React, { useState } from 'react';
import { Plus, RefreshCw, X } from 'lucide-react';
import { CURATED_FRAMES, GLIM_DEFAULT_CATEGORIES, type CuratedFrameStyle } from '@bnus/core';

interface LocketCameraModalProps {
  open: boolean;
  locale: 'vi' | 'en';
  facingMode: 'user' | 'environment';
  locketStyle: CuratedFrameStyle;
  selectedCategory: string;
  customCategories?: string[];
  locketCaption: string;
  locketError: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  fallbackCameraRef: React.RefObject<HTMLInputElement | null>;
  onFlipCamera: () => void;
  onClose: () => void;
  onSelectStyle: (style: CuratedFrameStyle) => void;
  onSelectCategory: (category: string) => void;
  onChangeCaption: (val: string) => void;
  onSnapNow: () => void;
}

export function LocketCameraModal({
  open,
  locale,
  facingMode,
  locketStyle,
  selectedCategory,
  customCategories = [],
  locketCaption,
  locketError,
  videoRef,
  fallbackCameraRef,
  onFlipCamera,
  onClose,
  onSelectStyle,
  onSelectCategory,
  onChangeCaption,
  onSnapNow,
}: LocketCameraModalProps) {
  const [addingCat, setAddingCat] = useState(false);
  const [customCatText, setCustomCatText] = useState('');

  if (!open) return null;

  const allCategoryChips = [
    ...GLIM_DEFAULT_CATEGORIES.map((c) => ({
      id: c.id,
      label: `${c.emoji} ${locale === 'vi' ? c.labelVi : c.labelEn}`,
    })),
    ...customCategories
      .filter((c) => !GLIM_DEFAULT_CATEGORIES.some((d) => d.id === c))
      .map((c) => ({ id: c, label: `📌 ${c}` })),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-md space-y-3 rounded-3xl border border-white/15 bg-[#0B1626] p-4 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-sm font-extrabold">
              {locale === 'vi' ? 'Glim · Khoảnh khắc hôm nay' : 'Glim · Today'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Flip Locket camera"
              onClick={onFlipCamera}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Close Locket camera"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CURATED_FRAMES.map((frame) => (
            <button
              key={frame.id}
              type="button"
              onClick={() => onSelectStyle(frame.id)}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                locketStyle === frame.id
                  ? 'bg-[#08C9E8] text-[#061526]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {locale === 'vi' ? frame.labelVi : frame.labelEn}
            </button>
          ))}
        </div>

        {/* Category Pin Selector */}
        <div className="space-y-1.5">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {allCategoryChips.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedCategory === cat.id
                    ? 'bg-amber-400 text-[#061526]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {cat.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setAddingCat((v) => !v)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              <Plus className="h-3 w-3" />
              {locale === 'vi' ? 'Thêm' : 'New'}
            </button>
          </div>
          {addingCat && (
            <div className="flex gap-1.5">
              <input
                type="text"
                maxLength={24}
                value={customCatText}
                onChange={(e) => setCustomCatText(e.target.value)}
                placeholder={locale === 'vi' ? 'Tên danh mục mới...' : 'New category...'}
                className="flex-1 rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-xs text-white placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => {
                  const trimmed = customCatText.trim();
                  if (trimmed) {
                    onSelectCategory(trimmed);
                    setCustomCatText('');
                    setAddingCat(false);
                  }
                }}
                className="cursor-pointer rounded-xl bg-amber-400 px-3 py-1 text-xs font-bold text-[#061526]"
              >
                OK
              </button>
            </div>
          )}
        </div>

        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-black">
          {locketError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
              <p className="text-xs text-amber-300">{locketError}</p>
              <button
                type="button"
                onClick={() => fallbackCameraRef.current?.click()}
                className="cursor-pointer rounded-full bg-[#08C9E8] px-4 py-2 text-xs font-extrabold text-[#061526]"
              >
                {locale === 'vi' ? 'Mở máy ảnh thiết bị' : 'Open Device Camera'}
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              <div className="absolute right-0 bottom-3 left-0 flex justify-center">
                <button
                  type="button"
                  aria-label={locale === 'vi' ? 'Chụp ngay' : 'Capture now'}
                  onClick={onSnapNow}
                  className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-4 border-white bg-white/25 p-1 shadow-xl backdrop-blur transition-transform active:scale-90"
                >
                  <span className="h-full w-full rounded-full bg-white" />
                </button>
              </div>
            </>
          )}
        </div>

        <input
          type="text"
          value={locketCaption}
          onChange={(e) => onChangeCaption(e.target.value)}
          placeholder={locale === 'vi' ? 'Nhắn 1 câu ngắn kèm ảnh...' : 'Add a quick note...'}
          className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-400"
        />
      </div>
    </div>
  );
}
