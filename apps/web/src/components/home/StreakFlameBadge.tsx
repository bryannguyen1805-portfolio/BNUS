'use client';

import React, { useMemo, useState } from 'react';
import { Check, Clock, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { computeCoupleStreak, type StreakTier } from '@bnus/core';
import { useI18n } from '@/providers/LocaleProvider';
import { useRituals } from '@/providers/RitualsProvider';

interface StreakFlameBadgeProps {
  myName: string;
  partnerName: string;
}

const TIER_STYLES: Record<
  StreakTier,
  {
    gradStart: string;
    gradMid: string;
    gradEnd: string;
    innerColor: string;
    pillBg: string;
    pillBorder: string;
    textColor: string;
    glow: string;
    labelVi: string;
    labelEn: string;
  }
> = {
  idle: {
    gradStart: '#CBD5E1',
    gradMid: '#94A3B8',
    gradEnd: '#64748B',
    innerColor: '#E2E8F0',
    pillBg: 'bg-slate-100/90 dark:bg-slate-800/70',
    pillBorder: 'border-slate-200 dark:border-slate-700',
    textColor: 'text-slate-600 dark:text-slate-300',
    glow: '',
    labelVi: 'Chưa nhóm lửa',
    labelEn: 'Unlit Spark',
  },
  amber: {
    gradStart: '#FDE047',
    gradMid: '#F59E0B',
    gradEnd: '#EA580C',
    innerColor: '#FEF9C3',
    pillBg: 'bg-amber-50/95 dark:bg-amber-500/15',
    pillBorder: 'border-amber-300/80 dark:border-amber-400/35',
    textColor: 'text-amber-700 dark:text-amber-300',
    glow: 'shadow-[0_4px_14px_rgba(245,158,11,0.25)]',
    labelVi: 'Lửa Vàng ấm',
    labelEn: 'Warm Amber Flame',
  },
  orange: {
    gradStart: '#FDBA74',
    gradMid: '#F97316',
    gradEnd: '#EF4444',
    innerColor: '#FFEDD5',
    pillBg: 'bg-orange-50/95 dark:bg-orange-500/15',
    pillBorder: 'border-orange-300/85 dark:border-orange-400/40',
    textColor: 'text-orange-600 dark:text-orange-300',
    glow: 'shadow-[0_4px_16px_rgba(249,115,22,0.3)]',
    labelVi: 'Lửa Cam rực',
    labelEn: 'Blazing Orange',
  },
  rose: {
    gradStart: '#FF9EBB',
    gradMid: '#FF5C8D',
    gradEnd: '#8B5CF6',
    innerColor: '#FFE4EC',
    pillBg: 'bg-rose-50/95 dark:bg-rose-500/15',
    pillBorder: 'border-[#FF7FA3]/70 dark:border-[#FF7FA3]/40',
    textColor: 'text-rose-600 dark:text-[#FF9EBB]',
    glow: 'shadow-[0_4px_18px_rgba(255,127,163,0.35)]',
    labelVi: 'Lửa Hồng–Tím',
    labelEn: 'Rose-Violet Flame',
  },
  cyan: {
    gradStart: '#67E8F9',
    gradMid: '#08C9E8',
    gradEnd: '#075BEE',
    innerColor: '#ECFEFF',
    pillBg: 'bg-cyan-50/95 dark:bg-[#08C9E8]/15',
    pillBorder: 'border-[#08C9E8]/75 dark:border-[#08C9E8]/45',
    textColor: 'text-[#075BEE] dark:text-[#08C9E8]',
    glow: 'shadow-[0_4px_20px_rgba(8,201,232,0.38)]',
    labelVi: 'Lửa Cyan Huyền thoại',
    labelEn: 'Legendary Cyan',
  },
};

function TikTokFlameSvg({
  tier,
  waiting,
  size = 20,
}: {
  tier: StreakTier;
  waiting: boolean;
  size?: number;
}) {
  const effectiveTier: StreakTier = waiting && tier === 'idle' ? 'amber' : tier;
  const palette = TIER_STYLES[effectiveTier];
  const gradId = `bnus-flame-${effectiveTier}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={waiting ? 'animate-pulse' : effectiveTier !== 'idle' ? 'drop-shadow-sm' : ''}
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="2" x2="12" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.gradStart} />
          <stop offset="55%" stopColor={palette.gradMid} />
          <stop offset="100%" stopColor={palette.gradEnd} />
        </linearGradient>
      </defs>
      {/* Outer TikTok-inspired dynamic flame */}
      <path
        d="M12.7 2.2c.2 2.9-1.1 4.8-2.6 6.5-1.2 1.4-2.1 2.5-2.1 4.3 0 1.1.5 2 1.2 2.6-.5-.9-.4-2.1.4-3.1.5-.6 1.2-1.2 1.7-2 .3 1.3 1.2 2.1 1.9 3 .7.9 1.1 1.8.8 3 .9-.6 1.7-1.7 1.7-3.3 0-1.6-.8-3-1.6-4.2 2.2 1.3 3.9 3.6 3.9 6.5 0 3.9-3.1 6.5-7 6.5s-7-2.6-7-6.5c0-2.8 1.5-5.1 3.3-7.1 1.6-1.8 3.2-3.5 3.4-6.2.7.2 1.4.1 2-.4Z"
        fill={`url(#${gradId})`}
      />
      {/* Bright inner core */}
      <path
        d="M12 13.3c-.9 1-1.6 2-1.6 3.3 0 1.4 1 2.4 2.2 2.4 1.3 0 2.2-1 2.2-2.4 0-1.5-.9-2.4-1.8-3.4-.3-.3-.7-.3-1 .1Z"
        fill={palette.innerColor}
        opacity={effectiveTier === 'idle' ? 0.5 : 0.92}
      />
    </svg>
  );
}

export function StreakFlameBadge({ myName, partnerName }: StreakFlameBadgeProps) {
  const { locale } = useI18n();
  const { todayIso, bothCompletedDates, meActiveToday, partnerActiveToday } = useRituals();
  const [open, setOpen] = useState(false);

  const streak = useMemo(
    () =>
      computeCoupleStreak({
        bothCompletedDates,
        todayIso,
        meActiveToday,
        partnerActiveToday,
        gracePerWeek: 3,
      }),
    [bothCompletedDates, todayIso, meActiveToday, partnerActiveToday]
  );

  const isWaiting =
    streak.todayStatus === 'waiting_partner' || streak.todayStatus === 'waiting_me';
  const displayTier: StreakTier =
    streak.tier === 'idle' && isWaiting ? 'amber' : streak.tier;
  const style = TIER_STYLES[displayTier];

  const statusHeadline =
    streak.todayStatus === 'lit'
      ? locale === 'vi'
        ? 'Cả hai đã thắp lửa hôm nay!'
        : 'Both lit the flame today!'
      : streak.todayStatus === 'waiting_partner'
        ? locale === 'vi'
          ? `Bạn đã thắp · Đang đợi ${partnerName}`
          : `You lit it · Waiting for ${partnerName}`
        : streak.todayStatus === 'waiting_me'
          ? locale === 'vi'
            ? `${partnerName} đã thắp · Chạm để giữ chuỗi!`
            : `${partnerName} lit it · Tap to keep streak!`
          : locale === 'vi'
            ? 'Cả hai cùng tương tác để thắp lửa'
            : 'Interact together to ignite today';

  return (
    <div className="relative mt-1.5 flex flex-col items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        title={statusHeadline}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold transition-all hover:scale-105 active:scale-95 ${style.pillBg} ${style.pillBorder} ${style.textColor} ${style.glow}`}
      >
        <TikTokFlameSvg tier={streak.tier} waiting={isWaiting} size={16} />
        <span className="tabular-nums">{streak.currentStreak}</span>
        {isWaiting && (
          <Clock className="h-3 w-3 opacity-80" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="absolute top-full left-1/2 z-30 mt-2 w-64 -translate-x-1/2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left shadow-xl sm:w-72">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${style.pillBg} ${style.pillBorder}`}>
                <TikTokFlameSvg tier={streak.tier} waiting={isWaiting} size={22} />
              </div>
              <div>
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  {streak.currentStreak}{' '}
                  {locale === 'vi' ? 'ngày giữ lửa' : 'day streak'}
                </p>
                <p className={`text-[11px] font-bold ${style.textColor}`}>
                  {locale === 'vi' ? style.labelVi : style.labelEn}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close streak details"
              className="cursor-pointer rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="mt-2.5 rounded-xl bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
            {statusHeadline}
          </p>

          {/* Today check-in status for both partners */}
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 ${
                streak.meActiveToday
                  ? 'border-emerald-300/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              {streak.meActiveToday ? <Check className="h-3 w-3 shrink-0" /> : <Clock className="h-3 w-3 shrink-0" />}
              <span className="truncate">{myName}</span>
            </div>
            <div
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 ${
                streak.partnerActiveToday
                  ? 'border-emerald-300/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
              }`}
            >
              {streak.partnerActiveToday ? <Check className="h-3 w-3 shrink-0" /> : <Clock className="h-3 w-3 shrink-0" />}
              <span className="truncate">{partnerName}</span>
            </div>
          </div>

          {/* Best streak + Grace shields (3/week) + Next tier */}
          <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1 font-semibold">
              <Trophy className="h-3 w-3 text-amber-500" />
              {locale === 'vi' ? `Kỷ lục: ${streak.bestStreak}` : `Best: ${streak.bestStreak}`}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold">
              <Shield className="h-3 w-3 text-[#FF7FA3]" />
              {locale === 'vi'
                ? `${streak.graceRemainingThisWeek}/${streak.gracePerWeek} khiên tuần`
                : `${streak.graceRemainingThisWeek}/${streak.gracePerWeek} shields`}
            </span>
          </div>
          <p className="mt-1 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <Sparkles className="h-3 w-3 shrink-0 text-[#08C9E8]" />
            {locale === 'vi'
              ? `Mốc lửa tiếp theo: ${streak.nextMilestone} ngày · Tự bảo vệ tối đa 3 ngày/tuần.`
              : `Next flame tier: ${streak.nextMilestone} days · Up to 3 grace days/week.`}
          </p>
        </div>
      )}
    </div>
  );
}
