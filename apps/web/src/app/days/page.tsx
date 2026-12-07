'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BellRing,
  CalendarHeart,
  Camera,
  Check,
  Clock,
  Edit3,
  Mail,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  calculateRelationshipBreakdown,
  daysUntilNextOccurrence,
  getTodayIsoInTimezone,
  getUpcomingAutoMilestones,
} from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CoupleAvatars } from '@/components/ui/CoupleAvatars';
import { useI18n } from '@/providers/LocaleProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';

const CompanionPetCard = dynamic(
  () => import('@/components/phase09/CompanionPetCard').then((m) => m.CompanionPetCard),
  { ssr: false }
);
const LoveLettersCard = dynamic(
  () => import('@/components/phase09/LoveLettersCard').then((m) => m.LoveLettersCard),
  { ssr: false }
);
const TogetherBoothCard = dynamic(
  () => import('@/components/phase10/TogetherBoothCard').then((m) => m.TogetherBoothCard),
  { ssr: false }
);
const UsTasteCards = dynamic(
  () => import('@/components/phase10/UsTasteCards').then((m) => m.UsTasteCards),
  { ssr: false }
);

export default function DaysPage() {
  const { locale, t, formatDate } = useI18n();
  const {
    startDate,
    pendingProposal,
    milestones,
    proposeStartDate,
    respondStartDateProposal,
    addMilestone,
    updateMilestone,
    deleteMilestone,
  } = useCoupleData();

  const [activeSubTab, setActiveSubTab] = useState<'days' | 'booth' | 'pet_letters' | 'taste'>('days');

  // Silently preload sub-tab chunks during browser idle so switching tabs is instant
  useEffect(() => {
    const timer = setTimeout(() => {
      void import('@/components/phase10/TogetherBoothCard');
      void import('@/components/phase09/CompanionPetCard');
      void import('@/components/phase09/LoveLettersCard');
      void import('@/components/phase10/UsTasteCards');
    }, 900);
    return () => clearTimeout(timer);
  }, []);
  const [displayMode, setDisplayMode] = useState<'total' | 'breakdown'>('total');
  const [showProposeForm, setShowProposeForm] = useState(false);
  const [proposedDate, setProposedDate] = useState(startDate);
  const [proposeError, setProposeError] = useState<string | null>(null);

  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('2026-12-25');
  const [newRecurring, setNewRecurring] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editRecurring, setEditRecurring] = useState(true);
  const [milestoneFilter, setMilestoneFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [milestoneSearch, setMilestoneSearch] = useState('');
  const [visibleMilestoneCount, setVisibleMilestoneCount] = useState(6);

  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const breakdown = useMemo(
    () => calculateRelationshipBreakdown(startDate, todayIso),
    [startDate, todayIso]
  );

  const combinedMilestones = useMemo(() => {
    const autoList = getUpcomingAutoMilestones(startDate, todayIso).map((am) => ({
      id: am.id,
      title:
        am.kind === 'hundred_days'
          ? locale === 'vi'
            ? `Kỷ niệm ${am.milestoneNumber.toLocaleString()} ngày bên nhau`
            : `${am.milestoneNumber.toLocaleString()} Days Together`
          : locale === 'vi'
            ? `Kỷ niệm ${am.milestoneNumber} năm yêu nhau`
            : `${am.milestoneNumber}th Anniversary`,
      date: am.targetDate,
      daysLeft: am.daysLeft,
      recurring: am.kind === 'anniversary',
      isAuto: true,
    }));

    const customList = milestones.map((m) => ({
      id: m.id,
      title: m.title,
      date: m.date,
      daysLeft: daysUntilNextOccurrence(m.date, m.recurring, todayIso),
      recurring: m.recurring,
      isAuto: false,
    }));

    return [...autoList, ...customList].sort((a, b) => a.daysLeft - b.daysLeft);
  }, [startDate, todayIso, milestones, locale]);

  const filteredMilestones = useMemo(() => {
    const q = milestoneSearch.trim().toLowerCase();
    return combinedMilestones
      .filter((m) => {
        if (milestoneFilter === 'upcoming') return m.daysLeft >= 0;
        if (milestoneFilter === 'past') return m.daysLeft < 0;
        return true;
      })
      .filter((m) => !q || m.title.toLowerCase().includes(q) || m.date.includes(q));
  }, [combinedMilestones, milestoneFilter, milestoneSearch]);

  const visibleMilestones = useMemo(
    () => filteredMilestones.slice(0, visibleMilestoneCount),
    [filteredMilestones, visibleMilestoneCount]
  );

  function handleProposeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProposeError(null);
    const res = proposeStartDate(proposedDate);
    if (!res.ok) {
      setProposeError(t.daysExtra.futureDateError);
      return;
    }
    setShowProposeForm(false);
  }

  function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) return;
    addMilestone({ title: newTitle, date: newDate, recurring: newRecurring });
    setNewTitle('');
    setShowAddMilestone(false);
  }

  function startEditMilestone(item: { id: string; title: string; date: string; recurring: boolean }) {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditDate(item.date);
    setEditRecurring(item.recurring);
  }

  function handleSaveEditMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId || !editTitle.trim() || !editDate) return;
    updateMilestone(editingId, { title: editTitle, date: editDate, recurring: editRecurring });
    setEditingId(null);
  }

  return (
    <CoupleSpaceGate>
    <div className="space-y-5">
      {/* Clean Sub-tab Switcher for "Cùng nhau" Hub */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'days', icon: CalendarHeart, vi: 'Ngày & Cột mốc', en: 'Days & Milestones' },
            { id: 'booth', icon: Camera, vi: 'Chụp đôi Booth', en: 'Together Booth' },
            { id: 'pet_letters', icon: Mail, vi: 'Mèo Mochi & Hộp thư', en: 'Pet & Letters' },
            { id: 'taste', icon: UserCheck, vi: 'Thẻ Gu & Sở thích', en: 'Taste Cards' },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition-all ${
                active
                  ? 'border-[#075BEE] bg-[#075BEE] text-white shadow-sm dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? tab.vi : tab.en}</span>
            </button>
          );
        })}
      </div>

      {activeSubTab === 'booth' && (
        <div className="mx-auto max-w-3xl">
          <TogetherBoothCard />
        </div>
      )}

      {activeSubTab === 'pet_letters' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="lg:col-span-5">
            <CompanionPetCard />
          </div>
          <div className="lg:col-span-7">
            <LoveLettersCard />
          </div>
        </div>
      )}

      {activeSubTab === 'taste' && (
        <div className="mx-auto max-w-3xl">
          <UsTasteCards />
        </div>
      )}

      {activeSubTab === 'days' && (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
      {/* Left 5-col Clean Modern Counter (No cheesy flowers/script fonts) */}
      <div className="space-y-5 lg:col-span-5">
        <Card elevated className="bnus-hero-surface flex flex-col items-center p-7 text-center lg:p-8">
          <div className="mb-3">
            <CoupleAvatars editable size="lg" />
          </div>
          <Badge tone="rose" className="mb-4">
            <CalendarHeart className="h-3.5 w-3.5" />
            {t.days.title}
          </Badge>

          {/* Toggle Total Days <-> Years/Months/Weeks/Days */}
          <div className="mb-6 inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-1">
            <button
              type="button"
              onClick={() => setDisplayMode('total')}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                displayMode === 'total'
                  ? 'bg-[#075BEE] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.daysExtra.viewTotal}
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('breakdown')}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                displayMode === 'breakdown'
                  ? 'bg-[#075BEE] text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.daysExtra.viewBreakdown}
            </button>
          </div>

          {displayMode === 'total' ? (
            <div>
              <div
                data-testid="total-days-value"
                className="bg-clip-text text-6xl font-extrabold tracking-tight text-transparent"
                style={{ backgroundImage: 'var(--brand-gradient)' }}
              >
                {breakdown.totalDays.toLocaleString()}
              </div>
              <p className="mt-2 text-xs font-bold tracking-widest text-[var(--text-muted)] uppercase">
                {t.together.daysLabel}
              </p>
            </div>
          ) : (
            <div data-testid="breakdown-grid" className="grid w-full grid-cols-4 gap-2.5">
              {[
                { val: breakdown.years, label: t.daysExtra.years },
                { val: breakdown.months, label: t.daysExtra.months },
                { val: breakdown.weeks, label: t.daysExtra.weeks },
                { val: breakdown.days, label: t.daysExtra.days },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-2 py-3.5 shadow-sm"
                >
                  <div
                    className="bg-clip-text text-2xl font-extrabold text-transparent sm:text-3xl"
                    style={{ backgroundImage: 'var(--brand-gradient)' }}
                  >
                    {unit.val}
                  </div>
                  <div className="mt-1 text-[11px] font-bold text-[var(--text-muted)]">{unit.label}</div>
                </div>
              ))}
            </div>
          )}

          <p className="mt-5 text-sm font-semibold text-[var(--text-secondary)]">
            {t.together.since} <strong className="text-[var(--text-primary)]">{formatDate(startDate)}</strong>
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[var(--text-muted)]">{t.days.twoStepRule}</p>

          <Button
            variant="soft"
            size="sm"
            className="mt-5"
            onClick={() => {
              setProposedDate(startDate);
              setProposeError(null);
              setShowProposeForm((v) => !v);
            }}
          >
            <Edit3 className="h-3.5 w-3.5" />
            {t.days.proposeChange}
          </Button>
        </Card>

        {showProposeForm && (
          <Card className="space-y-3 border-[#08C9E8]/40">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">{t.days.proposeChange}</h3>
            <form onSubmit={handleProposeSubmit} className="space-y-3">
              <input
                aria-label="New start date"
                type="date"
                required
                value={proposedDate}
                onChange={(e) => setProposedDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              {proposeError && (
                <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {proposeError}
                </p>
              )}
              <div className="flex gap-2">
                <Button type="button" variant="soft" size="sm" onClick={() => setShowProposeForm(false)}>
                  {t.common.cancel}
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {t.common.confirm}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {pendingProposal && (
          <Card className="space-y-3 border-amber-500/40 bg-amber-500/5">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="amber">
                <Clock className="h-3.5 w-3.5" />
                {t.daysExtra.pendingProposalTitle}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {t.together.since} → <strong className="text-[var(--text-primary)]">{formatDate(pendingProposal.proposedDate)}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" size="sm" onClick={() => respondStartDateProposal('accepted')}>
                <Check className="h-3.5 w-3.5" />
                {t.daysExtra.simAccept}
              </Button>
              <Button variant="soft" size="sm" onClick={() => respondStartDateProposal('declined')}>
                <X className="h-3.5 w-3.5" />
                {t.daysExtra.simDecline}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => respondStartDateProposal('cancelled')}>
                {t.daysExtra.cancelProposal}
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Right 7-col Auto + Custom Milestones */}
      <Card className="space-y-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">{t.days.upcomingTitle}</h2>
            <p className="text-xs text-[var(--text-muted)]">{t.days.subtitle}</p>
          </div>
          <Button variant="primary" size="sm" onClick={() => setShowAddMilestone((v) => !v)}>
            <Plus className="h-4 w-4" />
            {t.days.addMilestone}
          </Button>
        </div>

        {showAddMilestone && (
          <form
            onSubmit={handleAddMilestone}
            className="space-y-3 rounded-2xl border border-[#08C9E8]/35 bg-[var(--bg-subtle)] p-4"
          >
            <input
              aria-label="Milestone title"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t.daysExtra.milestoneNamePlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <div className="flex flex-wrap items-center gap-3">
              <input
                aria-label="Milestone date"
                type="date"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={newRecurring}
                  onChange={(e) => setNewRecurring(e.target.checked)}
                />
                <span>{t.daysExtra.recurringAnnual}</span>
              </label>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="soft" size="sm" onClick={() => setShowAddMilestone(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="primary" size="sm">
                {t.daysExtra.saveMilestone}
              </Button>
            </div>
          </form>
        )}

        {combinedMilestones.length > 6 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1.5">
              {(
                [
                  { id: 'all', label: locale === 'vi' ? 'Tất cả' : 'All' },
                  { id: 'upcoming', label: locale === 'vi' ? 'Sắp tới' : 'Upcoming' },
                  { id: 'past', label: locale === 'vi' ? 'Đã qua' : 'Past' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMilestoneFilter(tab.id);
                    setVisibleMilestoneCount(6);
                  }}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    milestoneFilter === tab.id
                      ? 'border-[#075BEE] bg-[#075BEE] text-white'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-56">
              <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="search"
                value={milestoneSearch}
                onChange={(e) => {
                  setMilestoneSearch(e.target.value);
                  setVisibleMilestoneCount(6);
                }}
                placeholder={locale === 'vi' ? 'Tìm cột mốc...' : 'Search milestones...'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[#08C9E8] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleMilestones.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 transition-colors hover:border-[#08C9E8]/50"
            >
              {editingId === item.id ? (
                <form onSubmit={handleSaveEditMilestone} className="space-y-2.5">
                  <input
                    aria-label="Edit milestone title"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--text-primary)]"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      aria-label="Edit milestone date"
                      type="date"
                      required
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={editRecurring}
                        onChange={(e) => setEditRecurring(e.target.checked)}
                      />
                      <span>{t.daysExtra.recurringAnnual}</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <Button type="button" variant="soft" size="sm" onClick={() => setEditingId(null)}>
                      {t.common.cancel}
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      <Check className="h-3.5 w-3.5" />
                      {t.daysExtra.saveMilestone}
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[var(--text-primary)]">{item.title}</p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={item.isAuto ? 'cyan' : 'neutral'}>
                          {item.isAuto && <Sparkles className="h-3 w-3" />}
                          {item.isAuto ? t.daysExtra.autoBadge : t.daysExtra.customBadge}
                        </Badge>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {item.recurring ? t.daysExtra.recurringAnnual : t.daysExtra.oneTime}
                        </span>
                      </div>
                    </div>
                    <Badge tone="rose">{item.daysLeft}d</Badge>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/70 pt-2.5 text-xs text-[var(--text-muted)]">
                    <span>{formatDate(item.date)}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[#075BEE] dark:text-[#08C9E8]">
                        <BellRing className="h-3.5 w-3.5" />
                        Push + Email
                      </span>
                      {!item.isAuto && (
                        <>
                          <button
                            type="button"
                            aria-label={`Edit ${item.title}`}
                            onClick={() => startEditMilestone(item)}
                            className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[#08C9E8]/15 hover:text-[#075BEE] dark:hover:text-[#08C9E8]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${item.title}`}
                            onClick={() => deleteMilestone(item.id)}
                            className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>

        {filteredMilestones.length > 6 && (
          <div className="flex items-center justify-center gap-2 pt-1">
            {filteredMilestones.length > visibleMilestoneCount && (
              <Button
                type="button"
                variant="soft"
                size="sm"
                onClick={() => setVisibleMilestoneCount((c) => c + 10)}
              >
                {locale === 'vi'
                  ? `Xem thêm (+10 cột mốc) · còn ${filteredMilestones.length - visibleMilestoneCount}`
                  : `Load more (+10) · ${filteredMilestones.length - visibleMilestoneCount} left`}
              </Button>
            )}
            {visibleMilestoneCount > 6 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setVisibleMilestoneCount(6)}
              >
                {locale === 'vi' ? 'Thu gọn' : 'Collapse'}
              </Button>
            )}
          </div>
        )}
      </Card>
      </div>
      )}
    </div>
    </CoupleSpaceGate>
  );
}
