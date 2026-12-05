import React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { MemoriesProvider } from '@/providers/MemoriesProvider';
import MemoriesPage from '@/app/memories/page';

describe('Account & Couple Space data isolation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows empty pairing gate and leaks ZERO demo data when signed into a new unpaired account', () => {
    window.localStorage.setItem(
      'bnus-sandbox-auth-v1',
      JSON.stringify({
        user: {
          id: 'usr-new',
          email: 'newuser@example.com',
          emailVerified: true,
          username: 'newuser',
          displayName: 'New User',
          locale: 'vi',
          theme: 'light',
          planTier: 'free',
        },
        partner: null,
        coupleSpace: null,
        pendingInvitation: null,
        deletionRequestedAt: null,
      })
    );

    render(
      <ThemeProvider>
        <LocaleProvider>
          <AuthProvider>
            <MemoriesProvider>
              <MemoriesPage />
            </MemoriesProvider>
          </AuthProvider>
        </LocaleProvider>
      </ThemeProvider>
    );

    expect(screen.getByText(/chưa kết nối couple space/i)).toBeInTheDocument();
    expect(screen.queryByText('Chuyến đi Đà Lạt cuối thu')).not.toBeInTheDocument();
  });
});
