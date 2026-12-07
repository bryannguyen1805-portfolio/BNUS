import React from 'react';

export interface ButtonStyleOptions {
  variant?: 'primary' | 'soft' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  className?: string;
}

export function getButtonClassName({
  variant = 'primary',
  size = 'md',
  className = '',
}: ButtonStyleOptions = {}) {
  const sizeClass = size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-4 py-2.5 text-sm rounded-2xl';
  const variantClass =
    variant === 'primary'
      ? 'text-white shadow-sm hover:opacity-95 active:scale-[0.99]'
      : variant === 'danger'
        ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/25 hover:bg-rose-500/20'
        : variant === 'ghost'
          ? 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
          : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--bn-cyan)]';

  return `inline-flex cursor-pointer items-center justify-center gap-2 font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bn-cyan)] disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass} ${variantClass} ${className}`;
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'soft' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      style={variant === 'primary' ? { background: 'var(--brand-gradient)', ...props.style } : props.style}
      className={getButtonClassName({ variant, size, className })}
    >
      {children}
    </button>
  );
}
