'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Camera,
  Heart,
  Pin,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { CURATED_FRAMES, GLIM_DEFAULT_CATEGORIES, type CuratedFrameStyle } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { DriveAwareImage } from '@/components/ui/DriveAwareImage';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';
import { useMemories } from '@/providers/MemoriesProvider';
import { GlimPinboardModal } from './GlimPinboardModal';

function frameWrapperClass(style: CuratedFrameStyle): string {
  switch (style) {
    case 'polaroid':
      return 'bg-white p-2 pb-5 shadow-md border border-slate-200 dark:bg-slate-100 text-[#152C49]';
    case 'film':
      return 'bg-[#0B1626] p-2 pb-5 border-2 border-slate-700 text-slate-200';
    case 'pastel':
      return 'bg-gradient-to-br from-[#08C9E8]/25 via-[#F5F7FC] to-[#FF7FA3]/25 p-2.5 border border-[#FF7FA3]/30';
    case 'minimal':
    default:
      return 'bg-[var(--bg-subtle)] p-1.5 border border-[var(--border-subtle)]';
  }
}

export function TodaysFrameCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const {
    todayIso,
    myFrame,
    partnerFrame,
    glimBoard,
    uploadTodayFrame,
    updateMyFrameStyle,
    reactToPartnerFrame,
    markFrameSavedToMemory,
  } = useRituals();
  const { addMemory } = useMemories();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedStyle, setSelectedStyle] = useState<CuratedFrameStyle>(
    myFrame?.frameStyle ?? 'polaroid'
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('Đời thường');
  const [pinboardOpen, setPinboardOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [shutterFlash, setShutterFlash] = useState(false);

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      setCameraError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        // Fallback strictly to native camera capture (no gallery)
        fallbackCameraInputRef.current?.click();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1080 }, height: { ideal: 1080 } },
          audio: false,
        });
        streamRef.current = stream;
        setFacingMode(mode);
        setCameraOpen(true);
      } catch {
        setCameraError(
          locale === 'vi'
            ? 'Chưa có quyền Camera trực tiếp — bạn có thể bấm nút bên dưới để mở máy ảnh.'
            : 'Camera permission denied — tap below to open your device camera.'
        );
      }
    },
    [locale]
  );

  // Attach MediaStream to <video> whenever cameraOpen turns true
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen, facingMode]);

  // Always release camera hardware on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  function handleSnapLivePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const canvas = document.createElement('canvas');
    const maxDim = 900;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setShutterFlash(true);
    setTimeout(() => setShutterFlash(false), 180);

    stopCamera();
    void uploadTodayFrame({
      imageUrl: dataUrl,
      frameStyle: selectedStyle,
      caption,
      category: selectedCategory,
    });
    setCaption('');
  }

  function handleFallbackCameraCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void uploadTodayFrame({
          imageUrl: reader.result,
          frameStyle: selectedStyle,
          caption,
          category: selectedCategory,
        });
        setCaption('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleStylePick(style: CuratedFrameStyle) {
    setSelectedStyle(style);
    if (myFrame) {
      updateMyFrameStyle(style);
    }
  }

  function handleSaveToMemories(whose: 'me' | 'partner') {
    const entry = whose === 'me' ? myFrame : partnerFrame;
    if (!entry || entry.savedToMemory) return;
    void addMemory({
      title:
        locale === 'vi'
          ? `Khoảnh khắc ngày ${formatDate(todayIso)}`
          : `Today's Frame · ${formatDate(todayIso)}`,
      caption:
        entry.caption ||
        (locale === 'vi'
          ? 'Chụp trực tiếp từ Today’s Frame trên bnus.'
          : 'Captured live via Today’s Frame on bnus.'),
      takenAt: todayIso,
      visibility: 'shared',
      files: [
        {
          name: `bnus-live-${todayIso}.jpg`,
          type: 'image/jpeg',
          size: 240_000,
        },
      ],
      previewUrls: [entry.imageUrl],
    });
    markFrameSavedToMemory(whose);
  }

  const activeFrameStyle = myFrame?.frameStyle ?? selectedStyle;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF7FA3]/15 text-[#FF7FA3]">
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Glim · Hôm nay' : 'Glim · Today'}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                LIVE CAM
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Chụp trực tiếp khoảnh khắc hiện tại & ghim lên Bảng Ghim Glim'
                : 'Live moment capture · Pin to your Glim Board by date & category'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPinboardOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-800 transition hover:bg-amber-500/25 dark:text-amber-300"
          >
            <Pin className="h-3.5 w-3.5" />
            <span>
              {locale === 'vi' ? `Bảng Ghim (${glimBoard.length})` : `Board (${glimBoard.length})`}
            </span>
          </button>
          <Badge tone="cyan">{formatDate(todayIso)}</Badge>
        </div>
      </div>

      {/* Category Pin Selector */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {GLIM_DEFAULT_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                active
                  ? 'bg-amber-400 text-[#3B2818] shadow-2xs'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-amber-400/20'
              }`}
            >
              {cat.emoji} {locale === 'vi' ? cat.labelVi : cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Live Curated Frame Style Picker (wraps live viewfinder immediately) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CURATED_FRAMES.map((frame) => {
          const active = activeFrameStyle === frame.id;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => handleStylePick(frame.id)}
              className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                active
                  ? 'border-[#075BEE] bg-[#075BEE] text-white dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
              }`}
            >
              {locale === 'vi' ? frame.labelVi : frame.labelEn}
            </button>
          );
        })}
      </div>

      {/* Side-by-side 2-photo Locket-style Live Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {/* My Live Camera / Captured Frame */}
        <div className={`rounded-2xl transition-all ${frameWrapperClass(activeFrameStyle)}`}>
          {cameraOpen ? (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
                />

                {shutterFlash && (
                  <div className="pointer-events-none absolute inset-0 bg-white/85" />
                )}

                {/* Top Controls: Close & Flip Camera */}
                <div className="absolute top-2 right-2 left-2 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Close camera"
                    onClick={stopCamera}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Flip camera"
                    onClick={() => void startCamera(facingMode === 'user' ? 'environment' : 'user')}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Big 1-Tap Locket Shutter Button */}
                <div className="absolute right-0 bottom-2.5 left-0 flex justify-center">
                  <button
                    type="button"
                    aria-label={locale === 'vi' ? 'Chụp ngay' : 'Capture now'}
                    onClick={handleSnapLivePhoto}
                    className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-[3.5px] border-white bg-white/25 p-1 shadow-lg backdrop-blur transition-transform active:scale-90"
                  >
                    <span className="h-full w-full rounded-full bg-white" />
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={locale === 'vi' ? 'Thêm lời nhắn ngắn trước khi chụp...' : 'Add a quick note before snapping...'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]"
              />
            </div>
          ) : myFrame ? (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-900/10">
                <DriveAwareImage
                  src={myFrame.imageUrl}
                  alt={myName}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur">
                  LIVE · {new Date(myFrame.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
                {myFrame.frameStyle === 'film' && (
                  <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-amber-300">
                    BNUS 35MM · {todayIso.slice(5)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{myName}</p>
                  {myFrame.caption && <p className="truncate text-[11px] opacity-80">{myFrame.caption}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSaveToMemories('me')}
                    disabled={myFrame.savedToMemory}
                    title={locale === 'vi' ? 'Lưu vào Album Kỷ niệm' : 'Save to Memories'}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#08C9E8]/15 px-2 py-1 text-[10px] font-bold text-[#075BEE] disabled:opacity-60 dark:text-[#08C9E8]"
                  >
                    {myFrame.savedToMemory ? (
                      <>
                        <BookmarkCheck className="h-3 w-3" />
                        {locale === 'vi' ? 'Đã lưu' : 'Saved'}
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3 w-3" />
                        {locale === 'vi' ? 'Lưu' : 'Save'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void startCamera(facingMode)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#FF7FA3]/15 px-2 py-1 text-[10px] font-bold text-[#FF7FA3]"
                  >
                    <Camera className="h-3 w-3" />
                    {locale === 'vi' ? 'Chụp lại' : 'Retake'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void startCamera('user')}
              className="group flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#08C9E8]/50 bg-[var(--bg-surface)]/80 p-4 text-center transition-all hover:border-[#075BEE] hover:bg-[#08C9E8]/8"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-white shadow-md transition-transform group-hover:scale-105">
                <Camera className="h-6 w-6" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  {locale === 'vi' ? 'Chạm để mở Camera ngay' : 'Tap to open Live Camera'}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {locale === 'vi' ? 'Chỉ chụp khoảnh khắc thật lúc này' : 'Capture this real moment only'}
                </p>
              </div>
              {cameraError && (
                <span className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  {cameraError}
                </span>
              )}
            </button>
          )}

          {/* Strictly camera-only fallback (capture="environment") — NO gallery */}
          <input
            ref={fallbackCameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFallbackCameraCapture}
            className="hidden"
          />
        </div>

        {/* Partner Frame */}
        <div
          className={`rounded-2xl transition-all ${frameWrapperClass(partnerFrame?.frameStyle ?? 'minimal')}`}
        >
          {partnerFrame ? (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-900/10">
                <DriveAwareImage
                  src={partnerFrame.imageUrl}
                  alt={partnerName}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-bold text-white backdrop-blur">
                  LIVE · {new Date(partnerFrame.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{partnerName}</p>
                  {partnerFrame.caption && (
                    <p className="truncate text-[11px] opacity-80">{partnerFrame.caption}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => reactToPartnerFrame('heart')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                      partnerFrame.reaction === 'heart'
                        ? 'bg-[#FF7FA3] text-white'
                        : 'bg-[#FF7FA3]/15 text-[#FF7FA3]'
                    }`}
                  >
                    <Heart className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveToMemories('partner')}
                    disabled={partnerFrame.savedToMemory}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#08C9E8]/15 px-2 py-1 text-[10px] font-bold text-[#075BEE] disabled:opacity-60 dark:text-[#08C9E8]"
                  >
                    {partnerFrame.savedToMemory ? (
                      <BookmarkCheck className="h-3 w-3" />
                    ) : (
                      <BookmarkPlus className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 p-4 text-center">
              <Sparkles className="h-5 w-5 text-[#FF7FA3]" />
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {locale === 'vi'
                  ? `Đang chờ khoảnh khắc của ${partnerName}`
                  : `Waiting for ${partnerName}’s live snap`}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {locale === 'vi'
                  ? 'Khi đối phương chụp, ảnh sẽ hiện cạnh bạn ngay lập tức.'
                  : 'Appears side-by-side automatically as soon as they snap.'}
              </p>
            </div>
          )}
        </div>
      </div>

      <GlimPinboardModal
        open={pinboardOpen}
        items={glimBoard}
        onClose={() => setPinboardOpen(false)}
      />
    </Card>
  );
}
