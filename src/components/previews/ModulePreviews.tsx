import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, Flame, Monitor, Smartphone, Sparkles, Timer, RefreshCw, Palette } from 'lucide-react';
import { usePomodoroCycle } from '@/hooks/usePomodoroCycle';
import type { FocusModule } from '@/data/modules';

function LivePomodoroPreview() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { formatted, phase, progress } = usePomodoroCycle(17 * 60, prefersReducedMotion);

  const badgeLabel =
    phase === 'completing' ? 'Complete' : phase === 'resetting' ? 'Resetting 25m' : 'Running';
  const badgeClass =
    phase === 'completing'
      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
      : phase === 'resetting'
        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
        : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300';

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#0f1220]">
      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          Deep Focus · CS101
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${badgeClass}`}>
          {badgeLabel}
        </span>
      </div>
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : phase === 'resetting'
              ? { scale: [1, 1.07, 1] }
              : phase === 'completing'
                ? { scale: [1, 1.08, 1] }
                : { scale: 1 }
        }
        transition={{ duration: 0.4 }}
        className="my-3 text-center font-mono text-3xl font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white"
      >
        {formatted}
      </motion.div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
        <div
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-150 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}


const BASE_TASKS = [
  { id: 'bt', course: 'CS101', title: 'Binary Tree Lab 04' },
  { id: 'sc', course: 'Calculus', title: 'Series Convergence Set' },
  { id: 'wo', course: 'Physics', title: 'Wave Optics Notes' },
];

function LiveTaskTrackerPreview() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [markedIds, setMarkedIds] = useState<string[]>([]);
  const [bottomIds, setBottomIds] = useState<string[]>([]);
  const [pulseId, setPulseId] = useState<string | null>(null);
  const [userPausedUntil, setUserPausedUntil] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    let timers: number[] = [];
    const runCycle = () => {
      if (Date.now() < userPausedUntil) return;

      setMarkedIds((prev) => prev.filter((id) => id !== 'bt'));
      setBottomIds((prev) => prev.filter((id) => id !== 'bt'));
      setPulseId(null);

      // Step 1: Mark Binary Tree with tracker visual
      timers.push(
        window.setTimeout(() => {
          if (Date.now() < userPausedUntil) return;
          setMarkedIds((prev) => (prev.includes('bt') ? prev : [...prev, 'bt']));
          setPulseId('bt');
        }, 1200)
      );
      timers.push(window.setTimeout(() => setPulseId(null), 1850));

      // Step 2: Move to bottom
      timers.push(
        window.setTimeout(() => {
          if (Date.now() < userPausedUntil) return;
          setBottomIds((prev) => (prev.includes('bt') ? prev : [...prev, 'bt']));
        }, 1950)
      );

      // Step 3: After 5s at bottom, unmark
      timers.push(
        window.setTimeout(() => {
          if (Date.now() < userPausedUntil) return;
          setMarkedIds((prev) => prev.filter((id) => id !== 'bt'));
        }, 6950)
      );

      // Step 4: Move back above
      timers.push(
        window.setTimeout(() => {
          if (Date.now() < userPausedUntil) return;
          setBottomIds((prev) => prev.filter((id) => id !== 'bt'));
        }, 7550)
      );
    };

    runCycle();
    const loopId = window.setInterval(runCycle, 8800);

    return () => {
      window.clearInterval(loopId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [prefersReducedMotion, userPausedUntil]);

  const handleToggleTask = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setUserPausedUntil(Date.now() + 12000);
    const isMarked = markedIds.includes(id);
    if (!isMarked) {
      setMarkedIds((prev) => [...prev, id]);
      setPulseId(id);
      window.setTimeout(() => setPulseId((cur) => (cur === id ? null : cur)), 600);
      window.setTimeout(() => {
        setBottomIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }, 320);
    } else {
      setMarkedIds((prev) => prev.filter((x) => x !== id));
      window.setTimeout(() => {
        setBottomIds((prev) => prev.filter((x) => x !== id));
      }, 220);
    }
  };

  const ordered = [
    ...BASE_TASKS.filter((t) => !bottomIds.includes(t.id)),
    ...BASE_TASKS.filter((t) => bottomIds.includes(t.id)),
  ];

  return (
    <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#0f1220]">
      {ordered.map((task) => {
        const done = markedIds.includes(task.id);
        const showPulse = pulseId === task.id;

        return (
          <motion.button
            key={task.id}
            type="button"
            onClick={(e) => handleToggleTask(e, task.id)}
            layout={!prefersReducedMotion}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            aria-pressed={done}
            aria-label={`${done ? 'Unmark' : 'Mark'} ${task.title}`}
            className={`relative flex w-full items-center justify-between overflow-hidden rounded-xl border px-2.5 py-2 text-left text-xs transition-colors duration-300 cursor-pointer ${
              showPulse
                ? 'border-indigo-500/60 bg-indigo-500/10 dark:border-indigo-400/60 dark:bg-indigo-500/15'
                : 'border-slate-200/70 bg-white hover:border-indigo-500/35 dark:border-white/8 dark:bg-white/[0.03] dark:hover:border-indigo-400/35'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="relative flex h-4 w-4 items-center justify-center">
                {showPulse && (
                  <motion.span
                    initial={{ scale: 0.6, opacity: 0.9 }}
                    animate={{ scale: 1.9, opacity: 0 }}
                    transition={{ duration: 0.55, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full bg-indigo-500/40"
                    aria-hidden="true"
                  />
                )}
                <CheckCircle2
                  className={`h-3.5 w-3.5 transition-colors duration-300 ${
                    done ? 'text-indigo-500' : 'text-slate-400/50'
                  }`}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`transition-all duration-300 ${
                  done
                    ? 'line-through text-slate-400'
                    : 'font-medium text-slate-800 dark:text-slate-200'
                }`}
              >
                {task.title}
              </span>
            </div>
            <span className="rounded-md bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
              {task.course}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

const HABIT_DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function LiveHabitFlowPreview() {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [days, setDays] = useState<boolean[]>([true, true, true, true, true, false, false]);

  const calcStreak = (arr: boolean[]) => {
    const lastTrue = arr.lastIndexOf(true);
    if (lastTrue === -1) return 0;
    let run = 0;
    for (let i = lastTrue; i >= 0; i--) {
      if (arr[i]) run += 1;
      else break;
    }
    const unbrokenFromStart = run === lastTrue + 1 && run >= 5;
    return unbrokenFromStart ? 7 + run : run;
  };
  const streakDays = calcStreak(days);

  const toggleDay = (e: React.MouseEvent, idx: number) => {
    e.stopPropagation();
    setDays((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#0f1220]">
      <div className="mb-2.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-800 dark:text-slate-200">Morning Review</span>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-500">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" /> {streakDays}d streak
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] text-slate-400">
        {HABIT_DAYS.map((day, idx) => {
          const filled = days[idx];
          return (
            <div key={idx} className="flex flex-col items-center gap-1">
              <span>{day}</span>
              <motion.button
                type="button"
                whileTap={prefersReducedMotion ? undefined : { scale: 0.85 }}
                onClick={(e) => toggleDay(e, idx)}
                aria-pressed={filled}
                aria-label={`Toggle ${day} habit completion`}
                className={`h-5 w-5 rounded-md transition-colors cursor-pointer ${
                  filled
                    ? 'bg-indigo-500/90 shadow-xs shadow-indigo-500/30 hover:bg-indigo-400'
                    : 'border border-slate-300 bg-white hover:border-indigo-400/60 dark:border-white/15 dark:bg-white/[0.04]'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ModulePreview({ previewKey }: { previewKey: FocusModule['previewKey'] }) {
  switch (previewKey) {
    case 'timer':
      return <LivePomodoroPreview />;

    case 'tasks':
      return <LiveTaskTrackerPreview />;

    case 'habits':
      return <LiveHabitFlowPreview />;

    case 'zenith':
      return (
        <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 text-xs dark:border-white/10 dark:bg-[#0f1220]">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Zenith AI Coach
          </div>
          <div className="rounded-xl bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 shadow-xs dark:bg-white/[0.05] dark:text-slate-300">
            Split Calculus Ch. 5 into two 25m Pomodoro blocks before 4 PM, then review Physics flashcards.
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
            <span>Quick Study Note saved</span>
            <span className="text-indigo-500">Ready</span>
          </div>
        </div>
      );

    case 'themes':
      return (
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 dark:border-white/10 dark:bg-[#0f1220]">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
              <Palette className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
              Liquid Glass
            </span>
            <span className="font-mono text-[10px] text-indigo-400">Adaptive</span>
          </div>
          <div className="flex items-center gap-2">
            {['#4f46e5', '#6366f1', '#ec4899', '#f59e0b', '#06b6d4'].map((hex, i) => (
              <span
                key={hex}
                className={`h-6 w-6 rounded-full border-2 ${i === 0 ? 'border-white ring-2 ring-indigo-500/50' : 'border-transparent'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      );

    case 'settings':
      return (
        <div className="space-y-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 text-xs dark:border-white/10 dark:bg-[#0f1220]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-800 dark:text-slate-200">FocusPulse v1.0.1</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
              <RefreshCw className="h-3 w-3" aria-hidden="true" /> Up to date
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Synced with github.com/foc-it/FocusPulse releases
          </p>
        </div>
      );

    case 'platforms':
      return (
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3.5 text-xs dark:border-white/10 dark:bg-[#0f1220]">
          <div className="flex items-center gap-2 rounded-xl bg-white p-2.5 dark:bg-white/[0.04]">
            <Monitor className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">Windows</p>
              <p className="text-[10px] text-slate-400">.exe installer</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-white p-2.5 dark:bg-white/[0.04]">
            <Smartphone className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">Android</p>
              <p className="text-[10px] text-slate-400">Signed .apk</p>
            </div>
          </div>
        </div>
      );
  }
}
