'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  ImagePlus,
  LayoutGrid,
  List,
  Lock,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { UploadFileDescriptor } from '@bnus/storage-adapter';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useI18n } from '@/providers/LocaleProvider';
import { useMemories, type MemoryRecord } from '@/providers/MemoriesProvider';

type AuthorFilter = 'all' | 'me' | 'partner' | 'private';

export default function MemoriesPage() {
  const { t, formatDate } = useI18n();
  const { driveMode, driveConnected, toggleDriveConnection, memories, addMemory, deleteMemory } = useMemories();

  const [viewMode, setViewMode] = useState<'timeline' | 'grid'>('timeline');
  const [filter, setFilter] = useState<AuthorFilter>('all');
  const [showComposer, setShowComposer] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<MemoryRecord | null>(null);

  // Composer state (preserved across network error for Retry!)
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [takenAt, setTakenAt] = useState('2026-12-05');
  const [visibility, setVisibility] = useState<'shared' | 'private'>('shared');
  const [selectedFiles, setSelectedFiles] = useState<UploadFileDescriptor[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [simulateError, setSimulateError] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    return memories.filter((m) => {
      if (filter === 'all') return m.visibility === 'shared';
      if (filter === 'me') return m.authorId === 'usr-bryan' && m.visibility === 'shared';
      if (filter === 'partner') return m.authorId === 'usr-krystal' && m.visibility === 'shared';
      return m.visibility === 'private' && m.authorId === 'usr-bryan';
    });
  }, [memories, filter]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    setSelectedFiles(fileList.map((f) => ({ name: f.name, type: f.type, size: f.size })));
    const first = fileList[0];
    if (first && /^image\/(jpeg|png|webp)$/i.test(first.type) && typeof FileReader !== 'undefined') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(first);
    } else {
      setPreviewUrl(undefined);
    }
  }

  async function submitMemory(forceRetryWithoutError = false) {
    if (!title.trim()) return;
    setUploading(true);
    setUploadError(null);
    const res = await addMemory({
      title,
      caption,
      takenAt,
      visibility,
      files: selectedFiles,
      previewUrl,
      simulateNetworkError: forceRetryWithoutError ? false : simulateError,
    });
    setUploading(false);
    if (!res.ok) {
      setUploadError(res.error === 'network_error' ? t.memoriesExtra.uploadErrorMsg : res.error ?? 'Upload failed');
      return;
    }
    setTitle('');
    setCaption('');
    setSelectedFiles([]);
    setPreviewUrl(undefined);
    setSimulateError(false);
    setShowComposer(false);
  }

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* BYO Google Drive Status Bar */}
      <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Cloud className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">{t.memories.driveStatusTitle}</h2>
              <Badge tone={driveConnected ? 'emerald' : 'amber'}>
                {driveConnected ? t.memoriesExtra.originalQualityBadge : 'Disconnected'}
              </Badge>
              <Badge tone="neutral">{driveMode === 'live' ? 'Drive Live' : 'Local Sandbox'}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.memories.driveStatusDesc}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" size="sm" onClick={toggleDriveConnection}>
            {driveConnected ? 'Connected' : 'Connect Drive'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowComposer((v) => !v)}>
            <ImagePlus className="h-4 w-4" />
            {t.memories.uploadAction}
          </Button>
        </div>
      </Card>

      {/* Author Filters & Timeline/Grid Toggle (Where memories live) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: t.memoriesExtra.filterAll },
              { id: 'me', label: t.memoriesExtra.filterByMe },
              { id: 'partner', label: t.memoriesExtra.filterByPartner },
              { id: 'private', label: t.memoriesExtra.filterPrivate },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${
                filter === pill.id
                  ? 'border-[#075BEE] bg-[#075BEE] text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[#08C9E8]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            aria-label={t.memories.tabTimeline}
            onClick={() => setViewMode('timeline')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              viewMode === 'timeline'
                ? 'bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <List className="h-4 w-4" />
            <span>{t.memories.tabTimeline}</span>
          </button>
          <button
            type="button"
            aria-label={t.memories.tabAlbums}
            onClick={() => setViewMode('grid')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
              viewMode === 'grid'
                ? 'bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>{t.memories.tabAlbums}</span>
          </button>
        </div>
      </div>

      {/* Upload Composer with Original Quality & Retry */}
      {showComposer && (
        <Card elevated className="space-y-4 border-[#08C9E8]/40">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[var(--text-primary)]">{t.memories.uploadAction}</h3>
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="cursor-pointer rounded-xl p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitMemory(false);
            }}
            className="space-y-3.5"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                aria-label="Memory title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.memoriesExtra.titlePlaceholder}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] sm:col-span-2"
              />
              <input
                aria-label="Memory date"
                type="date"
                value={takenAt}
                onChange={(e) => setTakenAt(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>

            <textarea
              aria-label="Memory caption"
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder={t.memoriesExtra.captionPlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
              <label className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
                <span>{t.memoriesExtra.selectPhotos}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                  multiple
                  onChange={handleFileChange}
                  className="mt-1.5 block text-xs text-[var(--text-muted)]"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setVisibility('shared')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    visibility === 'shared'
                      ? 'border-[#08C9E8] bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  {t.memoriesExtra.visibilityShared}
                </button>
                <button
                  type="button"
                  onClick={() => setVisibility('private')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    visibility === 'private'
                      ? 'border-[#FF7FA3] bg-[#FF7FA3]/15 text-[#D6336C] dark:text-[#FF7FA3]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {t.memoriesExtra.visibilityPrivate}
                </button>
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={simulateError}
                onChange={(e) => setSimulateError(e.target.checked)}
              />
              <span>{t.memoriesExtra.simulateError}</span>
            </label>

            {uploadError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
                <Button type="button" variant="primary" size="sm" onClick={() => void submitMemory(true)}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {t.memoriesExtra.retryUpload}
                </Button>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="soft" size="sm" onClick={() => setShowComposer(false)}>
                {t.common.cancel}
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={uploading}>
                {t.memoriesExtra.publishNow}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Vertical Timeline View (Clean vertical stem inspired by "Where memories live") */}
      {viewMode === 'timeline' ? (
        <div className="relative space-y-6 pl-6 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-0.5 before:bg-[var(--border-subtle)]">
          {filtered.map((item) => (
            <div key={item.id} className="relative">
              <span
                className="absolute top-3 -left-[22px] h-3 w-3 rounded-full border-2 border-[var(--bg-app)]"
                style={{ background: item.visibility === 'private' ? '#FF7FA3' : '#08C9E8' }}
              />
              <p className="mb-2 text-xs font-bold text-[var(--text-muted)]">
                {formatDate(item.takenAt)} · {item.authorName}
              </p>
              <Card className="overflow-hidden p-0">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="relative flex h-56 w-full cursor-pointer items-end bg-cover bg-center p-5 text-left text-white md:col-span-5 md:h-auto md:min-h-[220px]"
                    style={{
                      backgroundImage: item.previewUrl ? `url(${item.previewUrl})` : item.fallbackGradient,
                    }}
                  >
                    <div className="rounded-xl bg-black/35 px-3 py-1.5 backdrop-blur-sm">
                      <p className="text-xs font-semibold">{item.totalSizeLabel}</p>
                    </div>
                  </button>
                  <div className="flex flex-col justify-between gap-4 p-5 md:col-span-7">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{item.title}</h3>
                        <Badge tone={item.visibility === 'shared' ? 'cyan' : 'rose'}>
                          {item.visibility === 'shared' ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                          {item.visibility === 'shared' ? t.memories.sharedTag : t.memoriesExtra.privateTag}
                        </Badge>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.caption}</p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                      <span>{item.originalFilenames.join(', ')}</span>
                      {item.authorId === 'usr-bryan' && (
                        <button
                          type="button"
                          aria-label={`${t.memoriesExtra.deleteMemory} ${item.title}`}
                          onClick={() => deleteMemory(item.id, 'usr-bryan')}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 font-semibold text-rose-500 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>
      ) : (
        /* Desktop 3-column Photo Grid View */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <Card key={item.id} className="overflow-hidden p-0">
              <button
                type="button"
                onClick={() => setLightboxItem(item)}
                className="flex h-48 w-full cursor-pointer items-end bg-cover bg-center p-5 text-left text-white"
                style={{
                  backgroundImage: item.previewUrl ? `url(${item.previewUrl})` : item.fallbackGradient,
                }}
              >
                <div className="rounded-xl bg-black/35 px-3 py-1.5 backdrop-blur-sm">
                  <h3 className="text-sm font-bold">{item.title}</h3>
                  <p className="text-[11px] opacity-90">
                    {formatDate(item.takenAt)} · {item.totalSizeLabel}
                  </p>
                </div>
              </button>
              <div className="space-y-3 p-4">
                <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">{item.caption}</p>
                <div className="flex items-center justify-between">
                  <Badge tone={item.visibility === 'shared' ? 'cyan' : 'rose'}>
                    {item.visibility === 'shared' ? t.memories.sharedTag : t.memoriesExtra.privateTag}
                  </Badge>
                  <span className="text-xs font-medium text-[var(--text-muted)]">{item.authorName}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Simple Clean Lightbox */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <Card
            elevated
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl overflow-hidden p-0"
          >
            <div
              className="flex h-72 items-start justify-end bg-cover bg-center p-4 sm:h-96"
              style={{
                backgroundImage: lightboxItem.previewUrl
                  ? `url(${lightboxItem.previewUrl})`
                  : lightboxItem.fallbackGradient,
              }}
            >
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                className="cursor-pointer rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">{lightboxItem.title}</h3>
                <Badge tone="emerald">{lightboxItem.totalSizeLabel}</Badge>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">{lightboxItem.caption}</p>
              <p className="text-xs text-[var(--text-muted)]">
                {formatDate(lightboxItem.takenAt)} · {lightboxItem.authorName} · {lightboxItem.originalFilenames.join(', ')}
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
