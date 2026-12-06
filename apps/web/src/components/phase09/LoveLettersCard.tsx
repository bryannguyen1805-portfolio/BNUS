'use client';

import React, { useState } from 'react';
import { Clock, Lock, Mail, MailOpen, Plus, Send, Sparkles, X } from 'lucide-react';
import { OPEN_WHEN_PRESETS, canUnlockLetter, type LetterMode } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePhase09, type LoveLetterItem } from '@/providers/Phase09Provider';

export function LoveLettersCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const { letters, sendLetter, openLetter } = usePhase09();

  const [showCompose, setShowCompose] = useState(false);
  const [title, setTitle] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [letterMode, setLetterMode] = useState<LetterMode>('time_capsule');
  const [unlockDate, setUnlockDate] = useState(() => {
    const dt = new Date(Date.now() + 30 * 24 * 3600_000);
    return dt.toISOString().slice(0, 10);
  });
  const [openWhenPrompt, setOpenWhenPrompt] = useState(OPEN_WHEN_PRESETS[0].labelVi);
  const [sending, setSending] = useState(false);

  const [readingLetter, setReadingLetter] = useState<{ item: LoveLetterItem; text: string } | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'your partner');

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !bodyText.trim()) return;
    setSending(true);
    const res = await sendLetter({
      title,
      bodyText,
      mode: letterMode,
      unlockAt: letterMode === 'time_capsule' ? `${unlockDate}T00:00:00+07:00` : null,
      openWhenPrompt: letterMode === 'open_when' ? openWhenPrompt : null,
    });
    setSending(false);
    if (res.ok) {
      setTitle('');
      setBodyText('');
      setShowCompose(false);
    }
  }

  async function handleOpen(item: LoveLetterItem) {
    setOpenError(null);
    const isSender = item.senderId === user?.id;
    if (!canUnlockLetter({ mode: item.mode, unlockAt: item.unlockAt, openedAt: item.openedAt, isSender })) {
      setOpenError(
        locale === 'vi'
          ? `Thư Time Capsule đang niêm phong đến ngày ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}.`
          : `This Time Capsule is sealed until ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}.`
      );
      return;
    }
    const res = await openLetter(item.id);
    if (res.ok) {
      setReadingLetter({ item, text: res.bodyText ?? item.bodyText ?? '' });
    } else if (res.error) {
      setOpenError(res.error);
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#075BEE]/12 text-[#075BEE] dark:bg-[#08C9E8]/15 dark:text-[#08C9E8]">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Hộp thư Time Capsule' : 'Time Capsule Letters'}
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Thư hẹn ngày mở & “Open when...” · Niêm phong bảo mật phía server'
                : 'Scheduled & “Open when...” letters · Server-enforced seal'}
            </p>
          </div>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowCompose((v) => !v)}>
          <Plus className="h-3.5 w-3.5" />
          {locale === 'vi' ? 'Viết thư' : 'Write Letter'}
        </Button>
      </div>

      {openError && (
        <p role="alert" className="rounded-xl bg-amber-500/12 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          {openError}
        </p>
      )}

      {/* Compose Form */}
      {showCompose && (
        <form
          onSubmit={handleSend}
          className="space-y-3 rounded-2xl border border-[#08C9E8]/40 bg-[var(--bg-subtle)] p-4"
        >
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'time_capsule', labelVi: 'Hẹn ngày mở', labelEn: 'Time Capsule' },
                { id: 'open_when', labelVi: 'Open when...', labelEn: 'Open when...' },
                { id: 'instant', labelVi: 'Gửi ngay', labelEn: 'Instant' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setLetterMode(m.id)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold transition-all ${
                  letterMode === m.id
                    ? 'border-[#075BEE] bg-[#075BEE] text-white dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {locale === 'vi' ? m.labelVi : m.labelEn}
              </button>
            ))}
          </div>

          {letterMode === 'time_capsule' && (
            <div className="flex items-center gap-2 text-xs">
              <Clock className="h-3.5 w-3.5 text-[#08C9E8]" />
              <span className="font-semibold text-[var(--text-secondary)]">
                {locale === 'vi' ? 'Mở khóa vào ngày:' : 'Unlock on:'}
              </span>
              <input
                aria-label="Unlock date"
                type="date"
                required
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
              />
            </div>
          )}

          {letterMode === 'open_when' && (
            <div className="flex flex-wrap gap-1.5">
              {OPEN_WHEN_PRESETS.map((preset) => {
                const label = locale === 'vi' ? preset.labelVi : preset.labelEn;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setOpenWhenPrompt(label)}
                    className={`cursor-pointer rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                      openWhenPrompt === label
                        ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 text-[#FF7FA3]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <input
            aria-label="Letter title"
            required
            maxLength={100}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              locale === 'vi'
                ? `Tiêu đề thư gửi ${partnerName}...`
                : `Letter title for ${partnerName}...`
            }
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
          />

          <div className="space-y-1">
            <textarea
              aria-label="Letter body"
              required
              rows={4}
              maxLength={2000}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder={
                locale === 'vi'
                  ? 'Viết điều bạn muốn nhắn gửi (tối đa 2.000 ký tự)...'
                  : 'Write your letter (up to 2,000 characters)...'
              }
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-primary)]"
            />
            <p className="text-right text-[10px] text-[var(--text-muted)]">{bodyText.length}/2000</p>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="soft" size="sm" onClick={() => setShowCompose(false)}>
              {locale === 'vi' ? 'Hủy' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={sending}>
              <Send className="h-3.5 w-3.5" />
              {locale === 'vi' ? 'Niêm phong & Gửi' : 'Seal & Send'}
            </Button>
          </div>
        </form>
      )}

      {/* Letter List */}
      {letters.length === 0 ? (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <Sparkles className="h-4 w-4 shrink-0 text-[#FF7FA3]" />
          <p className="text-xs text-[var(--text-muted)]">
            {locale === 'vi'
              ? 'Chưa có lá thư nào — hãy viết 1 lá thư hẹn ngày mở cho kỷ niệm sắp tới hoặc “Mở khi bạn nhớ mình”!'
              : 'No letters yet — seal a Time Capsule for your next anniversary or an “Open when…” note!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {letters.map((item) => {
            const isSender = item.senderId === user?.id;
            const locked = item.isLocked && !isSender;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleOpen(item)}
                className="flex cursor-pointer flex-col justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-left transition-colors hover:border-[#08C9E8]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[var(--text-primary)]">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {item.mode === 'time_capsule' && item.unlockAt
                        ? `${locale === 'vi' ? 'Mở ngày' : 'Unlocks'} ${formatDate(item.unlockAt.slice(0, 10))}`
                        : item.mode === 'open_when' && item.openWhenPrompt
                          ? item.openWhenPrompt
                          : locale === 'vi'
                            ? 'Thư gửi ngay'
                            : 'Instant letter'}
                    </p>
                  </div>
                  <Badge tone={locked ? 'amber' : 'cyan'}>
                    {locked ? <Lock className="h-3 w-3" /> : <MailOpen className="h-3 w-3" />}
                    {locked
                      ? locale === 'vi'
                        ? 'Niêm phong'
                        : 'Sealed'
                      : isSender
                        ? locale === 'vi'
                          ? 'Đã gửi'
                          : 'Sent'
                        : locale === 'vi'
                          ? 'Mở đọc'
                          : 'Read'}
                  </Badge>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Editorial Reading Modal */}
      {readingLetter && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <Card elevated className="w-full max-w-lg space-y-4 p-6">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <Badge tone="rose" className="mb-1.5">
                  {readingLetter.item.mode === 'open_when' && readingLetter.item.openWhenPrompt
                    ? readingLetter.item.openWhenPrompt
                    : 'bnus. Time Capsule'}
                </Badge>
                <h4 className="text-base font-extrabold text-[var(--text-primary)]">
                  {readingLetter.item.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Close letter"
                onClick={() => setReadingLetter(null)}
                className="cursor-pointer rounded-xl p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="max-h-72 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {readingLetter.text}
            </p>
            <div className="flex justify-end border-t border-[var(--border-subtle)] pt-3">
              <Button variant="primary" size="sm" onClick={() => setReadingLetter(null)}>
                {locale === 'vi' ? 'Đóng thư' : 'Close'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </Card>
  );
}
