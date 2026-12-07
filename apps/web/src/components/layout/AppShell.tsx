'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  CalendarHeart,
  Camera,
  CheckCheck,
  Globe,
  Heart,
  Images,
  Lock,
  MapPin,
  Moon,
  Settings,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { calculateDaysTogether, formatNotificationPayload } from '@bnus/core';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useCoupleData } from '@/providers/CoupleDataProvider';
import { useNotifications } from '@/providers/NotificationsProvider';

const FilmStudioModal = dynamic(
  () => import('@/components/studio/FilmStudioModal').then((m) => m.FilmStudioModal),
  { ssr: false }
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { locale, t, toggleLocale } = useI18n();
  const { user, partner, coupleSpace, loading } = useAuth();
  const { startDate } = useCoupleData();
  const { items, unreadCount, hideLockscreenDetails, markAllRead } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [filmOpen, setFilmOpen] = useState(false);

  const isPaired = Boolean(user && coupleSpace?.status === 'active' && partner);
  const todayIso = new Date().toISOString().slice(0, 10);
  const daysTogether = isPaired && startDate ? calculateDaysTogether(startDate, todayIso) : 0;
  const formattedStartDate = startDate
    ? locale === 'vi'
      ? startDate.split('-').reverse().join('/')
      : startDate
    : '';

  const navItems = [
    { href: '/', label: t.nav.together, icon: Heart },
    { href: '/map', label: t.nav.map, icon: MapPin },
    { href: '/days', label: t.nav.days, icon: CalendarHeart },
    { href: '/memories', label: t.nav.memories, icon: Images },
    { href: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const mobileCoreTabs = [
    { href: '/', label: t.nav.together, icon: Heart },
    { href: '/map', label: t.nav.map, icon: MapPin },
    { href: '/days', label: t.nav.days, icon: CalendarHeart },
    { href: '/memories', label: t.nav.memories, icon: Images },
  ];

  const currentNav = navItems.find((item) => item.href === pathname) ?? navItems[0];

  return (
    <div className="flex min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Fixed Sidebar (True Full-Viewport Desktop Layout >= 1024px) */}
      <aside className="hidden lg:flex lg:w-[272px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-[var(--border-subtle)] lg:bg-[var(--bg-surface)] lg:px-5 lg:py-6">
        <div className="space-y-6">
          <Link href="/" className="block px-2 focus-visible:outline-none">
            <BrandLogo variant="horizontal" theme={resolvedTheme} className="h-11 w-auto" />
          </Link>

          <nav aria-label="Main navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-[#08C9E8]/14 text-[#075BEE] dark:text-[#08C9E8]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.4 : 2} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setFilmOpen(true)}
              className="mt-2 flex w-full cursor-pointer items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-bold text-white shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
              style={{ background: 'var(--brand-gradient)' }}
            >
              <span className="flex items-center gap-3">
                <Camera className="h-[18px] w-[18px]" strokeWidth={2.2} />
                <span>{locale === 'vi' ? 'Máy ảnh Film' : 'Film Studio'}</span>
              </span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold">
                FUJI
              </span>
            </button>
          </nav>

          {/* Desktop Mini Couple Card (Synced with real account & Couple Space) */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            {loading ? (
              <div className="animate-pulse space-y-2.5">
                <div className="h-3.5 w-3/4 rounded-full bg-[var(--border-subtle)]" />
                <div className="h-3 w-1/2 rounded-full bg-[var(--border-subtle)]" />
                <div className="h-3 w-2/3 rounded-full bg-[var(--border-subtle)]" />
              </div>
            ) : (
              <>
                {isPaired ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {user!.displayName} &amp; {partner!.displayName}
                      </span>
                      <Badge tone="cyan">{daysTogether.toLocaleString()}d</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      {t.together.since} {formattedStartDate}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {user ? user.displayName : 'bnus.'}
                      </span>
                      <Badge tone="neutral">
                        {locale === 'vi' ? 'Chưa ghép đôi' : 'Not paired'}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      {user
                        ? locale === 'vi'
                          ? 'Kết nối với người yêu để bắt đầu đếm ngày.'
                          : 'Pair with your partner to start counting days.'
                        : locale === 'vi'
                          ? 'Đăng nhập để mở không gian riêng.'
                          : 'Sign in to open your private space.'}
                    </p>
                  </>
                )}
                <Link
                  href={user ? '/pair' : '/auth/login'}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#075BEE] hover:underline dark:text-[#08C9E8]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {user
                      ? isPaired
                        ? locale === 'vi'
                          ? 'Quản lý Couple Space'
                          : 'Manage Couple Space'
                        : locale === 'vi'
                          ? 'Kết nối Couple Space'
                          : 'Connect Couple Space'
                      : locale === 'vi'
                        ? 'Đăng nhập / Đăng ký'
                        : 'Sign in / Register'}
                  </span>
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Desktop Quick Controls */}
        <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={resolvedTheme === 'light' ? t.common.darkMode : t.common.lightMode}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
          >
            {resolvedTheme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            <span>{resolvedTheme === 'light' ? t.common.darkMode : t.common.lightMode}</span>
          </button>
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={`${locale.toUpperCase()} — ${t.common.switchLanguage}`}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
          >
            <Globe className="h-4 w-4" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Edge-to-edge hero on Mobile '/', contextual header on Desktop & subpages) */}
        <header
          className={`bnus-glass sticky top-0 z-30 min-h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4 pt-[env(safe-area-inset-top,0px)] lg:h-16 lg:px-8 lg:pt-0 ${
            pathname === '/' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden">
              <BrandLogo variant="compact" theme={resolvedTheme} className="h-8 w-auto" />
            </Link>
            <div className="hidden lg:block">
              <h1 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={`${locale.toUpperCase()} — ${t.common.switchLanguage}`}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)] lg:hidden"
            >
              <Globe className="h-3.5 w-3.5" />
              <span>{locale.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'light' ? t.common.darkMode : t.common.lightMode}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)] lg:hidden"
            >
              {resolvedTheme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#FF7FA3]" />
              )}
            </button>
            <Link
              href="/settings"
              aria-label={t.nav.settings}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)] lg:hidden"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <div className="hidden items-center gap-2 lg:flex">
              <Badge tone="rose">{t.brand.slogan}</Badge>
            </div>
          </div>
        </header>

        {/* Notification Center Drawer (Policy 8A+ Lock-screen Safe Preview) */}
        {notifOpen && (
          <div className="fixed top-16 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-float)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#075BEE] dark:text-[#08C9E8]" />
                <span className="text-sm font-bold text-[var(--text-primary)]">
                  {locale === 'vi' ? 'Thông báo' : 'Notifications'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#075BEE] hover:bg-[var(--bg-subtle)] dark:text-[#08C9E8]"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  {locale === 'vi' ? 'Đã đọc' : 'Read all'}
                </button>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  className="cursor-pointer rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mb-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
                <Lock className="h-3 w-3 text-[#08C9E8]" />
                <span>{locale === 'vi' ? 'Xem trước màn hình khóa:' : 'Lock-screen preview:'}</span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {
                  formatNotificationPayload(
                    {
                      kind: 'memory_shared',
                      title: 'Minh Thư',
                      body: 'Hoàng hôn Cầu Đất (Đà Lạt)',
                    },
                    { hideLockscreenDetails, locale }
                  ).body
                }
              </p>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto">
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-5 text-center">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">
                    {locale === 'vi' ? 'Chưa có thông báo mới' : 'No notifications yet'}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {locale === 'vi'
                      ? 'Khi có lời mời ghép đôi, kỷ niệm mới hoặc nhắc ngày đặc biệt, thông báo sẽ hiện tại đây.'
                      : 'Pairing invites, new memories, and anniversary reminders will appear here.'}
                  </p>
                </div>
              ) : (
                items.map((it) => (
                  <div
                    key={it.id}
                    className={`rounded-2xl border p-3 ${
                      it.read
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                        : 'border-[#08C9E8]/35 bg-[#08C9E8]/8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-[var(--text-primary)]">{it.title}</p>
                      <span className="text-[10px] text-[var(--text-muted)]">{it.createdAtLabel}</span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">{it.body}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Main Scrollable Content */}
        <main
          className={`mx-auto w-full max-w-[1440px] flex-1 pb-28 lg:px-8 lg:py-7 ${
            pathname === '/' ? 'px-0 pt-0' : 'px-4 pt-5'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5-item symmetrical bar with center Film Studio button) */}
      <nav
        aria-label="Mobile navigation"
        className="safe-pb fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 items-center border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-2 pt-2 shadow-[0_-6px_24px_rgba(21,44,73,0.08)] backdrop-blur-xl lg:hidden"
      >
        {mobileCoreTabs.slice(0, 2).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-[#075BEE] dark:text-[#08C9E8]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setFilmOpen(true)}
            aria-label={locale === 'vi' ? 'Mở Máy ảnh Film' : 'Open Film Studio'}
            style={{ background: 'var(--brand-gradient)' }}
            className="flex h-12 w-12 -translate-y-1 cursor-pointer items-center justify-center rounded-2xl text-white shadow-[0_6px_18px_rgba(7,91,238,0.35)] ring-4 ring-[var(--bg-surface)] transition-transform hover:scale-105 active:scale-95"
          >
            <Camera className="h-5 w-5" strokeWidth={2.3} />
          </button>
        </div>

        {mobileCoreTabs.slice(2).map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors ${
                active
                  ? 'text-[#075BEE] dark:text-[#08C9E8]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.9} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {filmOpen && <FilmStudioModal open={filmOpen} onClose={() => setFilmOpen(false)} />}
    </div>
  );
}
