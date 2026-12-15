import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { Badge } from '@/components/ui/Badge';

const OTHER_PROJECTS = [
  {
    name: 'TimendeX',
    tag: 'Team Operations',
    description:
      'Multi-company attendance, people, leave, and payroll management app for small teams with Excel and PDF reporting.',
    url: 'https://foc-it.github.io/TimendeX/',
  },
];

export function ProjectsPage() {
  return (
    <>
      <Helmet>
        <title>Other Projects — foc-it</title>
        <meta
          name="description"
          content="Explore TimendeX by foc-it — multi-company attendance, people, leave, and payroll management."
        />
      </Helmet>

      <section className="mx-auto max-w-5xl px-4 py-14" aria-labelledby="projects-heading">
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-500/40 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to FocusPulse
          </Link>
        </div>

        <div className="mb-10 max-w-2xl">
          <Badge variant="indigo">foc-it Ecosystem</Badge>
          <h1
            id="projects-heading"
            className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            Other Projects by foc-it
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Alongside FocusPulse, foc-it builds focused desktop and mobile tools for small teams and everyday productivity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {OTHER_PROJECTS.map((proj) => (
            <MouseSpotlight
              key={proj.name}
              className="flex flex-col justify-between rounded-3xl border border-slate-200/85 bg-white/85 p-7 dark:border-white/10 dark:bg-[#161928]/90"
            >
              <div>
                <Badge>{proj.tag}</Badge>
                <h2 className="font-display mt-4 text-xl font-bold text-slate-900 dark:text-white">
                  {proj.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {proj.description}
                </p>
              </div>
              <div className="mt-6">
                <a
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/25 dark:text-indigo-300"
                >
                  Visit TimendeX
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </MouseSpotlight>
          ))}
        </div>
      </section>
    </>
  );
}
