'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Download,
  Heart,
  ImagePlus,
  Images,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  X,
  Zap,
  ZapOff,
} from 'lucide-react';
import { FILM_PRESETS, getFilmPresetById, type FilmPreset } from '@/lib/film/filmPresets';
import { createFilmRenderer, renderFilmCaptureDataUrl, type FilmRenderer } from '@/lib/film/filmShader';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useI18n } from '@/providers/LocaleProvider';
import { useMemories } from '@/providers/MemoriesProvider';
import { useRituals } from '@/providers/RitualsProvider';

type AspectOption = '3:4' | '1:1' | '16:9';

const ASPECT_DIMENSIONS: Record<AspectOption, { w: number; h: number; css: string }> = {
  '3:4': { w: 1080, h: 1440, css: 'aspect-[3/4]' },
  '1:1': { w: 1200, h: 1200, css: 'aspect-square' },
  '16:9': { w: 1440, h: 810, css: 'aspect-video' },
};

export interface FilmStudioModalProps {
  open: boolean;
  onClose: () => void;
}

export function FilmStudioModal({ open, onClose }: FilmStudioModalProps) {
  const { partner } = useAuth();
  const { locale } = useI18n();
  const { myFavoriteFilmId, partnerFavoriteFilmId, setMyFavoriteFilm } = useCoupleData();
  const { uploadTodayFrame } = useRituals();
  const { addMemory } = useMemories();

  const [sourceMode, setSourceMode] = useState<'camera' | 'library'>('camera');
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [aspect, setAspect] = useState<AspectOption>('3:4');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    () => partnerFavoriteFilmId ?? FILM_PRESETS[0].id
  );
  const [strength, setStrength] = useState<number>(100);
  const [grainEnabled, setGrainEnabled] = useState<boolean>(true);
  const [dateStamp, setDateStamp] = useState<boolean>(true);
  const [flashEnabled, setFlashEnabled] = useState<boolean>(false);
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [screenFlashActive, setScreenFlashActive] = useState<boolean>(false);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [libraryImage, setLibraryImage] = useState<HTMLImageElement | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState<string>('');
  const [savingTarget, setSavingTarget] = useState<'frame' | 'memory' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rendererRef = useRef<FilmRenderer | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Sync default selection to partner's favorite film when first loaded
  useEffect(() => {
    if (open && partnerFavoriteFilmId) {
      setSelectedPresetId(partnerFavoriteFilmId);
    }
  }, [open, partnerFavoriteFilmId]);

  const orderedPresets = useMemo<FilmPreset[]>(() => {
    if (!partnerFavoriteFilmId) return FILM_PRESETS;
    const fav = FILM_PRESETS.find((p) => p.id === partnerFavoriteFilmId);
    if (!fav) return FILM_PRESETS;
    return [fav, ...FILM_PRESETS.filter((p) => p.id !== partnerFavoriteFilmId)];
  }, [partnerFavoriteFilmId]);

  const activePreset = useMemo(() => getFilmPresetById(selectedPresetId), [selectedPresetId]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setTorchSupported(false);
    setCameraReady(false);
  }, []);

  const syncTorch = useCallback(async (stream: MediaStream | null, enabled: boolean) => {
    const track = stream?.getVideoTracks()?.[0];
    if (!track) {
      setTorchSupported(false);
      return false;
    }
    const caps = (track.getCapabilities?.() ?? {}) as { torch?: boolean };
    const hasTorch = Boolean(caps.torch);
    setTorchSupported(hasTorch);
    if (!hasTorch) return false;
    try {
      await track.applyConstraints({
        advanced: [{ torch: enabled } as MediaTrackConstraintSet],
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const startCamera = useCallback(
    async (facing: 'user' | 'environment') => {
      stopCamera();
      setCameraError(null);
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          locale === 'vi'
            ? 'Trình duyệt chưa hỗ trợ camera trực tiếp. Bạn có thể chọn ảnh từ thư viện.'
            : 'Live camera is unavailable here. You can still edit photos from your library.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 1600 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
          void syncTorch(stream, flashEnabled);
        }
      } catch {
        setCameraError(
          locale === 'vi'
            ? 'Chưa cấp quyền Camera. Hãy cho phép quyền hoặc chuyển sang chọn ảnh từ thư viện.'
            : 'Camera permission denied. Allow access or switch to Photo Library.'
        );
      }
    },
    [locale, stopCamera, syncTorch, flashEnabled]
  );

  // Sync hardware torch when user toggles Flash on supported Android rear camera
  useEffect(() => {
    if (!open || sourceMode !== 'camera' || !cameraReady) return;
    void syncTorch(streamRef.current, flashEnabled);
  }, [open, sourceMode, cameraReady, flashEnabled, syncTorch]);

  // Manage camera lifecycle
  useEffect(() => {
    if (!open || sourceMode !== 'camera' || capturedUrl) {
      stopCamera();
      return;
    }
    void startCamera(facingMode);
    return () => {
      stopCamera();
    };
  }, [open, sourceMode, facingMode, capturedUrl, startCamera, stopCamera]);

  // Manage WebGL render loop for live camera & library image preview
  useEffect(() => {
    if (!open || capturedUrl) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const dims = ASPECT_DIMENSIONS[aspect];
    // Preview resolution balanced for 60fps on mobile
    canvas.width = Math.round(dims.w / 2);
    canvas.height = Math.round(dims.h / 2);

    if (!rendererRef.current) {
      rendererRef.current = createFilmRenderer(canvas);
    }

    let cancelled = false;
    const drawFrame = () => {
      if (cancelled) return;
      const renderer = rendererRef.current;
      const timeSec = (Date.now() - startTimeRef.current) / 1000;

      if (renderer) {
        if (sourceMode === 'camera') {
          const video = videoRef.current;
          if (video && video.readyState >= 2 && video.videoWidth > 0) {
            renderer.render(video, video.videoWidth, video.videoHeight, {
              preset: activePreset,
              strength: strength / 100,
              grainEnabled,
              mirror: facingMode === 'user',
              timeSec,
            });
          }
        } else if (libraryImage && libraryImage.naturalWidth > 0) {
          renderer.render(libraryImage, libraryImage.naturalWidth, libraryImage.naturalHeight, {
            preset: activePreset,
            strength: strength / 100,
            grainEnabled,
            mirror: false,
            timeSec,
          });
        }
      }
      rafRef.current = requestAnimationFrame(drawFrame);
    };

    rafRef.current = requestAnimationFrame(drawFrame);
    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [open, capturedUrl, aspect, sourceMode, activePreset, strength, grainEnabled, facingMode, libraryImage, cameraReady]);

  // Cleanup WebGL renderer on unmount
  useEffect(() => {
    return () => {
      rendererRef.current?.destroy();
      rendererRef.current = null;
    };
  }, []);

  const handleCapture = async () => {
    const dims = ASPECT_DIMENSIONS[aspect];
    const timeSec = (Date.now() - startTimeRef.current) / 1000;

    if (sourceMode === 'camera') {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) return;

      // On iOS PWA or front camera without hardware torch, trigger bright warm Screen Flash
      if (flashEnabled && !torchSupported) {
        setScreenFlashActive(true);
        await new Promise((resolve) => setTimeout(resolve, 220));
      }

      const url = renderFilmCaptureDataUrl(video, video.videoWidth, video.videoHeight, dims.w, dims.h, {
        preset: activePreset,
        strength: strength / 100,
        grainEnabled,
        mirror: facingMode === 'user',
        timeSec,
        dateStamp,
      });
      setScreenFlashActive(false);
      setCapturedUrl(url);
      setStatusMessage(null);
      return;
    }

    if (libraryImage && libraryImage.naturalWidth > 0) {
      const url = renderFilmCaptureDataUrl(
        libraryImage,
        libraryImage.naturalWidth,
        libraryImage.naturalHeight,
        dims.w,
        dims.h,
        {
          preset: activePreset,
          strength: strength / 100,
          grainEnabled,
          mirror: false,
          timeSec,
          dateStamp,
        }
      );
      setCapturedUrl(url);
      setStatusMessage(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setLibraryImage(img);
        setCapturedUrl(null);
        setSourceMode('library');
        setStatusMessage(null);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownload = () => {
    if (!capturedUrl) return;
    const link = document.createElement('a');
    link.href = capturedUrl;
    link.download = `bnus-${activePreset.id}-${Date.now()}.jpg`;
    link.click();
    setStatusMessage(locale === 'vi' ? 'Đã tải ảnh film về máy!' : 'Saved film photo to device!');
  };

  const handleSendToTodaysFrame = async () => {
    if (!capturedUrl || savingTarget) return;
    setSavingTarget('frame');
    try {
      await uploadTodayFrame({
        imageUrl: capturedUrl,
        frameStyle: 'polaroid',
        caption: caption.trim() || `${activePreset.name} · BNUS Film`,
      });
      setStatusMessage(
        locale === 'vi' ? 'Đã gửi lên Today’s Frame cho người ấy!' : 'Sent to Today’s Frame!'
      );
    } finally {
      setSavingTarget(null);
    }
  };

  const handleSaveToMemory = async () => {
    if (!capturedUrl || savingTarget) return;
    setSavingTarget('memory');
    try {
      const res = await addMemory({
        title: caption.trim() || `${activePreset.name} · Film Moment`,
        caption: `${activePreset.name} (${activePreset.iso})`,
        takenAt: new Date().toISOString().slice(0, 10),
        visibility: 'shared',
        files: [
          {
            name: `bnus-${activePreset.id}-${Date.now()}.jpg`,
            type: 'image/jpeg',
            size: Math.round(capturedUrl.length * 0.75),
          },
        ],
        previewUrls: [capturedUrl],
      });
      if (res.ok) {
        setStatusMessage(
          locale === 'vi' ? 'Đã lưu vào Album Kỷ niệm!' : 'Saved to Memories Album!'
        );
      }
    } finally {
      setSavingTarget(null);
    }
  };

  if (!open) return null;

  const isMyFavorite = myFavoriteFilmId === activePreset.id;
  const isPartnerFavorite = partnerFavoriteFilmId === activePreset.id;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BNUS Film Studio"
      className="fixed inset-0 z-50 flex flex-col bg-[#080d16] text-white"
    >
      {screenFlashActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[60] bg-[#fffaf0]"
        />
      )}
      {/* Hidden native camera video & library picker */}
      <video ref={videoRef} playsInline muted className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top Studio Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 pt-[calc(env(safe-area-inset-top,0px)+10px)] pb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-white shadow-sm">
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <p className="text-sm font-extrabold tracking-tight">BNUS Film Studio</p>
            <p className="text-[11px] text-white/60">
              {activePreset.name} · {activePreset.iso}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCapturedUrl(null);
              setSourceMode('camera');
            }}
            className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors ${
              sourceMode === 'camera'
                ? 'bg-white text-[#080d16]'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            {locale === 'vi' ? 'Máy ảnh' : 'Camera'}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors ${
              sourceMode === 'library'
                ? 'bg-white text-[#080d16]'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span>{locale === 'vi' ? 'Thư viện' : 'Library'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'vi' ? 'Đóng Studio' : 'Close Studio'}
            className="ml-1 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Viewfinder / Preview Stage */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black p-3">
        <div
          className={`relative max-h-full w-full max-w-[420px] overflow-hidden rounded-3xl border border-white/15 bg-[#0f172a] shadow-2xl ${ASPECT_DIMENSIONS[aspect].css}`}
        >
          {capturedUrl ? (
            <img
              src={capturedUrl}
              alt={activePreset.name}
              className="h-full w-full object-cover"
            />
          ) : sourceMode === 'camera' && cameraError ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <Camera className="h-10 w-10 text-white/40" />
              <p className="text-xs leading-relaxed text-white/75">{cameraError}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#08C9E8] to-[#075BEE] px-4 py-2 text-xs font-bold text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Chọn ảnh từ máy' : 'Pick photo'}</span>
              </button>
            </div>
          ) : sourceMode === 'library' && !libraryImage ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <Images className="h-10 w-10 text-white/40" />
              <p className="text-xs text-white/75">
                {locale === 'vi'
                  ? 'Chọn một tấm ảnh để áp màu film kiểu Fujifilm'
                  : 'Pick a photo to apply Fujifilm color grading'}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#08C9E8] to-[#075BEE] px-4 py-2 text-xs font-bold text-white"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Mở thư viện ảnh' : 'Open library'}</span>
              </button>
            </div>
          ) : (
            <canvas ref={canvasRef} className="h-full w-full object-cover" />
          )}

          {/* Top Viewfinder Overlay Badges */}
          <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {isPartnerFavorite && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FF7FA3]/90 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow">
                  <Heart className="h-3 w-3 fill-white" />
                  <span>
                    {locale === 'vi'
                      ? `Gu của ${partner?.displayName?.split(' ')[0] ?? 'người yêu'}`
                      : `${partner?.displayName?.split(' ')[0] ?? 'Partner'}'s Pick`}
                  </span>
                </span>
              )}
            </div>
            {!capturedUrl && dateStamp && (
              <span className="rounded-md bg-black/50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ff7b24]">
                &apos;{new Date().getFullYear().toString().slice(-2)}{' '}
                {String(new Date().getMonth() + 1).padStart(2, '0')}{' '}
                {String(new Date().getDate()).padStart(2, '0')}
              </span>
            )}
          </div>

          {/* Aspect Ratio & Camera Flip floating controls */}
          {!capturedUrl && (
            <div className="absolute right-3 bottom-3 left-3 flex items-center justify-between">
              <div className="flex items-center gap-1 rounded-full bg-black/55 p-1 backdrop-blur-md">
                {(['3:4', '1:1', '16:9'] as AspectOption[]).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspect(ratio)}
                    className={`cursor-pointer rounded-full px-2 py-0.5 text-[10px] font-bold transition-colors ${
                      aspect === ratio ? 'bg-white text-black' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
              {sourceMode === 'camera' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFlashEnabled((v) => !v)}
                    aria-label={
                      flashEnabled
                        ? locale === 'vi'
                          ? 'Tắt Flash'
                          : 'Turn off Flash'
                        : locale === 'vi'
                          ? 'Bật Flash'
                          : 'Turn on Flash'
                    }
                    title={
                      torchSupported
                        ? locale === 'vi'
                          ? 'Flash đèn LED'
                          : 'LED Flash'
                        : locale === 'vi'
                          ? 'Flash hắt sáng màn hình'
                          : 'Screen Flash'
                    }
                    className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-bold backdrop-blur-md transition-colors ${
                      flashEnabled
                        ? 'bg-[#fbbf24] text-[#1a1300]'
                        : 'bg-black/55 text-white hover:bg-black/75'
                    }`}
                  >
                    {flashEnabled ? <Zap className="h-3.5 w-3.5" /> : <ZapOff className="h-3.5 w-3.5" />}
                    <span>{flashEnabled ? 'ON' : 'OFF'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))}
                    aria-label={locale === 'vi' ? 'Đổi camera trước/sau' : 'Flip camera'}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md hover:bg-black/75"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls / Export Actions */}
      <div className="border-t border-white/10 bg-[#0d1422] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+14px)]">
        {capturedUrl ? (
          <div className="mx-auto max-w-md space-y-3">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={
                locale === 'vi'
                  ? 'Thêm lời nhắn hoặc tên kỷ niệm...'
                  : 'Add a caption or memory title...'
              }
              className="w-full rounded-xl border border-white/15 bg-white/8 px-3 py-2 text-sm text-white placeholder:text-white/45 focus:border-[#08C9E8] focus:outline-none"
            />
            {statusMessage && (
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                <span>{statusMessage}</span>
              </p>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={savingTarget !== null}
                onClick={() => void handleSendToTodaysFrame()}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#08C9E8] to-[#075BEE] px-2.5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Today&apos;s Frame</span>
              </button>
              <button
                type="button"
                disabled={savingTarget !== null}
                onClick={() => void handleSaveToMemory()}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FF7FA3] px-2.5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Images className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Lưu Kỷ niệm' : 'Memories'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-2.5 py-2.5 text-xs font-bold text-white hover:bg-white/20"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Tải về' : 'Download'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCapturedUrl(null);
                setStatusMessage(null);
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-white/70 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>
                {sourceMode === 'camera'
                  ? locale === 'vi'
                    ? 'Chụp tấm khác'
                    : 'Retake photo'
                  : locale === 'vi'
                    ? 'Chỉnh lại / Chọn ảnh khác'
                    : 'Edit again'}
              </span>
            </button>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-3">
            {/* Film Roll Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {orderedPresets.map((preset) => {
                const active = preset.id === activePreset.id;
                const partnerPick = partnerFavoriteFilmId === preset.id;
                const myPick = myFavoriteFilmId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedPresetId(preset.id)}
                    style={{
                      backgroundColor: preset.bg,
                      color: preset.ink,
                    }}
                    className={`relative flex shrink-0 cursor-pointer flex-col items-start rounded-2xl px-3 py-2 text-left transition-all ${
                      active
                        ? 'scale-[1.02] ring-2 ring-[#08C9E8] ring-offset-2 ring-offset-[#0d1422]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wide opacity-90">
                      <span>{preset.iso}</span>
                      {partnerPick && <span title="Partner's Pick">❤️</span>}
                      {myPick && !partnerPick && <span title="My Favorite">★</span>}
                    </div>
                    <span className="mt-0.5 text-xs font-extrabold">{preset.name}</span>
                    <span className="text-[10px] opacity-80">
                      {locale === 'vi' ? preset.badgeVi : preset.badgeEn}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Fine-tune & Shutter Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMyFavoriteFilm(isMyFavorite ? null : activePreset.id)}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    isMyFavorite
                      ? 'border-[#FF7FA3] bg-[#FF7FA3]/20 text-[#FF7FA3]'
                      : 'border-white/15 bg-white/8 text-white/80 hover:border-[#FF7FA3]'
                  }`}
                >
                  <Heart className={`h-3 w-3 ${isMyFavorite ? 'fill-[#FF7FA3]' : ''}`} />
                  <span>
                    {isMyFavorite
                      ? locale === 'vi'
                        ? 'Gu của tôi'
                        : 'My Pick'
                      : locale === 'vi'
                        ? 'Đặt làm gu'
                        : 'Set my pick'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setGrainEnabled((v) => !v)}
                  className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    grainEnabled
                      ? 'border-[#08C9E8] bg-[#08C9E8]/20 text-[#08C9E8]'
                      : 'border-white/15 bg-white/8 text-white/65'
                  }`}
                >
                  Grain {grainEnabled ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setDateStamp((v) => !v)}
                  className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors ${
                    dateStamp
                      ? 'border-[#ff7b24] bg-[#ff7b24]/20 text-[#ff9b54]'
                      : 'border-white/15 bg-white/8 text-white/65'
                  }`}
                >
                  &apos;{new Date().getFullYear().toString().slice(-2)} Date
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-white/65">{strength}%</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={strength}
                  aria-label="Film strength"
                  onChange={(e) => setStrength(Number(e.target.value))}
                  className="h-1.5 w-24 accent-[#08C9E8]"
                />
              </div>
            </div>

            {/* Capture Shutter Button */}
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => void handleCapture()}
                disabled={
                  (sourceMode === 'camera' && !cameraReady) ||
                  (sourceMode === 'library' && !libraryImage)
                }
                aria-label={locale === 'vi' ? 'Chụp / Xuất ảnh film' : 'Capture film photo'}
                className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-4 border-white/80 bg-gradient-to-br from-[#08C9E8] to-[#075BEE] shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="h-10 w-10 rounded-full border-2 border-white/60" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
