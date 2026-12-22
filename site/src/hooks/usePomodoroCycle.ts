import { useEffect, useRef, useState } from 'react';

export const POMODORO_FULL_SECONDS = 25 * 60;

export type PomodoroPhase = 'running' | 'completing' | 'resetting';

export function formatPomodoro(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function usePomodoroCycle(initialSeconds = 17 * 60, reducedMotion = false) {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [phase, setPhase] = useState<PomodoroPhase>('running');
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase === 'running') {
      const id = window.setInterval(() => {
        setSeconds((prev) => {
          if (prev <= 1) {
            setPhase('completing');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(id);
    }

    if (phase === 'completing') {
      const id = window.setTimeout(() => {
        if (reducedMotion) {
          setSeconds(POMODORO_FULL_SECONDS);
          setPhase('running');
        } else {
          setPhase('resetting');
        }
      }, 450);
      return () => window.clearTimeout(id);
    }

    if (phase === 'resetting') {
      const duration = 1150;
      const start = performance.now();

      const step = (now: number) => {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const nextVal = Math.round(eased * POMODORO_FULL_SECONDS);
        setSeconds(nextVal);

        if (t < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          setSeconds(POMODORO_FULL_SECONDS);
          window.setTimeout(() => {
            setPhase('running');
          }, 300);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
      return () => {
        if (rafRef.current !== null) {
          window.cancelAnimationFrame(rafRef.current);
        }
      };
    }

    return undefined;
  }, [phase, reducedMotion]);

  const progress = Math.max(0, Math.min(100, (seconds / POMODORO_FULL_SECONDS) * 100));

  return {
    seconds,
    formatted: formatPomodoro(seconds),
    phase,
    progress,
  };
}
