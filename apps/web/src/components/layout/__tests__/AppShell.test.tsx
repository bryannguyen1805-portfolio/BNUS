import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AppShell } from '../AppShell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('AppShell responsive bilingual navigation', () => {
  it('renders all 5 primary navigation tabs in Vietnamese and switches live to English', () => {
    window.localStorage.clear();
    render(
      <ThemeProvider>
        <LocaleProvider>
          <AppShell>
            <div>Main Content</div>
          </AppShell>
        </LocaleProvider>
      </ThemeProvider>
    );

    expect(screen.getAllByText('Together').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Bản đồ').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Ngày bên nhau').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Kỷ niệm').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cài đặt').length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /switch to english|chuyển sang english/i })[0]);

    expect(screen.getAllByText('Map').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Days').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Memories').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Settings').length).toBeGreaterThan(0);
  });
});
