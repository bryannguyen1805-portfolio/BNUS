import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import PairPage from '../page';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>{ui}</AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('PairPage (Exact-match Username Search & 8-char Invite Code)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('finds exact username @krystal.thu without exposing email', async () => {
    render(wrap(<PairPage />));

    fireEvent.change(screen.getByLabelText('Partner username'), { target: { value: '@krystal.thu' } });
    fireEvent.click(screen.getByRole('button', { name: /^tìm$/i }));

    await waitFor(() => {
      expect(screen.getByText('Minh Thư (Krystal)')).toBeInTheDocument();
    });
    expect(screen.queryByText(/private\.local/i)).not.toBeInTheDocument();
  });
});
