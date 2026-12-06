'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { CalendarHeart, Camera, Heart } from 'lucide-react';
import {
  calculateRelationshipBreakdown,
  getAgeAndZodiac,
  getTodayIsoInTimezone,
  getUpcomingAutoMilestones,
} from '@bnus/core';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';

function getInitials(name: string, fallback: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CoupleHeroBanner() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const {
    startDate,
    myAvatarUrl,
    partnerAvatarUrl,
    coverPhotoUrl,
    myBirthday,
    partnerBirthday,
    setMyAvatarUrl,
    setPartnerAvatarUrl,
    setCoverPhotoUrl,
    setMyBirthday,
    setPartnerBirthday,
  } = useCoupleData();

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const myAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const partnerAvatarInputRef = useRef<HTMLInputElement | null>(null);

  const [showBreakdown, setShowBreakdown] = useState(false);
  const [editingBday, setEditingBday] = useState<'me' | 'partner' | null>(null);

  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const breakdown = calculateRelationshipBreakdown(startDate, todayIso);
  const nextAuto = getUpcomingAutoMilestones(startDate, todayIso)[0];

  const myName = user?.displayName ?? 'Quang Trí';
  const partnerName = partner?.displayName ?? 'Minh Thư';
  const myZodiac = myBirthday ? getAgeAndZodiac(myBirthday, todayIso) : null;
  const partnerZodiac = partnerBirthday ? getAgeAndZodiac(partnerBirthday, todayIso) : null;

  function readAndSet(file: File | undefined, cb: (url: string) => void) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') cb(reader.result);
    };
    reader.readAsDataURL(file);
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-card)]">
      {/* Top Full-Bleed Couple Wallpaper + Floating Glassmorphic Counter Ring */}
      <div
        className="relative flex min-h-[270px] flex-col items-center justify-center bg-cover bg-center px-4 pt-6 pb-16 sm:min-h-[320px]"
        style={
          coverPhotoUrl
            ? { backgroundImage: `url(${coverPhotoUrl})` }
            : {
                backgroundImage:
                  'linear-gradient(135deg, rgba(8,201,232,0.22) 0%, rgba(7,91,238,0.16) 45%, rgba(255,127,163,0.28) 100%)',
              }
        }
      >
        {/* Subtle scrim when real photo is set */}
        {coverPhotoUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/35"
          />
        )}

        {/* Top-Right 1-Tap Change Cover Photo Button */}
        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md transition-colors hover:bg-black/65"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>
              {coverPhotoUrl
                ? locale === 'vi'
                  ? 'Đổi ảnh nền'
                  : 'Change cover'
                : locale === 'vi'
                  ? 'Thêm ảnh nền 2 đứa'
                  : 'Add couple photo'}
            </span>
          </button>
          <input
            ref={coverInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              readAndSet(e.target.files?.[0], setCoverPhotoUrl);
              e.target.value = '';
            }}
            className="hidden"
          />
        </div>

        {/* Center Floating Counter Ring (Inspired by Been Together, elevated in BNUS Glassmorphism) */}
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          title={locale === 'vi' ? 'Chạm để đổi kiểu hiển thị ngày' : 'Tap to toggle date breakdown'}
          className="relative z-10 flex h-44 w-44 cursor-pointer flex-col items-center justify-center rounded-full border-[4px] border-[#FF7FA3]/85 bg-white/92 p-4 text-center shadow-[0_14px_40px_rgba(21,44,73,0.18)] backdrop-blur-md transition-transform hover:scale-[1.03] active:scale-95 sm:h-48 sm:w-48 dark:bg-[#0B2E50]/92"
        >
          <span className="text-xs font-bold tracking-wide text-[#FF7FA3]">
            {locale === 'vi' ? 'đang yêu' : 'together'}
          </span>

          {showBreakdown ? (
            <div className="my-1 space-y-0.5">
              <p className="text-2xl font-extrabold tracking-tight text-[#152C49] dark:text-white">
                {breakdown.years}y · {breakdown.months}m
              </p>
              <p className="text-xs font-bold text-[#075BEE] dark:text-[#08C9E8]">
                {breakdown.weeks}w · {breakdown.days}d
              </p>
            </div>
          ) : (
            <span
              className="my-0.5 bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-[52px]"
              style={{ backgroundImage: 'var(--brand-gradient)' }}
            >
              {breakdown.totalDays.toLocaleString()}
            </span>
          )}

          <span className="text-xs font-bold text-[#FF7FA3]">
            {locale === 'vi' ? 'ngày' : 'days'}
          </span>
          <span className="mt-1 text-[10px] font-semibold text-slate-400">
            {formatDate(startDate)}
          </span>
        </button>
      </div>

      {/* Bottom Curved Couple Strip: 2 Real Avatars + Real Names + Optional Age & Zodiac Pills */}
      <div className="relative -mt-10 rounded-t-[32px] bg-[var(--bg-surface)] px-4 pt-3 pb-5 sm:px-6">
        <div className="mx-auto grid max-w-md grid-cols-[1fr_auto_1fr] items-start gap-2 text-center">
          {/* My Avatar, Real Name & Zodiac */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => myAvatarInputRef.current?.click()}
              title={locale === 'vi' ? `Đổi ảnh đại diện ${myName}` : `Change ${myName} avatar`}
              className="group relative -mt-11 flex h-[74px] w-[74px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[4px] border-[var(--bg-surface)] bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-base font-extrabold text-white shadow-md transition-transform hover:scale-105"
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
                readAndSet(e.target.files?.[0], setMyAvatarUrl);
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
          </div>

          {/* Center Soft Rose Heart */}
          <div className="flex flex-col items-center pt-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF7FA3]/15 text-[#FF7FA3]">
              <Heart className="h-5 w-5 fill-[#FF7FA3]" />
            </span>
          </div>

          {/* Partner Avatar, Real Name & Zodiac */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => partnerAvatarInputRef.current?.click()}
              title={locale === 'vi' ? `Đổi ảnh đại diện ${partnerName}` : `Change ${partnerName} avatar`}
              className="group relative -mt-11 flex h-[74px] w-[74px] cursor-pointer items-center justify-center overflow-hidden rounded-full border-[4px] border-[var(--bg-surface)] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] text-base font-extrabold text-white shadow-md transition-transform hover:scale-105"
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
                readAndSet(e.target.files?.[0], setPartnerAvatarUrl);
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
          </div>
        </div>

        {/* Inline Birthday Picker for Age & Zodiac */}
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

        {/* Subtle Next Milestone Link */}
        {nextAuto && (
          <div className="mt-4 flex items-center justify-center">
            <Link
              href="/days"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[#08C9E8] hover:text-[var(--text-primary)]"
            >
              <CalendarHeart className="h-3.5 w-3.5 text-[#075BEE] dark:text-[#08C9E8]" />
              <span>
                {locale === 'vi' ? 'Sắp tới:' : 'Next:'}{' '}
                <strong className="text-[var(--text-primary)]">
                  {nextAuto.kind === 'hundred_days'
                    ? `${nextAuto.milestoneNumber.toLocaleString()} ${locale === 'vi' ? 'ngày' : 'days'}`
                    : `${nextAuto.milestoneNumber} ${locale === 'vi' ? 'năm' : 'years'}`}
                </strong>{' '}
                · {nextAuto.daysLeft}d
              </span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
