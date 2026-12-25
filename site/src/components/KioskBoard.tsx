import { useEffect, useState } from 'react';
import { AnimatePresence, motion, Reorder, useReducedMotion } from 'motion/react';
import { GripVertical, RotateCcw, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePomodoroCycle } from '@/hooks/usePomodoroCycle';

interface BoardWidget {
  id: string;
  title: string;
  value: string;
  meta: string;
  accent: string;
}

const INITIAL_WIDGETS: BoardWidget[] = [
  {
    id: 'timer',
    title: 'Smart Pomodoro Timer',
    value: '25:00',
    meta: 'Deep Work · CS101 Lecture Notes',
    accent: 'text-indigo-500',
  },
  {
    id: 'habits',
    title: '7-Day Habit Flow',
    value: '5 / 7 Days',
    meta: '12-day active morning review streak',
    accent: 'text-amber-500',
  },
  {
    id: 'courses',
    title: 'Active Courses',
    value: '3 Subjects',
    meta: 'CS101 · Calculus · Physics',
    accent: 'text-indigo-400',
  },
  {
    id: 'zenith',
    title: 'Zenith Quick Note',
    value: 'Ready',
    meta: 'Revise wave interference formulas at 4 PM',
    accent: 'text-teal-400',
  },
];

export function KioskBoard() {
  const prefersReducedMotion = useReducedMotion();
  const [widgets, setWidgets] = useState<BoardWidget[]>(INITIAL_WIDGETS);
  const [density, setDensity] = useState<'compact' | 'expanded'>('expanded');
  const [dismissed, setDismissed] = useState<{ item: BoardWidget; index: number } | null>(null);
  const pomodoro = usePomodoroCycle(17 * 60, prefersReducedMotion ?? false);

  useEffect(() => {
    if (!dismissed) return undefined;
    const timer = window.setTimeout(() => setDismissed(null), 5000);
    return () => window.clearTimeout(timer);
  }, [dismissed]);

  const handleDismiss = (item: BoardWidget, index: number) => {
    setWidgets((prev) => prev.filter((w) => w.id !== item.id));
    setDismissed({ item, index });
  };

  const handleUndo = () => {
    if (!dismissed) return;
    setWidgets((prev) => {
      const next = [...prev];
      next.splice(Math.min(dismissed.index, next.length), 0, dismissed.item);
      return next;
    });
    setDismissed(null);
  };

  return (
    <section id="board" className="mx-auto w-full max-w-6xl min-w-0 overflow-x-clip px-4 py-12" aria-labelledby="board-heading">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 id="board-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Interactive Workspace Board
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Drag to reorder your FocusPulse dashboard cards, switch density, or dismiss and undo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {widgets.length < INITIAL_WIDGETS.length && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                setWidgets(INITIAL_WIDGETS);
                setDismissed(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-500/40 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </motion.button>
          )}

          <div
            role="group"
            aria-label="Board density"
            className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1 dark:border-white/10 dark:bg-white/[0.04]"
          >
            {(['compact', 'expanded'] as const).map((mode) => {
              const active = density === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDensity(mode)}
                  className={cn(
                    'relative rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer',
                    active ? 'text-slate-950 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="density-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/40"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <Reorder.Group
        axis="y"
        values={widgets}
        onReorder={setWidgets}
        className="space-y-3"
      >
        <AnimatePresence initial={false}>
          {widgets.map((widget, index) => (
            <Reorder.Item
              key={widget.id}
              value={widget}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className={cn(
                'flex items-center justify-between gap-4 rounded-2xl border border-slate-200/85 bg-white/85 shadow-xs backdrop-blur-md transition-colors hover:border-indigo-500/35 dark:border-white/10 dark:bg-[#161928]/90',
                density === 'compact' ? 'px-4 py-3' : 'px-5 py-4.5'
              )}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span
                  aria-hidden="true"
                  className="shrink-0 cursor-grab text-slate-400 hover:text-indigo-500 active:cursor-grabbing"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {widget.title}
                  </h3>
                  {density === 'expanded' && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {widget.meta}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <motion.span
                  animate={
                    widget.id === 'timer' && !prefersReducedMotion && pomodoro.phase === 'resetting'
                      ? { scale: [1, 1.1, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.35 }}
                  className={cn('font-mono text-sm font-bold tabular-nums', widget.accent)}
                >
                  {widget.id === 'timer' ? pomodoro.formatted : widget.value}
                </motion.span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleDismiss(widget, index)}
                  aria-label={`Dismiss ${widget.title} card`}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </motion.button>
              </div>
            </Reorder.Item>
          ))}
        </AnimatePresence>
      </Reorder.Group>

      {/* Animated Undo Toast with countdown progress bar */}
      <AnimatePresence>
        {dismissed && (
          <motion.div
            key={dismissed.item.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-xl backdrop-blur-xl sm:right-6 dark:border-white/12 dark:bg-[#16142a]/95"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Dismissed <span className="font-semibold">{dismissed.item.title}</span>
              </p>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={handleUndo}
                className="rounded-full bg-indigo-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-indigo-400 cursor-pointer"
              >
                Undo
              </motion.button>
            </div>
            <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 5, ease: 'linear' }}
                className="h-full bg-indigo-500"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
