'use client';

import React, { useMemo } from 'react';
import { CalendarClock, Check, Shield, Sparkles } from 'lucide-react';
import { computeWeeklyRhythm, findOnThisDayItems } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';
import { useRituals } from '@/providers/RitualsProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useMemories } from '@/providers/MemoriesProvider';

export function OnThisDayAndRhythm() {
  const { locale, formatDate } = useI18n();
  const { todayIso, completedDates } = useRituals();
  const { milestones } = useCoupleData();
  const { memories } = useMemories();

  const rhythm = useMemo(
    () => computeWeeklyRhythm(completedDates, todayIso),
    [completedDates, todayIso]
  );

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

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Weekly Rhythm (Gentle 7-day dot matrix + Grace Day) */}
      <Card className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Nhịp điệu 7 ngày' : 'Weekly Rhythm'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Nhẹ nhàng, không áp lực · Tự động có 1 Grace Day/tuần'
                : 'Gentle rhythm · 1 automatic Grace Day/week'}
            </p>
          </div>
          <Badge tone="cyan">{rhythm.activeCount}/7</Badge>
        </div>

        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {rhythm.days.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1.5">
              <div
                title={d.date}
                className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold transition-all ${
                  d.status === 'completed'
                    ? 'border-[#08C9E8] bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-white shadow-sm'
                    : d.status === 'grace'
                      ? 'border-[#FF7FA3]/60 bg-[#FF7FA3]/15 text-[#FF7FA3]'
                      : d.isToday
                        ? 'border-dashed border-[#075BEE] bg-[var(--bg-subtle)] text-[#075BEE] dark:border-[#08C9E8] dark:text-[#08C9E8]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                }`}
              >
                {d.status === 'completed' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : d.status === 'grace' ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  '·'
                )}
              </div>
              <span
                className={`text-[10px] font-bold ${
                  d.isToday ? 'text-[#075BEE] dark:text-[#08C9E8]' : 'text-[var(--text-muted)]'
                }`}
              >
                {locale === 'vi' ? d.weekdayShortVi : d.weekdayShortEn}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* On This Day (Ngày này năm xưa) */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#FF7FA3]" />
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Ngày này năm xưa' : 'On This Day'}
            </h3>
          </div>
          <Badge tone="rose">{formatDate(todayIso).slice(0, 5)}</Badge>
        </div>

        {onThisDayMatches.length > 0 ? (
          <div className="space-y-2">
            {onThisDayMatches.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#FF7FA3]/30 bg-[#FF7FA3]/8 p-3"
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
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[#08C9E8]" />
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Hôm nay chưa có kỷ niệm từ những năm trước — hãy lưu 1 khoảnh khắc mới để năm sau BNUS nhắc lại cho hai bạn nhé!'
                : 'No memories from earlier years today yet — capture one today so BNUS can bring it back next year!'}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
