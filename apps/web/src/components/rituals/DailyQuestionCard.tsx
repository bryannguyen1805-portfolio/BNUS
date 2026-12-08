'use client';

import React, { useState } from 'react';
import { ArrowLeft, Check, Lock, Sparkles } from 'lucide-react';
import type { DailyChoice } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';

const CATEGORY_LABEL: Record<string, { icon: string; vi: string; en: string }> = {
  food: { icon: '🍽️', vi: 'Ăn uống', en: 'Food' },
  travel: { icon: '✈️', vi: 'Du lịch', en: 'Travel' },
  weekend: { icon: '✨', vi: 'Cuối tuần', en: 'Weekend' },
  home: { icon: '🏡', vi: 'Ở nhà', en: 'Home' },
  lifestyle: { icon: '💛', vi: 'Hai đứa', en: 'Us' },
};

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

  const [step, setStep] = useState<'pick' | 'guess'>('pick');
  const [draftChoice, setDraftChoice] = useState<DailyChoice | null>(null);
  const [draftGuess, setDraftGuess] = useState<DailyChoice | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'your partner');
  const partnerFirstName = partnerName.split(' ')[0];
  const question = locale === 'vi' ? todayPrompt.questionVi : todayPrompt.questionEn;
  const optA = locale === 'vi' ? todayPrompt.optionAVi : todayPrompt.optionAEn;
  const optB = locale === 'vi' ? todayPrompt.optionBVi : todayPrompt.optionBEn;
  const cat = CATEGORY_LABEL[todayPrompt.category] ?? CATEGORY_LABEL.lifestyle;

  async function handleConfirmLock(guess: DailyChoice) {
    if (!draftChoice || submitting) return;
    setDraftGuess(guess);
    setSubmitting(true);
    try {
      await submitDailyChoice(draftChoice, guess);
    } finally {
      setSubmitting(false);
    }
  }

  const iGuessedRight = bothAnswered && myGuess && partnerChoice ? myGuess === partnerChoice : null;
  const partnerGuessedRight =
    bothAnswered && partnerGuess && myChoice ? partnerGuess === myChoice : null;

  return (
    <Card className="space-y-4 overflow-hidden">
      {/* Top Bar: Topic Pill + Single Status Pill */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-secondary)]">
          <span aria-hidden="true">{cat.icon}</span>
          <span>{locale === 'vi' ? cat.vi : cat.en}</span>
        </span>

        {bothAnswered ? (
          <Badge tone={matched ? 'emerald' : 'rose'}>
            <Sparkles className="h-3 w-3" />
            {matched
              ? locale === 'vi'
                ? 'Cùng gu!'
                : 'Same vibe!'
              : locale === 'vi'
                ? 'Hai cá tính'
                : 'Two sides'}
          </Badge>
        ) : myChoice ? (
          <Badge tone="cyan">
            <Lock className="h-3 w-3" />
            {locale === 'vi' ? `Chờ ${partnerFirstName}` : `Waiting for ${partnerFirstName}`}
          </Badge>
        ) : partnerAnswered ? (
          <Badge tone="rose">
            {locale === 'vi' ? `${partnerFirstName} đang đợi bạn` : `${partnerFirstName} is waiting`}
          </Badge>
        ) : (
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {step === 'pick' ? '1 / 2' : '2 / 2'}
          </span>
        )}
      </div>

      {/* Main Question */}
      <h3 className="text-[15px] leading-snug font-extrabold text-[var(--text-primary)] sm:text-base">
        {question}
      </h3>

      {/* State 1: Both answered -> Visual Side-by-Side Reveal */}
      {bothAnswered ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                { id: 'a' as const, text: optA },
                { id: 'b' as const, text: optB },
              ] as const
            ).map((opt) => {
              const isMine = myChoice === opt.id;
              const isPartner = partnerChoice === opt.id;
              const bothPickedThis = isMine && isPartner;

              return (
                <div
                  key={opt.id}
                  className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-3.5 transition-all ${
                    bothPickedThis
                      ? 'border-emerald-500/50 bg-emerald-500/10'
                      : isMine
                        ? 'border-[#08C9E8]/70 bg-[#08C9E8]/10'
                        : isPartner
                          ? 'border-[#FF7FA3]/70 bg-[#FF7FA3]/10'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] opacity-60'
                  }`}
                >
                  <p className="text-[13px] leading-snug font-bold text-[var(--text-primary)]">
                    {opt.text}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isMine && (
                      <span className="rounded-full bg-[#075BEE] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {locale === 'vi' ? 'Bạn' : 'You'}
                      </span>
                    )}
                    {isPartner && (
                      <span className="rounded-full bg-[#FF7FA3] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        {partnerFirstName}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {(iGuessedRight !== null || partnerGuessedRight !== null) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-secondary)]">
              {iGuessedRight !== null && (
                <span>
                  {iGuessedRight ? '🎯 ' : '😅 '}
                  {iGuessedRight
                    ? locale === 'vi'
                      ? `Bạn đoán trúng ý ${partnerFirstName}`
                      : `You guessed ${partnerFirstName} right`
                    : locale === 'vi'
                      ? `Bạn đoán lệch ý ${partnerFirstName}`
                      : `You missed ${partnerFirstName}'s pick`}
                </span>
              )}
              {partnerGuessedRight !== null && (
                <span>
                  {partnerGuessedRight ? '💖 ' : '🤭 '}
                  {partnerGuessedRight
                    ? locale === 'vi'
                      ? `${partnerFirstName} cũng đoán trúng bạn`
                      : `${partnerFirstName} guessed you too`
                    : locale === 'vi'
                      ? `${partnerFirstName} đoán hụt rồi`
                      : `${partnerFirstName} missed yours`}
                </span>
              )}
            </div>
          )}
        </div>
      ) : myChoice ? (
        /* State 2: Sealed Envelope Waiting for Partner */
        <div className="rounded-2xl border border-[#08C9E8]/35 bg-gradient-to-br from-[#08C9E8]/10 via-transparent to-[#FF7FA3]/10 p-4 text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--bg-surface)] text-[#075BEE] shadow-sm dark:text-[#08C9E8]">
            <Lock className="h-4 w-4" />
          </div>
          <p className="text-xs font-bold text-[var(--text-primary)]">
            {locale === 'vi'
              ? `Đã giữ bí mật câu trả lời của bạn. Chờ ${partnerFirstName} chọn nữa là mở nhé!`
              : `Your answer is sealed. Waiting for ${partnerFirstName} to unlock together!`}
          </p>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            {locale === 'vi' ? 'Bạn chọn:' : 'You:'}{' '}
            <strong className="text-[var(--text-primary)]">{myChoice === 'a' ? optA : optB}</strong>
            {myGuess ? (
              <>
                {' · '}
                {locale === 'vi' ? `Đoán ${partnerFirstName}:` : `Guessed:`}{' '}
                <strong className="text-[#B41850] dark:text-[#FF7FA3]">
                  {myGuess === 'a' ? optA : optB}
                </strong>
              </>
            ) : null}
          </p>
        </div>
      ) : step === 'pick' ? (
        /* State 3A: Clean Step 1 — Pick your side */
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            {locale === 'vi' ? 'Bạn nghiêng về bên nào?' : 'Which side feels like you?'}
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setDraftChoice('a');
                setStep('guess');
              }}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#08C9E8]/35 bg-gradient-to-br from-[#08C9E8]/10 to-transparent p-4 text-left transition-all hover:border-[#08C9E8] hover:shadow-sm active:scale-[0.99]"
            >
              <span className="text-[13px] leading-snug font-bold text-[var(--text-primary)]">
                {optA}
              </span>
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#08C9E8]/60 group-hover:bg-[#08C9E8]/25" />
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftChoice('b');
                setStep('guess');
              }}
              className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#FF7FA3]/35 bg-gradient-to-br from-[#FF7FA3]/10 to-transparent p-4 text-left transition-all hover:border-[#FF7FA3] hover:shadow-sm active:scale-[0.99]"
            >
              <span className="text-[13px] leading-snug font-bold text-[var(--text-primary)]">
                {optB}
              </span>
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#FF7FA3]/60 group-hover:bg-[#FF7FA3]/25" />
            </button>
          </div>
        </div>
      ) : (
        /* State 3B: Clean Step 2 — Guess partner's choice & Lock */
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs">
            <span className="truncate text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Bạn chọn:' : 'Your pick:'}{' '}
              <strong className="text-[var(--text-primary)]">
                {draftChoice === 'a' ? optA : optB}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                setStep('pick');
                setDraftGuess(null);
              }}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-bold text-[#075BEE] hover:underline dark:text-[#08C9E8]"
            >
              <ArrowLeft className="h-3 w-3" />
              {locale === 'vi' ? 'Đổi lại' : 'Change'}
            </button>
          </div>

          <p className="text-xs font-bold text-[#B41850] dark:text-[#FF7FA3]">
            {locale === 'vi'
              ? `Theo bạn, ${partnerFirstName} sẽ chọn bên nào?`
              : `Which one do you think ${partnerFirstName} picks?`}
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {(
              [
                { id: 'a' as const, text: optA },
                { id: 'b' as const, text: optB },
              ] as const
            ).map((opt) => {
              const selected = draftGuess === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraftGuess(opt.id)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#FF7FA3]/60'
                  }`}
                >
                  <span className="text-[13px] leading-snug font-bold text-[var(--text-primary)]">
                    {opt.text}
                  </span>
                  {selected && (
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FF7FA3] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={!draftGuess || submitting}
            onClick={() => draftGuess && void handleConfirmLock(draftGuess)}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{locale === 'vi' ? 'Chốt & Giữ bí mật' : 'Lock Answer'}</span>
          </Button>
        </div>
      )}
    </Card>
  );
}
