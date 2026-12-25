'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getBrowserSupabaseClient } from '@bnus/api';
import type {
  LetterKind,
  LetterMode,
  LetterPaperStyle,
  LetterSealStyle,
  LetterStampCode,
  PetAccessoryId,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';
import { emitOurhomeHearts } from './OurhomeProvider';

export interface LoveLetterItem {
  id: string;
  spaceId: string;
  senderId: string;
  title: string;
  bodyText: string | null;
  mode: LetterMode;
  letterKind?: LetterKind;
  paperStyle?: LetterPaperStyle;
  sealStyle?: LetterSealStyle;
  stampCode?: LetterStampCode;
  isPinned?: boolean;
  photoUrl?: string | null;
  photoCaption?: string | null;
  voiceUrl?: string | null;
  voiceDurationSec?: number | null;
  musicUrl?: string | null;
  musicTitle?: string | null;
  unlockAt: string | null;
  openWhenPrompt: string | null;
  openedAt: string | null;
  isLocked: boolean;
  createdAt: string;
}

export interface LoveLetterReply {
  id: string;
  letterId: string;
  spaceId: string;
  senderId: string;
  bodyText: string;
  reactionEmoji: string | null;
  createdAt: string;
}

export interface CompanionPetState {
  name: string;
  xp: number;
  hunger: number;
  accessory: PetAccessoryId;
  lastFedAt: string | null;
}

interface Phase09Persisted {
  letters: LoveLetterItem[];
  replies?: Record<string, LoveLetterReply[]>;
  pet: CompanionPetState;
}

const DEFAULT_PET: CompanionPetState = {
  name: 'Mochi',
  xp: 35,
  hunger: 80,
  accessory: 'scarf_cyan',
  lastFedAt: null,
};

function loadLocalPhase09(spaceId: string | null): Phase09Persisted {
  if (!spaceId) return { letters: [], replies: {}, pet: DEFAULT_PET };
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(`bnus-phase09-${spaceId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Phase09Persisted;
        return { letters: parsed.letters ?? [], replies: parsed.replies ?? {}, pet: parsed.pet ?? DEFAULT_PET };
      }
    } catch {
      // ignore invalid cache
    }
  }
  return { letters: [], replies: {}, pet: DEFAULT_PET };
}

interface Phase09ContextValue {
  letters: LoveLetterItem[];
  repliesByLetter: Record<string, LoveLetterReply[]>;
  pet: CompanionPetState;
  sendLetter: (input: {
    title: string;
    bodyText: string;
    mode: LetterMode;
    letterKind?: LetterKind;
    paperStyle?: LetterPaperStyle;
    sealStyle?: LetterSealStyle;
    stampCode?: LetterStampCode;
    photoUrl?: string | null;
    photoCaption?: string | null;
    voiceUrl?: string | null;
    voiceDurationSec?: number | null;
    musicUrl?: string | null;
    musicTitle?: string | null;
    unlockAt?: string | null;
    openWhenPrompt?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  openLetter: (id: string) => Promise<{ ok: boolean; bodyText?: string; error?: string }>;
  togglePinLetter: (id: string, pinned: boolean) => Promise<{ ok: boolean; error?: string }>;
  addLetterReply: (input: {
    letterId: string;
    bodyText: string;
    reactionEmoji?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  feedPet: () => void;
  renamePet: (name: string) => void;
  equipPetAccessory: (accessory: PetAccessoryId) => void;
}

const Phase09Context = createContext<Phase09ContextValue | null>(null);

export function Phase09Provider({ children }: { children: React.ReactNode }) {
  const { mode, coupleSpace, user, partner } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;
  const userId = user?.id ?? null;

  const [state, setState] = useState<Phase09Persisted>(() => loadLocalPhase09(activeSpaceId));

  useEffect(() => {
    setState(loadLocalPhase09(activeSpaceId));
  }, [activeSpaceId]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(`bnus-phase09-${activeSpaceId}`, JSON.stringify(state));
      } catch {
        // ignore quota exceeded
      }
    }
  }, [activeSpaceId, state]);

  const hydrateLive = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const [lettersRes, petRes, repliesRes] = await Promise.all([
      client.rpc('list_love_letters', { target_space_id: activeSpaceId }),
      client
        .from('companion_pets')
        .select('name, xp, hunger, accessory, last_fed_at')
        .eq('space_id', activeSpaceId)
        .maybeSingle(),
      client
        .from('love_letter_replies')
        .select('id, letter_id, space_id, sender_id, body_text, reaction_emoji, created_at')
        .eq('space_id', activeSpaceId)
        .order('created_at', { ascending: true }),
    ]);

    const mappedLetters: LoveLetterItem[] = Array.isArray(lettersRes.data)
      ? lettersRes.data.map((row) => ({
          id: row.id,
          spaceId: row.space_id,
          senderId: row.sender_id,
          title: row.title,
          bodyText: row.body_text ?? null,
          mode: row.mode as LetterMode,
          letterKind: (row.letter_kind as LetterKind | undefined) ?? (row.mode as LetterKind),
          paperStyle: (row.paper_style as LetterPaperStyle | undefined) ?? 'cream',
          sealStyle: (row.seal_style as LetterSealStyle | undefined) ?? 'wax_rose',
          stampCode: (row.stamp_code as LetterStampCode | undefined) ?? 'heart_mail',
          isPinned: Boolean(row.is_pinned),
          photoUrl: row.photo_url ?? null,
          photoCaption: row.photo_caption ?? null,
          voiceUrl: row.voice_url ?? null,
          voiceDurationSec: row.voice_duration_sec ?? null,
          musicUrl: row.music_url ?? null,
          musicTitle: row.music_title ?? null,
          unlockAt: row.unlock_at ?? null,
          openWhenPrompt: row.open_when_prompt ?? null,
          openedAt: row.opened_at ?? null,
          isLocked: Boolean(row.is_locked),
          createdAt: row.created_at,
        }))
      : [];

    const mappedReplies: Record<string, LoveLetterReply[]> = {};
    if (Array.isArray(repliesRes.data)) {
      for (const r of repliesRes.data) {
        const lid = String(r.letter_id);
        const list = mappedReplies[lid] ?? [];
        list.push({
          id: r.id,
          letterId: lid,
          spaceId: r.space_id,
          senderId: r.sender_id,
          bodyText: r.body_text,
          reactionEmoji: r.reaction_emoji ?? null,
          createdAt: r.created_at,
        });
        mappedReplies[lid] = list;
      }
    }

    setState((prev) => ({
      letters: mappedLetters,
      replies: mappedReplies,
      pet: petRes.data
        ? {
            name: petRes.data.name,
            xp: petRes.data.xp,
            hunger: petRes.data.hunger,
            accessory: petRes.data.accessory as PetAccessoryId,
            lastFedAt: petRes.data.last_fed_at ?? null,
          }
        : prev.pet,
    }));
  }, [mode, activeSpaceId, userId]);

  const pathname = usePathname();
  const isRouteActive = Boolean(pathname?.startsWith('/days'));

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !userId || !isRouteActive) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLive();

    const channel = client
      .channel(`bnus-p09-${activeSpaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'companion_pets', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'love_letters', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'love_letter_replies', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, userId, hydrateLive]);

  const persistPet = useCallback(
    (nextPet: CompanionPetState) => {
      if (mode !== 'live' || !activeSpaceId) return;
      const client = getBrowserSupabaseClient();
      void client
        ?.from('companion_pets')
        .upsert(
          {
            space_id: activeSpaceId,
            name: nextPet.name,
            xp: nextPet.xp,
            hunger: nextPet.hunger,
            accessory: nextPet.accessory,
            last_fed_at: nextPet.lastFedAt,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'space_id' }
        )
        .then(() => {});
    },
    [mode, activeSpaceId]
  );

  const grantPetEnergy = useCallback(
    (deltaXp: number, hungerBoost = 10) => {
      if (deltaXp <= 0 && hungerBoost <= 0) return;
      setState((prev) => {
        const nextPet: CompanionPetState = {
          ...prev.pet,
          xp: prev.pet.xp + Math.max(0, deltaXp),
          hunger: Math.min(100, prev.pet.hunger + Math.max(0, hungerBoost)),
          lastFedAt: new Date().toISOString(),
        };
        persistPet(nextPet);
        return { ...prev, pet: nextPet };
      });
    },
    [persistPet]
  );

  const sendLetter = useCallback(
    async (input: {
      title: string;
      bodyText: string;
      mode: LetterMode;
      letterKind?: LetterKind;
      paperStyle?: LetterPaperStyle;
      sealStyle?: LetterSealStyle;
      stampCode?: LetterStampCode;
      photoUrl?: string | null;
      photoCaption?: string | null;
      voiceUrl?: string | null;
      voiceDurationSec?: number | null;
      musicUrl?: string | null;
      musicTitle?: string | null;
      unlockAt?: string | null;
      openWhenPrompt?: string | null;
    }) => {
      const cleanTitle = input.title.trim();
      const cleanBody = input.bodyText.trim();
      if (!cleanTitle || !cleanBody) return { ok: false, error: 'empty_fields' };
      if (!activeSpaceId || !userId) return { ok: false, error: 'no_space' };

      const resolvedKind: LetterKind = input.letterKind ?? input.mode;
      const resolvedPaper: LetterPaperStyle = input.paperStyle ?? 'cream';
      const resolvedSeal: LetterSealStyle = input.sealStyle ?? 'wax_rose';
      const resolvedStamp: LetterStampCode = input.stampCode ?? 'heart_mail';

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'no_client' };
        const { error } = await client.from('love_letters').insert({
          space_id: activeSpaceId,
          sender_id: userId,
          title: cleanTitle,
          body_text: cleanBody,
          mode: input.mode,
          letter_kind: resolvedKind,
          paper_style: resolvedPaper,
          seal_style: resolvedSeal,
          stamp_code: resolvedStamp,
          photo_url: input.photoUrl ?? null,
          photo_caption: input.photoCaption?.trim() || null,
          voice_url: input.voiceUrl ?? null,
          voice_duration_sec: input.voiceDurationSec ?? null,
          music_url: input.musicUrl?.trim() || null,
          music_title: input.musicTitle?.trim() || null,
          unlock_at: input.mode === 'time_capsule' ? input.unlockAt ?? null : null,
          open_when_prompt: input.mode === 'open_when' ? input.openWhenPrompt ?? null : null,
        });
        if (error) return { ok: false, error: error.message };

        if (input.mode === 'instant' && partner?.id) {
          void client.auth.getSession().then(({ data }) => {
            const accessToken = data.session?.access_token;
            if (!accessToken) return;
            void fetch('/api/notifications/letter', {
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
              }),
            }).catch(() => {});
          });
        }

        await hydrateLive();
        grantPetEnergy(10, 8);
        emitOurhomeHearts('letter', 15, 30);
        return { ok: true };
      }

      const created: LoveLetterItem = {
        id: `ltr-${Date.now()}`,
        spaceId: activeSpaceId,
        senderId: userId,
        title: cleanTitle,
        bodyText: cleanBody,
        mode: input.mode,
        letterKind: resolvedKind,
        paperStyle: resolvedPaper,
        sealStyle: resolvedSeal,
        stampCode: resolvedStamp,
        isPinned: false,
        photoUrl: input.photoUrl ?? null,
        photoCaption: input.photoCaption?.trim() || null,
        voiceUrl: input.voiceUrl ?? null,
        voiceDurationSec: input.voiceDurationSec ?? null,
        musicUrl: input.musicUrl?.trim() || null,
        musicTitle: input.musicTitle?.trim() || null,
        unlockAt: input.mode === 'time_capsule' ? input.unlockAt ?? null : null,
        openWhenPrompt: input.mode === 'open_when' ? input.openWhenPrompt ?? null : null,
        openedAt: null,
        isLocked: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, letters: [created, ...prev.letters] }));
      grantPetEnergy(10, 8);
      emitOurhomeHearts('letter', 15, 30);
      return { ok: true };
    },
    [mode, activeSpaceId, userId, user?.displayName, partner?.id, partner?.displayName, hydrateLive, grantPetEnergy]
  );

  const openLetter = useCallback(
    async (id: string) => {
      if (mode === 'live' && !id.startsWith('ltr-')) {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'no_client' };
        const { data, error } = await client.rpc('open_love_letter', { target_letter_id: id });
        if (error) return { ok: false, error: error.message };
        await hydrateLive();
        return { ok: true, bodyText: String(data ?? '') };
      }
      const found = state.letters.find((l) => l.id === id);
      if (!found) return { ok: false, error: 'not_found' };
      setState((prev) => ({
        ...prev,
        letters: prev.letters.map((l) =>
          l.id === id ? { ...l, openedAt: new Date().toISOString(), isLocked: false } : l
        ),
      }));
      return { ok: true, bodyText: found.bodyText ?? '' };
    },
    [mode, state.letters, hydrateLive]
  );

  const togglePinLetter = useCallback(
    async (id: string, pinned: boolean) => {
      setState((prev) => ({
        ...prev,
        letters: prev.letters.map((l) => (l.id === id ? { ...l, isPinned: pinned } : l)),
      }));
      if (mode === 'live' && !id.startsWith('ltr-')) {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'no_client' };
        const { error } = await client.rpc('toggle_pin_love_letter', {
          target_letter_id: id,
          p_pinned: pinned,
        });
        if (error) {
          await hydrateLive();
          return { ok: false, error: error.message };
        }
      }
      return { ok: true };
    },
    [mode, hydrateLive]
  );

  const addLetterReply = useCallback(
    async (input: { letterId: string; bodyText: string; reactionEmoji?: string | null }) => {
      const cleanBody = input.bodyText.trim();
      if (!cleanBody || !activeSpaceId || !userId) {
        return { ok: false, error: 'empty_fields' };
      }

      if (mode === 'live' && !input.letterId.startsWith('ltr-')) {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'no_client' };
        const { error } = await client.from('love_letter_replies').insert({
          letter_id: input.letterId,
          space_id: activeSpaceId,
          sender_id: userId,
          body_text: cleanBody,
          reaction_emoji: input.reactionEmoji ?? null,
        });
        if (error) return { ok: false, error: error.message };
        await hydrateLive();
        return { ok: true };
      }

      const created: LoveLetterReply = {
        id: `rep-${Date.now()}`,
        letterId: input.letterId,
        spaceId: activeSpaceId,
        senderId: userId,
        bodyText: cleanBody,
        reactionEmoji: input.reactionEmoji ?? null,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        replies: {
          ...(prev.replies ?? {}),
          [input.letterId]: [...(prev.replies?.[input.letterId] ?? []), created],
        },
      }));
      return { ok: true };
    },
    [mode, activeSpaceId, userId, hydrateLive]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleCoupleEnergy = (event: Event) => {
      const detail = (event as CustomEvent<{ xp?: number; hunger?: number }>).detail;
      if (!detail) return;
      grantPetEnergy(detail.xp ?? 0, detail.hunger ?? 0);
    };
    window.addEventListener('bnus:couple-energy', handleCoupleEnergy);
    return () => window.removeEventListener('bnus:couple-energy', handleCoupleEnergy);
  }, [grantPetEnergy]);

  const feedPet = useCallback(() => {
    grantPetEnergy(15, 20);
  }, [grantPetEnergy]);

  const renamePet = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 24);
      if (!clean) return;
      setState((prev) => {
        const nextPet: CompanionPetState = { ...prev.pet, name: clean };
        persistPet(nextPet);
        return { ...prev, pet: nextPet };
      });
    },
    [persistPet]
  );

  const equipPetAccessory = useCallback(
    (accessory: PetAccessoryId) => {
      setState((prev) => {
        const nextPet: CompanionPetState = { ...prev.pet, accessory };
        persistPet(nextPet);
        return { ...prev, pet: nextPet };
      });
    },
    [persistPet]
  );

  return (
    <Phase09Context.Provider
      value={{
        letters: state.letters,
        repliesByLetter: state.replies ?? {},
        pet: state.pet,
        sendLetter,
        openLetter,
        togglePinLetter,
        addLetterReply,
        feedPet,
        renamePet,
        equipPetAccessory,
      }}
    >
      {children}
    </Phase09Context.Provider>
  );
}

export function usePhase09(): Phase09ContextValue {
  const ctx = useContext(Phase09Context);
  if (!ctx) throw new Error('usePhase09 must be used within Phase09Provider');
  return ctx;
}
