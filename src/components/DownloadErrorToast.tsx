import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, ExternalLink, X } from 'lucide-react';
import { GITHUB_RELEASE_PAGE } from '@/hooks/useLatestRelease';

interface DownloadErrorToastProps {
  message: string | null;
  onClose: () => void;
}

export function DownloadErrorToast({ message, onClose }: DownloadErrorToastProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!message) return undefined;
    const id = window.setTimeout(onClose, 5000);
    return () => window.clearTimeout(id);
  }, [message, onClose]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.25 }}
          className="fixed right-5 bottom-5 z-50 w-full max-w-sm overflow-hidden rounded-2xl border border-amber-500/35 bg-white/95 p-3.5 shadow-xl backdrop-blur-xl dark:bg-[#161928]/95"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <div className="flex-1 text-xs">
              <p className="font-medium text-slate-900 dark:text-slate-100">{message}</p>
              <div className="mt-2.5 flex items-center gap-2">
                <a
                  href={GITHUB_RELEASE_PAGE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-indigo-500"
                >
                  GitHub Release
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dismiss notice"
              className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
            <motion.div
              key={message}
              initial={{ width: '100%' }}
              animate={{ width: '0%' }}
              transition={{ duration: 5, ease: 'linear' }}
              className="h-full rounded-full bg-amber-500"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
