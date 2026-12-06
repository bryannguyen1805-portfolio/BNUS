'use client';

import React, { useRef, useState } from 'react';
import { BookmarkCheck, BookmarkPlus, Camera, Heart, Sparkles } from 'lucide-react';
import { CURATED_FRAMES, type CuratedFrameStyle } from '@bnus/core';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useAuth } from '@/providers/AuthProvider';
import { useRituals } from '@/providers/RitualsProvider';
import { useMemories } from '@/providers/MemoriesProvider';

function frameWrapperClass(style: CuratedFrameStyle): string {
  switch (style) {
    case 'polaroid':
      return 'bg-white p-2 pb-6 shadow-md border border-slate-200 dark:bg-slate-100 text-[#152C49]';
    case 'film':
      return 'bg-[#0B1626] p-2 pb-5 border-2 border-slate-700 text-slate-200';
    case 'pastel':
      return 'bg-gradient-to-br from-[#08C9E8]/25 via-[#F5F7FC] to-[#FF7FA3]/25 p-2.5 border border-[#FF7FA3]/30';
    case 'minimal':
    default:
      return 'bg-[var(--bg-subtle)] p-1.5 border border-[var(--border-subtle)]';
  }
}

export function TodaysFrameCard() {
  const { locale, formatDate } = useI18n();
  const { user, partner } = useAuth();
  const {
    todayIso,
    myFrame,
    partnerFrame,
    uploadTodayFrame,
    updateMyFrameStyle,
    reactToPartnerFrame,
    markFrameSavedToMemory,
  } = useRituals();
  const { addMemory } = useMemories();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<CuratedFrameStyle>(
    myFrame?.frameStyle ?? 'polaroid'
  );
  const [caption, setCaption] = useState('');

  const myName = user?.displayName ?? (locale === 'vi' ? 'Bạn' : 'You');
  const partnerName = partner?.displayName ?? (locale === 'vi' ? 'Người ấy' : 'Partner');

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        void uploadTodayFrame({
          imageUrl: reader.result,
          frameStyle: selectedStyle,
          caption,
        });
        setCaption('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleStylePick(style: CuratedFrameStyle) {
    setSelectedStyle(style);
    if (myFrame) {
      updateMyFrameStyle(style);
    }
  }

  function handleSaveToMemories(whose: 'me' | 'partner') {
    const entry = whose === 'me' ? myFrame : partnerFrame;
    if (!entry || entry.savedToMemory) return;
    void addMemory({
      title:
        locale === 'vi'
          ? `Khoảnh khắc ngày ${formatDate(todayIso)}`
          : `Today's Frame · ${formatDate(todayIso)}`,
      caption:
        entry.caption ||
        (locale === 'vi'
          ? 'Lưu từ Today’s Frame trên bnus.'
          : 'Saved from Today’s Frame on bnus.'),
      takenAt: todayIso,
      visibility: 'shared',
      files: [
        {
          name: `bnus-frame-${todayIso}.jpg`,
          type: 'image/jpeg',
          size: 240_000,
        },
      ],
      previewUrls: [entry.imageUrl],
    });
    markFrameSavedToMemory(whose);
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF7FA3]/15 text-[#FF7FA3]">
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
              Today&apos;s Frame
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              {locale === 'vi'
                ? 'Mỗi người 1 khung ảnh hôm nay · Chọn khung tuyển chọn BNUS'
                : 'One photo each today · Curated BNUS frames'}
            </p>
          </div>
        </div>
        <Badge tone="cyan">{formatDate(todayIso)}</Badge>
      </div>

      {/* Curated Frame Style Picker */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CURATED_FRAMES.map((frame) => {
          const active = (myFrame?.frameStyle ?? selectedStyle) === frame.id;
          return (
            <button
              key={frame.id}
              type="button"
              onClick={() => handleStylePick(frame.id)}
              className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-all ${
                active
                  ? 'border-[#075BEE] bg-[#075BEE] text-white dark:border-[#08C9E8] dark:bg-[#08C9E8] dark:text-[#061526]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
              }`}
            >
              {locale === 'vi' ? frame.labelVi : frame.labelEn}
            </button>
          );
        })}
      </div>

      {/* Side-by-side 2-photo Editorial Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {/* My Frame */}
        <div className={`rounded-2xl transition-all ${frameWrapperClass(myFrame?.frameStyle ?? selectedStyle)}`}>
          {myFrame ? (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-900/10">
                <img
                  src={myFrame.imageUrl}
                  alt={myName}
                  className="h-full w-full object-cover"
                />
                {myFrame.frameStyle === 'film' && (
                  <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-amber-300">
                    BNUS 35MM · {todayIso.slice(5)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{myName}</p>
                  {myFrame.caption && <p className="truncate text-[11px] opacity-80">{myFrame.caption}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleSaveToMemories('me')}
                    disabled={myFrame.savedToMemory}
                    title={locale === 'vi' ? 'Lưu vào Album Kỷ niệm' : 'Save to Memories'}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#08C9E8]/15 px-2 py-1 text-[10px] font-bold text-[#075BEE] disabled:opacity-60 dark:text-[#08C9E8]"
                  >
                    {myFrame.savedToMemory ? (
                      <>
                        <BookmarkCheck className="h-3 w-3" />
                        {locale === 'vi' ? 'Đã lưu' : 'Saved'}
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3 w-3" />
                        {locale === 'vi' ? 'Lưu' : 'Save'}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer rounded-lg px-2 py-1 text-[10px] font-semibold opacity-75 hover:opacity-100"
                  >
                    {locale === 'vi' ? 'Đổi ảnh' : 'Change'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 p-4 text-center">
              <Camera className="h-6 w-6 text-[#08C9E8]" />
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {locale === 'vi' ? 'Thêm khoảnh khắc hôm nay' : 'Share your frame today'}
              </p>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={locale === 'vi' ? 'Chú thích ngắn (tùy chọn)...' : 'Short caption (optional)...'}
                className="w-full max-w-[210px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]"
              />
              <Button variant="primary" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Camera className="h-3.5 w-3.5" />
                {locale === 'vi' ? 'Chọn ảnh gốc' : 'Pick Photo'}
              </Button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Partner Frame */}
        <div
          className={`rounded-2xl transition-all ${frameWrapperClass(partnerFrame?.frameStyle ?? 'minimal')}`}
        >
          {partnerFrame ? (
            <div className="space-y-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-900/10">
                <img
                  src={partnerFrame.imageUrl}
                  alt={partnerName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold">{partnerName}</p>
                  {partnerFrame.caption && (
                    <p className="truncate text-[11px] opacity-80">{partnerFrame.caption}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => reactToPartnerFrame('heart')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold ${
                      partnerFrame.reaction === 'heart'
                        ? 'bg-[#FF7FA3] text-white'
                        : 'bg-[#FF7FA3]/15 text-[#FF7FA3]'
                    }`}
                  >
                    <Heart className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveToMemories('partner')}
                    disabled={partnerFrame.savedToMemory}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#08C9E8]/15 px-2 py-1 text-[10px] font-bold text-[#075BEE] disabled:opacity-60 dark:text-[#08C9E8]"
                  >
                    {partnerFrame.savedToMemory ? (
                      <BookmarkCheck className="h-3 w-3" />
                    ) : (
                      <BookmarkPlus className="h-3 w-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 p-4 text-center">
              <Sparkles className="h-5 w-5 text-[#FF7FA3]" />
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {locale === 'vi'
                  ? `Đang chờ khung ảnh của ${partnerName}`
                  : `Waiting for ${partnerName}’s frame`}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {locale === 'vi'
                  ? 'Khi đối phương đăng, 2 khung ảnh sẽ hiện cạnh nhau ngay lập tức.'
                  : 'Appears side-by-side automatically as soon as they share.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
