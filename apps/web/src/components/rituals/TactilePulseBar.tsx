'use client';

import React, { useRef, useState } from 'react';
import { Coffee, Heart, Moon, Sparkles, Star } from 'lucide-react';
import type { MicroBurstKind } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';

const BURST_OPTIONS: {
  kind: MicroBurstKind;
  icon: React.ComponentType<{ className?: string }>;
  labelVi: string;
  labelEn: string;
  colorClass: string;
}[] = [
  { kind: 'heart', icon: Heart, labelVi: 'Thương', labelEn: 'Love', colorClass: 'text-[#FF7FA3]' },
  { kind: 'sparkle', icon: Sparkles, labelVi: 'Tỏa sáng', labelEn: 'Spark', colorClass: 'text-[#08C9E8]' },
  { kind: 'coffee', icon: Coffee, labelVi: 'Cà phê', labelEn: 'Coffee', colorClass: 'text-amber-500' },
  { kind: 'moon', icon: Moon, labelVi: 'Ngủ ngon', labelEn: 'Goodnight', colorClass: 'text-indigo-400' },
  { kind: 'star', icon: Star, labelVi: 'Tuyệt vời', labelEn: 'Star', colorClass: 'text-[#075BEE] dark:text-[#08C9E8]' },
];

export function TactilePulseBar() {
  const { locale } = useI18n();
  const { partner } = useAuth();
  const { touchCountToday, warmGlowActive, recentBursts, sendTactilePulse, sendMicroBurst } =
    useRituals();

  const [holding, setHolding] = useState(false);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'partner');
  const ringPercent = Math.min(100, touchCountToday * 10);

  function startHold() {
    setHolding(true);
    holdTimerRef.current = setTimeout(() => {
      sendTactilePulse();
      setHolding(false);
    }, 550);
  }

  function cancelHold() {
    setHolding(false);
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }

  return (
    <Card
      className={`relative overflow-hidden transition-all duration-500 ${
        warmGlowActive
          ? 'border-[#FF7FA3] shadow-[0_0_32px_rgba(255,127,163,0.35)] ring-2 ring-[#FF7FA3]/40'
          : ''
      }`}
    >
      {/* Subtle Warm Radial Glow Overlay when Pulse received/sent */}
      {warmGlowActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-pulse bg-gradient-to-r from-[#08C9E8]/15 via-[#FF7FA3]/20 to-[#075BEE]/15"
        />
      )}

      {/* Floating Micro-Burst Pills */}
      {recentBursts.length > 0 && (
        <div className="pointer-events-none absolute top-2 right-3 flex items-center gap-1">
          {recentBursts.slice(0, 4).map((b) => {
            const match = BURST_OPTIONS.find((o) => o.kind === b.kind) ?? BURST_OPTIONS[0];
            const Icon = match.icon;
            return (
              <span
                key={b.id}
                className="inline-flex animate-bounce items-center gap-1 rounded-full bg-[var(--bg-surface)]/95 px-2 py-0.5 text-[10px] font-bold shadow-sm"
              >
                <Icon className={`h-3 w-3 ${match.colorClass}`} />
                <span className="text-[var(--text-primary)]">{b.senderName}</span>
              </span>
            );
          })}
        </div>
      )}

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Press & Hold Miss-You Pulse Button */}
        <button
          type="button"
          onPointerDown={startHold}
          onPointerUp={cancelHold}
          onPointerLeave={cancelHold}
          onClick={() => {
            // Also allow quick click fallback for accessibility/desktop
            if (!holding) sendTactilePulse();
          }}
          className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-2.5 text-left transition-all select-none ${
            holding
              ? 'scale-[0.98] border-[#FF7FA3] bg-[#FF7FA3]/18'
              : 'border-[#FF7FA3]/35 bg-gradient-to-r from-[#FF7FA3]/12 to-[#08C9E8]/12 hover:border-[#FF7FA3]'
          }`}
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FF7FA3] to-[#075BEE] text-white shadow-sm">
            <Heart className={`h-4 w-4 ${holding || warmGlowActive ? 'scale-125' : ''} transition-transform`} />
          </span>
          <div>
            <p className="text-xs font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? `Nhấn giữ gửi nhịp nhớ tới ${partnerName}` : `Hold to send a pulse to ${partnerName}`}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Rung nhẹ & làm ấm màn hình đối phương · Realtime'
                : 'Gentle glow & haptic pulse · Realtime'}
            </p>
          </div>
        </button>

        {/* Curated Micro-Burst Icons + Daily Energy Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="flex items-center gap-1.5">
            {BURST_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.kind}
                  type="button"
                  title={locale === 'vi' ? opt.labelVi : opt.labelEn}
                  aria-label={`Send ${opt.labelEn} burst`}
                  onClick={() => sendMicroBurst(opt.kind)}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] transition-all hover:-translate-y-0.5 hover:border-[#08C9E8] active:scale-90"
                >
                  <Icon className={`h-4 w-4 ${opt.colorClass}`} />
                </button>
              );
            })}
          </div>
          <Badge tone={ringPercent >= 100 ? 'emerald' : 'cyan'}>
            {touchCountToday} {locale === 'vi' ? 'chạm' : 'pulses'}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
