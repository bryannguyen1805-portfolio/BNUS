import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import { Phase09Provider } from '@/providers/Phase09Provider';
import { CompanionPetCard } from '../CompanionPetCard';
import { LoveLettersCard } from '../LoveLettersCard';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <Phase09Provider>{ui}</Phase09Provider>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('Phase 09 UI (BNUS Companion Pet & Time Capsule Letters)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('feeds Companion Pet (+15 XP) and switches real-time accessories', () => {
    render(wrap(<CompanionPetCard />));
    expect(screen.getByText('Mochi')).toBeInTheDocument();
    expect(screen.getByText('XP 35/100')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cho ăn & Chơi/i }));
    expect(screen.getByText('XP 50/100')).toBeInTheDocument();

    const roseScarfBtn = screen.getByRole('button', { name: /Khăn Soft Rose/i });
    fireEvent.click(roseScarfBtn);
    expect(roseScarfBtn).toBeInTheDocument();
  });

  it('composes and seals a Time Capsule letter', async () => {
    render(wrap(<LoveLettersCard />));
    fireEvent.click(screen.getByRole('button', { name: /Viết thư/i }));

    fireEvent.change(screen.getByLabelText('Letter title'), {
      target: { value: 'Kỷ niệm 5 năm của hai đứa' },
    });
    fireEvent.change(screen.getByLabelText('Letter body'), {
      target: { value: 'Cảm ơn em đã luôn đồng hành cùng anh.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Niêm phong & Gửi/i }));

    expect(await screen.findByText('Kỷ niệm 5 năm của hai đứa')).toBeInTheDocument();

    // Verify letter renders in Timeline and filter by Pinned works
    expect(screen.getByText('Dòng thời gian')).toBeInTheDocument();

    // Pin the letter and verify it appears in Pinned filter
    fireEvent.click(screen.getByRole('button', { name: /Ghim thư/i }));
    fireEvent.click(screen.getByRole('button', { name: /Đã ghim \(1\)/i }));
    expect(screen.getByText('Kỷ niệm 5 năm của hai đứa')).toBeInTheDocument();

    // Open the letter, expand Replies drawer, and post a 2-way reply
    fireEvent.click(screen.getByRole('button', { name: /Mở thư/i }));
    const repliesToggle = await screen.findByRole('button', { name: /Nhắn lại \(0\)/i });
    fireEvent.click(repliesToggle);
    const replyInput = await screen.findByLabelText('Reply text');
    fireEvent.change(replyInput, {
      target: { value: 'Thương anh nhiều lắm!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Gửi$/i }));
    expect(await screen.findByText('Thương anh nhiều lắm!')).toBeInTheDocument();
  });
});
