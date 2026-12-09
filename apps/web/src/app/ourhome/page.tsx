'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Camera,
  Heart,
  Home,
  Lock,
  Mail,
  MessageCircleHeart,
  Moon,
  Sparkles,
  Sun,
  Sunset,
  Unlock,
  User,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { ChibiStudioCard } from '@/components/ourhome/ChibiStudioCard';
import { ChapterIntroOverlay } from '@/components/ourhome/ChapterIntroOverlay';
import type { DayPeriod } from '@/components/ourhome/OurhomeLoungeCanvas';
import { useI18n } from '@/providers/LocaleProvider';
import {
  DEFAULT_MY_CHIBI,
  DEFAULT_PARTNER_CHIBI,
  useOurhome,
  type OurhomeRoomId,
} from '@/providers/OurhomeProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useRituals } from '@/providers/RitualsProvider';

const OurhomeLoungeCanvas = dynamic(
  () => import('@/components/ourhome/OurhomeLoungeCanvas').then((m) => m.OurhomeLoungeCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#FFF8ED] text-xs font-extrabold text-[#4A3631]/70">
        Đang mở ngôi nhà Ourhome...
      </div>
    ),
  }
);

const ROOM_ROADMAP: {
  id: OurhomeRoomId;
  nameVi: string;
  nameEn: string;
  descVi: string;
  descEn: string;
  cost: number;
}[] = [
  {
    id: 'lounge',
    nameVi: 'Phòng Khách (Lounge)',
    nameEn: 'Living Lounge',
    descVi: 'Cửa sổ Ngày/Đêm, Mochi và khung ảnh Today’s Frame trên tường.',
    descEn: 'Day/Night window, Mochi & Today’s Frame wall frame.',
    cost: 0,
  },
  {
    id: 'garden',
    nameVi: 'Ban Công / Khu Vườn',
    nameEn: 'Balcony Garden',
    descVi: 'Trồng cây & đặt đồ thu hút thêm thú cưng ghé thăm nhà.',
    descEn: 'Plants & decor to attract neighbor pets.',
    cost: 500,
  },
  {
    id: 'kitchen',
    nameVi: 'Gian Bếp & Bento',
    nameEn: 'Kitchen & Bento',
    descVi: 'Nấu và xếp hộp cơm Bento kèm lời nhắn tặng người ấy mỗi ngày.',
    descEn: 'Cook & pack daily Bento boxes for your partner.',
    cost: 1200,
  },
  {
    id: 'bedroom',
    nameVi: 'Phòng Ngủ Ấm Áp',
    nameEn: 'Cozy Bedroom',
    descVi: 'Đèn ngủ dịu nhẹ ban đêm & góc đọc lại Hộp thư tay.',
    descEn: 'Warm night lamp & Love Letters reading corner.',
    cost: 2000,
  },
];

type ActiveSheet = 'chibi' | 'hearts' | 'rooms' | null;

export default function OurhomePage() {
  const { locale } = useI18n();
  const { user, partner } = useAuth();
  const { myMood, partnerMood } = useCoupleData();
  const { myFrame, partnerFrame } = useRituals();
  const {
    loveHearts,
    unlockedRooms,
    chapterStep,
    dailyHeartLedger,
    myChibi,
    partnerChibi,
    todayIso,
    loading,
    completeChapterIntro,
  } = useOurhome();

  const [periodMode, setPeriodMode] = useState<'auto' | DayPeriod>('auto');
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [replayIntro, setReplayIntro] = useState(false);

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');
  const featuredFrame = partnerFrame ?? myFrame;
  const featuredAuthor = partnerFrame ? partnerName : myFrame ? myName : null;

  const earnedToday = {
    dailyQuestion: dailyHeartLedger[`${todayIso}:daily_question`] ?? 0,
    todayFrame: dailyHeartLedger[`${todayIso}:today_frame`] ?? 0,
    pulse: dailyHeartLedger[`${todayIso}:pulse`] ?? 0,
    letter: dailyHeartLedger[`${todayIso}:letter`] ?? 0,
  };
  const totalEarnedToday =
    earnedToday.dailyQuestion + earnedToday.todayFrame + earnedToday.pulse + earnedToday.letter;

  const cyclePeriod = () => {
    setPeriodMode((prev) =>
      prev === 'auto' ? 'day' : prev === 'day' ? 'sunset' : prev === 'sunset' ? 'night' : 'auto'
    );
  };

  const periodLabel =
    periodMode === 'auto'
      ? locale === 'vi'
        ? 'Tự động'
        : 'Auto'
      : periodMode === 'day'
        ? locale === 'vi'
          ? 'Sáng'
          : 'Day'
        : periodMode === 'sunset'
          ? locale === 'vi'
            ? 'Chiều'
            : 'Sunset'
          : locale === 'vi'
            ? 'Đêm'
            : 'Night';

  return (
    <div className="relative h-[calc(100dvh-132px)] min-h-[280px] w-full overflow-hidden bg-[#F7F5EE] lg:h-[calc(100dvh-65px)]">
      {/* Full-Screen PixiJS 2D Room */}
      <OurhomeLoungeCanvas
        myName={myName}
        partnerName={partnerName}
        myChibi={myChibi ?? DEFAULT_MY_CHIBI}
        partnerChibi={partnerChibi ?? DEFAULT_PARTNER_CHIBI}
        myMood={myMood}
        partnerMood={partnerMood}
        todayFrameUrl={featuredFrame?.imageUrl ?? null}
        todayFrameCaption={featuredFrame?.caption ?? null}
        todayFrameAuthor={featuredAuthor}
        periodMode={periodMode}
        locale={locale}
      />

      {/* TOP-LEFT HUD: Adorable Home Heart Pill */}
      <button
        type="button"
        onClick={() => setActiveSheet((s) => (s === 'hearts' ? null : 'hearts'))}
        className="absolute top-3.5 left-3.5 z-20 inline-flex cursor-pointer items-center gap-2 rounded-full border-2 border-[#4A3631]/25 bg-[#FFFDF8]/95 py-1.5 pr-3.5 pl-2 shadow-md backdrop-blur-sm transition-transform hover:scale-105 active:scale-95"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#FF7FA3] to-[#FF5C8D] text-white shadow-xs">
          <Heart className="h-3.5 w-3.5 fill-white" />
        </span>
        <span className="text-sm font-extrabold tabular-nums text-[#4A3631]">
          {loading ? '...' : loveHearts.toLocaleString()}
        </span>
      </button>

      {/* TOP-RIGHT HUD: Time-of-day Switcher */}
      <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={cyclePeriod}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#4A3631]/20 bg-[#FFFDF8]/92 px-3 py-1.5 text-xs font-extrabold text-[#4A3631] shadow-md backdrop-blur-sm transition-transform hover:scale-105 active:scale-95"
        >
          {periodMode === 'night' ? (
            <Moon className="h-3.5 w-3.5 text-indigo-500" />
          ) : periodMode === 'sunset' ? (
            <Sunset className="h-3.5 w-3.5 text-orange-500" />
          ) : (
            <Sun className="h-3.5 w-3.5 text-amber-500" />
          )}
          <span>{periodLabel}</span>
        </button>
      </div>

      {/* BOTTOM FLOATING DOCK: Minimalist Adorable Home Game Menu (compact, single-line above mobile Bottom Nav) */}
      <div className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom,0px)+82px)] left-1/2 z-30 -translate-x-1/2 px-2 lg:absolute lg:bottom-4">
        <div className="pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#2A2321]/25 bg-[#FFFDF8]/92 p-1 shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => setActiveSheet((s) => (s === 'chibi' ? null : 'chibi'))}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-all ${
              activeSheet === 'chibi'
                ? 'bg-[#FF7FA3] text-white shadow-xs'
                : 'text-[#4A3631] hover:bg-[#FFF0F5]'
            }`}
          >
            <User className="h-3 w-3 shrink-0" />
            <span>{locale === 'vi' ? 'Chibi' : 'Chibis'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet((s) => (s === 'rooms' ? null : 'rooms'))}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-all ${
              activeSheet === 'rooms'
                ? 'bg-[#08C9E8] text-white shadow-xs'
                : 'text-[#4A3631] hover:bg-[#E8FAFF]'
            }`}
          >
            <Home className="h-3 w-3 shrink-0" />
            <span>{locale === 'vi' ? 'Phòng' : 'Rooms'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet((s) => (s === 'hearts' ? null : 'hearts'))}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-extrabold transition-all ${
              activeSheet === 'hearts'
                ? 'bg-[#FF5C8D] text-white shadow-xs'
                : 'text-[#4A3631] hover:bg-[#FFF0F5]'
            }`}
          >
            <Sparkles className="h-3 w-3 shrink-0" />
            <span>{locale === 'vi' ? 'Kiếm 💗' : 'Earn 💗'}</span>
          </button>
        </div>
      </div>

      {/* GAME POPUP MODAL OVERLAY (Chibi Studio / Rooms / Heart Ledger) */}
      {activeSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 backdrop-blur-xs sm:items-center"
          onClick={() => setActiveSheet(null)}
        >
          <div
            className="max-h-[84dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-[#4A3631]/20 bg-[var(--bg-surface)] p-4 shadow-2xl sm:p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-extrabold text-[var(--text-primary)]">
                {activeSheet === 'chibi'
                  ? '👤 Chibi Studio'
                  : activeSheet === 'rooms'
                    ? locale === 'vi'
                      ? '🏠 4 Căn phòng Ourhome'
                      : '🏠 4 Ourhome Rooms'
                    : locale === 'vi'
                      ? '💗 Nhật ký kiếm Tim hôm nay'
                      : '💗 Today’s Heart Earnings'}
              </span>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Close modal"
                className="cursor-pointer rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeSheet === 'chibi' && <ChibiStudioCard />}

            {activeSheet === 'hearts' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-2xl bg-[#FFF5F8] px-3.5 py-2.5 dark:bg-[#1E2538]">
                  <span className="text-xs font-bold text-[var(--text-secondary)]">
                    {locale === 'vi' ? 'Đã kiếm hôm nay' : 'Earned today'}
                  </span>
                  <Badge tone="rose">+{totalEarnedToday} 💗</Badge>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/"
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 hover:border-[#08C9E8]/60"
                  >
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <MessageCircleHeart className="h-4 w-4 text-[#FF7FA3]" />
                      <span className="text-[11px] font-bold tabular-nums">{earnedToday.dailyQuestion}/80</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-[var(--text-primary)]">
                      {locale === 'vi' ? 'Câu hỏi ngày' : 'Daily Q'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">+30 ~ +50 💗</p>
                  </Link>

                  <Link
                    href="/"
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 hover:border-[#08C9E8]/60"
                  >
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <Camera className="h-4 w-4 text-[#08C9E8]" />
                      <span className="text-[11px] font-bold tabular-nums">{earnedToday.todayFrame}/60</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-[var(--text-primary)]">Today’s Frame</p>
                    <p className="text-[11px] text-[var(--text-muted)]">+30 💗 / ảnh</p>
                  </Link>

                  <Link
                    href="/"
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 hover:border-[#08C9E8]/60"
                  >
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <Heart className="h-4 w-4 text-rose-500" />
                      <span className="text-[11px] font-bold tabular-nums">{earnedToday.pulse}/25</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-[var(--text-primary)]">
                      {locale === 'vi' ? 'Nhịp tim' : 'Heart Pulse'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">+5 💗 (max 25/d)</p>
                  </Link>

                  <Link
                    href="/days"
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 hover:border-[#08C9E8]/60"
                  >
                    <div className="flex items-center justify-between text-[var(--text-muted)]">
                      <Mail className="h-4 w-4 text-[#075BEE] dark:text-[#08C9E8]" />
                      <span className="text-[11px] font-bold tabular-nums">{earnedToday.letter}/30</span>
                    </div>
                    <p className="mt-2 text-xs font-extrabold text-[var(--text-primary)]">
                      {locale === 'vi' ? 'Hộp thư' : 'Love Letters'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">+15 💗 / thư</p>
                  </Link>
                </div>
              </div>
            )}

            {activeSheet === 'rooms' && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {ROOM_ROADMAP.map((room) => {
                    const isUnlocked = unlockedRooms.includes(room.id);
                    const progress =
                      room.cost === 0 ? 100 : Math.min(100, Math.round((loveHearts / room.cost) * 100));
                    return (
                      <div
                        key={room.id}
                        className={`rounded-2xl border p-3.5 ${
                          isUnlocked
                            ? 'border-[#08C9E8]/50 bg-[#08C9E8]/8'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-extrabold text-[var(--text-primary)]">
                            {locale === 'vi' ? room.nameVi : room.nameEn}
                          </p>
                          <Badge tone={isUnlocked ? 'cyan' : 'neutral'}>
                            {isUnlocked ? (
                              <>
                                <Unlock className="mr-1 h-3 w-3" />
                                {locale === 'vi' ? 'Đã mở' : 'Unlocked'}
                              </>
                            ) : (
                              <>
                                <Lock className="mr-1 h-3 w-3" />
                                {room.cost.toLocaleString()} 💗
                              </>
                            )}
                          </Badge>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                          {locale === 'vi' ? room.descVi : room.descEn}
                        </p>
                        {!isUnlocked && (
                          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FF7FA3] to-[#08C9E8]"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-end border-t border-[var(--border-subtle)] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSheet(null);
                      setReplayIntro(true);
                    }}
                    className="cursor-pointer text-[11px] font-bold text-[#075BEE] hover:underline dark:text-[#08C9E8]"
                  >
                    {locale === 'vi' ? '📖 Xem lại Chương 1: Đón Mochi' : '📖 Replay Chapter 1 Intro'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chapter 1 Intro Overlay (Milestone 1.4) */}
      {((!loading && chapterStep < 3) || replayIntro) && (
        <ChapterIntroOverlay
          myName={myName}
          partnerName={partnerName}
          locale={locale}
          alreadyCompleted={chapterStep >= 3}
          onFinish={completeChapterIntro}
          onDismissReplay={() => setReplayIntro(false)}
        />
      )}
    </div>
  );
}
