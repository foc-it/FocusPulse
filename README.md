<p align="center">
  <img src="assets/banner.jpg" alt="FocusPulse" width="100%">
</p>

<h3 align="center">Deep work, timers, and calm productivity.</h3>

<p align="center">
  FocusPulse is a free, offline-first productivity, habit flow, smart task, hydration, and AI coaching workspace built by <a href="https://github.com/foc-it">Foc-It</a>. No ads. No subscriptions. Instant cross-device sync.
</p>

<p align="center">
  <a href="https://github.com/foc-it/FocusPulse/releases/latest"><img src="https://img.shields.io/github/v/release/foc-it/FocusPulse?label=latest%20release&color=6366f1" alt="Latest release"></a>
  <a href="https://github.com/foc-it/FocusPulse/releases"><img src="https://img.shields.io/github/downloads/foc-it/FocusPulse/total?label=downloads&color=6366f1" alt="Downloads"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-4f46e5" alt="License: GPL-3.0"></a>
  <img src="https://img.shields.io/badge/Tauri%202-Rust%20%C2%B7%20TypeScript%20%C2%B7%20Kotlin-6366f1" alt="Tauri 2, Rust, TypeScript, and Kotlin">
</p>

<p align="center">
  <a href="https://github.com/foc-it/FocusPulse/releases/latest"><img src="assets/badge_github.png" alt="Get it on GitHub" height="52"></a>
  &nbsp;
  <a href="https://github.com/foc-it/FocusPulse"><img src="assets/additional/rate_us.png" alt="Star FocusPulse on GitHub" height="52"></a>
</p>

<p align="center">
  <a href="https://foc-it.github.io/FocusPulse/#/downloads"><b>Download</b></a>
  &nbsp;·&nbsp;
  <a href="https://foc-it.github.io/FocusPulse/">Website</a>
  &nbsp;·&nbsp;
  <a href="https://foc-it.github.io/FocusPulse/Dashboard/">Web Dashboard</a>
  &nbsp;·&nbsp;
  <a href="assets/Readme.md">Full UI &amp; Feature Guide</a>
  &nbsp;·&nbsp;
  <a href="docs/ARCHITECTURE.md">Architecture</a>
</p>

<h2 align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/devices-dark.svg"><img src="assets/icons/devices-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Available on</h2>

<table align="center">
  <tr>
    <td align="center">
      <a href="https://foc-it.github.io/FocusPulse/#/downloads">
        <img src="assets/additional/badge_windows.png" alt="Download for Windows" height="52"><br>
        <b>Windows (.exe)</b>
      </a>
    </td>
    <td align="center">
      <a href="https://foc-it.github.io/FocusPulse/#/downloads">
        <img src="assets/additional/badge_android.png" alt="Download for Android" height="52"><br>
        <b>Android (.apk)</b>
      </a>
    </td>
    <td align="center">
      <a href="https://foc-it.github.io/FocusPulse/Dashboard/">
        <img src="assets/additional/badge_web.png" alt="Launch on Web" height="52"><br>
        <b>Web App &amp; PWA</b>
      </a>
    </td>
  </tr>
</table>

<h2 align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/gallery-dark.svg"><img src="assets/icons/gallery-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Screenshots</h2>

<p align="center">
  <img src="assets/screenshots/dark-home.png" alt="Dashboard — Dark Mode" width="32%">
  <img src="assets/screenshots/dark-tasks.png" alt="Smart Task Tracker" width="32%">
  <img src="assets/screenshots/dark-habits.png" alt="Habit Flow &amp; Analytics" width="32%">
<br>
  <img src="assets/screenshots/light-home.png" alt="Dashboard — Light Mode" width="32%">
  <img src="assets/screenshots/dark-plans.png" alt="Pomodoro &amp; Hydration" width="32%">
  <img src="assets/screenshots/dark-zenith.png" alt="Zenith AI Coach" width="32%">
</p>

<p align="center">
  <img src="assets/screenshots/mobile-dark-home.png" alt="Mobile Home" width="24%">
  <img src="assets/screenshots/mobile-light-tasks.png" alt="Mobile Tasks" width="24%">
  <img src="assets/screenshots/mobile-dark-habits.png" alt="Mobile Habits" width="24%">
  <img src="assets/screenshots/mobile-dark-zenith.png" alt="Mobile Zenith AI" width="24%">
</p>

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/star-dark.svg"><img src="assets/icons/star-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Features

| Feature | What it does |
|---|---|
| **Smart Pomodoro Timer** | Focus, Short Break, and Long Break intervals with instant presets (`Normal`, `Blitz`, `Quick Rev`, `Extra+`), ambient Flow state, and timestamp-validated inactivity resets |
| **Smart Task Tracker** | Urgency filters, Quick Add inline bar, expandable search, overdue vs due-today reporting, category pie chart, and one-tap archive restore |
| **Habit Flow &amp; 7-Day Grid** | Unlimited daily habits, 7-day interactive grid, behavior tags, Streak Leaderboard, Weekly Consistency animated bar charts, and instant Complete All Today |
| **Animated Hydration Tracker** | Interactive glass fill level (`x/y` glasses), `+Drink`, `+250ml`, `+500ml`, `Complete`, custom capacity settings, midnight auto-reset, and direct Android notification `Drink +` actions |
| **Yearly Activity Heatmap** | GitHub-style daily contribution grid on desktop with year navigation and click-to-inspect daily breakdowns |
| **Zenith AI Coach** | Context-aware study coach with offline fact &amp; safe arithmetic engine, conversation memory, quick prompts, and inline custom reminder scheduling |
| **Flow Arc &amp; Monthly Identity** | Level 1–5 rank milestones, earnable Behavioral Tags, Flow Arc visual story deck, and PNG/text share cards |
| **Themes &amp; Liquid Glass Mode** | Dark and Light surfaces paired with Obsidian, custom accents, profile-extracted palettes, Normal static surfaces, and Liquid Glass visuals |
| **Offline-First Cloud Sync** | Record-level Firestore synchronization with local pending-op queues, deletion tombstones, automatic conflict merging, and multi-device convergence |
| **Windows Tray &amp; Mini-Player** | Native Tauri desktop experience (`480x720` minimum window), minimize-to-tray, floating Pomodoro mini-player, and local Windows toast alarms |

For a complete breakdown of every UI module, screen, route, and internal workflow, read [assets/Readme.md](assets/Readme.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/download-dark.svg"><img src="assets/icons/download-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Download &amp; install

| Platform | Get it |
|---|---|
| **Windows** | Download `FocusPulse_1.1.0_x64-setup.exe` from the [Downloads Page](https://foc-it.github.io/FocusPulse/#/downloads) or [Latest Release](https://github.com/foc-it/FocusPulse/releases/latest). |
| **Android** | Download the signed `FocusPulse_1.1.0.apk` for Android 7.0+ (`minSdk 24`, `arm64-v8a`) from the [Downloads Page](https://foc-it.github.io/FocusPulse/#/downloads) or [Latest Release](https://github.com/foc-it/FocusPulse/releases/latest). |
| **Web / PWA** | Launch the [Web Dashboard](https://foc-it.github.io/FocusPulse/Dashboard/) directly in any modern browser, or explore the [Official Website](https://foc-it.github.io/FocusPulse/). |

Installed builds support startup update checks (at most once per 12 hours) pointing directly to the official downloads portal.

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/code-dark.svg"><img src="assets/icons/code-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Build it yourself

```powershell
# Install root & showcase dependencies
npm install
npm --prefix site install

# Local web development server (http://localhost:3000)
npm run dev

# Build Web + Showcase GitHub Pages bundle (_pages_dist/)
npm run build:pages

# Build Windows NSIS desktop installer (.exe)
npm run tauri:exe

# Build & sign Android Release APK (.apk)
npm run tauri:apk
npm run apk:sign
```

Requires **Node.js 20+**, **Rust stable** (with Android targets for mobile), **JDK 17+**, and **Android SDK platform 36**. Architecture, multi-route dashboard URLs (`/Dashboard/Focus/`, `/Tasks/`, `/Habits/`, `/Study/`, `/AI/`, `/Account/`, `/Settings/`), and Android signing steps are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/shield-dark.svg"><img src="assets/icons/shield-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Privacy &amp; security

No ads, no telemetry trackers, and full offline-first Guest mode with zero mandatory account creation.

- **Strict Content Security Policy** — zero inline event handlers (`on*=`), zero inline `<script>` tags, and zero `eval()` / dynamic `Function()` evaluation.
- **Encrypted &amp; Sealed Local Storage** — sensitive workspace caches are sealed with origin-bound HMAC-authenticated stream encryption (`fpSecureStorage`), and email passwords are never stored in plaintext (migrated to iterated salted SHA-256 verifiers).
- **Scoped Cloud Sync** — Firebase Firestore rules enforce per-UID workspace ownership (`users/{uid}`) and strict email-claim verification (`users_by_email/{emailKey}`).
- **Desktop IPC Hardening** — loopback OAuth enforces `Host`/`Origin` validation and `<script>` escaping; native backup reads and PNG exports enforce canonical path, header, and size validation.

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/groups-dark.svg"><img src="assets/icons/groups-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> Community &amp; creator

<p>
  <a href="https://github.com/foc-it"><img src="assets/focit.png" alt="Foc-It" width="28" align="absmiddle"></a>
  &nbsp;Built by <a href="https://github.com/azmee7"><b>azmee7</b></a> under <a href="https://github.com/foc-it"><b>Foc-It</b></a> · Contact: <a href="mailto:info.focit@gmail.com">info.focit@gmail.com</a>
</p>

- **Report a bug or request a feature** — open an [issue](https://github.com/foc-it/FocusPulse/issues) with your platform, app version, and steps to reproduce.
- **Direct support** — reach out via [info.focit@gmail.com](mailto:info.focit@gmail.com).

## <picture><source media="(prefers-color-scheme: dark)" srcset="assets/icons/license-dark.svg"><img src="assets/icons/license-light.svg" width="34" height="34" align="absmiddle" alt=""></picture> License

FocusPulse is licensed under the **GNU General Public License v3.0 (GPL-3.0)**. You are free to run, study, share, and modify this software under the terms of the GPL-3.0 license. See [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for details.
