'use client';

import React, { useState } from 'react';
import { Check, Edit3, Lock, Sparkles, Utensils } from 'lucide-react';
import { PET_ACCESSORIES, computePetLevel, type PetAccessoryId } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { usePhase09 } from '@/providers/Phase09Provider';

function MinimalBnusCatSvg({
  accessory,
  happyPulse,
}: {
  accessory: PetAccessoryId;
  happyPulse: boolean;
}) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={`h-24 w-24 transition-transform duration-300 ${happyPulse ? 'scale-110' : 'hover:scale-105'}`}
      role="img"
      aria-label="BNUS Companion Cat"
    >
      {/* Subtle aura */}
      <circle cx="60" cy="64" r="46" fill="url(#bnusCatAura)" opacity="0.22" />
      <defs>
        <linearGradient id="bnusCatAura" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#08C9E8" />
          <stop offset="100%" stopColor="#FF7FA3" />
        </linearGradient>
      </defs>

      {/* Body */}
      <ellipse cx="60" cy="86" rx="28" ry="20" fill="#F8FAFC" stroke="#152C49" strokeWidth="2.5" />

      {/* Ears */}
      <path d="M35 50 L31 24 L51 39 Z" fill="#F8FAFC" stroke="#152C49" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M37 44 L35 30 L47 39 Z" fill="#FF7FA3" opacity="0.55" />
      <path d="M85 50 L89 24 L69 39 Z" fill="#F8FAFC" stroke="#152C49" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M83 44 L85 30 L73 39 Z" fill="#FF7FA3" opacity="0.55" />

      {/* Head */}
      <ellipse cx="60" cy="56" rx="27" ry="23" fill="#FFFFFF" stroke="#152C49" strokeWidth="2.5" />

      {/* Eyes */}
      {happyPulse ? (
        <>
          <path d="M46 55 Q50 50 54 55" fill="none" stroke="#152C49" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M66 55 Q70 50 74 55" fill="none" stroke="#152C49" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="50" cy="54" r="3.2" fill="#152C49" />
          <circle cx="49" cy="53" r="1" fill="#FFFFFF" />
          <circle cx="70" cy="54" r="3.2" fill="#152C49" />
          <circle cx="69" cy="53" r="1" fill="#FFFFFF" />
        </>
      )}

      {/* Soft Rose Cheeks */}
      <ellipse cx="42" cy="60" rx="4.2" ry="2.2" fill="#FF7FA3" opacity="0.5" />
      <ellipse cx="78" cy="60" rx="4.2" ry="2.2" fill="#FF7FA3" opacity="0.5" />

      {/* Minimal nose & smile */}
      <path d="M58 58 L62 58 L60 61 Z" fill="#FF7FA3" />
      <path d="M55 63 Q60 67 65 63" fill="none" stroke="#152C49" strokeWidth="2" strokeLinecap="round" />

      {/* Accessories */}
      {accessory === 'scarf_cyan' && (
        <g>
          <rect x="40" y="72" width="40" height="9" rx="4.5" fill="#08C9E8" stroke="#152C49" strokeWidth="2" />
          <path d="M67 78 L75 94 L64 92 Z" fill="#075BEE" stroke="#152C49" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      {accessory === 'scarf_rose' && (
        <g>
          <rect x="40" y="72" width="40" height="9" rx="4.5" fill="#FF7FA3" stroke="#152C49" strokeWidth="2" />
          <path d="M67 78 L75 94 L64 92 Z" fill="#F43F5E" stroke="#152C49" strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      {accessory === 'collar_bell' && (
        <g>
          <rect x="43" y="73" width="34" height="6" rx="3" fill="#075BEE" stroke="#152C49" strokeWidth="1.8" />
          <circle cx="60" cy="80" r="4.5" fill="#FBBF24" stroke="#152C49" strokeWidth="1.8" />
        </g>
      )}
      {accessory === 'glasses_navy' && (
        <g fill="none" stroke="#152C49" strokeWidth="2.4">
          <circle cx="49" cy="54" r="7.5" fill="#08C9E8" fillOpacity="0.16" />
          <circle cx="71" cy="54" r="7.5" fill="#08C9E8" fillOpacity="0.16" />
          <line x1="56.5" y1="54" x2="63.5" y2="54" />
        </g>
      )}
      {accessory === 'beret_cream' && (
        <g>
          <ellipse cx="62" cy="33" rx="20" ry="8" fill="#FEF3C7" stroke="#152C49" strokeWidth="2.2" transform="rotate(-8 62 33)" />
          <line x1="63" y1="24" x2="65" y2="20" stroke="#152C49" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function CompanionPetCard() {
  const { locale } = useI18n();
  const { pet, feedPet, renamePet, equipPetAccessory } = usePhase09();
  const levelInfo = computePetLevel(pet.xp);

  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(pet.name);
  const [happyPulse, setHappyPulse] = useState(false);

  const moodLabel =
    pet.hunger >= 85
      ? locale === 'vi'
        ? '✨ Phấn khích lấp lánh'
        : '✨ Sparkling Happy'
      : pet.hunger >= 55
        ? locale === 'vi'
          ? '💛 Đang vui vẻ'
          : '💛 Feeling Cheerful'
        : pet.hunger >= 30
          ? locale === 'vi'
            ? '😌 Thư giãn'
            : '😌 Relaxed'
          : locale === 'vi'
            ? '🥺 Hơi đói bụng'
            : '🥺 A Little Hungry';

  function handleFeed() {
    feedPet();
    setHappyPulse(true);
    setTimeout(() => setHappyPulse(false), 1100);
  }

  function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    renamePet(draftName);
    setEditingName(false);
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#08C9E8]" />
          <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
            {locale === 'vi' ? 'BNUS Companion Pet' : 'BNUS Companion Pet'}
          </h3>
        </div>
        <Badge tone="cyan">Lv.{levelInfo.level}</Badge>
      </div>

      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:flex-row">
        <div className="shrink-0">
          <MinimalBnusCatSvg accessory={pet.accessory} happyPulse={happyPulse || pet.hunger >= 85} />
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2.5 text-center sm:text-left">
          {editingName ? (
            <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
              <input
                aria-label="Pet name"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={24}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold text-[var(--text-primary)]"
              />
              <Button type="submit" variant="primary" size="sm">
                <Check className="h-3.5 w-3.5" />
              </Button>
            </form>
          ) : (
            <div className="flex items-center justify-center gap-1.5 sm:justify-start">
              <span className="text-base font-extrabold text-[var(--text-primary)]">{pet.name}</span>
              <button
                type="button"
                aria-label="Rename pet"
                onClick={() => {
                  setDraftName(pet.name);
                  setEditingName(true);
                }}
                className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[#075BEE]"
              >
                <Edit3 className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                · {locale === 'vi' ? levelInfo.stageVi : levelInfo.stageEn}
              </span>
            </div>
          )}

          {/* XP Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-muted)]">
              <span>XP {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp}</span>
              <span>
                {moodLabel} · {pet.hunger}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${levelInfo.progressPct}%`,
                  backgroundImage: 'var(--brand-gradient)',
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-0.5">
            <Button variant="primary" size="sm" onClick={handleFeed}>
              <Utensils className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Cho ăn & Chơi (+15 XP)' : 'Feed & Play (+15 XP)'}
            </Button>
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Câu hỏi hằng ngày, Today’s Frame, Hộp thư & Nhịp tim cũng tự động cộng XP cho bé.'
                : 'Daily Question, Today’s Frame, Love Letters & Heart Pulse also feed your pet.'}
            </p>
          </div>
        </div>
      </div>

      {/* Synchronized Accessory Wardrobe */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-bold text-[var(--text-muted)]">
          {locale === 'vi'
            ? 'Phụ kiện đồng bộ giữa 2 máy:'
            : 'Real-time synced accessories:'}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {PET_ACCESSORIES.map((acc) => {
            const locked = levelInfo.level < acc.minLevel;
            const active = pet.accessory === acc.id;
            return (
              <button
                key={acc.id}
                type="button"
                disabled={locked}
                onClick={() => equipPetAccessory(acc.id)}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-45 ${
                  active
                    ? 'border-[#075BEE] bg-[#075BEE] text-white dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
                }`}
              >
                {locked && <Lock className="h-2.5 w-2.5" />}
                <span>{locale === 'vi' ? acc.labelVi : acc.labelEn}</span>
                {locked && <span className="text-[9px]">Lv.{acc.minLevel}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
}
