'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { getBrowserSupabaseClient } from '@bnus/api';
import { uploadImageToDriveOrFallback } from '@/lib/drive/client';
import {
  getDailyPromptForDate,
  getTodayIsoInTimezone,
  type CuratedFrameStyle,
  type DailyChoice,
  type DailyPromptItem,
  type MicroBurstKind,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

export interface DailyFrameEntry {
  id: string;
  userId: string;
  frameDate?: string;
  imageUrl: string;
  frameStyle: CuratedFrameStyle;
  caption: string;
  category?: string;
  isPinned?: boolean;
  reaction: string | null;
  savedToMemory: boolean;
  createdAt: string;
}

export interface IncomingPulseEvent {
  id: string;
  type: 'hold_pulse' | 'micro_burst';
  kind?: MicroBurstKind;
  senderName: string;
  ts: number;
}

interface RitualsPersistedState {
  promptDate: string;
  myChoice: DailyChoice | null;
  myGuess?: DailyChoice | null;
  partnerAnswered: boolean;
  partnerChoice: DailyChoice | null;
  partnerGuess?: DailyChoice | null;
  myFrame: DailyFrameEntry | null;
  partnerFrame: DailyFrameEntry | null;
  glimBoard?: DailyFrameEntry[];
  completedDates: string[];
  bothCompletedDates?: string[];
  meTouchedToday?: boolean;
  partnerTouchedToday?: boolean;
  touchCountToday: number;
}

function createEmptyRitualsState(todayIso: string): RitualsPersistedState {
  return {
    promptDate: todayIso,
    myChoice: null,
    myGuess: null,
    partnerAnswered: false,
    partnerChoice: null,
    partnerGuess: null,
    myFrame: null,
    partnerFrame: null,
    glimBoard: [],
    completedDates: [],
    bothCompletedDates: [],
    meTouchedToday: false,
    partnerTouchedToday: false,
    touchCountToday: 0,
  };
}

function loadLocalRituals(spaceId: string | null, todayIso: string): RitualsPersistedState {
  if (!spaceId) return createEmptyRitualsState(todayIso);
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(`bnus-rituals-${spaceId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as RitualsPersistedState;
        if (parsed.promptDate === todayIso) return parsed;
        return {
          ...createEmptyRitualsState(todayIso),
          glimBoard: parsed.glimBoard ?? [],
          completedDates: parsed.completedDates ?? [],
          bothCompletedDates: parsed.bothCompletedDates ?? [],
        };
      }
    } catch {
      // ignore invalid cache
    }
  }
  return createEmptyRitualsState(todayIso);
}

interface RitualsContextValue {
  todayIso: string;
  todayPrompt: DailyPromptItem;
  myChoice: DailyChoice | null;
  myGuess: DailyChoice | null;
  partnerAnswered: boolean;
  partnerChoice: DailyChoice | null;
  partnerGuess: DailyChoice | null;
  bothAnswered: boolean;
  matched: boolean | null;
  myFrame: DailyFrameEntry | null;
  partnerFrame: DailyFrameEntry | null;
  glimBoard: DailyFrameEntry[];
  completedDates: string[];
  bothCompletedDates: string[];
  meActiveToday: boolean;
  partnerActiveToday: boolean;
  touchCountToday: number;
  warmGlowActive: boolean;
  recentBursts: IncomingPulseEvent[];
  submitDailyChoice: (choice: DailyChoice, guess?: DailyChoice | null) => Promise<void>;
  uploadTodayFrame: (input: {
    imageUrl: string;
    frameStyle: CuratedFrameStyle;
    caption: string;
    category?: string;
  }) => Promise<void>;
  updateMyFrameStyle: (style: CuratedFrameStyle) => void;
  reactToPartnerFrame: (reaction: string) => void;
  markFrameSavedToMemory: (whose: 'me' | 'partner') => void;
  sendTactilePulse: (durationMs?: number) => void;
  sendMicroBurst: (kind: MicroBurstKind) => void;
}

import { emitOurhomeHearts } from './OurhomeProvider';

function emitCoupleEnergy(xp: number, hunger: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('bnus:couple-energy', { detail: { xp, hunger } }));
}

const RitualsContext = createContext<RitualsContextValue | null>(null);

export function RitualsProvider({ children }: { children: React.ReactNode }) {
  const { mode, coupleSpace, user, partner } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;
  const userId = user?.id ?? null;
  const todayIso = getTodayIsoInTimezone('Asia/Ho_Chi_Minh');
  const [serverPrompt, setServerPrompt] = useState<DailyPromptItem | null>(null);
  const todayPrompt = serverPrompt ?? getDailyPromptForDate(todayIso);

  useEffect(() => {
    let active = true;
    if (typeof fetch !== 'function') return;
    void fetch(`/api/rituals/today-prompt?date=${encodeURIComponent(todayIso)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { ok?: boolean; prompt?: DailyPromptItem } | null) => {
        if (active && data?.ok && data.prompt) {
          setServerPrompt(data.prompt);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [todayIso]);

  const [state, setState] = useState<RitualsPersistedState>(() =>
    loadLocalRituals(activeSpaceId, todayIso)
  );
  const [warmGlowActive, setWarmGlowActive] = useState(false);
  const [recentBursts, setRecentBursts] = useState<IncomingPulseEvent[]>([]);

  const channelRef = useRef<ReturnType<NonNullable<ReturnType<typeof getBrowserSupabaseClient>>['channel']> | null>(
    null
  );
  const comboCountRef = useRef(0);
  const lastTapAtRef = useRef(0);
  const lastComboPushAtRef = useRef(0);
  const lastComboMilestoneRef = useRef(0);

  // Reset / reload when activeSpaceId changes
  useEffect(() => {
    setState(loadLocalRituals(activeSpaceId, todayIso));
  }, [activeSpaceId, todayIso]);

  // Persist to space-scoped localStorage
  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(`bnus-rituals-${activeSpaceId}`, JSON.stringify(state));
      } catch {
        // ignore quota exceeded
      }
    }
  }, [activeSpaceId, state]);

  const triggerVisualPulse = useCallback((evt: IncomingPulseEvent) => {
    setRecentBursts((prev) => [evt, ...prev].slice(0, 8));
    if (evt.type === 'hold_pulse') {
      setWarmGlowActive(true);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate([35, 50, 45]);
        } catch {
          // ignore vibrate unsupported
        }
      }
      setTimeout(() => setWarmGlowActive(false), 1800);
    }
    setTimeout(() => {
      setRecentBursts((prev) => prev.filter((b) => b.id !== evt.id));
    }, 2200);
  }, []);

  const hydrateLiveRituals = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const [promptRes, framesRes, rhythmRes] = await Promise.all([
      client.rpc('get_daily_prompt_state', {
        target_space_id: activeSpaceId,
        target_date: todayIso,
      }),
      client
        .from('daily_frames')
        .select('id, user_id, frame_date, image_url, frame_style, caption, category, is_pinned, reaction, saved_to_memory, created_at')
        .eq('space_id', activeSpaceId)
        .order('created_at', { ascending: false })
        .limit(200),
      client
        .from('space_rhythms')
        .select('rhythm_date, completed_rituals, touch_count, actor_ids')
        .eq('space_id', activeSpaceId)
        .order('rhythm_date', { ascending: false })
        .limit(180),
    ]);

    const promptRow = Array.isArray(promptRes.data) ? promptRes.data[0] : null;
    const allBoardFrames: DailyFrameEntry[] = (framesRes.data ?? []).map((row) => ({
      id: row.id,
      userId: row.user_id,
      frameDate: row.frame_date ? String(row.frame_date) : String(row.created_at ?? '').slice(0, 10),
      imageUrl: row.image_url,
      frameStyle: row.frame_style as CuratedFrameStyle,
      caption: row.caption ?? '',
      category: (row as { category?: string }).category ?? 'Đời thường',
      isPinned: (row as { is_pinned?: boolean }).is_pinned ?? true,
      reaction: row.reaction ?? null,
      savedToMemory: Boolean(row.saved_to_memory),
      createdAt: row.created_at,
    }));
    const myFrameRow = allBoardFrames.find((f) => f.userId === userId && f.frameDate === todayIso) ?? null;
    const partnerFrameRow = allBoardFrames.find((f) => f.userId !== userId && f.frameDate === todayIso) ?? null;
    const completedDates = (rhythmRes.data ?? [])
      .filter((r) => (r.completed_rituals ?? 0) > 0 || (r.touch_count ?? 0) > 0)
      .map((r) => String(r.rhythm_date));
    const bothCompletedDates = (rhythmRes.data ?? [])
      .filter((r) => Array.isArray(r.actor_ids) && r.actor_ids.length >= 2)
      .map((r) => String(r.rhythm_date));
    const todayRhythm = (rhythmRes.data ?? []).find((r) => String(r.rhythm_date) === todayIso);
    const todayActors = Array.isArray(todayRhythm?.actor_ids)
      ? todayRhythm.actor_ids.map(String)
      : [];
    const meTouchedFromDb = todayActors.includes(userId);
    const partnerTouchedFromDb = todayActors.some((id) => id !== userId);

    setState((prev) => ({
      promptDate: todayIso,
      myChoice: (promptRow?.my_choice as DailyChoice | null) ?? prev.myChoice,
      myGuess: (promptRow?.my_guess as DailyChoice | null) ?? prev.myGuess ?? null,
      partnerAnswered: Boolean(promptRow?.partner_answered ?? prev.partnerAnswered),
      partnerChoice: (promptRow?.partner_choice as DailyChoice | null) ?? null,
      partnerGuess: (promptRow?.partner_guess as DailyChoice | null) ?? null,
      myFrame: myFrameRow ?? prev.myFrame,
      partnerFrame: partnerFrameRow ?? null,
      glimBoard: allBoardFrames,
      completedDates: completedDates.length > 0 ? completedDates : prev.completedDates,
      bothCompletedDates:
        bothCompletedDates.length > 0 ? bothCompletedDates : (prev.bothCompletedDates ?? []),
      meTouchedToday: meTouchedFromDb || Boolean(prev.meTouchedToday),
      partnerTouchedToday: partnerTouchedFromDb || Boolean(prev.partnerTouchedToday),
      touchCountToday: todayRhythm?.touch_count ?? prev.touchCountToday,
    }));
  }, [mode, activeSpaceId, userId, todayIso]);

  // Live Supabase hydration + Realtime Broadcast Channel (Zero-DB IOPS for Micro-Burst & Pulse)
  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLiveRituals();

    const channel = client
      .channel(`bnus-space-${activeSpaceId}`)
      .on('broadcast', { event: 'micro_pulse' }, ({ payload }) => {
        if (!payload || payload.senderId === userId) return;
        triggerVisualPulse({
          id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: payload.type === 'hold_pulse' ? 'hold_pulse' : 'micro_burst',
          kind: payload.kind as MicroBurstKind | undefined,
          senderName: String(payload.senderName ?? 'Partner'),
          ts: Date.now(),
        });
        setState((prev) => ({
          ...prev,
          partnerTouchedToday: true,
        }));
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_frames', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLiveRituals();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_answers', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLiveRituals();
        }
      )
      .subscribe();

    channelRef.current = channel;

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void hydrateLiveRituals();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility);
    }

    return () => {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      channelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, userId, hydrateLiveRituals, triggerVisualPulse]);

  const markTodayCompleted = useCallback((prev: RitualsPersistedState): string[] => {
    return prev.completedDates.includes(todayIso)
      ? prev.completedDates
      : [...prev.completedDates, todayIso];
  }, [todayIso]);

  const submitDailyChoice = useCallback(
    async (choice: DailyChoice, guess?: DailyChoice | null) => {
      const bonusBothAnswered = state.partnerAnswered;
      setState((prev) => ({
        ...prev,
        myChoice: choice,
        myGuess: guess ?? prev.myGuess ?? null,
        meTouchedToday: true,
        completedDates: markTodayCompleted(prev),
      }));
      emitCoupleEnergy(bonusBothAnswered ? 35 : 15, bonusBothAnswered ? 22 : 12);
      emitOurhomeHearts('daily_question', bonusBothAnswered ? 50 : 30, 80);

      if (mode === 'live' && activeSpaceId && userId) {
        const client = getBrowserSupabaseClient();
        if (!client) return;
        await client.from('daily_answers').upsert(
          {
            space_id: activeSpaceId,
            prompt_date: todayIso,
            user_id: userId,
            choice,
            guessed_choice: guess ?? null,
          },
          { onConflict: 'space_id,prompt_date,user_id' }
        );
        await client.rpc('increment_space_touch', {
          target_space_id: activeSpaceId,
          target_date: todayIso,
          delta: 1,
        });
        await hydrateLiveRituals();
      }
    },
    [mode, activeSpaceId, userId, todayIso, markTodayCompleted, hydrateLiveRituals, state.partnerAnswered]
  );

  const uploadTodayFrame = useCallback(
    async (input: { imageUrl: string; frameStyle: CuratedFrameStyle; caption: string; category?: string }) => {
      const cleanCategory = input.category?.trim() || 'Đời thường';
      const entry: DailyFrameEntry = {
        id: `fr-${Date.now()}`,
        userId: userId ?? 'me',
        frameDate: todayIso,
        imageUrl: input.imageUrl,
        frameStyle: input.frameStyle,
        caption: input.caption.trim(),
        category: cleanCategory,
        isPinned: true,
        reaction: null,
        savedToMemory: false,
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        myFrame: entry,
        glimBoard: [entry, ...(prev.glimBoard ?? [])],
        meTouchedToday: true,
        completedDates: markTodayCompleted(prev),
      }));
      emitCoupleEnergy(15, 12);
      emitOurhomeHearts('today_frame', 30, 60);

      if (mode === 'live' && activeSpaceId && userId) {
        let finalImageUrl = input.imageUrl;
        if (input.imageUrl.startsWith('data:')) {
          const uploaded = await uploadImageToDriveOrFallback({
            spaceId: activeSpaceId,
            filename: `locket-${todayIso}-${userId.slice(0, 6)}.jpg`,
            dataUrl: input.imageUrl,
            category: 'locket',
          });
          if (uploaded.storedInDrive && uploaded.url) {
            finalImageUrl = uploaded.url;
            setState((prev) => ({
              ...prev,
              myFrame: prev.myFrame ? { ...prev.myFrame, imageUrl: finalImageUrl } : prev.myFrame,
            }));
          }
        }
        const client = getBrowserSupabaseClient();
        if (!client) return;
        await client.from('daily_frames').insert({
          space_id: activeSpaceId,
          frame_date: todayIso,
          user_id: userId,
          image_url: finalImageUrl,
          frame_style: input.frameStyle,
          caption: input.caption.trim(),
          category: cleanCategory,
          is_pinned: true,
          updated_at: new Date().toISOString(),
        });
        await client.rpc('increment_space_touch', {
          target_space_id: activeSpaceId,
          target_date: todayIso,
          delta: 1,
        });
        await hydrateLiveRituals();
      }
    },
    [mode, activeSpaceId, userId, todayIso, markTodayCompleted, hydrateLiveRituals, state.partnerAnswered]
  );

  const updateMyFrameStyle = useCallback(
    (style: CuratedFrameStyle) => {
      setState((prev) =>
        prev.myFrame ? { ...prev, myFrame: { ...prev.myFrame, frameStyle: style } } : prev
      );
      if (mode === 'live' && activeSpaceId && userId) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('daily_frames')
          .update({ frame_style: style, updated_at: new Date().toISOString() })
          .eq('space_id', activeSpaceId)
          .eq('frame_date', todayIso)
          .eq('user_id', userId)
          .then(() => {});
      }
    },
    [mode, activeSpaceId, userId, todayIso]
  );

  const reactToPartnerFrame = useCallback(
    (reaction: string) => {
      setState((prev) =>
        prev.partnerFrame
          ? { ...prev, partnerFrame: { ...prev.partnerFrame, reaction } }
          : prev
      );
      if (mode === 'live' && state.partnerFrame && !state.partnerFrame.id.startsWith('fr-')) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('daily_frames')
          .update({ reaction })
          .eq('id', state.partnerFrame.id)
          .then(() => {});
      }
    },
    [mode, state.partnerFrame]
  );

  const markFrameSavedToMemory = useCallback(
    (whose: 'me' | 'partner') => {
      const target = whose === 'me' ? state.myFrame : state.partnerFrame;
      setState((prev) =>
        whose === 'me' && prev.myFrame
          ? { ...prev, myFrame: { ...prev.myFrame, savedToMemory: true } }
          : whose === 'partner' && prev.partnerFrame
            ? { ...prev, partnerFrame: { ...prev.partnerFrame, savedToMemory: true } }
            : prev
      );
      if (mode === 'live' && target && !target.id.startsWith('fr-')) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('daily_frames')
          .update({ saved_to_memory: true })
          .eq('id', target.id)
          .then(() => {});
      }
    },
    [mode, state.myFrame, state.partnerFrame]
  );

  const sendTactilePulse = useCallback(() => {
    const evt: IncomingPulseEvent = {
      id: `local-${Date.now()}`,
      type: 'hold_pulse',
      senderName: user?.displayName ?? 'You',
      ts: Date.now(),
    };
    triggerVisualPulse(evt);
    emitCoupleEnergy(5, 4);
    emitOurhomeHearts('pulse', 5, 25);
    setState((prev) => ({
      ...prev,
      meTouchedToday: true,
      touchCountToday: prev.touchCountToday + 1,
      completedDates: markTodayCompleted(prev),
    }));

    if (mode === 'live' && activeSpaceId && userId) {
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'micro_pulse',
        payload: {
          type: 'hold_pulse',
          senderId: userId,
          senderName: user?.displayName ?? 'Partner',
        },
      });
      const client = getBrowserSupabaseClient();
      void client
        ?.rpc('increment_space_touch', {
          target_space_id: activeSpaceId,
          target_date: todayIso,
          delta: 1,
        })
        .then(() => {});

      // Heart combo push milestone (10, 20, 50) with 5-minute anti-spam cooldown
      const nowMs = Date.now();
      if (nowMs - lastTapAtRef.current > 15_000) {
        comboCountRef.current = 0;
        lastComboMilestoneRef.current = 0;
      }
      lastTapAtRef.current = nowMs;
      comboCountRef.current += 1;
      const count = comboCountRef.current;
      const milestone = count >= 50 ? 50 : count >= 20 ? 20 : count >= 10 ? 10 : 0;
      const cooldownOk = nowMs - lastComboPushAtRef.current >= 5 * 60 * 1000;
      if (
        milestone > 0 &&
        partner?.id &&
        (milestone > lastComboMilestoneRef.current || cooldownOk) &&
        (count === 10 || count === 20 || count === 50)
      ) {
        lastComboPushAtRef.current = nowMs;
        lastComboMilestoneRef.current = milestone;
        void client?.auth.getSession().then(({ data }) => {
          const accessToken = data.session?.access_token;
          if (!accessToken) return;
          void fetch('/api/notifications/heart-combo', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              spaceId: activeSpaceId,
              recipientId: partner.id,
              senderName: user?.displayName ?? 'Người ấy',
              recipientName: partner.displayName,
              milestone,
            }),
          }).catch(() => {});
        });
      }
    }
  }, [mode, activeSpaceId, userId, user?.displayName, partner?.id, partner?.displayName, todayIso, triggerVisualPulse, markTodayCompleted]);

  const sendMicroBurst = useCallback(
    (kind: MicroBurstKind) => {
      const evt: IncomingPulseEvent = {
        id: `burst-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        type: 'micro_burst',
        kind,
        senderName: user?.displayName ?? 'You',
        ts: Date.now(),
      };
      triggerVisualPulse(evt);
      emitCoupleEnergy(5, 4);
      emitOurhomeHearts('pulse', 5, 25);
      setState((prev) => ({
        ...prev,
        meTouchedToday: true,
        touchCountToday: prev.touchCountToday + 1,
        completedDates: markTodayCompleted(prev),
      }));

      if (mode === 'live' && activeSpaceId && userId) {
        void channelRef.current?.send({
          type: 'broadcast',
          event: 'micro_pulse',
          payload: {
            type: 'micro_burst',
            kind,
            senderId: userId,
            senderName: user?.displayName ?? 'Partner',
          },
        });
        const client = getBrowserSupabaseClient();
        void client
          ?.rpc('increment_space_touch', {
            target_space_id: activeSpaceId,
            target_date: todayIso,
            delta: 1,
          })
          .then(() => {});
      }
    },
    [mode, activeSpaceId, userId, user?.displayName, todayIso, triggerVisualPulse, markTodayCompleted]
  );

  const bothAnswered = Boolean(state.myChoice && state.partnerAnswered && state.partnerChoice);
  const matched = bothAnswered ? state.myChoice === state.partnerChoice : null;
  const meActiveToday = Boolean(state.meTouchedToday || state.myChoice || state.myFrame);
  const partnerActiveToday = Boolean(
    state.partnerTouchedToday || state.partnerAnswered || state.partnerFrame
  );

  return (
    <RitualsContext.Provider
      value={{
        todayIso,
        todayPrompt,
        myChoice: state.myChoice,
        myGuess: state.myGuess ?? null,
        partnerAnswered: state.partnerAnswered,
        partnerChoice: bothAnswered ? state.partnerChoice : null,
        partnerGuess: bothAnswered ? (state.partnerGuess ?? null) : null,
        bothAnswered,
        matched,
        myFrame: state.myFrame,
        partnerFrame: state.partnerFrame,
        glimBoard: state.glimBoard ?? [],
        completedDates: state.completedDates,
        bothCompletedDates: state.bothCompletedDates ?? [],
        meActiveToday,
        partnerActiveToday,
        touchCountToday: state.touchCountToday,
        warmGlowActive,
        recentBursts,
        submitDailyChoice,
        uploadTodayFrame,
        updateMyFrameStyle,
        reactToPartnerFrame,
        markFrameSavedToMemory,
        sendTactilePulse,
        sendMicroBurst,
      }}
    >
      {children}
    </RitualsContext.Provider>
  );
}

export function useRituals(): RitualsContextValue {
  const ctx = useContext(RitualsContext);
  if (!ctx) throw new Error('useRituals must be used within RitualsProvider');
  return ctx;
}
