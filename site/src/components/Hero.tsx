import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Search } from 'lucide-react';
import { Heatwave } from '@/components/animations/Heatwave';
import { DotGrid } from '@/components/animations/DotGrid';
import { SpecularButton } from '@/components/animations/SpecularButton';
import { FadeContent } from '@/components/animations/FadeContent';
import { Input } from '@/components/ui/Input';
import titleLogo from '@/assets/title.png';

interface HeroProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

import { useLatestRelease } from '@/hooks/useLatestRelease';

export function Hero({ searchQuery, onSearchChange }: HeroProps) {
  const prefersReducedMotion = useReducedMotion();
  const { version } = useLatestRelease();

  return (
    <section
      id="features"
      className="relative isolate overflow-hidden pt-14 pb-16 sm:pt-20 sm:pb-24"
      aria-labelledby="hero-heading"
    >
      {/* Layered WebGL Heatwave + Interactive DotGrid backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div
          className="absolute inset-0 opacity-60 dark:opacity-75"
          style={{
            background:
              'radial-gradient(60% 50% at 20% 20%, rgba(79,70,229,0.16), transparent 70%), radial-gradient(50% 45% at 80% 15%, rgba(74,58,156,0.22), transparent 70%), radial-gradient(45% 45% at 50% 80%, rgba(109,40,217,0.14), transparent 75%)',
          }}
        />
        <Heatwave
          colors={['#312e81', '#4f46e5', '#4a3a9c', '#a7f3d0', '#efeff6']}
          source="bottom"
          spacing={1.1}
          spread={1.15}
          heat={0.9}
          speed={0.85}
          opacity={0.38}
          fade={0.55}
          grain={0.14}
          mouseInteraction={true}
          clickWave={true}
        />
        <DotGrid
          dotSize={1.5}
          gap={28}
          baseColor="rgba(148, 163, 184, 0.16)"
          activeColor="rgba(79, 70, 229, 0.72)"
          proximity={130}
        />
      </div>

      <div className="mx-auto max-w-4xl px-4 text-center">
        {/* Looping Launch Lockup: logo on left, FocusPulse fills 0->100%, holds & shifts gradient for 2s, empties to 0%, repeats */}
        <div className="mb-6 flex items-center justify-center">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/70 px-4 py-2 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.04]">
            <motion.img
              src={titleLogo}
              alt=""
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { x: -24, opacity: 0, scale: 0.85 }}
              animate={{ x: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="h-9 w-9 rounded-xl object-contain shadow-xs"
            />

            <div className="relative overflow-hidden text-left">
              <span
                aria-hidden="true"
                className="font-display text-lg font-extrabold tracking-tight text-slate-300 dark:text-white/20"
              >
                FocusPulse
              </span>
              <motion.span
                initial={prefersReducedMotion ? { width: '100%' } : { width: '0%', backgroundPosition: '0% 50%' }}
                animate={
                  prefersReducedMotion
                    ? { width: '100%' }
                    : {
                        width: ['0%', '100%', '100%', '0%', '0%'],
                        backgroundPosition: ['0% 50%', '0% 50%', '100% 50%', '100% 50%', '0% 50%'],
                      }
                }
                transition={
                  prefersReducedMotion
                    ? undefined
                    : {
                        duration: 5.2,
                        times: [0, 0.28, 0.68, 0.92, 1],
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                style={{ backgroundSize: '220% 100%' }}
                className="font-display absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap bg-gradient-to-r from-[#4f46e5] via-indigo-400 via-violet-300 to-[#4f46e5] bg-clip-text text-lg font-extrabold tracking-tight text-transparent"
              >
                FocusPulse
              </motion.span>
            </div>
          </div>
        </div>

        <FadeContent effect="mist" duration={1.1} stagger={0.08} trigger="mount">
          <div className="mb-5 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
              Cross-Platform Focus Workspace · FocusPulse v{version}
            </span>
          </div>

          <h1
            id="hero-heading"
            className="font-display mx-auto max-w-2xl text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl dark:text-white"
          >
            Your focus, flowing smoothly.
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Smart Pomodoro intervals, 7-day habit streaks, course tasks, and Zenith AI coaching—crafted with Liquid Glass for Web, Windows, and Android.
          </p>
        </FadeContent>

        {/* Centered Pill Search Bar + SpecularButton CTA */}
        <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-4 sm:flex-row">
          <div className="relative w-full flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Pomodoro, habits, Zenith AI, themes..."
              aria-label="Search FocusPulse modules"
              className="pl-10 pr-4"
            />
          </div>

          <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
            <a
              href="./Dashboard/"
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-indigo-500/35 bg-white/80 px-4 text-xs font-semibold text-indigo-700 transition hover:border-indigo-500/60 hover:bg-indigo-500/10 dark:border-white/15 dark:bg-white/[0.06] dark:text-indigo-200"
            >
              <span>Open Web App</span>
            </a>

            <Link to="/downloads" className="shrink-0">
              <SpecularButton
                size="md"
                radius={999}
                tint="#4f46e5"
                tintOpacity={0.18}
                textColor="#ecfdf5"
                lineColor="#818cf8"
                baseColor="#312e81"
                intensity={1}
                idleIntensity={0.4}
                shineSize={12}
                shineFade={34}
                thickness={1.2}
                glow={1}
                followMouse
                proximity={240}
              >
                <span>Get FocusPulse</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </SpecularButton>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
