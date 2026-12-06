'use client';

import React, { useState } from 'react';
import { Check, Crown, ShieldCheck, Sparkles } from 'lucide-react';
import { BNUS_PLUS_PLANS, type BillingCycle } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { usePhase10 } from '@/providers/Phase10Provider';

export function BnusPlusCard() {
  const { locale } = useI18n();
  const { spacePlanTier, activateCouplePass } = usePhase10();
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('yearly');
  const [activating, setActivating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleActivate() {
    setActivating(true);
    setFeedback(null);
    const res = await activateCouplePass(selectedCycle);
    setActivating(false);
    if (res.ok) {
      setFeedback(
        locale === 'vi'
          ? 'Đã kích hoạt BNUS Plus (Couple-Pass) cho cả 2 bạn!'
          : 'BNUS Plus (Couple-Pass) is now active for both of you!'
      );
    } else if (res.error) {
      setFeedback(res.error);
    }
  }

  return (
    <Card className="space-y-4 border-[#08C9E8]/35">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#08C9E8] to-[#075BEE] text-white">
            <Crown className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-[var(--text-primary)]">
              BNUS Plus · Couple-Pass
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {locale === 'vi'
                ? '1 người mua = Cả 2 cùng dùng · Hỗ trợ VietQR / PayOS'
                : '1 subscription = Both partners unlocked · Zero platform tax'}
            </p>
          </div>
        </div>
        <Badge tone={spacePlanTier === 'plus' ? 'emerald' : 'cyan'}>
          {spacePlanTier === 'plus' ? 'BNUS Plus Active' : 'BNUS Free'}
        </Badge>
      </div>

      {/* Privacy Promise Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-3 text-xs text-[var(--text-secondary)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          {locale === 'vi'
            ? 'Cam kết 0đ mãi mãi: Toàn bộ tính năng Bảo mật Nghị định 13 (tắt vị trí xóa tọa độ, ẩn màn hình khóa) và lưu ảnh gốc trên BYO Google Drive luôn MIỄN PHÍ 100%.'
            : 'Forever-Free Promise: All Decree 13 privacy controls & unlimited original-quality BYO Google Drive storage are always 100% FREE.'}
        </span>
      </div>

      {/* Plan Picker */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {BNUS_PLUS_PLANS.map((plan) => {
          const active = selectedCycle === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedCycle(plan.id)}
              className={`flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-[#075BEE] bg-[#08C9E8]/12 ring-2 ring-[#08C9E8]/30 dark:border-[#08C9E8]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[#08C9E8]/60'
              }`}
            >
              <div className="space-y-1">
                {plan.badgeVi && (
                  <Badge tone="rose">{locale === 'vi' ? plan.badgeVi : plan.badgeEn}</Badge>
                )}
                <p className="text-xs font-extrabold text-[var(--text-primary)]">
                  {locale === 'vi' ? plan.nameVi : plan.nameEn}
                </p>
              </div>
              <p className="text-sm font-extrabold text-[#075BEE] dark:text-[#08C9E8]">
                {locale === 'vi' ? plan.priceLabelVi : plan.priceLabelEn}
              </p>
            </button>
          );
        })}
      </div>

      {/* Benefits list */}
      <ul className="grid grid-cols-1 gap-1.5 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
        {[
          locale === 'vi' ? 'Lưu không giới hạn quán ăn & bộ sưu tập' : 'Unlimited saved food spots & collections',
          locale === 'vi' ? 'Không giới hạn thư Time Capsule & Open When' : 'Unlimited Time Capsule & Open When letters',
          locale === 'vi' ? 'Lưu vĩnh viễn kho Today’s Frame & Together Booth' : 'Permanent Today’s Frame & Together Booth archive',
          locale === 'vi' ? 'Mở khóa phụ kiện đặc biệt cho BNUS Companion Pet' : 'Exclusive BNUS Companion Pet wardrobe items',
        ].map((perk) => (
          <li key={perk} className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 shrink-0 text-[#08C9E8]" />
            <span>{perk}</span>
          </li>
        ))}
      </ul>

      {feedback && (
        <p className="rounded-xl bg-[#08C9E8]/12 px-3 py-2 text-xs font-bold text-[#075BEE] dark:text-[#08C9E8]">
          {feedback}
        </p>
      )}

      {spacePlanTier !== 'plus' && (
        <Button variant="primary" onClick={() => void handleActivate()} disabled={activating}>
          <Sparkles className="h-4 w-4" />
          {locale === 'vi'
            ? 'Kích hoạt thử Couple-Pass (Preview)'
            : 'Activate Couple-Pass (Preview)'}
        </Button>
      )}
    </Card>
  );
}
