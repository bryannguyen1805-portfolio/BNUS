'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Edit3, MapPin, UserCheck } from 'lucide-react';
import { TASTE_CARD_FIELDS, type TasteCardData } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePhase10 } from '@/providers/Phase10Provider';

export function UsTasteCards() {
  const { locale } = useI18n();
  const { user, partner } = useAuth();
  const { myTaste, partnerTaste, saveMyTaste } = usePhase10();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<TasteCardData>(myTaste);
  const [activeTab, setActiveTab] = useState<'partner' | 'me'>('partner');

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  const shownData = activeTab === 'me' ? myTaste : partnerTaste;
  const hasAnyValue = Object.values(shownData).some((v) => v.trim().length > 0);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await saveMyTaste(draft);
    setEditing(false);
    setActiveTab('me');
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
            <UserCheck className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Thẻ Gu & Sở thích (Taste Cards)' : 'Us Profile & Taste Cards'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Khẩu vị, dị ứng, size đồ & quà tặng — luôn sẵn sàng khi đi ăn hoặc mua quà'
                : 'Drink order, allergies, sizes & wishlist — always handy for dates'}
            </p>
          </div>
        </div>

        <Button
          variant="soft"
          size="sm"
          onClick={() => {
            setDraft(myTaste);
            setEditing((v) => !v);
          }}
        >
          <Edit3 className="h-3.5 w-3.5" />
          {locale === 'vi' ? 'Cập nhật gu của tôi' : 'Edit My Card'}
        </Button>
      </div>

      {/* Toggle Partner vs Me */}
      {!editing && (
        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('partner')}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'partner'
                ? 'bg-[#FF7FA3] text-white shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {locale === 'vi' ? `Gu của ${partnerName}` : `${partnerName}’s Card`}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('me')}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              activeTab === 'me'
                ? 'bg-[#075BEE] text-white shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {locale === 'vi' ? `Gu của ${myName}` : `My Card`}
          </button>
        </div>
      )}

      {editing ? (
        <form onSubmit={handleSave} className="space-y-3 rounded-2xl border border-[#08C9E8]/35 bg-[var(--bg-subtle)] p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {TASTE_CARD_FIELDS.map((field) => (
              <label key={field.key} className="block space-y-1">
                <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                  {locale === 'vi' ? field.labelVi : field.labelEn}
                </span>
                <input
                  aria-label={field.labelEn}
                  value={draft[field.key]}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={locale === 'vi' ? field.placeholderVi : field.placeholderEn}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="soft" size="sm" onClick={() => setEditing(false)}>
              {locale === 'vi' ? 'Hủy' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              <Check className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Lưu thẻ gu' : 'Save Taste Card'}
            </Button>
          </div>
        </form>
      ) : hasAnyValue ? (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {TASTE_CARD_FIELDS.filter((f) => shownData[f.key].trim().length > 0).map((field) => (
            <div
              key={field.key}
              className={`rounded-2xl border p-3 ${
                field.highlightWarning
                  ? 'border-amber-500/40 bg-amber-500/8'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-muted)]">
                {field.highlightWarning && <AlertTriangle className="h-3 w-3 text-amber-500" />}
                <span>{locale === 'vi' ? field.labelVi : field.labelEn}</span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                {shownData[field.key]}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-muted)]">
          {activeTab === 'me'
            ? locale === 'vi'
              ? 'Bạn chưa điền thẻ gu của mình — bấm "Cập nhật gu của tôi" để người ấy luôn nhớ món nước, dị ứng và size đồ của bạn!'
              : 'Your Taste Card is empty — tap "Edit My Card" so your partner always remembers your favorites!'
            : locale === 'vi'
              ? `${partnerName} chưa cập nhật thẻ gu. Nhắc người ấy điền để đi ăn hay chọn quà chuẩn 100% nhé!`
              : `${partnerName} hasn’t filled out their Taste Card yet.`}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[var(--border-subtle)]/70 pt-3">
        <Badge tone="neutral">
          {locale === 'vi' ? 'Liên kết trực tiếp Bản đồ quán ăn' : 'Linked with Saved Food Spots'}
        </Badge>
        <Link href="/map" className="inline-flex items-center gap-1 text-xs font-bold text-[#075BEE] hover:underline dark:text-[#08C9E8]">
          <MapPin className="h-3.5 w-3.5" />
          <span>{locale === 'vi' ? 'Mở Bản đồ quán ăn →' : 'Open Food Map →'}</span>
        </Link>
      </div>
    </Card>
  );
}
