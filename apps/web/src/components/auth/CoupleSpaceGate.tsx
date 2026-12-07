'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HeartHandshake, LogIn, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/LocaleProvider';

export function CoupleSpaceGate({ children }: { children: React.ReactNode }) {
  const { user, coupleSpace, loading, startSoloSandbox } = useAuth();
  const { locale, t } = useI18n();
  const [startingSolo, setStartingSolo] = useState(false);

  const loginPromptCard = (
    <div className="mx-auto min-h-[480px] max-w-md py-8 sm:min-h-[560px]">
      <Card elevated className="space-y-4 p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
          <LogIn className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-extrabold text-[var(--text-primary)]">{t.auth.loginTitle}</h2>
        <p className="text-xs text-[var(--text-muted)]">{t.auth.loginSubtitle}</p>
        <div className="flex gap-2 pt-2">
          <Link
            href="/auth/login"
            style={{ background: 'var(--brand-gradient)' }}
            className={getButtonClassName({ variant: 'primary', className: 'flex-1 min-h-11' })}
          >
            {t.auth.loginCta}
          </Link>
          <Link
            href="/auth/register"
            className={getButtonClassName({ variant: 'soft', className: 'flex-1 min-h-11' })}
          >
            {t.auth.registerCta}
          </Link>
        </div>
      </Card>
    </div>
  );

  if (loading || !user) {
    return (
      <>
        <div className={loading ? "[[data-has-session='1']_&]:hidden" : undefined}>{loginPromptCard}</div>
        {loading && (
          <div className="mx-auto hidden min-h-[calc(100dvh-13.5rem)] w-full max-w-6xl sm:min-h-[calc(100dvh-12rem)] xl:min-h-[480px] [[data-has-session='1']_&]:block">
            <div className="animate-pulse space-y-5 xl:grid xl:grid-cols-[minmax(360px,430px)_minmax(0,1fr)] xl:gap-6 xl:space-y-0">
              <div className="h-[calc(100dvh-13.5rem)] w-full rounded-b-[28px] bg-[var(--bg-subtle)] sm:h-[calc(100dvh-12rem)] lg:rounded-[28px] xl:h-[480px]" />
              <div className="space-y-5 px-4 lg:px-0">
                <div className="h-56 rounded-3xl bg-[var(--bg-subtle)]" />
                <div className="h-44 rounded-3xl bg-[var(--bg-subtle)]" />
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  if (!coupleSpace || (coupleSpace.status !== 'active' && coupleSpace.status !== 'solo_draft')) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <Card elevated className="bnus-hero-surface space-y-4 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-surface)] text-[#FF7FA3] shadow-sm">
            <HeartHandshake className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
            {locale === 'vi'
              ? `Chào ${user.displayName}! Bạn chưa kết nối Couple Space`
              : `Hi ${user.displayName}! You haven't paired a Couple Space yet`}
          </h2>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {locale === 'vi'
              ? 'Dữ liệu BNUS luôn được cô lập riêng cho từng cặp đôi. Bạn có thể ghép đôi ngay bằng Mã mời 24h, hoặc mở Pre-pair Sandbox để chuẩn bị trước quán ăn, thú cưng và thư chờ người ấy.'
              : 'BNUS data is strictly isolated per couple. Pair right away with a 24h Invite Code, or start Pre-pair Sandbox to prepare food spots, your companion pet, and waiting letters first.'}
          </p>
          <div className="flex flex-col justify-center gap-2.5 pt-2 sm:flex-row">
            <Link href="/pair">
              <Button variant="primary" className="w-full sm:w-auto">
                {t.pair.title} →
              </Button>
            </Link>
            <Button
              variant="soft"
              disabled={startingSolo}
              onClick={async () => {
                setStartingSolo(true);
                await startSoloSandbox();
                setStartingSolo(false);
              }}
              className="w-full sm:w-auto"
            >
              <Sparkles className="h-4 w-4 text-[#08C9E8]" />
              {locale === 'vi' ? 'Dùng trước khi ghép đôi' : 'Start Before Partner Joins'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <>
      {coupleSpace.status === 'solo_draft' && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#08C9E8]/35 bg-[#08C9E8]/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
            <Sparkles className="h-4 w-4 shrink-0 text-[#075BEE] dark:text-[#08C9E8]" />
            <span>
              {locale === 'vi'
                ? 'Chế độ Pre-pair Sandbox: Mọi dữ liệu bạn tạo sẽ tự động gộp vào Couple Space chung khi người ấy nhập mã mời!'
                : 'Pre-pair Sandbox Mode: Everything you prepare here automatically merges when your partner accepts your invite!'}
            </span>
          </div>
          <Link href="/pair">
            <Button variant="primary" size="sm">
              {locale === 'vi' ? 'Mời người ấy →' : 'Invite Partner →'}
            </Button>
          </Link>
        </div>
      )}
      {children}
    </>
  );
}
