import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, Monitor, Smartphone, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

type GalleryPlatform = 'windows' | 'app';

interface GallerySectionProps {
  theme: 'dark' | 'light';
}

const GALLERY_SCREENS = [
  { key: 'home', title: 'Focus Home', subtitle: 'Daily overview & live pulse' },
  { key: 'tasks', title: 'Smart Tasks', subtitle: 'Active labs & due tracker' },
  { key: 'habits', title: '7-Day Habit Tracking', subtitle: 'Streaks & weekly momentum' },
  { key: 'plans', title: 'Pomodoro & Plans', subtitle: '25/5/15 interval sessions' },
  { key: 'zenith', title: 'Zenith AI', subtitle: 'Adaptive study coach' },
  { key: 'account', title: 'Workspace Profile and Stats', subtitle: 'Cloud profile & analytics' },
  { key: 'settings', title: 'Themes & Settings', subtitle: 'Liquid Glass customization' },
] as const;

export function GallerySection({ theme }: GallerySectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [platform, setPlatform] = useState<GalleryPlatform>('windows');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const getSrc = (key: string, plat: GalleryPlatform) => {
    const prefix = plat === 'windows' ? theme : `mobile-${theme}`;
    return `./assets/screenshots/${prefix}-${key}.png`;
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const onWheel = (e: WheelEvent) => {
      if (track.scrollWidth <= track.clientWidth) return;
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta === 0) return;
      const canRight = delta > 0 && track.scrollLeft + track.clientWidth < track.scrollWidth - 2;
      const canLeft = delta < 0 && track.scrollLeft > 2;
      if (canRight || canLeft) {
        e.preventDefault();
        track.scrollLeft += delta;
      }
    };
    track.addEventListener('wheel', onWheel, { passive: false });
    return () => track.removeEventListener('wheel', onWheel);
  }, [platform]);

  useEffect(() => {
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'smooth' });
    }
  }, [platform]);

  useEffect(() => {
    if (lightboxIndex === null) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % GALLERY_SCREENS.length));
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + GALLERY_SCREENS.length) % GALLERY_SCREENS.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex]);

  const scrollTrackBy = (dir: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const amount = Math.max(280, Math.round(track.clientWidth * 0.72)) * dir;
    track.scrollBy({ left: amount, behavior: 'smooth' });
  };

  const activeScreen = lightboxIndex !== null ? GALLERY_SCREENS[lightboxIndex] : null;

  return (
    <section id="gallery" className="mx-auto w-full max-w-6xl min-w-0 overflow-x-clip px-4 py-12" aria-labelledby="gallery-heading">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="indigo">App Gallery</Badge>
          <h2
            id="gallery-heading"
            className="font-display mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            Inside FocusPulse
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Switch between Windows desktop and Android app screens, synced with your active theme.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Animated Windows / App Toggle Switch */}
          <div
            role="tablist"
            aria-label="Gallery platform"
            className="inline-flex items-center rounded-full border border-slate-200/85 bg-white/80 p-1 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#161928]/85"
          >
            {(
              [
                { id: 'windows', label: 'Windows', icon: Monitor },
                { id: 'app', label: 'App', icon: Smartphone },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const selected = platform === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setPlatform(tab.id)}
                  className={cn(
                    'relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    selected
                      ? 'text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  )}
                >
                  {selected && (
                    <motion.span
                      layoutId="gallery-platform-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-indigo-600 shadow-sm shadow-indigo-500/30"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => scrollTrackBy(-1)}
              aria-label="Scroll gallery left"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white/80 text-slate-700 transition hover:border-indigo-500/50 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => scrollTrackBy(1)}
              aria-label="Scroll gallery right"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white/80 text-slate-700 transition hover:border-indigo-500/50 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* Horizontal Gallery Track */}
      <AnimatePresence mode="wait">
        <motion.div
          key={platform}
          ref={trackRef}
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="flex w-full max-w-full min-w-0 items-stretch gap-4 overflow-x-auto overscroll-x-contain pb-3 scroll-smooth"
        >
          {GALLERY_SCREENS.map((screen, index) => (
            <motion.button
              key={`${platform}-${screen.key}`}
              type="button"
              onClick={() => setLightboxIndex(index)}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{
                duration: 0.32,
                delay: prefersReducedMotion ? 0 : index * 0.04,
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={prefersReducedMotion ? undefined : { y: -4 }}
              className={cn(
                'group relative shrink-0 select-none overflow-hidden rounded-2xl border border-slate-200/85 bg-white/85 text-left shadow-sm transition-shadow hover:border-indigo-500/45 hover:shadow-lg hover:shadow-indigo-500/10 dark:border-white/10 dark:bg-[#161928]/90 cursor-pointer',
                platform === 'windows' ? 'w-[310px] sm:w-[380px]' : 'w-[195px] sm:w-[220px]'
              )}
            >
              <div
                className={cn(
                  'relative overflow-hidden bg-slate-100 dark:bg-[#0b0d17]',
                  platform === 'windows' ? 'aspect-[16/10]' : 'aspect-[9/19]'
                )}
              >
                <img
                  key={`${platform}-${theme}-${screen.key}`}
                  src={getSrc(screen.key, platform)}
                  alt={`${screen.title} (${platform === 'windows' ? 'Windows' : 'Android App'} ${theme} mode)`}
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="pointer-events-none h-full w-full select-none object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="absolute inset-0 z-10"
                />
                <span className="pointer-events-none absolute right-2.5 bottom-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/65 text-white opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="border-t border-slate-200/70 px-3.5 py-2.5 dark:border-white/8">
                <p className="text-xs font-semibold text-slate-900 dark:text-white">{screen.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {screen.subtitle}
                </p>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {activeScreen && lightboxIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIndex(null)}
            onContextMenu={(e) => e.preventDefault()}
            role="dialog"
            aria-modal="true"
            aria-label={activeScreen.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md select-none"
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              className="w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/12 dark:bg-[#161928]"
            >
              <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-3.5 dark:border-white/10">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {activeScreen.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {platform === 'windows' ? 'Windows Desktop' : 'Android App'} · {activeScreen.subtitle}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + GALLERY_SCREENS.length) % GALLERY_SCREENS.length)
                    }
                    aria-label="Previous screenshot"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % GALLERY_SCREENS.length)}
                    aria-label="Next screenshot"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(null)}
                    aria-label="Close screenshot preview"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className="relative flex max-h-[75vh] items-center justify-center bg-slate-100 p-4 dark:bg-[#0b0d17]"
              >
                <img
                  src={getSrc(activeScreen.key, platform)}
                  alt={activeScreen.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className={cn(
                    'pointer-events-none max-h-[68vh] select-none rounded-xl object-contain shadow-lg',
                    platform === 'app' ? 'max-w-[300px]' : 'w-full'
                  )}
                />
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="absolute inset-0 z-10"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
