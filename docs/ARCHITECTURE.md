# FocusPulse Technical Architecture

This document explains the internal architecture, multi-platform runtime layout, offline-first synchronization workflow, and multi-route GitHub Pages hosting used in **FocusPulse** by **Foc-It**.

---

## 1. Multi-Platform Runtime Topology

FocusPulse is organized around a shared web frontend paired with platform-specific shells:

1. **Core Web Application (`index.html`, `js/`, `css/`, `config/`)**
   - Offline-first local state engine (`js/state.js`) backed by browser storage + Service Worker (`sw.js`).
   - Reactive dashboard renderer (`js/ui.js`), onboarding & auth gate (`js/onboarding.js`), habit flow tracker (`js/habits.js`), Pomodoro focus engine (`js/flow.js`), notification & chirm engine (`js/notifications.js`), Zenith Identity scoring (`js/zenith-identity.js`), and AI coach (`js/ai.js`).
2. **Tauri 2 Native Container (`src-tauri/`)**
   - **Windows Desktop (`src-tauri/src/main.rs`, `lib.rs`, `audio.rs`, `oauth.rs`, `sync.rs`)**: Frameless custom-titlebar window (`minWidth: 480`, `minHeight: 720`, `maximized: true`), system tray integration, bundled chime audio playback, single-instance guard, and localhost OAuth loopback handling.
   - **Android Mobile (`src-tauri/gen/android/`)**: Targets Android `compileSdk = 36`, `targetSdk = 35`, `minSdk = 24`, packaging the native `libfocuspulse_lib.so` ARM64/multi-ABI Rust core and WebView shell into `FocusPulse_1.1.0.apk`.
3. **Showcase & Release Portal (`site/`)**
   - React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Motion landing site serving release downloads, module spotlights, and sibling Foc-It projects (`TimendeX`).
4. **Cross-Platform Companion Modules (`FocusPulse-iOS/`, `FocusPulse.App/`, `FocusPulse.Core/`, `packages/core/`, `web/`)**
   - SwiftUI/WatchKit/CloudKit sources (`FocusPulse-iOS/`), Windows WPF companion runtime (`FocusPulse.App/`, `FocusPulse.Core/`), shared TypeScript domain types and sync state machine (`packages/core/`), and Astro static landing templates (`web/`).

---

## 2. Multi-Route GitHub Pages Hosting & Section Deep Links

GitHub Pages serves a unified static tree assembled into `_pages_dist/` by `scripts/build-pages.mjs`:

| Public URL | Served Artifact | Behavior |
|---|---|---|
| `https://foc-it.github.io/FocusPulse/` | `_pages_dist/index.html` | FocusPulse official Showcase & About website (`site/`) |
| `https://foc-it.github.io/FocusPulse/#/downloads` | `site/` HashRouter route | Downloads portal pulling live release assets from GitHub Releases |
| `https://foc-it.github.io/FocusPulse/#/projects` | `site/` HashRouter route | Foc-It project showcase (`TimendeX`, etc.) |
| `https://foc-it.github.io/FocusPulse/Dashboard/` | `_pages_dist/Dashboard/index.html` | Live FocusPulse Web App entry point |
| `https://foc-it.github.io/FocusPulse/Dashboard/<Section>/` | `_pages_dist/Dashboard/<Section>/index.html` | Opens FocusPulse directly on the matching section with HTTP `200 OK` |

### How `/Dashboard/<Section>/` Works Without Breaking Relative Assets

The core app is bundled with Vite using `base: './'` so all local scripts (`js/`), stylesheets (`css/`), icons (`assets/`), and JSON presets (`config/`) remain portable across `file://`, Tauri, Capacitor, and sub-path web origins.

For every section directory under `_pages_dist/Dashboard/<Section>/index.html`, `scripts/build-pages.mjs` injects:

```html
<base href="../">
```

When a user visits `https://foc-it.github.io/FocusPulse/Dashboard/Tasks/`, all relative asset fetches resolve against `/FocusPulse/Dashboard/`, while `js/ui.js` reads `INITIAL_CAPTURED_PATH` via `resolveWebDashboardTargetFromPath()` and opens the `tasks` view directly on launch (plus syncs URL history via `history.pushState` and handles browser Back/Forward via `popstate`).

A static `_pages_dist/404.html` normalizes lowercase or alternate paths (such as `/dashboard/tasks` -> `/Dashboard/Tasks/` or `/downloads` -> `/#/downloads`).

---

## 3. Record-Level Cloud Synchronization (`js/sync-engine.js`)

FocusPulse protects multi-device users (e.g., Windows Desktop + Android APK + Web Dashboard) against stale-device overwrites:

- **Persistent Device Identity & Pending Queue**: Each mutation enqueues an idempotent local operation keyed by unique record ID and device ID before any upload runs.
- **Fetch-Before-Merge**: On startup, foreground resume, and 5-second active sync ticks, cloud revisions in Firestore are fetched first. Older local state never overwrites newer cloud revisions.
- **Individual Collection Merging**:
  - Habits & historical date completion records merge per habit/day rather than blindly overwriting an entire array.
  - Hydration entries record discrete events with unique IDs so independent PC + mobile intake entries combine cleanly.
  - Tasks and reminders carry tombstone deletion metadata so deleted items do not resurrect from offline clients.
- **Offline Resilience**: Operations execute locally in 0 ms and remain queued in local storage until Firestore acknowledges receipt.
