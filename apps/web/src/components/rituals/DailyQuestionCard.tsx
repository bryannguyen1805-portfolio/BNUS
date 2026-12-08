'use client';

import React, { useState } from 'react';
import { Check, EyeOff, HelpCircle, Lock, Sparkles } from 'lucide-react';
import type { DailyChoice } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';

export function DailyQuestionCard() {
  const { locale } = useI18n();
  const { partner } = useAuth();
  const {
    todayPrompt,
    myChoice,
    myGuess,
    partnerAnswered,
    partnerChoice,
    partnerGuess,
    bothAnswered,
    matched,
    submitDailyChoice,
  } = useRituals();

  const [draftChoice, setDraftChoice] = useState<DailyChoice | null>(null);
  const [draftGuess, setDraftGuess] = useState<DailyChoice | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'your partner');
  const question = locale === 'vi' ? todayPrompt.questionVi : todayPrompt.questionEn;
  const optA = locale === 'vi' ? todayPrompt.optionAVi : todayPrompt.optionAEn;
  const optB = locale === 'vi' ? todayPrompt.optionBVi : todayPrompt.optionBEn;

  async function handleLockSubmit() {
    if (!draftChoice || !draftGuess || submitting) return;
    setSubmitting(true);
    try {
      await submitDailyChoice(draftChoice, draftGuess);
    } finally {
      setSubmitting(false);
    }
  }

  const iGuessedRight = bothAnswered && myGuess && partnerChoice ? myGuess === partnerChoice : null;
  const partnerGuessedRight =
    bothAnswered && partnerGuess && myChoice ? partnerGuess === myChoice : null;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
            <HelpCircle className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Câu hỏi hôm nay' : 'Daily Question'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Chọn đáp án & đoán ý nhau · Mở khóa khi cả hai xong'
                : 'Pick & guess each other · Unlocks when both lock in'}
            </p>
          </div>
        </div>

        {bothAnswered ? (
          <Badge tone={matched ? 'emerald' : 'rose'}>
            <Sparkles className="h-3 w-3" />
            {matched
              ? locale === 'vi'
                ? 'Trùng gu 100%!'
                : '100% Match!'
              : locale === 'vi'
                ? 'Khác gu thú vị'
                : 'Opposite Vibes'}
          </Badge>
        ) : myChoice ? (
          <Badge tone="cyan">
            <Lock className="h-3 w-3" />
            {partnerAnswered
              ? locale === 'vi'
                ? 'Đang mở khóa...'
                : 'Unlocking...'
              : locale === 'vi'
                ? `Đã khóa · Chờ ${partnerName}`
                : `Locked · Waiting for ${partnerName}`}
          </Badge>
        ) : partnerAnswered ? (
          <Badge tone="rose">
            {locale === 'vi' ? `${partnerName} đã khóa đáp án!` : `${partnerName} locked in!`}
          </Badge>
        ) : (
          <Badge tone="neutral">{locale === 'vi' ? 'Đoán ý nhau' : 'Guess Mode'}</Badge>
        )}
      </div>

      <p className="text-sm font-bold leading-snug text-[var(--text-primary)]">{question}</p>

      {/* Case 1: Both answered -> Reveal choices & Guess results */}
      {bothAnswered ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                { id: 'a' as const, label: 'A', text: optA },
                { id: 'b' as const, label: 'B', text: optB },
              ] as const
            ).map((opt) => {
              const isMine = myChoice === opt.id;
              const isPartner = partnerChoice === opt.id;
              return (
                <div
                  key={opt.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-3.5 ${
                    isMine && isPartner
                      ? 'border-emerald-500/60 bg-emerald-500/10'
                      : isMine
                        ? 'border-[#08C9E8] bg-[#08C9E8]/12'
                        : isPartner
                          ? 'border-[#FF7FA3] bg-[#FF7FA3]/12'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-75'
                  }`}
                >
                  <div className="space-y-1">
                    <span className="inline-block text-[10px] font-extrabold tracking-wider text-[#075BEE] uppercase dark:text-[#08C9E8]">
                      {opt.label}
                    </span>
                    <p className="text-xs font-bold text-[var(--text-primary)]">{opt.text}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {isMine && (
                      <span className="rounded-full bg-[#075BEE] px-2 py-0.5 text-[10px] font-bold text-white">
                        {locale === 'vi' ? 'Bạn' : 'You'}
                      </span>
                    )}
                    {isPartner && (
                      <span className="rounded-full bg-[#FF7FA3] px-2 py-0.5 text-[10px] font-bold text-white">
                        {partnerName}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {(iGuessedRight !== null || partnerGuessedRight !== null) && (
            <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs sm:grid-cols-2">
              {iGuessedRight !== null && (
                <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <span>{iGuessedRight ? '🎯' : '😅'}</span>
                  <span>
                    {iGuessedRight
                      ? locale === 'vi'
                        ? `Bạn đoán trúng ý ${partnerName}!`
                        : `You guessed ${partnerName} right!`
                      : locale === 'vi'
                        ? `Bạn đoán lệch ý ${partnerName} xíu`
                        : `Missed ${partnerName}'s pick`}
                  </span>
                </div>
              )}
              {partnerGuessedRight !== null && (
                <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                  <span>{partnerGuessedRight ? '💖' : '🤭'}</span>
                  <span>
                    {partnerGuessedRight
                      ? locale === 'vi'
                        ? `${partnerName} cũng đoán trúng bạn!`
                        : `${partnerName} guessed you right!`
                      : locale === 'vi'
                        ? `${partnerName} đoán lệch ý bạn rồi`
                        : `${partnerName} missed yours`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      ) : myChoice ? (
        /* Case 2: User locked in, waiting for partner */
        <div className="space-y-3 rounded-2xl border border-[#08C9E8]/40 bg-[#08C9E8]/8 p-4 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#08C9E8]/20 text-[#075BEE] dark:text-[#08C9E8]">
            <EyeOff className="h-5 w-5" />
          </div>
          <p className="text-xs font-extrabold text-[var(--text-primary)]">
            {locale === 'vi'
              ? `Đáp án đã được khóa! Chờ ${partnerName} chọn xong để mở khóa cùng lúc.`
              : `Your answer is locked! Waiting for ${partnerName} to unlock together.`}
          </p>
          <div className="flex flex-wrap justify-center gap-2 text-[11px] font-bold text-[var(--text-secondary)]">
            <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1">
              {locale === 'vi' ? 'Bạn chọn:' : 'Your pick:'}{' '}
              <strong className="text-[#075BEE] dark:text-[#08C9E8]">{myChoice.toUpperCase()}</strong>
            </span>
            {myGuess && (
              <span className="rounded-full bg-[var(--bg-surface)] px-3 py-1">
                {locale === 'vi' ? `Đoán ${partnerName}:` : `Guessed ${partnerName}:`}{' '}
                <strong className="text-[#FF7FA3]">{myGuess.toUpperCase()}</strong>
              </span>
            )}
          </div>
        </div>
      ) : (
        /* Case 3: Pick my answer (A/B) + Guess partner's answer (A/B) -> Lock */
        <div className="space-y-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold tracking-wide text-[#075BEE] uppercase dark:text-[#08C9E8]">
              {locale === 'vi' ? '1. Lựa chọn của bạn' : '1. Your choice'}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(
                [
                  { id: 'a' as const, label: 'A', text: optA },
                  { id: 'b' as const, label: 'B', text: optB },
                ] as const
              ).map((opt) => {
                const selected = draftChoice === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftChoice(opt.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3 text-left transition-all ${
                      selected
                        ? 'border-[#08C9E8] bg-[#08C9E8]/14 shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#08C9E8]/60'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-extrabold text-[#075BEE] dark:text-[#08C9E8]">
                        {opt.label}
                      </span>
                      <p className="text-xs font-bold text-[var(--text-primary)]">{opt.text}</p>
                    </div>
                    {selected && (
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#075BEE] text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold tracking-wide text-[#B41850] uppercase dark:text-[#FF7FA3]">
              {locale === 'vi'
                ? `2. Đoán xem ${partnerName} chọn gì?`
                : `2. Guess ${partnerName}'s pick`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'a' as const, label: 'A', text: optA },
                  { id: 'b' as const, label: 'B', text: optB },
                ] as const
              ).map((opt) => {
                const guessed = draftGuess === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraftGuess(opt.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-all ${
                      guessed
                        ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#FF7FA3]/60'
                    }`}
                  >
                    <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                      {opt.label}. {opt.text}
                    </span>
                    {guessed && (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FF7FA3] text-white">
                        <Check className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={!draftChoice || !draftGuess || submitting}
            onClick={() => void handleLockSubmit()}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>
              {locale === 'vi' ? 'Khóa đáp án & Gửi' : 'Lock Answer & Submit'}
            </span>
          </Button>
        </div>
      )}
    </Card>
  );
}
