'use client';

import React from 'react';
import { Check, EyeOff, HelpCircle, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';

export function DailyQuestionCard() {
  const { locale } = useI18n();
  const { partner } = useAuth();
  const {
    todayPrompt,
    myChoice,
    partnerAnswered,
    partnerChoice,
    bothAnswered,
    matched,
    submitDailyChoice,
  } = useRituals();

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'your partner');
  const question = locale === 'vi' ? todayPrompt.questionVi : todayPrompt.questionEn;
  const optA = locale === 'vi' ? todayPrompt.optionAVi : todayPrompt.optionAEn;
  const optB = locale === 'vi' ? todayPrompt.optionBVi : todayPrompt.optionBEn;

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
                ? 'Ẩn đáp án cho đến khi cả hai cùng chọn'
                : 'Answers stay hidden until you both pick'}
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
            <EyeOff className="h-3 w-3" />
            {partnerAnswered
              ? locale === 'vi'
                ? 'Đang mở khóa...'
                : 'Unlocking...'
              : locale === 'vi'
                ? `Đang chờ ${partnerName}`
                : `Waiting for ${partnerName}`}
          </Badge>
        ) : partnerAnswered ? (
          <Badge tone="rose">
            {locale === 'vi' ? `${partnerName} đã chọn!` : `${partnerName} picked!`}
          </Badge>
        ) : (
          <Badge tone="neutral">{locale === 'vi' ? '30 giây' : '30 sec'}</Badge>
        )}
      </div>

      <p className="text-sm font-bold leading-snug text-[var(--text-primary)]">{question}</p>

      {/* Split-pill A vs B */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => void submitDailyChoice('a')}
          className={`group relative flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all ${
            myChoice === 'a'
              ? 'border-[#08C9E8] bg-[#08C9E8]/14 shadow-sm'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#08C9E8]/60'
          }`}
        >
          <div className="space-y-1">
            <span className="inline-block text-[10px] font-extrabold tracking-wider text-[#075BEE] uppercase dark:text-[#08C9E8]">
              A
            </span>
            <p className="text-xs font-bold text-[var(--text-primary)]">{optA}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {myChoice === 'a' && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#075BEE] text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
            {bothAnswered && partnerChoice === 'a' && (
              <span className="rounded-full bg-[#FF7FA3]/20 px-2 py-0.5 text-[10px] font-bold text-[#FF7FA3]">
                {partnerName}
              </span>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={() => void submitDailyChoice('b')}
          className={`group relative flex cursor-pointer items-center justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all ${
            myChoice === 'b'
              ? 'border-[#FF7FA3] bg-[#FF7FA3]/14 shadow-sm'
              : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#FF7FA3]/60'
          }`}
        >
          <div className="space-y-1">
            <span className="inline-block text-[10px] font-extrabold tracking-wider text-[#FF7FA3] uppercase">
              B
            </span>
            <p className="text-xs font-bold text-[var(--text-primary)]">{optB}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {myChoice === 'b' && (
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#FF7FA3] text-white">
                <Check className="h-3 w-3" />
              </span>
            )}
            {bothAnswered && partnerChoice === 'b' && (
              <span className="rounded-full bg-[#08C9E8]/20 px-2 py-0.5 text-[10px] font-bold text-[#075BEE] dark:text-[#08C9E8]">
                {partnerName}
              </span>
            )}
          </div>
        </button>
      </div>
    </Card>
  );
}
