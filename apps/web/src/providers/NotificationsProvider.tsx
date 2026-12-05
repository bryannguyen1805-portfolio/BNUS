'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { formatNotificationPayload, type NotificationKind } from '@bnus/core';

const STORAGE_KEY = 'bnus-notif-state-v1';

export interface InAppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  createdAtLabel: string;
  read: boolean;
}

interface NotificationsState {
  webPushEnabled: boolean;
  emailAnniversaryEnabled: boolean;
  hideLockscreenDetails: boolean;
  items: InAppNotification[];
}

const INITIAL_STATE: NotificationsState = {
  webPushEnabled: true,
  emailAnniversaryEnabled: true,
  hideLockscreenDetails: true,
  items: [
    {
      id: 'n-1',
      kind: 'anniversary_reminder',
      title: 'Kỷ niệm 1.600 ngày bên nhau',
      body: 'Chỉ còn 14 ngày nữa đến cột mốc 1.600 ngày của Quang Trí & Minh Thư (Push + Email).',
      createdAtLabel: 'Hôm nay',
      read: false,
    },
    {
      id: 'n-2',
      kind: 'memory_shared',
      title: 'Minh Thư đã thêm ảnh vào Album Đà Lạt',
      body: 'Bánh căn nóng giòn ở dốc Nhà Làng · Original Quality trên BYO Google Drive.',
      createdAtLabel: '2 giờ trước',
      read: false,
    },
  ],
};

interface NotificationsContextValue extends NotificationsState {
  unreadCount: number;
  setWebPushEnabled: (v: boolean) => void;
  setEmailAnniversaryEnabled: (v: boolean) => void;
  setHideLockscreenDetails: (v: boolean) => void;
  markAllRead: () => void;
  sendTestNotification: (locale: 'vi' | 'en') => string;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<NotificationsState>(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as NotificationsState;
      } catch {
        // ignore invalid local cache
      }
    }
    return INITIAL_STATE;
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state]);

  const setWebPushEnabled = useCallback((v: boolean) => {
    setState((prev) => ({ ...prev, webPushEnabled: v }));
  }, []);

  const setEmailAnniversaryEnabled = useCallback((v: boolean) => {
    setState((prev) => ({ ...prev, emailAnniversaryEnabled: v }));
  }, []);

  const setHideLockscreenDetails = useCallback((v: boolean) => {
    setState((prev) => ({ ...prev, hideLockscreenDetails: v }));
  }, []);

  const markAllRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) => ({ ...it, read: true })),
    }));
  }, []);

  const sendTestNotification = useCallback(
    (locale: 'vi' | 'en') => {
      const preview = formatNotificationPayload(
        {
          kind: 'memory_shared',
          title: locale === 'vi' ? 'Kỷ niệm mới từ Minh Thư' : 'New memory from Krystal',
          body: locale === 'vi' ? 'Ảnh hoàng hôn Cầu Đất (Đà Lạt)' : 'Cau Dat sunset photo (Da Lat)',
        },
        { hideLockscreenDetails: state.hideLockscreenDetails, locale }
      );
      setState((prev) => ({
        ...prev,
        items: [
          {
            id: `n-${Date.now()}`,
            kind: 'memory_shared',
            title: preview.title,
            body: preview.body,
            createdAtLabel: locale === 'vi' ? 'Vừa xong' : 'Just now',
            read: false,
          },
          ...prev.items,
        ],
      }));
      return `${preview.title} — ${preview.body}`;
    },
    [state.hideLockscreenDetails]
  );

  const unreadCount = state.items.filter((it) => !it.read).length;

  return (
    <NotificationsContext.Provider
      value={{
        ...state,
        unreadCount,
        setWebPushEnabled,
        setEmailAnniversaryEnabled,
        setHideLockscreenDetails,
        markAllRead,
        sendTestNotification,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}
