import { ArrowUpRight, Layers, Sparkles, Timer, CalendarCheck2, BookOpen } from 'lucide-react';
import { GhostFibers } from '@/components/animations/GhostFibers';
import { AnimatedContent } from '@/components/animations/AnimatedContent';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { Badge } from '@/components/ui/Badge';

const ABOUT_PILLARS = [
  { icon: Timer, label: 'Pomodoro Focus', detail: '25/5/15 intervals with calm audio cues' },
  { icon: CalendarCheck2, label: '7-Day Habit Grid', detail: 'Weekly streaks & momentum rings' },
  { icon: BookOpen, label: 'Active Courses', detail: 'Course-grouped study tasks & labs' },
  { icon: Sparkles, label: 'Zenith AI Coach', detail: 'Adaptive study plans & quick notes' },
];

export function AboutAndProjects() {
  return (
    <section className="mx-auto w-full max-w-6xl min-w-0 overflow-x-clip px-4 py-12 space-y-6" aria-labelledby="about-heading">
      <AnimatedContent distance={40} duration={0.7} stagger={0.1} className="flex flex-col gap-6">
        {/* Expanded Full-Width About FocusPulse */}
        <MouseSpotlight
          id="about"
          className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white/85 p-7 sm:p-10 dark:border-white/10 dark:bg-[#161928]/90"
        >
          <div className="pointer-events-none absolute inset-0 opacity-25 dark:opacity-35">
            <GhostFibers
              glowColor="#4f46e5"
              layers={2}
              twist={1.1}
              threads={48}
              fiberStyle="dots"
              depthOfField={0.8}
              hoverEffect="focus"
              intro={true}
              mouseInteraction={true}
            />
          </div>
          <div className="relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge variant="indigo">About FocusPulse</Badge>
              <a
                href="https://github.com/foc-it"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/80 px-4 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-indigo-500/40 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-100"
              >
                github.com/foc-it
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <h2 id="about-heading" className="font-display mt-4 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
              Built by foc-it for calm daily execution
            </h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-300">
              FocusPulse brings together deep-work Pomodoro timers, a 7-day habit grid, active course task tracking, and Zenith AI coaching in one lightweight, distraction-free workspace across Web, Windows, and Android. Designed with Liquid Glass surfaces and adaptive indigo accents so you can stay in flow without visual clutter.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ABOUT_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.label}
                    className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04]"
                  >
                    <Icon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                    <p className="mt-2.5 text-xs font-bold text-slate-900 dark:text-white">{pillar.label}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                      {pillar.detail}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </MouseSpotlight>

        {/* Other Projects Card */}
        <MouseSpotlight
          id="projects"
          className="rounded-3xl border border-slate-200/85 bg-white/85 p-7 dark:border-white/10 dark:bg-[#161928]/90"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <Badge>Other Projects</Badge>
                <Layers className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                TimendeX
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Multi-company attendance, people, leave, and payroll management app for small teams.
              </p>
            </div>
            <a
              href="https://foc-it.github.io/TimendeX/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1.5 self-start sm:self-center rounded-full bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/25 dark:text-indigo-300"
            >
              Open TimendeX
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </MouseSpotlight>
      </AnimatedContent>
    </section>
  );
}
