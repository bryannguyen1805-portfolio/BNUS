'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bell, FileText, Globe, LogOut, Moon, Save, ShieldAlert, Sun, UserCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useNotifications } from '@/providers/NotificationsProvider';
import { BnusPlusCard } from '@/components/phase10/BnusPlusCard';

export default function SettingsPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { locale, t, toggleLocale } = useI18n();
  const {
    mode,
    user,
    partner,
    coupleSpace,
    deletionRequestedAt,
    updateProfile,
    logout,
    leaveCoupleSpace,
    requestAccountDeletion,
    cancelAccountDeletion,
  } = useAuth();

  const [displayName, setDisplayName] = useState(user?.displayName ?? 'Quang Trí (Bryan)');
  const [username, setUsername] = useState(user?.username ?? 'bryan.tri');
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'leave' | 'delete' | null>(null);
  const {
    webPushEnabled,
    emailAnniversaryEnabled,
    hideLockscreenDetails,
    setWebPushEnabled,
    setEmailAnniversaryEnabled,
    setHideLockscreenDetails,
    sendTestNotification,
  } = useNotifications();
  const [testNotifPreview, setTestNotifPreview] = useState<string | null>(null);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await updateProfile({ displayName, username });
    setProfileMsg(res.ok ? (locale === 'vi' ? 'Đã lưu hồ sơ!' : 'Profile saved!') : res.error ?? 'Error');
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
      <div className="space-y-5">
        {/* Phase 10 — BNUS Plus Couple-Pass */}
        <BnusPlusCard />

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#08C9E8]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">{t.settings.accountTitle}</h2>
            </div>
            <Badge tone={mode === 'live' ? 'emerald' : 'amber'}>
              {mode === 'live' ? t.auth.liveBadge : t.auth.sandboxBadge}
            </Badge>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">{t.settings.accountDesc}</p>

          {user ? (
            <form onSubmit={handleSaveProfile} className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-[var(--text-secondary)]">{t.auth.displayNameLabel}</label>
                  <input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[var(--text-secondary)]">Username</label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
              {profileMsg && <p className="text-xs font-semibold text-[#075BEE] dark:text-[#08C9E8]">{profileMsg}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button type="submit" variant="primary" size="sm">
                  <Save className="h-3.5 w-3.5" />
                  {locale === 'vi' ? 'Lưu hồ sơ' : 'Save Profile'}
                </Button>
                <Button type="button" variant="soft" size="sm" onClick={() => logout()}>
                  <LogOut className="h-3.5 w-3.5" />
                  {t.auth.logoutCta}
                </Button>
              </div>
            </form>
          ) : (
            <Link href="/auth/login">
              <Button variant="primary" size="sm">
                {t.auth.loginCta}
              </Button>
            </Link>
          )}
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
          <div className="flex items-center justify-between gap-2 text-rose-600 dark:text-rose-400">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5" />
              <h2 className="text-base font-bold">{t.settings.lifecycleTitle}</h2>
            </div>
            {coupleSpace?.status === 'archived' && <Badge tone="amber">Archived · 30d</Badge>}
          </div>

          {partner && coupleSpace?.status === 'active' && (
            <p className="text-xs text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Đang kết nối với:' : 'Paired with:'}{' '}
              <strong>
                {partner.displayName} (@{partner.username})
              </strong>
            </p>
          )}

          {deletionRequestedAt ? (
            <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                {locale === 'vi'
                  ? 'Tài khoản đang trong 14 ngày chờ xóa cứng (9A). Bạn có thể hủy yêu cầu bất kỳ lúc nào trong thời hạn này.'
                  : 'Account is in the 14-day deletion recovery window (9A). You can cancel anytime before expiry.'}
              </p>
              <Button variant="primary" size="sm" onClick={() => cancelAccountDeletion()}>
                {locale === 'vi' ? 'Hủy yêu cầu xóa tài khoản' : 'Cancel Account Deletion'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('leave')}>
                {t.settings.leaveSpace}
              </Button>
              <Button variant="danger" size="sm" onClick={() => setConfirmAction('delete')}>
                {t.settings.deleteAccount}
              </Button>
            </div>
          )}

          {confirmAction && (
            <div className="space-y-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <p className="text-xs leading-relaxed font-semibold text-[var(--text-primary)]">
                {confirmAction === 'leave'
                  ? locale === 'vi'
                    ? 'Xác nhận rời Couple Space (9A): Chia sẻ vị trí sẽ ngắt ngay lập tức; Couple Space chuyển sang chế độ chỉ đọc 30 ngày để sao lưu; ảnh trên BYO Google Drive vẫn thuộc quyền sở hữu của chủ Drive.'
                    : 'Confirm leaving Couple Space (9A): Location stops immediately; space archives read-only for 30 days; BYO Google Drive photos remain owned by the Drive holder.'
                  : locale === 'vi'
                    ? 'Xác nhận xóa tài khoản (9A): Tài khoản bị ẩn ngay và tự động rời Couple Space. Sau 14 ngày chờ khôi phục, toàn bộ dữ liệu cá nhân sẽ bị xóa cứng vĩnh viễn.'
                    : 'Confirm account deletion (9A): Account is hidden immediately and leaves Couple Space. After 14 days, all personal data is permanently deleted.'}
              </p>
              <div className="flex gap-2">
                <Button variant="soft" size="sm" onClick={() => setConfirmAction(null)}>
                  {t.common.cancel}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    if (confirmAction === 'leave') await leaveCoupleSpace();
                    else await requestAccountDeletion();
                    setConfirmAction(null);
                  }}
                >
                  {t.common.confirm}
                </Button>
              </div>
            </div>
          )}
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
              <Switch checked={webPushEnabled} onChange={setWebPushEnabled} ariaLabel={t.settings.pushLabel} />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.emailAnnivLabel}</span>
              <Switch
                checked={emailAnniversaryEnabled}
                onChange={setEmailAnniversaryEnabled}
                ariaLabel={t.settings.emailAnnivLabel}
              />
            </div>
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.lockscreenLabel}</span>
              <Switch
                checked={hideLockscreenDetails}
                onChange={setHideLockscreenDetails}
                ariaLabel={t.settings.lockscreenLabel}
              />
            </div>
            <div className="space-y-2">
              <Button
                variant="soft"
                size="sm"
                onClick={() => setTestNotifPreview(sendTestNotification(locale))}
              >
                <Bell className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Gửi thông báo thử nghiệm' : 'Send Test Notification'}
              </Button>
              {testNotifPreview && (
                <p className="rounded-xl bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)]">
                  {testNotifPreview}
                </p>
              )}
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
