'use client';

import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Camera,
  Clock,
  Heart,
  Inbox,
  Lock,
  Mail,
  MailOpen,
  MessageCircleHeart,
  Music2,
  Pin,
  Plus,
  Send,
  Sparkles,
  Stamp,
  Trash2,
  X,
} from 'lucide-react';
import {
  LETTER_PAPER_PRESETS,
  LETTER_SEAL_PRESETS,
  LETTER_STAMP_PRESETS,
  OPEN_WHEN_PRESETS,
  canUnlockLetter,
  type LetterKind,
  type LetterMode,
  type LetterPaperStyle,
  type LetterSealStyle,
  type LetterStampCode,
} from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DriveAwareImage } from '@/components/ui/DriveAwareImage';
import { uploadImageToDriveOrFallback } from '@/lib/drive/client';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { usePhase09, type LoveLetterItem } from '@/providers/Phase09Provider';
import {
  DriveAudioPlayer,
  MUSIC_MOOD_PRESETS,
  MusicAttachmentCard,
  VoiceRecorderControl,
} from './LetterMediaAttachments';

type MailboxShelf = 'inbox' | 'sealed' | 'pinned' | 'timeline';

function getPaperClasses(paper: LetterPaperStyle = 'cream'): {
  surface: string;
  text: string;
  muted: string;
  border: string;
} {
  switch (paper) {
    case 'rose':
      return {
        surface: 'bg-gradient-to-br from-[#FFF5F7] via-[#FFF0F4] to-[#FFE4EC]',
        text: 'text-[#4C1D2E]',
        muted: 'text-[#9D4E68]',
        border: 'border-[#FBCFE8]',
      };
    case 'midnight':
      return {
        surface: 'bg-gradient-to-br from-[#0F1B33] via-[#162544] to-[#1E293B]',
        text: 'text-[#F8FAFC]',
        muted: 'text-[#94A3B8]',
        border: 'border-[#334155]',
      };
    case 'kraft':
      return {
        surface: 'bg-gradient-to-br from-[#F6EAD7] via-[#EFE0C7] to-[#E6D1B1]',
        text: 'text-[#432818]',
        muted: 'text-[#7F5539]',
        border: 'border-[#D4B483]',
      };
    case 'cream':
    default:
      return {
        surface: 'bg-gradient-to-br from-[#FFFCF5] via-[#FFF9EC] to-[#FDF2D8]',
        text: 'text-[#2E261B]',
        muted: 'text-[#7A6B57]',
        border: 'border-[#EADBC0]',
      };
  }
}

function getSealPreset(seal: LetterSealStyle = 'wax_rose') {
  return LETTER_SEAL_PRESETS.find((s) => s.id === seal) ?? LETTER_SEAL_PRESETS[0];
}

function getStampPreset(stamp: LetterStampCode = 'heart_mail') {
  return LETTER_STAMP_PRESETS.find((s) => s.id === stamp) ?? LETTER_STAMP_PRESETS[0];
}

function WaxSealBadge({
  seal,
  size = 'sm',
}: {
  seal?: LetterSealStyle;
  size?: 'sm' | 'lg';
}) {
  const preset = getSealPreset(seal);
  const dim = size === 'lg' ? 'h-14 w-14' : 'h-7 w-7';
  const heartDim = size === 'lg' ? 'h-6 w-6' : 'h-3.5 w-3.5';
  return (
    <span
      title={preset.labelVi}
      style={{
        background: `radial-gradient(circle at 30% 30%, ${preset.accent}, ${preset.color} 72%)`,
      }}
      className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full shadow-md ring-2 ring-white/70`}
    >
      <Heart className={`${heartDim} fill-white/90 text-white/95`} />
    </span>
  );
}

function getKindMeta(item: LoveLetterItem, locale: 'vi' | 'en') {
  const kind: LetterKind = item.letterKind ?? item.mode;
  if (kind === 'postcard') {
    return {
      label: locale === 'vi' ? 'Postcard' : 'Postcard',
      tone: 'rose' as const,
    };
  }
  if (kind === 'time_capsule') {
    return {
      label: 'Time Capsule',
      tone: 'amber' as const,
    };
  }
  if (kind === 'open_when') {
    return {
      label: item.openWhenPrompt || 'Open when...',
      tone: 'emerald' as const,
    };
  }
  return {
    label: locale === 'vi' ? 'Thư gửi ngay' : 'Instant Letter',
    tone: 'cyan' as const,
  };
}

function daysLeftUntil(iso: string | null): number | null {
  if (!iso) return null;
  const target = Date.parse(iso);
  if (!Number.isFinite(target)) return null;
  const diff = Math.ceil((target - Date.now()) / (24 * 3600_000));
  return Math.max(0, diff);
}

export function LoveLettersCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner, coupleSpace } = useAuth();
  const { letters, repliesByLetter, sendLetter, openLetter, togglePinLetter, addLetterReply } =
    usePhase09();

  const [shelf, setShelf] = useState<MailboxShelf>('inbox');
  const [showCompose, setShowCompose] = useState(false);

  // Composer state
  const [letterKind, setLetterKind] = useState<LetterKind>('time_capsule');
  const [paperStyle, setPaperStyle] = useState<LetterPaperStyle>('cream');
  const [sealStyle, setSealStyle] = useState<LetterSealStyle>('wax_rose');
  const [stampCode, setStampCode] = useState<LetterStampCode>('heart_mail');
  const [title, setTitle] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [unlockDate, setUnlockDate] = useState(() => {
    const dt = new Date(Date.now() + 30 * 24 * 3600_000);
    return dt.toISOString().slice(0, 10);
  });
  const [openWhenPrompt, setOpenWhenPrompt] = useState(OPEN_WHEN_PRESETS[0].labelVi);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [voiceDurationSec, setVoiceDurationSec] = useState(0);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState<string | null>(null);
  const [musicUrl, setMusicUrl] = useState('');
  const [musicTitle, setMusicTitle] = useState('');
  const [sending, setSending] = useState(false);

  // Reader modal state (with envelope-opening step)
  const [readingLetter, setReadingLetter] = useState<{
    item: LoveLetterItem;
    text: string;
    unsealed: boolean;
  } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyEmoji, setReplyEmoji] = useState<string>('❤️');
  const [sendingReply, setSendingReply] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'người ấy' : 'your partner');

  const counts = useMemo(() => {
    let unread = 0;
    let sealed = 0;
    let pinned = 0;
    for (const item of letters) {
      const isSender = item.senderId === user?.id;
      const unlockable = canUnlockLetter({
        mode: item.mode,
        unlockAt: item.unlockAt,
        openedAt: item.openedAt,
        isSender,
      });
      if (!isSender && !item.openedAt && unlockable) unread += 1;
      if (item.isLocked || (!unlockable && !item.openedAt)) sealed += 1;
      if (item.isPinned) pinned += 1;
    }
    return { unread, sealed, pinned, total: letters.length };
  }, [letters, user?.id]);

  const filteredLetters = useMemo(() => {
    if (shelf === 'sealed') {
      return letters.filter((item) => {
        const isSender = item.senderId === user?.id;
        const unlockable = canUnlockLetter({
          mode: item.mode,
          unlockAt: item.unlockAt,
          openedAt: item.openedAt,
          isSender,
        });
        return item.isLocked || (!unlockable && !item.openedAt);
      });
    }
    if (shelf === 'pinned') {
      return letters.filter((item) => item.isPinned);
    }
    return letters;
  }, [letters, shelf, user?.id]);

  const timelineGroups = useMemo(() => {
    const groups = new Map<string, LoveLetterItem[]>();
    for (const item of letters) {
      const dt = new Date(item.createdAt);
      const label = Number.isNaN(dt.getTime())
        ? locale === 'vi'
          ? 'Gần đây'
          : 'Recent'
        : dt.toLocaleDateString(locale === 'vi' ? 'vi-VN' : 'en-US', {
            month: 'long',
            year: 'numeric',
          });
      const existing = groups.get(label) ?? [];
      existing.push(item);
      groups.set(label, existing);
    }
    return Array.from(groups.entries());
  }, [letters, locale]);

  async function fileToDataUrl(file: File): Promise<string> {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('File read error'));
      reader.readAsDataURL(file);
    });
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !bodyText.trim()) return;
    setSending(true);

    let uploadedPhotoUrl: string | null = null;
    if (photoFile) {
      const fallbackDataUrl = await fileToDataUrl(photoFile).catch(() => undefined);
      const uploaded = await uploadImageToDriveOrFallback({
        spaceId: coupleSpace?.id ?? null,
        filename: photoFile.name || `bnus-letter-${Date.now()}.jpg`,
        file: photoFile,
        dataUrl: fallbackDataUrl,
        category: 'memory',
        albumTitle: 'BNUS Letters',
      });
      uploadedPhotoUrl = uploaded.url ?? null;
    }

    let uploadedVoiceUrl: string | null = null;
    if (voiceFile) {
      const fallbackAudioUrl = await fileToDataUrl(voiceFile).catch(() => undefined);
      const uploaded = await uploadImageToDriveOrFallback({
        spaceId: coupleSpace?.id ?? null,
        filename: voiceFile.name || `bnus-voice-${Date.now()}.webm`,
        file: voiceFile,
        dataUrl: fallbackAudioUrl,
        category: 'memory',
        albumTitle: 'BNUS Letters',
      });
      uploadedVoiceUrl = uploaded.url ?? null;
    }

    const resolvedMode: LetterMode = letterKind === 'postcard' ? 'instant' : letterKind;
    const res = await sendLetter({
      title,
      bodyText,
      mode: resolvedMode,
      letterKind,
      paperStyle,
      sealStyle,
      stampCode,
      photoUrl: uploadedPhotoUrl,
      photoCaption: photoCaption.trim() || null,
      voiceUrl: uploadedVoiceUrl,
      voiceDurationSec: uploadedVoiceUrl ? voiceDurationSec : null,
      musicUrl: musicUrl.trim() || null,
      musicTitle: musicTitle.trim() || null,
      unlockAt: resolvedMode === 'time_capsule' ? `${unlockDate}T00:00:00+07:00` : null,
      openWhenPrompt: resolvedMode === 'open_when' ? openWhenPrompt : null,
    });
    setSending(false);
    if (res.ok) {
      setTitle('');
      setBodyText('');
      setPhotoFile(null);
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
      setPhotoPreviewUrl(null);
      setPhotoCaption('');
      setVoiceFile(null);
      setVoiceDurationSec(0);
      setVoicePreviewUrl(null);
      setMusicUrl('');
      setMusicTitle('');
      setShowCompose(false);
    }
  }

  async function handleAddReply(e: React.FormEvent) {
    e.preventDefault();
    if (!readingLetter || !replyText.trim()) return;
    setSendingReply(true);
    const res = await addLetterReply({
      letterId: readingLetter.item.id,
      bodyText: replyText,
      reactionEmoji: replyEmoji,
    });
    setSendingReply(false);
    if (res.ok) {
      setReplyText('');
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
      const alreadyOpened = Boolean(item.openedAt) || isSender;
      setReadingLetter({
        item,
        text: res.bodyText ?? item.bodyText ?? '',
        unsealed: alreadyOpened,
      });
    } else if (res.error) {
      setOpenError(res.error);
    }
  }

  const previewPaper = getPaperClasses(paperStyle);
  const resolvedModeForSubmit: LetterMode = letterKind === 'postcard' ? 'instant' : letterKind;

  function renderLetterCard(item: LoveLetterItem) {
    const isSender = item.senderId === user?.id;
    const unlockable = canUnlockLetter({
      mode: item.mode,
      unlockAt: item.unlockAt,
      openedAt: item.openedAt,
      isSender,
    });
    const paper = getPaperClasses(item.paperStyle);
    const stamp = getStampPreset(item.stampCode);
    const kindMeta = getKindMeta(item, locale);
    const daysLeft = item.mode === 'time_capsule' ? daysLeftUntil(item.unlockAt) : null;
    const isUnreadForRecipient = !isSender && !item.openedAt && unlockable;

    return (
      <div
        key={item.id}
        className={`group relative flex flex-col justify-between gap-3 rounded-2xl border p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${paper.surface} ${paper.border}`}
      >
        {/* Top Row: Stamp + Kind Badge + Pin */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dashed border-current/25 bg-white/60 text-base shadow-xs dark:bg-black/20"
              title={stamp.labelVi}
            >
              {stamp.emoji}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={kindMeta.tone}>{kindMeta.label}</Badge>
                {isUnreadForRecipient && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {locale === 'vi' ? 'Mới' : 'New'}
                  </span>
                )}
              </div>
              <p className={`mt-1 text-[11px] font-medium ${paper.muted}`}>
                {isSender
                  ? locale === 'vi'
                    ? `Bạn gửi ${partnerName}`
                    : `To ${partnerName}`
                  : locale === 'vi'
                    ? `Từ ${partnerName}`
                    : `From ${partnerName}`}
                {' · '}
                {formatDate(item.createdAt.slice(0, 10))}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => togglePinLetter(item.id, !item.isPinned)}
            title={
              item.isPinned
                ? locale === 'vi'
                  ? 'Bỏ ghim khỏi Kệ lưu giữ'
                  : 'Unpin from Keepsakes'
                : locale === 'vi'
                  ? 'Ghim lên Kệ lưu giữ'
                  : 'Pin to Keepsakes'
            }
            className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition ${
              item.isPinned
                ? 'border-amber-400/60 bg-amber-400/20 text-amber-600 dark:text-amber-300'
                : `border-transparent bg-white/40 ${paper.muted} hover:bg-white/70 dark:bg-black/20`
            }`}
          >
            <Pin className={`h-3.5 w-3.5 ${item.isPinned ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Title & Excerpt */}
        <div className="space-y-1">
          <h4 className={`text-sm font-extrabold leading-snug ${paper.text}`}>{item.title}</h4>
          {item.mode === 'time_capsule' && !unlockable && !isSender ? (
            <p className={`text-xs ${paper.muted}`}>
              {locale === 'vi'
                ? `Niêm phong đến ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}${
                    daysLeft !== null ? ` (còn ${daysLeft} ngày)` : ''
                  }`
                : `Sealed until ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}${
                    daysLeft !== null ? ` (${daysLeft}d left)` : ''
                  }`}
            </p>
          ) : item.bodyText ? (
            <p className={`line-clamp-2 text-xs leading-relaxed ${paper.muted}`}>{item.bodyText}</p>
          ) : (
            <p className={`text-xs italic ${paper.muted}`}>
              {locale === 'vi' ? 'Chạm để bóc dấu sáp và đọc thư...' : 'Tap to break the wax seal & read...'}
            </p>
          )}
        </div>

        {/* Bottom Row: Wax Seal + Attachment Indicators + Open Action */}
        <div className="flex items-center justify-between gap-2 border-t border-black/5 pt-2.5 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            <WaxSealBadge seal={item.sealStyle} size="sm" />
            <span className={`text-[11px] font-semibold ${paper.muted}`}>
              {item.openedAt
                ? locale === 'vi'
                  ? 'Đã mở'
                  : 'Opened'
                : item.isLocked || !unlockable
                  ? locale === 'vi'
                    ? 'Đang niêm phong'
                    : 'Sealed'
                  : locale === 'vi'
                    ? 'Sẵn sàng mở'
                    : 'Ready to open'}
            </span>
            {item.photoUrl && <span title="Polaroid" className="text-xs">📷</span>}
            {item.voiceUrl && <span title="Voice Note" className="text-xs">🎙️</span>}
            {item.musicUrl && <span title="Music" className="text-xs">🎵</span>}
            {(repliesByLetter[item.id]?.length ?? 0) > 0 && (
              <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${paper.muted}`}>
                <MessageCircleHeart className="h-3 w-3" />
                {repliesByLetter[item.id].length}
              </span>
            )}
          </div>

          <Button
            variant={unlockable ? 'primary' : 'soft'}
            size="sm"
            onClick={() => handleOpen(item)}
            disabled={!unlockable && !isSender}
          >
            {!unlockable && !isSender ? (
              <>
                <Lock className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Đang khóa' : 'Locked'}
              </>
            ) : item.openedAt ? (
              <>
                <MailOpen className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Đọc lại' : 'Read'}
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Mở thư' : 'Open'}
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Card className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#075BEE]/15 to-[#08C9E8]/20 text-[#075BEE] dark:text-[#08C9E8]">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Hộp thư Tình yêu' : 'Couple Mailbox'}
              </h3>
              {counts.unread > 0 && (
                <Badge tone="rose">
                  {counts.unread} {locale === 'vi' ? 'chưa mở' : 'new'}
                </Badge>
              )}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Thư tay · Postcard · Time Capsule & Dòng thời gian kỷ vật của hai bạn'
                : 'Handcrafted letters · Postcards · Time Capsules & Timeline keepsakes'}
            </p>
          </div>
        </div>

        <Button variant="primary" size="sm" onClick={() => setShowCompose((v) => !v)}>
          {showCompose ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showCompose
            ? locale === 'vi'
              ? 'Đóng khung viết'
              : 'Close'
            : locale === 'vi'
              ? 'Viết thư'
              : 'Write Letter'}
        </Button>
      </div>

      {/* 3-Step Stationery Composer */}
      {showCompose && (
        <form
          onSubmit={handleSend}
          className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 sm:p-5"
        >
          {/* Step 1: Letter Kind */}
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold tracking-wide text-[var(--text-muted)] uppercase">
              1. {locale === 'vi' ? 'Chọn loại thư' : 'Letter Type'}
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'time_capsule', vi: '⏳ Time Capsule', en: '⏳ Time Capsule' },
                  { id: 'open_when', vi: '✨ Open when...', en: '✨ Open when...' },
                  { id: 'postcard', vi: '📮 Postcard hằng ngày', en: '📮 Daily Postcard' },
                  { id: 'instant', vi: '💌 Gửi ngay', en: '💌 Instant Letter' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setLetterKind(k.id)}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    letterKind === k.id
                      ? 'bg-[#075BEE] text-white shadow-xs dark:bg-[#08C9E8] dark:text-[#061526]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
                  }`}
                >
                  {locale === 'vi' ? k.vi : k.en}
                </button>
              ))}
            </div>

            {letterKind === 'time_capsule' && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label
                  htmlFor="unlock-date"
                  className="text-xs font-semibold text-[var(--text-secondary)]"
                >
                  {locale === 'vi' ? 'Ngày mở niêm phong:' : 'Unlock date:'}
                </label>
                <input
                  id="unlock-date"
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                />
              </div>
            )}

            {letterKind === 'open_when' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {OPEN_WHEN_PRESETS.map((p) => {
                  const val = locale === 'vi' ? p.labelVi : p.labelEn;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setOpenWhenPrompt(val)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        openWhenPrompt === val
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-emerald-500/10'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 2: Stationery (Paper + Wax Seal + Stamp) */}
          <div className="grid gap-3 border-t border-[var(--border-subtle)] pt-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold text-[var(--text-muted)] uppercase">
                2a. {locale === 'vi' ? 'Giấy viết thư' : 'Paper'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LETTER_PAPER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaperStyle(p.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                      paperStyle === p.id
                        ? 'border-[#075BEE] bg-[var(--bg-surface)] text-[var(--text-primary)] ring-1 ring-[#075BEE]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/15"
                      style={{ backgroundColor: p.swatch }}
                    />
                    {locale === 'vi' ? p.labelVi : p.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold text-[var(--text-muted)] uppercase">
                2b. {locale === 'vi' ? 'Con dấu sáp' : 'Wax Seal'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LETTER_SEAL_PRESETS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSealStyle(s.id)}
                    title={locale === 'vi' ? s.labelVi : s.labelEn}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-bold transition ${
                      sealStyle === s.id
                        ? 'border-[#075BEE] bg-[var(--bg-surface)] text-[var(--text-primary)] ring-1 ring-[#075BEE]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    {locale === 'vi' ? s.labelVi.replace('Sáp ', '') : s.labelEn.replace(' Wax', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold text-[var(--text-muted)] uppercase">
                2c. {locale === 'vi' ? 'Tem thư' : 'Stamp'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {LETTER_STAMP_PRESETS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStampCode(st.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                      stampCode === st.id
                        ? 'border-[#075BEE] bg-[var(--bg-surface)] text-[var(--text-primary)] ring-1 ring-[#075BEE]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                    }`}
                  >
                    <span>{st.emoji}</span>
                    {locale === 'vi' ? st.labelVi.replace('Tem ', '') : st.labelEn}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Step 3: Live Paper Preview Composer */}
          <div className={`space-y-3 rounded-2xl border p-4 shadow-inner ${previewPaper.surface} ${previewPaper.border}`}>
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-bold ${previewPaper.muted}`}>
                {locale === 'vi' ? `Gửi đến ${partnerName}` : `To ${partnerName}`}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-base">{getStampPreset(stampCode).emoji}</span>
                <WaxSealBadge seal={sealStyle} size="sm" />
              </div>
            </div>

            <input
              aria-label="Letter title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                locale === 'vi'
                  ? 'Tiêu đề lá thư (VD: Gửi em bé ngày tròn 5 năm...)'
                  : 'Letter title...'
              }
              className={`w-full border-b border-current/15 bg-transparent pb-2 text-sm font-extrabold placeholder:opacity-55 focus:border-current/40 focus:outline-none ${previewPaper.text}`}
            />

            <textarea
              aria-label="Letter body"
              required
              rows={4}
              maxLength={2000}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder={
                locale === 'vi'
                  ? 'Viết những lời thật lòng nhất dành cho nhau...'
                  : 'Write something heartfelt...'
              }
              className={`w-full resize-none bg-transparent text-sm leading-relaxed placeholder:opacity-55 focus:outline-none ${previewPaper.text}`}
            />

            {photoPreviewUrl && (
              <div className="inline-block rounded-xl bg-white p-2 pb-3 shadow-md">
                <img
                  src={photoPreviewUrl}
                  alt="Polaroid preview"
                  className="h-32 w-32 rounded-lg object-cover"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder={locale === 'vi' ? 'Chú thích Polaroid...' : 'Polaroid caption...'}
                  className="mt-1.5 w-32 border-b border-slate-200 bg-transparent text-[11px] font-medium text-slate-700 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Optional Media Attachments (Polaroid + Voice Note + Music) */}
          <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
            <p className="text-[11px] font-extrabold text-[var(--text-muted)] uppercase">
              {locale === 'vi'
                ? 'Đính kèm tùy chọn (lưu Google Drive cặp đôi)'
                : 'Optional Attachments (Couple Drive)'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[#08C9E8]">
                <Camera className="h-3.5 w-3.5 text-[#075BEE] dark:text-[#08C9E8]" />
                <span>{locale === 'vi' ? 'Ảnh Polaroid' : 'Polaroid Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
                    setPhotoFile(file);
                    setPhotoPreviewUrl(URL.createObjectURL(file));
                  }}
                />
              </label>
              {photoFile && (
                <button
                  type="button"
                  onClick={() => {
                    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
                    setPhotoFile(null);
                    setPhotoPreviewUrl(null);
                    setPhotoCaption('');
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {locale === 'vi' ? 'Gỡ ảnh' : 'Remove photo'}
                </button>
              )}

              <VoiceRecorderControl
                locale={locale}
                recordedFile={voiceFile}
                recordedDuration={voiceDurationSec}
                onRecorded={(file, dur, url) => {
                  setVoiceFile(file);
                  setVoiceDurationSec(dur);
                  setVoicePreviewUrl(url);
                }}
                onClear={() => {
                  setVoiceFile(null);
                  setVoiceDurationSec(0);
                  setVoicePreviewUrl(null);
                }}
              />
            </div>

            {voicePreviewUrl && !voiceFile && null}

            <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--text-muted)]">
                  <Music2 className="h-3.5 w-3.5 text-emerald-500" />
                  {locale === 'vi' ? 'Nhạc tâm trạng:' : 'Mood Music:'}
                </span>
                {MUSIC_MOOD_PRESETS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMusicUrl(m.url);
                      setMusicTitle(m.title);
                    }}
                    className={`cursor-pointer rounded-lg px-2 py-0.5 text-[11px] font-semibold transition ${
                      musicTitle === m.title
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-emerald-500/10'
                    }`}
                  >
                    {m.title}
                  </button>
                ))}
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  maxLength={80}
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  placeholder={locale === 'vi' ? 'Tên bài hát (tùy chọn)...' : 'Song title...'}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="url"
                  value={musicUrl}
                  onChange={(e) => setMusicUrl(e.target.value)}
                  placeholder="https://open.spotify.com/... hoặc YouTube"
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="soft" size="sm" onClick={() => setShowCompose(false)}>
              {locale === 'vi' ? 'Hủy' : 'Cancel'}
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={sending}>
              <Send className="h-3.5 w-3.5" />
              {resolvedModeForSubmit === 'instant'
                ? locale === 'vi'
                  ? 'Gửi thư'
                  : 'Send Letter'
                : locale === 'vi'
                  ? 'Niêm phong & Gửi'
                  : 'Seal & Send'}
            </Button>
          </div>
        </form>
      )}

      {openError && (
        <p className="rounded-xl bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
          {openError}
        </p>
      )}

      {/* 4-Shelf Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        {(
          [
            {
              id: 'inbox',
              icon: Inbox,
              vi: `Hộp thư (${counts.total})`,
              en: `Inbox (${counts.total})`,
            },
            {
              id: 'sealed',
              icon: Lock,
              vi: `Đang niêm phong (${counts.sealed})`,
              en: `Sealed (${counts.sealed})`,
            },
            {
              id: 'pinned',
              icon: Bookmark,
              vi: `Kệ lưu giữ (${counts.pinned})`,
              en: `Keepsakes (${counts.pinned})`,
            },
            {
              id: 'timeline',
              icon: Clock,
              vi: 'Dòng thời gian',
              en: 'Timeline',
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = shelf === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setShelf(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? 'bg-[#075BEE]/12 text-[#075BEE] dark:bg-[#08C9E8]/18 dark:text-[#08C9E8]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{locale === 'vi' ? tab.vi : tab.en}</span>
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      {letters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-4 py-10 text-center">
          <Stamp className="mx-auto h-8 w-8 text-[var(--text-muted)] opacity-60" />
          <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
            {locale === 'vi' ? 'Hộp thư đang chờ lá thư đầu tiên' : 'Your mailbox awaits its first letter'}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {locale === 'vi'
              ? 'Hãy thử gửi một tấm Postcard ngắn hoặc niêm phong một bức thư Time Capsule cho kỷ niệm sắp tới.'
              : 'Send a quick postcard or seal a Time Capsule letter for a future milestone.'}
          </p>
        </div>
      ) : shelf === 'timeline' ? (
        <div className="space-y-6">
          {timelineGroups.map(([monthLabel, items]) => (
            <div key={monthLabel} className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#075BEE] dark:bg-[#08C9E8]" />
                <h4 className="text-xs font-extrabold tracking-wide text-[var(--text-secondary)] uppercase">
                  {monthLabel}
                </h4>
              </div>
              <div className="ml-1 space-y-3 border-l-2 border-[var(--border-subtle)] pl-4">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {items.map((item) => renderLetterCard(item))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : filteredLetters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
          {shelf === 'sealed'
            ? locale === 'vi'
              ? 'Hiện chưa có lá thư nào đang bị niêm phong.'
              : 'No sealed letters right now.'
            : locale === 'vi'
              ? 'Chưa có lá thư nào được ghim lên Kệ lưu giữ. Chạm biểu tượng ghim trên lá thư yêu thích để lưu tại đây.'
              : 'No pinned keepsakes yet. Tap the pin icon on any favorite letter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filteredLetters.map((item) => renderLetterCard(item))}
        </div>
      )}

      {/* Envelope Unseal + Stationery Reader Modal */}
      {readingLetter && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          {!readingLetter.unsealed ? (
            <div className="w-full max-w-md space-y-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center shadow-2xl">
              <div className="mx-auto flex flex-col items-center gap-3">
                <span className="text-3xl">{getStampPreset(readingLetter.item.stampCode).emoji}</span>
                <WaxSealBadge seal={readingLetter.item.sealStyle} size="lg" />
              </div>
              <div className="space-y-1">
                <Badge tone={getKindMeta(readingLetter.item, locale).tone}>
                  {getKindMeta(readingLetter.item, locale).label}
                </Badge>
                <h4 className="pt-1 text-lg font-extrabold text-[var(--text-primary)]">
                  {readingLetter.item.title}
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  {locale === 'vi'
                    ? `Phong thư từ ${partnerName} · ${formatDate(readingLetter.item.createdAt.slice(0, 10))}`
                    : `Envelope from ${partnerName} · ${formatDate(readingLetter.item.createdAt.slice(0, 10))}`}
                </p>
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <Button variant="soft" size="sm" onClick={() => setReadingLetter(null)}>
                  {locale === 'vi' ? 'Để sau' : 'Later'}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setReadingLetter((prev) => (prev ? { ...prev, unsealed: true } : null))
                  }
                >
                  <MailOpen className="h-4 w-4" />
                  {locale === 'vi' ? 'Bóc dấu sáp & Mở thư' : 'Break Seal & Open'}
                </Button>
              </div>
            </div>
          ) : (
            (() => {
              const paper = getPaperClasses(readingLetter.item.paperStyle);
              const stamp = getStampPreset(readingLetter.item.stampCode);
              return (
                <div
                  className={`w-full max-w-lg space-y-4 rounded-3xl border p-6 shadow-2xl ${paper.surface} ${paper.border}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-dashed border-current/25 bg-white/60 text-lg dark:bg-black/20">
                        {stamp.emoji}
                      </span>
                      <div>
                        <Badge tone={getKindMeta(readingLetter.item, locale).tone}>
                          {getKindMeta(readingLetter.item, locale).label}
                        </Badge>
                        <h4 className={`mt-1 text-lg font-extrabold ${paper.text}`}>
                          {readingLetter.item.title}
                        </h4>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setReadingLetter(null)}
                      className={`cursor-pointer rounded-full p-1.5 ${paper.muted} hover:bg-black/10`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className={`max-h-[55dvh] space-y-4 overflow-y-auto border-y border-current/10 py-4 ${paper.text}`}>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed">{readingLetter.text}</p>

                    {readingLetter.item.photoUrl && (
                      <div className="inline-block rounded-2xl bg-white p-2.5 pb-4 text-slate-800 shadow-lg">
                        <div className="relative h-56 w-56 overflow-hidden rounded-xl bg-slate-100">
                          <DriveAwareImage
                            src={readingLetter.item.photoUrl}
                            alt={readingLetter.item.photoCaption || readingLetter.item.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        {readingLetter.item.photoCaption && (
                          <p className="mt-2 text-center text-xs font-bold text-slate-700">
                            {readingLetter.item.photoCaption}
                          </p>
                        )}
                      </div>
                    )}

                    {readingLetter.item.voiceUrl && (
                      <DriveAudioPlayer
                        src={readingLetter.item.voiceUrl}
                        durationSec={readingLetter.item.voiceDurationSec}
                      />
                    )}

                    {readingLetter.item.musicUrl && (
                      <MusicAttachmentCard
                        url={readingLetter.item.musicUrl}
                        title={readingLetter.item.musicTitle}
                      />
                    )}

                    {/* 2-Way Replies & Reactions */}
                    <div className="space-y-2.5 border-t border-current/10 pt-3">
                      <p className={`text-[11px] font-extrabold uppercase ${paper.muted}`}>
                        {locale === 'vi' ? 'Hồi âm & Cảm xúc 2 chiều' : 'Replies & Reactions'}
                      </p>

                      {(repliesByLetter[readingLetter.item.id] ?? []).map((rep) => {
                        const isMine = rep.senderId === user?.id;
                        return (
                          <div
                            key={rep.id}
                            className="rounded-xl bg-white/55 px-3 py-2 text-xs shadow-2xs dark:bg-black/25"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold">
                                {rep.reactionEmoji ? `${rep.reactionEmoji} ` : ''}
                                {isMine ? (locale === 'vi' ? 'Bạn' : 'You') : partnerName}
                              </span>
                              <span className={`text-[10px] ${paper.muted}`}>
                                {formatDate(rep.createdAt.slice(0, 10))}
                              </span>
                            </div>
                            <p className="mt-0.5 leading-relaxed">{rep.bodyText}</p>
                          </div>
                        );
                      })}

                      <form onSubmit={handleAddReply} className="space-y-2 pt-1">
                        <div className="flex items-center gap-1.5">
                          {(['❤️', '🥹', '🥰', '✨'] as const).map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => setReplyEmoji(em)}
                              className={`cursor-pointer rounded-lg px-2 py-1 text-xs transition ${
                                replyEmoji === em
                                  ? 'bg-rose-500/20 ring-1 ring-rose-500'
                                  : 'bg-white/40 hover:bg-white/70 dark:bg-black/20'
                              }`}
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            aria-label="Reply text"
                            type="text"
                            maxLength={500}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={
                              locale === 'vi'
                                ? 'Viết 1 dòng hồi âm cho lá thư này...'
                                : 'Write a reply...'
                            }
                            className="flex-1 rounded-xl border border-current/20 bg-white/60 px-3 py-1.5 text-xs placeholder:opacity-60 focus:outline-none dark:bg-black/25"
                          />
                          <Button type="submit" variant="primary" size="sm" disabled={sendingReply}>
                            <Send className="h-3.5 w-3.5" />
                            {locale === 'vi' ? 'Gửi' : 'Reply'}
                          </Button>
                        </div>
                      </form>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <WaxSealBadge seal={readingLetter.item.sealStyle} size="sm" />
                      <span className={`text-xs font-medium ${paper.muted}`}>
                        {formatDate(readingLetter.item.createdAt.slice(0, 10))}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="soft"
                        size="sm"
                        onClick={() => {
                          const nextPinned = !readingLetter.item.isPinned;
                          void togglePinLetter(readingLetter.item.id, nextPinned);
                          setReadingLetter((prev) =>
                            prev ? { ...prev, item: { ...prev.item, isPinned: nextPinned } } : null
                          );
                        }}
                      >
                        <Pin className={`h-3.5 w-3.5 ${readingLetter.item.isPinned ? 'fill-current text-amber-500' : ''}`} />
                        {readingLetter.item.isPinned
                          ? locale === 'vi'
                            ? 'Đã ghim Kệ lưu giữ'
                            : 'Pinned'
                          : locale === 'vi'
                            ? 'Ghim lên Kệ'
                            : 'Pin Keepsake'}
                      </Button>
                      <Button variant="primary" size="sm" onClick={() => setReadingLetter(null)}>
                        {locale === 'vi' ? 'Đóng' : 'Close'}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}
    </Card>
  );
}
