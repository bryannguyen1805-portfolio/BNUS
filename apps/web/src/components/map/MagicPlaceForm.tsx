'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ClipboardPaste, Loader2, MapPin, Sparkles } from 'lucide-react';
import { parseGoogleMapsCoords, type Coordinates, type PlaceCategory } from '@bnus/core';
import { Button } from '@/components/ui/Button';

interface SearchResultItem {
  id: string;
  name: string;
  district: string;
  address: string;
  coords: Coordinates;
}

interface MagicPlaceFormProps {
  locale: 'vi' | 'en';
  referenceCoords: Coordinates;
  pinCoords: Coordinates;
  onChangeCoords: (coords: Coordinates) => void;
  initialQuery?: string;
  confirmLabel: string;
  cancelLabel: string;
  onCancel: () => void;
  onSave: (data: {
    name: string;
    category: PlaceCategory;
    district: string;
    coords: Coordinates;
    note: string;
    googleMapsUrl?: string;
  }) => void;
}

export function MagicPlaceForm({
  locale,
  referenceCoords,
  pinCoords,
  onChangeCoords,
  initialQuery,
  confirmLabel,
  cancelLabel,
  onCancel,
  onSave,
}: MagicPlaceFormProps) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [placeName, setPlaceName] = useState('');
  const [category, setCategory] = useState<PlaceCategory>('food');
  const [district, setDistrict] = useState('');
  const [note, setNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState<string | undefined>(undefined);
  const [resolving, setResolving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<SearchResultItem[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);

  async function resolveUrlInput(rawUrl: string) {
    setResolving(true);
    setStatusMsg(null);
    setSuggestions([]);
    try {
      const direct = parseGoogleMapsCoords(rawUrl);
      const res = await fetch('/api/places/resolve-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: rawUrl }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        source?: 'google_maps' | 'tiktok';
        placeName?: string;
        district?: string;
        coords?: Coordinates | null;
        resolvedUrl?: string;
        caption?: string;
        error?: string;
      };
      if (data.ok) {
        const resolvedName = data.placeName?.trim() || '';
        if (resolvedName) {
          setPlaceName(resolvedName);
          setQuery(resolvedName);
        }
        if (data.district) setDistrict(data.district);
        if (data.coords) onChangeCoords(data.coords);
        else if (direct) onChangeCoords(direct);

        if (data.source === 'tiktok') {
          setNote((prev) => prev || `TikTok: ${data.resolvedUrl || rawUrl}`);
          setStatusMsg(
            data.coords
              ? locale === 'vi'
                ? `Đã đọc từ TikTok: ${resolvedName || 'Đã lưu link clip'}`
                : `Parsed from TikTok: ${resolvedName || 'Clip saved'}`
              : locale === 'vi'
                ? 'Đã giữ link TikTok! Gõ thêm tên quán bên trên để ghim vị trí nhé.'
                : 'TikTok clip saved! Type the spot name above to pin it.'
          );
          if (!resolvedName) setQuery('');
        } else {
          setSourceUrl(data.resolvedUrl || rawUrl);
          setStatusMsg(
            locale === 'vi'
              ? `📍 Đã nhận diện từ Google Maps${resolvedName ? `: ${resolvedName}` : ''}`
              : `📍 Resolved from Google Maps${resolvedName ? `: ${resolvedName}` : ''}`
          );
        }
      } else if (direct) {
        onChangeCoords(direct);
        setSourceUrl(rawUrl);
        setStatusMsg(`📍 ${direct.lat.toFixed(4)}, ${direct.lng.toFixed(4)}`);
      } else {
        setStatusMsg(data.error ?? (locale === 'vi' ? 'Không đọc được link này' : 'Could not parse link'));
      }
    } catch {
      setStatusMsg(locale === 'vi' ? 'Lỗi mạng khi đọc link' : 'Network error resolving link');
    } finally {
      setResolving(false);
    }
  }

  useEffect(() => {
    if (initialQuery && /^https?:\/\//i.test(initialQuery.trim())) {
      void resolveUrlInput(initialQuery.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  function handleQueryChange(val: string) {
    setQuery(val);
    setPlaceName(val);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (searchAbortRef.current) searchAbortRef.current.abort();

    const trimmed = val.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      void resolveUrlInput(trimmed);
      return;
    }

    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    searchTimerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      searchAbortRef.current = controller;
      try {
        const qs = new URLSearchParams({
          q: trimmed,
          lat: String(referenceCoords.lat),
          lng: String(referenceCoords.lng),
        });
        const res = await fetch(`/api/places/search?${qs.toString()}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as { ok?: boolean; results?: SearchResultItem[] };
        if (json.ok && Array.isArray(json.results)) {
          setSuggestions(json.results);
        }
      } catch {
        // ignore offline or aborted search
      }
    }, 220);
  }

  async function handleQuickPaste() {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.readText) return;
    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (text) handleQueryChange(text);
    } catch {
      setStatusMsg(
        locale === 'vi'
          ? 'Trình duyệt chặn đọc Clipboard — bạn chạm giữ ô trên để Dán nhé!'
          : 'Clipboard blocked — long-press the input box to paste!'
      );
    }
  }

  function pickSuggestion(item: SearchResultItem) {
    setPlaceName(item.name);
    setQuery(item.name);
    if (item.district) setDistrict(item.district);
    onChangeCoords(item.coords);
    setSuggestions([]);
    setStatusMsg(`📍 ${item.name}${item.district ? ` · ${item.district}` : ''}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const finalName = (placeName || query).trim();
    if (!finalName || /^https?:\/\//i.test(finalName)) return;
    onSave({
      name: finalName,
      category,
      district: district.trim() || 'TP.HCM',
      coords: pinCoords,
      note: note.trim(),
      googleMapsUrl: sourceUrl,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-2xl border border-[#08C9E8]/40 bg-[var(--bg-subtle)] p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#075BEE] dark:text-[#08C9E8]">
          <Sparkles className="h-3.5 w-3.5" />
          {locale === 'vi'
            ? 'Dán link Maps / TikTok hoặc gõ tên quán'
            : 'Paste Maps / TikTok link or search spot'}
        </span>
        <button
          type="button"
          onClick={() => void handleQuickPaste()}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--text-primary)] hover:border-[#08C9E8]"
        >
          <ClipboardPaste className="h-3 w-3 text-[#08C9E8]" />
          {locale === 'vi' ? 'Dán nhanh' : 'Paste'}
        </button>
      </div>

      <div className="flex gap-1.5">
        {(
          [
            { id: 'food', label: locale === 'vi' ? '🍽️ Quán ăn' : '🍽️ Food' },
            { id: 'drink', label: locale === 'vi' ? '🧋 Quán uống' : '🧋 Drink' },
          ] as const
        ).map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setCategory(cat.id)}
            className={`flex-1 cursor-pointer rounded-xl border py-1.5 text-xs font-bold transition-colors ${
              category === cat.id
                ? 'border-[#08C9E8] bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="relative">
        <input
          aria-label="Place name"
          required
          value={query}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder={
            locale === 'vi'
              ? 'Ví dụ: Lẩu bò Nhà Gỗ hoặc https://maps.app.goo.gl/...'
              : 'E.g. Pizza 4Ps or https://maps.app.goo.gl/...'
          }
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 pr-9 text-xs text-[var(--text-primary)] focus:border-[#08C9E8] focus:outline-none"
        />
        {resolving && (
          <Loader2 className="absolute top-2.5 right-3 h-4 w-4 animate-spin text-[#08C9E8]" />
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shadow-sm">
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => pickSuggestion(item)}
              className="flex w-full cursor-pointer items-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[#08C9E8]/12"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF7FA3]" />
              <div className="min-w-0">
                <p className="truncate font-bold text-[var(--text-primary)]">{item.name}</p>
                {item.address && (
                  <p className="truncate text-[10px] text-[var(--text-muted)]">{item.address}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {statusMsg && (
        <p className="text-[11px] font-semibold text-[#075BEE] dark:text-[#08C9E8]">{statusMsg}</p>
      )}

      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
        {locale === 'vi' ? 'Thêm ghi chú / chỉnh quận' : 'Add note / edit district'}
      </button>

      {showAdvanced && (
        <div className="space-y-2 pt-1">
          <div className="grid grid-cols-2 gap-2">
            <input
              aria-label="District"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder={locale === 'vi' ? 'Quận / Khu vực' : 'District'}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-[11px] text-[var(--text-muted)]">
              {pinCoords.lat.toFixed(4)}, {pinCoords.lng.toFixed(4)}
            </div>
          </div>
          <input
            aria-label="Place note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={locale === 'vi' ? 'Ghi chú món ngon / link TikTok...' : 'Note / TikTok clip...'}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
          />
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="soft" size="sm" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button type="submit" variant="primary" size="sm" disabled={resolving}>
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}
