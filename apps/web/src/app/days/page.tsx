'use client';

import React from 'react';
import { BellRing, CalendarHeart, Edit3, Plus } from 'lucide-react';
import { calculateDaysTogether } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

export default function DaysPage() {
  const { locale, t, formatDate } = useI18n();
  const days = calculateDaysTogether('2022-08-02', '2026-12-05');

  const milestones = [
    { title: locale === 'vi' ? 'Kỷ niệm 1.600 ngày bên nhau' : '1,600 Days Together', date: '2026-12-19', left: 14 },
    { title: locale === 'vi' ? 'Sinh nhật Minh Thư (Krystal)' : "Minh Thu (Krystal)'s Birthday", date: '2027-02-04', left: 62 },
    { title: locale === 'vi' ? 'Sinh nhật Quang Trí (Bryan)' : "Quang Tri (Bryan)'s Birthday", date: '2027-06-11', left: 188 },
    { title: locale === 'vi' ? 'Kỷ niệm 5 năm yêu nhau' : '5th Anniversary', date: '2027-08-02', left: 240 },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      <Card elevated className="bnus-hero-surface flex flex-col items-center justify-center p-8 text-center lg:col-span-5">
        <Badge tone="rose" className="mb-3">
          <CalendarHeart className="h-3.5 w-3.5" />
          {t.days.title}
        </Badge>
        <div
          className="bg-clip-text text-6xl font-extrabold tracking-tight text-transparent"
          style={{ backgroundImage: 'var(--brand-gradient)' }}
        >
          {days.toLocaleString()}
        </div>
        <p className="mt-2 text-xs font-bold tracking-widest text-[var(--text-muted)] uppercase">
          {t.together.daysLabel}
        </p>
        <p className="mt-2 text-sm font-semibold text-[var(--text-secondary)]">
          {t.together.since} {formatDate('2022-08-02')}
        </p>
        <p className="mt-4 max-w-xs text-xs leading-relaxed text-[var(--text-muted)]">{t.days.twoStepRule}</p>
        <Button variant="soft" size="sm" className="mt-5">
          <Edit3 className="h-3.5 w-3.5" />
          {t.days.proposeChange}
        </Button>
      </Card>

      <Card className="space-y-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">{t.days.upcomingTitle}</h2>
            <p className="text-xs text-[var(--text-muted)]">{t.days.subtitle}</p>
          </div>
          <Button variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            {t.days.addMilestone}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {milestones.map((item) => (
            <div
              key={item.date}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
                <Badge tone="cyan">{item.left}d</Badge>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{formatDate(item.date)}</span>
                <span className="inline-flex items-center gap-1 text-[#075BEE] dark:text-[#08C9E8]">
                  <BellRing className="h-3.5 w-3.5" />
                  Push + Email
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
