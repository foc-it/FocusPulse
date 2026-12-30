// ==========================================
// FocusPulse v1.0.1 - State, Theme, Avatar & Storage Engine (state.js)
// ==========================================

function formatDateKey(date) {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function addDays(date, days) {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
}

function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
}

function isStreakDateRestored(state, dateKey) {
    if (!state || !dateKey) return false;
    const map = (state.restoredStreakDates && typeof state.restoredStreakDates === 'object') ? state.restoredStreakDates : {};
    return Boolean(map[dateKey] || state.restoredShieldDateKey === dateKey);
}

function isStreakDateCheckedIn(state, dateKey) {
    if (!state || !dateKey) return false;
    if (isStreakDateRestored(state, dateKey)) return false;

    if (state.streakCheckInDates && state.streakCheckInDates[dateKey] === true) {
        return true;
    }

    const today = new Date();
    const todayKey = formatDateKey(today);
    const todayStr = today.toDateString();

    if (dateKey === todayKey && state.lastCreditedStreakDate === todayStr && (state.streakCount || 0) > 0) {
        return true;
    }

    if (state.lastCreditedStreakDate) {
        try {
            const creditedD = new Date(state.lastCreditedStreakDate);
            if (!isNaN(creditedD.getTime()) && formatDateKey(creditedD) === dateKey && (state.streakCount || 0) > 0) {
                return true;
            }
        } catch (e) {}
    }

    if (state.lastActiveDate && (state.streakCount || 0) > 0) {
        try {
            const activeD = new Date(state.lastActiveDate);
            if (!isNaN(activeD.getTime()) && formatDateKey(activeD) === dateKey) {
                return true;
            }
        } catch (e) {}
    }

    // Daily App Streak tracks App Logged-In days only (habits maintain their own Habit Streak).
    return false;
}

function calculateStreakAfterLastMissedDay(state) {
    if (!state) return 0;
    const today = new Date();
    const todayKey = formatDateKey(today);
    const restSet = new Set(
        (Array.isArray(state.scheduledRestDays) ? state.scheduledRestDays : [])
            .map(Number)
            .filter(n => !isNaN(n) && n >= 0 && n <= 6)
    );
    const isCovered = (dKey) => isStreakDateRestored(state, dKey) || isStreakDateCheckedIn(state, dKey);

    let count = 0;
    let started = false;
    for (let i = 0; i < 365; i++) {
        const dObj = addDays(today, -i);
        const dKey = formatDateKey(dObj);
        if (isCovered(dKey)) {
            count++;
            started = true;
        } else if (restSet.has(dObj.getDay())) {
            // Scheduled rest days do not break streak or count as a miss
            continue;
        } else if (i === 0 && !started) {
            // Today hasn't been checked in yet; inspect yesterday onward
            continue;
        } else {
            break;
        }
    }
    return count;
}

window.isStreakDateRestored = isStreakDateRestored;
window.isStreakDateCheckedIn = isStreakDateCheckedIn;
window.calculateStreakAfterLastMissedDay = calculateStreakAfterLastMissedDay;

// Color Manipulation Utilities
function lightenColor(hex, percent) {
    if (!hex || typeof hex !== 'string') return '#141212';
    const clean = hex.replace('#', '').trim();
    if (clean.length !== 6) return '#141212';
    const num = parseInt(clean, 16);
    if (isNaN(num)) return '#141212';
    const amt = Math.round(2.55 * percent);
    const r = (num >> 16) + amt;
    const g = ((num >> 8) & 0x00FF) + amt;
    const b = (num & 0x0000FF) + amt;
    return "#" + (
        0x1000000 +
        (r < 255 ? (r < 0 ? 0 : r) : 255) * 0x10000 +
        (g < 255 ? (g < 0 ? 0 : g) : 255) * 0x100 +
        (b < 255 ? (b < 0 ? 0 : b) : 255)
    ).toString(16).slice(1);
}

function mixHexColors(hexA, hexB, weightB = 0.5) {
    const parse = (h) => {
        let c = String(h || '#6366f1').replace('#', '').trim();
        if (c.length === 3) c = c.split('').map(x => x + x).join('');
        if (c.length !== 6) return [99, 102, 241];
        const r = parseInt(c.slice(0, 2), 16);
        const g = parseInt(c.slice(2, 4), 16);
        const b = parseInt(c.slice(4, 6), 16);
        return (isNaN(r) || isNaN(g) || isNaN(b)) ? [99, 102, 241] : [r, g, b];
    };
    const [r1, g1, b1] = parse(hexA);
    const [r2, g2, b2] = parse(hexB);
    const w = Math.max(0, Math.min(1, Number(weightB) || 0));
    const mix = (a, b) => Math.round(a * (1 - w) + b * w);
    const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(mix(r1, r2))}${toHex(mix(g1, g2))}${toHex(mix(b1, b2))}`;
}

function getMainAccentVariants(minCount = 6) {
    let accent = '#6366f1';
    try {
        const fromCss = getComputedStyle(document.documentElement).getPropertyValue('--v-accent').trim();
        if (fromCss && /^#[0-9a-fA-F]{3,6}$/.test(fromCss)) {
            accent = fromCss;
        } else if (window.appState && window.appState.accentColor) {
            accent = window.appState.accentColor;
        }
    } catch (_) {}
    const palette = [
        accent,
        mixHexColors(accent, '#ffffff', 0.24),
        mixHexColors(accent, '#090a0f', 0.24),
        mixHexColors(accent, '#ffffff', 0.44),
        mixHexColors(accent, '#090a0f', 0.42),
        mixHexColors(accent, '#ffffff', 0.62)
    ];
    while (palette.length < minCount) {
        palette.push(palette[palette.length % 6]);
    }
    return palette;
}
window.getMainAccentVariants = getMainAccentVariants;

function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return "95, 91, 246";
    let cleaned = hex.replace('#', '').trim();
    if (cleaned.length === 3) {
        cleaned = cleaned.split('').map(c => c + c).join('');
    }
    if (cleaned.length !== 6) return "95, 91, 246";
    const r = parseInt(cleaned.substring(0, 2), 16);
    const g = parseInt(cleaned.substring(2, 4), 16);
    const b = parseInt(cleaned.substring(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return "95, 91, 246";
    return `${r}, ${g}, ${b}`;
}

function isHexLight(hex) {
    if (!hex || typeof hex !== 'string') return false;
    let cleaned = hex.replace('#', '').trim();
    if (cleaned.length === 3) cleaned = cleaned.split('').map(c => c + c).join('');
    if (cleaned.length !== 6) return false;
    const r = parseInt(cleaned.substring(0, 2), 16);
    const g = parseInt(cleaned.substring(2, 4), 16);
    const b = parseInt(cleaned.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.65;
}

function getCompanionSecondaryColor(accentHex) {
    const clean = String(accentHex || '#6366f1').replace('#', '').trim().toLowerCase();
    const map = {
        '6366f1': '#22d3ee',
        '5f5bf6': '#38bdf8',
        '4f46e5': '#06b6d4',
        '5b6cf9': '#38bdf8',
        '818cf8': '#22d3ee',
        '8b5cf6': '#f472b6',
        '7c3aed': '#ec4899',
        '10b981': '#2dd4bf',
        '059669': '#14b8a6',
        'd946ef': '#38bdf8',
        'c026d3': '#06b6d4',
        'f97316': '#f43f5e',
        'ea580c': '#e11d48',
        'ef4444': '#fb923c',
        'f43f5e': '#fb923c',
        '06b6d4': '#34d399',
        '0891b2': '#10b981',
        'eab308': '#fb7185',
        'f59e0b': '#fb7185',
        'e2ddd9': '#818cf8',
        '334155': '#6366f1'
    };
    if (map[clean]) return map[clean];
    const hex = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    if (hex.length !== 6) return '#38bdf8';
    const r = parseInt(hex.slice(0, 2), 16) / 255;
    const g = parseInt(hex.slice(2, 4), 16) / 255;
    const b = parseInt(hex.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
    }
    const nh = (h + 0.14) % 1;
    const ns = Math.max(0.62, Math.min(0.88, s));
    const nl = Math.max(0.56, Math.min(0.68, l));
    const hue2rgb = (p, q, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1/6) return p + (q - p) * 6 * t;
        if (t < 1/2) return q;
        if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
        return p;
    };
    const q = nl < 0.5 ? nl * (1 + ns) : nl + ns - nl * ns;
    const p = 2 * nl - q;
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(hue2rgb(p, q, nh + 1/3))}${toHex(hue2rgb(p, q, nh))}${toHex(hue2rgb(p, q, nh - 1/3))}`;
}

const FP_THEMES = [
    { id: 'obsidian',  name: 'Obsidian',       desc: 'Deep graphite & indigo',  bg: '#090a0f', cardBg: '#141724', lightBg: '#f4f4f6', lightCard: '#ffffff', accent: '#6366f1', secondary: '#22d3ee' },
    { id: 'midnight',  name: 'Midnight Navy',  desc: 'Deep navy & sky cyan',    bg: '#060914', cardBg: '#0f162b', lightBg: '#f4f7ff', lightCard: '#ffffff', accent: '#5b6cf9', secondary: '#38bdf8' },
    { id: 'forest',    name: 'Forest Emerald', desc: 'Deep pine & mint teal',   bg: '#050c09', cardBg: '#0c1a14', lightBg: '#f3fbf7', lightCard: '#ffffff', accent: '#10b981', secondary: '#2dd4bf' },
    { id: 'cyberpunk', name: 'Cyberpunk',      desc: 'Velvet plum & electric',  bg: '#0b0614', cardBg: '#160d29', lightBg: '#fcf6ff', lightCard: '#ffffff', accent: '#d946ef', secondary: '#38bdf8' },
    { id: 'sunset',    name: 'Sunset Ember',   desc: 'Warm ember & coral',      bg: '#100709', cardBg: '#1d0f13', lightBg: '#fff5f6', lightCard: '#ffffff', accent: '#f43f5e', secondary: '#fb923c' },
    { id: 'aurora',    name: 'Aurora Teal',    desc: 'Arctic teal & emerald',   bg: '#051014', cardBg: '#0b1e26', lightBg: '#f2fcfc', lightCard: '#ffffff', accent: '#06b6d4', secondary: '#34d399', needsComputedVars: true },
    { id: 'amethyst',  name: 'Royal Amethyst', desc: 'Velvet violet & rose',    bg: '#0b0716', cardBg: '#150f29', lightBg: '#f8f5ff', lightCard: '#ffffff', accent: '#8b5cf6', secondary: '#f472b6', needsComputedVars: true },
    { id: 'amber',     name: 'Solar Amber',    desc: 'Roasted espresso & gold', bg: '#110b06', cardBg: '#1e150b', lightBg: '#fffaf0', lightCard: '#ffffff', accent: '#f59e0b', secondary: '#fb7185', needsComputedVars: true },
    { id: 'rose',      name: 'Sakura Rose',    desc: 'Deep berry & orchid',     bg: '#12070d', cardBg: '#1f0e18', lightBg: '#fff4f7', lightCard: '#ffffff', accent: '#f43f5e', secondary: '#c084fc', needsComputedVars: true },
    { id: 'pureblack', name: 'Pure Black',     desc: 'OLED black & iris glow',  bg: '#000000', cardBg: '#101015', lightBg: '#f4f4f6', lightCard: '#ffffff', accent: '#818cf8', secondary: '#22d3ee' },
    { id: 'purewhite', name: 'Pure White',     desc: 'Crisp stone & coral',     bg: '#ffffff', cardBg: '#ffffff', lightBg: '#f4f4f6', lightCard: '#ffffff', accent: '#4f46e5', secondary: '#f26b5b' },
    { id: 'profile',   name: 'Profile Based',  desc: 'Avatar colors (only when chosen)', bg: '#0c1020', cardBg: '#151c33', lightBg: '#f4f6fc', lightCard: '#ffffff', accent: '#6366f1', secondary: '#38bdf8', needsComputedVars: true, isProfileBased: true }
];

const FP_RHYTHM_MODES = [
    { id: 'zenith-flow',      title: 'Zenith Flow',       tag: 'Balanced Peak',   desc: 'Harmonizes deep study, tasks, habits & hydration', themeId: 'midnight',  accent: '#5f5bf6' },
    { id: 'calm-breath',      title: '4-4-4 Calm Breath', tag: 'Anxiety Reset',   desc: 'Steady teal horizon for tranquil, distraction-free study', themeId: 'aurora',    accent: '#06b6d4' },
    { id: 'night-owl',        title: 'Midnight Owl',      tag: 'Late Night Craft',desc: 'Low-glare amethyst contrast tailored for evening sprints', themeId: 'amethyst',  accent: '#8b5cf6' },
    { id: 'dawn-sprint',      title: 'Solar Early Bird',  tag: 'Morning Drive',   desc: 'Warm golden energy for sunrise checklists and deep reading', themeId: 'amber',     accent: '#f59e0b' },
    { id: 'emerald-streak',   title: 'Emerald Habit Run', tag: 'Chain Builder',   desc: 'Botanical focus crafted for multi-week streak consistency', themeId: 'forest',    accent: '#10b981' },
    { id: 'sakura-creative',  title: 'Sakura Studio',     tag: 'Creative Spark',  desc: 'Velvet plum & rose pulse for essays, notes & design', themeId: 'rose',      accent: '#f43f5e' }
];
window.FP_RHYTHM_MODES = FP_RHYTHM_MODES;

const FP_ACCENTS = [
    { value: '#e2ddd9', lightValue: '#334155', label: 'Silver / Slate' },
    { value: '#5f5bf6', lightValue: '#4f46e5', label: 'Indigo' },
    { value: '#8b5cf6', lightValue: '#7c3aed', label: 'Violet' },
    { value: '#10b981', lightValue: '#059669', label: 'Emerald' },
    { value: '#d946ef', lightValue: '#c026d3', label: 'Magenta' },
    { value: '#f97316', lightValue: '#ea580c', label: 'Orange' },
    { value: '#ef4444', lightValue: '#dc2626', label: 'Crimson' },
    { value: '#06b6d4', lightValue: '#0891b2', label: 'Cyan' },
    { value: '#eab308', lightValue: '#ca8a04', label: 'Gold' }
];

// Profile Avatar & Background Preset System (Part 6)
function createPresetAvatarSvgDataUrl(bg1, bg2, emojiText) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
        <defs>
            <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${bg1 || '#5f5bf6'}"/>
                <stop offset="100%" stop-color="${bg2 || '#312e81'}"/>
            </linearGradient>
        </defs>
        <rect width="160" height="160" rx="80" fill="url(#g)"/>
        <circle cx="80" cy="80" r="74" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="3"/>
        <text x="80" y="98" font-size="68" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${emojiText || '🧑‍🚀'}</text>
    </svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const FP_PRESET_ICONS = [
    { id: 'astronaut', label: 'Astronaut', emoji: '🧑‍🚀' },
    { id: 'scholar',   label: 'Scholar',   emoji: '🎓' },
    { id: 'coder',     label: 'Developer', emoji: '💻' },
    { id: 'rocket',    label: 'Rocket',    emoji: '🚀' },
    { id: 'spark',     label: 'Lightning', emoji: '⚡' },
    { id: 'brain',     label: 'Deep Mind', emoji: '🧠' },
    { id: 'target',    label: 'Target',    emoji: '🎯' },
    { id: 'zen',       label: 'Zen Lotus', emoji: '🧘' },
    { id: 'artist',    label: 'Artist',    emoji: '🎨' },
    { id: 'book',      label: 'Reader',    emoji: '📚' },
    { id: 'music',     label: 'Musician',  emoji: '🎧' },
    { id: 'fire',      label: 'Fire Streak',emoji: '🔥' }
];

const FP_PRESET_BACKGROUNDS = [
    { id: 'indigo',   name: 'Cosmic Indigo',  bg1: '#6366f1', bg2: '#312e81' },
    { id: 'forest',   name: 'Emerald Forest', bg1: '#059669', bg2: '#064e3b' },
    { id: 'amber',    name: 'Sunset Fire',    bg1: '#f97316', bg2: '#9a3412' },
    { id: 'cyan',     name: 'Electric Cyan',  bg1: '#06b6d4', bg2: '#0369a1' },
    { id: 'ruby',     name: 'Crimson Ruby',   bg1: '#e11d48', bg2: '#881337' },
    { id: 'gold',     name: 'Golden Sun',     bg1: '#eab308', bg2: '#854d0e' },
    { id: 'fuchsia',  name: 'Neon Fuchsia',   bg1: '#d946ef', bg2: '#701a75' },
    { id: 'marine',   name: 'Royal Marine',   bg1: '#2563eb', bg2: '#1e3a8a' },
    { id: 'mint',     name: 'Mint Teal',      bg1: '#14b8a6', bg2: '#134e4a' },
    { id: 'coral',    name: 'Tropical Coral', bg1: '#fb7185', bg2: '#be123c' },
    { id: 'bronze',   name: 'Earth Mocha',    bg1: '#92400e', bg2: '#451a03' },
    { id: 'obsidian', name: 'Pure Obsidian',  bg1: '#1e293b', bg2: '#030712' }
];

window.FP_PRESET_ICONS = FP_PRESET_ICONS;
window.FP_PRESET_BACKGROUNDS = FP_PRESET_BACKGROUNDS;
window.selectedAvatarIconEmoji = '🧑‍🚀';
window.selectedAvatarBgIndex = 0;

// Exactly 12 balanced Preset Avatars
const FP_PRESET_AVATARS = FP_PRESET_ICONS.map((icon, idx) => {
    const bg = FP_PRESET_BACKGROUNDS[idx % FP_PRESET_BACKGROUNDS.length];
    return {
        id: icon.id,
        label: icon.label,
        emoji: icon.emoji,
        bgIndex: idx,
        dataUrl: createPresetAvatarSvgDataUrl(bg.bg1, bg.bg2, icon.emoji)
    };
});
window.FP_PRESET_AVATARS = FP_PRESET_AVATARS;

function getDefaultCourses() {
    return [];
}

function generateSampleHabits() {
    const now = Date.now();
    return [
        {
            id: 'h-1',
            name: 'Morning Hydration (Drink 1 Glass)',
            category: 'Health',
            color: 'blue',
            icon: '💧',
            targetPerWeek: 7,
            logs: {},
            createdAt: now,
            completedToday: false,
            completedAt: null,
            isDefaultHabit: true
        },
        {
            id: 'h-2',
            name: 'Sleep on Time',
            category: 'Health',
            color: 'blue',
            icon: '😴',
            targetPerWeek: 7,
            logs: {},
            createdAt: now,
            completedToday: false,
            completedAt: null,
            isDefaultHabit: true
        }
    ];
}

function generateSampleTaskHistory() {
    return [];
}

window.appState = {
    updatedAt: Date.now(),
    activeSection: 'home',
    hasCompletedOnboarding: false,
    onboardingStep: 'welcome',
    userType: null, // 'guest' | 'authenticated' | null
    authUid: null,
    authEmail: '',
    waterRemindersEnabled: true,
    studyPlanEnabled: false, // Disabled by default (Part 14.7)
    pomodoroEnabled: false,  // Disabled by default (Part 14.7)
    inAppPopupsEnabled: true, // Enabled by default (Part 14.8)
    notificationsEnabled: true,
    soundEnabled: true,
    notificationPreference: 'enabled',
    notificationChannels: {
        pomodoro: true,
        tasks: true,
        habits: true,
        hydration: true
    },
    onboardingSummary: {
        nameSet: false,
        coursesAdded: [],
        tasksAdded: [],
        habitsAdded: [],
        waterConfigured: true,
        studyPlanConfigured: false,
        notificationsConfigured: true
    },
    theme: 'dark',
    solidTheme: 'obsidian',
    accentColor: '#6366f1',
    logoColorMode: 'badge',
    customLogoDataUrl: '',
    customLogoInvert: false,
    customBgColor: '#090a0f',
    profileThemePalette: null,
    _explicitProfileThemeChosen: false,
    isStudying: false,
    performanceMode: false,
    uiScale: 0,
    liquidEffect: false,
    showStreak: true,
    autoCheckUpdates: true,
    exeRunAtStartup: false,
    exeCloseToTray: true,
    installedVersion: 'v1.1.0',
    latestVersion: 'v1.1.0',
    githubUrl: 'https://github.com/foc-it',
    creatorGithubUrl: 'https://github.com/azmee7',
    contactEmail: 'info.focit@gmail.com',
    githubRepo: 'foc-it/focuspulse',
    user: { name: '', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' },
    courses: [],
    waterIntakeMl: 0,
    lastWaterDateKey: formatDateKey(new Date()),
    dailyWaterGoalMl: 2500,
    glassSizeMl: 250,
    waterReminderIntervalMin: 90,
    lastWaterReminderAt: Date.now(),
    streakCount: 0,
    bestStreak: 0,
    previousStreakCount: 0,
    lastActiveDate: null,
    lastCreditedStreakDate: null,
    streakCheckInDates: {},
    restoredStreakDates: {},
    streakRestoredThisWeek: false,
    waterHistoryByDate: {},
    focusLogsByDate: {},
    pomodoroSessionLogs: [],
    focusTargetHoursPerMonth: 40,
    scheduledRestDays: [],
    categories: ['Studies', 'Fitness', 'Health', 'Personal', 'Entertainment'],
    schedules: [
        { id: '1', presetName: 'Balanced Weekdays', hours: 3, sessions: 3, days: 'Mon, Tue, Wed, Thu, Fri' },
        { id: '2', presetName: 'Weekend Deep Review', hours: 4, sessions: 4, days: 'Sat, Sun' }
    ],
    tasks: [
        {
            id: '1',
            title: "Plan today's top priorities",
            category: 'Personal',
            course: '',
            dueDate: formatDateKey(new Date()),
            description: 'Review upcoming deadlines and schedule a focus session before evening.',
            completed: true,
            completedAt: Date.now()
        }
    ],
    taskHistory: [],
    habits: generateSampleHabits(),
    timerSettings: { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 },
    timer: { mode: 'pomodoro', secondsLeft: 25 * 60, isRunning: false, targetEndTimeMs: null, lastTickTimestampMs: null, sessionCount: 0, totalFocusSecs: 0 }
};

// Profile Picture & Avatar Management Helpers (Part 6)
function isUserUploadedAvatar() {
    if (!window.appState || !window.appState.user) return false;
    const url = window.appState.user.avatarDataUrl;
    if (!url || typeof url !== 'string' || !url.trim()) return false;
    // Explicit preset SVG avatars are never treated as user uploaded
    if (url.startsWith('data:image/svg+xml')) return false;
    if (window.appState.user.isUploadedImage === true) return true;
    if (localStorage.getItem('focuspulse_avatar_is_uploaded') === 'true') return true;
    return url.startsWith('data:image/jpeg') ||
           url.startsWith('data:image/png') ||
           url.startsWith('data:image/webp') ||
           url.startsWith('data:image/gif') ||
           (url.startsWith('data:image/') && !url.startsWith('data:image/svg+xml'));
}
window.isUserUploadedAvatar = isUserUploadedAvatar;

// Modal Action Management for Profile Picture Change Confirmation in our UI
window._pendingAvatarPresetAction = null;

function openConfirmAvatarChangeModal(pendingAction, previewDataUrl, titleText, descText) {
    window._pendingAvatarPresetAction = pendingAction;
    const modal = document.getElementById('confirm-avatar-change-modal');
    if (!modal) {
        if (pendingAction && typeof pendingAction.execute === 'function') {
            pendingAction.execute();
        }
        return;
    }

    const currentImg = document.getElementById('confirm-avatar-current-img');
    const newImg = document.getElementById('confirm-avatar-new-img');
    const titleEl = document.getElementById('confirm-avatar-modal-title');
    const descEl = document.getElementById('confirm-avatar-modal-desc');

    const currentUrl = (window.appState && window.appState.user && window.appState.user.avatarDataUrl) || '';
    if (currentImg) {
        currentImg.src = currentUrl || 'assets/logo.png';
    }
    if (newImg) {
        newImg.src = previewDataUrl || 'assets/logo.png';
    }
    if (titleEl && titleText) {
        titleEl.innerText = titleText;
    }
    if (descEl && descText) {
        descEl.innerText = descText;
    }

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}
window.openConfirmAvatarChangeModal = openConfirmAvatarChangeModal;

function cancelAvatarPresetChange() {
    window._pendingAvatarPresetAction = null;
    const modal = document.getElementById('confirm-avatar-change-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}
window.cancelAvatarPresetChange = cancelAvatarPresetChange;

function confirmAvatarPresetChange() {
    const action = window._pendingAvatarPresetAction;
    window._pendingAvatarPresetAction = null;
    const modal = document.getElementById('confirm-avatar-change-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
    if (action && typeof action.execute === 'function') {
        action.execute();
    }
}
window.confirmAvatarPresetChange = confirmAvatarPresetChange;

function hslToHex(h, s, l) {
    const hue = ((h % 1) + 1) % 1;
    const sat = Math.max(0, Math.min(1, s));
    const lig = Math.max(0, Math.min(1, l));
    const q = lig < 0.5 ? lig * (1 + sat) : lig + sat - lig * sat;
    const p = 2 * lig - q;
    const hue2rgb = (pp, qq, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return pp + (qq - pp) * 6 * t;
        if (t < 1 / 2) return qq;
        if (t < 2 / 3) return pp + (qq - pp) * (2 / 3 - t) * 6;
        return pp;
    };
    const toHex = x => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(hue2rgb(p, q, hue + 1 / 3))}${toHex(hue2rgb(p, q, hue))}${toHex(hue2rgb(p, q, hue - 1 / 3))}`;
}

function rgbToHslNormalized(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
        else if (max === gn) h = ((bn - rn) / d + 2) / 6;
        else h = ((rn - gn) / d + 4) / 6;
    }
    return [h, s, l];
}

function getResolvedThemePalette(themeObj) {
    if (!themeObj) return null;
    if (themeObj.id === 'profile' && window.appState && window.appState.profileThemePalette) {
        return { ...themeObj, ...window.appState.profileThemePalette };
    }
    return themeObj;
}
window.getResolvedThemePalette = getResolvedThemePalette;

function fpGetAvatarPaletteSig(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return `${s.length}_${(h >>> 0).toString(36)}`;
}
window.fpGetAvatarPaletteSig = fpGetAvatarPaletteSig;

let _fpAvatarAnalyzeSeq = 0;

function fpApplyComputedProfilePalette(palette, shouldPersist) {
    if (!palette || !window.appState) return palette;
    window.appState.profileThemePalette = palette;
    if (window.appState.solidTheme === 'profile') {
        window.appState._explicitProfileThemeChosen = true;
        window.appState.accentColor = palette.accent;
        if (typeof applyThemeVariables === 'function') applyThemeVariables();
    }
    if (typeof renderThemePalettes === 'function') {
        renderThemePalettes();
    }
    if (shouldPersist || window.appState.solidTheme === 'profile') {
        if (typeof window.fpRecordAppearancePrefsMutation === 'function') {
            window.fpRecordAppearancePrefsMutation();
        }
        if (typeof saveState === 'function') {
            saveState(false, !window.appState.userType);
        }
    }
    return palette;
}

// Analyze avatar colors via SVG stops or offscreen canvas and populate the "Profile Based" preset without changing user's active theme unless Profile Based is active
window.analyzeAvatarPaletteFromUrl = function(avatarUrl, shouldPersist = true) {
    if (!avatarUrl || typeof document === 'undefined') return Promise.resolve(null);
    const seq = ++_fpAvatarAnalyzeSeq;
    const avatarSig = fpGetAvatarPaletteSig(avatarUrl);
    const isStale = () => seq !== _fpAvatarAnalyzeSeq || (window.appState?.user?.avatarDataUrl && window.appState.user.avatarDataUrl !== avatarUrl);

    // Preset gradient SVG avatars declare explicit gradient stop colors — read them directly so emoji overlay colors don't hijack the theme
    try {
        if (String(avatarUrl).startsWith('data:image/svg+xml')) {
            const decoded = decodeURIComponent(String(avatarUrl));
            const stops = [...decoded.matchAll(/stop-color\s*=\s*["'](#[0-9a-fA-F]{3,6})["']/gi)].map(m => m[1]);
            if (stops.length > 0) {
                const normalizeHex = hex => {
                    const c = hex.replace('#', '').trim();
                    return c.length === 3 ? `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}` : `#${c}`;
                };
                const primaryStop = normalizeHex(stops[0]);
                const r = parseInt(primaryStop.slice(1, 3), 16);
                const g = parseInt(primaryStop.slice(3, 5), 16);
                const b = parseInt(primaryStop.slice(5, 7), 16);
                const [h, s, l] = rgbToHslNormalized(r, g, b);
                const isNeutral = s < 0.14;
                const accentHex = isNeutral
                    ? (l < 0.35 ? '#64748b' : primaryStop)
                    : hslToHex(h, Math.max(0.58, Math.min(0.88, s)), Math.max(0.46, Math.min(0.62, l)));
                const secStop = stops[1] ? normalizeHex(stops[1]) : '';
                let secondaryHex = getCompanionSecondaryColor(accentHex);
                if (secStop && secStop.toLowerCase() !== primaryStop.toLowerCase()) {
                    const sr = parseInt(secStop.slice(1, 3), 16);
                    const sg = parseInt(secStop.slice(3, 5), 16);
                    const sb = parseInt(secStop.slice(5, 7), 16);
                    const [sh, ss, sl] = rgbToHslNormalized(sr, sg, sb);
                    if (ss >= 0.18) {
                        secondaryHex = hslToHex(sh, Math.max(0.56, Math.min(0.86, ss)), Math.max(0.50, Math.min(0.66, sl)));
                    }
                }
                const svgPalette = {
                    bg: hslToHex(h, isNeutral ? 0.16 : 0.38, 0.06),
                    cardBg: hslToHex(h, isNeutral ? 0.16 : 0.36, 0.11),
                    lightBg: hslToHex(h, isNeutral ? 0.18 : 0.44, 0.96),
                    lightCard: '#ffffff',
                    accent: accentHex,
                    secondary: secondaryHex,
                    sourceAvatarSig: avatarSig,
                    analyzedAt: Date.now()
                };
                if (!isStale()) {
                    fpApplyComputedProfilePalette(svgPalette, shouldPersist);
                }
                return Promise.resolve(svgPalette);
            }
        }
    } catch (_) {}

    return new Promise((resolve) => {
        try {
            const img = new Image();
            if (!String(avatarUrl).startsWith('data:')) {
                img.crossOrigin = 'anonymous';
            }
            img.onload = () => {
                if (isStale()) { resolve(null); return; }
                try {
                    const size = 32;
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d', { willReadFrequently: true });
                    if (!ctx) { resolve(null); return; }
                    ctx.drawImage(img, 0, 0, size, size);
                    const data = ctx.getImageData(0, 0, size, size).data;

                    // 24 hue buckets weighted by pixel area & balanced chroma so rich dark blues aren't overwhelmed by tiny warm accents
                    const buckets = Array.from({ length: 24 }, () => ({ score: 0, r: 0, g: 0, b: 0, w: 0, count: 0 }));
                    let totR = 0, totG = 0, totB = 0, totCnt = 0;

                    for (let i = 0; i < data.length; i += 4) {
                        const a = data[i + 3];
                        if (a < 80) continue;
                        const r = data[i], g = data[i + 1], b = data[i + 2];
                        totR += r; totG += g; totB += b; totCnt++;
                        const [h, s, l] = rgbToHslNormalized(r, g, b);
                        if (l < 0.03 || l > 0.95 || s < 0.08) continue;
                        const lumFactor = 1 - 0.42 * Math.abs(l - 0.42);
                        const weight = (0.45 + s * 1.55) * Math.max(0.25, lumFactor);
                        const bi = Math.floor(h * 24) % 24;
                        buckets[bi].score += weight;
                        buckets[bi].r += r * weight;
                        buckets[bi].g += g * weight;
                        buckets[bi].b += b * weight;
                        buckets[bi].w += weight;
                        buckets[bi].count++;
                    }

                    let bestIdx = -1;
                    let bestScore = -1;
                    for (let i = 0; i < 24; i++) {
                        if (buckets[i].score > bestScore && buckets[i].w > 0) {
                            bestScore = buckets[i].score;
                            bestIdx = i;
                        }
                    }

                    let accentHex = '#6366f1';
                    let accentHue = 0.66;
                    if (bestIdx >= 0 && buckets[bestIdx].w > 0) {
                        const bk = buckets[bestIdx];
                        const avgR = Math.round(bk.r / bk.w);
                        const avgG = Math.round(bk.g / bk.w);
                        const avgB = Math.round(bk.b / bk.w);
                        const [h, s, l] = rgbToHslNormalized(avgR, avgG, avgB);
                        accentHue = h;
                        accentHex = hslToHex(h, Math.max(0.56, Math.min(0.88, s)), Math.max(0.46, Math.min(0.62, l)));
                    } else if (totCnt > 0) {
                        const [h, s, l] = rgbToHslNormalized(totR / totCnt, totG / totCnt, totB / totCnt);
                        accentHue = h;
                        accentHex = hslToHex(h, Math.max(0.48, s), Math.max(0.46, Math.min(0.62, l)));
                    }

                    // Find a distinct secondary hue (>= 3 buckets away) or harmonious companion
                    let secIdx = -1;
                    let secScore = -1;
                    for (let i = 0; i < 24; i++) {
                        const dist = bestIdx >= 0 ? Math.min(Math.abs(i - bestIdx), 24 - Math.abs(i - bestIdx)) : 6;
                        if (dist >= 3 && buckets[i].score > secScore && buckets[i].w > 0) {
                            secScore = buckets[i].score;
                            secIdx = i;
                        }
                    }
                    let secondaryHex = '';
                    if (secIdx >= 0 && buckets[secIdx].w > 0 && secScore >= bestScore * 0.14) {
                        const sb = buckets[secIdx];
                        const [sh, ss, sl] = rgbToHslNormalized(sb.r / sb.w, sb.g / sb.w, sb.b / sb.w);
                        secondaryHex = hslToHex(sh, Math.max(0.56, Math.min(0.86, ss)), Math.max(0.52, Math.min(0.66, sl)));
                    } else {
                        secondaryHex = getCompanionSecondaryColor(accentHex);
                    }

                    const palette = {
                        bg: hslToHex(accentHue, 0.36, 0.06),
                        cardBg: hslToHex(accentHue, 0.34, 0.11),
                        lightBg: hslToHex(accentHue, 0.44, 0.96),
                        lightCard: '#ffffff',
                        accent: accentHex,
                        secondary: secondaryHex,
                        sourceAvatarSig: avatarSig,
                        analyzedAt: Date.now()
                    };

                    if (!isStale()) {
                        fpApplyComputedProfilePalette(palette, shouldPersist);
                    }
                    resolve(palette);
                } catch (e) {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = avatarUrl;
        } catch (e) {
            resolve(null);
        }
    });
};

function getRecentUploadedAvatarsStorageKey() {
    const scope = (window.appState && (window.appState.authEmail || window.appState.authUid))
        ? String(window.appState.authEmail || window.appState.authUid).trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_')
        : 'local';
    return `focuspulse_recent_uploads_${scope}`;
}

window.getRecentUploadedAvatars = function() {
    if (!window.appState) return [];
    let list = Array.isArray(window.appState.recentUploadedAvatars) ? window.appState.recentUploadedAvatars.slice() : [];
    if (list.length === 0) {
        try {
            const raw = localStorage.getItem(getRecentUploadedAvatarsStorageKey());
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) list = parsed;
            }
        } catch (_) {}
    }
    const clean = [];
    list.forEach(item => {
        if (typeof item === 'string' && item.trim() && !clean.includes(item) && clean.length < 6) {
            clean.push(item);
        }
    });
    // Auto-include current uploaded photo if present and not yet recorded
    if (window.appState.user && window.appState.user.isUploadedImage && window.appState.user.avatarDataUrl && !window.appState.user.avatarDataUrl.startsWith('data:image/svg+xml')) {
        if (!clean.includes(window.appState.user.avatarDataUrl)) {
            clean.unshift(window.appState.user.avatarDataUrl);
            if (clean.length > 6) clean.length = 6;
        }
    }
    window.appState.recentUploadedAvatars = clean;
    return clean;
};

function recordRecentUploadedAvatar(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string' || !window.appState) return;
    if (dataUrl.startsWith('data:image/svg+xml')) return;
    const current = window.getRecentUploadedAvatars().filter(u => u !== dataUrl);
    current.unshift(dataUrl);
    if (current.length > 6) current.length = 6;
    window.appState.recentUploadedAvatars = current;
    try {
        localStorage.setItem(getRecentUploadedAvatarsStorageKey(), JSON.stringify(current));
    } catch (_) {}
}

window.selectRecentUploadedAvatar = function(index) {
    const list = window.getRecentUploadedAvatars();
    const targetUrl = list[Number(index)];
    if (!targetUrl) return;
    if (window.appState && window.appState.user) {
        delete window.appState.user.avatarEmoji;
    }
    window.selectedAvatarIconEmoji = null;
    window.setProfileAvatar(targetUrl, false, true);
};

window.setProfileAvatar = function(dataUrl, silent = false, isUpload = false) {
    if (!window.appState) return;
    if (!window.appState.user) {
        window.appState.user = { name: '', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' };
    }
    window.appState.user.avatarDataUrl = dataUrl || '';
    window.appState.user.isUploadedImage = Boolean(isUpload);
    if (isUpload && dataUrl) {
        recordRecentUploadedAvatar(dataUrl);
    }
    if (dataUrl && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        window._fpPendingPaletteExtraction = window.analyzeAvatarPaletteFromUrl(dataUrl, true);
    } else if (!dataUrl) {
        window._fpPendingPaletteExtraction = null;
        window.appState.profileThemePalette = null;
        if (window.appState.solidTheme === 'profile') {
            window.appState.accentColor = '#6366f1';
            if (typeof applyThemeVariables === 'function') applyThemeVariables();
        }
        if (typeof window.fpRecordAppearancePrefsMutation === 'function') {
            window.fpRecordAppearancePrefsMutation();
        }
        if (typeof renderThemePalettes === 'function') renderThemePalettes();
    }
    try {
        if (dataUrl) {
            localStorage.setItem('focuspulse_guest_avatar', dataUrl);
            localStorage.setItem('focuspulse_avatar_is_uploaded', isUpload ? 'true' : 'false');
        } else {
            localStorage.removeItem('focuspulse_guest_avatar');
            localStorage.removeItem('focuspulse_avatar_is_uploaded');
        }
        localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));
    } catch (e) {}

    // Real-time update of landing slide & onboarding avatars
    try {
        const obImg = document.getElementById('ob-step-a-avatar-img');
        const obInitials = document.getElementById('ob-step-a-initials');
        const obAvBox = obImg?.parentElement || obInitials?.parentElement;
        if (dataUrl) {
            if (obImg) {
                obImg.src = dataUrl;
            } else if (obAvBox) {
                obAvBox.innerHTML = `<img id="ob-step-a-avatar-img" src="${dataUrl}" alt="Profile Picture" class="w-full h-full object-cover"><div class="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs"><i class="fa-solid fa-camera"></i></div>`;
            }
        } else if (obAvBox) {
            const userName = window.appState.user?.name || '';
            const initials = userName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';
            obAvBox.innerHTML = `<span id="ob-step-a-initials">${initials}</span><div class="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs"><i class="fa-solid fa-camera"></i></div>`;
        }
        const welcomeAv = document.getElementById('ob-welcome-avatar');
        if (welcomeAv) {
            if (dataUrl) {
                welcomeAv.innerHTML = `<img src="${dataUrl}" alt="Profile Picture" class="w-full h-full object-cover rounded-full">`;
            } else {
                const userName = window.appState.user?.name || '';
                const initials = userName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';
                welcomeAv.innerHTML = `<span>${initials}</span>`;
            }
        }
    } catch(e) {}

    const flushCloudProfileSave = async () => {
        try {
            if (window._fpPendingPaletteExtraction) {
                await Promise.race([
                    window._fpPendingPaletteExtraction,
                    new Promise(r => setTimeout(r, 350))
                ]);
            }
        } catch (_) {}
        if (window.appState.user?.avatarDataUrl && typeof window.fpRecordAppearancePrefsMutation === 'function') {
            window.fpRecordAppearancePrefsMutation();
        }
        saveState(true);
        if (typeof window.firebaseUpdateProfileAvatar === 'function') {
            window.firebaseUpdateProfileAvatar(dataUrl || '');
        }
    };
    flushCloudProfileSave();
    if (typeof window.updateUI === 'function') {
        window.updateUI();
    }
    if (typeof window.refreshOnboardingStepAAvatarUI === 'function') {
        window.refreshOnboardingStepAAvatarUI();
    }
    if (!silent && typeof showNotification === 'function') {
        if (dataUrl) {
            showNotification("Profile Picture Saved 📸", "Your profile picture has been updated and synced.", "success");
        } else {
            showNotification("Profile Picture Removed", "Reverted to your 2-letter initials badge.", "info");
        }
    }
};

window.clearProfileAvatar = function() {
    const applyAction = () => {
        window.setProfileAvatar('', false, false);
    };

    if (isUserUploadedAvatar()) {
        openConfirmAvatarChangeModal(
            { execute: applyAction },
            'assets/logo.png',
            "Remove Profile Picture?",
            "Your uploaded profile picture will be removed. Confirm?"
        );
        return;
    }
    applyAction();
};

window.selectPresetAvatar = function(emoji, dataUrl) {
    const applyAction = () => {
        if (!window.appState) return;
        if (!window.appState.user) {
            window.appState.user = { name: '', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' };
        }
        window.appState.user.avatarEmoji = emoji;
        window.selectedAvatarIconEmoji = emoji;

        // If a custom background was previously chosen, regenerate using that background with this new emoji
        if (typeof window.selectedAvatarBgIndex === 'number' && Array.isArray(window.FP_PRESET_BACKGROUNDS)) {
            const bg = window.FP_PRESET_BACKGROUNDS[window.selectedAvatarBgIndex % window.FP_PRESET_BACKGROUNDS.length];
            if (bg && typeof createPresetAvatarSvgDataUrl === 'function') {
                const dynamicSvg = createPresetAvatarSvgDataUrl(bg.bg1, bg.bg2, emoji);
                window.setProfileAvatar(dynamicSvg, false, false);
                return;
            }
        }
        window.setProfileAvatar(dataUrl, false, false);
    };

    // If existing PFP is custom uploaded, ask confirmation in our UI till existing PFP becomes a preset
    const isOnboardingOpen = document.getElementById('fp-onboarding-shell') && !document.getElementById('fp-onboarding-shell').classList.contains('hidden');
    if (!isOnboardingOpen && isUserUploadedAvatar()) {
        let previewTarget = dataUrl;
        if (typeof window.selectedAvatarBgIndex === 'number' && Array.isArray(window.FP_PRESET_BACKGROUNDS)) {
            const bg = window.FP_PRESET_BACKGROUNDS[window.selectedAvatarBgIndex % window.FP_PRESET_BACKGROUNDS.length];
            if (bg && typeof createPresetAvatarSvgDataUrl === 'function') {
                previewTarget = createPresetAvatarSvgDataUrl(bg.bg1, bg.bg2, emoji);
            }
        }
        openConfirmAvatarChangeModal(
            { execute: applyAction },
            previewTarget,
            "Change Profile Picture?",
            "Your uploaded profile picture will be replaced with this preset. Confirm?"
        );
        return;
    }

    applyAction();
};

window.applyPresetAvatarBackground = function(bgIdx) {
    if (!Array.isArray(window.FP_PRESET_BACKGROUNDS)) return;
    const bg = window.FP_PRESET_BACKGROUNDS[bgIdx % window.FP_PRESET_BACKGROUNDS.length];
    if (!bg) return;

    let currentEmoji = (window.appState && window.appState.user && window.appState.user.avatarEmoji) || window.selectedAvatarIconEmoji;
    if (!currentEmoji && window.appState && window.appState.user && window.appState.user.avatarDataUrl) {
        try {
            const decoded = decodeURIComponent(window.appState.user.avatarDataUrl);
            const match = decoded.match(/<text[^>]*>([^<]+)<\/text>/);
            if (match && match[1]) currentEmoji = match[1].trim();
        } catch (e) {}
    }
    if (!currentEmoji) currentEmoji = '🧑‍🚀';

    let targetDataUrl = '';
    if (typeof createPresetAvatarSvgDataUrl === 'function') {
        targetDataUrl = createPresetAvatarSvgDataUrl(bg.bg1, bg.bg2, currentEmoji);
    }

    const applyAction = () => {
        window.selectedAvatarBgIndex = bgIdx;
        if (!window.appState) return;
        if (!window.appState.user) {
            window.appState.user = { name: '', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' };
        }
        window.appState.user.avatarEmoji = currentEmoji;
        window.selectedAvatarIconEmoji = currentEmoji;

        if (targetDataUrl) {
            window.setProfileAvatar(targetDataUrl, false, false);
        }
    };

    // If existing PFP is custom uploaded, ask confirmation in our UI till existing PFP becomes a preset
    if (isUserUploadedAvatar()) {
        openConfirmAvatarChangeModal(
            { execute: applyAction },
            targetDataUrl,
            "Change Background Tint?",
            "Your uploaded profile picture will be replaced with this preset gradient. Confirm?"
        );
        return;
    }

    applyAction();
};

window.triggerProfileAvatarFilePicker = function() {
    const fileInput = document.getElementById('profile-avatar-file-input');
    if (fileInput) {
        fileInput.value = '';
        fileInput.click();
    }
};

let _fpCropImg = null;
let _fpCropZoom = 1;
let _fpCropOffX = 0;
let _fpCropOffY = 0;
let _fpCropBaseScale = 1;
let _fpCropRotation = 0;
let _fpCropFlipX = 1;
let _fpCropDragging = false;
let _fpCropShowGrid = false;
let _fpCropGridTimer = null;
let _fpCropLastPt = null;
let _fpCropTouchDist = 0;

function drawTransformedCropImage(ctx, img, size, scaleRatio, offX, offY, rotationDeg, flipX) {
    const rotRad = (rotationDeg * Math.PI) / 180;
    const isQuarterTurn = Math.abs(rotationDeg % 180) === 90;
    const effW = isQuarterTurn ? img.height : img.width;
    const effH = isQuarterTurn ? img.width : img.height;
    const drawW = effW * scaleRatio;
    const drawH = effH * scaleRatio;
    const maxOffX = Math.max(0, (drawW - size) / 2);
    const maxOffY = Math.max(0, (drawH - size) / 2);
    const clampedX = Math.max(-maxOffX, Math.min(maxOffX, offX));
    const clampedY = Math.max(-maxOffY, Math.min(maxOffY, offY));

    ctx.save();
    ctx.translate(size / 2 + clampedX, size / 2 + clampedY);
    ctx.rotate(rotRad);
    ctx.scale(flipX * scaleRatio, scaleRatio);
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
    return { clampedX, clampedY };
}

function renderAvatarCropCanvas() {
    const canvas = document.getElementById('fp-crop-canvas');
    if (!canvas || !_fpCropImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, size, size);

    const scaleRatio = _fpCropBaseScale * _fpCropZoom;
    const { clampedX, clampedY } = drawTransformedCropImage(ctx, _fpCropImg, size, scaleRatio, _fpCropOffX, _fpCropOffY, _fpCropRotation, _fpCropFlipX);
    _fpCropOffX = clampedX;
    _fpCropOffY = clampedY;

    const r = size * 0.44;
    const cx = size / 2;
    const cy = size / 2;

    // Rule-of-thirds guide grid while dragging/zooming
    if (_fpCropShowGrid || _fpCropDragging) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        const left = cx - r;
        const top = cy - r;
        const d = r * 2;
        for (let t = 1; t <= 2; t++) {
            const p = (d * t) / 3;
            ctx.beginPath(); ctx.moveTo(left + p, top); ctx.lineTo(left + p, top + d); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(left, top + p); ctx.lineTo(left + d, top + p); ctx.stroke();
        }
        ctx.restore();
    }

    // Subtle dark outer mask with crisp luminous circular cutout ring
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.58)';
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Update live miniature circle preview thumbnail
    const thumb = document.getElementById('fp-crop-live-thumb');
    if (thumb) {
        const tctx = thumb.getContext('2d');
        if (tctx) {
            const ts = thumb.width;
            const cropSq = size * 0.88;
            const ratio = ts / cropSq;
            tctx.clearRect(0, 0, ts, ts);
            tctx.fillStyle = '#090d16';
            tctx.fillRect(0, 0, ts, ts);
            drawTransformedCropImage(
                tctx,
                _fpCropImg,
                ts,
                scaleRatio * ratio,
                _fpCropOffX * ratio,
                _fpCropOffY * ratio,
                _fpCropRotation,
                _fpCropFlipX
            );
        }
    }
}

function flashCropGridGuide() {
    _fpCropShowGrid = true;
    if (_fpCropGridTimer) clearTimeout(_fpCropGridTimer);
    _fpCropGridTimer = setTimeout(() => {
        _fpCropShowGrid = false;
        renderAvatarCropCanvas();
    }, 650);
}

function bindAvatarCropEventsOnce() {
    const canvas = document.getElementById('fp-crop-canvas');
    if (!canvas || canvas.dataset.cropBound === '1') return;
    canvas.dataset.cropBound = '1';

    canvas.addEventListener('pointerdown', (e) => {
        _fpCropDragging = true;
        _fpCropLastPt = { x: e.clientX, y: e.clientY };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        renderAvatarCropCanvas();
    });
    canvas.addEventListener('pointermove', (e) => {
        if (!_fpCropDragging || !_fpCropLastPt) return;
        _fpCropOffX += e.clientX - _fpCropLastPt.x;
        _fpCropOffY += e.clientY - _fpCropLastPt.y;
        _fpCropLastPt = { x: e.clientX, y: e.clientY };
        renderAvatarCropCanvas();
    });
    const endDrag = () => {
        _fpCropDragging = false;
        _fpCropLastPt = null;
        renderAvatarCropCanvas();
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('dblclick', () => {
        _fpCropOffX = 0;
        _fpCropOffY = 0;
        flashCropGridGuide();
        renderAvatarCropCanvas();
    });
    canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        window.stepAvatarCropZoom(e.deltaY < 0 ? 0.1 : -0.1);
    }, { passive: false });

    // Pinch-to-zoom for touch screens
    canvas.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            _fpCropTouchDist = Math.hypot(dx, dy);
        }
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches.length === 2 && _fpCropTouchDist > 0) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const newDist = Math.hypot(dx, dy);
            const delta = (newDist - _fpCropTouchDist) * 0.01;
            _fpCropTouchDist = newDist;
            window.stepAvatarCropZoom(delta);
        }
    }, { passive: false });

    // Arrow key nudge when crop modal is open
    window.addEventListener('keydown', (e) => {
        const modal = document.getElementById('fp-avatar-crop-modal');
        if (!modal || modal.classList.contains('hidden') || !_fpCropImg) return;
        const step = e.shiftKey ? 10 : 3;
        if (e.key === 'ArrowLeft') { e.preventDefault(); _fpCropOffX -= step; flashCropGridGuide(); renderAvatarCropCanvas(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); _fpCropOffX += step; flashCropGridGuide(); renderAvatarCropCanvas(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); _fpCropOffY -= step; flashCropGridGuide(); renderAvatarCropCanvas(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); _fpCropOffY += step; flashCropGridGuide(); renderAvatarCropCanvas(); }
    });
}

function recalcCropBaseScale() {
    const canvas = document.getElementById('fp-crop-canvas');
    if (!canvas || !_fpCropImg) return;
    const size = canvas.width;
    const isQuarterTurn = Math.abs(_fpCropRotation % 180) === 90;
    const effW = isQuarterTurn ? _fpCropImg.height : _fpCropImg.width;
    const effH = isQuarterTurn ? _fpCropImg.width : _fpCropImg.height;
    _fpCropBaseScale = Math.max(size / Math.max(1, effW), size / Math.max(1, effH));
}

window.openAvatarCropModal = function(rawDataUrl) {
    const modal = document.getElementById('fp-avatar-crop-modal');
    const canvas = document.getElementById('fp-crop-canvas');
    if (!modal || !canvas) {
        window.setProfileAvatar(rawDataUrl, false, true);
        return;
    }
    bindAvatarCropEventsOnce();
    const img = new Image();
    img.onload = function() {
        _fpCropImg = img;
        _fpCropRotation = 0;
        _fpCropFlipX = 1;
        _fpCropZoom = 1;
        _fpCropOffX = 0;
        _fpCropOffY = 0;
        recalcCropBaseScale();
        const slider = document.getElementById('fp-crop-zoom');
        if (slider) slider.value = '1';
        const valLbl = document.getElementById('fp-crop-zoom-val');
        if (valLbl) valLbl.textContent = '1.0x';
        modal.classList.remove('hidden');
        renderAvatarCropCanvas();
    };
    img.onerror = function() {
        window.setProfileAvatar(rawDataUrl, false, true);
    };
    img.src = rawDataUrl;
};

window.stepAvatarCropZoom = function(delta) {
    const nextZoom = Math.max(1, Math.min(3.5, _fpCropZoom + delta));
    const slider = document.getElementById('fp-crop-zoom');
    if (slider) slider.value = nextZoom.toFixed(2);
    window.updateAvatarCropZoom(nextZoom);
};

window.updateAvatarCropZoom = function(val) {
    _fpCropZoom = Math.max(1, Math.min(3.5, parseFloat(val) || 1));
    const valLbl = document.getElementById('fp-crop-zoom-val');
    if (valLbl) valLbl.textContent = `${_fpCropZoom.toFixed(1)}x`;
    flashCropGridGuide();
    renderAvatarCropCanvas();
};

window.rotateAvatarCrop = function(deg) {
    _fpCropRotation = ((_fpCropRotation + deg) % 360 + 360) % 360;
    _fpCropOffX = 0;
    _fpCropOffY = 0;
    recalcCropBaseScale();
    flashCropGridGuide();
    renderAvatarCropCanvas();
};

window.flipAvatarCropHorizontal = function() {
    _fpCropFlipX *= -1;
    _fpCropOffX = -_fpCropOffX;
    flashCropGridGuide();
    renderAvatarCropCanvas();
};

window.resetAvatarCropTransform = function() {
    _fpCropZoom = 1;
    _fpCropOffX = 0;
    _fpCropOffY = 0;
    _fpCropRotation = 0;
    _fpCropFlipX = 1;
    recalcCropBaseScale();
    const slider = document.getElementById('fp-crop-zoom');
    if (slider) slider.value = '1';
    const valLbl = document.getElementById('fp-crop-zoom-val');
    if (valLbl) valLbl.textContent = '1.0x';
    renderAvatarCropCanvas();
};

window.cancelAvatarCropModal = function() {
    const modal = document.getElementById('fp-avatar-crop-modal');
    if (modal) modal.classList.add('hidden');
    _fpCropImg = null;
};

window.applyAvatarCropAndSave = function() {
    const previewCanvas = document.getElementById('fp-crop-canvas');
    if (!_fpCropImg || !previewCanvas) {
        window.cancelAvatarCropModal();
        return;
    }
    try {
        const previewSize = previewCanvas.width;
        const outSize = 180;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outSize;
        outCanvas.height = outSize;
        const octx = outCanvas.getContext('2d');

        // Match exact circular region from interactive preview (square side = 0.88 * previewSize)
        const cropSquarePreview = previewSize * 0.88;
        const outScale = outSize / cropSquarePreview;
        const totalScale = _fpCropBaseScale * _fpCropZoom * outScale;

        octx.fillStyle = '#0f172a';
        octx.fillRect(0, 0, outSize, outSize);
        drawTransformedCropImage(
            octx,
            _fpCropImg,
            outSize,
            totalScale,
            _fpCropOffX * outScale,
            _fpCropOffY * outScale,
            _fpCropRotation,
            _fpCropFlipX
        );
        const compressed = outCanvas.toDataURL('image/jpeg', 0.8);
        window.cancelAvatarCropModal();
        window.setProfileAvatar(compressed, false, true);
    } catch (err) {
        window.cancelAvatarCropModal();
    }
};

window.fpSanitizeImageUrl = function(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s || s.length > 2097152) return '';
    if (/[\x00-\x1f\x7f"'<>\\`]/.test(s)) return '';
    const lower = s.toLowerCase();
    if (lower.startsWith('data:image/')) {
        if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(s)) {
            return s;
        }
        if (lower.startsWith('data:image/svg+xml')) {
            let decoded = '';
            try { decoded = decodeURIComponent(s); } catch (e) { return ''; }
            if (/<script|on[a-z]+\s*=|foreignobject|javascript:|xlink:href\s*=\s*["']?\s*(?:javascript|data:text)/i.test(decoded)) {
                return '';
            }
            return s;
        }
        return '';
    }
    if (lower.startsWith('https://') || lower.startsWith('http://')) {
        return /\s/.test(s) ? '' : s;
    }
    if (lower.startsWith('assets/') && !s.includes('..') && !/\s/.test(s)) {
        return s;
    }
    return '';
};

window.fpSanitizeUntrustedObjectDeep = function(value, depth = 0) {
    if (depth > 25 || value === null || typeof value !== 'object') return value;
    if (Array.isArray(value)) {
        return value.map(item => window.fpSanitizeUntrustedObjectDeep(item, depth + 1));
    }
    const clean = {};
    const keys = Object.keys(value);
    for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
        clean[k] = window.fpSanitizeUntrustedObjectDeep(value[k], depth + 1);
    }
    return clean;
};

window.handleProfileAvatarUpload = function(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;
    const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    if (!file.type || !allowedMimes.includes(file.type.toLowerCase())) {
        if (typeof showNotification === 'function') {
            showNotification("Invalid File Type", "Please select a valid raster image file (PNG, JPG, WEBP, or GIF).", "warning");
        }
        if (event.target) event.target.value = '';
        return;
    }
    if (typeof file.size === 'number' && file.size > 10 * 1024 * 1024) {
        if (typeof showNotification === 'function') {
            showNotification("Image Too Large", "Please choose an image smaller than 10 MB.", "warning");
        }
        if (event.target) event.target.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = function(loadEvt) {
        const rawDataUrl = loadEvt.target ? loadEvt.target.result : '';
        if (!rawDataUrl) return;
        window.openAvatarCropModal(rawDataUrl);
    };
    reader.readAsDataURL(file);
    if (event.target) event.target.value = '';
};

// CRITICAL FIX (Part 4.2): Habits are NEVER automatically deleted or swept to history.
// A habit is a recurring practice that must persist across days, weeks, and restarts unless explicitly deleted.
function sweepCompletedHabitsToHistory() {
    // Critical Fix (v1.0.1): Active habits must NEVER be automatically moved or deleted.
    // Daily recurring habits remain permanently in active state until explicitly deleted by the user.
    if (!window.appState || !Array.isArray(window.appState.habits)) return false;
    // Restore any previously swept habits if present in habitHistory
    if (Array.isArray(window.appState.habitHistory) && window.appState.habitHistory.length > 0) {
        window.appState.habitHistory.forEach(h => {
            if (!window.appState.habits.some(existing => existing.id === h.id || existing.name === h.name)) {
                window.appState.habits.push(h);
            }
        });
        window.appState.habitHistory = [];
        saveState();
        return true;
    }
    return false;
}

function sweepCompletedTasksToHistory() {
    if (!window.appState || !Array.isArray(window.appState.tasks)) return false;
    if (!Array.isArray(window.appState.taskHistory)) {
        window.appState.taskHistory = [];
    }
    const now = Date.now();
    const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
    const remainingTasks = [];
    let movedCount = 0;

    window.appState.tasks.forEach(task => {
        if (task.completed) {
            if (!task.completedAt) {
                task.completedAt = now;
            }
            if (now - task.completedAt >= TWO_HOURS_MS) {
                window.appState.taskHistory.unshift({
                    ...task,
                    archivedAt: now
                });
                if (task.reminderId && Array.isArray(window.appState.customReminders)) {
                    const rem = window.appState.customReminders.find(r => r && r.id === task.reminderId);
                    if (rem) {
                        rem.archived = true;
                        rem.fired = true;
                    }
                }
                movedCount++;
                return;
            }
        } else {
            task.completedAt = null;
        }
        remainingTasks.push(task);
    });

    if (movedCount > 0) {
        window.appState.tasks = remainingTasks;
        saveState();
        return true;
    }
    return false;
}

function applyThemeVariables() {
    const sTheme = window.appState.solidTheme || 'obsidian';
    let accent = window.appState.accentColor || '#6366f1';
    const customBg = window.appState.customBgColor || '#090a0f';

    const isLightSurface = (window.appState.theme === 'light') || (sTheme === 'purewhite') || (sTheme === 'custom' && isHexLight(customBg));

    document.documentElement.setAttribute('data-theme', sTheme);
    document.documentElement.setAttribute('data-surface', isLightSurface ? 'light' : 'dark');

    if (isLightSurface) {
        document.documentElement.classList.remove('dark');
    } else {
        document.documentElement.classList.add('dark');
    }

    const customProps = [
        '--v-bg0', '--v-bg0-rgb', '--v-bg1', '--v-bg2', '--v-bg2-rgb',
        '--v-bg3', '--v-bg4', '--v-bg5', '--v-fg', '--v-fg2', '--v-fg3',
        '--v-bdr', '--v-bdr2', '--v-bdr3'
    ];

    const rawMatchedThemeObj = FP_THEMES.find(t => t.id === sTheme);
    const matchedThemeObj = getResolvedThemePalette(rawMatchedThemeObj);
    if (sTheme === 'custom' || (matchedThemeObj && matchedThemeObj.needsComputedVars)) {
        const chosenBase = sTheme === 'custom'
            ? (isLightSurface && !isHexLight(customBg) ? lightenColor(customBg, 84) : customBg)
            : (isLightSurface ? (matchedThemeObj.lightBg || '#f4f4f6') : (matchedThemeObj.bg || '#090a0f'));
        const bgBase = chosenBase;
        const lightSurface = isHexLight(bgBase);
        const step = lightSurface ? -3 : 3;
        const bg0 = bgBase;
        const bg0Rgb = hexToRgb(bg0);
        const bg1 = lightSurface ? '#ffffff' : lightenColor(bg0, 2);
        const bg2 = lightSurface ? '#ffffff' : (matchedThemeObj?.cardBg && !lightSurface ? matchedThemeObj.cardBg : lightenColor(bg0, 5));
        const bg2Rgb = hexToRgb(bg2);
        const bg3 = lightSurface ? '#f1f2f6' : lightenColor(bg0, 8);
        const bg4 = lightSurface ? '#e6e8ee' : lightenColor(bg0, 12);
        const bg5 = lightSurface ? '#d6d9e2' : lightenColor(bg0, 16);
        const bdr = lightSurface ? '#e6e6ea' : 'rgba(148, 163, 184, 0.12)';
        const bdr2 = lightSurface ? '#d8dae0' : 'rgba(148, 163, 184, 0.20)';
        const bdr3 = lightSurface ? '#b8bcc6' : 'rgba(148, 163, 184, 0.30)';

        document.documentElement.style.setProperty('--v-bg0', bg0);
        document.documentElement.style.setProperty('--v-bg0-rgb', bg0Rgb);
        document.documentElement.style.setProperty('--v-bg1', bg1);
        document.documentElement.style.setProperty('--v-bg2', bg2);
        document.documentElement.style.setProperty('--v-bg2-rgb', bg2Rgb);
        document.documentElement.style.setProperty('--v-bg3', bg3);
        document.documentElement.style.setProperty('--v-bg4', bg4);
        document.documentElement.style.setProperty('--v-bg5', bg5);
        document.documentElement.style.setProperty('--v-bdr', bdr);
        document.documentElement.style.setProperty('--v-bdr2', bdr2);
        document.documentElement.style.setProperty('--v-bdr3', bdr3);
        document.documentElement.style.setProperty('--v-fg', lightSurface ? '#0c0c0e' : '#f4f5f9');
        document.documentElement.style.setProperty('--v-fg2', lightSurface ? '#5c5e6b' : '#a5aec6');
        document.documentElement.style.setProperty('--v-fg3', lightSurface ? '#7a7d8c' : '#717b99');
    } else {
        customProps.forEach(p => document.documentElement.style.removeProperty(p));
    }

    const secondaryAccent = (matchedThemeObj && matchedThemeObj.secondary && accent.toLowerCase() === (matchedThemeObj.accent || '').toLowerCase())
        ? matchedThemeObj.secondary
        : getCompanionSecondaryColor(accent);

    document.documentElement.style.setProperty('--v-accent', accent);
    document.documentElement.style.setProperty('--v-accent-rgb', hexToRgb(accent));
    document.documentElement.style.setProperty('--v-accent-fg', isHexLight(accent) ? '#0c0c0e' : '#ffffff');
    document.documentElement.style.setProperty('--v-secondary', secondaryAccent);
    document.documentElement.style.setProperty('--v-secondary-rgb', hexToRgb(secondaryAccent));
    updateDynamicLogoAccent(accent, isHexLight(accent) ? '#0c0c0e' : '#ffffff');

    // Synchronize Android native notch / status bar & navigation bar color to current app surface background
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.setStatusBarColor === 'function') {
            let resolvedBgHex = getComputedStyle(document.documentElement).getPropertyValue('--v-bg0').trim();
            if (!/^#[0-9a-fA-F]{6}$/.test(resolvedBgHex)) {
                resolvedBgHex = (sTheme === 'custom')
                    ? customBg
                    : (isLightSurface ? (matchedThemeObj?.lightBg || '#f4f4f6') : (matchedThemeObj?.bg || '#090a0f'));
            }
            if (!/^#[0-9a-fA-F]{6}$/.test(resolvedBgHex)) {
                resolvedBgHex = isLightSurface ? '#f4f4f6' : '#090a0f';
            }
            window.AndroidBridge.setStatusBarColor(resolvedBgHex, Boolean(isLightSurface));
        }
    } catch (_) {}

    const isPerf = Boolean(window.appState.performanceMode);
    if (isPerf) {
        document.documentElement.classList.add('v-perf-mode');
        document.documentElement.setAttribute('data-perf-mode', 'on');
    } else {
        document.documentElement.classList.remove('v-perf-mode');
        document.documentElement.setAttribute('data-perf-mode', 'off');
    }

    const scale = Math.max(-5, Math.min(5, Number(window.appState.uiScale) || 0));
    window.appState.uiScale = scale;
    const scalePct = 100 + (scale * 5);
    const rootFontPct = Number((90 + (scale * 4.5)).toFixed(2));
    const scaleFactor = Number((scalePct / 100).toFixed(2));
    document.documentElement.style.fontSize = `${rootFontPct}%`;
    document.documentElement.style.setProperty('--fp-ui-scale', String(scaleFactor));
    document.documentElement.setAttribute('data-ui-scale', String(scale));

    try {
        localStorage.setItem('focuspulse_theme_boot', JSON.stringify({
            solidTheme: sTheme,
            theme: isLightSurface ? 'light' : 'dark',
            accentColor: window.appState.accentColor || accent,
            customBgColor: customBg,
            profileThemePalette: window.appState.profileThemePalette || null,
            liquidEffect: Boolean(window.appState.liquidEffect),
            performanceMode: Boolean(window.appState.performanceMode),
            uiScale: scale
        }));
    } catch (e) {}

    // Update Flip Theme Moon & Sun Icons across sidebar and mobile
    ['side-theme-toggle-icon', 'mobile-theme-toggle-icon', 'quick-theme-toggle-icon', 'modal-theme-toggle-icon'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (isLightSurface) {
                el.className = 'fa-solid fa-sun text-amber-500 text-sm w-5 text-center shrink-0';
            } else {
                el.className = 'fa-solid fa-moon text-indigo-400 text-sm w-5 text-center shrink-0';
            }
        }
    });

    if (typeof renderDashboardNextTaskCard === 'function') renderDashboardNextTaskCard(false);
    if (typeof renderDashboardNextHabitCard === 'function') renderDashboardNextHabitCard(false);
    if (typeof renderTaskAnalyticsPanel === 'function') renderTaskAnalyticsPanel();
    if (typeof renderHabitsSection === 'function') renderHabitsSection();
}

// CRITICAL FIX (Part 4.1 & 4.2): Never wipe guest data on reload or restart!
function loadState() {
    try {
        const hasAuthed = localStorage.getItem('focuspulse_has_authed_account') === 'true';
        const savedAuthEmail = (localStorage.getItem('focuspulse_auth_email') || '').trim().toLowerCase();
        const savedAuthUid = localStorage.getItem('focuspulse_auth_uid');

        if (hasAuthed && savedAuthEmail) {
            // Authenticated user state restoration
            window.appState.userType = 'authenticated';
            window.appState.authEmail = savedAuthEmail;
            window.appState.authUid = savedAuthUid || ('user_' + savedAuthEmail.replace(/[^a-zA-Z0-9]/g, '_'));
            window.appState.hasCompletedOnboarding = true;
            window.appState.onboardingStep = 'done';

            const emailKey = savedAuthEmail;
            const cacheKey = `focuspulse_account_cache_${emailKey}`;
            const cachedState = (window.fpSecureStorage && typeof window.fpSecureStorage.getJson === 'function')
                ? window.fpSecureStorage.getJson(cacheKey, null)
                : (() => { try { const r = localStorage.getItem(cacheKey); return r ? JSON.parse(r) : null; } catch (e) { return null; } })();
            if (cachedState && typeof cachedState === 'object') {
                try {
                    const cleanCached = (typeof window.fpSanitizeUntrustedObjectDeep === 'function')
                        ? window.fpSanitizeUntrustedObjectDeep(cachedState)
                        : cachedState;
                    window.appState = {
                        ...window.appState,
                        ...cleanCached,
                        userType: 'authenticated',
                        authEmail: emailKey,
                        hasCompletedOnboarding: cleanCached.hasCompletedOnboarding !== false,
                        onboardingStep: cleanCached.hasCompletedOnboarding === false ? (cleanCached.onboardingStep || 'step_a') : 'done',
                        user: {
                            ...(window.appState.user || {}),
                            ...(cleanCached.user || {})
                        }
                    };
                    if (window.appState.user?.avatarDataUrl && typeof window.fpSanitizeImageUrl === 'function') {
                        window.appState.user.avatarDataUrl = window.fpSanitizeImageUrl(window.appState.user.avatarDataUrl);
                    }
                    if (Array.isArray(cleanCached.courses)) window.appState.courses = cleanCached.courses;
                    if (Array.isArray(cleanCached.tasks)) window.appState.tasks = cleanCached.tasks;
                    if (Array.isArray(cleanCached.taskHistory)) window.appState.taskHistory = cleanCached.taskHistory;
                    if (Array.isArray(cleanCached.habits)) window.appState.habits = cleanCached.habits;
                    if (typeof cleanCached.waterIntakeMl === 'number') window.appState.waterIntakeMl = cleanCached.waterIntakeMl;
                } catch(e) {}
            }

            if (!window.appState.user.name || window.appState.user.name === 'Guest' || window.appState.user.name === 'Scholar') {
                const accounts = (typeof getRegisteredAccounts === 'function') ? getRegisteredAccounts() : {};
                const acc = accounts[savedAuthEmail.replace(/[^a-z0-9@._-]/g, '_')];
                if (acc && acc.name) {
                    window.appState.user.name = acc.name;
                    window.appState.user.isCustomName = true;
                } else {
                    const prefix = savedAuthEmail.split('@')[0];
                    window.appState.user.name = prefix.charAt(0).toUpperCase() + prefix.slice(1);
                }
            }
        } else {
            // Guest mode / Local state restoration: PRESERVE guest tasks, habits, and user progress
            const savedRaw = (window.fpSecureStorage && typeof window.fpSecureStorage.getJson === 'function')
                ? window.fpSecureStorage.getJson('focuspulse_launch_state', null)
                : (() => { try { const r = localStorage.getItem('focuspulse_launch_state'); return r ? JSON.parse(r) : null; } catch (e) { return null; } })();
            if (savedRaw && typeof savedRaw === 'object') {
                try {
                    const saved = (typeof window.fpSanitizeUntrustedObjectDeep === 'function')
                        ? window.fpSanitizeUntrustedObjectDeep(savedRaw)
                        : savedRaw;
                    if (saved && typeof saved === 'object') {
                        window.appState = {
                            ...window.appState,
                            ...saved,
                            userType: saved.userType || (saved.hasCompletedOnboarding ? 'guest' : null),
                            hasCompletedOnboarding: Boolean(saved.hasCompletedOnboarding),
                            onboardingStep: saved.onboardingStep || 'welcome',
                            user: {
                                ...(window.appState.user || {}),
                                ...(saved.user || {})
                            }
                        };
                        if (window.appState.user?.avatarDataUrl && typeof window.fpSanitizeImageUrl === 'function') {
                            window.appState.user.avatarDataUrl = window.fpSanitizeImageUrl(window.appState.user.avatarDataUrl);
                        }
                        if (saved.exeCloseToTray === false && !saved.exeCloseToTrayUserSet) {
                            window.appState.exeCloseToTray = true;
                        }
                        if (Array.isArray(saved.courses)) window.appState.courses = saved.courses;
                        if (Array.isArray(saved.tasks)) window.appState.tasks = saved.tasks;
                        if (Array.isArray(saved.taskHistory)) window.appState.taskHistory = saved.taskHistory;
                        if (Array.isArray(saved.habits) && saved.habits.length > 0) window.appState.habits = saved.habits;
                    }
                } catch (err) {}
            }

            const guestName = (localStorage.getItem('focuspulse_guest_profile_name') || localStorage.getItem('focuspulse_guest_name') || '').trim();
            if (guestName) {
                window.appState.user.name = guestName;
                window.appState.user.isCustomName = true;
            }
            const guestAvatar = localStorage.getItem('focuspulse_guest_avatar');
            if (guestAvatar) {
                window.appState.user.avatarDataUrl = guestAvatar;
                const isStoredUpload = localStorage.getItem('focuspulse_avatar_is_uploaded');
                if (isStoredUpload === 'false' || guestAvatar.startsWith('data:image/svg+xml')) {
                    window.appState.user.isUploadedImage = false;
                } else if (isStoredUpload === 'true') {
                    window.appState.user.isUploadedImage = true;
                } else {
                    window.appState.user.isUploadedImage = isUserUploadedAvatar();
                }
            }
        }

        // Evaluate calendar streak continuity before hydration reset
        if (typeof evaluateStreakCalendar === 'function') {
            evaluateStreakCalendar();
        }

        // Check hydration daily reset
        if (typeof checkDailyHydrationReset === 'function') {
            checkDailyHydrationReset();
        }

        window.appState.activeSection = 'home';
    } catch (e) {
        console.error("loadState error:", e);
    }

    if (typeof window.appState.soundEnabled !== 'boolean') window.appState.soundEnabled = true;
    if (typeof window.appState.inAppPopupsEnabled !== 'boolean') window.appState.inAppPopupsEnabled = true;
    if (typeof window.appState.notificationsEnabled !== 'boolean') window.appState.notificationsEnabled = true;
    if (typeof window.appState.waterRemindersEnabled !== 'boolean') window.appState.waterRemindersEnabled = true;
    if (typeof window.appState.studyPlanEnabled !== 'boolean') window.appState.studyPlanEnabled = false;
    if (typeof window.appState.isStudying !== 'boolean') {
        window.appState.isStudying = Boolean(
            window.appState.hasCompletedOnboarding && (
                (Array.isArray(window.appState.courses) && window.appState.courses.length > 0) ||
                window.appState.studyPlanEnabled
            )
        );
    }
    if (!Array.isArray(window.appState.categories)) {
        window.appState.categories = ['Studies', 'Fitness', 'Health', 'Personal', 'Entertainment'];
    } else if (!window.appState.categories.includes('Entertainment')) {
        window.appState.categories.push('Entertainment');
    }
    if (!window.appState.notificationChannels) {
        window.appState.notificationChannels = { pomodoro: true, tasks: true, habits: true, hydration: true };
    }
    if (!window.appState.user) {
        window.appState.user = { name: 'Scholar', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' };
    }
    if (!window.appState.user.role || window.appState.user.role === 'Student') {
        window.appState.user.role = 'Personal';
    }
    if (typeof window.appState.user.avatarDataUrl !== 'string') {
        window.appState.user.avatarDataUrl = '';
    }

    window.appState.installedVersion = 'v1.1.0';
    window.appState.latestVersion = 'v1.1.0';
    window.appState.githubUrl = 'https://github.com/foc-it';
    window.appState.creatorGithubUrl = 'https://github.com/azmee7';
    window.appState.contactEmail = 'info.focit@gmail.com';
    window.appState.githubRepo = 'foc-it/focuspulse';
    if (!window.appState.solidTheme || (!window.appState.hasCompletedOnboarding && window.appState.solidTheme === 'profile' && !window.appState._explicitProfileThemeChosen)) {
        window.appState.solidTheme = 'obsidian';
    } else if (window.appState.solidTheme === 'profile') {
        window.appState._explicitProfileThemeChosen = true;
    }
    if (!window.appState.accentColor) window.appState.accentColor = '#5f5bf6';
    if (!window.appState.customBgColor) window.appState.customBgColor = '#0c0b0b';

    if (!Array.isArray(window.appState.courses)) {
        window.appState.courses = [];
    }
    if (window.appState.courses.length === 0 && window.appState.user && window.appState.user.subjects && window.appState.user.subjects.trim()) {
        const names = window.appState.user.subjects.split(',').map(s => s.trim()).filter(Boolean);
        const palette = ['#5f5bf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6'];
        window.appState.courses = names.map((nm, idx) => ({
            id: 'course-' + (idx + 1),
            name: nm,
            code: nm.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'CR',
            color: palette[idx % palette.length]
        }));
    }
    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');

    sweepCompletedTasksToHistory();

    // Sanitize any phantom sample habit logs if streak is 0 so 7-day history matches real user activity
    if ((!window.appState.streakCount || window.appState.streakCount === 0) && (!window.appState.bestStreak || window.appState.bestStreak === 0)) {
        if (Array.isArray(window.appState.habits)) {
            window.appState.habits.forEach(h => {
                if (h.isDefaultHabit && h.logs) {
                    const todayKey = formatDateKey(new Date());
                    const keys = Object.keys(h.logs);
                    if (keys.length > 0 && !h.logs[todayKey]) {
                        h.logs = {};
                        h.completedToday = false;
                    }
                }
            });
        }
    }
    applyLiquidGlass(window.appState.liquidEffect === true, true);
    applyThemeVariables();
    if (typeof syncExeDesktopBridge === 'function') syncExeDesktopBridge();
    const toggle = document.getElementById('streak-toggle-input');
    if (toggle) toggle.checked = window.appState.showStreak !== false;
    toggleStreakBadgeVisibility(window.appState.showStreak !== false);

    if (window.FocusPulseSyncEngine) {
        const deviceId = window.FocusPulseSyncEngine.getOrCreateDeviceId();
        window.FocusPulseSyncEngine.ensureWorkspaceSyncSchema(window.appState, deviceId);
        window.FocusPulseSyncEngine.recomputeHydrationTotals(window.appState);
    }
    if (typeof window.updateSyncStatusIndicator === 'function') {
        setTimeout(() => window.updateSyncStatusIndicator(), 0);
    }
}

window.fpLastSyncStatusState = { status: 'synced', pendingCount: 0, error: '' };

window.updateSyncStatusIndicator = function updateSyncStatusIndicator(explicitStatus = null, errorMessage = '') {
    try {
        const st = window.appState || {};
        const uid = st.authUid || 'guest';
        const email = st.authEmail || '';
        const eng = window.FocusPulseSyncEngine;
        const devSync = (eng && typeof eng.readDeviceSyncState === 'function')
            ? eng.readDeviceSyncState(uid, email)
            : { pendingOps: [] };
        const pendingCount = Array.isArray(devSync.pendingOps) ? devSync.pendingOps.length : 0;
        const isOnline = (typeof navigator !== 'undefined' && navigator.onLine === false) ? false : true;

        let status = explicitStatus || window.fpLastSyncStatusState.status || 'synced';
        if (!explicitStatus) {
            if (!isOnline) {
                status = 'offline';
            } else if (pendingCount > 0) {
                status = devSync.lastError ? 'failed' : 'pending';
            } else {
                status = 'synced';
            }
        }
        window.fpLastSyncStatusState = {
            status,
            pendingCount,
            error: errorMessage || devSync.lastError || ''
        };

        const pill = document.getElementById('fp-sync-status-pill');
        if (!pill) return;
        pill.className = 'hidden';
        pill.textContent = '';
        pill.setAttribute('aria-hidden', 'true');
    } catch (_) {}
};

window.fpEnqueueSyncOp = function fpEnqueueSyncOp(opSpec) {
    try {
        const eng = window.FocusPulseSyncEngine;
        const st = window.appState;
        if (!eng || !st) return null;
        const uid = st.authUid || (st.userType === 'authenticated' ? '' : 'guest');
        const email = st.authEmail || '';
        const op = eng.enqueueSyncOp(uid, email, opSpec);
        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator(
                (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'pending'
            );
        }
        return op;
    } catch (e) {
        console.warn('fpEnqueueSyncOp failed:', e);
        return null;
    }
};

window.fpRecordBatchMutations = function fpRecordBatchMutations(specs) {
    try {
        if (!Array.isArray(specs) || specs.length === 0) return [];
        const eng = window.FocusPulseSyncEngine;
        const st = window.appState;
        if (!eng || !st) return [];
        const deviceId = eng.getOrCreateDeviceId();
        const now = Date.now();
        eng.ensureWorkspaceSyncSchema(st, deviceId);
        const uid = st.authUid || (st.userType === 'authenticated' ? '' : 'guest');
        const email = st.authEmail || '';
        const revBase = Number(st.syncMeta && st.syncMeta.serverRev) || 0;
        const opSpecs = specs.filter(s => s && typeof s === 'object').map(s => {
            const payload = s.payload;
            if (payload && typeof payload === 'object') {
                payload.updatedAt = now;
                payload.lastModifiedDeviceId = deviceId;
                if (!payload.createdAt) payload.createdAt = now;
            }
            return {
                kind: s.kind,
                recordId: s.recordId != null ? String(s.recordId) : '',
                dateKey: s.dateKey || null,
                payload: payload !== undefined ? payload : null,
                deleted: Boolean(s.deleted),
                updatedAt: now,
                revBase
            };
        });
        const ops = (typeof eng.enqueueSyncOpsBatch === 'function')
            ? eng.enqueueSyncOpsBatch(uid, email, opSpecs)
            : opSpecs.map(spec => eng.enqueueSyncOp(uid, email, spec));
        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator(
                (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'pending'
            );
        }
        return ops;
    } catch (e) {
        console.warn('fpRecordBatchMutations error:', e);
        return [];
    }
};

window.fpRecordMutation = function fpRecordMutation(kind, recordId, dateKey = null, payload = null, deleted = false) {
    try {
        const eng = window.FocusPulseSyncEngine;
        const st = window.appState;
        if (!eng || !st) return null;
        const deviceId = eng.getOrCreateDeviceId();
        let now = Date.now();
        eng.ensureWorkspaceSyncSchema(st, deviceId);
        if (kind === 'prefs_update' && recordId) {
            if (!st.prefMeta || typeof st.prefMeta !== 'object') st.prefMeta = {};
            const metaKey = `${String(recordId)}UpdatedAt`;
            now = Math.max(now, Number(st.prefMeta[metaKey] || 0) + 1, Number(st.updatedAt || 0) + 1);
            st.prefMeta[metaKey] = now;
        }
        if (payload && typeof payload === 'object') {
            payload.updatedAt = now;
            payload.lastModifiedDeviceId = deviceId;
            if (!payload.createdAt) payload.createdAt = now;
        }
        return window.fpEnqueueSyncOp({
            kind,
            recordId: recordId != null ? String(recordId) : '',
            dateKey: dateKey || null,
            payload,
            deleted: Boolean(deleted),
            updatedAt: now,
            revBase: Number(st.syncMeta && st.syncMeta.serverRev) || 0
        });
    } catch (e) {
        console.warn('fpRecordMutation error:', e);
        return null;
    }
};

function notifyHabitTaskWaterActivity(activityType = "User Activity", customDelayMs = null) {
    // Mark state updated and restart trailing idle cloud sync timer (default 3s, 2s for Drink+).
    // Daily App Streak tracks App Logged-In days only (not habit/task/water clicks).
    if (typeof saveState === 'function') {
        saveState(false, false, customDelayMs);
    }
}
window.notifyHabitTaskWaterActivity = notifyHabitTaskWaterActivity;

let fpCloudIdleSyncTimer = null;

function saveState(immediateCloudSync = false, preserveTimestamp = false, customDelayMs = null) {
    if (!preserveTimestamp) {
        window.appState.updatedAt = Date.now();
        if (window.appState.userType === 'authenticated' && typeof window.invalidateZenithIdentityCache === 'function') {
            window.invalidateZenithIdentityCache();
        }
    } else if (!window.appState.updatedAt) {
        window.appState.updatedAt = Date.now();
    }
    try {
        if (window.appState.user) {
            const isAuthedAcc = window.appState.userType === 'authenticated';
            const cleanNm = (window.appState.user.name || '').trim();
            if (cleanNm && cleanNm !== 'Guest' && cleanNm !== 'Student Scholar' && cleanNm !== 'Scholar') {
                window.appState.user.isCustomName = true;
                if (!isAuthedAcc) {
                    localStorage.setItem('focuspulse_guest_name', cleanNm);
                    localStorage.setItem('focuspulse_guest_profile_name', cleanNm);
                } else if (window.appState.authEmail) {
                    const eKey = window.appState.authEmail.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
                    localStorage.setItem(`focuspulse_custom_name_${eKey}`, cleanNm);
                }
            }
            if (!isAuthedAcc && window.appState.user.avatarDataUrl) {
                localStorage.setItem('focuspulse_guest_avatar', window.appState.user.avatarDataUrl);
            }
            if (window.appState.userType || window.appState.user.isCustomName) {
                if (window.fpSecureStorage?.setJson) window.fpSecureStorage.setJson('focuspulse_custom_user', window.appState.user);
                else localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));
            }
        }
        if (window.fpSecureStorage?.setJson) window.fpSecureStorage.setJson('focuspulse_launch_state', window.appState);
        else localStorage.setItem('focuspulse_launch_state', JSON.stringify(window.appState));
        const obKey = window.appState.authUid ? `focuspulse_onboarding_${window.appState.authUid}` : 'focuspulse_onboarding_local';
        localStorage.setItem(obKey, JSON.stringify({
            hasCompletedOnboarding: Boolean(window.appState.hasCompletedOnboarding),
            onboardingStep: window.appState.onboardingStep || 'welcome',
            userType: window.appState.userType || null,
            updatedAt: window.appState.updatedAt
        }));

        if (window.appState.userType === 'authenticated' && window.appState.authEmail) {
            const emailKey = window.appState.authEmail.trim().toLowerCase();
            if (window.fpSecureStorage?.setJson) window.fpSecureStorage.setJson(`focuspulse_account_cache_${emailKey}`, window.appState);
            else localStorage.setItem(`focuspulse_account_cache_${emailKey}`, JSON.stringify(window.appState));
        }
        if (window.appState.userType === 'authenticated' && window.appState.authUid) {
            if (window.fpSecureStorage?.setJson) window.fpSecureStorage.setJson(`focuspulse_account_uid_${window.appState.authUid}`, window.appState);
            else localStorage.setItem(`focuspulse_account_uid_${window.appState.authUid}`, JSON.stringify(window.appState));
        }

        // State saved successfully
        if (typeof window.syncNativeBackgroundReminders === 'function') {
            window.syncNativeBackgroundReminders();
        }
    } catch (e) {}

    if (!preserveTimestamp) {
        if (window.syncTimeout) clearTimeout(window.syncTimeout);
        if (fpCloudIdleSyncTimer) clearTimeout(fpCloudIdleSyncTimer);
        const triggerSync = () => {
            if (!window.appState || window.appState.userType !== 'authenticated') return;
            if (typeof window.performSilentSync === 'function') {
                window.performSilentSync(Boolean(immediateCloudSync), { reason: immediateCloudSync ? 'immediate_mutation' : 'idle_debounce' });
            } else if (typeof window.firebaseSyncToCloud === 'function') {
                window.firebaseSyncToCloud(window.appState);
            }
        };
        if (immediateCloudSync) {
            fpCloudIdleSyncTimer = null;
            triggerSync();
        } else {
            const debounceMs = (typeof customDelayMs === 'number' && customDelayMs >= 0) ? customDelayMs : 1200;
            // Trailing idle debounce: waits until changes pause (1.2s default) before syncing alongside 5s live interval
            fpCloudIdleSyncTimer = setTimeout(() => {
                fpCloudIdleSyncTimer = null;
                triggerSync();
            }, debounceMs);
            window.syncTimeout = fpCloudIdleSyncTimer;
        }
        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator();
        }
    }
}

// =========================================================================
// CUSTOM THEMED UI SELECT DROPDOWN ENGINE (Replaces Native OS Select Popups)
// =========================================================================
(function initFocusPulseCustomSelectSystem() {
    if (typeof document === 'undefined') return;
    let activeMenu = null;
    let activeSelect = null;

    function closeMenu() {
        if (activeMenu) {
            activeMenu.remove();
            activeMenu = null;
        }
        if (activeSelect && activeSelect._fpWrap) {
            const btn = activeSelect._fpWrap.querySelector('.fp-ui-select-trigger');
            if (btn) btn.setAttribute('aria-expanded', 'false');
        }
        activeSelect = null;
    }

    function syncTriggerLabel(sel) {
        if (!sel || !sel._fpWrap) return;
        const lbl = sel._fpWrap.querySelector('.fp-ui-select-label');
        if (!lbl) return;
        const opt = sel.options && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
        lbl.textContent = opt ? opt.textContent : (sel.value || 'Select...');
    }

    function openMenuForSelect(sel, triggerBtn) {
        if (activeSelect === sel && activeMenu) {
            closeMenu();
            return;
        }
        closeMenu();
        const rect = triggerBtn.getBoundingClientRect();
        const menu = document.createElement('div');
        menu.className = 'fp-ui-select-menu';
        menu.setAttribute('role', 'listbox');
        const opts = Array.from(sel.options || []);
        menu.innerHTML = opts.map((opt, idx) => {
            const selected = idx === sel.selectedIndex;
            return `
                <button type="button" role="option" aria-selected="${selected ? 'true' : 'false'}"
                    data-fp-opt-idx="${idx}"
                    class="fp-ui-select-opt ${selected ? 'selected' : ''}">
                    <span class="truncate">${typeof escapeHtml === 'function' ? escapeHtml(opt.textContent) : opt.textContent}</span>
                    ${selected ? '<i class="fa-solid fa-check text-[10px] shrink-0" style="color:var(--v-accent)"></i>' : ''}
                </button>
            `;
        }).join('');

        menu.addEventListener('click', (e) => {
            const optBtn = e.target.closest('[data-fp-opt-idx]');
            if (!optBtn) return;
            e.stopPropagation();
            const idx = parseInt(optBtn.getAttribute('data-fp-opt-idx'), 10);
            if (!isNaN(idx) && sel.options[idx]) {
                sel.selectedIndex = idx;
                sel.value = sel.options[idx].value;
                syncTriggerLabel(sel);
                sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
            closeMenu();
        });

        document.body.appendChild(menu);
        const menuWidth = Math.max(rect.width, 160);
        const menuRect = menu.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom - 10;
        const top = (spaceBelow >= Math.min(menuRect.height, 180) || rect.top < 160)
            ? Math.min(window.innerHeight - menuRect.height - 8, rect.bottom + 6)
            : Math.max(8, rect.top - menuRect.height - 6);
        const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.left));
        menu.style.top = `${Math.round(top)}px`;
        menu.style.left = `${Math.round(left)}px`;
        menu.style.minWidth = `${Math.round(menuWidth)}px`;
        menu.style.maxWidth = `${Math.min(340, window.innerWidth - 16)}px`;

        triggerBtn.setAttribute('aria-expanded', 'true');
        activeMenu = menu;
        activeSelect = sel;
    }

    const DEDICATED_ICON_SELECT_IDS = new Set(['inline-task-cat', 'manage-cat-select', 'new-habit-category-input']);

    function enhanceOneSelect(sel) {
        if (!sel || sel.tagName !== 'SELECT' || sel.dataset.fpCustomSelectReady === '1') return;
        if (DEDICATED_ICON_SELECT_IDS.has(sel.id)) return;
        if (sel.classList.contains('fp-select-native-hidden') || sel.closest('.fp-custom-select-wrapper')) return;
        sel.dataset.fpCustomSelectReady = '1';

        const wrap = document.createElement('div');
        const selCls = sel.className || '';
        const isFullWidth = /\bw-full\b/.test(selCls);
        wrap.className = `fp-ui-select-wrap ${isFullWidth ? 'w-full' : ''}`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'fp-ui-select-trigger';
        btn.setAttribute('aria-haspopup', 'listbox');
        btn.setAttribute('aria-expanded', 'false');
        btn.innerHTML = `<span class="fp-ui-select-label truncate"></span><i class="fa-solid fa-chevron-down text-[10px] opacity-70 shrink-0 ml-2"></i>`;

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (sel.disabled) return;
            openMenuForSelect(sel, btn);
        });

        sel.style.position = 'absolute';
        sel.style.opacity = '0';
        sel.style.pointerEvents = 'none';
        sel.style.width = '1px';
        sel.style.height = '1px';
        sel.style.margin = '0';
        sel.style.padding = '0';
        sel.tabIndex = -1;

        sel.parentNode.insertBefore(wrap, sel);
        wrap.appendChild(sel);
        wrap.appendChild(btn);
        sel._fpWrap = wrap;

        syncTriggerLabel(sel);
        sel.addEventListener('change', () => syncTriggerLabel(sel));

        const optObserver = new MutationObserver(() => syncTriggerLabel(sel));
        optObserver.observe(sel, { childList: true, subtree: true, attributes: true });

        try {
            const proto = HTMLSelectElement.prototype;
            const valDesc = Object.getOwnPropertyDescriptor(proto, 'value');
            if (valDesc && valDesc.set && valDesc.get && !sel._fpValueHooked) {
                sel._fpValueHooked = true;
                Object.defineProperty(sel, 'value', {
                    configurable: true,
                    get() { return valDesc.get.call(this); },
                    set(v) {
                        valDesc.set.call(this, v);
                        syncTriggerLabel(this);
                    }
                });
            }
        } catch (e) {}
    }

    function stepNumberInput(inp, dir) {
        if (!inp || inp.disabled || inp.readOnly) return;
        const stepAttr = parseFloat(inp.step);
        const step = (!isNaN(stepAttr) && stepAttr > 0) ? stepAttr : 1;
        const minAttr = inp.min !== '' ? parseFloat(inp.min) : -Infinity;
        const maxAttr = inp.max !== '' ? parseFloat(inp.max) : Infinity;
        const cur = parseFloat(inp.value);
        const baseVal = isNaN(cur) ? (!isNaN(minAttr) && minAttr > -Infinity ? minAttr : 0) : cur;
        let next = baseVal + (dir * step);
        if (next < minAttr) next = minAttr;
        if (next > maxAttr) next = maxAttr;
        inp.value = String(Math.round(next * 1000) / 1000);
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
    }

    function enhanceOneNumberInput(inp) {
        if (!inp || inp.tagName !== 'INPUT' || inp.type !== 'number' || inp.dataset.fpCustomNumReady === '1') return;
        if (inp.closest('.fp-num-wrap')) return;
        inp.dataset.fpCustomNumReady = '1';

        const wrap = document.createElement('div');
        wrap.className = 'fp-num-wrap';
        if (inp.parentNode) {
            inp.parentNode.insertBefore(wrap, inp);
            wrap.appendChild(inp);
        }

        const stepper = document.createElement('div');
        stepper.className = 'fp-num-stepper';

        const upBtn = document.createElement('button');
        upBtn.type = 'button';
        upBtn.className = 'fp-num-step-btn';
        upBtn.tabIndex = -1;
        upBtn.setAttribute('aria-label', 'Increase value');
        upBtn.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
        upBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); stepNumberInput(inp, 1); });

        const downBtn = document.createElement('button');
        downBtn.type = 'button';
        downBtn.className = 'fp-num-step-btn';
        downBtn.tabIndex = -1;
        downBtn.setAttribute('aria-label', 'Decrease value');
        downBtn.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
        downBtn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); stepNumberInput(inp, -1); });

        stepper.appendChild(upBtn);
        stepper.appendChild(downBtn);
        wrap.appendChild(stepper);
    }

    window.fpEnhanceAllSelects = function(root = document) {
        try {
            const list = (root || document).querySelectorAll('select');
            list.forEach(enhanceOneSelect);
            const nums = (root || document).querySelectorAll('input[type="number"]');
            nums.forEach(enhanceOneNumberInput);
        } catch (e) {}
    };

    window.fpEnhanceAllNumberInputs = function(root = document) {
        try {
            const nums = (root || document).querySelectorAll('input[type="number"]');
            nums.forEach(enhanceOneNumberInput);
        } catch (e) {}
    };

    document.addEventListener('click', (e) => {
        if (activeMenu && !activeMenu.contains(e.target) && (!activeSelect?._fpWrap || !activeSelect._fpWrap.contains(e.target))) {
            closeMenu();
        }
    });
    window.addEventListener('scroll', () => closeMenu(), true);
    window.addEventListener('resize', () => closeMenu());

    const domObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
            if (m.addedNodes && m.addedNodes.length) {
                for (const node of m.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.tagName === 'SELECT') enhanceOneSelect(node);
                    else if (node.tagName === 'INPUT' && node.type === 'number') enhanceOneNumberInput(node);
                    else if (node.querySelectorAll) {
                        const nested = node.querySelectorAll('select');
                        if (nested.length) nested.forEach(enhanceOneSelect);
                        const nestedNums = node.querySelectorAll('input[type="number"]');
                        if (nestedNums.length) nestedNums.forEach(enhanceOneNumberInput);
                    }
                }
            }
        }
    });
    if (document.body) {
        domObserver.observe(document.body, { childList: true, subtree: true });
        window.fpEnhanceAllSelects(document);
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            if (document.body) domObserver.observe(document.body, { childList: true, subtree: true });
            window.fpEnhanceAllSelects(document);
        });
    }
})();

function exportData() {
    const exportClone = (typeof window.fpSanitizeUntrustedObjectDeep === 'function')
        ? window.fpSanitizeUntrustedObjectDeep(window.appState)
        : { ...window.appState };
    if (exportClone && typeof exportClone === 'object') {
        delete exportClone.geminiApiKey;
    }
    const dataStr = JSON.stringify(exportClone, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FocusPulse_Backup_${formatDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    if (typeof showNotification === 'function') {
        showNotification("Backup Exported", "Your FocusPulse data has been downloaded as JSON.", "success");
    }
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (typeof file.size === 'number' && file.size > 16 * 1024 * 1024) {
        if (typeof showNotification === 'function') {
            showNotification("Import Error", "Backup file exceeds 16 MB limit.", "warning");
        }
        event.target.value = '';
        return;
    }
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const rawImported = JSON.parse(e.target.result);
            if (!rawImported || typeof rawImported !== 'object' || Array.isArray(rawImported)) {
                throw new Error('Invalid backup object');
            }
            const imported = window.fpSanitizeUntrustedObjectDeep(rawImported);
            // Prevent backup files from spoofing authenticated identity/session binding
            const preservedAuth = {
                userType: window.appState.userType,
                authUid: window.appState.authUid,
                authEmail: window.appState.authEmail,
                lastLoginMethod: window.appState.lastLoginMethod
            };
            delete imported.userType;
            delete imported.authUid;
            delete imported.authEmail;
            delete imported.lastLoginMethod;

            const mergedUser = window.fpSanitizeUntrustedObjectDeep({
                ...(window.appState.user || {}),
                ...((imported.user && typeof imported.user === 'object' && !Array.isArray(imported.user)) ? imported.user : {})
            });
            if (mergedUser.avatarDataUrl) {
                mergedUser.avatarDataUrl = window.fpSanitizeImageUrl(mergedUser.avatarDataUrl);
            }
            if (Array.isArray(mergedUser.recentUploadedAvatars)) {
                mergedUser.recentUploadedAvatars = mergedUser.recentUploadedAvatars
                    .map(u => window.fpSanitizeImageUrl(u))
                    .filter(Boolean)
                    .slice(0, 6);
            }

            window.appState = {
                ...window.appState,
                ...imported,
                ...preservedAuth,
                user: mergedUser
            };
            if (!Array.isArray(window.appState.courses)) {
                window.appState.courses = [];
            }
            window.appState.user.subjects = window.appState.courses.map(c => c && c.name ? String(c.name) : '').filter(Boolean).join(', ');

            sweepCompletedTasksToHistory();

    // Sanitize any phantom sample habit logs if streak is 0 so 7-day history matches real user activity
    if ((!window.appState.streakCount || window.appState.streakCount === 0) && (!window.appState.bestStreak || window.appState.bestStreak === 0)) {
        if (Array.isArray(window.appState.habits)) {
            window.appState.habits.forEach(h => {
                if (h.isDefaultHabit && h.logs) {
                    const todayKey = formatDateKey(new Date());
                    const keys = Object.keys(h.logs);
                    if (keys.length > 0 && !h.logs[todayKey]) {
                        h.logs = {};
                        h.completedToday = false;
                    }
                }
            });
        }
    }
            saveState(true);
            applyLiquidGlass(window.appState.liquidEffect === true, true);
            applyThemeVariables();
            if (typeof window.updateUI === 'function') window.updateUI();
            if (typeof showNotification === 'function') {
                showNotification("Data Restored", "Your backup file was imported and synced!", "success");
            }
        } catch (err) {
            if (typeof showNotification === 'function') {
                showNotification("Import Error", "The selected backup file could not be parsed.", "warning");
            }
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function hexToNormalizedRgb(hex) {
    let cleaned = (hex || '#5f5bf6').replace('#', '').trim();
    if (cleaned.length === 3) cleaned = cleaned.split('').map(c => c + c).join('');
    if (cleaned.length !== 6) return [0.373, 0.357, 0.965];
    const r = parseInt(cleaned.substring(0, 2), 16) / 255;
    const g = parseInt(cleaned.substring(2, 4), 16) / 255;
    const b = parseInt(cleaned.substring(4, 6), 16) / 255;
    if (isNaN(r) || isNaN(g) || isNaN(b)) return [0.373, 0.357, 0.965];
    return [Number(r.toFixed(3)), Number(g.toFixed(3)), Number(b.toFixed(3))];
}

function updateDynamicLogoAccent(accentHex, accentFgHex) {
    const [ar, ag, ab] = hexToNormalizedRgb(accentHex || '#5f5bf6');
    const [fr, fg, fb] = hexToNormalizedRgb(accentFgHex || '#ffffff');
    let mode = (window.appState && window.appState.logoColorMode) ? window.appState.logoColorMode : 'badge';
    if (mode !== 'badge' && mode !== 'icon-tint') {
        mode = 'badge';
        if (window.appState) window.appState.logoColorMode = 'badge';
    }

    const funcR = document.getElementById('fp-logo-func-r');
    const funcG = document.getElementById('fp-logo-func-g');
    const funcB = document.getElementById('fp-logo-func-b');

    if (funcR && funcG && funcB) {
        if (mode === 'icon-tint') {
            funcR.setAttribute('tableValues', `${ar} ${ar} ${ar}`);
            funcG.setAttribute('tableValues', `${ag} ${ag} ${ag}`);
            funcB.setAttribute('tableValues', `${ab} ${ab} ${ab}`);
        } else {
            funcR.setAttribute('tableValues', `${ar} ${ar} ${fr}`);
            funcG.setAttribute('tableValues', `${ag} ${ag} ${fg}`);
            funcB.setAttribute('tableValues', `${ab} ${ab} ${fb}`);
        }
    }

    document.documentElement.setAttribute('data-icon-mode', mode);
    document.querySelectorAll('.fp-logo-box').forEach(box => {
        box.setAttribute('data-logo-mode', mode);
    });

    const label = document.getElementById('logo-color-mode-label');
    if (label) {
        label.innerText = mode === 'badge' ? 'Mode: Accent Badge' : 'Mode: Accent Icon';
    }
}

function cycleLogoColorMode() {
    if (!window.appState) return;
    const current = window.appState.logoColorMode || 'badge';
    const next = current === 'badge' ? 'icon-tint' : 'badge';
    window.appState.logoColorMode = next;

    updateDynamicLogoAccent(window.appState.accentColor || '#5f5bf6', '#ffffff');
    if (typeof saveState === 'function') saveState();
    if (typeof showNotification === 'function') {
        showNotification("Logo Style Updated", next === 'badge' ? "Accent Badge Mode Active" : "Accent Icon Mode Active", "info");
    }
}
window.cycleLogoColorMode = cycleLogoColorMode;

function syncExeDesktopBridge() {
    if (!window.appState) return;
    const runAtStartup = Boolean(window.appState.exeRunAtStartup);
    const closeToTray = window.appState.exeCloseToTray !== false;
    try {
        if (window.focusPulseDesktop && typeof window.focusPulseDesktop.syncExeSettings === 'function') {
            window.focusPulseDesktop.syncExeSettings({
                runAtStartup,
                closeToTray
            });
        }
        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            window.__TAURI__.core.invoke('sync_exe_settings', { runAtStartup, closeToTray }).catch(() => {});
        }
    } catch (e) {}
}

function checkDailyHydrationReset() {
    if (!window.appState) return false;
    const todayKey = formatDateKey(new Date());
    const prevKey = window.appState.lastWaterDateKey;
    if (prevKey && prevKey !== todayKey) {
        const prevMl = Number(window.appState.waterIntakeMl || 0);
        if (!window.appState.waterHistoryByDate || typeof window.appState.waterHistoryByDate !== 'object') {
            window.appState.waterHistoryByDate = {};
        }
        if (prevMl > 0) {
            window.appState.waterHistoryByDate[prevKey] = Math.max(Number(window.appState.waterHistoryByDate[prevKey] || 0), prevMl);
        }
        window.appState.waterIntakeMl = 0;
        window.appState.lastWaterDateKey = todayKey;
        if (window.FocusPulseSyncEngine && typeof window.FocusPulseSyncEngine.recomputeHydrationTotals === 'function') {
            window.FocusPulseSyncEngine.recomputeHydrationTotals(window.appState, todayKey);
        }
        if (typeof saveState === 'function') saveState(false, !window.appState.userType);
        if (typeof renderHydrationSection === 'function') renderHydrationSection();
        if (typeof renderDashboardNextHabitCard === 'function') renderDashboardNextHabitCard(false);
        if (typeof window.renderDashboardYearlyHeatmap === 'function') window.renderDashboardYearlyHeatmap();
        return true;
    }
    if (!prevKey) {
        window.appState.lastWaterDateKey = todayKey;
    }
    return false;
}
window.checkDailyHydrationReset = checkDailyHydrationReset;

if (typeof window !== 'undefined' && !window._fpDailyWaterWatcherAttached) {
    window._fpDailyWaterWatcherAttached = true;
    const runMidnightCheck = () => {
        if (checkDailyHydrationReset() && typeof window.updateUI === 'function') {
            window.updateUI();
        }
    };
    setInterval(runMidnightCheck, 30000);
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') runMidnightCheck();
        });
    }
    window.addEventListener('focus', runMidnightCheck);
}
