'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Mail } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes('@')) return;
    setSent(true);
  }

  return (
    <div className="mx-auto max-w-md py-4">
      <Card elevated className="space-y-5 p-6 lg:p-8">
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{t.auth.forgotTitle}</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.auth.forgotSubtitle}</p>
        </div>

        {sent ? (
          <div className="space-y-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
            <p className="text-xs font-semibold text-[var(--text-primary)]">{t.auth.verifyNotice}</p>
            <Link href="/auth/reset-password" className="block">
              <Button variant="soft" size="sm" className="w-full">
                {t.auth.resetTitle} →
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="bryan@bnus.app"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-2.5 pr-3.5 pl-10 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full">
              {t.auth.sendResetCta}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
