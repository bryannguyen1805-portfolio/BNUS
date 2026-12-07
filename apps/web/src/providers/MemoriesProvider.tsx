'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isGoogleDriveConfigured, validateImageBatch, type UploadFileDescriptor } from '@bnus/storage-adapter';
import { useAuth } from '@/providers/AuthProvider';
import { getBrowserSupabaseClient } from '@bnus/api';
import { uploadImageToDriveOrFallback } from '@/lib/drive/client';

const DEMO_SPACE_ID = 'spc-bryan-krystal';

export interface AlbumPhoto {
  id: string;
  filename: string;
  caption: string;
  takenAt: string; // YYYY-MM-DD HH:mm
  sizeLabel: string;
  authorId: string;
  authorName: string;
  previewUrl?: string;
  fallbackGradient: string;
}

export interface MemoryRecord {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  caption: string;
  takenAt: string; // YYYY-MM-DD
  visibility: 'shared' | 'private';
  photos: AlbumPhoto[];
}

const INITIAL_MEMORIES: MemoryRecord[] = [
  {
    id: 'mem-1',
    authorId: 'usr-bryan',
    authorName: 'Quang Trí (Bryan)',
    title: 'Chuyến đi Đà Lạt cuối thu',
    caption: '3 ngày 2 đêm săn mây, uống cacao nóng và đi dạo hồ Xuân Hương.',
    takenAt: '2026-12-02',
    visibility: 'shared',
    photos: [
      {
        id: 'ph-101',
        filename: 'IMG_8842.HEIC',
        caption: '6h sáng uống cacao nóng nhìn sương mù phủ kín đồi thông',
        takenAt: '2026-12-02 06:15',
        sizeLabel: '2.8 MB · Original',
        authorId: 'usr-bryan',
        authorName: 'Quang Trí (Bryan)',
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 58%, #FF7FA3 100%)',
      },
      {
        id: 'ph-102',
        filename: 'IMG_8845.JPG',
        caption: 'Bánh căn nóng giòn ở dốc Nhà Làng',
        takenAt: '2026-12-02 09:30',
        sizeLabel: '2.6 MB · Original',
        authorId: 'usr-krystal',
        authorName: 'Minh Thư (Krystal)',
        fallbackGradient: 'linear-gradient(135deg, #FF7FA3 0%, #F59E0B 60%, #075BEE 100%)',
      },
      {
        id: 'ph-103',
        filename: 'IMG_8861.JPG',
        caption: 'Hoàng hôn Cầu Đất siêu trong xanh',
        takenAt: '2026-12-02 17:20',
        sizeLabel: '3.1 MB · Original',
        authorId: 'usr-bryan',
        authorName: 'Quang Trí (Bryan)',
        fallbackGradient: 'linear-gradient(135deg, #075BEE 0%, #08C9E8 55%, #10B981 100%)',
      },
    ],
  },
  {
    id: 'mem-2',
    authorId: 'usr-krystal',
    authorName: 'Minh Thư (Krystal)',
    title: 'Date tối Quận 7 — Hồ Bán Nguyệt',
    caption: "Đi dạo gió mát quanh hồ rồi ghé Pizza 4P's Phú Mỹ Hưng ăn Burrata.",
    takenAt: '2026-11-24',
    visibility: 'shared',
    photos: [
      {
        id: 'ph-201',
        filename: 'IMG_7910.JPG',
        caption: 'Cầu Ánh Sao lên đèn buổi tối',
        takenAt: '2026-11-24 19:10',
        sizeLabel: '3.2 MB · Original',
        authorId: 'usr-krystal',
        authorName: 'Minh Thư (Krystal)',
        fallbackGradient: 'linear-gradient(135deg, #152C49 0%, #075BEE 55%, #08C9E8 100%)',
      },
      {
        id: 'ph-202',
        filename: 'IMG_7918.JPG',
        caption: "Burrata Parma Ham chân ái ở Pizza 4P's",
        takenAt: '2026-11-24 20:05',
        sizeLabel: '2.9 MB · Original',
        authorId: 'usr-bryan',
        authorName: 'Quang Trí (Bryan)',
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #FF7FA3 65%, #152C49 100%)',
      },
    ],
  },
  {
    id: 'mem-3',
    authorId: 'usr-krystal',
    authorName: 'Minh Thư (Krystal)',
    title: 'Food tour Quận 5 — Chè Hà Ký',
    caption: 'Ăn dimsum no căng bụng vẫn rủ nhau ghé thêm chè hột gà trà!',
    takenAt: '2026-11-15',
    visibility: 'shared',
    photos: [
      {
        id: 'ph-301',
        filename: 'IMG_7502.JPG',
        caption: 'Chè hột gà trà & quy linh cao Quận 5',
        takenAt: '2026-11-15 20:40',
        sizeLabel: '2.9 MB · Original',
        authorId: 'usr-krystal',
        authorName: 'Minh Thư (Krystal)',
        fallbackGradient: 'linear-gradient(135deg, #FF7FA3 0%, #075BEE 65%, #08C9E8 100%)',
      },
    ],
  },
  {
    id: 'mem-4',
    authorId: 'usr-bryan',
    authorName: 'Quang Trí (Bryan)',
    title: 'Ghi chú quà bất ngờ kỷ niệm 5 năm',
    caption: 'Ý tưởng đặt chuyến đi Phú Quốc và làm album ảnh in giấy (chỉ mình mình thấy).',
    takenAt: '2026-12-04',
    visibility: 'private',
    photos: [
      {
        id: 'ph-401',
        filename: 'plan_note.png',
        caption: 'Checklist kế hoạch bí mật',
        takenAt: '2026-12-04 22:00',
        sizeLabel: '1.1 MB · Original',
        authorId: 'usr-bryan',
        authorName: 'Quang Trí (Bryan)',
        fallbackGradient: 'linear-gradient(135deg, #0B2E50 0%, #152C49 60%, #08C9E8 100%)',
      },
    ],
  },
];

interface MemoriesContextValue {
  driveMode: 'live' | 'sandbox';
  driveConnected: boolean;
  toggleDriveConnection: () => void;
  memories: MemoryRecord[];
  addMemory: (input: {
    title: string;
    caption: string;
    takenAt: string;
    visibility: 'shared' | 'private';
    files: UploadFileDescriptor[];
    previewUrls?: (string | undefined)[];
    simulateNetworkError?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  addPhotosToAlbum: (input: {
    albumId: string;
    caption: string;
    files: UploadFileDescriptor[];
    previewUrls?: (string | undefined)[];
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteMemory: (id: string, currentUserId: string) => boolean;
}

const MemoriesContext = createContext<MemoriesContextValue | null>(null);

function loadSpaceMemories(spaceId: string | null): MemoryRecord[] {
  if (!spaceId) return [];
  const key = `bnus-memories-${spaceId}`;
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as MemoryRecord[];
    } catch {
      // ignore invalid local cache
    }
  }
  return spaceId === DEMO_SPACE_ID ? INITIAL_MEMORIES : [];
}

export function MemoriesProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isRouteActive = Boolean(pathname?.startsWith('/memories') || pathname?.startsWith('/days'));
  const { mode, coupleSpace, user, partner } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;
  const driveMode: 'live' | 'sandbox' = isGoogleDriveConfigured() ? 'live' : 'sandbox';
  const [driveConnected, setDriveConnected] = useState(true);
  const [memories, setMemories] = useState<MemoryRecord[]>(() => loadSpaceMemories(activeSpaceId));

  useEffect(() => {
    setMemories(loadSpaceMemories(activeSpaceId));
  }, [activeSpaceId]);

  const hydrateLive = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !user) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const { data: memRows } = await client
      .from('memories')
      .select('id, space_id, author_id, title, caption, taken_at, visibility, created_at')
      .eq('space_id', activeSpaceId)
      .order('taken_at', { ascending: false });

    const rows = memRows ?? [];
    if (rows.length === 0) {
      setMemories([]);
      return;
    }

    const memIds = rows.map((r) => r.id);
    const { data: mediaRows } = await client
      .from('memory_media')
      .select('id, memory_id, drive_file_id, original_filename, size_bytes, sort_order, created_at')
      .in('memory_id', memIds)
      .order('sort_order', { ascending: true });

    const mediaByMem = new Map<string, AlbumPhoto[]>();
    for (const m of mediaRows ?? []) {
      const parent = rows.find((r) => r.id === m.memory_id);
      const authorId = parent?.author_id ?? user.id;
      const authorName =
        authorId === user.id ? user.displayName : partner?.displayName ?? 'Partner';
      const isUrl =
        typeof m.drive_file_id === 'string' &&
        (m.drive_file_id.startsWith('data:') ||
          m.drive_file_id.startsWith('http') ||
          m.drive_file_id.startsWith('/api/drive/image/'));
      const resolvedUrl = isUrl
        ? m.drive_file_id
        : typeof m.drive_file_id === 'string' &&
            m.drive_file_id.length > 0 &&
            !m.drive_file_id.startsWith('local-')
          ? `/api/drive/image/${encodeURIComponent(m.drive_file_id)}?spaceId=${encodeURIComponent(activeSpaceId)}`
          : undefined;
      const photo: AlbumPhoto = {
        id: m.id,
        filename: m.original_filename,
        caption: parent?.caption ?? m.original_filename,
        takenAt: (parent?.taken_at ?? '').slice(0, 10),
        sizeLabel: `${(Number(m.size_bytes ?? 0) / (1024 * 1024)).toFixed(1)} MB · Original`,
        authorId,
        authorName,
        previewUrl: resolvedUrl,
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 55%, #FF7FA3 100%)',
      };
      const list = mediaByMem.get(m.memory_id) ?? [];
      list.push(photo);
      mediaByMem.set(m.memory_id, list);
    }

    const mapped: MemoryRecord[] = rows.map((r) => ({
      id: r.id,
      authorId: r.author_id,
      authorName: r.author_id === user.id ? user.displayName : partner?.displayName ?? 'Partner',
      title: r.title,
      caption: r.caption,
      takenAt: r.taken_at,
      visibility: r.visibility === 'private' ? 'private' : 'shared',
      photos: mediaByMem.get(r.id) ?? [],
    }));
    setMemories(mapped);
  }, [mode, activeSpaceId, user, partner]);

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !user || !isRouteActive) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLive();

    const channel = client
      .channel(`bnus-memories-${activeSpaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memories', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memory_media' },
        () => {
          void hydrateLive();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, user, hydrateLive]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(`bnus-memories-${activeSpaceId}`, JSON.stringify(memories));
      } catch {
        // ignore localStorage quota exceeded in sandbox mode
      }
    }
  }, [activeSpaceId, memories]);

  const toggleDriveConnection = useCallback(() => {
    setDriveConnected((prev) => !prev);
  }, []);

  const addMemory = useCallback(
    async (input: {
      title: string;
      caption: string;
      takenAt: string;
      visibility: 'shared' | 'private';
      files: UploadFileDescriptor[];
      previewUrls?: (string | undefined)[];
      simulateNetworkError?: boolean;
    }) => {
      if (!driveConnected) return { ok: false, error: 'drive_disconnected' };
      const filesToValidate =
        input.files.length > 0
          ? input.files
          : [{ name: 'original_memory.jpg', type: 'image/jpeg', size: 2_400_000 }];
      const validation = validateImageBatch(filesToValidate);
      if (!validation.valid) {
        return { ok: false, error: validation.reason };
      }
      if (input.simulateNetworkError) {
        return { ok: false, error: 'network_error' };
      }

      const authorId = user?.id ?? 'usr-bryan';
      const authorName = user?.displayName ?? 'Quang Trí (Bryan)';
      const memoryId =
        mode === 'live' && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `mem-${Date.now()}`;

      const photos: AlbumPhoto[] = filesToValidate.map((f, idx) => ({
        id:
          mode === 'live' && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `ph-${Date.now()}-${idx}`,
        filename: f.name,
        caption: input.caption.trim() || f.name,
        takenAt: `${input.takenAt} ${String(9 + idx).padStart(2, '0')}:00`,
        sizeLabel: `${(f.size / (1024 * 1024)).toFixed(1)} MB · Original`,
        authorId,
        authorName,
        previewUrl: input.previewUrls?.[idx],
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 55%, #FF7FA3 100%)',
      }));

      const newRecord: MemoryRecord = {
        id: memoryId,
        authorId,
        authorName,
        title: input.title.trim(),
        caption: input.caption.trim(),
        takenAt: input.takenAt,
        visibility: input.visibility,
        photos,
      };

      setMemories((prev) => [newRecord, ...prev]);

      if (mode === 'live' && activeSpaceId && user) {
        const isBoothStrip = newRecord.title.startsWith('Together Booth');
        const uploadedPhotos = await Promise.all(
          photos.map(async (p) => {
            if (p.previewUrl && p.previewUrl.startsWith('data:')) {
              const up = await uploadImageToDriveOrFallback({
                spaceId: activeSpaceId,
                filename: p.filename,
                dataUrl: p.previewUrl,
                category: isBoothStrip ? 'booth' : 'memory',
                albumTitle: isBoothStrip ? undefined : newRecord.title,
              });
              return { ...p, fileIdOrUrl: up.fileId ?? up.url ?? `local-${p.id}`, previewUrl: up.url ?? p.previewUrl };
            }
            return { ...p, fileIdOrUrl: p.previewUrl ?? `local-${p.id}` };
          })
        );

        const client = getBrowserSupabaseClient();
        if (client) {
          const { error: memErr } = await client.from('memories').insert({
            id: memoryId,
            space_id: activeSpaceId,
            author_id: user.id,
            title: newRecord.title,
            caption: newRecord.caption,
            taken_at: newRecord.takenAt,
            visibility: newRecord.visibility,
          });
          if (!memErr && uploadedPhotos.length > 0) {
            await client.from('memory_media').insert(
              uploadedPhotos.map((p, idx) => ({
                id: p.id,
                memory_id: memoryId,
                storage_provider: 'google_drive',
                drive_file_id: p.fileIdOrUrl,
                original_filename: p.filename,
                mime_type: filesToValidate[idx]?.type || 'image/jpeg',
                size_bytes: filesToValidate[idx]?.size || 0,
                preserved_original: true,
                sort_order: idx,
              }))
            );
          }
        }
      }

      return { ok: true };
    },
    [driveConnected, mode, activeSpaceId, user, memories]
  );

  const addPhotosToAlbum = useCallback(
    async (input: {
      albumId: string;
      caption: string;
      files: UploadFileDescriptor[];
      previewUrls?: (string | undefined)[];
    }) => {
      if (!driveConnected) return { ok: false, error: 'drive_disconnected' };
      const filesToValidate =
        input.files.length > 0
          ? input.files
          : [{ name: `IMG_${Date.now().toString().slice(-4)}.JPG`, type: 'image/jpeg', size: 2_600_000 }];
      const validation = validateImageBatch(filesToValidate);
      if (!validation.valid) return { ok: false, error: validation.reason };

      const authorId = user?.id ?? 'usr-bryan';
      const authorName = user?.displayName ?? 'Quang Trí (Bryan)';
      const nowIso = new Date().toISOString().slice(0, 16).replace('T', ' ');
      const newPhotos: AlbumPhoto[] = filesToValidate.map((f, idx) => ({
        id:
          mode === 'live' && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `ph-${Date.now()}-${idx}`,
        filename: f.name,
        caption: input.caption.trim() || f.name,
        takenAt: nowIso,
        sizeLabel: `${(f.size / (1024 * 1024)).toFixed(1)} MB · Original`,
        authorId,
        authorName,
        previewUrl: input.previewUrls?.[idx],
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 60%, #FF7FA3 100%)',
      }));

      setMemories((prev) =>
        prev.map((m) =>
          m.id === input.albumId ? { ...m, photos: [...m.photos, ...newPhotos] } : m
        )
      );

      if (mode === 'live' && activeSpaceId && user) {
        const targetAlbum = memories.find((m) => m.id === input.albumId);
        const uploadedPhotos = await Promise.all(
          newPhotos.map(async (p) => {
            if (p.previewUrl && p.previewUrl.startsWith('data:')) {
              const up = await uploadImageToDriveOrFallback({
                spaceId: activeSpaceId,
                filename: p.filename,
                dataUrl: p.previewUrl,
                category: 'memory',
                albumTitle: targetAlbum?.title,
              });
              return { ...p, fileIdOrUrl: up.fileId ?? up.url ?? `local-${p.id}` };
            }
            return { ...p, fileIdOrUrl: p.previewUrl ?? `local-${p.id}` };
          })
        );
        const client = getBrowserSupabaseClient();
        await client?.from('memory_media').insert(
          uploadedPhotos.map((p, idx) => ({
            id: p.id,
            memory_id: input.albumId,
            storage_provider: 'google_drive',
            drive_file_id: p.fileIdOrUrl,
            original_filename: p.filename,
            mime_type: filesToValidate[idx]?.type || 'image/jpeg',
            size_bytes: filesToValidate[idx]?.size || 0,
            preserved_original: true,
            sort_order: idx,
          }))
        );
      }

      return { ok: true };
    },
    [driveConnected, mode, activeSpaceId, user, memories]
  );

  const deleteMemory = useCallback(
    (id: string, currentUserId: string) => {
      let deleted = false;
      setMemories((prev) =>
        prev.filter((m) => {
          if (m.id === id && m.authorId === currentUserId) {
            deleted = true;
            return false;
          }
          return true;
        })
      );
      if (deleted && mode === 'live') {
        const client = getBrowserSupabaseClient();
        void client?.from('memories').delete().eq('id', id).then(() => {});
      }
      return deleted;
    },
    [mode]
  );

  return (
    <MemoriesContext.Provider
      value={{
        driveMode,
        driveConnected,
        toggleDriveConnection,
        memories,
        addMemory,
        addPhotosToAlbum,
        deleteMemory,
      }}
    >
      {children}
    </MemoriesContext.Provider>
  );
}

export function useMemories(): MemoriesContextValue {
  const ctx = useContext(MemoriesContext);
  if (!ctx) throw new Error('useMemories must be used within MemoriesProvider');
  return ctx;
}
