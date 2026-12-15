import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Copy, Download, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { SpecularButton } from '@/components/animations/SpecularButton';
import { MagneticButton } from '@/components/animations/MagneticButton';
import { Badge } from '@/components/ui/Badge';
import {
  ANDROID_DOWNLOAD_URL,
  APP_VERSION,
  RELEASE_PAGE_URL,
  WINDOWS_DOWNLOAD_URL,
} from '@/components/DownloadBanner';

const DOWNLOAD_TARGETS = [
  {
    id: 'windows',
    title: 'Windows (x64)',
    subtitle: 'Windows Installer (.exe)',
    badge: 'Windows 10 / 11 (x64)',
    icon: Monitor,
    filename: `FocusPulse_${APP_VERSION}_x64-setup.exe`,
    url: WINDOWS_DOWNLOAD_URL,
    notes: 'Multi-resolution icon, native tray support, and zero-bloat installer.',
  },
  {
    id: 'android',
    title: 'Android APK',
    subtitle: 'Signed Package (.apk)',
    badge: 'Android 8.0+',
    icon: Smartphone,
    filename: `FocusPulse_${APP_VERSION}.apk`,
    url: ANDROID_DOWNLOAD_URL,
    notes: 'Pocket Pomodoro timer, 7-day habit check-ins, and Zenith Quick Notes.',
  },
] as const;

export function DownloadPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard API fallback ignored if blocked
    }
  };

  return (
    <>
      <Helmet>
        <title>Download FocusPulse v{APP_VERSION} — Windows (.exe) &amp; Android (.apk)</title>
        <meta
          name="description"
          content={`Download FocusPulse v${APP_VERSION} for Windows (.exe) and Android (.apk) directly from GitHub Releases.`}
        />
      </Helmet>

      <section className="mx-auto max-w-5xl px-4 py-14" aria-labelledby="download-heading">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-500/40 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Showcase
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => handleCopy('release', RELEASE_PAGE_URL)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/80 px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-indigo-500/40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
            >
              {copiedId === 'release' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span className="text-indigo-400">Copied Release URL</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Release URL</span>
                </>
              )}
            </motion.button>

            <MagneticButton strength={0.2}>
              <a
                href={RELEASE_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/12 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
              >
                <span>Open Release GitHub</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </MagneticButton>
          </div>
        </div>

        <div className="mb-10 max-w-2xl">
          <Badge variant="indigo">GitHub Latest Release · v{APP_VERSION}</Badge>
          <h1
            id="download-heading"
            className="font-display mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white"
          >
            Download FocusPulse
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Grab the latest verified installer directly from GitHub Releases—available for Windows 64-bit desktop and Android.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {DOWNLOAD_TARGETS.map((target) => {
            const Icon = target.icon;
            const isCopied = copiedId === target.id;
            return (
              <MouseSpotlight
                key={target.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/85 bg-white/85 p-7 dark:border-white/10 dark:bg-[#161928]/90"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-500 ring-1 ring-indigo-500/30">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <Badge>{target.badge}</Badge>
                  </div>

                  <h2 className="font-display mt-5 text-xl font-bold text-slate-900 dark:text-white">
                    {target.title}
                  </h2>
                  <p className="mt-0.5 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                    {target.filename}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {target.notes}
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a href={target.url} download={target.filename}>
                    <SpecularButton
                      size="md"
                      radius={999}
                      tint="#4f46e5"
                      tintOpacity={0.22}
                      textColor="#eef2ff"
                      lineColor="#818cf8"
                      baseColor="#312e81"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download {target.filename}</span>
                    </SpecularButton>
                  </a>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => handleCopy(target.id, target.url)}
                    aria-label={isCopied ? `Copied ${target.filename} URL` : `Copy ${target.filename} download URL`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/80 px-3.5 text-xs font-medium text-slate-700 transition hover:border-indigo-500/40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 cursor-pointer"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {isCopied ? (
                        <motion.span
                          key="check"
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.6, opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className="inline-flex items-center gap-1.5 text-indigo-500"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy"
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.6, opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy URL
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </div>
              </MouseSpotlight>
            );
          })}
        </div>
      </section>
    </>
  );
}
