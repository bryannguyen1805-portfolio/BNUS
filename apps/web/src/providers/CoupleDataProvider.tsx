'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  isValidStartDate,
  type Milestone,
  type MoodOption,
  type StartDateProposal,
} from '@bnus/core';

const STORAGE_KEY = 'bnus-couple-data-v1';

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
}

const INITIAL_DATA: CoupleDataState = {
  startDate: '2022-08-02',
  pendingProposal: null,
  milestones: [
    {
      id: 'ms-krystal-bday',
      spaceId: 'spc-bryan-krystal',
      title: 'Sinh nhật Minh Thư (Krystal)',
      date: '2000-02-04',
      recurring: true,
    },
    {
      id: 'ms-bryan-bday',
      spaceId: 'spc-bryan-krystal',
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
};

interface CoupleDataContextValue extends CoupleDataState {
  proposeStartDate: (newDate: string) => { ok: boolean; error?: string };
  respondStartDateProposal: (decision: 'accepted' | 'declined' | 'cancelled') => void;
  addMilestone: (input: { title: string; date: string; recurring: boolean }) => void;
  deleteMilestone: (id: string) => void;
  setMyMood: (mood: MoodOption) => void;
  setMyAvatarUrl: (url: string | null) => void;
  setPartnerAvatarUrl: (url: string | null) => void;
}

const CoupleDataContext = createContext<CoupleDataContextValue | null>(null);

export function CoupleDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CoupleDataState>(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as CoupleDataState;
      } catch {
        // ignore invalid local cache
      }
    }
    return INITIAL_DATA;
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  }, [data]);

  const proposeStartDate = useCallback((newDate: string) => {
    if (!isValidStartDate(newDate)) {
      return { ok: false, error: 'future_date' };
    }
    setData((prev) => ({
      ...prev,
      pendingProposal: {
        id: `prop-${Date.now()}`,
        spaceId: 'spc-bryan-krystal',
        proposedBy: 'usr-bryan',
        proposedDate: newDate,
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    }));
    return { ok: true };
  }, []);

  const respondStartDateProposal = useCallback((decision: 'accepted' | 'declined' | 'cancelled') => {
    setData((prev) => {
      if (!prev.pendingProposal) return prev;
      return {
        ...prev,
        startDate: decision === 'accepted' ? prev.pendingProposal.proposedDate : prev.startDate,
        pendingProposal: null,
      };
    });
  }, []);

  const addMilestone = useCallback((input: { title: string; date: string; recurring: boolean }) => {
    const cleanTitle = input.title.trim();
    if (!cleanTitle || !input.date) return;
    setData((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: `ms-${Date.now()}`,
          spaceId: 'spc-bryan-krystal',
          title: cleanTitle,
          date: input.date,
          recurring: input.recurring,
        },
      ],
    }));
  }, []);

  const deleteMilestone = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((m) => m.id !== id),
    }));
  }, []);

  const setMyMood = useCallback((mood: MoodOption) => {
    setData((prev) => ({
      ...prev,
      myMood: mood,
      myMoodUpdatedLabel: 'now',
    }));
  }, []);

  const setMyAvatarUrl = useCallback((url: string | null) => {
    setData((prev) => ({ ...prev, myAvatarUrl: url }));
  }, []);

  const setPartnerAvatarUrl = useCallback((url: string | null) => {
    setData((prev) => ({ ...prev, partnerAvatarUrl: url }));
  }, []);

  return (
    <CoupleDataContext.Provider
      value={{
        ...data,
        proposeStartDate,
        respondStartDateProposal,
        addMilestone,
        deleteMilestone,
        setMyMood,
        setMyAvatarUrl,
        setPartnerAvatarUrl,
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
