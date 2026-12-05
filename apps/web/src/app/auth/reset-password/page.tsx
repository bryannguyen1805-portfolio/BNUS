'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Lock } from 'lucide-react';
import { validatePassword } from '@bnus/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

export default function ResetPasswordPage() {
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const check = validatePassword(password);
    if (!check.valid) {
      setError(`password_${check.reason}`);
      return;
    }
    setSaved(true);
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <Card elevated className="space-y-5 p-6 lg:p-8">
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{t.auth.resetTitle}</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.auth.resetSubtitle}</p>
        </div>

        {saved ? (
          <div className="space-y-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
            <Link href="/auth/login" className="block">
              <Button variant="primary" className="w-full">
                {t.auth.loginCta}
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t.auth.newPasswordLabel}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
              />
            </div>
            {error && (
              <p role="alert" className="rounded-xl bg-rose-500/12 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}
            <Button type="submit" variant="primary" className="w-full">
              {t.auth.savePasswordCta}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
