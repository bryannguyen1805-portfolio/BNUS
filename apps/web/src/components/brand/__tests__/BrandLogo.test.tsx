import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrandLogo } from '../BrandLogo';

describe('BrandLogo (official BNUS assets)', () => {
  it('renders official horizontal Light SVG logo by default', () => {
    render(<BrandLogo variant="horizontal" theme="light" />);
    const img = screen.getByRole('img', { name: /bnus/i });
    expect(img).toHaveAttribute('src', '/brand/BNUS_Logo_Horizontal_Light.svg');
  });

  it('renders official compact Dark SVG logo when theme is dark', () => {
    render(<BrandLogo variant="compact" theme="dark" />);
    const img = screen.getByRole('img', { name: /bnus/i });
    expect(img).toHaveAttribute('src', '/brand/BNUS_Logo_Compact_Dark.svg');
  });

  it('renders official gradient monogram mark for compact badges', () => {
    render(<BrandLogo variant="mark" theme="light" />);
    const img = screen.getByRole('img', { name: /bnus/i });
    expect(img).toHaveAttribute('src', '/brand/BNUS_Monogram_Gradient.svg');
  });
});
