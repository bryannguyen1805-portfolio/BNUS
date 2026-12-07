'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getBrowserSupabaseClient } from '@bnus/api';
import { fetchDriveStatus, uploadImageToDriveOrFallback } from '@/lib/drive/client';
import {
  isValidStartDate,
  type Milestone,
  type MoodOption,
  type StartDateProposal,
} from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

const DEMO_SPACE_ID = 'spc-bryan-krystal';

export type RingPosition = 'top' | 'center' | 'bottom';

interface CoupleDataState {
  startDate: string;
  pendingProposal: StartDateProposal | null;
  milestones: Milestone[];
  myMood: MoodOption;
  myMoodUpdatedLabel: string;
  partnerMood: MoodOption;
  partnerMoodUpdatedLabel: string;
  myAvatarUrl: string | null;
  partnerAvatarUrl: string | null;
  coverPhotoUrl?: string | null;
  ringPosition?: RingPosition;
  myBirthday?: string | null;
  partnerBirthday?: string | null;
  filmFavorites?: Record<string, string>;
}

const DEMO_DATA: CoupleDataState = {
  startDate: '2022-08-02',
  pendingProposal: null,
  milestones: [
    {
      id: 'ms-krystal-bday',
      spaceId: DEMO_SPACE_ID,
      title: 'Sinh nhật Minh Thư (Krystal)',
      date: '2000-02-04',
      recurring: true,
    },
    {
      id: 'ms-bryan-bday',
      spaceId: DEMO_SPACE_ID,
      title: 'Sinh nhật Quang Trí (Bryan)',
      date: '2000-06-11',
      recurring: true,
    },
  ],
  myMood: 'missing_you',
  myMoodUpdatedLabel: '5m',
  partnerMood: 'relaxed',
  partnerMoodUpdatedLabel: '21m',
  myAvatarUrl: null,
  partnerAvatarUrl: null,
  coverPhotoUrl: null,
  ringPosition: 'top',
  myBirthday: '2000-06-11',
  partnerBirthday: '2000-02-04',
  filmFavorites: {
    'usr-krystal': 'fuji-nostalgic-neg',
    'usr-bryan': 'fuji-classic-neg',
  },
};

function createEmptyCoupleData(): CoupleDataState {
  return {
    startDate: new Date().toISOString().slice(0, 10),
    pendingProposal: null,
    milestones: [],
    myMood: 'happy',
    myMoodUpdatedLabel: 'now',
    partnerMood: 'happy',
    partnerMoodUpdatedLabel: 'now',
    myAvatarUrl: null,
    partnerAvatarUrl: null,
    coverPhotoUrl: null,
    ringPosition: 'top',
    myBirthday: null,
    partnerBirthday: null,
    filmFavorites: {},
  };
}

function loadSpaceData(spaceId: string | null): CoupleDataState {
  if (!spaceId) return createEmptyCoupleData();
  const key = `bnus-couple-data-${spaceId}`;
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as CoupleDataState;
    } catch {
      // ignore invalid cache
    }
  }
  return spaceId === DEMO_SPACE_ID ? DEMO_DATA : createEmptyCoupleData();
}

interface CoupleDataContextValue extends CoupleDataState {
  spaceId: string | null;
  proposeStartDate: (newDate: string) => { ok: boolean; error?: string };
  respondStartDateProposal: (decision: 'accepted' | 'declined' | 'cancelled') => void;
  addMilestone: (input: { title: string; date: string; recurring: boolean }) => void;
  updateMilestone: (id: string, input: { title: string; date: string; recurring: boolean }) => void;
  deleteMilestone: (id: string) => void;
  setMyMood: (mood: MoodOption) => void;
  setMyAvatarUrl: (url: string | null) => void;
  myFavoriteFilmId: string | null;
  partnerFavoriteFilmId: string | null;
  setMyFavoriteFilm: (presetId: string | null) => void;
  setPartnerAvatarUrl: (url: string | null) => void;
  setCoverPhotoUrl: (url: string | null) => void;
  setRingPosition: (pos: RingPosition) => void;
  setMyBirthday: (iso: string | null) => void;
  setPartnerBirthday: (iso: string | null) => void;
}

const CoupleDataContext = createContext<CoupleDataContextValue | null>(null);

export function CoupleDataProvider({ children }: { children: React.ReactNode }) {
  const { mode, coupleSpace, user, partner } = useAuth();
  const activeSpaceId = coupleSpace?.id ?? null;

  const [data, setData] = useState<CoupleDataState>(() => loadSpaceData(activeSpaceId));

  useEffect(() => {
    setData(loadSpaceData(activeSpaceId));
  }, [activeSpaceId]);

  // Hydrate & subscribe Realtime for Couple Space data in Live Mode
  const hydrateLive = useCallback(async () => {
    if (mode !== 'live' || !activeSpaceId || !user) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    const [msRes, propRes, moodRes, spaceRes, profilesRes] = await Promise.all([
      client
        .from('milestones')
        .select('id, space_id, title, milestone_date, recurring')
        .eq('space_id', activeSpaceId)
        .order('milestone_date', { ascending: true }),
      client
        .from('start_date_proposals')
        .select('id, space_id, proposed_by, proposed_date, status, created_at')
        .eq('space_id', activeSpaceId)
        .eq('status', 'pending')
        .limit(1),
      client
        .from('couple_moods')
        .select('user_id, mood, updated_at')
        .eq('space_id', activeSpaceId),
      client
        .from('spaces')
        .select('relationship_start_date, cover_photo_url, ring_position, film_favorites')
        .eq('id', activeSpaceId)
        .maybeSingle(),
      client
        .from('profiles')
        .select('id, avatar_url, birthday')
        .in('id', partner ? [user.id, partner.id] : [user.id]),
    ]);

    const myMoodRow = (moodRes.data ?? []).find((m) => m.user_id === user.id);
    const partnerMoodRow = (moodRes.data ?? []).find((m) => m.user_id !== user.id);
    const myProf = (profilesRes.data ?? []).find((p) => p.id === user.id);
    const partnerProf = partner ? (profilesRes.data ?? []).find((p) => p.id === partner.id) : null;
    const pending = propRes.data?.[0];

    setData((prev) => ({
      ...prev,
      startDate: spaceRes.data?.relationship_start_date ?? coupleSpace?.relationshipStartDate ?? prev.startDate,
      milestones: (msRes.data ?? []).map((m) => ({
        id: m.id,
        spaceId: m.space_id,
        title: m.title,
        date: m.milestone_date,
        recurring: m.recurring,
      })),
      pendingProposal: pending
        ? {
            id: pending.id,
            spaceId: pending.space_id,
            proposedBy: pending.proposed_by,
            proposedDate: pending.proposed_date,
            status: pending.status,
            createdAt: pending.created_at,
          }
        : null,
      myMood: (myMoodRow?.mood as MoodOption) ?? prev.myMood,
      partnerMood: (partnerMoodRow?.mood as MoodOption) ?? prev.partnerMood,
      myAvatarUrl: myProf?.avatar_url ?? user.avatarUrl ?? null,
      partnerAvatarUrl: partnerProf?.avatar_url ?? partner?.avatarUrl ?? null,
      coverPhotoUrl: spaceRes.data?.cover_photo_url ?? null,
      ringPosition: (spaceRes.data?.ring_position as RingPosition) ?? prev.ringPosition ?? 'top',
      myBirthday: myProf?.birthday ?? prev.myBirthday ?? null,
      partnerBirthday: partnerProf?.birthday ?? prev.partnerBirthday ?? null,
      filmFavorites:
        (spaceRes.data?.film_favorites as Record<string, string> | null) ?? prev.filmFavorites ?? {},
    }));
  }, [mode, activeSpaceId, user, partner, coupleSpace?.relationshipStartDate]);

  useEffect(() => {
    if (mode !== 'live' || !activeSpaceId || !user) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLive();
    void fetchDriveStatus(activeSpaceId);

    let channel = client
      .channel(`bnus-couple-data-${activeSpaceId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'spaces', filter: `id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'milestones', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_moods', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'start_date_proposals', filter: `space_id=eq.${activeSpaceId}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      );

    if (partner?.id) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles', filter: `id=eq.${partner.id}` },
        () => {
          void hydrateLive();
    void fetchDriveStatus(activeSpaceId);
        }
      );
    }

    channel.subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [mode, activeSpaceId, user, partner?.id, hydrateLive]);

  useEffect(() => {
    if (!activeSpaceId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      try {
        window.localStorage.setItem(`bnus-couple-data-${activeSpaceId}`, JSON.stringify(data));
      } catch {
        // ignore quota exceeded
      }
    }
  }, [activeSpaceId, data]);

  const proposeStartDate = useCallback(
    (newDate: string) => {
      if (!isValidStartDate(newDate)) {
        return { ok: false, error: 'future_date' };
      }
      if (mode === 'live' && activeSpaceId) {
        const client = getBrowserSupabaseClient();
        void client
          ?.rpc('propose_start_date', { target_space_id: activeSpaceId, new_date: newDate })
          .then(() => {});
      }
      setData((prev) => ({
        ...prev,
        pendingProposal: {
          id: `prop-${Date.now()}`,
          spaceId: activeSpaceId ?? 'unpaired',
          proposedBy: user?.id ?? 'usr-bryan',
          proposedDate: newDate,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      }));
      return { ok: true };
    },
    [mode, activeSpaceId, user?.id]
  );

  const respondStartDateProposal = useCallback(
    (decision: 'accepted' | 'declined' | 'cancelled') => {
      setData((prev) => {
        if (!prev.pendingProposal) return prev;
        if (mode === 'live' && !prev.pendingProposal.id.startsWith('prop-')) {
          const client = getBrowserSupabaseClient();
          void client
            ?.rpc('respond_start_date_proposal', {
              proposal_id: prev.pendingProposal.id,
              decision,
            })
            .then(() => {});
        }
        return {
          ...prev,
          startDate: decision === 'accepted' ? prev.pendingProposal.proposedDate : prev.startDate,
          pendingProposal: null,
        };
      });
    },
    [mode]
  );

  const addMilestone = useCallback(
    (input: { title: string; date: string; recurring: boolean }) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle || !input.date) return;
      const tempId = `ms-${Date.now()}`;
      setData((prev) => ({
        ...prev,
        milestones: [
          ...prev.milestones,
          {
            id: tempId,
            spaceId: activeSpaceId ?? 'unpaired',
            title: cleanTitle,
            date: input.date,
            recurring: input.recurring,
          },
        ],
      }));
      if (mode === 'live' && activeSpaceId && user) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('milestones')
          .insert({
            space_id: activeSpaceId,
            title: cleanTitle,
            milestone_date: input.date,
            recurring: input.recurring,
            created_by: user.id,
          })
          .select('id')
          .maybeSingle()
          .then(({ data: inserted }) => {
            if (inserted?.id) {
              setData((prev) => ({
                ...prev,
                milestones: prev.milestones.map((m) => (m.id === tempId ? { ...m, id: inserted.id } : m)),
              }));
            }
          });
      }
    },
    [mode, activeSpaceId, user]
  );

  const updateMilestone = useCallback(
    (id: string, input: { title: string; date: string; recurring: boolean }) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle || !input.date) return;
      setData((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === id ? { ...m, title: cleanTitle, date: input.date, recurring: input.recurring } : m
        ),
      }));
      if (mode === 'live' && !id.startsWith('ms-')) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('milestones')
          .update({
            title: cleanTitle,
            milestone_date: input.date,
            recurring: input.recurring,
          })
          .eq('id', id)
          .then(() => {});
      }
    },
    [mode]
  );

  const deleteMilestone = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        milestones: prev.milestones.filter((m) => m.id !== id),
      }));
      if (mode === 'live' && !id.startsWith('ms-')) {
        const client = getBrowserSupabaseClient();
        void client?.from('milestones').delete().eq('id', id).then(() => {});
      }
    },
    [mode]
  );

  const setMyMood = useCallback(
    (mood: MoodOption) => {
      setData((prev) => ({
        ...prev,
        myMood: mood,
        myMoodUpdatedLabel: 'now',
      }));
      if (mode === 'live' && activeSpaceId && user) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('couple_moods')
          .upsert(
            { space_id: activeSpaceId, user_id: user.id, mood, updated_at: new Date().toISOString() },
            { onConflict: 'space_id,user_id' }
          )
          .then(() => {});
      }
    },
    [mode, activeSpaceId, user]
  );

  const setMyAvatarUrl = useCallback(
    (url: string | null) => {
      setData((prev) => ({ ...prev, myAvatarUrl: url }));
      if (mode === 'live' && user) {
        void (async () => {
          let finalUrl = url;
          if (url && url.startsWith('data:') && activeSpaceId) {
            const uploaded = await uploadImageToDriveOrFallback({
              spaceId: activeSpaceId,
              filename: `avatar-${user.id}.jpg`,
              dataUrl: url,
              category: 'avatar',
            });
            finalUrl = uploaded.url ?? url;
            if (uploaded.storedInDrive && finalUrl) {
              setData((prev) => ({ ...prev, myAvatarUrl: finalUrl }));
            }
          }
          const client = getBrowserSupabaseClient();
          await client?.from('profiles').update({ avatar_url: finalUrl }).eq('id', user.id);
        })();
      }
    },
    [mode, user, activeSpaceId]
  );

  const setPartnerAvatarUrl = useCallback((url: string | null) => {
    setData((prev) => ({ ...prev, partnerAvatarUrl: url }));
  }, []);

  const setCoverPhotoUrl = useCallback(
    (url: string | null) => {
      setData((prev) => ({ ...prev, coverPhotoUrl: url }));
      if (mode === 'live' && activeSpaceId) {
        void (async () => {
          let finalUrl = url;
          if (url && url.startsWith('data:')) {
            const uploaded = await uploadImageToDriveOrFallback({
              spaceId: activeSpaceId,
              filename: `cover-${activeSpaceId}.jpg`,
              dataUrl: url,
              category: 'cover',
            });
            finalUrl = uploaded.url ?? url;
            if (uploaded.storedInDrive && finalUrl) {
              setData((prev) => ({ ...prev, coverPhotoUrl: finalUrl }));
            }
          }
          const client = getBrowserSupabaseClient();
          await client
            ?.from('spaces')
            .update({ cover_photo_url: finalUrl, updated_at: new Date().toISOString() })
            .eq('id', activeSpaceId);
        })();
      }
    },
    [mode, activeSpaceId]
  );

  const setRingPosition = useCallback(
    (pos: RingPosition) => {
      setData((prev) => ({ ...prev, ringPosition: pos }));
      if (mode === 'live' && activeSpaceId) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('spaces')
          .update({ ring_position: pos, updated_at: new Date().toISOString() })
          .eq('id', activeSpaceId)
          .then(() => {});
      }
    },
    [mode, activeSpaceId]
  );

  const setMyBirthday = useCallback(
    (iso: string | null) => {
      setData((prev) => ({ ...prev, myBirthday: iso }));
      if (mode === 'live' && user) {
        const client = getBrowserSupabaseClient();
        void client
          ?.from('profiles')
          .update({ birthday: iso, updated_at: new Date().toISOString() })
          .eq('id', user.id)
          .then(() => {});
      }
    },
    [mode, user]
  );

  const setPartnerBirthday = useCallback((iso: string | null) => {
    setData((prev) => ({ ...prev, partnerBirthday: iso }));
  }, []);

  const filmFavorites = data.filmFavorites ?? {};
  const myFavoriteFilmId = user ? (filmFavorites[user.id] ?? null) : null;
  const partnerFavoriteFilmId = partner ? (filmFavorites[partner.id] ?? null) : null;

  const setMyFavoriteFilm = useCallback(
    (presetId: string | null) => {
      if (!user) return;
      setData((prev) => {
        const nextFavorites = { ...(prev.filmFavorites ?? {}) };
        if (presetId) {
          nextFavorites[user.id] = presetId;
        } else {
          delete nextFavorites[user.id];
        }
        if (mode === 'live' && activeSpaceId) {
          const client = getBrowserSupabaseClient();
          void client
            ?.from('spaces')
            .update({ film_favorites: nextFavorites, updated_at: new Date().toISOString() })
            .eq('id', activeSpaceId)
            .then(() => {});
        }
        return { ...prev, filmFavorites: nextFavorites };
      });
    },
    [mode, activeSpaceId, user]
  );

  return (
    <CoupleDataContext.Provider
      value={{
        ...data,
        spaceId: activeSpaceId,
        proposeStartDate,
        respondStartDateProposal,
        addMilestone,
        updateMilestone,
        deleteMilestone,
        setMyMood,
        setMyAvatarUrl,
        setPartnerAvatarUrl,
        setCoverPhotoUrl,
        setRingPosition,
        setMyBirthday,
        setPartnerBirthday,
        myFavoriteFilmId,
        partnerFavoriteFilmId,
        setMyFavoriteFilm,
      }}
    >
      {children}
    </CoupleDataContext.Provider>
  );
}

export function useCoupleData(): CoupleDataContextValue {
  const ctx = useContext(CoupleDataContext);
  if (!ctx) throw new Error('useCoupleData must be used within CoupleDataProvider');
  return ctx;
}
