'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  CalendarHeart,
  Camera,
  ChevronDown,
  Coffee,
  Heart,
  ImagePlus,
  Moon,
  MoveVertical,
  RefreshCw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CURATED_FRAMES,
  calculateRelationshipBreakdown,
  getAgeAndZodiac,
  getTodayIsoInTimezone,
  getUpcomingAutoMilestones,
  type CuratedFrameStyle,
  type MicroBurstKind,
} from '@bnus/core';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useRituals } from '@/providers/RitualsProvider';

function getInitials(name: string, fallback: string): string {
  const cleaned = name.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function playHeartbeatSound() {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const thump = (delay: number, startFreq: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = ctx.currentTime + delay;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(32, t0 + 0.14);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(peakGain, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.17);
    };
    thump(0, 64, 0.28);
    thump(0.16, 54, 0.2);
    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore autoplay restriction
  }
}

export function CoupleHeroBanner() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const {
    startDate,
    myAvatarUrl,
    partnerAvatarUrl,
    coverPhotoUrl,
    ringPosition = 'top',
    myBirthday,
    partnerBirthday,
    myMood,
    partnerMood,
    setMyMood,
    setMyAvatarUrl,
    setPartnerAvatarUrl,
    setCoverPhotoUrl,
    setRingPosition,
    setMyBirthday,
    setPartnerBirthday,
  } = useCoupleData();

  const [editingMood, setEditingMood] = useState(false);

  const HERO_MOODS = [
    { id: 'happy', emoji: '😊', vi: 'Vui vẻ', en: 'Happy' },
    { id: 'missing_you', emoji: '🥰', vi: 'Nhớ bạn', en: 'Missing you' },
    { id: 'need_hug', emoji: '🫂', vi: 'Cần ôm', en: 'Need a hug' },
    { id: 'excited', emoji: '🤩', vi: 'Hào hứng', en: 'Excited' },
    { id: 'relaxed', emoji: '😌', vi: 'Thư giãn', en: 'Relaxed' },
    { id: 'focused', emoji: '💻', vi: 'Đang bận', en: 'Focused' },
  ] as const;

  const myMoodInfo = HERO_MOODS.find((m) => m.id === myMood) ?? HERO_MOODS[0];
  const partnerMoodInfo = HERO_MOODS.find((m) => m.id === partnerMood) ?? HERO_MOODS[1];

  const {
    partnerFrame,
    myChoice,
    partnerAnswered,
    touchCountToday,
    warmGlowActive,
    uploadTodayFrame,
    sendTactilePulse,
    sendMicroBurst,
  } = useRituals();

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const myAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const partnerAvatarInputRef = useRef<HTMLInputElement | null>(null);

  // Instant 1-tap Locket Camera Modal state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackCameraRef = useRef<HTMLInputElement | null>(null);

  const [locketOpen, setLocketOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [locketStyle, setLocketStyle] = useState<CuratedFrameStyle>('polaroid');
  const [locketCaption, setLocketCaption] = useState('');
  const [locketError, setLocketError] = useState<string | null>(null);

  const [showBreakdown, setShowBreakdown] = useState(false);
  const [editingBday, setEditingBday] = useState<'me' | 'partner' | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [holdingHeart, setHoldingHeart] = useState(false);
  const [waveBurstActive, setWaveBurstActive] = useState(false);
  const [flyingBurst, setFlyingBurst] = useState<{ id: number; kind: MicroBurstKind } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage?.getItem('bnus-heartbeat-sound') !== 'off';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (warmGlowActive && soundEnabled) {
      playHeartbeatSound();
    }
  }, [warmGlowActive, soundEnabled]);

  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const breakdown = calculateRelationshipBreakdown(startDate, todayIso);
  const nextAuto = getUpcomingAutoMilestones(startDate, todayIso)[0];

  const myName = user?.displayName ?? 'Quang Trí';
  const partnerName = partner?.displayName ?? 'Minh Thư';
  const myZodiac = myBirthday ? getAgeAndZodiac(myBirthday, todayIso) : null;
  const partnerZodiac = partnerBirthday ? getAgeAndZodiac(partnerBirthday, todayIso) : null;

  const stopLocketCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setLocketOpen(false);
  }, []);

  const openLocketCamera = useCallback(
    async (mode: 'user' | 'environment' = 'user') => {
      setLocketError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        fallbackCameraRef.current?.click();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1080 }, height: { ideal: 1080 } },
          audio: false,
        });
        streamRef.current = stream;
        setFacingMode(mode);
        setLocketOpen(true);
      } catch {
        setLocketOpen(true);
        setLocketError(
          locale === 'vi'
            ? 'Chưa có quyền Camera trực tiếp — chạm nút bên dưới để chụp bằng máy ảnh.'
            : 'Camera access needed — tap below to launch device camera.'
        );
      }
    },
    [locale]
  );

  useEffect(() => {
    if (locketOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [locketOpen, facingMode]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  function snapLocketNow() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    const maxDim = 1080;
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
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    stopLocketCamera();
    void uploadTodayFrame({
      imageUrl: dataUrl,
      frameStyle: locketStyle,
      caption: locketCaption,
    });
    setLocketCaption('');
  }

  function readAndCompress(file: File | undefined, maxDim: number, cb: (url: string) => void) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!rawUrl) return;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cb(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        cb(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => cb(rawUrl);
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  }

  function cycleRingPosition() {
    const order = ['top', 'center', 'bottom'] as const;
    const idx = order.indexOf(ringPosition);
    setRingPosition(order[(idx + 1) % order.length]);
  }

  function triggerWaveAndSound() {
    setWaveBurstActive(true);
    setTimeout(() => setWaveBurstActive(false), 1100);
    if (soundEnabled) playHeartbeatSound();
  }

  function startHeartHold() {
    setHoldingHeart(true);
    holdTimerRef.current = setTimeout(() => {
      sendTactilePulse();
      triggerWaveAndSound();
      setHoldingHeart(false);
    }, 500);
  }

  function endHeartHold() {
    setHoldingHeart(false);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  function handleSendMicroBurst(kind: MicroBurstKind) {
    sendMicroBurst(kind);
    triggerWaveAndSound();
    setFlyingBurst({ id: Date.now(), kind });
    setTimeout(() => setFlyingBurst(null), 800);
  }

  function toggleHeartbeatSound() {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage?.setItem('bnus-heartbeat-sound', next ? 'on' : 'off');
      } catch {
        // ignore storage error
      }
      if (next) playHeartbeatSound();
      return next;
    });
  }

  const hasNewToday = Boolean(partnerFrame || (partnerAnswered && !myChoice));

  return (
    <>
      <section
        className={`relative overflow-hidden rounded-none border-x-0 border-t-0 border-b bg-[var(--bg-surface)] shadow-[var(--shadow-card)] transition-all duration-500 lg:rounded-[30px] lg:border ${
          warmGlowActive || waveBurstActive
            ? 'border-[#FF7FA3] shadow-[0_0_45px_rgba(8,201,232,0.28),0_0_50px_rgba(255,127,163,0.42)] ring-2 ring-[#FF7FA3]/45'
            : 'border-[var(--border-subtle)]'
        }`}
      >
        {/* Cyan/Rose Expanding Wave Ripple Overlay when pulsing */}
        {(holdingHeart || warmGlowActive || waveBurstActive) && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 animate-pulse bg-[radial-gradient(circle_at_50%_68%,rgba(8,201,232,0.20),rgba(255,127,163,0.24)_42%,transparent_74%)]"
          />
        )}
        {/* Full-Screen Dominant Couple Wallpaper + Positionable Counter Ring */}
        <div
          className={`relative flex min-h-[calc(100dvh-13.5rem)] flex-col items-center bg-cover bg-center px-4 sm:min-h-[calc(100dvh-12rem)] xl:min-h-[480px] ${
            ringPosition === 'top'
              ? 'justify-start pt-16 pb-20 sm:pt-16'
              : ringPosition === 'bottom'
                ? 'justify-end pt-14 pb-20'
                : 'justify-center pt-14 pb-20'
          }`}
          style={
            coverPhotoUrl
              ? { backgroundImage: `url(${coverPhotoUrl})` }
              : {
                  backgroundImage:
                    'linear-gradient(135deg, rgba(8,201,232,0.22) 0%, rgba(7,91,238,0.16) 45%, rgba(255,127,163,0.28) 100%)',
                }
          }
        >
          {coverPhotoUrl && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/35"
            />
          )}

          {/* Top-Left: 1-Tap Locket Live Cam Button (with Partner Live Preview Dot!) */}
          <div className="absolute top-3.5 left-3.5 z-10">
            <button
              type="button"
              onClick={() => void openLocketCamera('user')}
              aria-label={locale === 'vi' ? 'Chụp Locket ngay' : 'Open Locket Camera'}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-black/50 py-1.5 pr-3.5 pl-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-transform hover:scale-105 hover:bg-black/70 active:scale-95"
            >
              {partnerFrame ? (
                <span className="relative h-7 w-7 overflow-hidden rounded-full border-2 border-[#FF7FA3]">
                  <img
                    src={partnerFrame.imageUrl}
                    alt={partnerName}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-0 bottom-0 h-2 w-2 rounded-full bg-emerald-400 ring-1 ring-white" />
                </span>
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#08C9E8] to-[#FF7FA3] text-white">
                  <Camera className="h-3.5 w-3.5" />
                </span>
              )}
              <span>Locket</span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </button>
          </div>

          {/* Top-Right: Cycle Ring Position + 1-Tap Change Couple Wallpaper */}
          <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleRingPosition}
              title={locale === 'vi' ? 'Di chuyển vòng đếm (Trên / Giữa / Dưới)' : 'Move counter ring (Top / Center / Bottom)'}
              aria-label="Move counter ring"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
            >
              <MoveVertical className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md transition-colors hover:bg-black/65"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>
                {coverPhotoUrl
                  ? locale === 'vi'
                    ? 'Đổi ảnh nền'
                    : 'Change photo'
                  : locale === 'vi'
                    ? 'Ảnh nền 2 đứa'
                    : 'Couple photo'}
              </span>
            </button>
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                readAndCompress(e.target.files?.[0], 1200, setCoverPhotoUrl);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          {/* Floating Counter Ring (Sleek translucent glass, never blocks faces) */}
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            title={locale === 'vi' ? 'Chạm để đổi kiểu hiển thị ngày' : 'Tap to toggle date breakdown'}
            className="relative z-10 flex h-36 w-36 cursor-pointer flex-col items-center justify-center rounded-full border-[3.5px] border-[#FF7FA3]/85 bg-white/88 p-3 text-center shadow-[0_14px_40px_rgba(21,44,73,0.18)] backdrop-blur-md transition-transform hover:scale-[1.03] active:scale-95 sm:h-44 sm:w-44 dark:bg-[#0B2E50]/88"
          >
            <span className="text-[11px] font-bold tracking-wide text-[#FF7FA3]">
              {locale === 'vi' ? 'đang yêu' : 'together'}
            </span>

            {showBreakdown ? (
              <div className="my-0.5 space-y-0.5">
                <p className="text-xl font-extrabold tracking-tight text-[#152C49] dark:text-white sm:text-2xl">
                  {breakdown.years}y · {breakdown.months}m
                </p>
                <p className="text-[11px] font-bold text-[#075BEE] dark:text-[#08C9E8]">
                  {breakdown.weeks}w · {breakdown.days}d
                </p>
              </div>
            ) : (
              <span
                className="my-0.5 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                {breakdown.totalDays.toLocaleString()}
              </span>
            )}

            <span className="text-[11px] font-bold text-[#FF7FA3]">
              {locale === 'vi' ? 'ngày' : 'days'}
            </span>
            <span className="mt-0.5 text-[9px] font-semibold text-slate-400">
              {formatDate(startDate)}
            </span>
          </button>
        </div>

        {/* Bottom Curved Couple Strip: 2 Real Avatars + Names + Zodiac + Tactile Heart Pulse */}
        <div className="relative -mt-10 rounded-t-[32px] bg-[var(--bg-surface)] px-4 pt-3 pb-5 sm:px-6">
          <div className="mx-auto grid max-w-md grid-cols-[1fr_auto_1fr] items-start gap-2 text-center">
            {/* My Avatar, Real Name & Zodiac */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => myAvatarInputRef.current?.click()}
                title={locale === 'vi' ? `Đổi ảnh đại diện ${myName}` : `Change ${myName} avatar`}
                className="group relative -mt-12 flex h-[78px] w-[78px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[4px] border-[var(--bg-surface)] bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-base font-extrabold text-white shadow-md transition-transform hover:scale-105"
              >
                {myAvatarUrl ? (
                  <img src={myAvatarUrl} alt={myName} className="h-full w-full object-cover" />
                ) : (
                  getInitials(myName, 'QT')
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                  <Camera className="h-4 w-4 text-white" />
                </span>
              </button>
              <input
                ref={myAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  readAndCompress(e.target.files?.[0], 320, setMyAvatarUrl);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <p className="mt-2 max-w-[140px] truncate text-sm font-extrabold text-[var(--text-primary)]">
                {myName}
              </p>
              <button
                type="button"
                onClick={() => setEditingBday((v) => (v === 'me' ? null : 'me'))}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#08C9E8]/14 px-2.5 py-0.5 text-[11px] font-bold text-[#075BEE] transition-colors hover:bg-[#08C9E8]/25 dark:text-[#08C9E8]"
              >
                {myZodiac ? (
                  <span>
                    {myZodiac.age} · {myZodiac.symbol} {locale === 'vi' ? myZodiac.zodiacVi : myZodiac.zodiacEn}
                  </span>
                ) : (
                  <span>{locale === 'vi' ? '+ Cung hoàng đạo' : '+ Zodiac'}</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setEditingMood((v) => !v)}
                title={locale === 'vi' ? 'Chạm để đổi tâm trạng hiện tại' : 'Tap to update your mood'}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)] transition-colors hover:border-[#08C9E8]"
              >
                <span>{myMoodInfo.emoji}</span>
                <span>{locale === 'vi' ? myMoodInfo.vi : myMoodInfo.en}</span>
              </button>
            </div>

            {/* Center Press & Hold Heart = Tactile Miss-You Pulse + Cyan/Rose Wave + Optional Sound */}
            <div className="relative flex flex-col items-center pt-2">
              {(holdingHeart || warmGlowActive || waveBurstActive) && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 h-14 w-14 animate-ping rounded-full bg-[#08C9E8]/35"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 h-12 w-12 animate-ping rounded-full bg-[#FF7FA3]/40 [animation-delay:150ms]"
                  />
                </>
              )}
              <button
                type="button"
                onPointerDown={startHeartHold}
                onPointerUp={endHeartHold}
                onPointerLeave={endHeartHold}
                onClick={() => {
                  if (!holdingHeart) {
                    sendTactilePulse();
                    triggerWaveAndSound();
                  }
                }}
                title={
                  locale === 'vi'
                    ? `Chạm hoặc nhấn giữ gửi nhịp nhớ tới ${partnerName}`
                    : `Tap or hold to send a pulse to ${partnerName}`
                }
                aria-label={locale === 'vi' ? 'Gửi nhịp nhớ' : 'Send tactile pulse'}
                className={`relative z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#08C9E8]/20 to-[#FF7FA3]/25 text-[#FF7FA3] transition-transform select-none hover:scale-110 active:scale-90 ${
                  holdingHeart || warmGlowActive || waveBurstActive
                    ? 'scale-125 ring-4 ring-[#08C9E8]/40'
                    : ''
                }`}
              >
                <Heart className="h-5 w-5 fill-[#FF7FA3]" />
              </button>
              <div className="mt-1 flex items-center gap-1">
                <span className="text-[10px] font-bold text-[var(--text-muted)]">
                  {touchCountToday > 0
                    ? `${touchCountToday} ${locale === 'vi' ? 'nhịp' : 'pulses'}`
                    : locale === 'vi'
                      ? 'Gửi nhịp'
                      : 'Pulse'}
                </span>
                <button
                  type="button"
                  onClick={toggleHeartbeatSound}
                  title={
                    soundEnabled
                      ? locale === 'vi'
                        ? 'Tắt âm thanh nhịp tim'
                        : 'Mute heartbeat sound'
                      : locale === 'vi'
                        ? 'Bật âm thanh nhịp tim'
                        : 'Enable heartbeat sound'
                  }
                  aria-label={soundEnabled ? 'Mute heartbeat sound' : 'Enable heartbeat sound'}
                  className="cursor-pointer rounded-full p-0.5 text-[var(--text-muted)] transition-colors hover:text-[#075BEE] dark:hover:text-[#08C9E8]"
                >
                  {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                </button>
              </div>
            </div>

            {/* Partner Avatar, Real Name & Zodiac */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => partnerAvatarInputRef.current?.click()}
                title={locale === 'vi' ? `Đổi ảnh đại diện ${partnerName}` : `Change ${partnerName} avatar`}
                className="group relative -mt-12 flex h-[78px] w-[78px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[4px] border-[var(--bg-surface)] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] text-base font-extrabold text-white shadow-md transition-transform hover:scale-105"
              >
                {partnerAvatarUrl ? (
                  <img src={partnerAvatarUrl} alt={partnerName} className="h-full w-full object-cover" />
                ) : (
                  getInitials(partnerName, 'MT')
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                  <Camera className="h-4 w-4 text-white" />
                </span>
              </button>
              <input
                ref={partnerAvatarInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  readAndCompress(e.target.files?.[0], 320, setPartnerAvatarUrl);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <p className="mt-2 max-w-[140px] truncate text-sm font-extrabold text-[var(--text-primary)]">
                {partnerName}
              </p>
              <button
                type="button"
                onClick={() => setEditingBday((v) => (v === 'partner' ? null : 'partner'))}
                className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#FF7FA3]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FF7FA3] transition-colors hover:bg-[#FF7FA3]/25"
              >
                {partnerZodiac ? (
                  <span>
                    {partnerZodiac.age} · {partnerZodiac.symbol}{' '}
                    {locale === 'vi' ? partnerZodiac.zodiacVi : partnerZodiac.zodiacEn}
                  </span>
                ) : (
                  <span>{locale === 'vi' ? '+ Cung hoàng đạo' : '+ Zodiac'}</span>
                )}
              </button>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--text-secondary)]">
                <span>{partnerMoodInfo.emoji}</span>
                <span>{locale === 'vi' ? partnerMoodInfo.vi : partnerMoodInfo.en}</span>
              </span>
            </div>
          </div>

          {editingMood && (
            <div className="mx-auto mt-3 flex max-w-md flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2">
              {HERO_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMyMood(m.id);
                    setEditingMood(false);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all ${
                    myMood === m.id
                      ? 'bg-[#075BEE] text-white shadow-sm dark:bg-[#08C9E8] dark:text-[#061526]'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span>{locale === 'vi' ? m.vi : m.en}</span>
                </button>
              ))}
            </div>
          )}

          {editingBday && (
            <div className="mx-auto mt-3 flex max-w-xs items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                {editingBday === 'me' ? myName : partnerName}:
              </span>
              <input
                type="date"
                aria-label="Birthday"
                value={(editingBday === 'me' ? myBirthday : partnerBirthday) ?? ''}
                onChange={(e) => {
                  if (editingBday === 'me') setMyBirthday(e.target.value || null);
                  else setPartnerBirthday(e.target.value || null);
                  setEditingBday(null);
                }}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
              />
            </div>
          )}

          {/* Compact Micro-Burst Bar + Daily Energy Ring */}
          <div className="mx-auto mt-3.5 max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75 px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { kind: 'heart', icon: Heart, color: 'text-[#FF7FA3]', label: 'Tim' },
                    { kind: 'sparkle', icon: Sparkles, color: 'text-[#08C9E8]', label: 'Lấp lánh' },
                    { kind: 'coffee', icon: Coffee, color: 'text-amber-500', label: 'Cà phê' },
                    { kind: 'moon', icon: Moon, color: 'text-indigo-400', label: 'Ngủ ngon' },
                    { kind: 'star', icon: Star, color: 'text-yellow-500', label: 'Tự hào' },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const isFlying = flyingBurst?.kind === item.kind;
                  return (
                    <button
                      key={item.kind}
                      type="button"
                      onClick={() => handleSendMicroBurst(item.kind)}
                      title={item.label}
                      aria-label={item.label}
                      className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all hover:scale-110 hover:border-[#08C9E8] active:scale-90 ${item.color} ${
                        isFlying ? '-translate-y-3 scale-125 opacity-70' : ''
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--text-secondary)]">
                <div className="h-2 w-14 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#08C9E8] to-[#FF7FA3] transition-all duration-500"
                    style={{ width: `${Math.min(100, touchCountToday * 5)}%` }}
                  />
                </div>
                <span>{Math.min(100, touchCountToday * 5)}%</span>
              </div>
            </div>
          </div>

          {/* Bottom Row: Next Milestone + Gentle Scroll Cue to Today's Rituals */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {nextAuto && (
              <Link
                href="/days"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#08C9E8] hover:text-[var(--text-primary)]"
              >
                <CalendarHeart className="h-3.5 w-3.5 text-[#075BEE] dark:text-[#08C9E8]" />
                <span>
                  {nextAuto.kind === 'hundred_days'
                    ? `${nextAuto.milestoneNumber.toLocaleString()} ${locale === 'vi' ? 'ngày' : 'days'}`
                    : `${nextAuto.milestoneNumber} ${locale === 'vi' ? 'năm' : 'years'}`}{' '}
                  · {nextAuto.daysLeft}d
                </span>
              </Link>
            )}

            <a
              href="#today-rituals"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#08C9E8]/12 px-3 py-1 text-[11px] font-bold text-[#075BEE] transition-colors hover:bg-[#08C9E8]/22 dark:text-[#08C9E8]"
            >
              {hasNewToday && <span className="h-2 w-2 rounded-full bg-[#FF7FA3]" />}
              <span>{locale === 'vi' ? 'Hôm nay có gì mới?' : 'Today’s Rituals'}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Instant 1-Tap Locket Live Cam Modal */}
      {locketOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
        >
          <div className="w-full max-w-md space-y-3 rounded-3xl border border-white/15 bg-[#0B1626] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="text-sm font-extrabold">Locket · Today&apos;s Frame</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Flip Locket camera"
                  onClick={() => void openLocketCamera(facingMode === 'user' ? 'environment' : 'user')}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Close Locket camera"
                  onClick={stopLocketCamera}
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
                  onClick={() => setLocketStyle(frame.id)}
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
                      onClick={snapLocketNow}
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
              onChange={(e) => setLocketCaption(e.target.value)}
              placeholder={locale === 'vi' ? 'Nhắn 1 câu ngắn kèm ảnh...' : 'Add a quick note...'}
              className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-slate-400"
            />
          </div>
        </div>
      )}

      <input
        ref={fallbackCameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              stopLocketCamera();
              void uploadTodayFrame({
                imageUrl: reader.result,
                frameStyle: locketStyle,
                caption: locketCaption,
              });
              setLocketCaption('');
            }
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        }}
        className="hidden"
      />
    </>
  );
}
