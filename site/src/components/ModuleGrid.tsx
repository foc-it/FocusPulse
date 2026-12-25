import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import {
  FOCUS_MODULES,
  MODULE_CATEGORIES,
  type FocusModule,
  type ModuleCategory,
  type PlatformSupport,
} from '@/data/modules';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { AnimatedCounter } from '@/components/animations/AnimatedCounter';
import { ModulePreview } from '@/components/previews/ModulePreviews';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

type PlatformFilter = 'All' | PlatformSupport;
type SortOption = 'Featured' | 'A–Z' | 'Category';

interface ModuleGridProps {
  searchQuery: string;
}

export function ModuleGrid({ searchQuery }: ModuleGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const [category, setCategory] = useState<'All' | ModuleCategory>('All');
  const [platform, setPlatform] = useState<PlatformFilter>('All');
  const [sortBy, setSortBy] = useState<SortOption>('Featured');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = FOCUS_MODULES.filter((mod) => {
      if (category !== 'All' && mod.category !== category) return false;
      if (platform !== 'All' && !mod.platforms.includes(platform)) return false;
      if (!q) return true;
      return (
        mod.title.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q) ||
        mod.category.toLowerCase().includes(q) ||
        mod.highlights.some((h) => h.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'A–Z') return a.title.localeCompare(b.title);
      if (sortBy === 'Category') return a.category.localeCompare(b.category) || a.featuredOrder - b.featuredOrder;
      return a.featuredOrder - b.featuredOrder;
    });
  }, [category, platform, sortBy, searchQuery]);

  const selectedIndex = filteredModules.findIndex((m) => m.id === selectedId);
  const selectedModule: FocusModule | null =
    selectedIndex >= 0 ? filteredModules[selectedIndex] : null;

  const navigateModal = (dir: -1 | 1) => {
    if (selectedIndex < 0 || filteredModules.length <= 1) return;
    setSlideDir(dir);
    const next = (selectedIndex + dir + filteredModules.length) % filteredModules.length;
    setSelectedId(filteredModules[next].id);
  };

  useEffect(() => {
    if (!selectedModule) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null);
      if (e.key === 'ArrowLeft') navigateModal(-1);
      if (e.key === 'ArrowRight') navigateModal(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedModule, selectedIndex, filteredModules]);

  return (
    <section id="modules" className="mx-auto w-full max-w-6xl min-w-0 overflow-x-clip px-4 py-12" aria-labelledby="modules-heading">
      <div className="mb-8 flex flex-col gap-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 id="modules-heading" className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              FocusPulse Modules
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
              Showing <AnimatedCounter value={filteredModules.length} className="font-semibold text-indigo-500" /> FocusPulse modules
            </p>
          </div>

          {/* Platform + Sort Pill Toggles (No native <select> popups) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Filter by platform"
              className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1 dark:border-white/10 dark:bg-white/[0.04]"
            >
              {(['All', 'Windows', 'Android'] as PlatformFilter[]).map((p) => {
                const active = platform === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPlatform(p)}
                    className={cn(
                      'relative rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                      active ? 'text-slate-950 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="platform-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/40"
                      />
                    )}
                    <span className="relative z-10">{p}</span>
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Sort modules"
              className="inline-flex rounded-full border border-slate-200/80 bg-white/80 p-1 dark:border-white/10 dark:bg-white/[0.04]"
            >
              {(['Featured', 'A–Z', 'Category'] as SortOption[]).map((s) => {
                const active = sortBy === s;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSortBy(s)}
                    className={cn(
                      'relative rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                      active ? 'text-slate-950 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="sort-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/40"
                      />
                    )}
                    <span className="relative z-10">{s}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Category Filter Pills with sliding layoutId indicator */}
        <div
          role="tablist"
          aria-label="Filter modules by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {MODULE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat)}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:bg-white/5'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="category-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/40"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Feature & UI Mockup Grid with animated sorting */}
      {filteredModules.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300/80 p-12 text-center dark:border-white/12">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No modules match your current filter. Try clearing the search or selecting “All”.
          </p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredModules.map((mod) => (
              <motion.div
                key={mod.id}
                layout
                layoutId={`module-card-${mod.id}`}
                initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              >
                <MouseSpotlight className="h-full rounded-3xl border border-slate-200/85 bg-white/85 shadow-sm transition-colors hover:border-indigo-500/40 dark:border-white/10 dark:bg-[#161928]/90">
                  <button
                    type="button"
                    onClick={() => {
                      setSlideDir(1);
                      setSelectedId(mod.id);
                    }}
                    className="flex h-full w-full flex-col justify-between p-5 text-left cursor-pointer"
                    aria-label={`Inspect ${mod.title} module`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Badge variant="indigo">{mod.category}</Badge>
                        <span className="text-[11px] font-medium text-slate-400">
                          {mod.platforms.join(' · ')}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                        {mod.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {mod.summary}
                      </p>
                    </div>

                    <div className="mt-5">
                      <ModulePreview previewKey={mod.previewKey} />
                    </div>
                  </button>
                </MouseSpotlight>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Expanding Card-to-Modal with Prev/Next Directional Slide */}
      <AnimatePresence>
        {selectedModule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-module-title"
          >
            <motion.div
              layoutId={`module-card-${selectedModule.id}`}
              onClick={(e) => e.stopPropagation()}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8 dark:border-white/12 dark:bg-[#161928]"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Badge variant="indigo">{selectedModule.category}</Badge>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedIndex + 1} of {filteredModules.length}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateModal(-1)}
                    aria-label="Previous module"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-indigo-500/40 dark:border-white/12 dark:text-slate-300 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => navigateModal(1)}
                    aria-label="Next module"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-indigo-500/40 dark:border-white/12 dark:text-slate-300 cursor-pointer"
                  >
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setSelectedId(null)}
                    aria-label="Close module details"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </motion.button>
                </div>
              </div>

              <AnimatePresence mode="wait" custom={slideDir}>
                <motion.div
                  key={selectedModule.id}
                  custom={slideDir}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { x: slideDir * 28, opacity: 0 }
                  }
                  animate={{ x: 0, opacity: 1 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { x: slideDir * -28, opacity: 0 }
                  }
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h3
                    id="modal-module-title"
                    className="font-display text-2xl font-bold text-slate-900 dark:text-white"
                  >
                    {selectedModule.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {selectedModule.details}
                  </p>

                  <div className="my-5">
                    <ModulePreview previewKey={selectedModule.previewKey} />
                  </div>

                  <ul className="space-y-2">
                    {selectedModule.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <Check className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
