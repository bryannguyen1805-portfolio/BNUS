'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Mic, Music2, Square, Trash2, Volume2 } from 'lucide-react';
import { getBrowserSupabaseClient } from '@bnus/api';

export const MUSIC_MOOD_PRESETS = [
  {
    id: 'lofi_rain',
    title: 'Lo-fi ngày mưa',
    url: 'https://open.spotify.com/search/lofi%20rainy%20night',
  },
  {
    id: 'acoustic_love',
    title: 'Acoustic hoàng hôn',
    url: 'https://open.spotify.com/search/acoustic%20love%20songs',
  },
  {
    id: 'piano_warm',
    title: 'Piano dịu êm',
    url: 'https://open.spotify.com/search/warm%20piano%20ballad',
  },
] as const;

export function DriveAudioPlayer({
  src,
  durationSec,
}: {
  src: string;
  durationSec?: number | null;
}) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() =>
    src.startsWith('data:') || src.startsWith('blob:') ? src : null
  );
  const [loading, setLoading] = useState(() => src.startsWith('/api/drive/image/'));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src.startsWith('/api/drive/image/')) {
      setResolvedUrl(src);
      setLoading(false);
      return;
    }

    let active = true;
    let createdObjUrl: string | null = null;

    async function loadAudio() {
      try {
        const client = getBrowserSupabaseClient();
        const sessionRes = client ? await client.auth.getSession() : null;
        const token = sessionRes?.data.session?.access_token;
        const res = await fetch(src, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok) throw new Error('Audio fetch failed');
        const blob = await res.blob();
        createdObjUrl = URL.createObjectURL(blob);
        if (active) {
          setResolvedUrl(createdObjUrl);
          setLoading(false);
        }
      } catch {
        if (active) {
          setFailed(true);
          setLoading(false);
        }
      }
    }

    void loadAudio();
    return () => {
      active = false;
      if (createdObjUrl) URL.revokeObjectURL(createdObjUrl);
    };
  }, [src]);

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-current/15 bg-white/60 p-3 dark:bg-black/25">
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="inline-flex items-center gap-1.5">
          <Volume2 className="h-3.5 w-3.5" />
          Lời nhắn thoại
        </span>
        {typeof durationSec === 'number' && durationSec > 0 && (
          <span className="opacity-70">{durationSec}s</span>
        )}
      </div>
      {loading ? (
        <p className="text-[11px] opacity-70">Đang tải lời nhắn...</p>
      ) : failed || !resolvedUrl ? (
        <p className="text-[11px] text-rose-500">Chưa mở được đoạn ghi âm này.</p>
      ) : (
        <audio controls preload="metadata" src={resolvedUrl} className="h-9 w-full" />
      )}
    </div>
  );
}

export function VoiceRecorderControl({
  locale,
  recordedFile,
  recordedDuration,
  onRecorded,
  onClear,
}: {
  locale: 'vi' | 'en';
  recordedFile: File | null;
  recordedDuration: number;
  onRecorded: (file: File, durationSec: number, previewUrl: string) => void;
  onClear: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function startRecording() {
    setError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError(
        locale === 'vi'
          ? 'Trình duyệt này chưa hỗ trợ ghi âm trực tiếp.'
          : 'Voice recording is not supported in this browser.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsed(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const duration = Math.min(60, Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = mimeType.includes('mp4') ? 'm4a' : 'webm';
        const file = new File([blob], `bnus-voice-${Date.now()}.${ext}`, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setRecording(false);
        onRecorded(file, duration, url);
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);

      timerRef.current = setInterval(() => {
        const sec = Math.round((Date.now() - startedAtRef.current) / 1000);
        setElapsed(sec);
        if (sec >= 60 && recorder.state === 'recording') {
          recorder.stop();
        }
      }, 400);
    } catch {
      setError(
        locale === 'vi'
          ? 'Cho phép micro để ghi âm nhé.'
          : 'Please allow microphone access to record a Voice Note.'
      );
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }

  if (recordedFile && previewUrl) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Volume2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <audio controls src={previewUrl} className="h-8 max-w-[220px] flex-1" />
          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            {recordedDuration}s
          </span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
            onClear();
          }}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {locale === 'vi' ? 'Xóa' : 'Remove'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-bold text-[var(--text-secondary)] transition hover:border-[#08C9E8]"
          >
            <Mic className="h-3.5 w-3.5 shrink-0 text-rose-500" />
            <span className="truncate">{locale === 'vi' ? 'Ghi âm' : 'Voice'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-2.5 py-2 text-xs font-bold text-white shadow-xs"
          >
            <Square className="h-3 w-3 shrink-0 fill-current" />
            <span className="truncate">{locale === 'vi' ? `Dừng (${elapsed}s)` : `Stop (${elapsed}s)`}</span>
          </button>
        )}
      </div>
      {error && <p className="text-[11px] text-rose-500">{error}</p>}
    </div>
  );
}

function formatMusicLabel(url: string, title?: string | null): string {
  const cleanTitle = title?.trim();
  if (cleanTitle) return cleanTitle;
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    if (host.includes('youtube.com') || host.includes('youtu.be')) return 'Nghe nhạc · YouTube';
    if (host.includes('spotify.com')) return 'Nghe nhạc · Spotify';
    if (host.includes('apple.com')) return 'Nghe nhạc · Apple Music';
    if (host.includes('soundcloud.com')) return 'Nghe nhạc · SoundCloud';
  } catch {
    // ignore invalid URL
  }
  return 'Nghe nhạc đính kèm';
}

export function MusicAttachmentCard({
  url,
  title,
}: {
  url: string;
  title?: string | null;
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full border border-[#D4B475]/50 bg-[#F3ECE0]/85 px-4 py-2 text-xs font-semibold text-[#1E293B] shadow-2xs transition hover:bg-[#EFE6D5]"
    >
      <Music2 className="h-3.5 w-3.5 shrink-0 text-[#9A7B3E]" />
      <span className="truncate">{formatMusicLabel(url, title)}</span>
      <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
    </a>
  );
}
