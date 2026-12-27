'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, Pin, X } from 'lucide-react';
import { GLIM_DEFAULT_CATEGORIES } from '@bnus/core';
import { DriveAwareImage } from '@/components/ui/DriveAwareImage';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { type DailyFrameEntry } from '@/providers/RitualsProvider';

const TILT_CLASSES = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'] as const;
const PIN_COLORS = [
  'bg-rose-500 ring-rose-300',
  'bg-amber-400 ring-amber-200',
  'bg-sky-500 ring-sky-300',
  'bg-emerald-500 ring-emerald-300',
] as const;

export function GlimPinboardModal({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: DailyFrameEntry[];
  onClose: () => void;
}) {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [zoomedItem, setZoomedItem] = useState<DailyFrameEntry | null>(null);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      const dateStr = item.frameDate || item.createdAt.slice(0, 10);
      if (dateStr.length >= 7) set.add(dateStr.slice(0, 7));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [items]);

  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const def of GLIM_DEFAULT_CATEGORIES) {
      map.set(def.id, `${def.emoji} ${locale === 'vi' ? def.labelVi : def.labelEn}`);
    }
    for (const item of items) {
      const cat = item.category?.trim();
      if (cat && !map.has(cat)) map.set(cat, `📌 ${cat}`);
    }
    return Array.from(map.entries());
  }, [items, locale]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const dateStr = item.frameDate || item.createdAt.slice(0, 10);
      if (selectedMonth !== 'all' && !dateStr.startsWith(selectedMonth)) return false;
      const cat = item.category?.trim() || 'Đời thường';
      if (selectedCategory !== 'all' && cat !== selectedCategory) return false;
      return true;
    });
  }, [items, selectedMonth, selectedCategory]);

  const groupedByMonth = useMemo(() => {
    const groups = new Map<string, DailyFrameEntry[]>();
    for (const item of filteredItems) {
      const dateStr = item.frameDate || item.createdAt.slice(0, 10);
      const dt = new Date(`${dateStr}T00:00:00`);
      const label = Number.isNaN(dt.getTime())
        ? dateStr
        : dt.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
            month: 'long',
            year: 'numeric',
          });
      const list = groups.get(label) ?? [];
      list.push(item);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [filteredItems, locale]);

  if (!open) return null;

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 backdrop-blur-sm sm:p-5"
    >
      {/* Corkboard Outer Wooden Frame */}
      <div
        style={{
          backgroundImage:
            'radial-gradient(rgba(92, 58, 28, 0.14) 1px, transparent 0), radial-gradient(rgba(255, 240, 210, 0.18) 1px, transparent 0)',
          backgroundSize: '18px 18px',
          backgroundPosition: '0 0, 9px 9px',
        }}
        className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[6px] border-[#6B4423] bg-[#C89B67] shadow-2xl"
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5C3A1C]/25 bg-[#FBF6EE]/95 px-4 py-3 text-[#3B2818]">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-700">
              <Pin className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold sm:text-base">
                {locale === 'vi' ? 'Bảng Ghim Glim' : 'Glim Pinboard'}
              </h3>
              <p className="text-[11px] text-[#7A5D43]">
                {locale === 'vi'
                  ? `${filteredItems.length} khoảnh khắc được ghim theo ngày/tháng`
                  : `${filteredItems.length} pinned moments by date`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-xl border border-[#D9C7A7] bg-white px-2.5 py-1 text-xs font-bold text-[#3B2818]">
              <Calendar className="h-3.5 w-3.5 text-amber-600" />
              <select
                aria-label={locale === 'vi' ? 'Lọc theo tháng' : 'Filter by month'}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-xs font-bold focus:outline-none"
              >
                <option value="all">{locale === 'vi' ? 'Tất cả tháng' : 'All months'}</option>
                {monthOptions.map((ym) => (
                  <option key={ym} value={ym}>
                    {ym.slice(5, 7)}/{ym.slice(0, 4)}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-label="Close Glim Pinboard"
              onClick={onClose}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#EFE2C8] text-[#5C4430] hover:bg-[#E5D3B0]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#5C3A1C]/20 bg-[#F7EFE2]/90 px-4 py-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
              selectedCategory === 'all'
                ? 'bg-[#3B2818] text-[#FAF6EE]'
                : 'bg-white/80 text-[#5C4430] hover:bg-white'
            }`}
          >
            {locale === 'vi' ? 'Tất cả' : 'All'}
          </button>
          {categoryOptions.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedCategory(id)}
              className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedCategory === id
                  ? 'bg-[#3B2818] text-[#FAF6EE]'
                  : 'bg-white/80 text-[#5C4430] hover:bg-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Corkboard Scroll Canvas */}
        <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
          {filteredItems.length === 0 ? (
            <div className="mx-auto max-w-sm rounded-2xl bg-[#FFFDF9]/90 p-6 text-center text-[#3B2818] shadow-md">
              <p className="text-sm font-bold">
                {locale === 'vi'
                  ? 'Chưa có tấm Glim nào trong mục này'
                  : 'No Glim snaps in this filter yet'}
              </p>
              <p className="mt-1 text-xs text-[#7A5D43]">
                {locale === 'vi'
                  ? 'Bấm nút Glim trên trang Hôm nay để chụp và ghim khoảnh khắc đầu tiên nhé!'
                  : 'Tap Glim on Today to snap and pin your first moment!'}
              </p>
            </div>
          ) : (
            groupedByMonth.map(([monthLabel, groupItems]) => (
              <div key={monthLabel} className="space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#FFFDF9]/95 px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#3B2818] uppercase shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  {monthLabel}
                </div>

                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {groupItems.map((item, idx) => {
                    const tilt = TILT_CLASSES[idx % TILT_CLASSES.length];
                    const pinColor = PIN_COLORS[idx % PIN_COLORS.length];
                    const author = item.userId === user?.id ? myName : partnerName;
                    const dateStr = item.frameDate || item.createdAt.slice(0, 10);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setZoomedItem(item)}
                        className={`group relative cursor-pointer rounded-sm bg-[#FFFDF9] p-2 pb-3 text-left shadow-lg transition-transform hover:z-10 hover:rotate-0 hover:scale-[1.03] ${tilt}`}
                      >
                        {/* 3D Pushpin */}
                        <span
                          aria-hidden="true"
                          className={`absolute -top-2 left-1/2 z-10 h-4 w-4 -translate-x-1/2 rounded-full shadow-md ring-2 ${pinColor}`}
                        />

                        <div className="relative aspect-square w-full overflow-hidden rounded-xs bg-slate-100">
                          <DriveAwareImage
                            src={item.imageUrl}
                            alt={item.caption || author}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="mt-2 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              {item.category || 'Đời thường'}
                            </span>
                            <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                              {formatDate(dateStr)}
                            </span>
                          </div>
                          <p className="truncate text-[11px] font-bold text-slate-800">
                            {item.caption || author}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Lightbox for zoomed Polaroid */}
      {zoomedItem && (
        <div
          onClick={() => setZoomedItem(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-[#FFFDF9] p-3 pb-4 text-slate-800 shadow-2xl"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-100">
              <DriveAwareImage
                src={zoomedItem.imageUrl}
                alt={zoomedItem.caption || 'Glim'}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div>
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                  {zoomedItem.category || 'Đời thường'}
                </span>
                <p className="mt-1 text-sm font-bold">{zoomedItem.caption || 'Glim'}</p>
                <p className="text-[11px] text-slate-500">
                  {zoomedItem.userId === user?.id ? myName : partnerName} ·{' '}
                  {formatDate(zoomedItem.frameDate || zoomedItem.createdAt.slice(0, 10))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedItem(null)}
                className="rounded-full bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
              >
                {locale === 'vi' ? 'Đóng' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
