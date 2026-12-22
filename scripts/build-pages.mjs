import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const appDistDir = path.join(rootDir, 'dist');
const siteDir = path.join(rootDir, 'site');
const siteDistDir = path.join(siteDir, 'dist');
const pagesDistDir = path.join(rootDir, '_pages_dist');
const dashboardDir = path.join(pagesDistDir, 'Dashboard');

const DASHBOARD_SECTIONS = [
  'Focus',
  'Home',
  'Tasks',
  'Habits',
  'Study',
  'Timer',
  'Plans',
  'Hydration',
  'AI',
  'Account',
  'Profile',
  'Achievements',
  'Settings',
];

function run(cmd, cwd = rootDir) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function buildAll() {
  if (!fs.existsSync(path.join(siteDir, 'node_modules'))) {
    run('npm install', siteDir);
  }

  run('npm run build', rootDir);
  run('npm run build', siteDir);

  fs.rmSync(pagesDistDir, { recursive: true, force: true });
  fs.mkdirSync(pagesDistDir, { recursive: true });

  // 1. Copy official Showcase / About site to root (/)
  fs.cpSync(siteDistDir, pagesDistDir, { recursive: true, force: true });

  // 2. Copy main FocusPulse Web App bundle to /Dashboard/ and pin <base href="./"> so pushState/replaceState preserves asset & SW resolution
  fs.mkdirSync(dashboardDir, { recursive: true });
  fs.cpSync(appDistDir, dashboardDir, { recursive: true, force: true });

  // 2b. Copy hosted /Authentication/ Google OAuth bridge into _pages_dist/Authentication/ + ensure assets/ exist at root too
  const authSrcDir = path.join(rootDir, 'Authentication');
  const authPagesDir = path.join(pagesDistDir, 'Authentication');
  if (fs.existsSync(authSrcDir)) {
    fs.mkdirSync(authPagesDir, { recursive: true });
    fs.cpSync(authSrcDir, authPagesDir, { recursive: true, force: true });
  }
  const appAssetsDir = path.join(appDistDir, 'assets');
  const rootAssetsPagesDir = path.join(pagesDistDir, 'assets');
  if (fs.existsSync(appAssetsDir)) {
    fs.mkdirSync(rootAssetsPagesDir, { recursive: true });
    // Preserve Showcase assets from site/public/assets (e.g., title.png square hero logo) instead of overwriting with Dashboard assets.
    fs.cpSync(appAssetsDir, rootAssetsPagesDir, { recursive: true, force: false });
  }

  const rawDashIndex = fs.readFileSync(path.join(appDistDir, 'index.html'), 'utf-8');
  const rootDashHtml = rawDashIndex.replace(/<head([^>]*)>/i, '<head$1>\n    <base href="./">');
  fs.writeFileSync(path.join(dashboardDir, 'index.html'), rootDashHtml, 'utf-8');

  // 3. Create HTTP-200 entry pages for every /Dashboard/<Section>/ URL using relative <base href="../">
  const sectionHtml = rawDashIndex.replace(/<head([^>]*)>/i, '<head$1>\n    <base href="../">');

  for (const seg of DASHBOARD_SECTIONS) {
    const secDir = path.join(dashboardDir, seg);
    fs.mkdirSync(secDir, { recursive: true });
    fs.writeFileSync(path.join(secDir, 'index.html'), sectionHtml, 'utf-8');
  }

  // 4. Smart CSP-clean 404.html + external redirect-404.js normalizing mixed-case /Dashboard/<section> or /downloads URLs on GitHub Pages
  const redirect404Js = `(function () {
  var p = window.location.pathname || '/';
  var q = window.location.search || '';
  var h = window.location.hash || '';
  var dashMatch = /^(.*)\\/dashboard(?:\\/([^/?#]+))?/i.exec(p);
  if (dashMatch) {
    var prefix = dashMatch[1] || '';
    var rawSeg = (dashMatch[2] || '').toLowerCase();
    var map = {
      focus: 'Focus', home: 'Focus', tasks: 'Tasks', habits: 'Habits',
      study: 'Study', timer: 'Timer', plans: 'Study', hydration: 'Hydration',
      ai: 'AI', zenith: 'AI', coach: 'AI',
      account: 'Account', profile: 'Account', achievements: 'Achievements', settings: 'Settings'
    };
    var canonical = map[rawSeg] || 'Focus';
    window.location.replace(prefix + '/Dashboard/' + canonical + '/' + q + h);
    return;
  }
  if (/\\/downloads?(?:\\/|$)/i.test(p)) {
    var repoBase = p.replace(/\\/downloads?(?:\\/.*)?$/i, '/');
    window.location.replace(repoBase + '#/downloads');
    return;
  }
  var authMatch = /^(.*)\\/authentication(?:\\/.*)?$/i.exec(p);
  if (authMatch) {
    var authPrefix = authMatch[1] || '';
    window.location.replace(authPrefix + '/Authentication/' + q + h);
    return;
  }
  var rootGuess = /\\/FocusPulse\\//i.test(p) ? '/FocusPulse/' : '/';
  window.location.replace(rootGuess);
})();
`;
  fs.writeFileSync(path.join(pagesDistDir, 'redirect-404.js'), redirect404Js, 'utf-8');

  const fallback404 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>FocusPulse — Redirecting...</title>
  <script src="/FocusPulse/redirect-404.js"></script>
</head>
<body></body>
</html>
`;
  fs.writeFileSync(path.join(pagesDistDir, '404.html'), fallback404, 'utf-8');
  fs.writeFileSync(path.join(pagesDistDir, '.nojekyll'), '', 'utf-8');

  console.log(`FocusPulse Pages bundle assembled cleanly at ${pagesDistDir}`);
}

buildAll();
