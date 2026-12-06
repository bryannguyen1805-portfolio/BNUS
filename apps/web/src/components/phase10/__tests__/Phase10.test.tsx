import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { MemoriesProvider } from '@/providers/MemoriesProvider';
import { Phase10Provider } from '@/providers/Phase10Provider';
import { UsTasteCards } from '../UsTasteCards';
import { BnusPlusCard } from '../BnusPlusCard';
import { TogetherBoothCard } from '../TogetherBoothCard';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <MemoriesProvider>
            <Phase10Provider>{ui}</Phase10Provider>
          </MemoriesProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('Phase 10 UI (Together Booth, Us Taste Cards & BNUS Plus Couple-Pass)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('edits and saves Taste Card with allergy highlight', async () => {
    render(wrap(<UsTasteCards />));
    fireEvent.click(screen.getByRole('button', { name: /Cập nhật gu của tôi/i }));

    fireEvent.change(screen.getByLabelText('Go-to Drink'), {
      target: { value: 'Matcha Latte ít ngọt' },
    });
    fireEvent.change(screen.getByLabelText('Allergies / Dislikes'), {
      target: { value: 'Không ăn hành ngò' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Lưu thẻ gu/i }));

    expect(await screen.findByText('Matcha Latte ít ngọt')).toBeInTheDocument();
    expect(screen.getByText('Không ăn hành ngò')).toBeInTheDocument();
  });

  it('activates BNUS Plus Couple-Pass and renders Together Booth stage', async () => {
    render(
      wrap(
        <>
          <BnusPlusCard />
          <TogetherBoothCard />
        </>
      )
    );

    expect(screen.getByText('Together Booth')).toBeInTheDocument();
    expect(screen.getByText('BNUS Free')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Kích hoạt thử Couple-Pass/i }));
    expect(await screen.findByText('BNUS Plus Active')).toBeInTheDocument();
  });
});
