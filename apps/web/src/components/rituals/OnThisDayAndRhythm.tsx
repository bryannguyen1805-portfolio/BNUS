'use client';

import React, { useMemo } from 'react';
import { CalendarClock } from 'lucide-react';
import { findOnThisDayItems } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';
import { useRituals } from '@/providers/RitualsProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useMemories } from '@/providers/MemoriesProvider';

export function OnThisDayAndRhythm() {
  const { locale, formatDate } = useI18n();
  const { todayIso } = useRituals();
  const { milestones } = useCoupleData();
  const { memories } = useMemories();

  const onThisDayMatches = useMemo(() => {
    const candidates = [
      ...memories.map((m) => ({
        id: `mem-${m.id}`,
        kind: 'memory' as const,
        title: m.title,
        date: m.takenAt,
        subtitle: m.caption,
      })),
      ...milestones.map((ms) => ({
        id: `ms-${ms.id}`,
        kind: 'milestone' as const,
        title: ms.title,
        date: ms.date,
      })),
    ];
    return findOnThisDayItems(candidates, todayIso);
  }, [memories, milestones, todayIso]);

  if (onThisDayMatches.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* On This Day — ONLY shown when there are actual past-year memories/milestones today */}
      <Card className="space-y-3 border-[#FF7FA3]/30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#FF7FA3]" />
              <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Ngày này năm xưa' : 'On This Day'}
              </h3>
            </div>
            <Badge tone="rose">{formatDate(todayIso).slice(0, 5)}</Badge>
          </div>
          <div className="space-y-2">
            {onThisDayMatches.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#FF7FA3]/25 bg-[#FF7FA3]/8 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[var(--text-primary)]">{item.title}</p>
                  <Badge tone="rose">
                    {locale === 'vi' ? `${item.yearsAgo} năm trước` : `${item.yearsAgo}y ago`}
                  </Badge>
                </div>
                {item.subtitle && (
                  <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                    {item.subtitle}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Card>
    </div>
  );
}
