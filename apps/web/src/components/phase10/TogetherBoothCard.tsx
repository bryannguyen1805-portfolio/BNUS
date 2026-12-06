'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  Download,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import {
  CURATED_FRAMES,
  computeSyncedCountdownSeconds,
  getTodayIsoInTimezone,
  type CuratedFrameStyle,
} from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePhase10 } from '@/providers/Phase10Provider';
import { useMemories } from '@/providers/MemoriesProvider';

async function composeDualCanvas(
  leftUrl: string,
  rightUrl: string | null,
  style: CuratedFrameStyle,
  footerLabel: string
): Promise<string> {
  const loadImg = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return leftUrl;

  // Frame background
  if (style === 'film') {
    ctx.fillStyle = '#0B1626';
  } else if (style === 'pastel') {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#E0F7FC');
    grad.addColorStop(0.5, '#F5F7FC');
    grad.addColorStop(1, '#FFE4EE');
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = '#FFFFFF';
  }
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const drawCropped = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    const sx = (img.width - sw) / 2;
    const sy = (img.height - sh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  };

  try {
    const leftImg = await loadImg(leftUrl);
    drawCropped(leftImg, 40, 40, 485, 520);
  } catch {
    // ignore load failure
  }

  if (rightUrl) {
    try {
      const rightImg = await loadImg(rightUrl);
      drawCropped(rightImg, 555, 40, 485, 520);
    } catch {
      // ignore load failure
    }
  } else {
    ctx.fillStyle = style === 'film' ? '#152C49' : '#EEF2F8';
    ctx.fillRect(555, 40, 485, 520);
    ctx.fillStyle = style === 'film' ? '#94A3B8' : '#64748B';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('bnus. Together Booth', 555 + 242, 305);
  }

  // Footer caption
  ctx.fillStyle = style === 'film' ? '#F8FAFC' : '#152C49';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('bnus.', 44, 626);

  ctx.fillStyle = style === 'film' ? '#08C9E8' : '#64748B';
  ctx.font = '600 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(footerLabel, 1036, 624);

  return canvas.toDataURL('image/jpeg', 0.92);
}

export function TogetherBoothCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const {
    boothCaptureAtMs,
    boothFrameStyle,
    myBoothPhoto,
    partnerBoothPhoto,
    setBoothFrameStyle,
    broadcastBoothCountdown,
    submitMyBoothPhoto,
    resetBoothPhotos,
  } = usePhase10();
  const { addMemory } = useMemories();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [countdown, setCountdown] = useState<number>(0);
  const [savedToast, setSavedToast] = useState(false);

  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const myName = user?.displayName ?? 'You';
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
  }, []);

  const startCamera = useCallback(async (mode: 'user' | 'environment') => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 960 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(mode);
      setCameraOpen(true);
    } catch {
      // ignore denied camera
    }
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen, facingMode]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const snapCurrentFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const minSide = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - minSide) / 2;
    const sy = (video.videoHeight - minSide) / 2;

    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, 720, 720);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopCamera();
    submitMyBoothPhoto(dataUrl);
  }, [facingMode, stopCamera, submitMyBoothPhoto]);

  // Synced 3-2-1 Countdown Ticker
  useEffect(() => {
    if (!boothCaptureAtMs) {
      setCountdown(0);
      return;
    }
    const tick = () => {
      const rem = computeSyncedCountdownSeconds(boothCaptureAtMs, Date.now());
      setCountdown(rem);
      if (rem === 0 && cameraOpen) {
        snapCurrentFrame();
      }
    };
    tick();
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [boothCaptureAtMs, cameraOpen, snapCurrentFrame]);

  async function handleDownloadPolaroid() {
    if (!myBoothPhoto) return;
    const merged = await composeDualCanvas(
      myBoothPhoto,
      partnerBoothPhoto,
      boothFrameStyle,
      `${myName} & ${partnerName} · ${formatDate(todayIso)}`
    );
    const a = document.createElement('a');
    a.href = merged;
    a.download = `bnus-together-booth-${todayIso}.jpg`;
    a.click();
  }

  async function handleSaveToMemories() {
    if (!myBoothPhoto) return;
    const merged = await composeDualCanvas(
      myBoothPhoto,
      partnerBoothPhoto,
      boothFrameStyle,
      `${myName} & ${partnerName} · ${formatDate(todayIso)}`
    );
    await addMemory({
      title: `Together Booth · ${formatDate(todayIso)}`,
      caption:
        locale === 'vi'
          ? `Ảnh chụp đôi từ xa của ${myName} & ${partnerName}.`
          : `Remote dual booth strip of ${myName} & ${partnerName}.`,
      takenAt: todayIso,
      visibility: 'shared',
      files: [{ name: `bnus-booth-${todayIso}.jpg`, type: 'image/jpeg', size: 320_000 }],
      previewUrls: [merged],
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  return (
    <Card className="space-y-4 border-[#08C9E8]/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#08C9E8] to-[#FF7FA3] text-white">
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              Together Booth
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Đếm ngược 3-2-1 chụp ảnh đôi đồng thời từ xa · Ghép Polaroid 1 chạm'
                : 'Synced 3-2-1 remote dual photobooth · 1-tap Polaroid strip'}
            </p>
          </div>
        </div>
        <Badge tone="rose">
          <Sparkles className="h-3 w-3" />
          Synced Shutter
        </Badge>
      </div>

      {/* Frame Picker */}
      <div className="flex flex-wrap gap-1.5">
        {CURATED_FRAMES.map((frame) => (
          <button
            key={frame.id}
            type="button"
            onClick={() => setBoothFrameStyle(frame.id)}
            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
              boothFrameStyle === frame.id
                ? 'border-[#075BEE] bg-[#075BEE] text-white dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            {locale === 'vi' ? frame.labelVi : frame.labelEn}
          </button>
        ))}
      </div>

      {/* Dual Booth Stage */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {/* Left: My Camera / Photo */}
        <div className="relative aspect-square overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
          {cameraOpen ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`}
              />
              {countdown > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
                  <span className="text-7xl font-extrabold text-white drop-shadow-lg">{countdown}</span>
                </div>
              )}
              <div className="absolute top-2 right-2 left-2 flex justify-between">
                <button
                  type="button"
                  aria-label="Close booth camera"
                  onClick={stopCamera}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Flip booth camera"
                  onClick={() => void startCamera(facingMode === 'user' ? 'environment' : 'user')}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="absolute right-3 bottom-3 left-3 flex justify-center">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => broadcastBoothCountdown(boothFrameStyle)}
                >
                  <Timer className="h-3.5 w-3.5" />
                  {locale === 'vi' ? 'Đếm ngược 3-2-1 & Chụp' : '3-2-1 Synced Snap'}
                </Button>
              </div>
            </>
          ) : myBoothPhoto ? (
            <img src={myBoothPhoto} alt={myName} className="h-full w-full object-cover" />
          ) : (
            <button
              type="button"
              onClick={() => void startCamera('user')}
              className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 p-4 text-center hover:bg-[#08C9E8]/8"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-white shadow-md">
                <Camera className="h-5 w-5" />
              </span>
              <span className="text-xs font-extrabold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Mở Camera Booth' : 'Open Booth Camera'}
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {locale === 'vi' ? 'Chụp cùng lúc với đối phương' : 'Snap together in real-time'}
              </span>
            </button>
          )}
        </div>

        {/* Right: Partner Live Photo */}
        <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-center">
          {partnerBoothPhoto ? (
            <img src={partnerBoothPhoto} alt={partnerName} className="h-full w-full object-cover" />
          ) : (
            <div className="space-y-1.5">
              <Sparkles className="mx-auto h-6 w-6 text-[#FF7FA3]" />
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {locale === 'vi' ? `Khung của ${partnerName}` : `${partnerName}’s Frame`}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {locale === 'vi'
                  ? 'Khi cả 2 cùng mở Together Booth, lệnh đếm ngược 3-2-1 sẽ tự đồng bộ trên cả 2 máy!'
                  : 'When both open Together Booth, the 3-2-1 countdown syncs across both devices!'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Actions after snap */}
      {myBoothPhoto && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" size="sm" onClick={() => void handleSaveToMemories()}>
            <BookmarkPlus className="h-3.5 w-3.5" />
            {savedToast
              ? locale === 'vi'
                ? 'Đã lưu vào Kỷ niệm!'
                : 'Saved to Memories!'
              : locale === 'vi'
                ? 'Lưu Polaroid vào Kỷ niệm'
                : 'Save Strip to Memories'}
          </Button>
          <Button variant="soft" size="sm" onClick={() => void handleDownloadPolaroid()}>
            <Download className="h-3.5 w-3.5" />
            {locale === 'vi' ? 'Tải ảnh Polaroid' : 'Download Strip'}
          </Button>
          <Button variant="ghost" size="sm" onClick={resetBoothPhotos}>
            <RotateCcw className="h-3.5 w-3.5" />
            {locale === 'vi' ? 'Chụp lại' : 'Reset'}
          </Button>
        </div>
      )}
    </Card>
  );
}
