import React from 'react';

export interface BadgeProps {
  tone?: 'cyan' | 'rose' | 'emerald' | 'amber' | 'neutral';
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP = {
  cyan: 'bg-[#08C9E8]/15 text-[#075BEE] dark:text-[#08C9E8]',
  rose: 'bg-[#FF7FA3]/18 text-[#D6336C] dark:text-[#FF7FA3]',
  emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  neutral: 'bg-[var(--bg-subtle)] text-[var(--text-muted)]',
} as const;

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE_MAP[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
