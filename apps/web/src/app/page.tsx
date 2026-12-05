'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarHeart,
  Cloud,
  Compass,
  Heart,
  ImagePlus,
  MapPin,
  ShieldCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { calculateDaysTogether, formatDistance } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

const SAMPLE_SPOTS = [
  { id: 1, name: "Pizza 4P's Phú Mỹ Hưng", district: 'Quận 7', dist: 210, tried: true },
  { id: 2, name: 'The Running Bean Crescent', district: 'Quận 7', dist: 390, tried: true },
  { id: 3, name: 'Dimsum Bảo Ký', district: 'Quận 5', dist: 6250, tried: false },
];

export default function TogetherPage() {
  const { locale, t, formatDate } = useI18n();
  const days = calculateDaysTogether('2022-08-02', '2026-12-05');

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left 7-column Hero & Recent Memories (Desktop Bento) */}
      <div className="space-y-5 lg:col-span-7 lg:space-y-6">
        <Card elevated className="bnus-hero-surface border-[#08C9E8]/25 p-6 lg:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center -space-x-3">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] text-base font-extrabold text-white shadow-md"
                  style={{ background: 'var(--brand-gradient)' }}
                >
                  QT
                </div>
                <div className="z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-surface)] text-[#FF7FA3] shadow-sm">
                  <Heart className="h-4 w-4 fill-[#FF7FA3]" />
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[var(--bg-surface)] bg-gradient-to-br from-[#FF7FA3] to-[#F43F5E] text-base font-extrabold text-white shadow-md">
                  MT
                </div>
              </div>
              <div>
                <Badge tone="rose" className="mb-1.5">
                  {t.brand.descriptor} · {t.brand.slogan}
                </Badge>
                <h2 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] lg:text-xl">
                  Quang Trí (Bryan) &amp; Minh Thư (Krystal)
                </h2>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  {t.together.since} {formatDate('2022-08-02')}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg-surface)]/80 px-5 py-4 text-left backdrop-blur sm:text-right">
              <div
                className="bg-clip-text text-4xl font-extrabold tracking-tight text-transparent lg:text-5xl"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                {days.toLocaleString()}
              </div>
              <div className="mt-1 text-xs font-bold tracking-wider text-[var(--text-muted)] uppercase">
                {t.together.daysLabel}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)]/70 pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <CalendarHeart className="h-4 w-4 text-[#075BEE] dark:text-[#08C9E8]" />
              <span>
                {t.together.nextMilestone}:{' '}
                <strong className="text-[var(--text-primary)]">
                  {locale === 'vi' ? 'Kỷ niệm 1.600 ngày (còn 14 ngày)' : '1,600 Days Together (in 14 days)'}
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
            <div className="group overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
              <div
                className="flex h-40 items-end p-4 text-white"
                style={{ background: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 58%, #FF7FA3 100%)' }}
              >
                <div>
                  <p className="text-sm font-bold">
                    {locale === 'vi' ? 'Chuyến đi Đà Lạt cuối thu' : 'Late Autumn Trip to Da Lat'}
                  </p>
                  <p className="text-xs opacity-90">{formatDate('2026-12-02')} · WebP 420 KB</p>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3 text-xs text-[var(--text-secondary)]">
                <span className="truncate">
                  {locale === 'vi' ? 'Cacao nóng 6h sáng ngắm sương mù' : '6 AM hot cocoa in the mist'}
                </span>
                <Cloud className="h-4 w-4 shrink-0 text-emerald-500" />
              </div>
            </div>

            <div className="group overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
              <div
                className="flex h-40 items-end p-4 text-white"
                style={{ background: 'linear-gradient(135deg, #152C49 0%, #075BEE 55%, #08C9E8 100%)' }}
              >
                <div>
                  <p className="text-sm font-bold">
                    {locale === 'vi' ? 'Date tối Quận 7 — Hồ Bán Nguyệt' : 'District 7 Night Date — Crescent Lake'}
                  </p>
                  <p className="text-xs opacity-90">{formatDate('2026-11-24')} · WebP 385 KB</p>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3 text-xs text-[var(--text-secondary)]">
                <span className="truncate">
                  {locale === 'vi' ? "Đi dạo gió mát rồi ghé Pizza 4P's" : "Evening breeze & Pizza 4P's"}
                </span>
                <Cloud className="h-4 w-4 shrink-0 text-emerald-500" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Right 5-column Location & Saved Food Spots */}
      <div className="space-y-5 lg:col-span-5 lg:space-y-6">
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
              <span className="text-sm font-semibold">Quang Trí (Bryan)</span>
              <Badge tone="neutral">{t.together.locationOff}</Badge>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3">
              <span className="text-sm font-semibold">Minh Thư (Krystal)</span>
              <Badge tone="cyan">{t.together.locationLive}</Badge>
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
            {SAMPLE_SPOTS.map((spot) => (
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
                <Badge tone={spot.tried ? 'emerald' : 'amber'}>
                  {spot.tried ? t.map.statusTried : t.map.statusWant}
                </Badge>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
