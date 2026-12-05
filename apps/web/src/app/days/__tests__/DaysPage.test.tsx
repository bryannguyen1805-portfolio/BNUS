import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CoupleDataProvider } from '@/providers/CoupleDataProvider';
import DaysPage from '../page';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <CoupleDataProvider>{ui}</CoupleDataProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('DaysPage (Clean Breakdown, 2A Start Date Proposal & Custom Milestones)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('toggles between total days and Years/Months/Weeks/Days breakdown', () => {
    render(wrap(<DaysPage />));
    expect(screen.getByTestId('total-days-value')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /năm · tháng · tuần · ngày/i }));
    expect(screen.getByTestId('breakdown-grid')).toBeInTheDocument();
  });

  it('creates a 2A start date proposal and updates start date when partner accepts', () => {
    render(wrap(<DaysPage />));
    fireEvent.click(screen.getByRole('button', { name: /đề xuất đổi ngày/i }));
    fireEvent.change(screen.getByLabelText('New start date'), { target: { value: '2022-07-01' } });
    fireEvent.click(screen.getByRole('button', { name: /xác nhận/i }));

    expect(screen.getByText(/đang chờ đối phương xác nhận/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /minh thư đồng ý/i }));
    expect(screen.getByText('01/07/2022')).toBeInTheDocument();
  });

  it('adds a custom milestone to the upcoming list', () => {
    render(wrap(<DaysPage />));
    fireEvent.click(screen.getByRole('button', { name: /thêm cột mốc/i }));
    fireEvent.change(screen.getByLabelText('Milestone title'), { target: { value: 'Chuyến đi Phú Quốc' } });
    fireEvent.change(screen.getByLabelText('Milestone date'), { target: { value: '2026-12-28' } });
    fireEvent.click(screen.getByRole('button', { name: /lưu cột mốc/i }));

    expect(screen.getByText('Chuyến đi Phú Quốc')).toBeInTheDocument();
  });
});
