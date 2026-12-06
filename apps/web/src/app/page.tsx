'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarHeart,
  Cloud,
  Coffee,
  Compass,
  Flame,
  Heart,
  HeartHandshake,
  ImagePlus,
  MapPin,
  ShieldCheck,
  Smile,
  Sparkles,
  Target,
  UtensilsCrossed,
} from 'lucide-react';
import {
  calculateRelationshipBreakdown,
  formatDistance,
  getTodayIsoInTimezone,
  getUpcomingAutoMilestones,
  haversineMeters,
  type MoodOption,
} from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CoupleAvatars } from '@/components/ui/CoupleAvatars';
import { TactilePulseBar } from '@/components/rituals/TactilePulseBar';
import { DailyQuestionCard } from '@/components/rituals/DailyQuestionCard';
import { TodaysFrameCard } from '@/components/rituals/TodaysFrameCard';
import { OnThisDayAndRhythm } from '@/components/rituals/OnThisDayAndRhythm';
import { CompanionPetCard } from '@/components/phase09/CompanionPetCard';
import { LoveLettersCard } from '@/components/phase09/LoveLettersCard';
import { UsTasteCards } from '@/components/phase10/UsTasteCards';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useMemories } from '@/providers/MemoriesProvider';
import { useMapData } from '@/providers/MapProvider';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';

const SAMPLE_SPOTS = [
  { id: 1, name: "Pizza 4P's Phú Mỹ Hưng", district: 'Quận 7', dist: 210, tried: true },
  { id: 2, name: 'The Running Bean Crescent', district: 'Quận 7', dist: 390, tried: true },
  { id: 3, name: 'Dimsum Bảo Ký', district: 'Quận 5', dist: 6250, tried: false },
];

const MOOD_ITEMS: { id: MoodOption; icon: React.ComponentType<{ className?: string }>; tone: string }[] = [
  { id: 'happy', icon: Smile, tone: 'text-emerald-600 dark:text-emerald-400' },
  { id: 'missing_you', icon: Heart, tone: 'text-[#FF7FA3]' },
  { id: 'relaxed', icon: Coffee, tone: 'text-[#08C9E8]' },
  { id: 'focused', icon: Target, tone: 'text-[#075BEE] dark:text-[#08C9E8]' },
  { id: 'excited', icon: Sparkles, tone: 'text-amber-500' },
  { id: 'need_hug', icon: HeartHandshake, tone: 'text-rose-500' },
];

export default function TogetherPage() {
  const { t, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const { startDate, milestones, myMood, myMoodUpdatedLabel, partnerMood, partnerMoodUpdatedLabel, setMyMood } =
    useCoupleData();
  const { memories } = useMemories();
  const { myPrecision, partnerIsStale, places, referenceCoords } = useMapData();
  const myName = user?.displayName ?? 'Quang Trí';
  const partnerName = partner?.displayName ?? 'Minh Thư';
  const sharedMemories = memories.filter((m) => m.visibility === 'shared');
  const nearbyPlaces = places
    .map((p) => ({ ...p, dist: haversineMeters(referenceCoords, p.coords) }))
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3);

  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const breakdown = calculateRelationshipBreakdown(startDate, todayIso);
  const nextAuto = getUpcomingAutoMilestones(startDate, todayIso)[0];

  const myMoodMeta = MOOD_ITEMS.find((m) => m.id === myMood) ?? MOOD_ITEMS[0];
  const partnerMoodMeta = MOOD_ITEMS.find((m) => m.id === partnerMood) ?? MOOD_ITEMS[2];
  const MyMoodIcon = myMoodMeta.icon;
  const PartnerMoodIcon = partnerMoodMeta.icon;

  return (
    <CoupleSpaceGate>
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left 7-column Hero, Couple Mood & Recent Memories */}
      <div className="space-y-5 lg:col-span-7 lg:space-y-6">
        <Card elevated className="bnus-hero-surface border-[#08C9E8]/25 p-6 lg:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <CoupleAvatars editable size="md" />
              <div>
                <Badge tone="rose" className="mb-1.5">
                  {t.brand.descriptor} · {t.brand.slogan}
                </Badge>
                <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] lg:text-xl">
                  {myName} &amp; {partnerName}
                </h2>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.together.since} {formatDate(startDate)}
                </p>
              </div>
            </div>

            <Link
              href="/days"
              className="rounded-2xl bg-[var(--bg-surface)]/85 px-5 py-4 text-left backdrop-blur transition-transform hover:scale-[1.02] sm:text-right"
            >
              <div
                className="bg-clip-text text-4xl font-extrabold tracking-tight text-transparent lg:text-5xl"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                {breakdown.totalDays.toLocaleString()}
              </div>
              <div className="mt-1 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                {t.together.daysLabel}
              </div>
            </Link>
          </div>

          {nextAuto && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)]/70 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <CalendarHeart className="h-4 w-4 text-[#075BEE] dark:text-[#08C9E8]" />
                <span>
                  {t.together.nextMilestone}:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {nextAuto.kind === 'hundred_days'
                      ? `${nextAuto.milestoneNumber.toLocaleString()} ${t.daysExtra.days}`
                      : `${nextAuto.milestoneNumber} ${t.daysExtra.years}`}{' '}
                    ({nextAuto.daysLeft}d)
                  </strong>
                </span>
              </div>
              <Link href="/days">
                <Button variant="soft" size="sm">
                  {t.nav.days}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          )}
        </Card>

        {/* Phase 08.4 — Tactile Pulse & Micro-Burst Bar */}
        <TactilePulseBar />

        {/* Phase 08.1 — Daily Question (Blind Mutual Reveal) */}
        <DailyQuestionCard />

        {/* Phase 08.2 — Today's Frame + 4 Curated Frames */}
        <TodaysFrameCard />

        {/* Phase 08.3 — Weekly Rhythm & On This Day */}
        <OnThisDayAndRhythm />

        {/* Phase 09 — Time Capsule & Open When Letters */}
        <LoveLettersCard />

        {/* Couple Mood (Inspired by Private Space for Love, 100% Lucide + BNUS palette) */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.mood.sectionTitle}</h3>
              <p className="text-xs text-[var(--text-muted)]">{t.mood.tapHint}</p>
            </div>
            <Badge tone="rose">
              <Flame className="h-3.5 w-3.5" />
              {breakdown.years}y {breakdown.months}m
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-2xl border border-[#08C9E8]/30 bg-[var(--bg-subtle)] p-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-surface)] shadow-sm">
                <MyMoodIcon className={`h-5 w-5 ${myMoodMeta.tone}`} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)]">{myName}</p>
                <p className="text-sm font-bold text-[var(--text-primary)]">{t.mood[myMood]}</p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {myMoodUpdatedLabel === 'now' ? t.mood.justNow : myMoodUpdatedLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--bg-surface)] shadow-sm">
                <PartnerMoodIcon className={`h-5 w-5 ${partnerMoodMeta.tone}`} />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--text-muted)]">{partnerName}</p>
                <p className="text-sm font-bold text-[var(--text-primary)]">{t.mood[partnerMood]}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{partnerMoodUpdatedLabel}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {MOOD_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = myMood === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMyMood(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-[#08C9E8] bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#08C9E8]/50'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${item.tone}`} />
                  <span>{t.mood[item.id]}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Recent Memories Preview */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.together.latestMemories}</h3>
              <p className="text-xs text-[var(--text-muted)]">{t.memories.driveStatusDesc}</p>
            </div>
            <Link href="/memories">
              <Button variant="soft" size="sm">
                {t.common.viewAll}
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sharedMemories.slice(0, 2).map((item) => {
              const cover = item.photos[0];
              return (
                <Link
                  key={item.id}
                  href="/memories"
                  className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition-colors hover:border-[#08C9E8]"
                >
                  <div
                    className="flex h-36 items-end bg-cover bg-center p-4 text-white"
                    style={{
                      backgroundImage: cover?.previewUrl ? `url(${cover.previewUrl})` : cover?.fallbackGradient,
                    }}
                  >
                    <div>
                      <p className="text-sm font-bold">{item.title}</p>
                      <p className="text-xs opacity-90">
                        {formatDate(item.takenAt)} · {item.photos.length} photos
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 text-xs text-[var(--text-secondary)]">
                    <span className="truncate">{item.caption}</span>
                    <Cloud className="h-4 w-4 shrink-0 text-emerald-500" />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Right 5-column Couple Stats Bento, Companion Pet, Location & Saved Food Spots */}
      <div className="space-y-5 lg:col-span-5 lg:space-y-6">
        {/* Phase 09 — BNUS Minimalist Companion Pet */}
        <CompanionPetCard />

        {/* Phase 10 — Us Profile & Taste Cards */}
        <UsTasteCards />

        {/* Couple Stats 2x2 Bento */}
        <div className="grid grid-cols-2 gap-3.5">
          <Link href="/map">
            <Card className="h-full space-y-1 transition-colors hover:border-[#08C9E8]">
              <p className="text-xs font-semibold text-[var(--text-muted)]">{t.daysExtra.statsPlaces}</p>
              <p className="text-2xl font-extrabold text-[#075BEE] dark:text-[#08C9E8]">{places.length}</p>
            </Card>
          </Link>
          <Link href="/memories">
            <Card className="h-full space-y-1 transition-colors hover:border-[#FF7FA3]">
              <p className="text-xs font-semibold text-[var(--text-muted)]">{t.daysExtra.statsMemories}</p>
              <p className="text-2xl font-extrabold text-[#FF7FA3]">{sharedMemories.length}</p>
            </Card>
          </Link>
          <Link href="/days">
            <Card className="h-full space-y-1 transition-colors hover:border-[#08C9E8]">
              <p className="text-xs font-semibold text-[var(--text-muted)]">{t.daysExtra.statsMilestones}</p>
              <p className="text-2xl font-extrabold text-[var(--text-primary)]">{milestones.length + 2}</p>
            </Card>
          </Link>
          <Link href="/days">
            <Card className="h-full space-y-1 transition-colors hover:border-[#08C9E8]">
              <p className="text-xs font-semibold text-[var(--text-muted)]">{t.daysExtra.statsStreak}</p>
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {breakdown.years}y {breakdown.months}m
              </p>
            </Card>
          </Link>
        </div>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#08C9E8]" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.together.locationTitle}</h3>
            </div>
            <Link href="/map">
              <Button variant="ghost" size="sm">
                {t.nav.map}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3">
              <span className="text-sm font-semibold">{myName}</span>
              <Badge tone={myPrecision === 'off' ? 'neutral' : 'cyan'}>
                {myPrecision === 'off'
                  ? t.together.locationOff
                  : myPrecision === 'approximate'
                    ? t.map.modeApprox
                    : t.map.modeExact}
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3">
              <span className="text-sm font-semibold">{partnerName}</span>
              <Badge tone={partnerIsStale ? 'amber' : 'cyan'}>
                {partnerIsStale ? t.together.locationStale : t.together.locationLive}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <Link href="/map" className="block">
              <Button variant="primary" className="w-full">
                <Compass className="h-4 w-4" />
                {t.together.quickPin}
              </Button>
            </Link>
            <Link href="/memories" className="block">
              <Button variant="soft" className="w-full">
                <ImagePlus className="h-4 w-4" />
                {t.together.quickMemory}
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-5 w-5 text-[#FF7FA3]" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.together.nearbyPlaces}</h3>
            </div>
            <Link href="/map">
              <Button variant="soft" size="sm">
                <MapPin className="h-3.5 w-3.5" />
                Map
              </Button>
            </Link>
          </div>

          <div className="space-y-2.5">
            {nearbyPlaces.map((spot) => (
              <Link
                key={spot.id}
                href="/map"
                className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 transition-colors hover:border-[var(--bn-cyan)]"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{spot.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {spot.district} · {formatDistance(spot.dist)}
                  </p>
                </div>
                <Badge tone={spot.status === 'tried' ? 'emerald' : 'amber'}>
                  {spot.status === 'tried' ? t.map.statusTried : t.map.statusWant}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
    </CoupleSpaceGate>
  );
}
