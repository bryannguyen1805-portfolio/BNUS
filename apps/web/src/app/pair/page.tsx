'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Copy,
  KeyRound,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  UserSearch,
  XCircle,
} from 'lucide-react';
import type { PublicProfile } from '@bnus/api';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/providers/AuthProvider';
import { useI18n } from '@/providers/LocaleProvider';

export default function PairPage() {
  const { locale, t } = useI18n();
  const {
    mode,
    user,
    partner,
    coupleSpace,
    pendingInvitation,
    searchByExactUsername,
    sendUsernameRequest,
    createInviteCode,
    revokePendingInvitation,
    acceptInvitationCode,
  } = useAuth();

  const [query, setQuery] = useState('@krystal.thu');
  const [searchResult, setSearchResult] = useState<PublicProfile | null>(null);
  const [searchDone, setSearchDone] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await searchByExactUsername(query);
    setSearchResult(res);
    setSearchDone(true);
  }

  async function handleSendRequest() {
    if (!searchResult) return;
    const res = await sendUsernameRequest(searchResult);
    setFeedback(res.ok ? (locale === 'vi' ? 'Đã gửi yêu cầu kết nối 2 chiều!' : 'Connection request sent!') : res.error ?? 'Error');
  }

  async function handleGenerateCode() {
    const res = await createInviteCode();
    if (res.ok && res.code) {
      setFeedback(locale === 'vi' ? `Đã tạo mã mời 24h: ${res.code}` : `Generated 24h invite code: ${res.code}`);
    } else {
      setFeedback(res.error ?? 'Error');
    }
  }

  async function handleAcceptCode(e: React.FormEvent) {
    e.preventDefault();
    const res = await acceptInvitationCode(codeInput);
    if (res.ok) {
      setFeedback(locale === 'vi' ? '🎉 Đã kích hoạt Couple Space thành công!' : '🎉 Couple Space activated!');
      setCodeInput('');
    } else {
      setFeedback(res.error ?? 'Invalid code');
    }
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md py-6">
        <Card className="space-y-4 text-center">
          <p className="text-sm font-bold text-[var(--text-primary)]">{t.auth.loginTitle}</p>
          <Link href="/auth/login">
            <Button variant="primary" className="w-full">
              {t.auth.loginCta}
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge tone={mode === 'live' ? 'emerald' : 'amber'}>
            {mode === 'live' ? t.auth.liveBadge : t.auth.sandboxBadge}
          </Badge>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">{t.pair.title}</h2>
          <p className="text-sm text-[var(--text-secondary)]">{t.pair.subtitle}</p>
        </div>
        {coupleSpace?.status === 'active' && partner && (
          <Badge tone="emerald">
            <UserCheck className="h-3.5 w-3.5" />
            {partner.displayName} (@{partner.username})
          </Badge>
        )}
      </div>

      {coupleSpace?.status === 'active' && partner && (
        <Card elevated className="bnus-hero-surface flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-sm font-extrabold">
                {locale === 'vi' ? 'Couple Space đang hoạt động' : 'Couple Space Active'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {user.displayName} (@{user.username}) &amp; {partner.displayName} (@{partner.username})
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/">
              <Button variant="primary" size="sm">
                {t.nav.together} →
              </Button>
            </Link>
            <Link href="/settings">
              <Button variant="soft" size="sm">
                {t.nav.settings}
              </Button>
            </Link>
          </div>
        </Card>
      )}

      {pendingInvitation && (
        <Card className="space-y-3 border-[#08C9E8]/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="cyan">Pending · 24h</Badge>
            <Button variant="danger" size="sm" onClick={() => revokePendingInvitation()}>
              <XCircle className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Thu hồi lời mời' : 'Revoke'}
            </Button>
          </div>
          {pendingInvitation.code ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[#08C9E8] bg-[var(--bg-subtle)] px-4 py-3">
              <code className="text-base font-extrabold tracking-widest text-[#075BEE] dark:text-[#08C9E8]">
                {pendingInvitation.code}
              </code>
              <Button
                variant="soft"
                size="sm"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    navigator.clipboard.writeText(pendingInvitation.code!);
                  }
                  setFeedback(locale === 'vi' ? 'Đã sao chép mã mời!' : 'Invite code copied!');
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
            </div>
          ) : (
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {locale === 'vi'
                ? `Đã gửi yêu cầu kết nối tới @${pendingInvitation.inviteeUsername} — Đang chờ đối phương xác nhận.`
                : `Connection request sent to @${pendingInvitation.inviteeUsername} — Awaiting confirmation.`}
            </p>
          )}
          {mode === 'sandbox' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => acceptInvitationCode(pendingInvitation.code ?? pendingInvitation.id)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Sandbox: Giả lập đối phương Chấp nhận' : 'Sandbox: Simulate Partner Accepts'}
            </Button>
          )}
        </Card>
      )}

      {feedback && (
        <p role="status" className="rounded-2xl border border-[#08C9E8]/30 bg-[#08C9E8]/10 px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]">
          {feedback}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Method A: Exact-Match Username Search (Anti-Enumeration) */}
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]">
              <UserSearch className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.pair.byUsernameTitle}</h3>
              <p className="text-xs text-[var(--text-muted)]">{t.pair.byUsernameDesc}</p>
            </div>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              aria-label="Partner username"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="@krystal.thu"
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
            />
            <Button type="submit" variant="soft" size="sm">
              <Search className="h-4 w-4" />
              {locale === 'vi' ? 'Tìm' : 'Find'}
            </Button>
          </form>

          {searchDone && (
            searchResult ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{searchResult.displayName}</p>
                  <p className="text-xs text-[var(--text-muted)]">@{searchResult.username}</p>
                </div>
                <Button variant="primary" size="sm" onClick={handleSendRequest}>
                  <Send className="h-3.5 w-3.5" />
                  {locale === 'vi' ? 'Gửi lời mời' : 'Invite'}
                </Button>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                {locale === 'vi'
                  ? 'Không tìm thấy username khớp chính xác (chỉ tìm khớp chính xác để chống quét tài khoản).'
                  : 'No exact username match found (exact-match only for anti-enumeration security).'}
              </p>
            )
          )}
        </Card>

        {/* Method B: 8-char 24h Invite Code */}
        <Card className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF7FA3]/18 text-[#D6336C] dark:text-[#FF7FA3]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{t.pair.byCodeTitle}</h3>
              <p className="text-xs text-[var(--text-muted)]">{t.pair.byCodeDesc}</p>
            </div>
          </div>

          <Button variant="primary" className="w-full" onClick={handleGenerateCode}>
            <RefreshCw className="h-4 w-4" />
            {locale === 'vi' ? 'Tạo mã mời 8 ký tự (24h)' : 'Generate 8-Char Invite Code (24h)'}
          </Button>

          <form onSubmit={handleAcceptCode} className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
            <label htmlFor="invite-code-input" className="text-xs font-bold text-[var(--text-secondary)]">
              {locale === 'vi' ? 'Hoặc nhập mã mời bạn nhận được:' : 'Or enter an invite code you received:'}
            </label>
            <div className="flex gap-2">
              <input
                id="invite-code-input"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="BNUS-XXXX-XXXX"
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm uppercase text-[var(--text-primary)] focus:border-[var(--bn-cyan)] focus:outline-none"
              />
              <Button type="submit" variant="soft" size="sm">
                <ShieldCheck className="h-4 w-4" />
                {locale === 'vi' ? 'Chấp nhận' : 'Accept'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
