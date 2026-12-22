import { useEffect, useState } from 'react';

export const GITHUB_RELEASE_PAGE = 'https://github.com/foc-it/FocusPulse/releases/latest';
const GITHUB_API_LATEST = 'https://api.github.com/repos/foc-it/FocusPulse/releases/latest';

export interface ReleaseAssetInfo {
  version: string;
  exeName: string;
  exeUrl: string | null;
  apkName: string;
  apkUrl: string | null;
  loaded: boolean;
  error: boolean;
}

const DEFAULT_VERSION = '1.1.0';

export function useLatestRelease() {
  const [release, setRelease] = useState<ReleaseAssetInfo>({
    version: DEFAULT_VERSION,
    exeName: `FocusPulse_${DEFAULT_VERSION}_x64-setup.exe`,
    exeUrl: `https://github.com/foc-it/FocusPulse/releases/latest/download/FocusPulse_${DEFAULT_VERSION}_x64-setup.exe`,
    apkName: `FocusPulse_${DEFAULT_VERSION}.apk`,
    apkUrl: `https://github.com/foc-it/FocusPulse/releases/latest/download/FocusPulse_${DEFAULT_VERSION}.apk`,
    loaded: false,
    error: false,
  });

  useEffect(() => {
    let cancelled = false;

    async function fetchLatest() {
      try {
        const res = await fetch(GITHUB_API_LATEST, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const rawTag = String(data?.tag_name || DEFAULT_VERSION);
        const version = rawTag.replace(/^v/i, '') || DEFAULT_VERSION;
        const assets: Array<{ name?: string; browser_download_url?: string }> = Array.isArray(data?.assets)
          ? data.assets
          : [];

        const exeAsset =
          assets.find((a) => /^FocusPulse_.*_x64-setup\.exe$/i.test(a.name || '')) ||
          assets.find((a) => /\.exe$/i.test(a.name || ''));
        const apkAsset =
          assets.find((a) => /^FocusPulse_.*\.apk$/i.test(a.name || '')) ||
          assets.find((a) => /\.apk$/i.test(a.name || ''));

        if (!cancelled) {
          setRelease({
            version,
            exeName: exeAsset?.name || `FocusPulse_${version}_x64-setup.exe`,
            exeUrl: exeAsset?.browser_download_url || null,
            apkName: apkAsset?.name || `FocusPulse_${version}.apk`,
            apkUrl: apkAsset?.browser_download_url || null,
            loaded: true,
            error: false,
          });
        }
      } catch {
        if (!cancelled) {
          setRelease((prev) => ({
            ...prev,
            loaded: true,
            error: true,
          }));
        }
      }
    }

    fetchLatest();
    return () => {
      cancelled = true;
    };
  }, []);

  return release;
}

export function triggerDirectDownload(url: string, filename: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
