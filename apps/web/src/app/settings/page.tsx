'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, FileText, Globe, Moon, ShieldAlert, Sun, UserCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';

export default function SettingsPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { locale, t, toggleLocale } = useI18n();
  const [pushOn, setPushOn] = useState(true);
  const [emailOn, setEmailOn] = useState(true);
  const [lockHide, setLockHide] = useState(true);

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
      <div className="space-y-5">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#08C9E8]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settings.accountTitle}</h2>
            </div>
            <Badge tone="emerald">1B Verified</Badge>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t.settings.accountDesc}</p>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settings.appearanceTitle}</h2>

          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              {resolvedTheme === 'light' ? <Sun className="h-4 w-4 text-amber-500" /> : <Moon className="h-4 w-4 text-[#08C9E8]" />}
              <span>{t.settings.themeLabel}</span>
            </div>
            <Button variant="soft" size="sm" onClick={toggleTheme}>
              {resolvedTheme === 'light' ? t.common.lightMode : t.common.darkMode}
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-semibold">
              <Globe className="h-4 w-4 text-[#075BEE] dark:text-[#08C9E8]" />
              <span>{t.settings.localeLabel}</span>
            </div>
            <Button variant="soft" size="sm" onClick={toggleLocale}>
              {locale === 'vi' ? 'Tiếng Việt' : 'English'}
            </Button>
          </div>
        </Card>

        <Card className="space-y-4 border-rose-500/25">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <ShieldAlert className="h-5 w-5" />
            <h2 className="text-base font-bold">{t.settings.lifecycleTitle}</h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="danger" size="sm">
              {t.settings.leaveSpace}
            </Button>
            <Button variant="danger" size="sm">
              {t.settings.deleteAccount}
            </Button>
          </div>
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-5 w-5 text-[#FF7FA3]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settings.notificationsTitle}</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.pushLabel}</span>
              <Switch checked={pushOn} onChange={setPushOn} ariaLabel={t.settings.pushLabel} />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.emailAnnivLabel}</span>
              <Switch checked={emailOn} onChange={setEmailOn} ariaLabel={t.settings.emailAnnivLabel} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.lockscreenLabel}</span>
              <Switch checked={lockHide} onChange={setLockHide} ariaLabel={t.settings.lockscreenLabel} />
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#075BEE] dark:text-[#08C9E8]" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settings.legalTitle}</h2>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/privacy"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
            >
              {t.settings.privacyPolicy} →
            </Link>
            <Link
              href="/terms"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
            >
              {t.settings.termsOfService} →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
