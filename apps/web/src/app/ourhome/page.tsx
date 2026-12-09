'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Camera,
  Heart,
  Home,
  Lock,
  Mail,
  MessageCircleHeart,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ChibiStudioCard } from '@/components/ourhome/ChibiStudioCard';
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
      <div className="flex aspect-[16/9] w-full items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[#FFF8EC] text-xs font-bold text-[#4A3631]/70">
        Đang mở Phòng Khách 2D...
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

export default function OurhomePage() {
  const { locale } = useI18n();
  const { mode, user, partner } = useAuth();
  const { myMood, partnerMood } = useCoupleData();
  const { myFrame, partnerFrame } = useRituals();
  const {
    loveHearts,
    unlockedRooms,
    dailyHeartLedger,
    myChibi,
    partnerChibi,
    todayIso,
    loading,
  } = useOurhome();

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

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Wallet Hero Card */}
      <Card className="relative overflow-hidden border-[#FF7FA3]/35 bg-gradient-to-br from-[#FFF5F8] via-[var(--bg-surface)] to-[#F0FAFF] dark:from-[#1A2438] dark:via-[var(--bg-surface)] dark:to-[#0F263D]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="rose">
                <Home className="mr-1 h-3 w-3" />
                Ourhome · Mốc 1.3
              </Badge>
              <Badge tone="cyan">
                {mode === 'live'
                  ? locale === 'vi'
                    ? 'Đồng bộ Supabase'
                    : 'Live Sync'
                  : 'Sandbox'}
              </Badge>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              {locale === 'vi' ? 'Ví Tim chung của hai đứa' : 'Our Shared Heart Wallet'}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {locale === 'vi'
                ? 'Mọi tương tác ngoài BNUS đều tự động cộng 💗 vào đây để mở phòng, mua nội thất và chăm đàn thú cưng.'
                : 'Every BNUS interaction automatically adds 💗 here to unlock rooms, decor, and pet care.'}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-[#FF7FA3]/40 bg-[var(--bg-surface)]/90 px-4 py-3 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF7FA3] to-[#FF5C8D] text-white shadow-sm">
              <Heart className="h-5 w-5 fill-white" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[var(--text-muted)]">
                {locale === 'vi' ? 'Tổng Tim hiện có' : 'Total Hearts'}
              </p>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {loading ? '...' : loveHearts.toLocaleString()} <span className="text-base">💗</span>
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* PixiJS 2D Living Lounge Stage (Milestone 1.3) */}
      <Card>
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
          locale={locale}
        />
      </Card>

      {/* Chibi Studio (Milestone 1.2) */}
      <ChibiStudioCard />

      {/* Today's Heart Earnings */}
      <Card className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#08C9E8]" />
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Nguồn kiếm 💗 hôm nay' : 'Today’s Heart Earnings'}
            </h2>
          </div>
          <Badge tone="cyan">
            +{totalEarnedToday} 💗 {locale === 'vi' ? 'hôm nay' : 'today'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Link
            href="/"
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 transition-colors hover:border-[#08C9E8]/60"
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
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 transition-colors hover:border-[#08C9E8]/60"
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
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 transition-colors hover:border-[#08C9E8]/60"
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
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 transition-colors hover:border-[#08C9E8]/60"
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
      </Card>

      {/* 4 Rooms Unlock Roadmap */}
      <Card className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
            {locale === 'vi' ? '4 Căn phòng của Ourhome' : '4 Ourhome Rooms'}
          </h2>
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {locale === 'vi'
              ? 'Mốc 1.4 (Màn mở đầu Chương 1: Đón Mochi) sắp lên sóng'
              : 'Milestone 1.4 (Chapter 1 Intro: Adopting Mochi) coming next'}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {ROOM_ROADMAP.map((room) => {
            const isUnlocked = unlockedRooms.includes(room.id);
            const progress = room.cost === 0 ? 100 : Math.min(100, Math.round((loveHearts / room.cost) * 100));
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
                      className="h-full rounded-full bg-gradient-to-r from-[#FF7FA3] to-[#08C9E8] transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
