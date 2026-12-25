import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Copy, Download, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { MouseSpotlight } from '@/components/animations/MouseSpotlight';
import { SpecularButton } from '@/components/animations/SpecularButton';
import { DownloadErrorToast } from '@/components/DownloadErrorToast';
import { GITHUB_RELEASE_PAGE, triggerDirectDownload, useLatestRelease } from '@/hooks/useLatestRelease';

export const APP_VERSION = '1.1.0';
export const RELEASE_PAGE_URL = GITHUB_RELEASE_PAGE;

export function DownloadBanner() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [platformOpen, setPlatformOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const release = useLatestRelease();

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPlatformOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDirectDownload = (kind: 'exe' | 'apk') => {
    setPlatformOpen(false);
    const url = kind === 'exe' ? release.exeUrl : release.apkUrl;
    const name = kind === 'exe' ? release.exeName : release.apkName;
    if (!url || release.error) {
      setErrorMsg(`${kind} isn't available — try in GitHub Release`);
      return;
    }
    triggerDirectDownload(url, name);
  };

  const targets = [
    {
      id: 'windows',
      kind: 'exe' as const,
      title: 'Windows (x64)',
      subtitle: 'Windows Installer (.exe)',
      badge: 'Windows 10 / 11 (x64)',
      icon: Monitor,
      filename: release.exeName,
      url: release.exeUrl,
    },
    {
      id: 'android',
      kind: 'apk' as const,
      title: 'Android APK',
      subtitle: 'Signed Package (.apk)',
      badge: 'Android 8.0+',
      icon: Smartphone,
      filename: release.apkName,
      url: release.apkUrl,
    },
  ];

  return (
    <section id="downloads" className="mx-auto w-full max-w-6xl min-w-0 px-4 pt-12 pb-2" aria-labelledby="download-banner-heading">
      <div className="relative overflow-visible rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-[#14172b] via-[#111324] to-[#0b0d17] p-7 text-slate-100 shadow-xl sm:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        </div>

        <div className="relative z-10">
          <span className="inline-flex items-center rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300">
            GitHub Latest Release · v{release.version}
          </span>

          <h2
            id="download-banner-heading"
            className="font-display mt-4 text-2xl font-extrabold tracking-tight text-white sm:text-4xl"
          >
            Download FocusPulse
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Grab the latest verified installer directly from GitHub Releases—available for Windows 64-bit desktop and Android.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div ref={pickerRef} className="relative">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setPlatformOpen((prev) => !prev)}
                aria-expanded={platformOpen}
                aria-haspopup="menu"
                className="font-display inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold tracking-tight text-slate-950 shadow-sm transition hover:bg-indigo-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Choose Platform</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${platformOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </motion.button>

              <AnimatePresence>
                {platformOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="absolute left-0 top-12 z-30 w-64 max-w-[calc(100vw-3rem)] overflow-hidden rounded-2xl border border-indigo-500/30 bg-[#161928]/95 p-1.5 shadow-2xl backdrop-blur-xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleDirectDownload('exe')}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-500/20 cursor-pointer"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                        <Monitor className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">Windows (x64)</p>
                        <p className="truncate font-mono text-[10px] text-indigo-300">{release.exeName}</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleDirectDownload('apk')}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-indigo-500/20 cursor-pointer"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                        <Smartphone className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white">Android APK</p>
                        <p className="truncate font-mono text-[10px] text-indigo-300">{release.apkName}</p>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => handleCopy('release', GITHUB_RELEASE_PAGE)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-medium text-slate-200 transition hover:border-indigo-400/40 hover:bg-white/10 cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copiedId === 'release' ? (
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

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
            {targets.map((target) => {
              const Icon = target.icon;
              const isCopied = copiedId === target.id;
              return (
                <MouseSpotlight
                  key={target.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition hover:border-indigo-400/45"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                        {target.badge}
                      </span>
                    </div>

                    <h3 className="font-display mt-4 text-xl font-bold text-white">{target.title}</h3>
                    <p className="mt-0.5 font-mono text-xs text-indigo-300">{target.subtitle}</p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2.5">
                    <SpecularButton
                      type="button"
                      onClick={() => handleDirectDownload(target.kind)}
                      className="font-display inline-flex h-10 items-center gap-2 rounded-full px-5 text-sm font-bold tracking-tight text-indigo-50 cursor-pointer"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span className="font-display text-sm font-bold tracking-tight">Download</span>
                    </SpecularButton>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleCopy(target.id, target.url || GITHUB_RELEASE_PAGE)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-slate-200 transition hover:border-indigo-400/40 cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" />
                          <span className="text-indigo-300">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </MouseSpotlight>
              );
            })}
          </div>
        </div>
      </div>

      <DownloadErrorToast message={errorMsg} onClose={() => setErrorMsg(null)} />
    </section>
  );
}
