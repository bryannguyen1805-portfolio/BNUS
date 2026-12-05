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

interface SandboxState {
  user: UserProfile | null;
  partner: PublicProfile | null;
  coupleSpace: CoupleSpace | null;
  pendingInvitation: PendingInvitation | null;
  deletionRequestedAt: string | null;
}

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

const INITIAL_SANDBOX: SandboxState = {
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
  user: UserProfile | null;
  partner: PublicProfile | null;
  coupleSpace: CoupleSpace | null;
  pendingInvitation: PendingInvitation | null;
  deletionRequestedAt: string | null;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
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
  leaveCoupleSpace: () => Promise<void>;
  requestAccountDeletion: () => Promise<void>;
  cancelAccountDeletion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const mode: 'live' | 'sandbox' = isSupabaseConfigured() ? 'live' : 'sandbox';

  const [sandbox, setSandbox] = useState<SandboxState>(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      try {
        const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
        if (raw) return JSON.parse(raw) as SandboxState;
      } catch {
        // ignore invalid local cache
      }
    }
    return INITIAL_SANDBOX;
  });

  useEffect(() => {
    if (mode === 'sandbox' && typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(sandbox));
    }
  }, [mode, sandbox]);

  const login = useCallback(
    async (email: string, password: string) => {
      if (!email.includes('@')) return { ok: false, error: 'Invalid email' };
      const pwdCheck = validatePassword(password);
      if (!pwdCheck.valid) return { ok: false, error: pwdCheck.reason };

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        if (!client) return { ok: false, error: 'Supabase not configured' };
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) return { ok: false, error: error.message };
        return { ok: true };
      }

      const cleanEmail = email.trim().toLowerCase();
      if (cleanEmail === 'bryan@bnus.app') {
        setSandbox(INITIAL_SANDBOX);
        return { ok: true };
      }

      // Isolated account for any other email (starts clean & unpaired)
      const localPart = cleanEmail.split('@')[0].replace(/[^a-z0-9._]/g, '').slice(0, 20) || 'user';
      setSandbox({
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
    [mode]
  );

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
        const { error } = await client.auth.signUp({
          email: input.email.trim().toLowerCase(),
          password: input.password,
          options: {
            data: {
              username: cleanUsername,
              display_name: input.displayName.trim(),
            },
          },
        });
        if (error) return { ok: false, error: error.message };
        return { ok: true, needsEmailVerification: true };
      }

      setSandbox({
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
    [mode]
  );

  const logout = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      await client?.auth.signOut();
    }
    setSandbox((prev) => ({ ...prev, user: null }));
  }, [mode]);

  const updateProfile = useCallback(
    async (input: { displayName: string; username: string }) => {
      const uCheck = validateUsername(input.username);
      if (!uCheck.valid) return { ok: false, error: `username_${uCheck.reason}` };
      const cleanUsername = normalizeUsername(input.username);
      if (mode === 'live' && sandbox.user) {
        const client = getBrowserSupabaseClient();
        const { error } = await client!
          .from('profiles')
          .update({ display_name: input.displayName.trim(), username: cleanUsername })
          .eq('id', sandbox.user.id);
        if (error) return { ok: false, error: error.message };
      }
      setSandbox((prev) =>
        prev.user
          ? {
              ...prev,
              user: { ...prev.user, displayName: input.displayName.trim(), username: cleanUsername },
            }
          : prev
      );
      return { ok: true };
    },
    [mode, sandbox.user]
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
        (item) => item.username === normalized && item.id !== sandbox.user?.id
      );
      return found ? maskPublicProfile(found) : null;
    },
    [mode, sandbox.user?.id]
  );

  const sendUsernameRequest = useCallback(
    async (target: PublicProfile) => {
      if (!sandbox.user) return { ok: false, error: 'not_authenticated' };
      if (target.id === sandbox.user.id) return { ok: false, error: 'self_invite' };
      if (sandbox.coupleSpace?.status === 'active') return { ok: false, error: 'already_paired' };

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { error } = await client!.rpc('create_username_request', { target_user_id: target.id });
        if (error) return { ok: false, error: error.message };
      }

      setSandbox((prev) => ({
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
    [mode, sandbox.user, sandbox.coupleSpace]
  );

  const createInviteCode = useCallback(async () => {
    if (!sandbox.user) return { ok: false, error: 'not_authenticated' };
    if (sandbox.coupleSpace?.status === 'active') return { ok: false, error: 'already_paired' };

    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      const { data, error } = await client!.rpc('create_invite_code');
      if (error) return { ok: false, error: error.message };
      return { ok: true, code: data?.code };
    }

    const code = generateInviteCode();
    setSandbox((prev) => ({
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
  }, [mode, sandbox.user, sandbox.coupleSpace]);

  const revokePendingInvitation = useCallback(async () => {
    if (mode === 'live' && sandbox.pendingInvitation) {
      const client = getBrowserSupabaseClient();
      await client!.rpc('revoke_invitation', { inv_id: sandbox.pendingInvitation.id });
    }
    setSandbox((prev) => ({ ...prev, pendingInvitation: null }));
  }, [mode, sandbox.pendingInvitation]);

  const acceptInvitationCode = useCallback(
    async (codeOrId: string) => {
      const normalized = normalizeInviteCode(codeOrId);
      if (!codeOrId.startsWith('inv-') && !isValidInviteCode(normalized)) {
        return { ok: false, error: 'invalid_code_format' };
      }

      if (mode === 'live') {
        const client = getBrowserSupabaseClient();
        const { error } = await client!.rpc('accept_invitation', { inv_id_or_code: normalized });
        if (error) return { ok: false, error: error.message };
      }

      setSandbox((prev) => ({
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
    [mode]
  );

  const leaveCoupleSpace = useCallback(async () => {
    if (mode === 'live' && sandbox.coupleSpace) {
      const client = getBrowserSupabaseClient();
      await client!.rpc('leave_couple_space', { target_space_id: sandbox.coupleSpace.id });
    }
    setSandbox((prev) => ({
      ...prev,
      coupleSpace: prev.coupleSpace
        ? { ...prev.coupleSpace, status: 'archived', archivedAt: new Date().toISOString() }
        : null,
      partner: null,
    }));
  }, [mode, sandbox.coupleSpace]);

  const requestAccountDeletion = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      await client!.rpc('request_account_deletion');
    }
    setSandbox((prev) => ({
      ...prev,
      deletionRequestedAt: new Date().toISOString(),
      coupleSpace: prev.coupleSpace
        ? { ...prev.coupleSpace, status: 'archived', archivedAt: new Date().toISOString() }
        : null,
    }));
  }, [mode]);

  const cancelAccountDeletion = useCallback(async () => {
    if (mode === 'live') {
      const client = getBrowserSupabaseClient();
      await client!.rpc('cancel_account_deletion');
    }
    setSandbox((prev) => ({ ...prev, deletionRequestedAt: null }));
  }, [mode]);

  return (
    <AuthContext.Provider
      value={{
        mode,
        user: sandbox.user,
        partner: sandbox.partner,
        coupleSpace: sandbox.coupleSpace,
        pendingInvitation: sandbox.pendingInvitation,
        deletionRequestedAt: sandbox.deletionRequestedAt,
        login,
        register,
        logout,
        updateProfile,
        searchByExactUsername,
        sendUsernameRequest,
        createInviteCode,
        revokePendingInvitation,
        acceptInvitationCode,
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
