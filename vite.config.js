import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

function copyStaticDirsAndAndroidIconsPlugin() {
  return {
    name: 'focuspulse-copy-static-dirs-and-icons',
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.resolve(rootDir, 'dist');
      
      // Ensure all static directories are reliably copied into dist/
      for (const dir of ['assets', 'css', 'js', 'config', 'webfonts', 'Authentication']) {
        const src = path.resolve(rootDir, dir);
        const dest = path.resolve(outDir, dir);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true, force: true });
        }
      }

      // Production never ships or requests dev-only config.local.js (defaults are built safely into firebase.js)
      const distConfigLocal = path.resolve(outDir, 'js', 'config.local.js');
      if (fs.existsSync(distConfigLocal)) {
        fs.rmSync(distConfigLocal, { force: true });
      }

      // Ensure manifest, service worker, and mobile OAuth bridge are copied
      for (const file of ['manifest.json', 'sw.js', 'oauth-mobile.html', 'oauth-mobile.js', 'oauth-mobile.css']) {
        const fileSrc = path.resolve(rootDir, file);
        if (fs.existsSync(fileSrc)) {
          fs.copyFileSync(fileSrc, path.resolve(outDir, file));
        }
      }

      // Ensure root index.html is copied to dist/index.html with strict relative asset paths & no dev-only config.local.js request
      const rootIndex = path.resolve(rootDir, 'index.html');
      const distIndex = path.resolve(outDir, 'index.html');
      if (fs.existsSync(rootIndex)) {
        let htmlContent = fs.readFileSync(rootIndex, 'utf-8');
        // Strip development-only local config script in production builds to prevent 404 ERR_ABORTED
        htmlContent = htmlContent.replace(/^[ \t]*<script[^>]+src="\/?js\/config\.local\.js"[^>]*><\/script>\r?\n?/gmi, '');
        // Ensure all href and src paths are relative (no root-slash /assets or /css)
        htmlContent = htmlContent.replace(/href="\/assets\//g, 'href="assets/');
        htmlContent = htmlContent.replace(/src="\/assets\//g, 'src="assets/');
        htmlContent = htmlContent.replace(/href="\/css\//g, 'href="css/');
        htmlContent = htmlContent.replace(/src="\/js\//g, 'src="js/');
        fs.writeFileSync(distIndex, htmlContent, 'utf-8');
      }

      // Automatically sync official FocusPulse logo icons into Tauri Android resource directories if initialized
      try {
        const androidIconsSrc = path.resolve(rootDir, 'src-tauri', 'icons', 'android');
        const androidResDest = path.resolve(rootDir, 'src-tauri', 'gen', 'android', 'app', 'src', 'main', 'res');
        if (fs.existsSync(androidIconsSrc) && fs.existsSync(androidResDest)) {
          const mipmaps = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
          for (const mm of mipmaps) {
            const sDir = path.join(androidIconsSrc, mm);
            const dDir = path.join(androidResDest, mm);
            if (fs.existsSync(sDir)) {
              fs.mkdirSync(dDir, { recursive: true });
              fs.cpSync(sDir, dDir, { recursive: true, force: true });
            }
          }
          const bgXmlPath = path.join(androidResDest, 'values', 'ic_launcher_background.xml');
          if (fs.existsSync(path.join(androidResDest, 'values'))) {
            fs.writeFileSync(
              bgXmlPath,
              '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#4f46e5</color>\n</resources>\n',
              'utf-8'
            );
          }
          const vecFg = path.join(androidResDest, 'drawable', 'ic_launcher_foreground.xml');
          const vecFgV24 = path.join(androidResDest, 'drawable-v24', 'ic_launcher_foreground.xml');
          if (fs.existsSync(vecFg)) fs.rmSync(vecFg, { force: true });
          if (fs.existsSync(vecFgV24)) fs.rmSync(vecFgV24, { force: true });
          const anyDpiDir = path.join(androidResDest, 'mipmap-anydpi-v26');
          if (fs.existsSync(anyDpiDir)) {
            const adaptiveXml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n';
            fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf-8');
            fs.writeFileSync(path.join(anyDpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf-8');
          }
        }
      } catch (err) {
        // Non-fatal if Android directory is not initialized yet
      }
    }
  };
}

function devConfigLocalFallbackPlugin() {
  return {
    name: 'focuspulse-dev-config-local-fallback',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/js/config.local.js' && !fs.existsSync(path.resolve(process.cwd(), 'js', 'config.local.js'))) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.end('window.FOCUSPULSE_PRIVATE_CONFIG = window.FOCUSPULSE_PRIVATE_CONFIG || { geminiKey: "", firebaseConfig: null };\n');
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: './', // Strict relative pathing for native desktop WebView2 & Android WebView
  clearScreen: false,
  server: {
    port: 3000,
    strictPort: true,
    host: 'localhost',
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari13',
    minify: !process.env.TAURI_ENV_DEBUG ? 'esbuild' : false,
    sourcemap: Boolean(process.env.TAURI_ENV_DEBUG),
  },
  plugins: [copyStaticDirsAndAndroidIconsPlugin(), devConfigLocalFallbackPlugin()],
});
