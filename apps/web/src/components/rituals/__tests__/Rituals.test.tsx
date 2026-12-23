import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDailyPromptForDate, getTodayIsoInTimezone } from '@bnus/core';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CoupleDataProvider } from '@/providers/CoupleDataProvider';
import { MemoriesProvider } from '@/providers/MemoriesProvider';
import { RitualsProvider } from '@/providers/RitualsProvider';
import { DailyQuestionCard } from '../DailyQuestionCard';
import { TactilePulseBar } from '../TactilePulseBar';
import { TodaysFrameCard } from '../TodaysFrameCard';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <CoupleDataProvider>
            <MemoriesProvider>
              <RitualsProvider>{ui}</RitualsProvider>
            </MemoriesProvider>
          </CoupleDataProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('Phase 08 Rituals UI (Daily Question, Tactile Pulse & Curated Frames)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('records a Daily Question pick & guess, locks answer, and keeps partner answer hidden until both pick', () => {
    render(wrap(<DailyQuestionCard />));
    expect(screen.getByText(/Bạn nghiêng về bên nào/i)).toBeInTheDocument();

    const todayPrompt = getDailyPromptForDate(getTodayIsoInTimezone());
    fireEvent.click(screen.getByRole('button', { name: new RegExp(todayPrompt.optionAVi, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: new RegExp(todayPrompt.optionBVi, 'i') }));
    fireEvent.click(screen.getByRole('button', { name: /Chốt & Giữ bí mật/i }));

    expect(screen.getByText(/Đã giữ bí mật/i)).toBeInTheDocument();
  });

  it('increments daily touch counter on Micro-Burst click and renders all 4 Curated Frame styles', () => {
    render(
      wrap(
        <>
          <TactilePulseBar />
          <TodaysFrameCard />
        </>
      )
    );

    expect(screen.getByText(/^0 chạm$/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Send Love burst' }));
    expect(screen.getByText(/^1 chạm$/i)).toBeInTheDocument();
    expect(screen.getByText(/Chạm để mở Camera ngay/i)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Minimal Clean' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Classic Polaroid' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '35mm Film' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Soft Pastel' })).toBeInTheDocument();
  });
});
