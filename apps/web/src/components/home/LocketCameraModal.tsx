'use client';

import React from 'react';
import { RefreshCw, X } from 'lucide-react';
import { CURATED_FRAMES, type CuratedFrameStyle } from '@bnus/core';

interface LocketCameraModalProps {
  open: boolean;
  locale: 'vi' | 'en';
  facingMode: 'user' | 'environment';
  locketStyle: CuratedFrameStyle;
  locketCaption: string;
  locketError: string | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  fallbackCameraRef: React.RefObject<HTMLInputElement | null>;
  onFlipCamera: () => void;
  onClose: () => void;
  onSelectStyle: (style: CuratedFrameStyle) => void;
  onChangeCaption: (val: string) => void;
  onSnapNow: () => void;
}

export function LocketCameraModal({
  open,
  locale,
  facingMode,
  locketStyle,
  locketCaption,
  locketError,
  videoRef,
  fallbackCameraRef,
  onFlipCamera,
  onClose,
  onSelectStyle,
  onChangeCaption,
  onSnapNow,
}: LocketCameraModalProps) {
  if (!open) return null;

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
              {locale === 'vi' ? 'BeGlim · Khoảnh khắc hôm nay' : 'BeGlim · Today'}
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
