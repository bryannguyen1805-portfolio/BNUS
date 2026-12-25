'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AtSign, CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { useAuth } from '@/providers/AuthProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';

export default function RegisterPage() {
  const { mode, register } = useAuth();
  const { resolvedTheme } = useTheme();
  const { t } = useI18n();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await register({ email, password, displayName, username });
    if (!res.ok) {
      setError(res.error ?? 'Registration failed');
      return;
    }
    setDone(true);
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <Card elevated className="space-y-6 p-6 lg:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="compact" theme={resolvedTheme} className="h-9 w-auto" />
          <Badge tone={mode === 'live' ? 'emerald' : 'amber'} className="mt-3">
            {mode === 'live' ? t.auth.liveBadge : t.auth.sandboxBadge}
          </Badge>
          <h2 className="mt-3 text-xl font-extrabold text-[var(--text-primary)]">{t.auth.registerTitle}</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.auth.registerSubtitle}</p>
        </div>

        {done ? (
          <div className="space-y-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
            <p className="text-sm font-bold text-[var(--text-primary)]">{t.auth.verifyNotice}</p>
            <Link href="/pair" className="block">
              <Button variant="primary" className="w-full">
                {t.onboarding.ctaStart}
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-name" className="text-xs font-bold text-[var(--text-secondary)]">
                {t.auth.displayNameLabel}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="reg-name"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Quang Trí (Bryan)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-username" className="text-xs font-bold text-[var(--text-secondary)]">
                {t.auth.usernameLabel}
              </label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="reg-username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="bryan.tri"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="text-xs font-bold text-[var(--text-secondary)]">
                {t.auth.emailLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="bryan@bnus.app"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="text-xs font-bold text-[var(--text-secondary)]">
                {t.auth.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <input
                  id="reg-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, letters + numbers"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full">
              {t.auth.registerCta}
            </Button>
          </form>
        )}

        {!done && (
          <>
            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-[var(--border-subtle)]" />
              <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase text-[var(--text-muted)]">or</span>
              <div className="flex-grow border-t border-[var(--border-subtle)]" />
            </div>
            <GoogleSignInButton onError={setError} />
          </>
        )}

        <p className="text-center text-xs text-[var(--text-muted)]">
          {t.auth.haveAccount}{' '}
          <Link href="/auth/login" className="font-bold text-[#075BEE] hover:underline dark:text-[#08C9E8]">
            {t.auth.loginCta}
          </Link>
        </p>
      </Card>
    </div>
  );
}
