'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getTodayIsoInTimezone } from '@bnus/core';
import { useAuth } from './AuthProvider';
import { getBrowserSupabaseClient } from '@bnus/api';

export type OurhomeRoomId = 'lounge' | 'garden' | 'kitchen' | 'bedroom';
export type HeartSourceKind = 'daily_question' | 'today_frame' | 'pulse' | 'streak' | 'letter' | 'other';

export type ChibiGender = 'male' | 'female';

export interface ChibiAppearance {
  gender: ChibiGender;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  outfit: string;
  accessory: string;
}

export const DEFAULT_MY_CHIBI: ChibiAppearance = {
  gender: 'male',
  skinTone: 'warm',
  hairStyle: 'short_soft',
  hairColor: '#2B2220',
  outfit: 'pastel_tee',
  accessory: 'none',
};

export const DEFAULT_PARTNER_CHIBI: ChibiAppearance = {
  gender: 'female',
  skinTone: 'porcelain',
  hairStyle: 'long_silky',
  hairColor: '#5C4033',
  outfit: 'pijama_cloud',
  accessory: 'hairpin_star',
};

export interface OurhomeState {
  loveHearts: number;
  unlockedRooms: OurhomeRoomId[];
  ownedItems: string[];
  chapterStep: number;
  dailyHeartLedger: Record<string, number>;
  myChibi: ChibiAppearance | null;
  partnerChibi: ChibiAppearance | null;
  loading: boolean;
}

interface OurhomeContextValue extends OurhomeState {
  todayIso: string;
  grantHearts: (source: HeartSourceKind, amount: number, dailyCap?: number) => Promise<number>;
  saveMyChibi: (appearance: ChibiAppearance) => Promise<boolean>;
  completeChapterIntro: () => Promise<void>;
  refreshOurhome: () => Promise<void>;
}

const DEFAULT_STATE: OurhomeState = {
  loveHearts: 120,
  unlockedRooms: ['lounge'],
  ownedItems: [],
  chapterStep: 0,
  dailyHeartLedger: {},
  myChibi: null,
  partnerChibi: null,
  loading: false,
};

const OurhomeContext = createContext<OurhomeContextValue | null>(null);

function loadLocalOurhome(spaceId: string | null): OurhomeState {
  if (!spaceId || typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
    return DEFAULT_STATE;
  }
  try {
    const raw = window.localStorage.getItem(`bnus-ourhome-${spaceId}`);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<OurhomeState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      loading: false,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function emitOurhomeHearts(source: HeartSourceKind, amount: number, dailyCap?: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('bnus:ourhome-hearts', {
      detail: { source, amount, dailyCap },
    })
  );
}

export function OurhomeProvider({ children }: { children: React.ReactNode }) {
  const { mode, user, coupleSpace } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? (mode === 'sandbox' ? 'sandbox-space' : null);
  const userId = user?.id ?? (mode === 'sandbox' ? 'sandbox-me' : null);
  const todayIso = getTodayIsoInTimezone();

  const [state, setState] = useState<OurhomeState>(() => loadLocalOurhome(activeSpaceId));

  useEffect(() => {
    setState(loadLocalOurhome(activeSpaceId));
  }, [activeSpaceId]);

  useEffect(() => {
    if (!activeSpaceId || typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') {
      return;
    }
    try {
      const { loading: _omit, ...persistable } = state;
      window.localStorage.setItem(`bnus-ourhome-${activeSpaceId}`, JSON.stringify(persistable));
    } catch {
      // ignore quota errors
    }
  }, [activeSpaceId, state]);

  const hydrateLive = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    setState((prev) => ({ ...prev, loading: true }));

    // Ensure row exists on first visit
    await client
      .from('ourhome_spaces')
      .upsert({ space_id: activeSpaceId }, { onConflict: 'space_id', ignoreDuplicates: true });

    const [spaceRes, chibisRes] = await Promise.all([
      client
        .from('ourhome_spaces')
        .select('love_hearts, unlocked_rooms, owned_items, chapter_step, daily_heart_ledger')
        .eq('space_id', activeSpaceId)
        .maybeSingle(),
      client
        .from('ourhome_chibis')
        .select('user_id, gender, skin_tone, hair_style, hair_color, outfit, accessory')
        .eq('space_id', activeSpaceId),
    ]);

    const spaceRow = spaceRes.data;
    const myRow = (chibisRes.data ?? []).find((c) => c.user_id === userId);
    const partnerRow = (chibisRes.data ?? []).find((c) => c.user_id !== userId);

    setState((prev) => ({
      ...prev,
      loveHearts: typeof spaceRow?.love_hearts === 'number' ? spaceRow.love_hearts : prev.loveHearts,
      unlockedRooms: Array.isArray(spaceRow?.unlocked_rooms)
        ? (spaceRow.unlocked_rooms as OurhomeRoomId[])
        : prev.unlockedRooms,
      ownedItems: Array.isArray(spaceRow?.owned_items) ? spaceRow.owned_items : prev.ownedItems,
      chapterStep: typeof spaceRow?.chapter_step === 'number' ? spaceRow.chapter_step : prev.chapterStep,
      dailyHeartLedger:
        spaceRow?.daily_heart_ledger && typeof spaceRow.daily_heart_ledger === 'object'
          ? (spaceRow.daily_heart_ledger as Record<string, number>)
          : prev.dailyHeartLedger,
      myChibi: myRow
        ? {
            gender: myRow.gender === 'female' ? 'female' : 'male',
            skinTone: myRow.skin_tone,
            hairStyle: myRow.hair_style,
            hairColor: myRow.hair_color,
            outfit: myRow.outfit,
            accessory: myRow.accessory,
          }
        : prev.myChibi,
      partnerChibi: partnerRow
        ? {
            gender: partnerRow.gender === 'female' ? 'female' : 'male',
            skinTone: partnerRow.skin_tone,
            hairStyle: partnerRow.hair_style,
            hairColor: partnerRow.hair_color,
            outfit: partnerRow.outfit,
            accessory: partnerRow.accessory,
          }
        : prev.partnerChibi,
      loading: false,
    }));
  }, [mode, activeSpaceId, userId]);

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLive();

    const channel = client
      .channel(`bnus-ourhome-${activeSpaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ourhome_spaces', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ourhome_chibis', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, userId, hydrateLive]);

  const grantHearts = useCallback(
    async (source: HeartSourceKind, amount: number, dailyCap?: number): Promise<number> => {
      if (amount <= 0) return 0;

      if (mode === 'live' && activeSpaceId && userId) {
        const client = getBrowserSupabaseClient();
        if (!client) return 0;
        const { data } = await client.rpc('grant_ourhome_hearts', {
          target_space_id: activeSpaceId,
          source_kind: source,
          target_date: todayIso,
          amount,
          daily_cap: dailyCap ?? null,
        });
        const row = Array.isArray(data) ? data[0] : data;
        if (row && typeof row.love_hearts === 'number') {
          const ledgerKey = `${todayIso}:${source}`;
          const granted = typeof row.granted === 'number' ? row.granted : 0;
          setState((prev) => ({
            ...prev,
            loveHearts: row.love_hearts,
            dailyHeartLedger: {
              ...prev.dailyHeartLedger,
              [ledgerKey]: (prev.dailyHeartLedger[ledgerKey] ?? 0) + granted,
            },
          }));
          return granted;
        }
        return 0;
      }

      // Sandbox / offline optimistic update
      let grantedAmount = 0;
      setState((prev) => {
        const ledgerKey = `${todayIso}:${source}`;
        const prevUsed = prev.dailyHeartLedger[ledgerKey] ?? 0;
        const allowed =
          typeof dailyCap === 'number' && dailyCap >= 0
            ? Math.max(0, Math.min(amount, dailyCap - prevUsed))
            : amount;
        grantedAmount = allowed;
        if (allowed <= 0) return prev;
        return {
          ...prev,
          loveHearts: prev.loveHearts + allowed,
          dailyHeartLedger: {
            ...prev.dailyHeartLedger,
            [ledgerKey]: prevUsed + allowed,
          },
        };
      });
      return grantedAmount;
    },
    [mode, activeSpaceId, userId, todayIso]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleHearts = (event: Event) => {
      const detail = (
        event as CustomEvent<{ source?: HeartSourceKind; amount?: number; dailyCap?: number }>
      ).detail;
      if (!detail || !detail.amount) return;
      void grantHearts(detail.source ?? 'other', detail.amount, detail.dailyCap);
    };
    window.addEventListener('bnus:ourhome-hearts', handleHearts);
    return () => window.removeEventListener('bnus:ourhome-hearts', handleHearts);
  }, [grantHearts]);

  const saveMyChibi = useCallback(
    async (appearance: ChibiAppearance): Promise<boolean> => {
      setState((prev) => ({
        ...prev,
        myChibi: appearance,
      }));

      if (mode === 'live' && activeSpaceId && userId) {
        const client = getBrowserSupabaseClient();
        if (!client) return false;
        const { error } = await client.from('ourhome_chibis').upsert(
          {
            space_id: activeSpaceId,
            user_id: userId,
            gender: appearance.gender,
            skin_tone: appearance.skinTone,
            hair_style: appearance.hairStyle,
            hair_color: appearance.hairColor,
            outfit: appearance.outfit,
            accessory: appearance.accessory,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'space_id,user_id' }
        );
        return !error;
      }

      return true;
    },
    [mode, activeSpaceId, userId]
  );

  const completeChapterIntro = useCallback(async () => {
    const firstTime = state.chapterStep < 3;
    setState((prev) => ({
      ...prev,
      chapterStep: Math.max(prev.chapterStep, 3),
    }));

    if (mode === 'live' && activeSpaceId && userId) {
      const client = getBrowserSupabaseClient();
      if (client) {
        await client
          .from('ourhome_spaces')
          .update({
            chapter_step: 3,
            updated_at: new Date().toISOString(),
          })
          .eq('space_id', activeSpaceId);
      }
    }

    if (firstTime) {
      await grantHearts('other', 50, 50);
    }
  }, [state.chapterStep, mode, activeSpaceId, userId, grantHearts]);

  return (
    <OurhomeContext.Provider
      value={{
        ...state,
        todayIso,
        grantHearts,
        saveMyChibi,
        completeChapterIntro,
        refreshOurhome: hydrateLive,
      }}
    >
      {children}
    </OurhomeContext.Provider>
  );
}

export function useOurhome(): OurhomeContextValue {
  const ctx = useContext(OurhomeContext);
  if (!ctx) throw new Error('useOurhome must be used within OurhomeProvider');
  return ctx;
}
