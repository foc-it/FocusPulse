import { Github } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200/80 py-10 text-sm text-slate-500 dark:border-white/8 dark:text-slate-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
        <div className="flex items-center gap-2.5">
          <img
            src="./assets/title.png"
            alt="FocusPulse"
            className="h-5 w-5 object-contain dark:brightness-100 brightness-0"
          />
          <span>
            <strong className="font-semibold text-slate-800 dark:text-slate-200">FocusPulse</strong> by{' '}
            <a
              href="https://github.com/foc-it"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:underline dark:text-indigo-400"
            >
              foc-it
            </a>{' '}
          </span>
        </div>

        <div className="flex items-center gap-5">
          <a href="#downloads" onClick={(e) => { e.preventDefault(); document.getElementById('downloads')?.scrollIntoView({ behavior: 'smooth' }); }} className="hover:text-slate-900 dark:hover:text-white">
            Download
          </a>
          <a href="#projects" onClick={(e) => { e.preventDefault(); document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }); }} className="hover:text-slate-900 dark:hover:text-white">
            Other Projects
          </a>
          <a
            href="https://github.com/foc-it/FocusPulse"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
