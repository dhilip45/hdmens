import React from 'react';
import { cn } from '../../lib/utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'dark' | 'success' | 'warning' | 'danger' | 'outline';
  className?: string;
}

const STYLES: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'bg-neutral-100 text-neutral-800',
  dark: 'bg-[#0A0A0A] text-white',
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border border-amber-200',
  danger: 'bg-red-50 text-red-700 border border-red-200',
  outline: 'border border-neutral-300 text-neutral-700 bg-white',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]',
        STYLES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
