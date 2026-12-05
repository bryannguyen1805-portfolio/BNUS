'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isGoogleDriveConfigured, validateImageBatch, type UploadFileDescriptor } from '@bnus/storage-adapter';

const STORAGE_KEY = 'bnus-memories-v1';

export interface MemoryRecord {
  id: string;
  authorId: 'usr-bryan' | 'usr-krystal';
  authorName: string;
  title: string;
  caption: string;
  takenAt: string; // YYYY-MM-DD
  visibility: 'shared' | 'private';
  originalFilenames: string[];
  totalSizeLabel: string;
  previewUrl?: string;
  fallbackGradient: string;
}

const INITIAL_MEMORIES: MemoryRecord[] = [
  {
    id: 'mem-1',
    authorId: 'usr-bryan',
    authorName: 'Quang Trí (Bryan)',
    title: 'Chuyến đi Đà Lạt cuối thu',
    caption: 'Uống cacao nóng lúc 6h sáng nhìn sương mù phủ kín đồi thông.',
    takenAt: '2026-12-02',
    visibility: 'shared',
    originalFilenames: ['IMG_8842.HEIC', 'IMG_8845.JPG'],
    totalSizeLabel: '5.4 MB · Original',
    fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 58%, #FF7FA3 100%)',
  },
  {
    id: 'mem-2',
    authorId: 'usr-krystal',
    authorName: 'Minh Thư (Krystal)',
    title: 'Date tối Quận 7 — Hồ Bán Nguyệt',
    caption: "Đi dạo gió mát quanh hồ rồi ghé Pizza 4P's Phú Mỹ Hưng ăn Burrata.",
    takenAt: '2026-11-24',
    visibility: 'shared',
    originalFilenames: ['IMG_7910.JPG'],
    totalSizeLabel: '3.2 MB · Original',
    fallbackGradient: 'linear-gradient(135deg, #152C49 0%, #075BEE 55%, #08C9E8 100%)',
  },
  {
    id: 'mem-3',
    authorId: 'usr-krystal',
    authorName: 'Minh Thư (Krystal)',
    title: 'Food tour Quận 5 — Chè Hà Ký',
    caption: 'Ăn dimsum no căng bụng vẫn rủ nhau ghé thêm chè hột gà trà!',
    takenAt: '2026-11-15',
    visibility: 'shared',
    originalFilenames: ['IMG_7502.JPG'],
    totalSizeLabel: '2.9 MB · Original',
    fallbackGradient: 'linear-gradient(135deg, #FF7FA3 0%, #075BEE 65%, #08C9E8 100%)',
  },
  {
    id: 'mem-4',
    authorId: 'usr-bryan',
    authorName: 'Quang Trí (Bryan)',
    title: 'Ghi chú quà bất ngờ kỷ niệm 5 năm',
    caption: 'Ý tưởng đặt chuyến đi Phú Quốc và làm album ảnh in giấy (chỉ mình mình thấy).',
    takenAt: '2026-12-04',
    visibility: 'private',
    originalFilenames: ['plan_note.png'],
    totalSizeLabel: '1.1 MB · Original',
    fallbackGradient: 'linear-gradient(135deg, #0B2E50 0%, #152C49 60%, #08C9E8 100%)',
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
    previewUrl?: string;
    simulateNetworkError?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteMemory: (id: string, currentUserId: string) => boolean;
}

const MemoriesContext = createContext<MemoriesContextValue | null>(null);

export function MemoriesProvider({ children }: { children: React.ReactNode }) {
  const driveMode: 'live' | 'sandbox' = isGoogleDriveConfigured() ? 'live' : 'sandbox';
  const [driveConnected, setDriveConnected] = useState(true);
  const [memories, setMemories] = useState<MemoryRecord[]>(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as MemoryRecord[];
      } catch {
        // ignore invalid local cache
      }
    }
    return INITIAL_MEMORIES;
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
      } catch {
        // gracefully handle localStorage quota exceeded in sandbox mode
      }
    }
  }, [memories]);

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
      previewUrl?: string;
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

      const totalBytes = filesToValidate.reduce((acc, f) => acc + f.size, 0);
      const sizeMb = (totalBytes / (1024 * 1024)).toFixed(1);

      const newRecord: MemoryRecord = {
        id: `mem-${Date.now()}`,
        authorId: 'usr-bryan',
        authorName: 'Quang Trí (Bryan)',
        title: input.title.trim(),
        caption: input.caption.trim(),
        takenAt: input.takenAt,
        visibility: input.visibility,
        originalFilenames: filesToValidate.map((f) => f.name),
        totalSizeLabel: `${sizeMb} MB · Original`,
        previewUrl: input.previewUrl,
        fallbackGradient: 'linear-gradient(135deg, #08C9E8 0%, #075BEE 55%, #FF7FA3 100%)',
      };

      setMemories((prev) => [newRecord, ...prev]);
      return { ok: true };
    },
    [driveConnected]
  );

  const deleteMemory = useCallback((id: string, currentUserId: string) => {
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
    return deleted;
  }, []);

  return (
    <MemoriesContext.Provider
      value={{
        driveMode,
        driveConnected,
        toggleDriveConnection,
        memories,
        addMemory,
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
