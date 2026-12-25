'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';

export default function LoginPage() {
  const router = useRouter();
  const { mode, login } = useAuth();
  const { resolvedTheme } = useTheme();
  const { t } = useI18n();
  const [email, setEmail] = useState('bryan@bnus.app');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Login failed');
      return;
    }
    router.push('/');
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <Card elevated className="space-y-6 p-6 lg:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="compact" theme={resolvedTheme} className="h-9 w-auto" />
          <Badge tone={mode === 'live' ? 'emerald' : 'amber'} className="mt-3">
            {mode === 'live' ? t.auth.liveBadge : t.auth.sandboxBadge}
          </Badge>
          <h2 className="mt-3 text-xl font-extrabold text-[var(--text-primary)]">{t.auth.loginTitle}</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.auth.loginSubtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="text-xs font-bold text-[var(--text-secondary)]">
              {t.auth.emailLabel}
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-bold text-[var(--text-secondary)]">
                {t.auth.passwordLabel}
              </label>
              <Link href="/auth/forgot-password" className="text-xs font-semibold text-[#075BEE] hover:underline dark:text-[#08C9E8]">
                {t.auth.forgotLink}
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {t.auth.loginCta}
          </Button>
        </form>

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-[var(--border-subtle)]" />
          <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase text-[var(--text-muted)]">or</span>
          <div className="flex-grow border-t border-[var(--border-subtle)]" />
        </div>

        <GoogleSignInButton onError={setError} />

        <p className="text-center text-xs text-[var(--text-muted)]">
          {t.auth.noAccount}{' '}
          <Link href="/auth/register" className="font-bold text-[#075BEE] hover:underline dark:text-[#08C9E8]">
            {t.auth.registerCta}
          </Link>
        </p>
      </Card>
    </div>
  );
}
