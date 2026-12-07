'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getBrowserSupabaseClient } from '@bnus/api';
import { formatNotificationPayload, type NotificationKind } from '@bnus/core';
import { useAuth } from '@/providers/AuthProvider';

const DEMO_SPACE_ID = 'spc-bryan-krystal';

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

async function ensureWebPushSubscription(userId: string) {
  const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  if (
    !vapidKey ||
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    typeof Notification === 'undefined'
  ) {
    return;
  }
  if (Notification.permission === 'denied') return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    if (Notification.permission === 'default') return;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
    }
    const client = getBrowserSupabaseClient();
    await client
      ?.from('notification_preferences')
      .upsert(
        {
          user_id: userId,
          push_subscription: sub.toJSON(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
  } catch {
    // ignore push subscription errors
  }
}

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

const DEMO_NOTIFICATIONS: InAppNotification[] = [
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
];

function createInitialNotificationsState(
  mode: 'live' | 'sandbox',
  userId: string | null,
  spaceId: string | null
): NotificationsState {
  const empty: NotificationsState = {
    webPushEnabled: true,
    emailAnniversaryEnabled: true,
    hideLockscreenDetails: true,
    items: [],
  };

  if (mode === 'live') {
    return empty;
  }

  if (!userId) return empty;
  const key = `bnus-notif-state-${userId}`;
  if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as NotificationsState;
    } catch {
      // ignore invalid local cache
    }
  }

  return {
    ...empty,
    items: spaceId === DEMO_SPACE_ID ? DEMO_NOTIFICATIONS : [],
  };
}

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
  const { mode, user, coupleSpace } = useAuth();
  const userId = user?.id ?? null;
  const spaceId = coupleSpace?.id ?? null;

  const [state, setState] = useState<NotificationsState>(() =>
    createInitialNotificationsState(mode, userId, spaceId)
  );

  // Reset / reload cleanly whenever user or Couple Space changes
  useEffect(() => {
    setState(createInitialNotificationsState(mode, userId, spaceId));
  }, [mode, userId, spaceId]);

  // Hydrate & subscribe Realtime for Supabase notifications & preferences in Live Mode
  useEffect(() => {
    if (mode !== 'live' || !userId) return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    let cancelled = false;
    async function hydrate() {
      const [prefsRes, notifRes] = await Promise.all([
        client!
          .from('notification_preferences')
          .select('web_push_enabled, email_anniversary_enabled, hide_lockscreen_details')
          .eq('user_id', userId!)
          .maybeSingle(),
        client!
          .from('notifications')
          .select('id, kind, title, body, read_at, created_at')
          .eq('user_id', userId!)
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      if (cancelled) return;

      const pushEnabled = prefsRes.data?.web_push_enabled ?? true;
      setState({
        webPushEnabled: pushEnabled,
        emailAnniversaryEnabled: prefsRes.data?.email_anniversary_enabled ?? true,
        hideLockscreenDetails: prefsRes.data?.hide_lockscreen_details ?? true,
        items: (notifRes.data ?? []).map((row) => ({
          id: row.id,
          kind: row.kind as NotificationKind,
          title: row.title,
          body: row.body,
          createdAtLabel: new Date(row.created_at).toLocaleDateString('vi-VN'),
          read: Boolean(row.read_at),
        })),
      });

      if (pushEnabled) {
        void ensureWebPushSubscription(userId!);
      }
    }

    void hydrate();
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    void fetch('/api/notifications/couple-cron').catch(() => {});

    const channel = client
      .channel(`bnus-notifs-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        () => {
          void hydrate();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void client.removeChannel(channel);
    };
  }, [mode, userId]);

  useEffect(() => {
    if (mode !== 'sandbox' || !userId) return;
    if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(`bnus-notif-state-${userId}`, JSON.stringify(state));
    }
  }, [mode, userId, state]);

  const syncPrefsToSupabase = useCallback(
    (next: {
      webPushEnabled: boolean;
      emailAnniversaryEnabled: boolean;
      hideLockscreenDetails: boolean;
    }) => {
      if (mode !== 'live' || !userId) return;
      const client = getBrowserSupabaseClient();
      void client
        ?.from('notification_preferences')
        .upsert(
          {
            user_id: userId,
            web_push_enabled: next.webPushEnabled,
            email_anniversary_enabled: next.emailAnniversaryEnabled,
            hide_lockscreen_details: next.hideLockscreenDetails,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )
        .then(() => {});
    },
    [mode, userId]
  );

  const setWebPushEnabled = useCallback(
    (v: boolean) => {
      setState((prev) => {
        const next = { ...prev, webPushEnabled: v };
        syncPrefsToSupabase(next);
        return next;
      });
      if (v && mode === 'live' && userId && typeof window !== 'undefined' && typeof Notification !== 'undefined') {
        void Notification.requestPermission().then((perm) => {
          if (perm === 'granted') {
            void ensureWebPushSubscription(userId);
          }
        });
      }
    },
    [syncPrefsToSupabase, mode, userId]
  );

  const setEmailAnniversaryEnabled = useCallback(
    (v: boolean) => {
      setState((prev) => {
        const next = { ...prev, emailAnniversaryEnabled: v };
        syncPrefsToSupabase(next);
        return next;
      });
    },
    [syncPrefsToSupabase]
  );

  const setHideLockscreenDetails = useCallback(
    (v: boolean) => {
      setState((prev) => {
        const next = { ...prev, hideLockscreenDetails: v };
        syncPrefsToSupabase(next);
        return next;
      });
    },
    [syncPrefsToSupabase]
  );

  const markAllRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      items: prev.items.map((it) => ({ ...it, read: true })),
    }));
    if (mode === 'live' && userId) {
      const client = getBrowserSupabaseClient();
      void client
        ?.from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', userId)
        .is('read_at', null)
        .then(() => {});
    }
  }, [mode, userId]);

  const sendTestNotification = useCallback(
    (locale: 'vi' | 'en') => {
      const preview = formatNotificationPayload(
        {
          kind: 'memory_shared',
          title: locale === 'vi' ? 'Thông báo thử nghiệm BNUS' : 'BNUS Test Notification',
          body:
            locale === 'vi'
              ? 'Nội dung chi tiết được bảo vệ khi bật ẩn trên màn hình khóa.'
              : 'Detailed content is masked when lock-screen privacy is enabled.',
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
