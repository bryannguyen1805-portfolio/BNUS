'use client';

import React, { useEffect, useState } from 'react';
import { Check, Palette, Sparkles, UserCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import {
  DEFAULT_MY_CHIBI,
  DEFAULT_PARTNER_CHIBI,
  useOurhome,
  type ChibiAppearance,
  type ChibiGender,
} from '@/providers/OurhomeProvider';
import { HERO_MOODS } from '@/components/home/heroUtils';
import { ChibiAvatarArt } from './ChibiAvatarArt';
import {
  CHIBI_ACCESSORIES,
  CHIBI_HAIR_COLORS,
  CHIBI_HAIR_STYLES,
  CHIBI_OUTFITS,
  CHIBI_SKIN_TONES,
} from './chibiCatalog';

export function ChibiStudioCard() {
  const { locale } = useI18n();
  const { user, partner } = useAuth();
  const { myMood, partnerMood, setMyMood } = useCoupleData();
  const { myChibi, partnerChibi, saveMyChibi } = useOurhome();

  const savedMyChibi = myChibi ?? DEFAULT_MY_CHIBI;
  const displayPartnerChibi = partnerChibi ?? DEFAULT_PARTNER_CHIBI;

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<ChibiAppearance>(savedMyChibi);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!editing) {
      setDraft(myChibi ?? DEFAULT_MY_CHIBI);
    }
  }, [myChibi, editing]);

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  const myMoodInfo = HERO_MOODS.find((m) => m.id === myMood) ?? HERO_MOODS[0];
  const partnerMoodInfo = HERO_MOODS.find((m) => m.id === partnerMood) ?? HERO_MOODS[1];

  const hairOptions = CHIBI_HAIR_STYLES.filter((h) => h.genders.includes(draft.gender));
  const outfitOptions = CHIBI_OUTFITS.filter((o) => o.genders.includes(draft.gender));
  const accessoryOptions = CHIBI_ACCESSORIES.filter((a) => a.genders.includes(draft.gender));

  function handleGenderChange(nextGender: ChibiGender) {
    const validHairs = CHIBI_HAIR_STYLES.filter((h) => h.genders.includes(nextGender));
    const validOutfits = CHIBI_OUTFITS.filter((o) => o.genders.includes(nextGender));
    const validAccessories = CHIBI_ACCESSORIES.filter((a) => a.genders.includes(nextGender));

    setDraft((d) => ({
      ...d,
      gender: nextGender,
      hairStyle: validHairs.some((h) => h.id === d.hairStyle)
        ? d.hairStyle
        : (validHairs[0]?.id ?? d.hairStyle),
      outfit: validOutfits.some((o) => o.id === d.outfit)
        ? d.outfit
        : (validOutfits[0]?.id ?? d.outfit),
      accessory: validAccessories.some((a) => a.id === d.accessory)
        ? d.accessory
        : 'none',
    }));
  }

  async function handleSave() {
    setSaving(true);
    const ok = await saveMyChibi(draft);
    setSaving(false);
    if (ok) {
      setSavedNotice(true);
      setEditing(false);
      setTimeout(() => setSavedNotice(false), 2400);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Chibi Studio · Hai Đứa Trong Nhà' : 'Chibi Studio · Couple Avatars'}
            </h2>
            <Badge tone="rose">Mốc 1.2</Badge>
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            {locale === 'vi'
              ? 'Tạo hình Chibi riêng của mỗi người & tự động phản ánh Mood thật từ BNUS.'
              : 'Customize each partner’s Chibi & sync real-time Moods from BNUS.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
              <Check className="h-3 w-3" />
              {locale === 'vi' ? 'Đã lưu' : 'Saved'}
            </span>
          )}
          <Button
            variant={editing ? 'soft' : 'primary'}
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            <Palette className="h-3.5 w-3.5" />
            {editing
              ? locale === 'vi'
                ? 'Đóng trình chỉnh'
                : 'Close Editor'
              : locale === 'vi'
                ? 'Chỉnh Chibi của mình'
                : 'Customize My Chibi'}
          </Button>
        </div>
      </div>

      {/* Live Preview Stage of Both Chibis */}
      <div className="relative overflow-hidden rounded-2xl border border-[#4A3631]/10 bg-gradient-to-b from-[#FFF8EE] via-[#FFFDF8] to-[#FCEEE5] px-4 py-5 dark:border-[var(--border-subtle)] dark:from-[#1B2538] dark:via-[#162133] dark:to-[#1E2538]">
        <div className="mx-auto grid max-w-md grid-cols-2 items-end gap-4 text-center">
          {/* My Chibi */}
          <div className="flex flex-col items-center">
            <ChibiAvatarArt
              appearance={editing ? draft : savedMyChibi}
              mood={myMood}
              size={132}
            />
            <p className="mt-1 text-xs font-extrabold text-[var(--text-primary)]">{myName}</p>
            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)] shadow-xs dark:bg-[#0B2E50]/80">
              <span>{myMoodInfo.emoji}</span>
              <span>{locale === 'vi' ? myMoodInfo.vi : myMoodInfo.en}</span>
            </span>
          </div>

          {/* Partner Chibi */}
          <div className="flex flex-col items-center">
            <ChibiAvatarArt
              appearance={displayPartnerChibi}
              mood={partnerMood}
              size={132}
              flipX
            />
            <p className="mt-1 text-xs font-extrabold text-[var(--text-primary)]">{partnerName}</p>
            <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold text-[var(--text-secondary)] shadow-xs dark:bg-[#0B2E50]/80">
              <span>{partnerMoodInfo.emoji}</span>
              <span>{locale === 'vi' ? partnerMoodInfo.vi : partnerMoodInfo.en}</span>
            </span>
          </div>
        </div>

        {/* Quick Mood Test Switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 border-t border-[#4A3631]/10 pt-3 dark:border-[var(--border-subtle)]">
          <span className="mr-1 text-[10px] font-bold text-[var(--text-muted)]">
            {locale === 'vi' ? 'Đổi Mood của bạn:' : 'Your Mood:'}
          </span>
          {HERO_MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMyMood(m.id)}
              className={`cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-bold transition-all ${
                myMood === m.id
                  ? 'bg-[#FF7FA3] text-white shadow-xs'
                  : 'bg-white/75 text-[var(--text-secondary)] hover:bg-white dark:bg-[#0B2E50]/70'
              }`}
            >
              {m.emoji} {locale === 'vi' ? m.vi : m.en}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Chibi Appearance Editor */}
      {editing && (
        <div className="space-y-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          {/* Gender Selector */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Phong cách nhân vật' : 'Character Style'}
            </p>
            <div className="flex gap-2">
              {(
                [
                  { id: 'male', vi: '👦 Nam', en: '👦 Male' },
                  { id: 'female', vi: '👧 Nữ', en: '👧 Female' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => handleGenderChange(g.id)}
                  className={`cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                    draft.gender === g.id
                      ? 'border-[#075BEE] bg-[#08C9E8]/15 text-[#075BEE] shadow-xs dark:border-[#08C9E8] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {locale === 'vi' ? g.vi : g.en}
                </button>
              ))}
            </div>
          </div>

          {/* Skin Tone */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Tông da' : 'Skin Tone'}
            </p>
            <div className="flex flex-wrap gap-2">
              {CHIBI_SKIN_TONES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, skinTone: s.id }))}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    draft.skinTone === s.id
                      ? 'border-[#075BEE] bg-white text-[#075BEE] shadow-xs dark:border-[#08C9E8] dark:bg-[#0B2E50] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: s.hex }}
                  />
                  {locale === 'vi' ? s.labelVi : s.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Style */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Kiểu tóc' : 'Hair Style'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {hairOptions.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, hairStyle: h.id }))}
                  className={`cursor-pointer rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    draft.hairStyle === h.id
                      ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 text-[#FF5C8D] dark:text-[#FF9EBB]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {locale === 'vi' ? h.labelVi : h.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Hair Color */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Màu tóc' : 'Hair Color'}
            </p>
            <div className="flex flex-wrap gap-2">
              {CHIBI_HAIR_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, hairColor: c.id }))}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    draft.hairColor === c.id
                      ? 'border-[#075BEE] bg-white text-[#075BEE] shadow-xs dark:border-[#08C9E8] dark:bg-[#0B2E50] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-black/15"
                    style={{ backgroundColor: c.hex }}
                  />
                  {locale === 'vi' ? c.labelVi : c.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Home Outfit */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Trang phục ở nhà' : 'Home Outfit'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {outfitOptions.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, outfit: o.id }))}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    draft.outfit === o.id
                      ? 'border-[#08C9E8] bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-sm border border-black/10"
                    style={{ backgroundColor: o.primary }}
                  />
                  {locale === 'vi' ? o.labelVi : o.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Accessory */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Phụ kiện nhỏ' : 'Accessory'}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {accessoryOptions.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setDraft((d) => ({ ...d, accessory: a.id }))}
                  className={`cursor-pointer rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    draft.accessory === a.id
                      ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 text-[#FF5C8D] dark:text-[#FF9EBB]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {locale === 'vi' ? a.labelVi : a.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[#08C9E8]" />
              {locale === 'vi'
                ? 'Đồng bộ ngay cho người ấy thấy!'
                : 'Syncs instantly for your partner!'}
            </span>
            <Button variant="primary" size="sm" onClick={() => void handleSave()} disabled={saving}>
              <UserCheck className="h-3.5 w-3.5" />
              {saving
                ? locale === 'vi'
                  ? 'Đang lưu...'
                  : 'Saving...'
                : locale === 'vi'
                  ? 'Lưu tạo hình Chibi'
                  : 'Save Chibi'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
