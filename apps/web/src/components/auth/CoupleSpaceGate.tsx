'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Camera, HeartHandshake, LogIn, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button, getButtonClassName } from '@/components/ui/Button';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/LocaleProvider';

export function CoupleSpaceGate({ children }: { children: React.ReactNode }) {
  const { user, coupleSpace, loading, startSoloSandbox } = useAuth();
  const { locale, t } = useI18n();
  const [startingSolo, setStartingSolo] = useState(false);
  const [oauthError, setOauthError] = useState<string | null>(null);

  const loginPromptCard = (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-10">
      <Card elevated className="bnus-hero-surface space-y-5 p-6 text-center sm:p-10">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
          <LogIn className="h-6 w-6" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            BNUS — Just us, always.
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
            {locale === 'vi'
              ? 'BNUS là không gian riêng tư dành riêng cho cặp đôi để chia sẻ khoảnh khắc mỗi ngày (Today’s Frame), lưu giữ album kỷ niệm trên Google Drive cá nhân, đánh dấu bản đồ hẹn hò và chăm sóc ngôi nhà chung Ourhome.'
              : 'BNUS is a private digital space for couples to share daily moments (Today’s Frame), preserve photo memories in your own Google Drive, pin meaningful places on a shared map, and nurture a cozy virtual home together.'}
          </p>
        </div>

        <div className="mx-auto max-w-sm space-y-2.5 pt-1">
          <div className="flex gap-2">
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
          <GoogleSignInButton onError={setOauthError} />
          {oauthError && (
            <p role="alert" className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {oauthError}
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="space-y-2 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
            <Camera className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Today’s Frame &amp; Memories</h2>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Capture live daily moments and organize shared photo albums stored privately in your own Google Drive folder.
          </p>
        </Card>
        <Card className="space-y-2 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF7FA3]/15 text-[#E11D48]">
            <MapPin className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Couple Map &amp; Rituals</h2>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Save favorite date spots, answer daily couple questions, and keep track of anniversaries with mutual consent.
          </p>
        </Card>
        <Card className="space-y-2 p-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <h2 className="text-sm font-bold text-[var(--text-primary)]">Privacy &amp; Google Drive Compliance</h2>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            BNUS uses minimal <code className="font-mono">drive.file</code> permission strictly for user-uploaded couple photos in a dedicated app folder. BNUS never accesses other Drive files and strictly prohibits AI-generated non-consensual intimate imagery (AI NCII) or unauthorized content.
          </p>
        </Card>
      </div>

      <footer className="flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--text-muted)]">
        <Link href="/privacy" className="font-semibold hover:text-[var(--text-primary)] hover:underline">
          Privacy Policy
        </Link>
        <span>·</span>
        <Link href="/terms" className="font-semibold hover:text-[var(--text-primary)] hover:underline">
          Terms of Service
        </Link>
      </footer>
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
