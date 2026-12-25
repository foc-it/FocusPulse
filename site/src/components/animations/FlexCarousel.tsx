import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import './FlexCarousel.css';

export interface FlexCarouselItem {
  id: string;
  title: string;
  subtitle?: string;
  alt?: string;
  accent?: string;
  renderContent: () => React.ReactNode;
}

export interface FlexCarouselProps {
  items: FlexCarouselItem[];
  preset?: 'liquid' | 'ribbon' | 'vortex' | 'arch';
  gap?: number;
  radius?: number;
  squeeze?: number;
  focusOnClick?: boolean;
  autoplay?: boolean;
  interval?: number;
  captions?: boolean;
  className?: string;
}

export function FlexCarousel({
  items,
  preset = 'liquid',
  gap = 14,
  radius = 20,
  squeeze = 0.2,
  focusOnClick = true,
  autoplay = true,
  interval = 5,
  captions = true,
  className,
}: FlexCarouselProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [focusedItem, setFocusedItem] = useState<FlexCarouselItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const track = trackRef.current;
    if (!container || !track) return undefined;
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
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, []);

  const count = items.length;

  useEffect(() => {
    if (!autoplay || prefersReducedMotion || hovered || focusedItem || count <= 1) return undefined;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % count;
        const track = trackRef.current;
        const card = track?.children[next] as HTMLElement | undefined;
        if (track && card) {
          const targetLeft = Math.max(0, card.offsetLeft - (track.clientWidth - card.clientWidth) / 2);
          track.scrollTo({ left: targetLeft, behavior: 'smooth' });
        }
        return next;
      });
    }, interval * 1000);
    return () => window.clearInterval(id);
  }, [autoplay, interval, prefersReducedMotion, hovered, focusedItem, count]);

  useEffect(() => {
    if (!focusedItem) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFocusedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusedItem]);

  const step = (dir: -1 | 1) => {
    setActiveIndex((prev) => {
      const next = (prev + dir + count) % count;
      const track = trackRef.current;
      const card = track?.children[next] as HTMLElement | undefined;
      if (track && card) {
        const targetLeft = Math.max(0, card.offsetLeft - (track.clientWidth - card.clientWidth) / 2);
        track.scrollTo({ left: targetLeft, behavior: 'smooth' });
      }
      return next;
    });
  };

  const getCardTransform = (index: number) => {
    if (prefersReducedMotion) return { rotateY: 0, y: 0, scale: 1 };
    const offset = index - activeIndex;
    const abs = Math.abs(offset);
    if (preset === 'arch') {
      return {
        rotateY: offset * -6,
        y: abs * 10,
        scale: isDragging ? 1 - squeeze * 0.2 : Math.max(0.88, 1 - abs * 0.05),
      };
    }
    if (preset === 'vortex') {
      return {
        rotateY: offset * -12,
        y: offset * 6,
        scale: isDragging ? 1 - squeeze * 0.2 : Math.max(0.86, 1 - abs * 0.06),
      };
    }
    if (preset === 'ribbon') {
      return {
        rotateY: offset * -8,
        y: Math.sin(offset * 0.9) * 10,
        scale: isDragging ? 1 - squeeze * 0.2 : Math.max(0.88, 1 - abs * 0.045),
      };
    }
    // liquid default
    return {
      rotateY: offset * -7,
      y: abs * 4,
      scale: isDragging ? 1 - squeeze * 0.22 : Math.max(0.9, 1 - abs * 0.04),
    };
  };

  return (
    <div
      ref={containerRef}
      className={cn('flex-carousel-root py-4', className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="FocusPulse interface highlights"
    >
      <div className="mb-4 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-indigo-500">
            Interactive Preview Deck
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ({activeIndex + 1} / {count})
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => step(-1)}
            aria-label="Previous highlight"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white/80 text-slate-700 transition hover:border-indigo-500/50 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => step(1)}
            aria-label="Next highlight"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300/80 bg-white/80 text-slate-700 transition hover:border-indigo-500/50 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </motion.button>
        </div>
      </div>

      <motion.div
        ref={trackRef}
        className="flex-carousel-track flex w-full max-w-full min-w-0 items-stretch overflow-x-auto overscroll-x-contain pb-3 scroll-smooth cursor-grab active:cursor-grabbing"
        style={{ gap: `${gap}px` }}
                onDragStart={() => setIsDragging(true)}
        onDragEnd={(_, info) => {
          setIsDragging(false);
          if (info.offset.x < -50) step(1);
          else if (info.offset.x > 50) step(-1);
        }}
      >
        {items.map((item, index) => {
          const isActive = index === activeIndex;
          const transform = getCardTransform(index);
          return (
            <motion.div
              key={item.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                setActiveIndex(index);
                if (focusOnClick) setFocusedItem(item);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveIndex(index);
                  if (focusOnClick) setFocusedItem(item);
                }
              }}
              animate={transform}
              whileHover={prefersReducedMotion ? undefined : { y: -4, scale: 1.015 }}
              transition={{ type: 'spring', stiffness: 210, damping: 28, mass: 0.9 }}
              style={{ borderRadius: `${radius}px` }}
              aria-label={`${item.title}${item.subtitle ? ` — ${item.subtitle}` : ''}`}
              className={cn(
                'group relative flex h-[285px] w-[280px] shrink-0 flex-col justify-between overflow-hidden border text-left transition-all duration-300 ease-out sm:w-[320px] cursor-pointer',
                isActive
                  ? 'border-indigo-500/45 bg-white shadow-lg shadow-indigo-500/10 dark:bg-[#161928]'
                  : 'border-slate-200/80 bg-white/70 opacity-85 hover:opacity-100 dark:border-white/10 dark:bg-[#161928]/80'
              )}
            >
              {captions && (
                <div className="flex items-center justify-between border-b border-slate-200/70 px-4 py-3 dark:border-white/8">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                    )}
                  </div>
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full transition-colors',
                      isActive ? 'bg-indigo-500' : 'bg-slate-400/40'
                    )}
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-center p-3.5">{item.renderContent()}</div>
            </motion.div>
          );
        })}
      </motion.div>

      <AnimatePresence>
        {focusedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
            onClick={() => setFocusedItem(null)}
            role="dialog"
            aria-modal="true"
            aria-label={focusedItem.title}
          >
            <motion.div
              initial={prefersReducedMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0, y: 8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/12 dark:bg-[#161928]"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {focusedItem.title}
                  </h3>
                  {focusedItem.subtitle && (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {focusedItem.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setFocusedItem(null)}
                  aria-label="Close focused preview"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/15 cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              {focusedItem.renderContent()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default FlexCarousel;
