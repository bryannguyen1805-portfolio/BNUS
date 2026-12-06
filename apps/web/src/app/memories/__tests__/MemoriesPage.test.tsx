import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { MemoriesProvider } from '@/providers/MemoriesProvider';
import { Phase10Provider } from '@/providers/Phase10Provider';
import MemoriesPage from '../page';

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

describe('MemoriesPage (Author Filter, Vertical Timeline, Original Quality & Retry)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('filters memories by partner (Krystal) and private visibility', () => {
    render(wrap(<MemoriesPage />));
    expect(screen.getByText('Chuyến đi Đà Lạt cuối thu')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /của thư/i }));
    expect(screen.queryByText('Chuyến đi Đà Lạt cuối thu')).not.toBeInTheDocument();
    expect(screen.getByText('Date tối Quận 7 — Hồ Bán Nguyệt')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /riêng tư/i }));
    expect(screen.getByText('Ghi chú quà bất ngờ kỷ niệm 5 năm')).toBeInTheDocument();
  });

  it('preserves title and caption on upload error and succeeds on Retry', async () => {
    render(wrap(<MemoriesPage />));
    fireEvent.click(screen.getByRole('button', { name: /đăng kỷ niệm mới/i }));

    fireEvent.change(screen.getByLabelText('Memory title'), { target: { value: 'Cà phê sáng cuối tuần' } });
    fireEvent.change(screen.getByLabelText('Memory caption'), { target: { value: 'Giữ nguyên caption khi lỗi mạng' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: /lưu lên byo google drive/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Memory caption')).toHaveValue('Giữ nguyên caption khi lỗi mạng');

    fireEvent.click(screen.getByRole('button', { name: /thử tải lên lại/i }));
    await waitFor(() => {
      expect(screen.getByText('Cà phê sáng cuối tuần')).toBeInTheDocument();
    });
  });

  it('opens an album to show all photos in chronological timeline and appends new photos', async () => {
    render(wrap(<MemoriesPage />));
    fireEvent.click(screen.getByRole('button', { name: 'Chuyến đi Đà Lạt cuối thu' }));

    expect(screen.getByText(/6h sáng uống cacao nóng/i)).toBeInTheDocument();
    expect(screen.getByText(/Bánh căn nóng giòn/i)).toBeInTheDocument();
    expect(screen.getByText(/Hoàng hôn Cầu Đất/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /thêm ảnh vào album này/i }));
    fireEvent.change(screen.getByLabelText('New photo caption'), { target: { value: 'Lẩu gà lá é buổi tối' } });
    fireEvent.click(screen.getByRole('button', { name: /lưu vào album/i }));

    await waitFor(() => {
      expect(screen.getByText('Lẩu gà lá é buổi tối')).toBeInTheDocument();
    });
  });
});
