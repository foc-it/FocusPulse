import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Download, Github } from 'lucide-react';
import { ThemeToggle } from '@/components/animations/ThemeToggle';
import { MagneticButton } from '@/components/animations/MagneticButton';
import { ExpandingButton } from '@/components/motion/MotionPrimitives';
import { useLatestRelease } from '@/hooks/useLatestRelease';
import { cn } from '@/lib/utils';

interface NavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const NAV_ITEMS = [
  { id: 'features', label: 'Features', hash: '#features', path: '/' },
  { id: 'modules', label: 'Modules', hash: '#modules', path: '/' },
  { id: 'board', label: 'Board', hash: '#board', path: '/' },
  { id: 'about', label: 'About', hash: '#about', path: '/' },
  { id: 'projects', label: 'Other Projects', hash: '#projects', path: '/' },
] as const;

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const { version } = useLatestRelease();
  const location = useLocation();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState<string>(
    location.pathname === '/projects' ? 'projects' : 'features'
  );

  // Automatically sync active navbar pill with visible section while scrolling
  useEffect(() => {
    if (location.pathname !== '/') {
      if (location.pathname === '/projects') setActiveNav('projects');
      return undefined;
    }

    const sectionIds = ['features', 'modules', 'board', 'about', 'projects'];
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [location.pathname]);

  const scrollToHash = (hash: string) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNavClick = (item: (typeof NAV_ITEMS)[number]) => {
    setActiveNav(item.id);
    if (item.hash) scrollToHash(item.hash);
  };

  return (
    <header className="sticky top-4 z-40 mx-auto w-full max-w-5xl px-2.5 sm:px-4">
      <nav
        aria-label="Primary navigation"
        className="flex min-w-0 items-center justify-between gap-1 rounded-full border border-slate-200/80 bg-white/80 px-2 py-1.5 shadow-lg shadow-slate-900/5 backdrop-blur-xl sm:gap-2 sm:px-3 sm:py-2 dark:border-white/10 dark:bg-[#161928]/80 dark:shadow-black/30"
      >
        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            window.location.assign(window.location.pathname || '/');
          }}
          className="flex min-w-0 shrink-0 items-center gap-1.5 rounded-full px-1 py-0.5 text-xs font-bold tracking-tight text-slate-900 sm:gap-2.5 sm:px-2 sm:py-1 sm:text-sm dark:text-white cursor-pointer"
        >
          <img
            src="./assets/logo.png"
            alt="FocusPulse logo"
            className="h-7 w-7 rounded-xl object-cover shadow-xs sm:h-8 sm:w-8"
          />
          <span className="font-display">FocusPulse</span>
        </button>

        <div className="hidden items-center gap-1 md:flex" role="tablist" aria-label="Page sections">
          {NAV_ITEMS.map((item) => {
            const isActive =
              (item.id === 'projects' && location.pathname === item.path) ||
              (location.pathname === '/' && activeNav === item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleNavClick(item)}
                className={cn(
                  'relative rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-indigo-500/20 ring-1 ring-indigo-500/40 dark:bg-indigo-500/20"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          <a
            href="https://github.com/foc-it/FocusPulse"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open FocusPulse on GitHub"
          >
            <ExpandingButton
              icon={<Github className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />}
              label=""
              expandedText="FocusPulse"
              className="h-8 sm:h-9 gap-0 px-2 sm:px-2.5 hover:gap-1.5 hover:px-3.5 border border-slate-300/70 bg-white/80 text-slate-700 shadow-none hover:border-indigo-500/40 hover:bg-slate-100 hover:text-indigo-600 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12 dark:hover:text-indigo-300"
            />
          </a>

          <MagneticButton strength={0.2}>
            <button
              type="button"
              onClick={() => navigate('/downloads')}
              aria-label={`Jump to Download FocusPulse v${version}`}
              className="cursor-pointer"
            >
              <ExpandingButton
                icon={<Download className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />}
                label="Download"
                expandedText={`· v${version}`}
                className="h-8 sm:h-9 px-2.5 sm:px-3.5 text-[11px] sm:text-xs font-display font-bold tracking-tight"
              />
            </button>
          </MagneticButton>
        </div>
      </nav>
    </header>
  );
}
