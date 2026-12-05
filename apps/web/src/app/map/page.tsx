'use client';

import React, { useState } from 'react';
import { Compass, ExternalLink, MapPin, Navigation, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import type { LocationPrecision } from '@bnus/core';
import { formatDistance } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

const SPOTS = [
  { id: 1, name: "Pizza 4P's Phú Mỹ Hưng", district: 'Quận 7', dist: 210, lat: 10.7289, lng: 106.7186, tried: true },
  { id: 2, name: 'The Running Bean Crescent', district: 'Quận 7', dist: 390, lat: 10.7271, lng: 106.7224, tried: true },
  { id: 3, name: 'Lẩu Bò Nhà Gỗ Q7', district: 'Quận 7', dist: 640, lat: 10.7332, lng: 106.7138, tried: false },
  { id: 4, name: 'Dimsum Bảo Ký', district: 'Quận 5', dist: 6250, lat: 10.7541, lng: 106.6634, tried: false },
];

export default function MapPage() {
  const { t } = useI18n();
  const [precision, setPrecision] = useState<LocationPrecision>('off');

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left 4-col Split Panel on Desktop */}
      <div className="space-y-5 lg:col-span-4">
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#08C9E8]" />
              <h2 className="text-sm font-bold text-[var(--text-primary)]">{t.map.sharingTitle}</h2>
            </div>
            <Badge tone={precision === 'off' ? 'neutral' : 'cyan'}>
              {precision === 'off'
                ? t.map.modeOff
                : precision === 'approximate'
                  ? t.map.modeApprox
                  : t.map.modeExact}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1.5">
            {(['off', 'approximate', 'exact'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPrecision(mode)}
                className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-bold transition-all ${
                  precision === mode
                    ? 'bg-[var(--bg-surface)] text-[#075BEE] shadow-sm dark:text-[#08C9E8]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode === 'off' ? t.map.modeOff : mode === 'approximate' ? t.map.modeApprox : t.map.modeExact}
              </button>
            ))}
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t.map.privacyNote}</p>
        </Card>

        <Card className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-[#FF7FA3]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.map.savedPlacesTitle}</h3>
            </div>
            <Badge tone="cyan">{SPOTS.length}</Badge>
          </div>

          <div className="space-y-2.5">
            {SPOTS.map((spot) => (
              <div
                key={spot.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">{spot.name}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {spot.district} · {formatDistance(spot.dist)}
                  </p>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${spot.lat},${spot.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.map.directions}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[#075BEE] shadow-sm transition-colors hover:bg-[#08C9E8]/15 dark:text-[#08C9E8]"
                >
                  <Navigation className="h-4 w-4" />
                </a>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Right 8-col Full-Height Map Stage (Ready for MapLibre GL in Phase 06) */}
      <Card elevated className="flex min-h-[420px] flex-col justify-between p-6 lg:col-span-8 lg:min-h-[640px]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">{t.map.title}</h2>
            <p className="text-xs text-[var(--text-secondary)]">{t.map.subtitle}</p>
          </div>
          <Badge tone="cyan">MapLibre GL · OpenFreeMap · Phase 06</Badge>
        </div>

        <div className="bnus-hero-surface my-6 flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-[#08C9E8]/40 p-8 text-center">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ background: 'var(--brand-gradient)' }}
          >
            <Compass className="h-7 w-7" />
          </div>
          <p className="text-base font-bold text-[var(--text-primary)]">
            MapLibre Interactive Canvas (Zoom / Pan / Full Map)
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
            {t.common.comingSoonPhase} — Phase 06: Realtime GPS sync, Haversine nearby food pins &amp; Google Maps
            deeplink.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <a
              href="https://www.google.com/maps/dir/?api=1&destination=10.7289,106.7186"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="primary" size="sm">
                <MapPin className="h-4 w-4" />
                {t.map.directions}
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </a>
          </div>
        </div>
      </Card>
    </div>
  );
}
