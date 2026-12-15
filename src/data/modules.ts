export type ModuleCategory =
  | 'Focus'
  | 'Tasks'
  | 'Habits'
  | 'Zenith AI'
  | 'Themes'
  | 'Releases'
  | 'Platforms';

export type PlatformSupport = 'Windows' | 'Android' | 'Web';

export interface FocusModule {
  id: string;
  title: string;
  category: ModuleCategory;
  platforms: PlatformSupport[];
  featuredOrder: number;
  summary: string;
  details: string;
  highlights: string[];
  previewKey: 'timer' | 'tasks' | 'habits' | 'zenith' | 'themes' | 'settings' | 'platforms';
}

export const MODULE_CATEGORIES: Array<'All' | ModuleCategory> = [
  'All',
  'Focus',
  'Tasks',
  'Habits',
  'Zenith AI',
  'Themes',
  'Releases',
  'Platforms',
];

export const FOCUS_MODULES: FocusModule[] = [
  {
    id: 'focus-timer',
    title: 'Smart Pomodoro Timer',
    category: 'Focus',
    platforms: ['Web', 'Windows', 'Android'],
    featuredOrder: 1,
    summary: 'Deep-work intervals with Museo Sans 900 tabular numerals and calm audio cues.',
    details:
      'Stay locked into flow with distraction-free Pomodoro blocks, automatic short/long break transitions, and crisp tabular numerals that never jitter as seconds tick down.',
    highlights: [
      '25/5/15 customizable focus & break presets',
      'Zero-jitter tabular countdown typography',
      'Session history logged automatically per course',
    ],
    previewKey: 'timer',
  },
  {
    id: 'smart-tasks',
    title: 'Smart Task Tracker',
    category: 'Tasks',
    platforms: ['Web', 'Windows', 'Android'],
    featuredOrder: 2,
    summary: 'Course-grouped assignments and active subjects like CS101, Calculus, and Physics.',
    details:
      'Organize daily study deliverables by active course with priority tags, due-date clarity, and one-tap completion synced cleanly across your desktop and phone.',
    highlights: [
      'Active Courses view (CS101, Calculus, Physics)',
      'Instant priority & completion state toggles',
      'Links tasks directly to timed Pomodoro sessions',
    ],
    previewKey: 'tasks',
  },
  {
    id: 'habit-flow',
    title: '7-Day Habit Flow',
    category: 'Habits',
    platforms: ['Web', 'Windows', 'Android'],
    featuredOrder: 3,
    summary: 'Interactive weekly check-in grid with streak analytics and momentum rings.',
    details:
      'Build lasting study routines with a tactile 7-day check-in matrix. Spot consistency gaps at a glance and protect your longest streaks without overwhelming charts.',
    highlights: [
      '7-day interactive habit completion matrix',
      'Live streak counters & weekly completion rate',
      'Minimalist daily nudges with zero clutter',
    ],
    previewKey: 'habits',
  },
  {
    id: 'zenith-ai',
    title: 'Zenith AI Coach',
    category: 'Zenith AI',
    platforms: ['Web', 'Windows', 'Android'],
    featuredOrder: 4,
    summary: 'Personal study coach chat, adaptive study plans, and Quick Study Notes.',
    details:
      'Turn scattered syllabus goals into realistic daily blocks. Zenith AI Coach helps break down exam prep, summarize concepts, and keep Quick Study Notes right beside your timer.',
    highlights: [
      'Conversational study plan generator',
      'Built-in Quick Study Notes scratchpad',
      'Context-aware pacing around your active courses',
    ],
    previewKey: 'zenith',
  },
  {
    id: 'liquid-glass-themes',
    title: 'Liquid Glass & Themes',
    category: 'Themes',
    platforms: ['Web', 'Windows', 'Android'],
    featuredOrder: 5,
    summary: 'Dynamic accent tinting with Solid Theme Mode and Liquid Glass.',
    details:
      'Switch effortlessly between crisp Solid Theme Mode and translucent Liquid Glass surfaces. The FocusPulse glyph and interface highlights adapt dynamically to your chosen accent.',
    highlights: [
      'Live dynamic logo & UI accent tinting',
      'Solid Dark/Light & Liquid Glass surface modes',
      'Accessible high-contrast text on every preset',
    ],
    previewKey: 'themes',
  },
  {
    id: 'release-updater',
    title: 'GitHub Release Updater',
    category: 'Releases',
    platforms: ['Windows', 'Android'],
    featuredOrder: 6,
    summary: 'Built-in version status, GitHub Releases update checker, and transparent credits.',
    details:
      'Know which build you are running at all times. FocusPulse checks GitHub Releases directly for new Windows and Android builds without background bloatware.',
    highlights: [
      'One-click check against foc-it/FocusPulse releases',
      'Direct .exe and .apk release links',
      'Clean credits for foc-it & azmee7',
    ],
    previewKey: 'settings',
  },
  {
    id: 'cross-platform-tauri',
    title: 'Desktop & Mobile Apps',
    category: 'Platforms',
    platforms: ['Windows', 'Android', 'Web'],
    featuredOrder: 7,
    summary: 'Lightweight Windows .exe installer and signed Android .apk alongside the Web App.',
    details:
      'Engineered for a tiny footprint and native responsiveness. Run FocusPulse in any browser, install it on Windows, or carry it on Android.',
    highlights: [
      'Multi-resolution Windows .exe installer',
      'Signed Android .apk package',
      'Shared Web, Desktop & Mobile design language',
    ],
    previewKey: 'platforms',
  },
];
