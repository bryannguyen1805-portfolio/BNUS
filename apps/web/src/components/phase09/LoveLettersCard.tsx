'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CalendarDays,
  Camera,
  ChevronDown,
  Clock,
  Heart,
  Inbox,
  Lock,
  Mail,
  MailOpen,
  MessageCircle,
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

type TimelineFilter = 'all' | 'sealed' | 'pinned';

function getPaperClasses(paper: LetterPaperStyle = 'cream'): {
  isDarkPaper: boolean;
  surface: string;
  text: string;
  muted: string;
  border: string;
  pill: string;
  swatchRing: string;
  trayBg: string;
  trayIdle: string;
  stampBox: string;
  replyBg: string;
  replyInput: string;
} {
  switch (paper) {
    case 'rose':
      return {
        isDarkPaper: false,
        surface: 'bg-gradient-to-br from-[#FFF5F7] via-[#FFF0F4] to-[#FFE4EC]',
        text: 'text-[#4C1D2E]',
        muted: 'text-[#9D4E68]',
        border: 'border-[#FBCFE8]',
        pill: 'bg-white/90 text-[#4C1D2E] ring-1 ring-[#9D4E68]/25 hover:bg-white',
        swatchRing: 'ring-1 ring-black/20',
        trayBg: 'bg-white/85 ring-1 ring-[#9D4E68]/15',
        trayIdle: 'bg-white text-[#4C1D2E] ring-1 ring-black/10',
        stampBox: 'border-[#9D4E68]/30 bg-white/90',
        replyBg: 'bg-white/85 text-[#4C1D2E]',
        replyInput: 'border-[#9D4E68]/30 bg-white/90 text-[#4C1D2E] placeholder:text-[#9D4E68]/70',
      };
    case 'midnight':
      return {
        isDarkPaper: true,
        surface: 'bg-gradient-to-br from-[#0F1B33] via-[#162544] to-[#1E293B]',
        text: 'text-[#F8FAFC]',
        muted: 'text-[#CBD5E1]',
        border: 'border-[#334155]',
        pill: 'bg-white/15 text-[#F8FAFC] ring-1 ring-white/30 hover:bg-white/25',
        swatchRing: 'ring-1 ring-white/45',
        trayBg: 'bg-black/35 ring-1 ring-white/15',
        trayIdle: 'bg-white/15 text-[#F8FAFC] ring-1 ring-white/20',
        stampBox: 'border-white/25 bg-white/15',
        replyBg: 'bg-white/10 text-[#F8FAFC]',
        replyInput: 'border-white/25 bg-white/10 text-[#F8FAFC] placeholder:text-[#CBD5E1]/70',
      };
    case 'kraft':
      return {
        isDarkPaper: false,
        surface: 'bg-gradient-to-br from-[#F6EAD7] via-[#EFE0C7] to-[#E6D1B1]',
        text: 'text-[#432818]',
        muted: 'text-[#7F5539]',
        border: 'border-[#D4B483]',
        pill: 'bg-white/85 text-[#432818] ring-1 ring-[#7F5539]/25 hover:bg-white',
        swatchRing: 'ring-1 ring-black/20',
        trayBg: 'bg-white/80 ring-1 ring-[#7F5539]/15',
        trayIdle: 'bg-white text-[#432818] ring-1 ring-black/10',
        stampBox: 'border-[#7F5539]/30 bg-white/85',
        replyBg: 'bg-white/80 text-[#432818]',
        replyInput: 'border-[#7F5539]/30 bg-white/85 text-[#432818] placeholder:text-[#7F5539]/70',
      };
    case 'cream':
    default:
      return {
        isDarkPaper: false,
        surface: 'bg-gradient-to-br from-[#FFFCF5] via-[#FFF9EC] to-[#FDF2D8]',
        text: 'text-[#2E261B]',
        muted: 'text-[#7A6B57]',
        border: 'border-[#EADBC0]',
        pill: 'bg-white/90 text-[#2E261B] ring-1 ring-[#7A6B57]/25 hover:bg-white',
        swatchRing: 'ring-1 ring-black/20',
        trayBg: 'bg-white/85 ring-1 ring-[#7A6B57]/15',
        trayIdle: 'bg-white text-[#2E261B] ring-1 ring-black/10',
        stampBox: 'border-[#7A6B57]/30 bg-white/90',
        replyBg: 'bg-white/85 text-[#2E261B]',
        replyInput: 'border-[#7A6B57]/30 bg-white/90 text-[#2E261B] placeholder:text-[#7A6B57]/70',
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
      className={`inline-flex ${dim} shrink-0 items-center justify-center rounded-full shadow-md ring-2 ring-white/75`}
    >
      <Heart className={`${heartDim} fill-white/90 text-white/95`} />
    </span>
  );
}

function getKindMeta(item: LoveLetterItem, locale: 'vi' | 'en') {
  const kind: LetterKind = item.letterKind ?? item.mode;
  if (kind === 'postcard') {
    return { label: locale === 'vi' ? 'Thiệp mỗi ngày' : 'Postcard', tone: 'rose' as const };
  }
  if (kind === 'time_capsule') {
    return { label: locale === 'vi' ? 'Hẹn ngày mở' : 'Time Capsule', tone: 'amber' as const };
  }
  if (kind === 'open_when') {
    return { label: item.openWhenPrompt || (locale === 'vi' ? 'Mở khi...' : 'Open when...'), tone: 'emerald' as const };
  }
  return { label: locale === 'vi' ? 'Gửi ngay' : 'Instant', tone: 'cyan' as const };
}

function daysLeftUntil(iso: string | null): number | null {
  if (!iso) return null;
  const target = Date.parse(iso);
  if (!Number.isFinite(target)) return null;
  return Math.max(0, Math.ceil((target - Date.now()) / (24 * 3600_000)));
}

function TypewriterLetterBody({
  text,
  animate,
}: {
  text: string;
  animate: boolean;
}) {
  const [visibleCount, setVisibleCount] = useState(() => (animate ? 0 : text.length));

  useEffect(() => {
    if (!animate) {
      setVisibleCount(text.length);
      return;
    }
    setVisibleCount(0);
    if (!text.length) return;
    const stepMs = Math.max(10, Math.min(26, Math.floor(1700 / text.length)));
    const chunk = text.length > 220 ? Math.ceil(text.length / 110) : 1;
    const timer = setInterval(() => {
      setVisibleCount((prev) => {
        const next = prev + chunk;
        if (next >= text.length) {
          clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [text, animate]);

  const isTyping = visibleCount < text.length;

  return (
    <p
      onClick={() => setVisibleCount(text.length)}
      title={isTyping ? 'Chạm để hiện toàn bộ chữ' : undefined}
      className="cursor-pointer whitespace-pre-line text-[15px] leading-[1.85]"
    >
      {text.slice(0, visibleCount)}
      {isTyping && (
        <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#C59B48] align-middle" />
      )}
    </p>
  );
}

export function LoveLettersCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner, coupleSpace } = useAuth();
  const { letters, repliesByLetter, sendLetter, openLetter, togglePinLetter, addLetterReply } =
    usePhase09();

  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [showCompose, setShowCompose] = useState(false);

  // Composer state (Paper-First)
  const [letterKind, setLetterKind] = useState<LetterKind>('time_capsule');
  const [paperStyle, setPaperStyle] = useState<LetterPaperStyle>('cream');
  const [sealStyle, setSealStyle] = useState<LetterSealStyle>('wax_rose');
  const [stampCode, setStampCode] = useState<LetterStampCode>('heart_mail');
  const [openTray, setOpenTray] = useState<'seal' | 'stamp' | null>(null);
  const [showMusicPanel, setShowMusicPanel] = useState(false);
  const [showSongTitle, setShowSongTitle] = useState(false);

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
  const [musicUrl, setMusicUrl] = useState('');
  const [musicTitle, setMusicTitle] = useState('');
  const [sending, setSending] = useState(false);

  // Reader modal state (envelope -> animated unseal -> editorial letter)
  const [readingLetter, setReadingLetter] = useState<{
    item: LoveLetterItem;
    text: string;
    unsealed: boolean;
    openingAnim: boolean;
    animateText: boolean;
  } | null>(null);
  const [showRepliesDrawer, setShowRepliesDrawer] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyEmoji, setReplyEmoji] = useState<string>('❤️');
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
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
    if (filter === 'sealed') {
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
    if (filter === 'pinned') return letters.filter((item) => item.isPinned);
    return letters;
  }, [letters, filter, user?.id]);

  const timelineGroups = useMemo(() => {
    const groups = new Map<string, LoveLetterItem[]>();
    for (const item of filteredLetters) {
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
  }, [filteredLetters, locale]);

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
      setMusicUrl('');
      setMusicTitle('');
      setShowMusicPanel(false);
      setShowSongTitle(false);
      setOpenTray(null);
      setShowCompose(false);
    }
  }

  async function handleOpen(item: LoveLetterItem) {
    setOpenError(null);
    const isSender = item.senderId === user?.id;
    if (!canUnlockLetter({ mode: item.mode, unlockAt: item.unlockAt, openedAt: item.openedAt, isSender })) {
      setOpenError(
        locale === 'vi'
          ? `Lá thư này hẹn mở vào ngày ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}.`
          : `This letter opens on ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}.`
      );
      return;
    }
    const res = await openLetter(item.id);
    if (res.ok) {
      const alreadyOpened = Boolean(item.openedAt) || isSender;
      setShowRepliesDrawer(false);
      setReadingLetter({
        item,
        text: res.bodyText ?? item.bodyText ?? '',
        unsealed: alreadyOpened,
        openingAnim: false,
        animateText: !alreadyOpened,
      });
    } else if (res.error) {
      setOpenError(res.error);
    }
  }

  function triggerEnvelopeUnseal() {
    setReadingLetter((prev) => (prev ? { ...prev, openingAnim: true } : null));
    setTimeout(() => {
      setReadingLetter((prev) =>
        prev ? { ...prev, unsealed: true, openingAnim: false, animateText: true } : null
      );
    }, 620);
  }

  async function handleAddReply(e: React.FormEvent) {
    e.preventDefault();
    if (!readingLetter || !replyText.trim()) return;
    setReplyError(null);
    setSendingReply(true);
    const res = await addLetterReply({
      letterId: readingLetter.item.id,
      bodyText: replyText,
      reactionEmoji: replyEmoji,
    });
    setSendingReply(false);
    if (res.ok) {
      setReplyText('');
    } else {
      setReplyError(res.error ?? 'Không thể gửi hồi âm lúc này.');
    }
  }

  const previewPaper = getPaperClasses(paperStyle);
  const resolvedModeForSubmit: LetterMode = letterKind === 'postcard' ? 'instant' : letterKind;
  const activeSeal = getSealPreset(sealStyle);
  const activeStamp = getStampPreset(stampCode);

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
        className={`group relative flex flex-col justify-between gap-3 rounded-2xl border p-4.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${paper.surface} ${paper.border}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dashed text-base shadow-2xs ${paper.stampBox}`}
              title={stamp.labelVi}
            >
              {stamp.emoji}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold tracking-wider text-[#9A7B3E] uppercase">
                  ✦ {kindMeta.label}
                </span>
                {isUnreadForRecipient && (
                  <span className="inline-flex items-center rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {locale === 'vi' ? 'Mới' : 'New'}
                  </span>
                )}
              </div>
              <p className={`mt-0.5 text-[11px] font-medium ${paper.muted}`}>
                {isSender
                  ? locale === 'vi'
                    ? `Gửi ${partnerName}`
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
                  ? 'Bỏ ghim'
                  : 'Unpin'
                : locale === 'vi'
                  ? 'Ghim thư'
                  : 'Pin letter'
            }
            className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition ${
              item.isPinned
                ? 'border-amber-400/70 bg-amber-400/20 text-amber-600 dark:text-amber-300'
                : `border-transparent bg-white/50 ${paper.muted} hover:bg-white/80`
            }`}
          >
            <Pin className={`h-3.5 w-3.5 ${item.isPinned ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="space-y-1">
          <h4 className={`font-serif text-base font-bold leading-snug ${paper.text}`}>{item.title}</h4>
          {item.mode === 'time_capsule' && !unlockable && !isSender ? (
            <p className={`text-xs ${paper.muted}`}>
              {locale === 'vi'
                ? `Mở vào ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}${
                    daysLeft !== null ? ` (còn ${daysLeft} ngày)` : ''
                  }`
                : `Opens ${formatDate(item.unlockAt?.slice(0, 10) ?? '')}${
                    daysLeft !== null ? ` (${daysLeft}d left)` : ''
                  }`}
            </p>
          ) : item.bodyText ? (
            <p className={`line-clamp-2 text-xs leading-relaxed ${paper.muted}`}>{item.bodyText}</p>
          ) : (
            <p className={`text-xs italic ${paper.muted}`}>
              {locale === 'vi' ? 'Chạm để mở phong bì...' : 'Tap to open envelope...'}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#D4B475]/25 pt-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <WaxSealBadge seal={item.sealStyle} size="sm" />
            <span className={`text-[11px] font-semibold ${paper.muted}`}>
              {item.openedAt
                ? locale === 'vi'
                  ? 'Đã mở'
                  : 'Opened'
                : item.isLocked || !unlockable
                  ? locale === 'vi'
                    ? 'Chờ ngày mở'
                    : 'Sealed'
                  : locale === 'vi'
                    ? 'Chưa mở'
                    : 'Ready'}
            </span>
            {item.photoUrl && <span title="Ảnh" className="text-xs">📷</span>}
            {item.voiceUrl && <span title="Lời nhắn thoại" className="text-xs">🎙️</span>}
            {item.musicUrl && <span title="Nhạc nền" className="text-xs">🎵</span>}
            {(repliesByLetter[item.id]?.length ?? 0) > 0 && (
              <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${paper.muted}`}>
                <MessageCircleHeart className="h-3 w-3" />
                {repliesByLetter[item.id].length}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleOpen(item)}
            disabled={!unlockable && !isSender}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              !unlockable && !isSender
                ? 'bg-black/10 text-current'
                : 'bg-[#1E293B] text-[#FCF9F2] shadow-xs hover:bg-[#0F172A]'
            }`}
          >
            {!unlockable && !isSender ? (
              <>
                <Lock className="h-3 w-3" />
                {locale === 'vi' ? 'Chờ mở' : 'Locked'}
              </>
            ) : item.openedAt ? (
              <>
                <MailOpen className="h-3 w-3" />
                {locale === 'vi' ? 'Đọc lại' : 'Read'}
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3" />
                {locale === 'vi' ? 'Mở thư' : 'Open'}
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <Card className="space-y-4 p-4 sm:p-5">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#075BEE]/15 to-[#08C9E8]/20 text-[#075BEE] dark:text-[#08C9E8]">
            <Mail className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-base font-extrabold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Hộp thư của mình' : 'Couple Mailbox'}
              </h3>
              {counts.unread > 0 && (
                <Badge tone="rose">
                  {counts.unread} {locale === 'vi' ? 'mới' : 'new'}
                </Badge>
              )}
            </div>
            <p className="truncate text-xs text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Thư tay & kỷ niệm riêng của hai đứa'
                : 'Handcrafted letters & shared keepsakes'}
            </p>
          </div>
        </div>

        <Button variant="primary" size="sm" onClick={() => setShowCompose((v) => !v)}>
          {showCompose ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {showCompose
            ? locale === 'vi'
              ? 'Đóng'
              : 'Close'
            : locale === 'vi'
              ? 'Viết thư'
              : 'Write'}
        </Button>
      </div>

      {/* Mobile-First Paper-First Composer */}
      {showCompose && (
        <form
          onSubmit={handleSend}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 sm:p-4"
        >
          {/* 1. Responsive 2x2 Mode Selector on Mobile (no clipped text!) */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
              {(
                [
                  { id: 'time_capsule', vi: '⏳ Hẹn ngày mở', en: '⏳ Time Capsule' },
                  { id: 'open_when', vi: '✨ Mở khi...', en: '✨ Open when...' },
                  { id: 'postcard', vi: '📮 Thiệp ngày', en: '📮 Postcard' },
                  { id: 'instant', vi: '💌 Gửi ngay', en: '💌 Instant' },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setLetterKind(k.id)}
                  className={`cursor-pointer truncate rounded-xl px-3 py-2 text-center text-xs font-bold transition ${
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
              <div className="relative flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <label
                  htmlFor="unlock-date"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]"
                >
                  <CalendarDays className="h-3.5 w-3.5 text-[#075BEE] dark:text-[#08C9E8]" />
                  <span>{locale === 'vi' ? 'Ngày mở thư' : 'Opens on'}</span>
                </label>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#075BEE]/10 px-2.5 py-1 text-xs font-bold text-[#075BEE] dark:bg-[#08C9E8]/15 dark:text-[#08C9E8]">
                  {formatDate(unlockDate)}
                </span>
                <input
                  id="unlock-date"
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  aria-label={locale === 'vi' ? 'Ngày mở thư' : 'Unlock date'}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
            )}

            {letterKind === 'open_when' && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {OPEN_WHEN_PRESETS.map((p) => {
                  const val = locale === 'vi' ? p.labelVi : p.labelEn;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setOpenWhenPrompt(val)}
                      className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        openWhenPrompt === val
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Paper Canvas Immediately (with inline compact swatches + Seal/Stamp triggers) */}
          <div className={`space-y-2.5 rounded-2xl border p-3.5 shadow-inner ${previewPaper.surface} ${previewPaper.border}`}>
            {/* Compact Stationery Strip (1 clean row on mobile, paper-aware contrast) */}
            <div className="flex items-center justify-between gap-2 border-b border-current/10 pb-2">
              <div className="flex items-center gap-1.5" role="group" aria-label="Chọn giấy">
                {LETTER_PAPER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={locale === 'vi' ? p.labelVi : p.labelEn}
                    title={locale === 'vi' ? p.labelVi : p.labelEn}
                    onClick={() => setPaperStyle(p.id)}
                    style={{ backgroundColor: p.swatch }}
                    className={`h-5 w-5 cursor-pointer rounded-full transition ${previewPaper.swatchRing} ${
                      paperStyle === p.id
                        ? 'scale-110 ring-2 ring-[#075BEE] ring-offset-1'
                        : 'opacity-90 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOpenTray((t) => (t === 'seal' ? null : 'seal'))}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-2xs transition ${previewPaper.pill}`}
                >
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-black/20"
                    style={{ backgroundColor: activeSeal.color }}
                  />
                  <span>{locale === 'vi' ? 'Dấu sáp' : 'Seal'}</span>
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>

                <button
                  type="button"
                  onClick={() => setOpenTray((t) => (t === 'stamp' ? null : 'stamp'))}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-2xs transition ${previewPaper.pill}`}
                >
                  <span>{activeStamp.emoji}</span>
                  <span>{locale === 'vi' ? 'Tem' : 'Stamp'}</span>
                  <ChevronDown className="h-3 w-3 opacity-70" />
                </button>
              </div>
            </div>

            {/* Collapsible Seal / Stamp Tray */}
            {openTray === 'seal' && (
              <div className={`flex flex-wrap gap-1.5 rounded-xl p-2 ${previewPaper.trayBg}`}>
                {LETTER_SEAL_PRESETS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSealStyle(s.id);
                      setOpenTray(null);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      sealStyle === s.id ? 'bg-[#075BEE] text-white' : previewPaper.trayIdle
                    }`}
                  >
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-black/20"
                      style={{ backgroundColor: s.color }}
                    />
                    {locale === 'vi' ? s.labelVi.replace('Sáp ', '') : s.labelEn.replace(' Wax', '')}
                  </button>
                ))}
              </div>
            )}

            {openTray === 'stamp' && (
              <div className={`flex flex-wrap gap-1.5 rounded-xl p-2 ${previewPaper.trayBg}`}>
                {LETTER_STAMP_PRESETS.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStampCode(st.id);
                      setOpenTray(null);
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      stampCode === st.id ? 'bg-[#075BEE] text-white' : previewPaper.trayIdle
                    }`}
                  >
                    <span>{st.emoji}</span>
                    {locale === 'vi' ? st.labelVi.replace('Tem ', '') : st.labelEn}
                  </button>
                ))}
              </div>
            )}

            <p className={`text-[11px] font-semibold ${previewPaper.muted}`}>
              {locale === 'vi' ? `Gửi ${partnerName}` : `To ${partnerName}`}
            </p>

            <input
              aria-label="Letter title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={locale === 'vi' ? 'Đặt tên lá thư...' : 'Letter title...'}
              className={`w-full border-b border-current/15 bg-transparent pb-1.5 text-base font-extrabold placeholder:opacity-55 focus:border-current/40 focus:outline-none sm:text-sm ${previewPaper.text}`}
            />

            <textarea
              aria-label="Letter body"
              required
              rows={4}
              maxLength={2000}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder={locale === 'vi' ? 'Viết điều muốn nhắn...' : 'Write your message...'}
              className={`w-full resize-none bg-transparent text-base leading-relaxed placeholder:opacity-55 focus:outline-none sm:text-sm ${previewPaper.text}`}
            />

            {photoPreviewUrl && (
              <div className="inline-block rounded-xl bg-white p-2 pb-2.5 shadow-md">
                <img
                  src={photoPreviewUrl}
                  alt="Polaroid preview"
                  className="h-28 w-28 rounded-lg object-cover"
                />
                <input
                  type="text"
                  maxLength={60}
                  value={photoCaption}
                  onChange={(e) => setPhotoCaption(e.target.value)}
                  placeholder={locale === 'vi' ? 'Ghi chú ảnh...' : 'Photo caption...'}
                  className="mt-1.5 w-28 border-b border-slate-200 bg-transparent text-[11px] font-medium text-slate-700 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* 3. Compact 1-Row 3-Col Attachment Toolbar on Mobile */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[#08C9E8] sm:w-auto">
                <Camera className="h-3.5 w-3.5 shrink-0 text-[#075BEE] dark:text-[#08C9E8]" />
                <span className="truncate">{locale === 'vi' ? 'Ảnh' : 'Photo'}</span>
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

              <VoiceRecorderControl
                locale={locale}
                recordedFile={voiceFile}
                recordedDuration={voiceDurationSec}
                onRecorded={(file, dur) => {
                  setVoiceFile(file);
                  setVoiceDurationSec(dur);
                }}
                onClear={() => {
                  setVoiceFile(null);
                  setVoiceDurationSec(0);
                }}
              />

              <button
                type="button"
                onClick={() => setShowMusicPanel((v) => !v)}
                className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition sm:w-auto ${
                  musicUrl || showMusicPanel
                    ? 'border-emerald-500/60 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
                }`}
              >
                <Music2 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{locale === 'vi' ? 'Nhạc' : 'Music'}</span>
              </button>
            </div>

            {photoFile && (
              <button
                type="button"
                onClick={() => {
                  if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
                  setPhotoFile(null);
                  setPhotoPreviewUrl(null);
                  setPhotoCaption('');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Gỡ ảnh đã chọn' : 'Remove photo'}
              </button>
            )}

            {showMusicPanel && (
              <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {MUSIC_MOOD_PRESETS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMusicUrl(m.url);
                        setMusicTitle(m.title);
                      }}
                      className={`shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                        musicTitle === m.title
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={musicUrl}
                    onChange={(e) => setMusicUrl(e.target.value)}
                    placeholder="Dán link Spotify / YouTube..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSongTitle((v) => !v)}
                    className="shrink-0 cursor-pointer text-[11px] font-bold text-[#075BEE] dark:text-[#08C9E8]"
                  >
                    {showSongTitle ? 'Ẩn tên' : '+ Tên bài'}
                  </button>
                </div>
                {showSongTitle && (
                  <input
                    type="text"
                    maxLength={80}
                    value={musicTitle}
                    onChange={(e) => setMusicTitle(e.target.value)}
                    placeholder={locale === 'vi' ? 'Tên bài hát...' : 'Song title...'}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                )}
              </div>
            )}
          </div>

          {/* 4. Mobile-Friendly Submit Row */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="soft"
              size="sm"
              className="min-h-11 px-4"
              onClick={() => setShowCompose(false)}
            >
              {locale === 'vi' ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className="min-h-11 flex-1"
              disabled={sending}
            >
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

      {/* Unified Timeline Header + Compact 3-Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#075BEE] dark:text-[#08C9E8]">
          <Clock className="h-3.5 w-3.5" />
          <span>{locale === 'vi' ? 'Dòng thời gian' : 'Timeline'}</span>
        </div>

        <div className="inline-flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
          {(
            [
              {
                id: 'all',
                icon: Inbox,
                vi: `Tất cả (${counts.total})`,
                en: `All (${counts.total})`,
              },
              {
                id: 'sealed',
                icon: Lock,
                vi: `Chờ mở (${counts.sealed})`,
                en: `Sealed (${counts.sealed})`,
              },
              {
                id: 'pinned',
                icon: Bookmark,
                vi: `Đã ghim (${counts.pinned})`,
                en: `Pinned (${counts.pinned})`,
              },
            ] as const
          ).map((pill) => {
            const Icon = pill.icon;
            const active = filter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[#075BEE] shadow-2xs dark:text-[#08C9E8]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{locale === 'vi' ? pill.vi : pill.en}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Timeline Content Area */}
      {letters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-4 py-10 text-center">
          <Stamp className="mx-auto h-8 w-8 text-[var(--text-muted)] opacity-60" />
          <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
            {locale === 'vi' ? 'Hộp thư đang chờ lá thư đầu tiên' : 'Your mailbox awaits its first letter'}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {locale === 'vi'
              ? 'Gửi cho nhau một tấm thiệp nhỏ hoặc hẹn ngày mở cho dịp đặc biệt nhé.'
              : 'Send a small postcard or schedule a letter for a special day.'}
          </p>
        </div>
      ) : filteredLetters.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
          {filter === 'sealed'
            ? locale === 'vi'
              ? 'Chưa có lá thư nào đang chờ ngày mở.'
              : 'No sealed letters right now.'
            : locale === 'vi'
              ? 'Chưa có lá thư nào được ghim. Chạm biểu tượng ghim trên lá thư yêu thích để lưu tại đây.'
              : 'No pinned letters yet.'}
        </div>
      ) : (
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
      )}

      {/* Tactile Animated Envelope + Luxury Editorial Letter Reader Modal */}
      {readingLetter && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09111E]/70 p-4 backdrop-blur-sm"
        >
          {!readingLetter.unsealed ? (
            <div className="flex w-full max-w-md flex-col items-center gap-5">
              {/* Tactile CSS Envelope */}
              <div
                onClick={triggerEnvelopeUnseal}
                className="relative aspect-[16/11] w-full cursor-pointer overflow-hidden rounded-2xl border border-[#D4B475]/55 bg-[#FAF6EE] shadow-2xl [perspective:1000px]"
              >
                {/* Inner rising letter preview */}
                <div
                  className={`absolute inset-x-6 top-6 bottom-4 rounded-xl border border-[#D4B475]/45 bg-[#FCF9F2] p-4 text-center shadow-sm transition-all duration-[450ms] ${
                    readingLetter.openingAnim
                      ? '-translate-y-4 opacity-100'
                      : 'translate-y-4 opacity-0'
                  }`}
                >
                  <p className="text-xs text-[#C59B48]">✦</p>
                  <p className="mt-1 font-serif text-sm font-bold text-[#1E293B]">
                    {readingLetter.item.title}
                  </p>
                </div>

                {/* Postage Stamp with Peel Animation */}
                <div
                  className={`absolute top-3.5 right-3.5 z-20 flex h-12 w-10 flex-col items-center justify-center border border-dashed border-[#B89552]/65 bg-[#F3ECE0]/90 text-lg shadow-2xs ${
                    readingLetter.openingAnim ? 'animate-bnus-stamp-peel' : ''
                  }`}
                >
                  <span>{getStampPreset(readingLetter.item.stampCode).emoji}</span>
                </div>

                {/* Bottom Pocket Fold */}
                <div className="absolute inset-0 z-10 border-t border-[#D4B475]/40 bg-[#F3ECE0] [clip-path:polygon(0_100%,50%_46%,100%_100%)]" />
                <div className="absolute inset-0 z-[5] bg-[#EFE6D5]/60 [clip-path:polygon(0_0,50%_50%,0_100%)]" />
                <div className="absolute inset-0 z-[5] bg-[#EFE6D5]/60 [clip-path:polygon(100%_0,50%_50%,100%_100%)]" />

                {/* Top Triangular Flap */}
                <div
                  className={`absolute inset-x-0 top-0 z-20 h-[56%] origin-top bg-[#EBE1CE] shadow-sm transition-transform duration-[520ms] ease-out [clip-path:polygon(0_0,100%_0,50%_100%)] ${
                    readingLetter.openingAnim ? '[transform:rotateX(-180deg)]' : ''
                  }`}
                />

                {/* Golden Sparkle Burst on Seal Break */}
                {readingLetter.openingAnim && (
                  <div className="animate-bnus-sparkle-burst pointer-events-none absolute top-[54%] left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 text-2xl text-[#D4B475]">
                    ✦ ✧ ✦
                  </div>
                )}

                {/* Centered Wax Seal on Flap Tip with Crack Animation */}
                <div
                  className={`absolute top-[54%] left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 ${
                    readingLetter.openingAnim ? 'animate-bnus-seal-crack' : ''
                  }`}
                >
                  <WaxSealBadge seal={readingLetter.item.sealStyle} size="lg" />
                </div>

                {/* Envelope Address Label */}
                <div className="absolute inset-x-0 bottom-3.5 z-20 px-6 text-center">
                  <p className="font-serif text-sm font-bold text-[#1E293B]">
                    {readingLetter.item.title}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#7A6B57]">
                    {locale === 'vi'
                      ? `Từ ${partnerName} · ${formatDate(readingLetter.item.createdAt.slice(0, 10))}`
                      : `From ${partnerName} · ${formatDate(readingLetter.item.createdAt.slice(0, 10))}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setReadingLetter(null)}
                  className="cursor-pointer rounded-full bg-white/15 px-5 py-2.5 text-xs font-semibold text-white/90 backdrop-blur-xs transition hover:bg-white/25"
                >
                  {locale === 'vi' ? 'Để sau' : 'Later'}
                </button>
                <button
                  type="button"
                  onClick={triggerEnvelopeUnseal}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#1E293B] px-6 py-2.5 text-xs font-bold tracking-wider text-[#FCF9F2] uppercase shadow-xl ring-1 ring-[#D4B475]/50 transition hover:bg-[#0F172A]"
                >
                  <MailOpen className="h-3.5 w-3.5 text-[#D4B475]" />
                  {locale === 'vi' ? 'Bóc dấu sáp & Mở thư' : 'Open Letter'}
                </button>
              </div>
            </div>
          ) : (
            (() => {
              const replies = repliesByLetter[readingLetter.item.id] ?? [];
              const kindMeta = getKindMeta(readingLetter.item, locale);
              const senderName =
                readingLetter.item.senderId === user?.id
                  ? user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You')
                  : partnerName;
              const isMidnight = readingLetter.item.paperStyle === 'midnight';
              return (
                <div
                  style={{
                    backgroundImage: "url('/images/letter-airmail-paper.jpg')",
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                  className="animate-bnus-letter-unfold relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl shadow-2xl"
                >
                  {/* Subtle paper-tone tint when Midnight / Rose chosen, keeping airmail frame visible */}
                  {readingLetter.item.paperStyle === 'rose' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-rose-200/18"
                    />
                  )}
                  {isMidnight && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[5.5%] rounded-lg bg-[#0F1B33]/88"
                    />
                  )}

                  {/* Safe Inner Content Box (clears 5-6% diagonal airmail stripes) */}
                  <div
                    className={`relative p-[8.5%] sm:px-12 sm:py-11 ${
                      isMidnight ? 'text-[#F8FAFC]' : 'text-[#3B2818]'
                    }`}
                  >
                    {/* Top-Right Pin & Close Parchment Pills */}
                    <div className="absolute top-[6.5%] right-[6.5%] z-20 flex items-center gap-1.5">
                      <button
                        type="button"
                        title={readingLetter.item.isPinned ? 'Bỏ ghim' : 'Ghim thư'}
                        onClick={() => {
                          const nextPinned = !readingLetter.item.isPinned;
                          void togglePinLetter(readingLetter.item.id, nextPinned);
                          setReadingLetter((prev) =>
                            prev ? { ...prev, item: { ...prev.item, isPinned: nextPinned } } : null
                          );
                        }}
                        className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full shadow-xs transition ${
                          readingLetter.item.isPinned
                            ? 'bg-amber-100 text-amber-600 ring-1 ring-amber-400/60'
                            : 'bg-[#EFE2C8]/95 text-[#5C4430] hover:bg-[#E7D5B3]'
                        }`}
                      >
                        <Pin className={`h-3.5 w-3.5 ${readingLetter.item.isPinned ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        aria-label="Close letter"
                        onClick={() => setReadingLetter(null)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#EFE2C8]/95 text-[#5C4430] shadow-xs transition hover:bg-[#E7D5B3]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* 1. Tiêu đề: Top-Left aligned, clearing top-right STAMP watermark */}
                    <div className="border-b border-dashed border-[#D9C7A7] pb-3 pr-20 sm:pr-24">
                      <p
                        className={`text-[11px] font-bold tracking-[0.14em] uppercase ${
                          isMidnight ? 'text-[#CBD5E1]' : 'text-[#8A6D53]'
                        }`}
                      >
                        ✦ {kindMeta.label} · {formatDate(readingLetter.item.createdAt.slice(0, 10))}
                      </p>
                      <h4 className="mt-1 font-serif text-xl font-bold leading-snug sm:text-2xl">
                        {readingLetter.item.title}
                      </h4>
                    </div>

                    {/* 2. Nội dung: Center safe scroll area with Typewriter Reveal & Media */}
                    <div
                      className={`mt-4 max-h-[44dvh] space-y-4 overflow-y-auto pr-1.5 ${
                        isMidnight ? 'text-[#E2E8F0]' : 'text-[#3F2D1E]'
                      }`}
                    >
                      <TypewriterLetterBody
                        text={readingLetter.text}
                        animate={readingLetter.animateText}
                      />

                      {readingLetter.item.photoUrl && (
                        <div className="w-fit rounded-lg border border-[#DFD0B4] bg-[#FAF3E3] p-1.5 pb-3 text-slate-800 shadow-md">
                          <div className="relative h-52 w-52 overflow-hidden rounded bg-slate-100">
                            <DriveAwareImage
                              src={readingLetter.item.photoUrl}
                              alt={readingLetter.item.photoCaption || readingLetter.item.title}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          {readingLetter.item.photoCaption && (
                            <p className="mt-1.5 text-center text-xs font-bold text-[#5C4430]">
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
                        <div>
                          <MusicAttachmentCard
                            url={readingLetter.item.musicUrl}
                            title={readingLetter.item.musicTitle}
                          />
                        </div>
                      )}
                    </div>

                    {/* 3. Chữ ký (Bottom-Right) & Nhắn lại (Bottom-Left) */}
                    <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-[#D9C7A7] pt-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyError(null);
                          setShowRepliesDrawer((v) => !v);
                        }}
                        className="relative z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EFE2C8]/95 px-3.5 py-2 text-xs font-semibold text-[#5C4430] shadow-xs ring-1 ring-[#D4B475]/45 transition hover:bg-[#E7D5B3]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>
                          {locale === 'vi'
                            ? `Nhắn lại (${replies.length})`
                            : `Replies (${replies.length})`}
                        </span>
                      </button>

                      <div className="flex items-center gap-2.5 text-right">
                        <div>
                          <p
                            className={`text-xs italic ${
                              isMidnight ? 'text-[#CBD5E1]' : 'text-[#5C4430]'
                            }`}
                          >
                            {locale === 'vi' ? 'Thân thương,' : 'With love,'}
                          </p>
                          <p className="font-serif text-sm font-bold">{senderName}</p>
                        </div>
                        <WaxSealBadge seal={readingLetter.item.sealStyle} size="sm" />
                      </div>
                    </div>

                    {/* Collapsible 2-Way Replies Drawer (placed directly below button so it's immediately visible!) */}
                    {showRepliesDrawer && (
                      <div className="mt-4 space-y-3 border-t border-dashed border-[#D9C7A7] pt-3.5">
                        {replies.map((rep) => {
                          const isMine = rep.senderId === user?.id;
                          return (
                            <div
                              key={rep.id}
                              className={`rounded-xl px-3.5 py-2.5 text-xs shadow-2xs ${
                                isMidnight
                                  ? 'bg-white/10 text-[#F8FAFC]'
                                  : 'bg-[#FAF3E3]/95 text-[#3F2D1E] ring-1 ring-[#DFD0B4]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold">
                                  {rep.reactionEmoji ? `${rep.reactionEmoji} ` : ''}
                                  {isMine ? (locale === 'vi' ? 'Bạn' : 'You') : partnerName}
                                </span>
                                <span className="text-[10px] opacity-70">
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
                                    : 'bg-[#EFE2C8]/90 text-[#3B2818]'
                                }`}
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                          {replyError && (
                            <p className="text-[11px] font-semibold text-rose-600">{replyError}</p>
                          )}
                          <div className="flex gap-2">
                            <input
                              aria-label="Reply text"
                              autoFocus
                              type="text"
                              maxLength={500}
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={
                                locale === 'vi' ? 'Nhắn lại vài chữ...' : 'Write a reply...'
                              }
                              className="flex-1 rounded-xl border border-[#D9C7A7] bg-[#FAF3E3] px-3 py-2 text-base text-[#3B2818] placeholder:text-[#8A6D53]/70 focus:outline-none sm:text-xs"
                            />
                            <Button type="submit" variant="primary" size="sm" disabled={sendingReply}>
                              <Send className="h-3.5 w-3.5" />
                              {locale === 'vi' ? 'Gửi' : 'Reply'}
                            </Button>
                          </div>
                        </form>
                      </div>
                    )}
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
