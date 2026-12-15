import { Link } from 'react-router-dom';
import { ArrowUpRight, Layers } from 'lucide-react';
import { GhostFibers } from '@/components/animations/GhostFibers';
import { AnimatedContent } from '@/components/animations/AnimatedContent';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { Badge } from '@/components/ui/Badge';

export function AboutAndProjects() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="about-heading">
      <AnimatedContent distance={40} duration={0.7} stagger={0.1}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* About FocusPulse & foc-it */}
          <MouseSpotlight className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white/85 p-7 dark:border-white/10 dark:bg-[#161928]/90">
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
              <Badge variant="indigo">About FocusPulse</Badge>
              <h2 id="about-heading" className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
                Built by foc-it
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                FocusPulse is crafted for calm daily execution—combining a Pomodoro timer, 7-day habit grid, active course tasks, and Zenith AI coaching in one lightweight desktop, mobile, and web app.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="https://github.com/foc-it"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:border-indigo-500/40 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-100"
                >
                  github.com/foc-it
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </MouseSpotlight>

          {/* Other Projects Card */}
          <MouseSpotlight className="rounded-3xl border border-slate-200/85 bg-white/85 p-7 dark:border-white/10 dark:bg-[#161928]/90">
            <div className="flex items-center justify-between">
              <Badge>Other Projects</Badge>
              <Layers className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            </div>
            <h3 className="font-display mt-3 text-2xl font-bold text-slate-900 dark:text-white">
              TimendeX
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Multi-company attendance, people, leave, and payroll management app for small teams.
            </p>
            <div className="mt-5">
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/25 dark:text-indigo-300"
              >
                Explore Other Projects
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </MouseSpotlight>
        </div>
      </AnimatedContent>
    </section>
  );
}
