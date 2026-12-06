import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { CoupleDataProvider } from '@/providers/CoupleDataProvider';
import { MapProvider } from '@/providers/MapProvider';
import { RitualsProvider } from '@/providers/RitualsProvider';
import MapPage from '../page';

vi.mock('@/components/map/BnusMapCanvas', () => ({
  BnusMapCanvas: () => <div data-testid="mock-map-canvas" />,
}));

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <CoupleDataProvider>
            <MapProvider>
              <RitualsProvider>{ui}</RitualsProvider>
            </MapProvider>
          </CoupleDataProvider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('MapPage (3A Consent, Optional Distance Line & 6A Food Pins)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('starts with location OFF by default and requires Just-in-time Consent before enabling Approximate mode', () => {
    render(wrap(<MapPage />));
    fireEvent.click(screen.getByRole('button', { name: 'Gần đúng' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/xác nhận chia sẻ vị trí tự nguyện/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /tôi đồng ý bật/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('allows toggling the optional distance line and pinning a new food spot with Google Maps deeplink', () => {
    render(wrap(<MapPage />));

    const toggle = screen.getByRole('switch', { name: 'Toggle distance line' });
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(screen.getByRole('button', { name: /ghim quán mới/i }));
    fireEvent.change(screen.getByLabelText('Place name'), { target: { value: 'Bánh Cuốn Tây Hồ' } });
    fireEvent.click(screen.getByRole('button', { name: /xác nhận/i }));

    expect(screen.getAllByText('Bánh Cuốn Tây Hồ').length).toBeGreaterThan(0);
    const dirLink = screen.getByRole('link', { name: /chỉ đường google maps bánh cuốn tây hồ/i });
    expect(dirLink).toHaveAttribute('href', expect.stringContaining('https://www.google.com/maps/dir/?api=1&destination='));
  });
});
