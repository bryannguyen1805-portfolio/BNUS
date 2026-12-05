'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CalendarHeart,
  Globe,
  Heart,
  Images,
  MapPin,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { calculateDaysTogether } from '@bnus/core';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useTheme } from '@/providers/ThemeProvider';
import { useI18n } from '@/providers/LocaleProvider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { locale, t, toggleLocale } = useI18n();
  const daysTogether = calculateDaysTogether('2022-08-02', '2026-12-05');

  const navItems = [
    { href: '/', label: t.nav.together, icon: Heart },
    { href: '/map', label: t.nav.map, icon: MapPin },
    { href: '/days', label: t.nav.days, icon: CalendarHeart },
    { href: '/memories', label: t.nav.memories, icon: Images },
    { href: '/settings', label: t.nav.settings, icon: Settings },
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
          </nav>

          {/* Desktop Mini Couple Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--text-primary)]">Bryan &amp; Krystal</span>
              <Badge tone="cyan">{daysTogether.toLocaleString()}d</Badge>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              {t.together.since} {locale === 'vi' ? '02/08/2022' : 'Aug 02, 2022'}
            </p>
            <Link
              href="/onboarding"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#075BEE] hover:underline dark:text-[#08C9E8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Onboarding &amp; Pairing</span>
            </Link>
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
            aria-label={t.common.switchLanguage}
            className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--bn-cyan)]"
          >
            <Globe className="h-4 w-4" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar (Compact Brand on Mobile, Contextual Header on Desktop) */}
        <header className="bnus-glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4 lg:px-8">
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
              aria-label={t.common.switchLanguage}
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
            <div className="hidden items-center gap-2 lg:flex">
              <Badge tone="rose">{t.brand.slogan}</Badge>
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-24 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation (iPhone Safari safe-area ready) */}
      <nav
        aria-label="Mobile navigation"
        className="bnus-glass safe-pb fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-[var(--border-subtle)] px-2 pt-2 lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] font-semibold transition-colors ${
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
    </div>
  );
}
