import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggle: () => void;
  className?: string;
}

const PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2;
  const dist = 22 + (i % 2) * 8;
  return {
    id: i,
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    size: i % 2 === 0 ? 4 : 3,
  };
});

export function ThemeToggle({ theme, onToggle, className }: ThemeToggleProps) {
  const prefersReducedMotion = useReducedMotion();
  const isDark = theme === 'dark';
  const [expanded, setExpanded] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const handleClick = () => {
    setBurstKey((k) => k + 1);
    onToggle();
  };

  return (
    <motion.button
      type="button"
      layout
      onHoverStart={() => setExpanded(true)}
      onHoverEnd={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={() => setExpanded(false)}
      onClick={handleClick}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      className={cn(
        'relative flex h-9 items-center justify-center rounded-full border border-slate-300/70 bg-white/80 text-slate-700 transition-colors hover:border-indigo-500/40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer overflow-visible',
        expanded ? 'w-[74px] px-1' : 'w-9 px-0',
        className
      )}
    >
      {/* Morphing particle burst on click */}
      {!prefersReducedMotion && burstKey > 0 && (
        <span key={burstKey} aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
              animate={{ x: p.x, y: p.y, scale: 0, opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{ width: p.size, height: p.size }}
              className={cn(
                'absolute rounded-full',
                isDark
                  ? 'bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.8)]'
                  : 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]'
              )}
            />
          ))}
        </span>
      )}

      {expanded ? (
        <div className="relative flex w-full items-center justify-between">
          {/* Sliding active thumb */}
          <motion.span
            layoutId="theme-switch-thumb"
            transition={{ type: 'spring', stiffness: 480, damping: 32 }}
            className={cn(
              'absolute top-0 h-7 w-7 rounded-full shadow-xs',
              isDark
                ? 'right-0 bg-indigo-500/25 ring-1 ring-indigo-400/50'
                : 'left-0 bg-amber-400/25 ring-1 ring-amber-400/50'
            )}
          />
          <span className="relative z-10 flex h-7 w-7 items-center justify-center">
            <Sun
              className={cn('h-3.5 w-3.5 transition-colors', !isDark ? 'text-amber-500' : 'text-slate-400')}
              aria-hidden="true"
            />
          </span>
          <span className="relative z-10 flex h-7 w-7 items-center justify-center">
            <Moon
              className={cn('h-3.5 w-3.5 transition-colors', isDark ? 'text-indigo-400' : 'text-slate-400')}
              aria-hidden="true"
            />
          </span>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="moon"
              initial={{ rotate: -60, scale: 0.5, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: 60, scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex items-center justify-center"
            >
              <Moon className="h-4 w-4 text-indigo-400" aria-hidden="true" />
            </motion.span>
          ) : (
            <motion.span
              key="sun"
              initial={{ rotate: 60, scale: 0.5, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={{ rotate: -60, scale: 0.5, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex items-center justify-center"
            >
              <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
            </motion.span>
          )}
        </AnimatePresence>
      )}
    </motion.button>
  );
}
