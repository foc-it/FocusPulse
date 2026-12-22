import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'indigo' | 'outline';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-tight transition-colors',
        variant === 'default' &&
          'bg-slate-200/70 text-slate-700 dark:bg-white/10 dark:text-slate-300',
        variant === 'indigo' &&
          'bg-indigo-500/15 text-indigo-700 border border-indigo-500/25 dark:text-indigo-300',
        variant === 'outline' &&
          'border border-slate-300 text-slate-600 dark:border-white/15 dark:text-slate-300',
        className
      )}
      {...props}
    />
  );
}
