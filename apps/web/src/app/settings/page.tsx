'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, FileText, Globe, HardDrive, LogOut, Moon, Save, ShieldAlert, Sun, Unplug, UserCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useNotifications } from '@/providers/NotificationsProvider';
import { BnusPlusCard } from '@/components/phase10/BnusPlusCard';
import {
  disconnectDrive,
  fetchDriveStatus,
  finalizeDriveConnection,
  startDriveConnectRedirect,
  type DriveConnectionStatus,
} from '@/lib/drive/client';

export default function SettingsPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { locale, t, toggleLocale } = useI18n();
  const {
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
  const [driveStatus, setDriveStatus] = useState<DriveConnectionStatus | null>(null);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveNotice, setDriveNotice] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function initDrive() {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const driveParam = params.get('drive');
        const payloadParam = params.get('p');

        if (driveParam === 'finalize' && payloadParam) {
          setDriveBusy(true);
          const fin = await finalizeDriveConnection(payloadParam);
          if (active) {
            if (fin.ok) {
              setDriveNotice({
                tone: 'ok',
                text:
                  locale === 'vi'
                    ? 'Đã kết nối Google Drive thành công!'
                    : 'Google Drive connected successfully!',
              });
            } else {
              setDriveNotice({
                tone: 'err',
                text:
                  locale === 'vi'
                    ? `Không thể hoàn tất lưu kết nối Drive (${fin.error ?? 'unknown'}). Vui lòng thử lại.`
                    : `Could not finalize Drive connection (${fin.error ?? 'unknown'}). Please try again.`,
              });
            }
            setDriveBusy(false);
          }
          window.history.replaceState({}, '', '/settings');
        } else if (driveParam === 'connected') {
          if (active) {
            setDriveNotice({
              tone: 'ok',
              text:
                locale === 'vi'
                  ? 'Đã kết nối Google Drive thành công!'
                  : 'Google Drive connected successfully!',
            });
          }
          window.history.replaceState({}, '', '/settings');
        } else if (driveParam) {
          if (active) {
            setDriveNotice({
              tone: 'err',
              text:
                locale === 'vi'
                  ? `Kết nối Google Drive chưa hoàn tất (mã: ${driveParam}). Vui lòng thử bấm Kết nối lại.`
                  : `Google Drive connection failed (${driveParam}). Please try again.`,
            });
          }
          window.history.replaceState({}, '', '/settings');
        }
      }

      const status = await fetchDriveStatus(coupleSpace?.id ?? null);
      if (active) setDriveStatus(status);
    }

    void initDrive();
    return () => {
      active = false;
    };
  }, [coupleSpace?.id, locale]);
  const {
    webPushEnabled,
    emailAnniversaryEnabled,
    hideLockscreenDetails,
    setWebPushEnabled,
    setEmailAnniversaryEnabled,
    setHideLockscreenDetails,
  } = useNotifications();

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

        <Card className="space-y-4 border-[#08C9E8]/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-[#075BEE] dark:text-[#08C9E8]" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Google Drive Lưu trữ Ảnh (BYO)' : 'Google Drive Photo Storage (BYO)'}
              </h2>
            </div>
            <Badge tone={driveStatus?.connected ? 'cyan' : 'neutral'}>
              {driveStatus?.connected
                ? locale === 'vi'
                  ? 'Đã kết nối'
                  : 'Connected'
                : locale === 'vi'
                  ? 'Chưa kết nối'
                  : 'Not connected'}
            </Badge>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {locale === 'vi'
              ? 'Chỉ cần 1 trong 2 người kết nối Google Drive. Toàn bộ ảnh Locket, Together Booth, Album Kỷ niệm, Ảnh nền và Avatar sẽ được lưu thẳng vào thư mục "BNUS Memories" trên Drive đó — không lưu ảnh trên Supabase.'
              : 'Only one partner needs to connect Google Drive. All Locket snaps, Together Booth strips, Memory Albums, Cover Photo, and Avatars are saved directly into that "BNUS Memories" folder — never stored on Supabase.'}
          </p>

          {driveNotice && (
            <div
              className={`rounded-2xl border px-3.5 py-2.5 text-xs font-semibold ${
                driveNotice.tone === 'ok'
                  ? 'border-[#08C9E8]/35 bg-[#08C9E8]/10 text-[#075BEE] dark:text-[#08C9E8]'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-400'
              }`}
            >
              {driveNotice.text}
            </div>
          )}

          {driveStatus?.connected ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#08C9E8]/30 bg-[#08C9E8]/8 px-4 py-3 text-xs">
              <div>
                <p className="font-bold text-[var(--text-primary)]">
                  {driveStatus.connectedEmail ?? (locale === 'vi' ? 'Tài khoản Google Drive chung' : 'Shared Google Drive')}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {locale === 'vi' ? `Thư mục: ${driveStatus.folderName}` : `Folder: ${driveStatus.folderName}`}
                </p>
              </div>
              <Button
                variant="soft"
                size="sm"
                disabled={driveBusy}
                onClick={async () => {
                  if (!coupleSpace?.id) return;
                  setDriveBusy(true);
                  await disconnectDrive(coupleSpace.id);
                  const next = await fetchDriveStatus(coupleSpace.id);
                  setDriveStatus(next);
                  setDriveBusy(false);
                }}
              >
                <Unplug className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Ngắt kết nối' : 'Disconnect'}
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {driveStatus && !driveStatus.configured ? (
                <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                  {locale === 'vi'
                    ? 'Cần thêm GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET vào biến môi trường Vercel để kích hoạt nút kết nối.'
                    : 'Add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET to Vercel env vars to enable Google OAuth connection.'}
                </p>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">
                  {locale === 'vi'
                    ? 'Quyền tối thiểu: chỉ truy cập thư mục BNUS Memories (drive.file).'
                    : 'Minimal scope: BNUS Memories folder only (drive.file).'}
                </span>
              )}
              <Button
                variant="primary"
                size="sm"
                disabled={!coupleSpace?.id || !driveStatus?.configured}
                onClick={() => {
                  if (!coupleSpace?.id) return;
                  void startDriveConnectRedirect(coupleSpace.id);
                }}
              >
                <HardDrive className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Kết nối Google Drive' : 'Connect Google Drive'}
              </Button>
            </div>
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
                  ? 'Tài khoản đang trong 14 ngày chờ xóa vĩnh viễn. Bạn có thể hủy yêu cầu bất kỳ lúc nào trong thời hạn này.'
                  : 'Account is in the 14-day deletion recovery window. You can cancel anytime before expiry.'}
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
                    ? 'Xác nhận rời Couple Space: Chia sẻ vị trí sẽ ngắt ngay lập tức; Couple Space chuyển sang chế độ chỉ đọc 30 ngày để sao lưu; ảnh trên Google Drive vẫn thuộc quyền sở hữu của bạn.'
                    : 'Confirm leaving Couple Space: Location stops immediately; space archives read-only for 30 days; Google Drive photos remain owned by you.'
                  : locale === 'vi'
                    ? 'Xác nhận xóa tài khoản: Tài khoản bị ẩn ngay và tự động rời Couple Space. Sau 14 ngày chờ khôi phục, toàn bộ dữ liệu cá nhân sẽ bị xóa vĩnh viễn.'
                    : 'Confirm account deletion: Account is hidden immediately and leaves Couple Space. After 14 days, all personal data is permanently deleted.'}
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
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-[var(--text-secondary)]">{t.settings.lockscreenLabel}</span>
              <Switch
                checked={hideLockscreenDetails}
                onChange={setHideLockscreenDetails}
                ariaLabel={t.settings.lockscreenLabel}
              />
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
