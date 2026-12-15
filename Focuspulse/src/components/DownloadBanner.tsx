import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Copy, Download, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { DownloadErrorToast } from '@/components/DownloadErrorToast';
import { GITHUB_RELEASE_PAGE, triggerDirectDownload, useLatestRelease } from '@/hooks/useLatestRelease';

export const APP_VERSION = '1.0.1';
export const RELEASE_PAGE_URL = GITHUB_RELEASE_PAGE;

export function DownloadBanner() {
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const release = useLatestRelease();

  const handleCopyRelease = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_RELEASE_PAGE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDirectDownload = (kind: 'exe' | 'apk') => {
    const url = kind === 'exe' ? release.exeUrl : release.apkUrl;
    const name = kind === 'exe' ? release.exeName : release.apkName;
    if (!url || release.error) {
      setErrorMsg(`${kind} isn't available — try in GitHub Release`);
      return;
    }
    triggerDirectDownload(url, name);
  };

  return (
    <section className="mx-auto max-w-6xl px-4 pt-12 pb-2" aria-labelledby="download-banner-heading">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-[#14172b] via-[#111324] to-[#0b0d17] p-7 text-slate-100 shadow-xl sm:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl"
        />

        <div className="relative z-10">
          <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            GitHub Latest Release · v{release.version}
          </span>

          <h2
            id="download-banner-heading"
            className="font-display mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
          >
            Download FocusPulse for your workspace
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Grab the latest verified installer directly from GitHub Releases—available for Windows 64-bit desktop and Android.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/download">
              <motion.span
                whileTap={{ scale: 0.96 }}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-slate-950 shadow-sm transition hover:bg-indigo-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Choose Platform
              </motion.span>
            </Link>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleCopyRelease}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-medium text-slate-200 transition hover:border-indigo-400/40 hover:bg-white/10 cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copied ? (
                  <motion.span
                    key="copied"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    className="inline-flex items-center gap-1.5 text-indigo-300"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied Release URL
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Release URL
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <motion.a
              href={GITHUB_RELEASE_PAGE}
              target="_blank"
              rel="noopener noreferrer"
              whileTap={{ scale: 0.96 }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-4 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
            >
              <span>Open Release GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </motion.a>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
            <MouseSpotlight className="rounded-2xl border border-white/10 bg-white/[0.04] transition hover:border-indigo-400/45">
              <button
                type="button"
                onClick={() => handleDirectDownload('exe')}
                className="flex w-full items-start justify-between p-5 text-left cursor-pointer"
              >
                <div>
                  <Monitor className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  <p className="mt-4 text-sm font-bold text-white">Windows (x64)</p>
                  <p className="mt-0.5 font-mono text-xs text-indigo-300">
                    {release.exeName}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </button>
            </MouseSpotlight>

            <MouseSpotlight className="rounded-2xl border border-white/10 bg-white/[0.04] transition hover:border-indigo-400/45">
              <button
                type="button"
                onClick={() => handleDirectDownload('apk')}
                className="flex w-full items-start justify-between p-5 text-left cursor-pointer"
              >
                <div>
                  <Smartphone className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                  <p className="mt-4 text-sm font-bold text-white">Android APK</p>
                  <p className="mt-0.5 font-mono text-xs text-indigo-300">
                    {release.apkName}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </button>
            </MouseSpotlight>
          </div>
        </div>
      </div>

      <DownloadErrorToast message={errorMsg} onClose={() => setErrorMsg(null)} />
    </section>
  );
}
