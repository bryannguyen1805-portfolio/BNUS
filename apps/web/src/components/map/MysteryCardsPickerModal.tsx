'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Dices,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  Navigation,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { buildGoogleMapsDirectionsUrl, formatDistance, type PlaceCategory } from '@bnus/core';
import { Button } from '@/components/ui/Button';
import type { FoodPlace } from '@/providers/MapProvider';

export type PickablePlace = FoodPlace & { dist: number; category?: PlaceCategory };

export interface MysteryCardsPickerModalProps {
  open: boolean;
  locale: 'vi' | 'en';
  places: PickablePlace[];
  categoryFilter: 'all' | PlaceCategory;
  onClose: () => void;
  onFocusPlace: (place: PickablePlace) => void;
}

function shuffleAndTakeThree<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, Math.min(3, arr.length));
}

const CARD_BACKS = [
  {
    emoji: '✨',
    vi: 'Bí mật 1',
    en: 'Mystery 1',
    gradient: 'from-[#08C9E8] to-[#075BEE]',
  },
  {
    emoji: '💖',
    vi: 'Bí mật 2',
    en: 'Mystery 2',
    gradient: 'from-[#FF7FA3] to-[#F43F5E]',
  },
  {
    emoji: '🍀',
    vi: 'Bí mật 3',
    en: 'Mystery 3',
    gradient: 'from-[#8B5CF6] to-[#075BEE]',
  },
] as const;

export function MysteryCardsPickerModal({
  open,
  locale,
  places,
  categoryFilter,
  onClose,
  onFocusPlace,
}: MysteryCardsPickerModalProps) {
  const hasWantPlaces = useMemo(() => places.some((p) => p.status === 'want'), [places]);
  const [onlyWant, setOnlyWant] = useState<boolean>(hasWantPlaces);
  const [cards, setCards] = useState<PickablePlace[]>([]);
  const [isShuffling, setIsShuffling] = useState(false);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [revealOthers, setRevealOthers] = useState(false);

  const pool = useMemo(() => {
    if (!onlyWant) return places;
    const filtered = places.filter((p) => p.status === 'want');
    return filtered.length > 0 ? filtered : places;
  }, [places, onlyWant]);

  const dealNewCards = useCallback(
    (sourcePool: PickablePlace[]) => {
      setPickedIndex(null);
      setRevealOthers(false);
      setIsShuffling(true);
      setCards(shuffleAndTakeThree(sourcePool));
      if (typeof navigator !== 'undefined') {
        navigator.vibrate?.(15);
      }
      setTimeout(() => {
        setIsShuffling(false);
      }, 360);
    },
    []
  );

  useEffect(() => {
    if (!open) return;
    setOnlyWant(hasWantPlaces);
    const initialPool = hasWantPlaces ? places.filter((p) => p.status === 'want') : places;
    dealNewCards(initialPool.length > 0 ? initialPool : places);
  }, [open, hasWantPlaces, places, dealNewCards]);

  if (!open) return null;

  const chosen = pickedIndex !== null ? cards[pickedIndex] ?? null : null;
  const categoryTitle =
    locale === 'vi'
      ? categoryFilter === 'drink'
        ? 'Hôm nay uống gì?'
        : categoryFilter === 'food'
          ? 'Hôm nay ăn gì?'
          : 'Hôm nay đi đâu?'
      : categoryFilter === 'drink'
        ? 'What to drink?'
        : 'Where to go?';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={categoryTitle}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl sm:p-6"
      >
        {/* Confetti burst accents when card flipped */}
        {chosen && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden">
            <span className="absolute top-3 left-[12%] h-2 w-2 animate-bounce rounded-full bg-[#08C9E8]" />
            <span className="absolute top-5 left-[32%] h-2.5 w-2.5 animate-ping rounded-full bg-[#FF7FA3]" />
            <span className="absolute top-4 right-[30%] h-2 w-2 animate-bounce rounded-full bg-amber-400" />
            <span className="absolute top-6 right-[14%] h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ background: 'var(--brand-gradient)' }}
            >
              <Dices className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">{categoryTitle}</h2>
              <p className="text-xs text-[var(--text-muted)]">
                {chosen
                  ? locale === 'vi'
                    ? 'Chốt kèo này luôn nha!'
                    : 'Fate has spoken!'
                  : locale === 'vi'
                    ? 'Chạm chọn 1 lá bài bí mật bên dưới'
                    : 'Tap 1 mystery card below to reveal'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'vi' ? 'Đóng' : 'Close'}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pool Toggle */}
        {hasWantPlaces && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              {locale === 'vi'
                ? `Đang xào từ ${pool.length} quán`
                : `Shuffling from ${pool.length} spots`}
            </span>
            <div className="flex gap-1 rounded-xl bg-[var(--bg-surface)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setOnlyWant(true);
                  const nextPool = places.filter((p) => p.status === 'want');
                  dealNewCards(nextPool.length > 0 ? nextPool : places);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  onlyWant
                    ? 'bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {locale === 'vi' ? 'Ưu tiên Muốn thử' : 'Want to try'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOnlyWant(false);
                  dealNewCards(places);
                }}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  !onlyWant
                    ? 'bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {locale === 'vi' ? 'Cả quán quen' : 'Include tried'}
              </button>
            </div>
          </div>
        )}

        {/* 3 Mystery Cards Grid */}
        <div
          className={`mt-4 grid gap-2.5 sm:gap-3 ${
            cards.length === 1
              ? 'grid-cols-1 max-w-[220px] mx-auto'
              : cards.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-3'
          }`}
        >
          {cards.map((spot, idx) => {
            const isPicked = pickedIndex === idx;
            const isFlipped = isPicked || (pickedIndex !== null && revealOthers);
            const isDimmed = pickedIndex !== null && !isPicked;
            const back = CARD_BACKS[idx % CARD_BACKS.length];
            const catIcon = spot.category === 'drink' ? '🧋' : '🍽️';

            return (
              <button
                key={`${spot.id}-${idx}`}
                type="button"
                disabled={pickedIndex !== null || isShuffling}
                onClick={() => {
                  setPickedIndex(idx);
                  onFocusPlace(spot);
                  if (typeof navigator !== 'undefined') {
                    navigator.vibrate?.([20, 30, 20]);
                  }
                }}
                style={{ perspective: '900px' }}
                className={`group relative h-48 w-full text-left transition-all duration-300 sm:h-52 ${
                  pickedIndex === null ? 'cursor-pointer hover:-translate-y-1' : 'cursor-default'
                } ${isShuffling ? 'scale-90 opacity-60' : 'scale-100'} ${
                  isDimmed ? (revealOthers ? 'opacity-70' : 'opacity-45 scale-95') : 'opacity-100'
                }`}
              >
                <div
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                  className="relative h-full w-full transition-transform duration-500 ease-out"
                >
                  {/* Card Back (Mystery State) */}
                  <div
                    style={{ backfaceVisibility: 'hidden' }}
                    className={`absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br ${back.gradient} p-3 text-center text-white shadow-md`}
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl backdrop-blur-sm">
                      {back.emoji}
                    </span>
                    <span className="text-xs font-extrabold tracking-wide">
                      {locale === 'vi' ? back.vi : back.en}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 text-[10px] font-semibold">
                      <Sparkles className="h-2.5 w-2.5" />
                      {locale === 'vi' ? 'Chạm mở' : 'Tap'}
                    </span>
                  </div>

                  {/* Card Front (Revealed Place) */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className={`absolute inset-0 flex flex-col justify-between rounded-2xl border-2 bg-[var(--bg-subtle)] p-3 shadow-md ${
                      isPicked ? 'border-[#08C9E8]' : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-lg leading-none" aria-hidden="true">
                          {catIcon}
                        </span>
                        {isPicked && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FF7FA3]/20 px-1.5 py-0.5 text-[9px] font-extrabold text-[#B41850] dark:text-[#FF7FA3]">
                            <Heart className="h-2.5 w-2.5 fill-current" />
                            {locale === 'vi' ? 'Chốt!' : 'Picked!'}
                          </span>
                        )}
                      </div>
                      <p className="line-clamp-3 text-xs leading-snug font-extrabold text-[var(--text-primary)]">
                        {spot.name}
                      </p>
                      {spot.note && (
                        <p className="line-clamp-2 text-[10px] text-[var(--text-secondary)]">
                          {spot.note}
                        </p>
                      )}
                    </div>

                    <div className="border-t border-[var(--border-subtle)] pt-1.5 text-[10px] text-[var(--text-muted)]">
                      <p className="truncate font-semibold">{spot.district || 'TP.HCM'}</p>
                      <p className="font-extrabold text-[#075BEE] dark:text-[#08C9E8]">
                        {formatDistance(spot.dist)}
                      </p>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-4 space-y-2">
          {chosen ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildGoogleMapsDirectionsUrl(chosen.coords)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1"
                >
                  <Button variant="primary" size="sm" className="w-full">
                    <Navigation className="h-3.5 w-3.5" />
                    <span>{locale === 'vi' ? 'Đi ngay (Mở Maps)' : 'Go now (Maps)'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </a>
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  onClick={() => dealNewCards(pool)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{locale === 'vi' ? 'Xào 3 lá mới' : 'Shuffle new'}</span>
                </Button>
              </div>
              {cards.length > 1 && !revealOthers && (
                <button
                  type="button"
                  onClick={() => setRevealOthers(true)}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {locale === 'vi'
                      ? `Xem ${cards.length - 1} lá còn lại cho đỡ tiếc`
                      : `Peek at the other ${cards.length - 1} cards`}
                  </span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <MapPin className="h-3.5 w-3.5 text-[#FF7FA3]" />
                {locale === 'vi' ? 'Bốc trúng là bay tới ghim trên bản đồ' : 'Auto-focuses pin on map'}
              </span>
              <Button type="button" variant="soft" size="sm" onClick={() => dealNewCards(pool)}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{locale === 'vi' ? 'Xào lại' : 'Reshuffle'}</span>
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
