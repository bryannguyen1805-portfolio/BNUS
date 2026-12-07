'use client';

import React from 'react';

export interface BrandLogoProps {
  variant?: 'horizontal' | 'compact' | 'stacked' | 'mark';
  theme?: 'light' | 'dark';
  className?: string;
}

const ASSET_MAP = {
  horizontal: {
    light: '/brand/BNUS_Logo_Horizontal_Light.svg',
    dark: '/brand/BNUS_Logo_Horizontal_Dark.svg',
  },
  compact: {
    light: '/brand/BNUS_Logo_Compact_Light.svg',
    dark: '/brand/BNUS_Logo_Compact_Dark.svg',
  },
  stacked: {
    light: '/brand/BNUS_Logo_Stacked_Light.svg',
    dark: '/brand/BNUS_Logo_Stacked_Dark.svg',
  },
  mark: {
    light: '/brand/BNUS_Monogram_Gradient.svg',
    dark: '/brand/BNUS_Monogram_Gradient.svg',
  },
} as const;

const DIMENSION_MAP = {
  horizontal: { width: 1350, height: 580 },
  compact: { width: 1350, height: 580 },
  stacked: { width: 600, height: 660 },
  mark: { width: 512, height: 512 },
} as const;

export function BrandLogo({ variant = 'compact', theme = 'light', className = 'h-8 w-auto' }: BrandLogoProps) {
  const src = ASSET_MAP[variant][theme];
  const dims = DIMENSION_MAP[variant];
  return (
    <img
      src={src}
      alt="bnus. — Just us, always."
      width={dims.width}
      height={dims.height}
      className={`select-none object-contain ${className}`}
      draggable={false}
    />
  );
}
