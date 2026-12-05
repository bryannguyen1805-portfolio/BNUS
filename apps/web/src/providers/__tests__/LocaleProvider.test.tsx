import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LocaleProvider, useI18n } from '../LocaleProvider';

function LocaleProbe() {
  const { locale, t, toggleLocale, formatDate } = useI18n();
  return (
    <div>
      <span data-testid="locale-code">{locale}</span>
      <span data-testid="settings-label">{t.nav.settings}</span>
      <span data-testid="date-label">{formatDate('2022-08-02')}</span>
      <button onClick={toggleLocale}>Switch</button>
    </div>
  );
}

describe('LocaleProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = 'vi';
  });

  it('defaults to vi, switches to en, updates html lang, and persists', () => {
    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>
    );

    expect(screen.getByTestId('locale-code')).toHaveTextContent('vi');
    expect(screen.getByTestId('settings-label')).toHaveTextContent('Cài đặt');
    expect(screen.getByTestId('date-label')).toHaveTextContent('02/08/2022');

    fireEvent.click(screen.getByRole('button', { name: 'Switch' }));

    expect(screen.getByTestId('locale-code')).toHaveTextContent('en');
    expect(screen.getByTestId('settings-label')).toHaveTextContent('Settings');
    expect(screen.getByTestId('date-label')).toHaveTextContent('Aug 02, 2022');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem('bnus-locale')).toBe('en');
  });
});
