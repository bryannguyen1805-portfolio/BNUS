'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Cloud,
  ImagePlus,
  Images,
  LayoutGrid,
  List,
  Lock,
  Plus,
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
import { useMemories, type AlbumPhoto } from '@/providers/MemoriesProvider';
import { useAuth } from '@/providers/AuthProvider';
import { fetchDriveStatus, type DriveConnectionStatus } from '@/lib/drive/client';
import { CoupleSpaceGate } from '@/components/auth/CoupleSpaceGate';
import { TogetherBoothCard } from '@/components/phase10/TogetherBoothCard';

type AuthorFilter = 'all' | 'me' | 'partner' | 'private';

async function readImagePreviews(files: File[]): Promise<(string | undefined)[]> {
  return Promise.all(
    files.map(
      (f) =>
        new Promise<string | undefined>((resolve) => {
          if (!/^image\/(jpeg|png|webp)$/i.test(f.type) || typeof FileReader === 'undefined') {
            resolve(undefined);
            return;
          }
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
          reader.onerror = () => resolve(undefined);
          reader.readAsDataURL(f);
        })
    )
  );
}

export default function MemoriesPage() {
  const { locale, t, formatDate } = useI18n();
  const { mode, user, partner, coupleSpace } = useAuth();
  const { driveConnected, toggleDriveConnection, memories, addMemory, addPhotosToAlbum, deleteMemory } =
    useMemories();
  const [realDriveStatus, setRealDriveStatus] = useState<DriveConnectionStatus | null>(null);

  useEffect(() => {
    if (mode !== 'live' || !coupleSpace?.id) return;
    let active = true;
    void fetchDriveStatus(coupleSpace.id).then((st) => {
      if (active) setRealDriveStatus(st);
    });
    return () => {
      active = false;
    };
  }, [mode, coupleSpace?.id]);

  const effectiveDriveConnected = mode === 'live' ? Boolean(realDriveStatus?.connected) : driveConnected;

  const [activeMemTab, setActiveMemTab] = useState<'albums' | 'booth'>('albums');
  const [viewMode, setViewMode] = useState<'timeline' | 'grid'>('timeline');
  const [filter, setFilter] = useState<AuthorFilter>('all');
  const [openAlbumId, setOpenAlbumId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  // New Album composer state (preserved across network error for Retry!)
  const [showComposer, setShowComposer] = useState(false);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [takenAt, setTakenAt] = useState('2026-12-05');
  const [visibility, setVisibility] = useState<'shared' | 'private'>('shared');
  const [selectedFiles, setSelectedFiles] = useState<UploadFileDescriptor[]>([]);
  const [previewUrls, setPreviewUrls] = useState<(string | undefined)[]>([]);
  const [simulateError, setSimulateError] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Add photo into open album state
  const [showAddToAlbum, setShowAddToAlbum] = useState(false);
  const [appendCaption, setAppendCaption] = useState('');
  const [appendFiles, setAppendFiles] = useState<UploadFileDescriptor[]>([]);
  const [appendPreviews, setAppendPreviews] = useState<(string | undefined)[]>([]);

  const myAuthorId = user?.id ?? 'usr-bryan';
  const partnerAuthorId = partner?.id ?? 'usr-krystal';

  const filtered = useMemo(() => {
    return memories.filter((m) => {
      if (filter === 'all') return m.visibility === 'shared';
      if (filter === 'me') return m.authorId === myAuthorId && m.visibility === 'shared';
      if (filter === 'partner') return m.authorId === partnerAuthorId && m.visibility === 'shared';
      return m.visibility === 'private' && m.authorId === myAuthorId;
    });
  }, [memories, filter, myAuthorId, partnerAuthorId]);

  const openAlbum = useMemo(
    () => (openAlbumId ? memories.find((m) => m.id === openAlbumId) ?? null : null),
    [memories, openAlbumId]
  );

  const sortedAlbumPhotos: AlbumPhoto[] = useMemo(() => {
    if (!openAlbum) return [];
    return [...openAlbum.photos].sort((a, b) => a.takenAt.localeCompare(b.takenAt));
  }, [openAlbum]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    setSelectedFiles(fileList.map((f) => ({ name: f.name, type: f.type, size: f.size })));
    setPreviewUrls(await readImagePreviews(fileList));
  }

  async function handleAppendFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const fileList = e.target.files ? Array.from(e.target.files) : [];
    setAppendFiles(fileList.map((f) => ({ name: f.name, type: f.type, size: f.size })));
    setAppendPreviews(await readImagePreviews(fileList));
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
      previewUrls,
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
    setPreviewUrls([]);
    setSimulateError(false);
    setShowComposer(false);
  }

  async function handleAppendSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!openAlbum) return;
    const res = await addPhotosToAlbum({
      albumId: openAlbum.id,
      caption: appendCaption,
      files: appendFiles,
      previewUrls: appendPreviews,
    });
    if (res.ok) {
      setAppendCaption('');
      setAppendFiles([]);
      setAppendPreviews([]);
      setShowAddToAlbum(false);
    }
  }

  // ==================== ALBUM DETAIL VIEW (All photos inside ordered chronologically) ====================
  if (openAlbum) {
    const activeLightboxPhoto = lightboxIndex !== null ? sortedAlbumPhotos[lightboxIndex] ?? null : null;
    return (
      <div className="space-y-5 lg:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="soft"
            size="sm"
            onClick={() => {
              setOpenAlbumId(null);
              setLightboxIndex(null);
              setShowAddToAlbum(false);
            }}
          >
            <ArrowLeft className="h-4 w-4" />
            {locale === 'vi' ? 'Quay lại danh sách Album' : 'Back to Albums'}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShowAddToAlbum((v) => !v)}>
            <Plus className="h-4 w-4" />
            {locale === 'vi' ? 'Thêm ảnh vào Album này' : 'Add Photos to Album'}
          </Button>
        </div>

        <Card elevated className="bnus-hero-surface space-y-2 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{openAlbum.title}</h2>
            <div className="flex items-center gap-2">
              <Badge tone="cyan">
                <Images className="h-3.5 w-3.5" />
                {sortedAlbumPhotos.length} {locale === 'vi' ? 'ảnh gốc' : 'original photos'}
              </Badge>
              <Badge tone={openAlbum.visibility === 'shared' ? 'emerald' : 'rose'}>
                {openAlbum.visibility === 'shared' ? t.memories.sharedTag : t.memoriesExtra.privateTag}
              </Badge>
            </div>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">{openAlbum.caption}</p>
          <p className="text-xs text-[var(--text-muted)]">
            {formatDate(openAlbum.takenAt)} · {openAlbum.authorName} · BYO Google Drive (`BNUS Memories / {openAlbum.title}`)
          </p>
        </Card>

        {showAddToAlbum && (
          <Card className="space-y-3 border-[#08C9E8]/40">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              {locale === 'vi' ? 'Thêm ảnh mới vào Album theo dòng thời gian' : 'Add original photos to this album'}
            </h3>
            <form onSubmit={handleAppendSubmit} className="space-y-3">
              <input
                aria-label="New photo caption"
                value={appendCaption}
                onChange={(e) => setAppendCaption(e.target.value)}
                placeholder={locale === 'vi' ? 'Ghi chú cho khoảnh khắc này...' : 'Caption for this moment...'}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                multiple
                onChange={handleAppendFileChange}
                className="block text-xs text-[var(--text-muted)]"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="soft" size="sm" onClick={() => setShowAddToAlbum(false)}>
                  {t.common.cancel}
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  {locale === 'vi' ? 'Lưu vào Album' : 'Save to Album'}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Chronological Vertical Timeline of ALL Photos inside the Album */}
        <div className="relative space-y-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-0.5 before:bg-[var(--border-subtle)]">
          {sortedAlbumPhotos.map((photo, idx) => (
            <div key={photo.id} className="relative">
              <span className="absolute top-3 -left-[22px] h-3 w-3 rounded-full border-2 border-[var(--bg-app)] bg-[#08C9E8]" />
              <p className="mb-2 text-xs font-bold text-[var(--text-muted)]">
                {photo.takenAt} · {photo.authorName}
              </p>
              <Card className="overflow-hidden p-0">
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="flex h-56 w-full cursor-pointer items-end bg-cover bg-center p-4 text-left text-white md:col-span-6 md:h-64"
                    style={{
                      backgroundImage: photo.previewUrl ? `url(${photo.previewUrl})` : photo.fallbackGradient,
                    }}
                  >
                    <span className="rounded-xl bg-black/40 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
                      {photo.filename} · {photo.sizeLabel}
                    </span>
                  </button>
                  <div className="flex flex-col justify-between p-5 md:col-span-6">
                    <p className="text-sm leading-relaxed font-medium text-[var(--text-primary)]">{photo.caption}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      #{idx + 1} / {sortedAlbumPhotos.length} · BYO Google Drive
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          ))}
        </div>

        {/* Album Lightbox with Prev / Next */}
        {activeLightboxPhoto && lightboxIndex !== null && (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <Card elevated onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl overflow-hidden p-0">
              <div
                className="relative flex h-80 items-center justify-between bg-cover bg-center p-4 sm:h-[440px]"
                style={{
                  backgroundImage: activeLightboxPhoto.previewUrl
                    ? `url(${activeLightboxPhoto.previewUrl})`
                    : activeLightboxPhoto.fallbackGradient,
                }}
              >
                <button
                  type="button"
                  aria-label="Previous photo"
                  disabled={lightboxIndex === 0}
                  onClick={() => setLightboxIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                  className="cursor-pointer rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Close lightbox"
                  onClick={() => setLightboxIndex(null)}
                  className="absolute top-4 right-4 cursor-pointer rounded-full bg-black/50 p-2 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  disabled={lightboxIndex >= sortedAlbumPhotos.length - 1}
                  onClick={() =>
                    setLightboxIndex((i) => (i !== null && i < sortedAlbumPhotos.length - 1 ? i + 1 : i))
                  }
                  className="cursor-pointer rounded-full bg-black/50 p-2 text-white disabled:opacity-30"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1.5 p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[var(--text-primary)]">{activeLightboxPhoto.caption}</p>
                  <Badge tone="emerald">{activeLightboxPhoto.sizeLabel}</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {activeLightboxPhoto.takenAt} · {activeLightboxPhoto.authorName} · {activeLightboxPhoto.filename} (
                  {lightboxIndex + 1}/{sortedAlbumPhotos.length})
                </p>
              </div>
            </Card>
          </div>
        )}
      </div>
    );
  }

  // ==================== ALBUMS LIST VIEW ====================
  return (
    <CoupleSpaceGate>
    <div className="space-y-5 lg:space-y-6">
      {/* Clean Top Bar: Albums vs Together Booth + Compact Drive Chip + Upload CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          <button
            type="button"
            onClick={() => setActiveMemTab('albums')}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all ${
              activeMemTab === 'albums'
                ? 'bg-[#075BEE] text-white shadow-sm dark:bg-[#08C9E8] dark:text-[#061526]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {locale === 'vi' ? 'Album kỷ niệm' : 'Memory Albums'}
          </button>
          <button
            type="button"
            onClick={() => setActiveMemTab('booth')}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition-all ${
              activeMemTab === 'booth'
                ? 'bg-[#FF7FA3] text-white shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Together Booth
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'live' ? (
            <Link
              href="/settings"
              title={
                effectiveDriveConnected
                  ? realDriveStatus?.connectedEmail ?? t.memories.driveStatusDesc
                  : locale === 'vi'
                    ? 'Vào Cài đặt để kết nối Google Drive'
                    : 'Open Settings to connect Google Drive'
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] hover:border-[#08C9E8]"
            >
              <Cloud className={`h-3.5 w-3.5 ${effectiveDriveConnected ? 'text-emerald-500' : 'text-amber-500'}`} />
              <span>
                {effectiveDriveConnected
                  ? 'Google Drive ✓'
                  : locale === 'vi'
                    ? 'Chưa nối Drive →'
                    : 'Connect Drive →'}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={toggleDriveConnection}
              title={t.memories.driveStatusDesc}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] hover:border-[#08C9E8]"
            >
              <Cloud className={`h-3.5 w-3.5 ${effectiveDriveConnected ? 'text-emerald-500' : 'text-amber-500'}`} />
              <span>
                {effectiveDriveConnected
                  ? locale === 'vi'
                    ? 'Drive ảnh gốc ✓'
                    : 'Drive Original ✓'
                  : locale === 'vi'
                    ? 'Kết nối Google Drive'
                    : 'Connect Drive'}
              </span>
            </button>
          )}
          {activeMemTab === 'albums' && (
            <Button variant="primary" size="sm" onClick={() => setShowComposer((v) => !v)}>
              <ImagePlus className="h-4 w-4" />
              {t.memories.uploadAction}
            </Button>
          )}
        </div>
      </div>

      {activeMemTab === 'booth' ? (
        <div className="mx-auto max-w-3xl">
          <TogetherBoothCard />
        </div>
      ) : (
        <>

      {/* Author Filters & Timeline/Grid Toggle */}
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

      {/* New Album Upload Composer */}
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

      {/* Vertical Timeline of Albums */}
      {viewMode === 'timeline' ? (
        <div className="relative space-y-6 pl-6 before:absolute before:top-2 before:bottom-2 before:left-2 before:w-0.5 before:bg-[var(--border-subtle)]">
          {filtered.map((item) => {
            const cover = item.photos[0];
            return (
              <div key={item.id} className="relative">
                <span
                  className="absolute top-3 -left-[22px] h-3 w-3 rounded-full border-2 border-[var(--bg-app)]"
                  style={{ background: item.visibility === 'private' ? '#FF7FA3' : '#08C9E8' }}
                />
                <p className="mb-2 text-xs font-bold text-[var(--text-muted)]">
                  {formatDate(item.takenAt)} · {item.authorName}
                </p>
                <Card className="overflow-hidden p-0 transition-colors hover:border-[#08C9E8]/60">
                  <div className="grid grid-cols-1 md:grid-cols-12">
                    <button
                      type="button"
                      onClick={() => setOpenAlbumId(item.id)}
                      className="relative flex h-56 w-full cursor-pointer items-end justify-between bg-cover bg-center p-4 text-left text-white md:col-span-5 md:h-auto md:min-h-[220px]"
                      style={{
                        backgroundImage: cover?.previewUrl ? `url(${cover.previewUrl})` : cover?.fallbackGradient,
                      }}
                    >
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/45 px-3 py-1.5 text-xs font-bold backdrop-blur-sm">
                        <Images className="h-3.5 w-3.5" />
                        {item.photos.length} {locale === 'vi' ? 'ảnh trong Album' : 'photos in Album'}
                      </span>
                    </button>
                    <div className="flex flex-col justify-between gap-4 p-5 md:col-span-7">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setOpenAlbumId(item.id)}
                            className="cursor-pointer text-left text-lg font-extrabold text-[var(--text-primary)] hover:text-[#075BEE] dark:hover:text-[#08C9E8]"
                          >
                            {item.title}
                          </button>
                          <Badge tone={item.visibility === 'shared' ? 'cyan' : 'rose'}>
                            {item.visibility === 'shared' ? <Users className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                            {item.visibility === 'shared' ? t.memories.sharedTag : t.memoriesExtra.privateTag}
                          </Badge>
                        </div>
                        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.caption}</p>

                        {/* Mini thumbnail strip of photos inside this album */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {item.photos.slice(0, 4).map((ph) => (
                            <button
                              key={ph.id}
                              type="button"
                              onClick={() => setOpenAlbumId(item.id)}
                              className="h-12 w-16 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-cover bg-center transition-transform hover:scale-105"
                              style={{
                                backgroundImage: ph.previewUrl ? `url(${ph.previewUrl})` : ph.fallbackGradient,
                              }}
                              title={ph.caption}
                            />
                          ))}
                          <Button variant="soft" size="sm" onClick={() => setOpenAlbumId(item.id)}>
                            {locale === 'vi' ? 'Mở Album →' : 'Open Album →'}
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                        <span>{item.photos.map((p) => p.filename).join(', ')}</span>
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
            );
          })}
        </div>
      ) : (
        /* Desktop 3-column Album Grid */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const cover = item.photos[0];
            return (
              <Card key={item.id} className="overflow-hidden p-0">
                <button
                  type="button"
                  onClick={() => setOpenAlbumId(item.id)}
                  className="flex h-48 w-full cursor-pointer items-end justify-between bg-cover bg-center p-4 text-left text-white"
                  style={{
                    backgroundImage: cover?.previewUrl ? `url(${cover.previewUrl})` : cover?.fallbackGradient,
                  }}
                >
                  <div className="rounded-xl bg-black/40 px-3 py-1.5 backdrop-blur-sm">
                    <h3 className="text-sm font-bold">{item.title}</h3>
                    <p className="text-[11px] opacity-90">
                      {formatDate(item.takenAt)} · {item.photos.length} {locale === 'vi' ? 'ảnh' : 'photos'}
                    </p>
                  </div>
                </button>
                <div className="space-y-3 p-4">
                  <p className="line-clamp-2 text-sm text-[var(--text-secondary)]">{item.caption}</p>
                  <div className="flex items-center justify-between">
                    <Badge tone={item.visibility === 'shared' ? 'cyan' : 'rose'}>
                      {item.visibility === 'shared' ? t.memories.sharedTag : t.memoriesExtra.privateTag}
                    </Badge>
                    <Button variant="ghost" size="sm" onClick={() => setOpenAlbumId(item.id)}>
                      {locale === 'vi' ? 'Mở Album →' : 'Open →'}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
    </CoupleSpaceGate>
  );
}
