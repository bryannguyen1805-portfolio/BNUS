'use client';

import React from 'react';
import Link from 'next/link';
import { HeartHandshake, LogIn } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/LocaleProvider';

export function CoupleSpaceGate({ children }: { children: React.ReactNode }) {
  const { user, coupleSpace } = useAuth();
  const { locale, t } = useI18n();

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-8">
        <Card elevated className="space-y-4 p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
            <LogIn className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-extrabold text-[var(--text-primary)]">{t.auth.loginTitle}</h2>
          <p className="text-xs text-[var(--text-muted)]">{t.auth.loginSubtitle}</p>
          <div className="flex gap-2 pt-2">
            <Link href="/auth/login" className="flex-1">
              <Button variant="primary" className="w-full">
                {t.auth.loginCta}
              </Button>
            </Link>
            <Link href="/auth/register" className="flex-1">
              <Button variant="soft" className="w-full">
                {t.auth.registerCta}
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (!coupleSpace || coupleSpace.status !== 'active') {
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
              ? 'Dữ liệu BNUS luôn được cô lập riêng cho từng cặp đôi. Hãy kết nối với người yêu bằng Username hoặc Mã mời 24h để mở không gian chung hoàn toàn mới của hai bạn.'
              : 'BNUS data is strictly isolated per couple. Pair with your partner via Username or 24h Invite Code to open your own private space.'}
          </p>
          <div className="pt-2">
            <Link href="/pair">
              <Button variant="primary">
                {t.pair.title} →
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
