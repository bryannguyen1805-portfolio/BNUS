import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@/providers/ThemeProvider';
import { LocaleProvider } from '@/providers/LocaleProvider';
import { AuthProvider } from '@/providers/AuthProvider';
import RegisterPage from '../register/page';

function wrap(ui: React.ReactNode) {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>{ui}</AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}

describe('RegisterPage (1B Email + Password + Username)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('rejects weak password and succeeds with valid registration showing verification notice', async () => {
    render(wrap(<RegisterPage />));

    fireEvent.change(screen.getByLabelText(/tên hiển thị/i), { target: { value: 'Quang Trí' } });
    fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'bryan.tri' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'bryan@bnus.app' } });
    fireEvent.change(screen.getByLabelText(/mật khẩu/i), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: /đăng ký tài khoản/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/password_too_short/i);
    });

    fireEvent.change(screen.getByLabelText(/mật khẩu/i), { target: { value: 'bnus2026' } });
    fireEvent.click(screen.getByRole('button', { name: /đăng ký tài khoản/i }));

    await waitFor(() => {
      expect(screen.getByText(/kiểm tra hộp thư để xác minh email/i)).toBeInTheDocument();
    });
  });
});
