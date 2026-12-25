'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  generateInviteCode,
  getBrowserSupabaseClient,
  isSupabaseConfigured,
  isValidInviteCode,
  maskPublicProfile,
  normalizeInviteCode,
  normalizeUsername,
  validatePassword,
  validateUsername,
  type PublicProfile,
} from '@bnus/api';
import type { CoupleSpace, UserProfile } from '@bnus/core';

const SANDBOX_STORAGE_KEY = 'bnus-sandbox-auth-v1';

export interface PendingInvitation {
  id: string;
  kind: 'username_request' | 'invite_code';
  inviterId: string;
  inviterName: string;
  inviteeUsername?: string;
  code?: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  expiresAt: string;
}

interface AuthState {
  user: UserProfile | null;
  partner: PublicProfile | null;
  coupleSpace: CoupleSpace | null;
  pendingInvitation: PendingInvitation | null;
  deletionRequestedAt: string | null;
}

const EMPTY_AUTH_STATE: AuthState = {
  user: null,
  partner: null,
  coupleSpace: null,
  pendingInvitation: null,
  deletionRequestedAt: null,
};

const DEFAULT_SANDBOX_DIRECTORY: (PublicProfile & { email: string })[] = [
  {
    id: 'usr-krystal',
    username: 'krystal.thu',
    displayName: 'Minh Thư (Krystal)',
    email: 'krystal@private.local',
  },
  {
    id: 'usr-bryan',
    username: 'bryan.tri',
    displayName: 'Quang Trí (Bryan)',
    email: 'bryan@private.local',
  },
];

const INITIAL_SANDBOX: AuthState = {
  user: {
    id: 'usr-bryan',
    email: 'bryan@bnus.app',
    emailVerified: true,
    username: 'bryan.tri',
    displayName: 'Quang Trí (Bryan)',
    locale: 'vi',
    theme: 'light',
    planTier: 'free',
  },
  partner: {
    id: 'usr-krystal',
    username: 'krystal.thu',
    displayName: 'Minh Thư (Krystal)',
  },
  coupleSpace: {
    id: 'spc-bryan-krystal',
    spaceType: 'couple',
    status: 'active',
    relationshipStartDate: '2022-08-02',
    timezone: 'Asia/Ho_Chi_Minh',
    archivedAt: null,
  },
  pendingInvitation: null,
  deletionRequestedAt: null,
};

interface AuthContextValue {
  mode: 'live' | 'sandbox';
  loading: boolean;
  user: UserProfile | null;
  partner: PublicProfile | null;
  coupleSpace: CoupleSpace | null;
  pendingInvitation: PendingInvitation | null;
  deletionRequestedAt: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  register: (input: {
    email: string;
    password: string;
    displayName: string;
    username: string;
  }) => Promise<{ ok: boolean; error?: string; needsEmailVerification?: boolean }>;
  logout: () => Promise<void>;
  updateProfile: (input: { displayName: string; username: string }) => Promise<{ ok: boolean; error?: string }>;
  searchByExactUsername: (q: string) => Promise<PublicProfile | null>;
  sendUsernameRequest: (target: PublicProfile) => Promise<{ ok: boolean; error?: string }>;
  createInviteCode: () => Promise<{ ok: boolean; code?: string; error?: string }>;
  revokePendingInvitation: () => Promise<void>;
  acceptInvitationCode: (codeOrId: string) => Promise<{ ok: boolean; error?: string }>;
  startSoloSandbox: () => Promise<{ ok: boolean; error?: string }>;
  leaveCoupleSpace: () => Promise<void>;
  requestAccountDeletion: () => Promise<void>;
  cancelAccountDeletion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LIVE_AUTH_CACHE_KEY = 'bnus-live-auth-cache-v1';

function readLiveAuthCache(): AuthState | null {
  if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') return null;
  try {
    const raw = window.localStorage.getItem(LIVE_AUTH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthState;
    return parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

function writeLiveAuthCache(next: AuthState | null) {
  if (typeof window === 'undefined' || typeof window.localStorage?.setItem !== 'function') return;
  try {
    if (!next || !next.user) {
      window.localStorage.removeItem(LIVE_AUTH_CACHE_KEY);
    } else {
      window.localStorage.setItem(LIVE_AUTH_CACHE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const mode: 'live' | 'sandbox' = isSupabaseConfigured() ? 'live' : 'sandbox';
  const [loading, setLoading] = useState<boolean>(mode === 'live');

  const [state, setState] = useState<AuthState>(() => {
    if (mode === 'live') {
      return EMPTY_AUTH_STATE;
    }
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      try {
        const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
        if (raw) return JSON.parse(raw) as AuthState;
      } catch {
        // ignore invalid local cache
      }
    }
    return INITIAL_SANDBOX;
  });

  // Stale-while-revalidate: paint cached live session immediately on mount (~2ms) before network finishes
  useEffect(() => {
    if (mode !== 'live') return;
    const cached = readLiveAuthCache();
    if (cached) {
      setState(cached);
      setLoading(false);
    }
  }, [mode]);

  const hydrateLiveSession = useCallback(async () => {
    if (mode !== 'live') return;
    const client = getBrowserSupabaseClient();
    if (!client) {
      writeLiveAuthCache(null);
      setState(EMPTY_AUTH_STATE);
      setLoading(false);
      return;
    }

    try {
      const { data: sessionData } = await client.auth.getSession();
      const authUser = sessionData.session?.user;
      if (!authUser) {
        writeLiveAuthCache(null);
        setState(EMPTY_AUTH_STATE);
        setLoading(false);
        return;
      }

      // 1. Load own profile, space memberships, and pending invitation in parallel
      const [profileRes, membershipsRes, invRes] = await Promise.all([
        client
          .from('profiles')
          .select('id, username, display_name, locale, theme, plan_tier, deleted_at')
          .eq('id', authUser.id)
          .maybeSingle(),
        client
          .from('space_members')
          .select('space_id, status')
          .eq('user_id', authUser.id),
        client
          .from('invitations')
          .select('id, kind, inviter_id, invitee_id, code, status, expires_at')
          .or(`inviter_id.eq.${authUser.id},invitee_id.eq.${authUser.id}`)
          .eq('status', 'pending')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1),
      ]);

      let profileRow = profileRes.data;

      if (!profileRow) {
        const fallbackUsername =
          normalizeUsername(
            (authUser.user_metadata?.username as string | undefined) ??
              authUser.email?.split('@')[0] ??
              `bnus_${authUser.id.slice(0, 6)}`
          ) || `bnus_${authUser.id.slice(0, 6)}`;
        const fallbackDisplay =
          (authUser.user_metadata?.display_name as string | undefined)?.trim() ||
          (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
          (authUser.user_metadata?.name as string | undefined)?.trim() ||
          fallbackUsername;

        const { data: inserted } = await client
          .from('profiles')
          .upsert(
            {
              id: authUser.id,
              username: fallbackUsername.length >= 3 ? fallbackUsername : `${fallbackUsername}01`,
              display_name: fallbackDisplay,
            },
            { onConflict: 'id' }
          )
          .select('id, username, display_name, locale, theme, plan_tier, deleted_at')
          .maybeSingle();
        profileRow = inserted;
      }

      const userProfile: UserProfile = {
        id: authUser.id,
        email: authUser.email ?? '',
        emailVerified: Boolean(authUser.email_confirmed_at),
        username: profileRow?.username ?? `bnus_${authUser.id.slice(0, 6)}`,
        displayName: profileRow?.display_name ?? authUser.email?.split('@')[0] ?? 'BNUS User',
        locale: (profileRow?.locale as 'vi' | 'en') ?? 'vi',
        theme: (profileRow?.theme as 'light' | 'dark' | 'system') ?? 'light',
        planTier: (profileRow?.plan_tier as 'free' | 'plus') ?? 'free',
      };

      // 2. Load Couple Space + partner in parallel
      let coupleSpace: CoupleSpace | null = null;
      let partner: PublicProfile | null = null;

      const spaceIds = (membershipsRes.data ?? []).map((m) => m.space_id);
      if (spaceIds.length > 0) {
        const [{ data: spacesRows }, { data: membersInFirstSpace }] = await Promise.all([
          client
            .from('spaces')
            .select('id, space_type, status, relationship_start_date, timezone, archived_at')
            .in('id', spaceIds)
            .order('created_at', { ascending: false }),
          client
            .from('space_members')
            .select('space_id, user_id')
            .in('space_id', spaceIds)
            .neq('user_id', authUser.id),
        ]);

        const chosen =
          (spacesRows ?? []).find((s) => s.status === 'active') ??
          (spacesRows ?? []).find((s) => s.status === 'solo_draft') ??
          (spacesRows ?? [])[0] ??
          null;

        if (chosen) {
          coupleSpace = {
            id: chosen.id,
            spaceType: chosen.space_type,
            status: chosen.status,
            relationshipStartDate: chosen.relationship_start_date ?? null,
            timezone: chosen.timezone ?? 'Asia/Ho_Chi_Minh',
            archivedAt: chosen.archived_at ?? null,
          };

          if (chosen.status === 'active') {
            const partnerId = (membersInFirstSpace ?? []).find((m) => m.space_id === chosen.id)?.user_id;
            if (partnerId) {
              const { data: partnerRow } = await client
                .from('profiles')
                .select('id, username, display_name')
                .eq('id', partnerId)
                .maybeSingle();

              if (partnerRow) {
                partner = maskPublicProfile({
                  id: partnerRow.id,
                  username: partnerRow.username,
                  displayName: partnerRow.display_name,
                });
              }
            }
          }
        }
      }

      // 3. Map latest pending invitation
      let pendingInvitation: PendingInvitation | null = null;
      const latestInv = invRes.data?.[0];
      if (latestInv) {
        pendingInvitation = {
          id: latestInv.id,
          kind: latestInv.kind,
          inviterId: latestInv.inviter_id,
          inviterName: latestInv.inviter_id === authUser.id ? userProfile.displayName : 'Partner',
          code: latestInv.code ?? undefined,
          status: latestInv.status,
          expiresAt: latestInv.expires_at,
        };
      }

      const nextState: AuthState = {
        user: userProfile,
        partner,
        coupleSpace,
        pendingInvitation,
        deletionRequestedAt: profileRow?.deleted_at ?? null,
      };
      writeLiveAuthCache(nextState);
      setState(nextState);
      if (coupleSpace?.id && sessionData.session?.access_token && typeof fetch === 'function') {
        void fetch(`/api/drive/status?spaceId=${encodeURIComponent(coupleSpace.id)}`, {
          headers: { Authorization: `Bearer ${sessionData.session.access_token}` },
        }).catch(() => {});
      }
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'live') return;
    const client = getBrowserSupabaseClient();
    if (!client) return;

    void hydrateLiveSession();

    const { data: subscription } = client.auth.onAuthStateChange(() => {
      void hydrateLiveSession();
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, [mode, hydrateLiveSession]);

  useEffect(() => {
    if (mode === 'sandbox' && typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(state));
    }
  }, [mode, state]);

  const notifyAuthAudit = useCallback(
    async (
      event: 'register' | 'login' | 'logout' | 'paired',
      extra?: {
        email?: string;
        username?: string;
        displayName?: string;
        pairedStatus?: 'paired' | 'unpaired' | 'archived';
        planTier?: string;
      }
    ) => {
      if (typeof fetch !== 'function') return;
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (mode === 'live') {
          const client = getBrowserSupabaseClient();
          const { data } = (await client?.auth.getSession()) ?? { data: { session: null } };
          if (data.session?.access_token) {
            headers.Authorization = `Bearer ${data.session.access_token}`;
          }
        }
        void fetch('/api/audit/auth-sync', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            event,
            email: extra?.email ?? state.user?.email,
            username: extra?.username ?? state.user?.username,
            displayName: extra?.displayName ?? state.user?.displayName,
            pairedStatus:
              extra?.pairedStatus ??
              (state.coupleSpace?.status === 'active'
                ? 'paired'
                : state.coupleSpace?.status === 'archived'
                  ? 'archived'
                  : 'unpaired'),
            planTier: extra?.planTier ?? state.user?.planTier ?? 'free',
            mode,
          }),
        }).catch(() => {});
      } catch {
        // Non-blocking audit hook: never interrupt auth flow
      }
    },
    [mode, state.user, state.coupleSpace]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      if (!email.includes('@')) return { ok: false, error: 'Invalid email' };
      const pwdCheck = validatePassword(password);
      if (!pwdCheck.valid) return { ok: false, error: pwdCheck.reason };

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'Supabase not configured' };
        const { error } = await client.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) return { ok: false, error: error.message };
        await hydrateLiveSession();
        void notifyAuthAudit('login', { email: email.trim().toLowerCase() });
        return { ok: true };
      }

      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail === 'bryan@bnus.app') {
        setState(INITIAL_SANDBOX);
        return { ok: true };
      }

      // Isolated account for any other email (starts clean & unpaired)
      const localPart = cleanEmail.split('@')[0].replace(/[^a-z0-9._]/g, '').slice(0, 20) || 'user';
      setState({
        user: {
          id: `usr-${localPart}`,
          email: cleanEmail,
          emailVerified: true,
          username: localPart.length >= 3 ? localPart : `${localPart}01`,
          displayName: localPart,
          locale: 'vi',
          theme: 'light',
          planTier: 'free',
        },
        partner: null,
        coupleSpace: null,
        pendingInvitation: null,
        deletionRequestedAt: null,
      });
      return { ok: true };
    },
    [mode, hydrateLiveSession, notifyAuthAudit]
  );

  const loginWithGoogle = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      if (!client) return { ok: false, error: 'Supabase not configured' };
      const redirectTo =
        typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    }

    setState(INITIAL_SANDBOX);
    return { ok: true };
  }, [mode]);

  const register = useCallback(
    async (input: { email: string; password: string; displayName: string; username: string }) => {
      if (!input.email.includes('@')) return { ok: false, error: 'Invalid email' };
      const uCheck = validateUsername(input.username);
      if (!uCheck.valid) return { ok: false, error: `username_${uCheck.reason}` };
      const pCheck = validatePassword(input.password);
      if (!pCheck.valid) return { ok: false, error: `password_${pCheck.reason}` };

      const cleanUsername = normalizeUsername(input.username);

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'Supabase not configured' };
        const redirectTo =
          typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
        const { data, error } = await client.auth.signUp({
          email: input.email.trim().toLowerCase(),
          password: input.password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              username: cleanUsername,
              display_name: input.displayName.trim(),
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        if (data.session) {
          await hydrateLiveSession();
          void notifyAuthAudit('register', {
            email: input.email.trim().toLowerCase(),
            username: cleanUsername,
            displayName: input.displayName.trim(),
            pairedStatus: 'unpaired',
          });
          return { ok: true, needsEmailVerification: false };
        }
        void notifyAuthAudit('register', {
          email: input.email.trim().toLowerCase(),
          username: cleanUsername,
          displayName: input.displayName.trim(),
          pairedStatus: 'unpaired',
        });
        return { ok: true, needsEmailVerification: true };
      }

      setState({
        user: {
          id: `usr-${Date.now()}`,
          email: input.email.trim().toLowerCase(),
          emailVerified: true,
          username: cleanUsername,
          displayName: input.displayName.trim() || cleanUsername,
          locale: 'vi',
          theme: 'light',
          planTier: 'free',
        },
        partner: null,
        coupleSpace: null,
        pendingInvitation: null,
        deletionRequestedAt: null,
      });
      return { ok: true, needsEmailVerification: true };
    },
    [mode, hydrateLiveSession, notifyAuthAudit]
  );

  const logout = useCallback(async () => {
    if (mode === 'live') {
      await notifyAuthAudit('logout');
      const client = getBrowserSupabaseClient();
      await client?.auth.signOut();
      writeLiveAuthCache(null);
      setState(EMPTY_AUTH_STATE);
      return;
    }
    setState((prev) => ({ ...prev, user: null }));
  }, [mode, notifyAuthAudit]);

  const updateProfile = useCallback(
    async (input: { displayName: string; username: string }) => {
      const uCheck = validateUsername(input.username);
      if (!uCheck.valid) return { ok: false, error: `username_${uCheck.reason}` };
      const cleanUsername = normalizeUsername(input.username);
      if (mode === 'live' && state.user) {
        const client = getBrowserSupabaseClient();
        const { error } = await client!
          .from('profiles')
          .update({ display_name: input.displayName.trim(), username: cleanUsername })
          .eq('id', state.user.id);
        if (error) return { ok: false, error: error.message };
        await hydrateLiveSession();
        return { ok: true };
      }
      setState((prev) =>
        prev.user
          ? {
              ...prev,
              user: { ...prev.user, displayName: input.displayName.trim(), username: cleanUsername },
            }
          : prev
      );
      return { ok: true };
    },
    [mode, state.user, hydrateLiveSession]
  );

  const searchByExactUsername = useCallback(
    async (q: string): Promise<PublicProfile | null> => {
      const normalized = normalizeUsername(q);
      if (normalized.length < 3) return null;

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { data } = await client!.rpc('search_profile_by_username', { q: normalized });
        const row = Array.isArray(data) ? data[0] : null;
        if (!row) return null;
        return maskPublicProfile({
          id: row.id,
          username: row.username,
          displayName: row.display_name,
          avatarUrl: row.avatar_url ?? undefined,
        });
      }

      const found = DEFAULT_SANDBOX_DIRECTORY.find(
        (item) => item.username === normalized && item.id !== state.user?.id
      );
      return found ? maskPublicProfile(found) : null;
    },
    [mode, state.user?.id]
  );

  const sendUsernameRequest = useCallback(
    async (target: PublicProfile) => {
      if (!state.user) return { ok: false, error: 'not_authenticated' };
      if (target.id === state.user.id) return { ok: false, error: 'self_invite' };
      if (state.coupleSpace?.status === 'active') return { ok: false, error: 'already_paired' };

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { error } = await client!.rpc('create_username_request', { target_user_id: target.id });
        if (error) return { ok: false, error: error.message };
        await hydrateLiveSession();
        return { ok: true };
      }

      setState((prev) => ({
        ...prev,
        pendingInvitation: {
          id: `inv-${Date.now()}`,
          kind: 'username_request',
          inviterId: prev.user!.id,
          inviterName: prev.user!.displayName,
          inviteeUsername: target.username,
          status: 'pending',
          expiresAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
        },
      }));
      return { ok: true };
    },
    [mode, state.user, state.coupleSpace, hydrateLiveSession]
  );

  const createInviteCode = useCallback(async () => {
    if (!state.user) return { ok: false, error: 'not_authenticated' };
    if (state.coupleSpace?.status === 'active') return { ok: false, error: 'already_paired' };

    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      const { data, error } = await client!.rpc('create_invite_code');
      if (error) return { ok: false, error: error.message };
      await hydrateLiveSession();
      return { ok: true, code: data?.code };
    }

    const code = generateInviteCode();
    setState((prev) => ({
      ...prev,
      pendingInvitation: {
        id: `inv-${Date.now()}`,
        kind: 'invite_code',
        inviterId: prev.user!.id,
        inviterName: prev.user!.displayName,
        code,
        status: 'pending',
        expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
      },
    }));
    return { ok: true, code };
  }, [mode, state.user, state.coupleSpace, hydrateLiveSession]);

  const revokePendingInvitation = useCallback(async () => {
    if (mode === 'live' && state.pendingInvitation) {
      const client = getBrowserSupabaseClient();
      await client!.rpc('revoke_invitation', { inv_id: state.pendingInvitation.id });
      await hydrateLiveSession();
      return;
    }
    setState((prev) => ({ ...prev, pendingInvitation: null }));
  }, [mode, state.pendingInvitation, hydrateLiveSession]);

  const acceptInvitationCode = useCallback(
    async (codeOrId: string) => {
      const trimmed = codeOrId.trim();
      const normalized = normalizeInviteCode(trimmed);
      const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
      if (!trimmed.startsWith('inv-') && !looksLikeUuid && !isValidInviteCode(normalized)) {
        return { ok: false, error: 'invalid_code_format' };
      }

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { error } = await client!.rpc('accept_invitation', {
          inv_id_or_code: looksLikeUuid ? trimmed : normalized,
        });
        if (error) return { ok: false, error: error.message };
        await hydrateLiveSession();
        void notifyAuthAudit('paired', { pairedStatus: 'paired' });
        return { ok: true };
      }

      setState((prev) => ({
        ...prev,
        partner: {
          id: 'usr-krystal',
          username: 'krystal.thu',
          displayName: 'Minh Thư (Krystal)',
        },
        coupleSpace: {
          id: `spc-${Date.now()}`,
          spaceType: 'couple',
          status: 'active',
          relationshipStartDate: '2022-08-02',
          timezone: 'Asia/Ho_Chi_Minh',
          archivedAt: null,
        },
        pendingInvitation: null,
      }));
      return { ok: true };
    },
    [mode, hydrateLiveSession, notifyAuthAudit]
  );

  const startSoloSandbox = useCallback(async () => {
    if (!state.user) return { ok: false, error: 'not_authenticated' };
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      const { error } = await client!.rpc('start_solo_sandbox');
      if (error) return { ok: false, error: error.message };
      await hydrateLiveSession();
      return { ok: true };
    }
    setState((prev) => ({
      ...prev,
      coupleSpace: {
        id: `spc-solo-${Date.now()}`,
        spaceType: 'couple',
        status: 'solo_draft',
        relationshipStartDate: new Date().toISOString().slice(0, 10),
        timezone: 'Asia/Ho_Chi_Minh',
        archivedAt: null,
      },
    }));
    return { ok: true };
  }, [mode, state.user, hydrateLiveSession]);

  const leaveCoupleSpace = useCallback(async () => {
    if (mode === 'live' && state.coupleSpace) {
      const client = getBrowserSupabaseClient();
      await client!.rpc('leave_couple_space', { target_space_id: state.coupleSpace.id });
      await hydrateLiveSession();
      return;
    }
    setState((prev) => ({
      ...prev,
      coupleSpace: prev.coupleSpace
        ? { ...prev.coupleSpace, status: 'archived', archivedAt: new Date().toISOString() }
        : null,
      partner: null,
    }));
  }, [mode, state.coupleSpace, hydrateLiveSession]);

  const requestAccountDeletion = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      await client!.rpc('request_account_deletion');
      await hydrateLiveSession();
      return;
    }
    setState((prev) => ({
      ...prev,
      deletionRequestedAt: new Date().toISOString(),
      coupleSpace: prev.coupleSpace
        ? { ...prev.coupleSpace, status: 'archived', archivedAt: new Date().toISOString() }
        : null,
    }));
  }, [mode, hydrateLiveSession]);

  const cancelAccountDeletion = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      await client!.rpc('cancel_account_deletion');
      await hydrateLiveSession();
      return;
    }
    setState((prev) => ({ ...prev, deletionRequestedAt: null }));
  }, [mode, hydrateLiveSession]);

  return (
    <AuthContext.Provider
      value={{
        mode,
        loading,
        user: state.user,
        partner: state.partner,
        coupleSpace: state.coupleSpace,
        pendingInvitation: state.pendingInvitation,
        deletionRequestedAt: state.deletionRequestedAt,
        login,
        loginWithGoogle,
        register,
        logout,
        updateProfile,
        searchByExactUsername,
        sendUsernameRequest,
        createInviteCode,
        revokePendingInvitation,
        acceptInvitationCode,
        startSoloSandbox,
        leaveCoupleSpace,
        requestAccountDeletion,
        cancelAccountDeletion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
