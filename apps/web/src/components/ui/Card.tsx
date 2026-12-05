import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export function Card({ elevated = false, className = '', children, ...props }: CardProps) {
  return (
    <div
      {...props}
      className={`rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors duration-200 ${
        elevated ? 'shadow-[var(--shadow-float)]' : 'shadow-[var(--shadow-card)]'
      } ${className}`}
    >
      {children}
    </div>
  );
}
