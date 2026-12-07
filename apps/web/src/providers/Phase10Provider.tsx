'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { getBrowserSupabaseClient } from '@bnus/api';
import {
  EMPTY_TASTE_CARD,
  type BillingCycle,
  type CuratedFrameStyle,
  type PlanTier,
  type TasteCardData,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

interface Phase10Persisted {
  myTaste: TasteCardData;
  partnerTaste: TasteCardData;
  planTier: PlanTier;
  planCycle: BillingCycle | null;
}

const DEFAULT_PERSISTED: Phase10Persisted = {
  myTaste: EMPTY_TASTE_CARD,
  partnerTaste: EMPTY_TASTE_CARD,
  planTier: 'free',
  planCycle: null,
};

function loadLocalPhase10(spaceId: string | null): Phase10Persisted {
  if (!spaceId) return DEFAULT_PERSISTED;
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(`bnus-phase10-${spaceId}`);
      if (raw) return JSON.parse(raw) as Phase10Persisted;
    } catch {
      // ignore invalid cache
    }
  }
  return DEFAULT_PERSISTED;
}

interface Phase10ContextValue {
  myTaste: TasteCardData;
  partnerTaste: TasteCardData;
  spacePlanTier: PlanTier;
  spacePlanCycle: BillingCycle | null;
  boothCaptureAtMs: number | null;
  boothFrameStyle: CuratedFrameStyle;
  myBoothPhoto: string | null;
  partnerBoothPhoto: string | null;
  saveMyTaste: (next: TasteCardData) => Promise<void>;
  activateCouplePass: (cycle: BillingCycle) => Promise<{ ok: boolean; error?: string }>;
  setBoothFrameStyle: (style: CuratedFrameStyle) => void;
  broadcastBoothCountdown: (style: CuratedFrameStyle) => number;
  submitMyBoothPhoto: (dataUrl: string) => void;
  resetBoothPhotos: () => void;
}

const Phase10Context = createContext<Phase10ContextValue | null>(null);

export function Phase10Provider({ children }: { children: React.ReactNode }) {
  const { mode, coupleSpace, user } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;
  const userId = user?.id ?? null;

  const [state, setState] = useState<Phase10Persisted>(() => loadLocalPhase10(activeSpaceId));
  const [boothCaptureAtMs, setBoothCaptureAtMs] = useState<number | null>(null);
  const [boothFrameStyle, setBoothFrameStyle] = useState<CuratedFrameStyle>('polaroid');
  const [myBoothPhoto, setMyBoothPhoto] = useState<string | null>(null);
  const [partnerBoothPhoto, setPartnerBoothPhoto] = useState<string | null>(null);

  const channelRef = useRef<
    ReturnType<NonNullable<ReturnType<typeof getBrowserSupabaseClient>>['channel']> | null
  >(null);

  useEffect(() => {
    setState(loadLocalPhase10(activeSpaceId));
    setMyBoothPhoto(null);
    setPartnerBoothPhoto(null);
    setBoothCaptureAtMs(null);
  }, [activeSpaceId]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(`bnus-phase10-${activeSpaceId}`, JSON.stringify(state));
      } catch {
        // ignore quota exceeded
      }
    }
  }, [activeSpaceId, state]);

  const hydrateLive = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const [tasteRes, spaceRes] = await Promise.all([
      client
        .from('taste_profiles')
        .select(
          'user_id, coffee_order, favorite_foods, allergies, clothing_size, shoe_size, travel_vibe, gift_wishlist'
        )
        .eq('space_id', activeSpaceId),
      client
        .from('spaces')
        .select('plan_tier')
        .eq('id', activeSpaceId)
        .maybeSingle(),
    ]);

    const myRow = (tasteRes.data ?? []).find((r) => r.user_id === userId);
    const partnerRow = (tasteRes.data ?? []).find((r) => r.user_id !== userId);

    const mapRow = (r: typeof myRow): TasteCardData =>
      r
        ? {
            coffeeOrder: r.coffee_order ?? '',
            favoriteFoods: r.favorite_foods ?? '',
            allergies: r.allergies ?? '',
            clothingSize: r.clothing_size ?? '',
            shoeSize: r.shoe_size ?? '',
            travelVibe: r.travel_vibe ?? '',
            giftWishlist: r.gift_wishlist ?? '',
          }
        : EMPTY_TASTE_CARD;

    setState((prev) => ({
      myTaste: myRow ? mapRow(myRow) : prev.myTaste,
      partnerTaste: partnerRow ? mapRow(partnerRow) : EMPTY_TASTE_CARD,
      planTier: (spaceRes.data?.plan_tier as PlanTier) ?? prev.planTier,
      planCycle: prev.planCycle,
    }));
  }, [mode, activeSpaceId, userId]);

  const pathname = usePathname();
  const isRouteActive = Boolean(pathname?.startsWith('/days') || pathname?.startsWith('/settings'));

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !userId || !isRouteActive) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLive();

    const channel = client
      .channel(`bnus-booth-${activeSpaceId}`)
      .on('broadcast', { event: 'booth_countdown' }, ({ payload }) => {
        if (!payload) return;
        if (payload.frameStyle) setBoothFrameStyle(payload.frameStyle as CuratedFrameStyle);
        if (typeof payload.captureAtMs === 'number') {
          setBoothCaptureAtMs(payload.captureAtMs);
        }
      })
      .on('broadcast', { event: 'booth_photo' }, ({ payload }) => {
        if (!payload || payload.senderId === userId) return;
        if (typeof payload.dataUrl === 'string') {
          setPartnerBoothPhoto(payload.dataUrl);
        }
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'taste_profiles', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
        }
      )
      .subscribe();

    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, userId, hydrateLive]);

  const saveMyTaste = useCallback(
    async (next: TasteCardData) => {
      setState((prev) => ({ ...prev, myTaste: next }));
      if (mode === 'live' && activeSpaceId && userId) {
        const client = getBrowserSupabaseClient();
        await client?.from('taste_profiles').upsert(
          {
            space_id: activeSpaceId,
            user_id: userId,
            coffee_order: next.coffeeOrder.trim(),
            favorite_foods: next.favoriteFoods.trim(),
            allergies: next.allergies.trim(),
            clothing_size: next.clothingSize.trim(),
            shoe_size: next.shoeSize.trim(),
            travel_vibe: next.travelVibe.trim(),
            gift_wishlist: next.giftWishlist.trim(),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'space_id,user_id' }
        );
      }
    },
    [mode, activeSpaceId, userId]
  );

  const activateCouplePass = useCallback(
    async (cycle: BillingCycle) => {
      if (!activeSpaceId) return { ok: false, error: 'no_space' };
      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { error } = await client!.rpc('activate_couple_pass', {
          target_space_id: activeSpaceId,
          billing_cycle: cycle,
        });
        if (error) return { ok: false, error: error.message };
      }
      setState((prev) => ({ ...prev, planTier: 'plus', planCycle: cycle }));
      return { ok: true };
    },
    [mode, activeSpaceId]
  );

  const broadcastBoothCountdown = useCallback(
    (style: CuratedFrameStyle) => {
      const captureAtMs = Date.now() + 3000;
      setBoothFrameStyle(style);
      setBoothCaptureAtMs(captureAtMs);
      if (mode === 'live') {
        void channelRef.current?.send({
          type: 'broadcast',
          event: 'booth_countdown',
          payload: { captureAtMs, frameStyle: style, senderId: userId },
        });
      }
      return captureAtMs;
    },
    [mode, userId]
  );

  const submitMyBoothPhoto = useCallback(
    (dataUrl: string) => {
      setMyBoothPhoto(dataUrl);
      setBoothCaptureAtMs(null);
      if (mode === 'live') {
        void channelRef.current?.send({
          type: 'broadcast',
          event: 'booth_photo',
          payload: { dataUrl, senderId: userId },
        });
      }
    },
    [mode, userId]
  );

  const resetBoothPhotos = useCallback(() => {
    setMyBoothPhoto(null);
    setPartnerBoothPhoto(null);
    setBoothCaptureAtMs(null);
  }, []);

  return (
    <Phase10Context.Provider
      value={{
        myTaste: state.myTaste,
        partnerTaste: state.partnerTaste,
        spacePlanTier: state.planTier,
        spacePlanCycle: state.planCycle,
        boothCaptureAtMs,
        boothFrameStyle,
        myBoothPhoto,
        partnerBoothPhoto,
        saveMyTaste,
        activateCouplePass,
        setBoothFrameStyle,
        broadcastBoothCountdown,
        submitMyBoothPhoto,
        resetBoothPhotos,
      }}
    >
      {children}
    </Phase10Context.Provider>
  );
}

export function usePhase10(): Phase10ContextValue {
  const ctx = useContext(Phase10Context);
  if (!ctx) throw new Error('usePhase10 must be used within Phase10Provider');
  return ctx;
}
