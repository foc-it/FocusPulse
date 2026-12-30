# FocusPulse v1.1.0 — Complete UI, Function, Feature & Asset Reference

> Official exhaustive documentation & Dark/Light Mode visual guide for **FocusPulse** by **[Foc-It](https://github.com/foc-it)** (`azmee7`).

---

## 1. Visual Showcase (Dark Mode vs. Light Mode)

All screenshots inside [`assets/screenshots/`](./screenshots/) are live captures taken across every primary view in both **Obsidian Dark Mode** and **Obsidian White (Light) Mode** using demo profile **Alex Rivera**:
- **Windows Desktop EXE captures (`1920×1080`)**: `dark-*.png` and `light-*.png`
- **Android Mobile APK captures (`1080×1920`)**: `mobile-dark-*.png` and `mobile-light-*.png`

### 1.1 Desktop EXE Showcase (`1920×1080`)

#### Home & Focus Dashboard
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Home Dark](./screenshots/dark-home.png) | ![Home Light](./screenshots/light-home.png) |

#### Tasks Feed & Task Stats & Reports
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Tasks Dark](./screenshots/dark-tasks.png) | ![Tasks Light](./screenshots/light-tasks.png) |

#### Habit Flow Tracker & Analytics
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Habits Dark](./screenshots/dark-habits.png) | ![Habits Light](./screenshots/light-habits.png) |

#### Plans, Hydration & Smart Pomodoro Timer
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Plans Dark](./screenshots/dark-plans.png) | ![Plans Light](./screenshots/light-plans.png) |

#### Zenith AI Coach & Quick Study Notes
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Zenith AI Dark](./screenshots/dark-zenith.png) | ![Zenith AI Light](./screenshots/light-zenith.png) |

#### Account, Achievements & Productivity Stats
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Account Dark](./screenshots/dark-account.png) | ![Account Light](./screenshots/light-account.png) |

#### Settings, Appearance & Solid Theme Engine
| Dark Mode (`1920×1080`) | Light Mode (`1920×1080`) |
| :---: | :---: |
| ![Settings Dark](./screenshots/dark-settings.png) | ![Settings Light](./screenshots/light-settings.png) |

### 1.2 Android Mobile APK Showcase (`1080×1920`)

| View | Dark Mode (`1080×1920`) | Light Mode (`1080×1920`) |
| :--- | :---: | :---: |
| **Home & Focus** | ![Mobile Home Dark](./screenshots/mobile-dark-home.png) | ![Mobile Home Light](./screenshots/mobile-light-home.png) |
| **Tasks Feed** | ![Mobile Tasks Dark](./screenshots/mobile-dark-tasks.png) | ![Mobile Tasks Light](./screenshots/mobile-light-tasks.png) |
| **Habit Flow** | ![Mobile Habits Dark](./screenshots/mobile-dark-habits.png) | ![Mobile Habits Light](./screenshots/mobile-light-habits.png) |
| **Plans & Hydration** | ![Mobile Plans Dark](./screenshots/mobile-dark-plans.png) | ![Mobile Plans Light](./screenshots/mobile-light-plans.png) |
| **Zenith AI Coach** | ![Mobile Zenith Dark](./screenshots/mobile-dark-zenith.png) | ![Mobile Zenith Light](./screenshots/mobile-light-zenith.png) |
| **Account & Stats** | ![Mobile Account Dark](./screenshots/mobile-dark-account.png) | ![Mobile Account Light](./screenshots/mobile-light-account.png) |
| **Settings & Themes** | ![Mobile Settings Dark](./screenshots/mobile-dark-settings.png) | ![Mobile Settings Light](./screenshots/mobile-light-settings.png) |

---

## 2. Technology Stack & Platform Architecture

| Layer | Technologies Used in This Repository | Role |
| :--- | :--- | :--- |
| **Application Frontend** | HTML5 + Modular Vanilla ES JavaScript (`js/*.js`) + WebView2 / Chromium | Multi-view SPA runtime with zero virtual-DOM runtime overhead |
| **Styling & Design System** | Tailwind CSS v3 (`css/tailwind.input.css` → `css/tailwind.min.css`) + Custom Design Tokens (`css/styles.css`) | Solid High-Contrast Engine, iOS-inspired Liquid Glass (`#liquid-glass-filter` SVG refraction + CSS backdrop), and adaptive desktop/mobile CSS |
| **Animations & Micro-Interactions** | CSS Keyframes, Spring Sliding Pills, FLIP Reordering & Pointer Listeners (`.fp-spring-track`, `section-entering-left/right`, `.fp-mark-flow-check`, `.fp-row-flow-sweep`, `.fp-anim-bar`, `[data-flip-id]`, `fpAnimateCountText`, `.glass-panel.fp-spot-active`, tactile button press, expandable search/quick-add, Low-Spec/reduced-motion guards) | Smooth interruptible view transitions, radial marking flow pulses, ease-in-out chart & counter updates, FLIP task/leaderboard sorting, spring segmented tabs, desktop mouse spotlight, horizontal slider edge fades |
| **Desktop Packaging (Windows)** | **Tauri 2 + Rust** (`src-tauri/src/*.rs`, NSIS `.exe` installer) | Borderless custom window chrome, System Tray + Close-to-Tray, single-instance wakeup, independent Pomodoro Mini-Player window, local OAuth loopback server, RODIO/Win32 sound & desktop notifications |
| **Android Packaging** | **Tauri 2 Android + Capacitor (`@capacitor/core`, `@capacitor/android`)** | Universal signed APK (`FocusPulse_1.1.0.apk`), native Google Account Chooser, background notification controls (Pomodoro media notification & `+Drink` hydration action), floating glass bottom dock |
| **Cloud Backend & Sync** | Firebase Auth + Firestore (`js/firebase.js`, `js/sync-engine.js`) + `localStorage` | Record-level multi-device transactional sync (**1.2-second trailing debounce** on stable edits + **5-second live background sync** + immediate mobile foreground sync across habits, tasks, streaks, hydration, focus, achievements, and profile with `"Sync loaded successfully"` and `"Sync uploaded to cloud"` bottom chimes), conflict/tombstone resolution, offline Guest Mode, JSON backup export/import |

---

## 3. Repository & Asset Structure

```text
focuspulse/
├── index.html                        # Full multi-section UI shell, modals, SVG liquid glass filter, titlebar & navs
├── package.json                      # Build & packaging scripts (Vite, Tailwind, Tauri EXE/APK, APK signer)
├── Sign_FocusPulse_APK.ps1           # Zipalign + apksigner APK v2/v3 signing script
├── css/
│   ├── tailwind.input.css            # Tailwind directives input
│   ├── tailwind.min.css              # Pre-compiled production utility CSS
│   └── styles.css                    # Dual theme tokens, Liquid Glass, Desktop/Mobile responsive rules & animations
├── js/
│   ├── state.js                      # App state, 12 Solid Themes, 6 Rhythm Themes, Accents, Cropper & Save/Load engine
│   ├── zenith-identity.js            # Zenith Personal Identity Engine (7 Titles, 100-pt rubric, Flow Arc, 5 Levels, 15 Tags)
│   ├── notifications.js              # WebAudio synthesizer, native EXE/Android pushes, 8 AM / 7 PM / hydration schedulers
│   ├── habits.js                     # 7-day Habit Flow grid, weekly target grace (7 - Target), leaderboard & chart
│   ├── ui.js                         # Section router, Tasks Feed & Reports, Water UI, Share PNG generator, Command Palette, Mini Player, Spring Pills
│   ├── ai.js                         # Offline + BYOK Gemini Zenith AI Coach, LaTeX renderer, Reminder & Entity builders
│   ├── onboarding.js                 # Slow staged startup hero, Welcome/Auth portal, 6-step Setup Wizard & Google OAuth flow
│   ├── flow.js                       # Fullscreen Flow State overlay, quick task targets & 4-4-4 box breathing guide
│   ├── script.js                     # Boot orchestrator, wall-clock Pomodoro engine, inactivity reset & streak evaluator
│   ├── firebase.js                   # Firebase Auth/Firestore sync, account cache, guest backup guard & cross-login merge
│   └── sync-engine.js                # FocusPulseSyncBridge queued delta-sync helper
├── src-tauri/
│   ├── tauri.conf.json               # Window defaults (1280×820, min 480×720, maximized, frameless)
│   └── src/
│       ├── main.rs                   # Desktop binary entrypoint
│       ├── lib.rs                    # Window lifecycle, tray, mini-player window, reminders, notifications & file IO
│       ├── oauth.rs                  # Local HTTP loopback OAuth server with themed browser callback page
│       ├── audio.rs                  # Native audio tone synthesis for Pomodoro alarms & chimes
│       └── sync.rs                   # Background sync/desktop state bridge
└── assets/
    ├── Readme.md                     # This complete documentation reference
    ├── icon.png / logo.png / title.png / favicon.png / focit.png / azmee7.png / badge_github.png
    ├── branding/README.md            # Brand emblem usage notes
    ├── additional/                   # badge_windows.png, badge_android.png, badge_web.png, rate_us.png
    └── screenshots/                  # dark-*.png, light-*.png & primary preview PNGs
```

---

## 4. Complete Feature & UI Breakdown

### 4.1 Startup, Authentication & 6-Step Onboarding (`js/onboarding.js`)
- **Startup Loading Hero (`runEveryLaunchStartupSequence`)**: Slow, smooth `~2.15s` staged animated launch curtain with crisp vector SVG emblem (`.fp-logo-svg`), wordmark reveal, and glowing progress fill that launches into Welcome/Auth or Home Dashboard only after completion (fast-tracked in Eco/reduced-motion mode).
- **Landing / Welcome Portal**: Non-scrollable split layout displaying inline SVG brand emblem, product highlights, interactive feature preview, **Active On-Device Profiles**, **Sign In / Sign Up**, **Continue with Google**, and **Continue as Guest**.
- **6-Step Personal Setup Wizard (`openOnboardingWizard`)**:
  1. **Step A**: Display Name, Avatar Preset (12 icons + 12 gradient backgrounds) or Custom Photo Upload (auto square crop + palette extraction), plus Theme Chooser starting at **`Obsidian` default** (`Profile Based` applies only when explicitly selected).
  2. **Step B**: Features an **"Are You Studying?"** toggle (disabled by default, keeping course inputs locked until enabled directly or unlocked automatically on subject chip click) with 2-Letter Course Badges (`Mathematics`, `Computer Science`, `Physics`, etc.).
  3. **Step C**: Starter Tasks & Categories (`Studies`, `Entertainment`, `Personal`, `Reminder`) — automatically shows non-student everyday examples (`Pay electricity bill today.`, `Book a doctor appointment.`, `Renew subscription.`, `Schedule vehicle servicing.`, `Remember friend's birthday.`) when Studying Mode is off.
  4. **Step D**: Daily Habits with customizable emoji icons & weekly targets (`1d/wk`–`7d/wk`).
  5. **Step E**: Hydration Goal (`ml` + glass size), Study Plan Preset & **Scheduled Rest Days** (`Sun`–`Sat` toggles).
  6. **Step F**: Audio chimes, in-app toast popups & native OS notification permissions.
- **Platform-Native Google OAuth (`fpRunGoogleAuthFlow`, `src-tauri/src/oauth.rs`)**:
  - **Windows Desktop EXE**: Spins up a temporary localhost loopback listener (`start_google_oauth`), opens the system default browser with a strict non-gesture popup permission gate (`verifyPopupWithoutUserGesture`) so Sign-In stays locked on Step 1 until persistent popup permission is granted, and returns credentials directly back into the app.
  - **Web & Android APK**: Uses native credential/chooser flows (`AndroidBridge` on APK, Firebase Auth on Web).
- **Guest Backup & Switch Guard (`openGuestBackupPromptBeforeLogin`)**: Detects unsaved guest progress before logging into an existing cloud account and offers 1-click JSON export or Guest-to-Signup migration.

---

### 4.2 Adaptive Platform Chrome & Navigation (`index.html`, `js/ui.js`, `css/styles.css`)
- **Platform Classes**: Automatically applies `desk-ui` (Windows EXE), `mobile-ui` (Android APK or narrow viewports), and `web-ui`.
- **Desktop Titlebar (`#fp-topbar`)**:
  - Back (`navigateBack`), Forward (`navigateForward`), Reload (`reloadAppView`), dynamically tinted FocusPulse logo, version pill, full untruncated section crumb (`#topbar-crumb-label`), draggable spacer, **Single-Line Titlebar Pomodoro Pill** (`#topbar-pomo-pill` with Play/Pause + Skip buttons), Eco badge, Active Streak badge (`#streak-badge`), Guide, Account avatar pill, and custom borderless Minimize/Maximize/Close controls.
  - **Responsive Topbar Priority (`updateTopbarResponsivePriority`)**: When horizontal width tightens, items hide cleanly via `.fp-topbar-overflow-hidden` in strict priority: Theme Icon → Settings Icon → Pomodoro phase label / pill — never wrapping Pomodoro onto two lines.
- **Left Sidebar (`desk-ui` & `web-ui` ≥ `1024px`)**:
  - Fixed-position navigation (`Home & Focus`, `Tasks Feed` with pending counter badge, `Habit Flow`, `Plans & Hydration`, `Zenith AI Coach`, `Account & Stats`).
  - Scrollable **Active Courses** list (`+ Manage`, per-course 2-letter color badge & pending task counter; clicking filters `Tasks Feed` to that course).
  - Quick controls: `Workspace`, `Flip Theme`, `Liquid Glass: ON/OFF`, `Quick Theme`, `Settings`.
- **Mobile Floating Dock (`mobile-ui` / `< 1024px`)**: Half-transparent floating capsule bottom bar with animated active-tab slider pill (`initIosBottomNavSlidingControl`).

---

### 4.3 Home & Focus Dashboard (`#view-section-home`)
- **Welcome Hero Card (`#dashboard-hero-card`)**:
  - Personalized time-of-day greeting, daily pending task + queued habit summary, and **Flow Arc** launcher button.
  - **4-Indicator Zenith Identity Strip** (`Identity Tag`, `Personal Level`, `Current Streak`, `Achievement Badge`) — **collapsible on mobile `< 768px`** (`toggleMobileDashboardIdentity()`, collapsed by default).
  - **Quick Actions Strip (`#home-quick-actions-strip`)**: 1-tap `Pomodoro`, `Enter Flow`, `+ New Task`, `+ Water`, `Quick Search (Ctrl+K)`, and `How It Works`, wrapped in a horizontally scrollable slider with left/right arrow buttons and edge fade masks on mobile (`updateHorizontalSliderControls`).
- **Habits Today Card (`#dashboard-habits-container`)**: Compact 2-per-row live habit toggles with instant check/uncheck syncing and link to Habit Flow.
- **4 Snapshot KPI Cards (`#dashboard-snapshot-grid`)**: `Focus Logged` (`0h Xm` + sessions), `Smart Tasks` (pending/done/due today), `Habits Today` (completion % bar), and `Hydration` (ml + % bar). Arranged as `2×2` on mobile (`Focus | Smart Tasks` on Row 1, `Habits Today | Hydration` on Row 2).
- **Auto-Cycling Decision Decks (`renderDashboardNextUpRow`, 5s interval)**:
  - **Next Task to Check**: Cycles sequentially through pending tasks every 5 seconds with deadline urgency pill (`Due Today`, overdue, or days left) and click-through highlight.
  - **Next Habit to Check**: Cycles through unmarked daily habits every 5 seconds with last-7-days dots and current chain count.
  - Responsive mobile breakpoint: side-by-side when width `> 750px`, cleanly stacked `≤ 750px`.
- **Motivation Hub (`#dashboard-motivation-card`)**: Curated study & discipline quotes with `New Spark` rotation, clipboard `Copy`, and direct **Share** modal (text or high-clarity branded PNG card).
- **Daily Activity Overview Heatmap (`#dashboard-yearly-heatmap-card`, Windows EXE Desktop Only)**: GitHub-style 52/53-week yearly activity grid pinned into Row 4 on non-scrolling desktop EXE screens (`desk-ui` ≥ `1024px`, hidden on mobile and Web), showing **Daily Activity Overview `<year>`** with `< year >` navigation controls on the top right and combined daily habit, task, focus, hydration, and streak intensity tooltips.

---

### 4.4 Tasks Feed & Task Stats & Reports (`#view-section-tasks`)
- **60/40 Desktop Split (`#section-tasks` left + `#task-analytics-panel` right)** with internal task list scrolling and a bottom **`More tasks below` triangle button (`scrollTaskListOneRowDown`)** that advances one row per click whenever items overflow.
- **Smart Task Tracker**:
  - **Status Tabs**: Horizontally scrollable `All Tasks`, `Due Soon ⚡`, `Pending`, `Completed` strip with left/right arrow buttons and gradient edge fade masks (`#task-status-slider-wrap`).
  - **Permanent Icon-Only Search**: Compact icon button (`🔍`) across mobile and desktop that smoothly expands inline into the full-width search bar with active filter chip and close (`×`) button (`toggleMobileTaskSearchExpand`).
  - **Two-Row Quick Add Bar**: Compact `⚡ Quick Add` pill that smoothly expands in place into Row 1 (**Text input + Tick confirm `✓`**) and Row 2 (**Category selector + `Cancel` button**) (`toggleMobileQuickAddExpand`).
  - **Non-Zero Filter Slider (`renderTaskCoursesFilterBar`)**: Horizontal slider with left/right triangle controls & gradient edge fades showing `All (pending)` plus only **categories and active courses with `pending count > 0`**.
  - **Task Rows, FuseButton & HoldButton**: Habit-style rounded accent checkbox tile (`toggleTaskComplete`) with radial check/uncheck flow pulses (`.fp-mark-flow-check` / `.fp-mark-flow-uncheck`), row sweep (`.fp-row-flow-sweep`), and smooth FLIP position transitions (`[data-flip-id]`) when completed tasks move below pending items or unmark back up; completed-task **Archive `FuseButton`** (3.5s clockwise SVG rim fuse + `Undo` / `Escape` cancel), **Hold-to-Delete `HoldButton`** (`900ms` liquid wave fill to prevent accidental deletes), Reminder badge + time bell, course badge, deadline countdown (`getTaskDaysLeftLabel`), `~2h` auto-archive countdown, `View`, and `Edit`.
- **History & Custom Categories**:
  - **Completed Task History Modal (`toggleTaskHistoryView`)**: Completed tasks automatically move to archive (`sweepCompletedTasksToHistory`), preserving stats while keeping the active list clean, with 1-click **Restore** or **Hold to Clear `HoldButton`** (`1200ms` crimson wave fill).
  - **Category Manager (`openCategoryManagerModal`)**: Add/remove custom categories & subcategories (`Studies`, `Entertainment`, `Personal`, `Reminder`, custom).
- **Task Stats & Reports (`renderTaskAnalyticsPanel`)**:
  - Top 4 clean stat cards (**Completed**, **Pending**, **Due Today**, **Overdue**) with KPI value pop animations (`.fp-val-pop`) and no avatar initials.
  - **Tasks Pie Chart by Category**: Multi-color SVG donut chart with smooth `stroke-dasharray`/`stroke-dashoffset` segment interpolation, animated center `%` counter (`fpAnimateCountText`), and percentage breakdown legend.
  - **Task Progress Report**: Gradient progress bars styled to match Habit Flow's Streak Leaderboard (`On Time`, `Pending Queue`, `Due Within 7 Days`, `Completed Total`) with smooth `0.56s cubic-bezier(0.4, 0, 0.2, 1)` increase/decrease transitions (`fpAnimateBarValues`) and FontAwesome vector icons.

---

### 4.5 Habit Flow Tracker (`#section-habits`)
Structured in a **60/40 Desktop Full-View split** (`#habits-tracker-card` left 60% + `#habits-analytics-panel` right 40%) and stacked mobile cards (`#habits-tracker-card` → `#habits-quick-stats-card` → `#habits-weekly-chart-card` → `#habits-leaderboard-card`):
- **Habit Flow Tracker (`#habits-tracker-card`)**:
  - Compact header actions ordered **`Share Habits` → `Complete all today` (`FuseButton` with 4s `Undo All` fuse) → `New Habit`**, plus **Hold to Delete `HoldButton`** on habit deletion (`#confirm-delete-habit-btn`), hydration reset (`#water-reset-hold-btn`), and account deletion (`#confirm-delete-account-btn`).
  - Category filter slider (`All`, `Health`, `Fitness`, `Productivity`, `Mindfulness`, `Learning`) and week switcher (`changeHabitWeekOffset`, `Jump to Today`) placed directly above the habit marking table/cards (matching Smart Task Tracker without an extra outer wrapper box).
  - **Weekly Target Grace Streak Calculation (`calcHabitCurrentStreak`)**: Calculates allowed missed days per week as `7 − Weekly Target` (`targetPerWeek`, `1`–`7`). Streaks carry across weeks from latest marked days and reset only when missed target days exceed the weekly allowance; unmarked today/non-target days do not falsely break active chains.
  - Distinct per-habit accent themes (`HABIT_PALETTE` in `js/habits.js`), marking flow pulses & row sweep animations, smooth ease-in-out goal bars, edit/delete/share actions, high-contrast unmarked boxes in Solid/Static mode, and mobile Habit Flow cards (`#habit-mobile-list`).
- **Habit Quick Stats (`2×2` Grid)**: `Today's Goals`, `Weekly Target Rate`, `Best Active Streak` (with weekly grace note), and `Weekly Check-ins`, featuring rolling numeric counters (`fpAnimateCountText`) and animated progress bars.
- **Weekly Completion & Consistency Chart**: 7-bar daily completion % visualization (`100% Perfect Day`, `Today`, `In Progress`, `Starting`) with smooth ease-in-out bar height interpolation and percentage counting.
- **Streak Leaderboard**: Ranked active vs. personal-best chain bars with FLIP position animations (`[data-flip-id]`) when rank order shifts and smooth ease-in-out progress bars.

---

### 4.6 Stay Hydrated, Active Study Plans & Smart Pomodoro (`#bottom-modules-section`, `js/script.js`, `js/flow.js`)
- **Stay Hydrated (`#section-hydration`)**:
  - Live progress bar (`#water-progress-bar`) synced across all quick-log (`+250ml Glass`, `+500ml Bottle`, `Complete` sky-pill goal fill, `+ Drink`, `Reset`, `Set`) and Android notification `+Drink` actions (`applyLoggedDrinkMl`).
  - Daily rollover check (`checkDailyHydrationReset`) archival into `waterHistoryByDate`.
  - Configurable daily target (`ml`), glass size (`ml`), and reminder interval (`mins`).
- **Active Study Plans & Scheduled Rest Days (`#section-schedule`)**:
  - Recurring weekday/weekend study schedules specifying target daily hours, Pomodoro sessions, and active days (`renderSchedules`); automatically ordered below Smart Pomodoro on mobile (`≤ 767px`) while staying side-by-side with Hydration on tablet/desktop.
  - **Scheduled Rest Days (`toggleScheduledRestDay`, `autoDeriveRestDaysFromPlans`)**: Interactive `Sun`–`Sat` pills near Active Study Plans (defaults to 0 rest days; optional auto-derive from plans); excluded from Zenith Streak Consistency denominator.
- **Smart Pomodoro Timer**:
  - Sharp tabular **Museo Sans 900** countdown with smooth sliding indicator pill across `Pomodoro` / `Short` / `Long` (`#timer-slider-active-pill` + `.fp-pomo-state-shift`), Kinetic Duration drag bar (`initWakeSlider`, `5m`–`90m`), presets (`15m Sprint`, `25m Classic`, `45m Deep`, `60m Focus`), and per-date focus minute/session logging (`focusLogsByDate`, `focusSessionsByDate`, `pomodoroSessionLogs`).
  - **Wall-Clock & Inactivity Guard (`syncPomodoroWallClock`, `validateAndResetAbandonedPomodoro`)**: Tracks `targetEndTimeMs` against real system time; automatically resets running timers expired `> 2 hours`, stale active ticks `> 4 hours`, cross-day abandoned timers, or paused sessions idle `> 12 hours`.
  - **Floating / Desktop Mini-Player (`openPomodoroMiniPlayer`, `openDesktopExeMiniWindow`)**: Standalone draggable Mini-Player window in Windows `.exe` (`mini=1`) synced bi-directionally even when the main window hides to system tray; in-page floating HUD on Web.
  - **Fullscreen Flow State (`js/flow.js`)**: Distraction-free immersive timer with quick task selector (`renderFlowQuickTaskPills`) and interactive **`4-4-4` Box Breathing Guide** (`flowToggleBreathingGuide`).

---

### 4.7 Zenith AI Coach & Quick Study Notes (`#view-section-ai`, `js/ai.js`)
- **100% Offline Action & Coaching Engine + Optional Gemini Cloud BYOK**:
  - Supports conversational study advice, exam prep, procrastination recovery, formula explanations with **LaTeX math & rich markdown rendering (`formatAiChatRichHtml`, `fpRenderLatexToHtml`)**, and detailed multi-paragraph study answers (`wantsDetailedAiResponse`).
- **Natural-Language & Interactive Command Flows**:
  - **Add Reminder Flow**: Multi-step interactive tray (`handleAiReminderWhenPick`, `Tomorrow 4:00 PM`, custom date picker, custom time picker + skip) writing directly into `customReminders` & `tasks`.
  - **Task, Course, Habit, Theme & Settings Builders**: Trigger via chips or prompts (`edit my courses`, `add basic habits`, `change my theme`, `change settings`, `add task: ...`, `My progress report`).
  - **Horizontal Quick Chips Slider**: Scrollable chip bar (`scrollAiQuickChips`) with left/right arrows and gradient fade masks.
- **Unified Spring Segmented Sliders**: Smooth spring-based sliding pill indicators (`fpSyncSpringPill`, `.fp-spring-track` / `.fp-spring-thumb`) across `Pomodoro | Short | Long`, Profile Stats `Monthly | Yearly | All Time`, Flow Arc `Monthly | Yearly`, and Auth Modal tabs.
- **Quick Study Notes & Slide-Out Workspace**: Persistent scratchpad (`#quick-notes-area`) alongside right-docked left-rounded Workspace drawer (`#workspace-panel.fp-workspace-drawer`, positioned strictly below the EXE/Web topbar with smooth slide-in/out animation via `toggleWorkspace`).

---

### 4.8 Zenith Personal Performance Identity Engine, Flow Arc & Profile (`js/zenith-identity.js`, `#view-section-account`)
- **Monthly & Yearly 100-Point Scoring Rubric** (`METRIC_WEIGHTS`):

| Performance Metric | Weight | Calculation Rule |
| :--- | :---: | :--- |
| **Habit completion** | **20 pts** | Completed habit check-ins ÷ planned check-ins (`targetPerWeek`), capped at `100%` |
| **Task completion** | **20 pts** | Completed eligible due tasks ÷ total eligible due tasks (`archived` included, future/cancelled excluded) |
| **On-time completion** | **20 pts** | Completed tasks finished on or before deadline day (`23:59:59`) ÷ completed eligible tasks |
| **Hydration consistency** | **20 pts** | Daily water percentage across tracked days including live today % (`min(100, intake / goal * 100)`) |
| **Streak consistency** | **10 pts** | Active check-in days ÷ planned non-rest days in period |
| **Focus hours / sessions** | **10 pts** | Days completing ≥ 1 Pomodoro session (or personal focus target) |

  *(Missing metrics show insufficient baseline rather than unfairly penalizing score; weights re-normalize proportionally when a metric has no records except Focus baseline `0%`.)*

- **The 7 Progressive Personal Identity Titles (`ZENITH_TITLES`)**:
  1. `0–39` · **🌱 The Awakening Personal** *(Beginner · Lv 1)*
  2. `40–49` · **⚡ The Momentum Builder** *(Beginner · Lv 2)*
  3. `50–59` · **🎯 The Focus Seeker** *(Intermediate · Lv 3)*
  4. `60–69` · **🏛️ The Discipline Architect** *(Intermediate · Lv 4)*
  5. `74–84` · **🛡️ The Streak Guardian** *(Advanced · Lv 5)*
  6. `85–92` · **🌟 The Zenith Performer** *(Advanced · Lv 6)*
  7. `93–100` · **👑 The Zenith Legend** *(Elite · Lv 7)*
- **My Performance Flow (`Flow Arc`, `openFlowArcModal`)**: Monthly & Yearly switcher (defaults to Monthly) with an animated **6-page ordered recap** (Score Overview → Period Highlights → 6-Metric Breakdown → Habits & Hydration → Milestones & Tags → Productivity Journey 12-month chart at the very end) plus **Overall Detailed Report** and direct high-clarity Share / Save Image.
- **5 Sequential Milestone Levels** *(unlocked strictly in order 1 → 5)*:
  1. **Lv 1 · Momentless Personal** — Account initialized
  2. **Lv 2 · Habit & Task Builder** — `10+` tasks, `7+` habit days, `3+` water goal days across `7+` days
  3. **Lv 3 · Focus Seeker** — `7d` streak (`21d` if Streak Restore used), focus session threshold & `10+` water goal days
  4. **Lv 4 · 45-Day Discipline Achiever** — `45d` streak, `25+` tasks (`70%+` on-time), focus sessions, `25+` water goal days & `14d` habit streak
  5. **Lv 5 · Zenith Achiever** — All prior levels + `100d` streak, `50+` tasks, `50+` water goal days & `30d` habit streak
- **15 Behavioral Multi-Tags** *(tappable in Profile & `#view-section-achievements` Detailed View to inspect unlock criteria)*:
  `🌱 The Comeback Personal`, `🌙 The Night Owl`, `☀️ The Early Bird`, `🎯 The Deadline Defender`, `📚 The Knowledge Seeker`, `💧 The Wellness Warrior`, `🔥 The Unstoppable Learner`, `🛡️ The Streak Protector`, `🗓️ The Plan Strategist`, `⚡ The Deep Focus Sprinter`, `🌟 The Focus Marathoner`, `🏃 The Habit Collector`, `🏆 The Consistency Champion`, `⚖️ The Balanced Scholar`, `🏅 The Task Finisher`.
- **Profile Card, Edit Profile & Course Management (`view-section-account` fits non-scrollably in full desktop windows)**:
  - Top summary bar (`#account-stat-focus`, `#account-stat-tasks`, `#account-stat-habits`, `#account-stat-streak`), 2x2 action stack (`Theme`, `Invite`, `Settings`, `Logout / Sign In`), 3-course truncated summary (`Mathematics, Computer Science, Physics...`).
  - **Achievements, Levels & Behavioral Tags** collapses by default on mobile (`≤ 1023px`) with a morphing `Expand`/`Collapse` pill button (`toggleMobileProfileAchievements`) and resets to collapsed when switching sections (`resetMobileProfileAccordions`), while **Edit Profile** (`#profile-edit-collapse-wrap`) stays always expanded across both desktop and mobile views for direct editing.
  - Productivity Stats (`Monthly | Yearly | All Time`), 7-day App Login History (`account-7day-history-dots`, separate from habit check-ins with automatic single missed-day Streak Guardian bridge between active days), Export Backup & Sync Now.
  - Interactive Photo Upload + Circular Canvas Cropper (`openAvatarCropModal` zoom/rotate/flip, compressed `180×180` JPEG), 12 Avatar Presets, 12 Background Gradients, **6 Custom Upload Circular Slots** (automatically populated from the last 6 custom uploaded/cropped photos for 1-click re-selection), and **Course Edit & Subject Profile Management** with internal course list scrolling and bottom fade triangle (hidden on mobile `≤ 1023px` to avoid duplicating Settings → Courses).
- **Unified Rounded Iconography (`data-icon-mode`)**:
  - All Dashboard, Tasks, Habits, Plans, Water, Zenith AI, and Account Stats icon containers use uniform `30%` rounded-square badges (`.fp-accent-icon-badge` / `.fp-icon-rounded-sq`) synced live with Settings **Mode: Accent Badge** vs **Mode: Accent Icon** (`updateDynamicLogoAccent`).

---

### 4.9 Dual Visual Engine & Settings (`js/state.js`, `css/styles.css`, `#view-section-settings`)
- **Solid Theme Mode (`html.liquid-off`)**: Zero-gradient, high-contrast solid surfaces across **12 themes** (`Obsidian`, `Midnight Navy`, `Forest Emerald`, `Cyberpunk`, `Sunset Ember`, `Aurora Teal`, `Royal Amethyst`, `Solar Amber`, `Sakura Rose`, `Pure Black`, `Pure White`, and dynamic `Profile Based` extracted from avatar colors via `analyzeAvatarPaletteFromUrl`), **Dark / White surface flip**, **9 curated Accent Swatches + Custom Hex Picker**, and **6 Flow Rhythm Modes** (`Zenith Flow`, `4-4-4 Calm Breath`, `Midnight Owl`, `Solar Early Bird`, `Emerald Habit Run`, `Sakura Studio`).
- **Liquid Glass Mode (`html.liquid-on`)**: Uses SVG `<filter id="liquid-glass-filter">` refraction (`feDisplacementMap` + subtle RGB channel separation + specular rim borders) layered over frosted smoked panels without harsh white glare or intrusive button boxes.
- **7 Settings Tabs**: `Appearance` · `Courses & Badges` · `Focus & Timer` *(stopwatch timer icon)* · `Notifications` *(interactive `<BellToggle />` switch)* · `Storage & Account` · `Shortcuts` · `Updates` (live search filter via `#fp-settings-search`; mobile `< 768px` renders an equal-width 7-icon bar on Row 1 + centered active section title on Row 2, Android APK status-bar & notch color synced via `AndroidBridge.setStatusBarColor`, centered Update Available banner + Update Now action when newer versions exist, and `100% Free` Credits with `azmee7`).
- **Eco / Low-Spec Performance Mode (`togglePerformanceMode`)** & **UI Scale** (`ChangeUiScale`: `0.85x` – `1.15x`).

---

## 5. Notifications, Audio & Background Reliability (`js/notifications.js`, `src-tauri/src/lib.rs`, `audio.rs`)
- **Daily Smart Schedules (`runScheduledNotificationChecks`)**:
  - **08:00 AM**: Morning alert for due/overdue tasks (`Today's Due Tasks`).
  - **07:00 PM (19:00)**: Evening alert for unmarked habits (`7:00 PM Habit Check-In`).
  - **Custom Hydration Interval** (`30m`–`360m` / default `90m`): Clears previous hydration alert and supports notification `+Drink` logging (`applyLoggedDrinkMl`) with 5-second bottom confirmation snackbar (`showBottomInfoSnackbar`).
  - **Custom Reminders**: Fires due reminders created in Tasks or Zenith AI (`syncCustomRemindersIntoTasks`).
- **Native Alarm Sound**: Harmonic WebAudio synthesis + native `play_timer_alarm_sound` Rust fallback (`rodio`/`winmm`) ensuring Pomodoro alerts play even when minimized or hidden in tray.

---

## 6. Keyboard Shortcuts (Desktop & Web)

| Shortcut | Action | Shortcut | Action |
| :--- | :--- | :--- | :--- |
| `Ctrl+K` | Open Quick Command Palette | `Ctrl+S` | Immediate Cloud Sync |
| `Ctrl+Q` | Sync & Exit App Completely | `F` | Toggle Window Fullscreen (outside inputs) |
| `Ctrl+Space` | Start / Pause Pomodoro | `Ctrl+Shift+N` | Skip Pomodoro Phase |
| `Ctrl+F` | Enter Fullscreen Flow State | `Ctrl+M` | Toggle Pomodoro Mini Player |
| `Ctrl+T` / `Ctrl+B` | Quick Add Task / Habit | `Ctrl+Shift+W` | Log 1 Glass of Water (`+250ml`) |
| `Ctrl+Shift+D` | Flip Dark / White Mode | `Ctrl+Shift+A` | Open Flow Arc Report |
| `Ctrl+1` – `Ctrl+7` | Switch Section (`Home`, `Tasks`, `Habits`, `Plans/Pomo`, `Zenith AI`, `Account`, `Settings`) | `Esc` | Close active modal / Command Palette |

---

## 7. Complete Function & Command Reference

<details>
<summary><strong>Click to expand every global JS function & Rust Tauri command across the codebase</strong></summary>

- **`js/state.js`**: `formatDateKey`, `addDays`, `getStartOfWeek`, `isStreakDateRestored`, `isStreakDateCheckedIn`, `calculateStreakAfterLastMissedDay`, `lightenColor`, `mixHexColors`, `getMainAccentVariants`, `hexToRgb`, `isHexLight`, `getCompanionSecondaryColor`, `createPresetAvatarSvgDataUrl`, `getDefaultCourses`, `generateSampleHabits`, `generateSampleTaskHistory`, `isUserUploadedAvatar`, `openConfirmAvatarChangeModal`, `cancelAvatarPresetChange`, `confirmAvatarPresetChange`, `hslToHex`, `rgbToHslNormalized`, `getResolvedThemePalette`, `drawTransformedCropImage`, `renderAvatarCropCanvas`, `flashCropGridGuide`, `bindAvatarCropEventsOnce`, `recalcCropBaseScale`, `sweepCompletedHabitsToHistory`, `sweepCompletedTasksToHistory`, `applyThemeVariables`, `loadState`, `notifyHabitTaskWaterActivity` (3s sync trigger), `saveState`, `exportData`, `importData`, `hexToNormalizedRgb`, `updateDynamicLogoAccent`, `cycleLogoColorMode`, `syncExeDesktopBridge`, `checkDailyHydrationReset`, `window.analyzeAvatarPaletteFromUrl`, `window.setProfileAvatar`, `window.clearProfileAvatar`, `window.selectPresetAvatar`, `window.applyPresetAvatarBackground`, `window.triggerProfileAvatarFilePicker`, `window.openAvatarCropModal`, `window.stepAvatarCropZoom`, `window.updateAvatarCropZoom`, `window.rotateAvatarCrop`, `window.flipAvatarCropHorizontal`, `window.resetAvatarCropTransform`, `window.cancelAvatarCropModal`, `window.applyAvatarCropAndSave`, `window.handleProfileAvatarUpload`.
- **`js/zenith-identity.js`**: `evaluateMonthlyPerformance`, `evaluateYearlyPerformance`, `evaluateProfileBadgesAndTags`, `window.invalidateZenithIdentityCache`, `window.getZenithDashboardSnapshot`, `window.renderZenithDashboardAndProfile`, `window.openTagReasonModal`, `window.setFlowArcReportTab`, `window.setFlowArcSectionPage`, `window.stepFlowArcSectionPage`, `window.openFlowArcDetailedReport`, `window.closeFlowArcDetailedReport`, `window.openFlowArcModal`, `window.closeFlowArcModal`, `window.renderMyPerformanceFlowModal`.
- **`js/habits.js`**: `normalizeHabitColorKey`, `getLiveMainAccentHex`, `getHabitColorTheme`, `getHabitAccentPalette`, `getHabitWeekDays`, `calcHabitStats`, `calcHabitCurrentStreak`, `calcHabitBestStreak`, `toggleHabitDayCheck`, `setHabitCategoryFilter`, `changeHabitWeekOffset`, `markAllHabitsToday`, `resetSampleHabitsData`, `openEditHabitModal`, `promptRestoreStreakConfirmation`, `openAddHabitModal`, `closeAddHabitModal`, `selectHabitEmoji`, `selectHabitColor`, `updateHabitTargetLabel`, `renderHabitModalPickers`, `handleAddHabitSubmit`, `promptDeleteHabit`, `closeDeleteHabitModal`, `confirmDeleteHabitAction`, `renderHabitsSection`, `window.shareHabitProgress`.
- **`js/onboarding.js`**: `runEveryLaunchStartupSequence`, `finishStartupAnimationAndRoute`, `openOnboardingAuthScreen`, `openOnboardingWizard`, `toggleOnboardingIsStudying`, `toggleQuickSubjectChip`, `toggleQuickPersonalTaskChip`, `addTaskFromOnboarding`, `addHabitFromOnboarding`, `finishOnboardingAndEnterApp`.
- **`js/ui.js`**: `switchAppView`, `updateTitlebarNavButtons`, `navigateBack`, `navigateForward`, `updateIosBottomNavSlider`, `initIosBottomNavSlidingControl`, `fpSyncSpringPill`, `fpAnimateRebuiltSpringTrack`, `fpSyncAllVisibleSpringPills`, `fpCanAnimate`, `fpTriggerMarkingPulse`, `fpMatchRecentMarkPulse`, `fpMeasureFlipPositions`, `fpPlayFlipReorder`, `fpAnimateBarValues`, `fpAnimateCountText`, `fpCreateFuseButtonMarkup`, `fpRunFuseAction`, `fpBindFuseButtons`, `fpCreateHoldButtonMarkup`, `fpRunHoldAction`, `fpBindHoldButtons`, `syncStudyingDependentUI`, `reloadAppView`, `fpMinimizeWindow`, `fpMaximizeWindow`, `fpToggleFullscreenWindow`, `fpCloseWindow`, `switchSettingsTab`, `handleSettingsSearch`, `renderSettingsTabs`, `sortTasksByDateLeftAndCompletion`, `startDashboardNextUpSlider`, `renderDashboardNextTaskCard`, `renderDashboardNextHabitCard`, `renderDashboardNextUpRow`, `setSolidTheme`, `setSurfaceMode`, `setAccentColor`, `setAccentColorLive`, `setCustomBgColor`, `toggleExeRunAtStartup`, `toggleExeCloseToTray`, `togglePerformanceMode`, `changeUiScale`, `setUiScaleDirect`, `renderThemePalettes`, `handleTaskSearchInput`, `setTaskFilter`, `setTaskCourseFilter`, `setTaskCategoryFilter`, `renderTaskCoursesFilterBar`, `toggleTaskHistoryView`, `archiveCompletedTaskNow`, `restoreTaskFromHistory`, `deleteTaskFromHistory`, `clearAllTaskHistory`, `renderTaskHistoryList`, `syncCustomRemindersIntoTasks`, `renderTasksList`, `renderTaskAnalyticsPanel`, `toggleTaskComplete`, `deleteTask`, `viewTask`, `toggleTaskInlineForm`, `handleInlineTaskSubmit`, `editTask`, `updateCategoryDropdowns`, `addNewCategory`, `addNewSubcategory`, `deleteCategory`, `deleteSubcategory`, `renderCategoryManagerList`, `logWaterGlass`, `resetWaterIntake`, `toggleWaterInlineSettings`, `saveInlineWaterSettings`, `rotateQuote`, `copyQuote`, `renderScheduledRestDaysStrip`, `renderSchedules`, `openScheduleModal`, `editSchedule`, `handleScheduleSubmit`, `deleteSchedule`, `handleAccountSubmit`, `handleInlineProfileSave`, `toggleWorkspace`, `addWorkspaceTodo`, `toggleLiquidGlassEffect`, `initLiquidGlassDisplacementEngine`, `applyLiquidGlass`, `toggleDarkMode`, `openBetaModal`, `closeBetaModal`, `openGuideModal`, `closeGuideModal`, `openCategoryManagerModal`, `closeCategoryManagerModal`, `openSettingsModal`, `openQuickAppearanceModal`, `closeSettingsModal`, `openAccountModal`, `syncAllCustomSelects`, `renderUpdatesAndCreditsUI`, `fetchLatestGitHubReleaseVersion`, `triggerManualUpdateCheck`, `downloadLatestFocusPulseRelease`, `openInstallAppModal`, `detectAndApplyPlatformUI`, `autoAdjustMobileContainers`, `renderInlineTaskCourseSquareButtons`, `filterTasksByCourseFromSidebar`, `startEditCourse`, `deleteCourseById`, `handleCourseManagerSubmit`, `startEditCourseFromAccount`, `handleAccountCourseSubmit`, `renderCoursesSettingsManager`, `renderDashboardHabitsQuickList`, `stepDashboardHeatmapYear`, `renderDashboardYearlyHeatmap`, `openPomodoroView`, `openCommandPalette`, `closeCommandPalette`, `updateFocusContextMeter`, `updateDynamicIsland`, `openShareModal`, `generateHighClarityShareCard`, `triggerDirectImageShare`, `downloadShareCardImage`, `openPomodoroMiniPlayer`, `openDesktopExeMiniWindow`, `initExeMiniPlayerWindow`, `miniSendAction`, `fpConfirmDialog`, `scrollHorizontalStrip`, `updateHorizontalSliderControls`, `scrollTaskListOneRowDown`, `updateTaskListScrollDownIndicator`, `updateTopbarResponsivePriority`, `toggleMobileDashboardIdentity`, `toggleMobileTaskSearchExpand`, `toggleMobileQuickAddExpand`, `renderDetailedAchievementsScreen`, `openDetailedAchievementsScreen`, `closeDetailedAchievementsScreen`.
- **`js/script.js`**: `initPomodoroBackgroundWorker`, `startPomodoroBackgroundKeepAlive`, `stopPomodoroBackgroundKeepAlive`, `requestPomodoroWakeLock`, `releasePomodoroWakeLock`, `updatePomodoroMediaSession`, `updatePomodoroRunningUI`, `syncTopbarPomodoroWidget`, `syncTimerModeAccentUI`, `validateAndResetAbandonedPomodoro`, `syncPomodoroWallClock`, `handlePomodoroTimeUp`, `bootApp`, `initOneMinuteStreakTracker`, `findBridgeableMissedDateIn7Days`, `evaluateStreakCalendar`, `creditDailyStreak`, `restoreMissedStreak`, `toggleStreakFeature`, `toggleStreakBadgeVisibility`, `setTimerMode`, `toggleTimer`, `startTimer`, `resumeRunningTimerFromState`, `pauseTimer`, `skipToNextInterval`, `renderTimerDisplay`, `selectPomoPreset`, `togglePomoInlineSettings`, `saveInlinePomoSettings`, `window.__fpOnAndroidPomodoroControl`, `window.__fpSyncTimerOnForeground`.
- **`js/notifications.js`**: `initAudioContext`, `playTimerAlarmSequence`, `playNotificationChime`, `getSystemNotificationPermissionState`, `requestSystemNotificationPermission`, `deliverNativeSystemNotification`, `showNotification`, `requestBrowserNotificationPermission`, `sendTestNotification`, `runScheduledNotificationChecks`, `showBottomInfoSnackbar`, `applyLoggedDrinkMl`, `syncPendingAndroidWaterDrinks`, `syncNativeBackgroundReminders`, `toggleSoundEffects`, `toggleInAppPopups`, `toggleNotificationChannel`, `updateNotificationSettingsUI`, `window.showCasualError`, `window.playUiSound`, `window.__fpOnAndroidHydrationDrink`.
- **`js/ai.js`**: `saveGeminiApiKey`, `formatAiChatRichHtml`, `fpRenderLatexToHtml`, `sendQuickAiPrompt`, `parseOfflineReminderWhen`, `saveOfflineCustomReminder`, `handleAiChatSubmit`, `executeAiChatCall`, `lookupInstantFactAnswer`, `matchExactSpotOfflineResponse`, `fetchShortAccurateOnlineAnswer`, `confirmAiAction`, `cancelAiAction`, `updateAiQuickChipsSliderControls`, `scrollAiQuickChips`, `window.handleAiReminderWhenPick`, `window.handleAiReminderCustomStart`, `window.handleAiReminderCustomDatePick`, `window.handleAiReminderCustomTimePick`.
- **`js/flow.js`**: `renderFlowQuickTaskPills`, `selectFlowTaskTarget`, `flowSetQuickDuration`, `flowToggleBreathingGuide`, `toggleFlowState`, `updateFlowStateDisplay`, `flowToggleTimer`, `flowSkipInterval`, `toggleFlowFullscreen`, `editFlowActiveTask`, `saveFlowInlineTask`.
- **`js/firebase.js` & `js/sync-engine.js`**: `saveDeviceGoogleAccountEntry`, `getRegisteredAccounts`, `saveRegisteredAccount`, `mergeGuestAndCloudState`, `resetWorkspaceForAccountSwitch`, `cacheCurrentAuthenticatedAccount`, `restoreAccountCloudState`, `fetchBestRemoteCloudDocDetailed`, `applyAuthenticatedUserSession`, `finishGoogleSignInResult`, `applyRemoteWorkspaceState`, `setupRealtimeCloudListener`, `performSilentSync`, `window.hasExistingGuestData`, `window.openGuestBackupPromptBeforeLogin`, `window.snapshotLastAccountSummary`, `window.executeDeleteAccountAction`, `window.syncNowFromProfile`, `window.teardownRealtimeCloudListeners`, `FocusPulseSyncBridge`.
- **Rust Tauri Commands (`src-tauri/src/*.rs`)**: `get_app_info`, `open_external_url`, `window_ready_to_show`, `window_minimize`, `window_toggle_maximize`, `window_toggle_fullscreen`, `window_get_state`, `window_close_or_hide`, `exit_app_completely`, `sync_exe_settings`, `get_exe_startup_status`, `open_pomo_mini_window`, `close_pomo_mini_window`, `sync_pomo_mini_state`, `sync_desktop_reminders`, `focus_main_window_from_mini`, `mini_pomo_action`, `play_timer_alarm_sound`, `send_native_notification`, `secure_export_backup`, `secure_read_backup`, `save_share_image_png`, `start_google_oauth`, `wait_google_oauth_result`, `cancel_google_oauth`.

</details>

---

## 8. Development & Release Build Commands

```bash
# Install dependencies
npm install

# Start Vite development server (port 3000)
npm run dev

# Rebuild minified Tailwind CSS + production Vite dist/
npx tailwindcss -c tailwind.build.config.js -i css/tailwind.input.css -o css/tailwind.min.css --minify
npm run build

# Build Windows NSIS Setup Installer (.exe)
npm run tauri:exe

# Build & Sign Universal Android APK
npm run tauri:apk
npm run apk:sign
```

---

Maintained by **[Foc-It](https://github.com/foc-it)** • Created by **[azmee7 (Azmi)](https://github.com/azmee7)** • Contact: [info.focit@gmail.com](mailto:info.focit@gmail.com)
