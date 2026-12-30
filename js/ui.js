// ==========================================
// FocusPulse - UI, Theme, Dashboard 5s Next-Up Sliders & Task History Controller (ui.js)
// ==========================================

const motivationalQuotes = [
    "Focus is a muscle. The more you practice eliminating distractions, the easier deep work becomes.",
    "Success is the sum of small efforts, repeated day in and day out.",
    "Don't watch the clock; do what it does. Keep going.",
    "The secret of getting ahead is getting started.",
    "Deep work is the superpower of the 21st century.",
    "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
    "Action is the foundational key to all success.",
    "Discipline is choosing between what you want now and what you want most.",
    "Small disciplines repeated with consistency every day lead to great achievements gained slowly over time.",
    "You don't have to be great to start, but you have to start to be great.",
    "Amateurs sit and wait for inspiration; the rest of us just get up and go to work.",
    "Energy flows where attention goes.",
    "One hour of deep focus creates more value than eight hours of scattered distraction.",
    "Start where you are. Use what you have. Do what you can.",
    "Your future is created by what you do today, not tomorrow.",
    "It always seems impossible until it's done.",
    "The best way to predict the future is to create it.",
    "Mastery is not about perfection. It is about a relentless pursuit of improvement.",
    "The only limit to our realization of tomorrow will be our doubts of today.",
    "Continuous improvement is better than delayed perfection.",
    "Do not wait to strike till the iron is hot; make it hot by striking.",
    "Productivity is never an accident. It is always the result of a commitment to excellence, intelligent planning, and focused effort.",
    "A year from now you may wish you had started today.",
    "Simplicity boils down to two steps: identify the essential, eliminate the rest.",
    "Courage starts with showing up and doing the work.",
    "The way to get started is to quit talking and begin doing.",
    "Difficult roads often lead to beautiful destinations.",
    "Motivation is what gets you started. Habit is what keeps you going.",
    "Progress, not perfection, is the goal of every single session.",
    "An investment in knowledge pays the best interest.",
    "You will never change your life until you change something you do daily.",
    "If you are not willing to risk the usual, you will have to settle for the ordinary.",
    "Great acts are made up of small deeds.",
    "What we fear doing most is usually what we most need to do.",
    "Focus on being productive instead of busy.",
    "The mind is everything. What you think, you become.",
    "Believe you can and you're halfway there.",
    "Consistency is what transforms average into excellence.",
    "There are no shortcuts to any place worth going.",
    "Do what you can, with what you have, where you are.",
    "Fall seven times, stand up eight.",
    "Either you run the day, or the day runs you.",
    "Success doesn't come from what you do occasionally; it comes from what you do consistently.",
    "Every strike brings me closer to the next home run.",
    "The key is not to prioritize what's on your schedule, but to schedule your priorities.",
    "Your habits will determine your future. Build habits that make you proud.",
    "Clarity precedes mastery. Define your goal, lock in your focus, and execute.",
    "Doubt kills more dreams than failure ever will.",
    "Discomfort is the price of admission to a meaningful life.",
    "The master has failed more times than the beginner has even tried.",
    "When you feel like quitting, remember why you started.",
    "Quiet the noise. Protect your focus. Win the day.",
    "One productive pomodoro session can shift the momentum of your entire day.",
    "Dream big, start small, act now.",
    "Great things are not done by impulse, but by a series of small things brought together.",
    "Be stronger than your excuses."
];

// 8 Distinct VisionOS Course Badge Colors (Indigo, Emerald, Amber, Crimson, Cyan, Purple, Pink, Teal)
const COURSE_BADGE_COLORS = [
    '#5f5bf6', // 1. Indigo
    '#10b981', // 2. Emerald
    '#f59e0b', // 3. Amber
    '#ef4444', // 4. Crimson
    '#06b6d4', // 5. Cyan
    '#8b5cf6', // 6. Purple
    '#ec4899', // 7. Pink
    '#14b8a6'  // 8. Teal
];
window.COURSE_BADGE_COLORS = COURSE_BADGE_COLORS;

let currentTaskFilter = 'all';
let currentTaskCourseFilter = 'all';
let currentTaskCategoryFilter = 'all';
let selectedInlineTaskCourse = '';
let editingCourseId = null;
let selectedCourseFormColor = '#5f5bf6';
let currentTaskSearch = '';
let editingTaskId = null;
let editingScheduleId = null;
let isWorkspaceOpen = false;
let isTaskHistoryOpen = false;
let activeMainTab = 'home';
let navHistoryStack = ['home'];
let navForwardStack = [];
let activeSettingsTab = 'appearance';
let settingsSearchQuery = '';

// Dashboard 5-Second Auto-Sliders State (Next Task & Next Habit)
let nextTaskSlideIndex = 0;
let nextHabitSlideIndex = 0;
let dashboardSliderInterval = null;
let highlightedTaskIdFromDashboard = null;
let highlightedHabitIdFromDashboard = null;

const SECTION_IDS = ['home', 'tasks', 'habits', 'plans', 'ai', 'account', 'settings'];
const SECTION_ORDER = ['home', 'tasks', 'habits', 'plans', 'ai', 'account', 'achievements', 'settings'];
const SECTION_LABELS = {
    home: 'Home',
    tasks: 'Tasks Feed',
    habits: 'Habit Flow',
    plans: 'Plans & Hydration',
    ai: 'Zenith AI Coach',
    account: 'Account & Stats',
    achievements: 'Achievements',
    settings: 'Settings',
    all: 'All-in-One Overview'
};

// =========================================================================
// WEB DASHBOARD CLEAN SECTION ROUTING (/Dashboard/Focus/, /Tasks/, /Study/, /Timer/, /AI/, /Habits/...)
// =========================================================================
const WEB_SECTION_ROUTE_TABLE = {
    focus: { viewName: 'home', canonical: 'Focus', subSelector: '' },
    home: { viewName: 'home', canonical: 'Focus', subSelector: '' },
    tasks: { viewName: 'tasks', canonical: 'Tasks', subSelector: '' },
    habits: { viewName: 'habits', canonical: 'Habits', subSelector: '' },
    study: { viewName: 'plans', canonical: 'Study', subSelector: '#section-schedule' },
    plans: { viewName: 'plans', canonical: 'Study', subSelector: '#section-schedule' },
    timer: { viewName: 'plans', canonical: 'Timer', subSelector: '#section-pomodoro' },
    hydration: { viewName: 'plans', canonical: 'Hydration', subSelector: '#section-hydration' },
    ai: { viewName: 'ai', canonical: 'AI', subSelector: '' },
    zenith: { viewName: 'ai', canonical: 'AI', subSelector: '' },
    coach: { viewName: 'ai', canonical: 'AI', subSelector: '' },
    account: { viewName: 'account', canonical: 'Account', subSelector: '' },
    profile: { viewName: 'account', canonical: 'Account', subSelector: '' },
    achievements: { viewName: 'achievements', canonical: 'Achievements', subSelector: '' },
    settings: { viewName: 'settings', canonical: 'Settings', subSelector: '' }
};
const CANONICAL_SEGMENT_BY_VIEW = {
    home: 'Focus',
    tasks: 'Tasks',
    habits: 'Habits',
    plans: 'Study',
    ai: 'AI',
    account: 'Account',
    achievements: 'Achievements',
    settings: 'Settings'
};
const INITIAL_CAPTURED_PATH = (typeof window !== 'undefined' && window.location) ? window.location.pathname : '';

function isWebDashboardRoutingActive() {
    if (typeof window === 'undefined' || !window.location) return false;
    if (window.AndroidBridge || window.__TAURI__ || window.__TAURI_INTERNALS__) return false;
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return false;
    return /\/dashboard(?:\/|$)/i.test(window.location.pathname || '');
}

function getWebDashboardBasePath(pathnameStr) {
    const p = String(pathnameStr || (typeof window !== 'undefined' ? window.location.pathname : '') || '');
    const m = /^(.*\/dashboard)(?:\/.*)?$/i.exec(p);
    return m ? m[1] : '';
}

function resolveWebDashboardTargetFromPath(pathnameStr) {
    const p = String(pathnameStr || '');
    const m = /\/dashboard\/([^/?#]+)/i.exec(p);
    if (!m) return { viewName: 'home', canonical: 'Focus', subSelector: '' };
    const slug = decodeURIComponent(m[1]).trim().toLowerCase();
    return WEB_SECTION_ROUTE_TABLE[slug] || { viewName: 'home', canonical: 'Focus', subSelector: '' };
}

window.resolveInitialWebDashboardTarget = function() {
    if (!isWebDashboardRoutingActive()) {
        return { viewName: 'home', canonical: 'Focus', subSelector: '' };
    }
    return resolveWebDashboardTargetFromPath(INITIAL_CAPTURED_PATH || window.location.pathname);
};

function syncWebDashboardUrl(viewName, canonicalOverride = '', pushHistory = true) {
    if (!isWebDashboardRoutingActive() || !window.history) return;
    const base = getWebDashboardBasePath(window.location.pathname);
    if (!base) return;
    const seg = canonicalOverride || CANONICAL_SEGMENT_BY_VIEW[viewName] || 'Focus';
    const nextPath = `${base}/${seg}/`;
    if (window.location.pathname === nextPath) return;
    const stateObj = { fpView: viewName, fpSegment: seg };
    try {
        if (pushHistory) {
            window.history.pushState(stateObj, '', nextPath);
        } else {
            window.history.replaceState(stateObj, '', nextPath);
        }
    } catch (_) {}
}

if (typeof window !== 'undefined' && !window._fpWebPopstateBound) {
    window._fpWebPopstateBound = true;
    window.addEventListener('popstate', () => {
        if (!isWebDashboardRoutingActive()) return;
        const target = resolveWebDashboardTargetFromPath(window.location.pathname);
        if (typeof switchAppView === 'function') {
            switchAppView(target.viewName, false, true, target.canonical);
            if (target.subSelector) {
                setTimeout(() => {
                    document.querySelector(target.subSelector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 120);
            }
        }
    });
}

function switchAppView(viewName, pushHistory = true, force = false, subRouteHint = '') {
    if (typeof checkDailyHydrationReset === 'function') {
        checkDailyHydrationReset();
    }
    // Auth Guard: Authenticated users or guest users who completed onboarding
    if (window.appState && window.appState.userType !== 'authenticated' && window.appState.userType !== 'guest' && !window.appState.hasCompletedOnboarding) {
        if (typeof openOnboardingAuthScreen === 'function') {
            openOnboardingAuthScreen('welcome');
        }
        return;
    }
    if (viewName === 'focus') viewName = 'tasks';
    if (viewName === 'profile') viewName = 'account';
    if (viewName === 'water' || viewName === 'hydration') viewName = 'plans';

    const getAppSectionElement = (v) => {
        if (v === 'home') return document.getElementById('view-section-home');
        if (v === 'tasks') return document.getElementById('view-section-tasks');
        if (v === 'habits') return document.getElementById('section-habits');
        if (v === 'plans') return document.getElementById('bottom-modules-section');
        if (v === 'ai') return document.getElementById('view-section-ai');
        if (v === 'account') return document.getElementById('view-section-account');
        if (v === 'achievements') return document.getElementById('view-section-achievements');
        if (v === 'settings') return document.getElementById('view-section-settings');
        return document.getElementById(`view-section-${v}`) || document.getElementById(`section-${v}`);
    };

    // 1. Debounce rapid duplicate invocations (prevents APK double loading on touch + click)
    const now = Date.now();
    if (!force && window._lastSwitchAppViewTime && (now - window._lastSwitchAppViewTime < 450) && window._lastSwitchAppViewTarget === viewName) {
        return;
    }
    if (typeof window.fpHideHeatmapDayPopover === 'function') {
        window.fpHideHeatmapDayPopover(true);
    }
    if (viewName === 'home') {
        const dashHabits = document.getElementById('dashboard-habits-quick-list');
        if (dashHabits) dashHabits.scrollTop = 0;
    }
    // 2. Prevent reloading if the requested view is ALREADY active and currently visible
    if (!force && activeMainTab === viewName) {
        const currentSec = getAppSectionElement(viewName);
        if (currentSec && !currentSec.classList.contains('hidden')) {
            return;
        }
    }
    const prevTab = activeMainTab || 'home';
    const prevOrder = SECTION_ORDER.indexOf(prevTab);
    const nextOrder = SECTION_ORDER.indexOf(viewName);
    const slideDirCls = (prevOrder >= 0 && nextOrder >= 0 && nextOrder !== prevOrder)
        ? (nextOrder > prevOrder ? 'section-entering-right' : 'section-entering-left')
        : 'section-entering';

    window._lastSwitchAppViewTime = now;
    window._lastSwitchAppViewTarget = viewName;
    if (prevTab !== viewName && viewName !== 'account' && viewName !== 'achievements') {
        if (typeof window.resetMobileProfileAccordions === 'function') {
            window.resetMobileProfileAccordions();
        }
    }
    if (typeof window.playUiSound === 'function') window.playUiSound('tap');

    activeMainTab = viewName;
    if (window.appState) {
        window.appState.activeSection = viewName;
    }

    if (pushHistory && navHistoryStack[navHistoryStack.length - 1] !== viewName) {
        navHistoryStack.push(viewName);
        if (navHistoryStack.length > 25) navHistoryStack.shift();
        navForwardStack = [];
    }
    if (typeof updateTitlebarNavButtons === 'function') updateTitlebarNavButtons();

    const crumbEl = document.getElementById('topbar-crumb-label');
    if (crumbEl) crumbEl.innerText = SECTION_LABELS[viewName] || 'Home & Focus';

    const topSetBtn = document.getElementById('topbar-settings-btn');
    if (topSetBtn) {
        if (viewName === 'settings') {
            topSetBtn.style.borderColor = 'var(--v-accent)';
            topSetBtn.style.background = 'rgba(var(--v-accent-rgb), 0.16)';
        } else {
            topSetBtn.style.borderColor = '';
            topSetBtn.style.background = '';
        }
    }

    SECTION_IDS.forEach(sec => {
        const sideBtn = document.getElementById(`side-nav-${sec}`);
        const botBtn = document.getElementById(`bot-nav-${sec}`);
        const isMatched = (viewName === sec) || (viewName === 'achievements' && sec === 'account');

        if (sideBtn) {
            const hasBadge = (sec === 'tasks');
            const layoutCls = hasBadge ? "justify-between" : "gap-3.5";
            if (isMatched) {
                sideBtn.className = `v-nav-btn v-nav-btn--active ${layoutCls}`;
            } else {
                sideBtn.className = `v-nav-btn ${layoutCls}`;
            }
        }
        if (botBtn) {
            if (isMatched) {
                botBtn.className = "fp-ios-nav-item apk-bot-tab active flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl font-extrabold transition";
                botBtn.style.color = 'var(--v-accent)';
            } else {
                botBtn.className = "fp-ios-nav-item apk-bot-tab flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-slate-500 dark:text-slate-400 font-semibold transition";
                botBtn.style.color = '';
            }
        }
    });

    if (typeof updateIosBottomNavSlider === 'function') {
        updateIosBottomNavSlider(viewName === 'achievements' ? 'account' : viewName);
    }
    if (typeof window.syncStudyingDependentUI === 'function') {
        window.syncStudyingDependentUI();
    }
    requestAnimationFrame(() => {
        if (typeof window.fpSyncAllVisibleSpringPills === 'function') {
            window.fpSyncAllVisibleSpringPills(true);
        }
    });

    const secHome = document.getElementById('view-section-home');
    const secTasks = document.getElementById('view-section-tasks');
    const secHabits = document.getElementById('section-habits');
    const secPlans = document.getElementById('bottom-modules-section');
    const secAi = document.getElementById('view-section-ai');
    const secAccount = document.getElementById('view-section-account');
    const secAchievements = document.getElementById('view-section-achievements');
    const secSettings = document.getElementById('view-section-settings');

    const allSections = [secHome, secTasks, secHabits, secPlans, secAi, secAccount, secAchievements, secSettings];
    let activeSecEl = null;
    if (viewName === 'all') {
        allSections.forEach(el => { if (el && el !== secSettings && el !== secAchievements) el.classList.remove('hidden'); });
        if (secSettings) secSettings.classList.add('hidden');
        if (secAchievements) secAchievements.classList.add('hidden');
    } else {
        allSections.forEach(el => { if (el) el.classList.add('hidden'); });
        if (viewName === 'home' && secHome) {
            activeSecEl = secHome;
            requestAnimationFrame(() => {
                const dashHabits = document.getElementById('dashboard-habits-quick-list');
                if (dashHabits) dashHabits.scrollTop = 0;
            });
        }
        if (viewName === 'tasks' && secTasks) {
            activeSecEl = secTasks;
            requestAnimationFrame(() => {
                if (typeof updateHorizontalSliderControls === 'function') {
                    updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next');
                    updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
                }
            });
        }
        if (viewName === 'habits' && secHabits) activeSecEl = secHabits;
        if (viewName === 'plans' && secPlans) {
            activeSecEl = secPlans;
            if (typeof window.syncWakeSliderToMode === 'function') {
                window.syncWakeSliderToMode();
            }
        }
        if (viewName === 'ai' && secAi) activeSecEl = secAi;
        if (viewName === 'account' && secAccount) {
            activeSecEl = secAccount;
            if (typeof renderCoursesSettingsManager === 'function') {
                renderCoursesSettingsManager();
            }
        }
        if (viewName === 'achievements' && secAchievements) {
            activeSecEl = secAchievements;
            if (typeof renderDetailedAchievementsScreen === 'function') {
                renderDetailedAchievementsScreen();
            }
        }
        if (viewName === 'settings' && secSettings) {
            activeSecEl = secSettings;
            renderThemePalettes();
            renderSettingsTabs();
            if (activeSettingsTab === 'courses' && typeof renderCoursesSettingsManager === 'function') {
                renderCoursesSettingsManager();
            }
        }
        if (!activeSecEl && secHome) {
            viewName = 'home';
            activeSecEl = secHome;
            activeMainTab = 'home';
            if (window.appState) window.appState.activeSection = 'home';
        }
        if (activeSecEl) {
            activeSecEl.classList.remove('hidden');
            activeSecEl.classList.remove('section-entering', 'section-entering-left', 'section-entering-right');
            void activeSecEl.offsetWidth; // Force reflow for interruptible view entrance transition
            activeSecEl.classList.add(slideDirCls);
            clearTimeout(window._fpViewAnimTimer);
            window._fpViewAnimTimer = setTimeout(() => {
                if (activeSecEl) activeSecEl.classList.remove('section-entering', 'section-entering-left', 'section-entering-right');
            }, 320);
        }
    }

    if (typeof detectAndApplyPlatformUI === 'function') detectAndApplyPlatformUI();
    syncWebDashboardUrl(viewName, subRouteHint, pushHistory);
    const scrollAllToTopNow = () => {
        try { window.scrollTo({ top: 0, left: 0, behavior: 'auto' }); } catch (_) { window.scrollTo(0, 0); }
        if (document.documentElement) document.documentElement.scrollTop = 0;
        if (document.body) document.body.scrollTop = 0;
        ['app-body-root', 'main-focus-grid', 'left-stack-container'].forEach(id => {
            const node = document.getElementById(id);
            if (node) node.scrollTop = 0;
        });
        if (activeSecEl) {
            activeSecEl.scrollTop = 0;
            activeSecEl.querySelectorAll('.overflow-y-auto').forEach(child => {
                if (!child.closest('#task-list-container') && !child.closest('#ai-chat-history')) {
                    // Only preserve internal lists if needed; top cards start at 0
                }
            });
        }
        if (typeof window.__fpSetTopFadeActive === 'function') {
            window.__fpSetTopFadeActive(false);
        }
    };
    scrollAllToTopNow();
    requestAnimationFrame(() => {
        scrollAllToTopNow();
        if (typeof updateTopbarResponsivePriority === 'function') updateTopbarResponsivePriority();
        if (typeof updateHorizontalSliderControls === 'function') {
            updateHorizontalSliderControls('home-quick-actions-strip', 'home-quick-slider-prev', 'home-quick-slider-next');
            updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next');
            updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
            updateHorizontalSliderControls('habit-category-pills', 'habit-cat-slider-prev', 'habit-cat-slider-next');
        }
        if (typeof updateTaskListScrollDownIndicator === 'function') updateTaskListScrollDownIndicator();
        if (typeof updateCoursesListScrollDownIndicator === 'function') updateCoursesListScrollDownIndicator();
    });
}

function updateTitlebarNavButtons() {
    const backBtn = document.getElementById('titlebar-back-btn');
    const fwdBtn = document.getElementById('titlebar-forward-btn');
    if (backBtn) backBtn.disabled = !(navHistoryStack && navHistoryStack.length > 1);
    if (fwdBtn) fwdBtn.disabled = !(navForwardStack && navForwardStack.length > 0);
}

function navigateBack() {
    if (navHistoryStack.length > 1) {
        const current = navHistoryStack.pop();
        if (current) navForwardStack.push(current);
        const prev = navHistoryStack[navHistoryStack.length - 1] || 'home';
        switchAppView(prev, false);
        updateTitlebarNavButtons();
    } else if (activeMainTab !== 'home') {
        switchAppView('home', true);
        updateTitlebarNavButtons();
    }
}

function navigateForward() {
    if (navForwardStack.length > 0) {
        const nextView = navForwardStack.pop();
        if (nextView) {
            navHistoryStack.push(nextView);
            switchAppView(nextView, false);
            updateTitlebarNavButtons();
        }
    }
}

function updateIosBottomNavSlider(activeView) {
    const pill = document.getElementById('fp-ios-nav-slider-pill');
    const track = document.getElementById('fp-bottom-nav-track');
    if (!pill || !track) return;
    if (pill.classList.contains('is-dragging')) return;

    const rawView = activeView || activeMainTab || 'home';
    const normalizedView = (rawView === 'water' || rawView === 'hydration') ? 'plans' : (rawView === 'achievements' ? 'account' : rawView);
    const currentView = document.getElementById(`bot-nav-${normalizedView}`) ? normalizedView : 'home';
    const targetBtn = document.getElementById(`bot-nav-${currentView}`);
    if (!targetBtn) {
        pill.classList.remove('is-active');
        return;
    }
    const trackRect = track.getBoundingClientRect();
    const btnRect = targetBtn.getBoundingClientRect();
    if (trackRect.width <= 0 || btnRect.width <= 0) return;

    // Corner safety inset: Keep slider wheel / pill strictly inside rounded container ends
    const cornerInset = 6;
    const pillWidth = Math.max(30, Math.round(btnRect.width - 6));
    const targetCenterX = (btnRect.left - trackRect.left) + (btnRect.width / 2);
    const targetLeftX = targetCenterX - (pillWidth / 2);

    // Clamp movable distance strictly inside container boundaries so it never breaches rounded corners
    const minMovableX = cornerInset;
    const maxMovableX = Math.max(minMovableX, trackRect.width - pillWidth - cornerInset);
    const offsetX = Math.max(minMovableX, Math.min(targetLeftX, maxMovableX));

    pill.style.width = `${pillWidth}px`;
    pill.classList.add('is-morphing');
    pill.classList.add('is-active');
    pill.style.transform = `translate3d(${offsetX}px, -50%, 0) scale(1, 1)`;

    if (pill._snapTimer) clearTimeout(pill._snapTimer);
    pill._snapTimer = setTimeout(() => {
        if (!pill.classList.contains('is-dragging')) {
            pill.style.transform = `translate3d(${offsetX}px, -50%, 0) scale(1, 1)`;
            pill.classList.remove('is-morphing');
        }
    }, 200);
}
window.updateIosBottomNavSlider = updateIosBottomNavSlider;

function initIosBottomNavSlidingControl() {
    const track = document.getElementById('fp-bottom-nav-track');
    const pill = document.getElementById('fp-ios-nav-slider-pill');
    if (!track || !pill) return;

    let isSliding = false;
    let hoveredTab = null;
    let startX = 0;
    let hasDragged = false;
    let suppressClickTimestamp = 0;
    const botTabs = ['home', 'tasks', 'habits', 'plans', 'ai', 'account'];

    function getTabFromPointer(clientX) {
        const buttons = botTabs.map(v => document.getElementById(`bot-nav-${v}`)).filter(Boolean);
        for (const btn of buttons) {
            const rect = btn.getBoundingClientRect();
            if (clientX >= rect.left && clientX <= rect.right) {
                return btn.getAttribute('data-view');
            }
        }
        if (buttons.length > 0) {
            if (clientX < buttons[0].getBoundingClientRect().left) return botTabs[0];
            if (clientX > buttons[buttons.length - 1].getBoundingClientRect().right) return botTabs[botTabs.length - 1];
        }
        return null;
    }

    function onSlideStart(clientX) {
        isSliding = true;
        startX = clientX;
        hasDragged = false;
        hoveredTab = getTabFromPointer(clientX);
        pill.classList.add('is-dragging');
        pill.classList.add('is-active');
        pill.classList.remove('is-morphing');
        updateSlidePosition(clientX);
    }

    function updateSlidePosition(clientX) {
        if (!isSliding) return;
        if (Math.abs(clientX - startX) > 24) {
            hasDragged = true;
        }
        const trackRect = track.getBoundingClientRect();
        hoveredTab = getTabFromPointer(clientX);
        const targetBtn = hoveredTab ? document.getElementById(`bot-nav-${hoveredTab}`) : null;
        const btnWidth = targetBtn ? targetBtn.getBoundingClientRect().width : (trackRect.width / botTabs.length);
        const pillWidth = Math.max(30, Math.round(btnWidth - 6));
        const cornerInset = 6;
        const minMovableX = cornerInset;
        const maxMovableX = Math.max(minMovableX, trackRect.width - pillWidth - cornerInset);

        const rawFingerX = (clientX - trackRect.left) - (pillWidth / 2);
        const fingerX = Math.max(minMovableX, Math.min(rawFingerX, maxMovableX));

        pill.style.width = `${pillWidth}px`;
        pill.style.transform = `translate3d(${fingerX}px, -50%, 0)`;

        // Highlight tab under finger in real time without scaling or bulging icon
        botTabs.forEach(t => {
            const b = document.getElementById(`bot-nav-${t}`);
            if (b) {
                b.style.transform = 'none';
                if (t === hoveredTab) {
                    b.style.opacity = '1';
                    b.style.color = 'var(--v-accent)';
                } else {
                    b.style.opacity = '0.62';
                    b.style.color = '';
                }
            }
        });
    }

    function onSlideEnd() {
        if (!isSliding) return;
        isSliding = false;
        pill.classList.remove('is-dragging');

        // Restore button styling
        botTabs.forEach(t => {
            const b = document.getElementById(`bot-nav-${t}`);
            if (b) {
                b.style.opacity = '';
                b.style.transform = 'none';
                b.style.color = (t === (hoveredTab || activeMainTab)) ? 'var(--v-accent)' : '';
            }
        });

        const targetTab = hoveredTab || activeMainTab;
        if (targetTab) {
            switchAppView(targetTab, true);
        }
        updateIosBottomNavSlider(targetTab);
    }

    // Direct touch-to-section activation on all bottom nav items
    botTabs.forEach(t => {
        const b = document.getElementById(`bot-nav-${t}`);
        if (b) {
            b.style.transform = 'none';
            const activate = (e) => {
                if (e) e.stopPropagation();
                switchAppView(t, true);
            };
            b.addEventListener('click', activate);
            b.addEventListener('pointerup', activate);
        }
    });

    // Touch Event Handlers for Mobile Web & Android WebView (Touch-action safe with passive: false)
    track.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches.length > 0) {
            onSlideStart(e.touches[0].clientX);
        }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (!isSliding) return;
        if (e.cancelable) e.preventDefault();
        if (e.touches && e.touches.length > 0) {
            updateSlidePosition(e.touches[0].clientX);
        }
    }, { passive: false });

    window.addEventListener('touchend', () => {
        if (isSliding) onSlideEnd();
    }, { passive: true });

    window.addEventListener('touchcancel', () => {
        if (isSliding) onSlideEnd();
    }, { passive: true });

    // Pointer Event Handlers for Desktop / Mouse Dragging
    track.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return; // Handled by touch events
        onSlideStart(e.clientX);
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
    });

    window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        if (isSliding) {
            updateSlidePosition(e.clientX);
        }
    });

    const handlePointerUp = (e) => {
        if (e.pointerType === 'touch') return;
        if (isSliding) {
            try { track.releasePointerCapture(e.pointerId); } catch (err) {}
            onSlideEnd();
        }
    };
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    window.addEventListener('resize', () => {
        updateIosBottomNavSlider(activeMainTab);
    }, { passive: true });
}
window.initIosBottomNavSlidingControl = initIosBottomNavSlidingControl;

setTimeout(() => {
    initIosBottomNavSlidingControl();
    updateIosBottomNavSlider();
}, 200);

function reloadAppView() {
    const icon = document.getElementById('titlebar-reload-icon');
    if (icon) {
        icon.classList.add('fa-spin');
        setTimeout(() => icon.classList.remove('fa-spin'), 450);
    }
    switchAppView(activeMainTab || 'home', false);
    if (typeof renderTasks === 'function') renderTasks();
    if (typeof renderHabits === 'function') renderHabits();
    if (typeof updateTimerDisplay === 'function') updateTimerDisplay();
    if (typeof updateTitlebarNavButtons === 'function') updateTitlebarNavButtons();
}

async function fpMinimizeWindow() {
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
        try {
            await window.__TAURI__.core.invoke('window_minimize');
            return;
        } catch (e) {}
    }
    if (window.__TAURI__ && window.__TAURI__.window && typeof window.__TAURI__.window.getCurrentWindow === 'function') {
        try {
            await window.__TAURI__.window.getCurrentWindow().minimize();
            return;
        } catch (e) {}
    }
    if (window.focusPulseDesktop && typeof window.focusPulseDesktop.windowControl === 'function') {
        try {
            window.focusPulseDesktop.windowControl('minimize');
            return;
        } catch (e) {}
    }
}

async function fpMaximizeWindow() {
    const icon = document.getElementById('win-btn-maximize-icon');
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
        try {
            const isMax = await window.__TAURI__.core.invoke('window_toggle_maximize');
            if (icon) icon.className = isMax ? 'fa-regular fa-clone text-[10px]' : 'fa-regular fa-square text-[10px]';
            return;
        } catch (e) {}
    }
    if (window.__TAURI__ && window.__TAURI__.window && typeof window.__TAURI__.window.getCurrentWindow === 'function') {
        try {
            const win = window.__TAURI__.window.getCurrentWindow();
            await win.toggleMaximize();
            const isMax = await win.isMaximized();
            if (!isMax && typeof window.__TAURI__.window.LogicalSize === 'function') {
                try {
                    await win.setSize(new window.__TAURI__.window.LogicalSize(480, 720));
                    await win.center();
                } catch (_) {}
            }
            if (icon) icon.className = isMax ? 'fa-regular fa-clone text-[10px]' : 'fa-regular fa-square text-[10px]';
            return;
        } catch (e) {}
    }
    if (window.focusPulseDesktop && typeof window.focusPulseDesktop.windowControl === 'function') {
        try {
            window.focusPulseDesktop.windowControl('maximize');
            return;
        } catch (e) {}
    }
}

async function fpToggleFullscreenWindow() {
    const icon = document.getElementById('win-btn-fullscreen-icon');
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
        try {
            const isFs = await window.__TAURI__.core.invoke('window_toggle_fullscreen');
            if (icon) icon.className = isFs ? 'fa-solid fa-compress text-[10px]' : 'fa-solid fa-expand text-[10px]';
            return;
        } catch (e) {}
    }
    if (window.__TAURI__ && window.__TAURI__.window && typeof window.__TAURI__.window.getCurrentWindow === 'function') {
        try {
            const win = window.__TAURI__.window.getCurrentWindow();
            const cur = await win.isFullscreen();
            await win.setFullscreen(!cur);
            if (icon) icon.className = !cur ? 'fa-solid fa-compress text-[10px]' : 'fa-solid fa-expand text-[10px]';
            return;
        } catch (e) {}
    }
    try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            await document.documentElement.requestFullscreen();
            if (icon) icon.className = 'fa-solid fa-compress text-[10px]';
        } else if (document.exitFullscreen) {
            await document.exitFullscreen();
            if (icon) icon.className = 'fa-solid fa-expand text-[10px]';
        }
    } catch (e) {}
}

async function fpCloseWindow() {
    try {
        if (window.appState && window.appState.userType === 'authenticated' && typeof window.firebaseSyncToCloud === 'function') {
            await window.firebaseSyncToCloud(window.appState);
        }
    } catch (e) {}
    const isPomoRunning = Boolean(window.appState && window.appState.timer && window.appState.timer.isRunning);
    const closeToTray = window.appState ? (window.appState.exeCloseToTray !== false) : true;
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
        try {
            if (isPomoRunning) {
                await window.__TAURI__.core.invoke('open_pomo_mini_window', { bottomRight: true });
            }
            await window.__TAURI__.core.invoke('window_close_or_hide', { closeToTray, pomodoroRunning: isPomoRunning });
            return;
        } catch (e) {}
    }
    if (window.__TAURI__ && window.__TAURI__.window && typeof window.__TAURI__.window.getCurrentWindow === 'function') {
        try {
            const win = window.__TAURI__.window.getCurrentWindow();
            if (isPomoRunning || closeToTray) {
                await win.hide();
            } else {
                await win.close();
            }
            return;
        } catch (e) {}
    }
    if (window.focusPulseDesktop && typeof window.focusPulseDesktop.windowControl === 'function') {
        try {
            window.focusPulseDesktop.windowControl(closeToTray ? 'hide-to-tray' : 'close');
            return;
        } catch (e) {}
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        const installModal = document.getElementById('install-app-modal');
        if (installModal && !installModal.classList.contains('hidden')) {
            closeInstallAppModal();
            return;
        }
    }
    if (e.key === 'F11' && isWindowsDesktopExeRuntime()) {
        e.preventDefault();
        fpToggleFullscreenWindow();
    } else if (e.altKey && e.key === 'ArrowLeft' && isWindowsDesktopExeRuntime()) {
        e.preventDefault();
        navigateBack();
    } else if (e.altKey && e.key === 'ArrowRight' && isWindowsDesktopExeRuntime()) {
        e.preventDefault();
        navigateForward();
    }
});

function switchSettingsTab(tabId) {
    activeSettingsTab = tabId;
    settingsSearchQuery = '';
    const searchInput = document.getElementById('fp-settings-search');
    if (searchInput) searchInput.value = '';
    renderSettingsTabs();
    if (tabId === 'courses' && typeof renderCoursesSettingsManager === 'function') {
        renderCoursesSettingsManager();
    }
}

function handleSettingsSearch(val) {
    settingsSearchQuery = (val || '').trim().toLowerCase();
    renderSettingsTabs();
    if (typeof renderCoursesSettingsManager === 'function') {
        renderCoursesSettingsManager();
    }
}

function renderSettingsTabs() {
    const tabs = ['appearance', 'courses', 'focus', 'notifications', 'storage', 'shortcuts', 'updates'];
    const tabLabels = {
        appearance: 'Appearance',
        courses: 'Courses & Badges',
        focus: 'Focus & Timer',
        notifications: 'Notifications',
        storage: 'Storage & Account',
        shortcuts: 'Shortcuts',
        updates: 'Updates'
    };
    tabs.forEach(t => {
        const btn = document.getElementById(`v-set-tab-${t}`);
        const pane = document.getElementById(`v-set-pane-${t}`);
        const isActive = (activeSettingsTab === t) && !settingsSearchQuery;
        if (btn) {
            btn.classList.toggle('v-nav-btn--active', isActive);
            btn.setAttribute('aria-current', isActive ? 'page' : 'false');
        }
        if (pane) {
            if (settingsSearchQuery) {
                const text = (pane.innerText || '').toLowerCase();
                if (text.includes(settingsSearchQuery)) pane.classList.remove('hidden');
                else pane.classList.add('hidden');
            } else {
                if (t === activeSettingsTab) {
                    pane.classList.remove('hidden');
                    if (t === 'courses' && typeof renderCoursesSettingsManager === 'function') {
                        renderCoursesSettingsManager();
                    }
                } else {
                    pane.classList.add('hidden');
                }
            }
        }
    });
    const mobLabelEl = document.getElementById('fp-settings-mobile-current-label');
    if (mobLabelEl) {
        mobLabelEl.textContent = settingsSearchQuery ? 'Search Results' : (tabLabels[activeSettingsTab] || 'Settings');
    }
}

// =========================================================================
// DASHBOARD 5-SECOND AUTO-SLIDER: NEXT TASK & NEXT HABIT ROW
// =========================================================================
function getTaskDueTimestamp(dueDateStr) {
    if (!dueDateStr) return Number.MAX_SAFE_INTEGER;
    const t = new Date(dueDateStr + 'T00:00:00').getTime();
    return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
}

function getTaskDaysLeftLabel(dueDateStr) {
    if (!dueDateStr) return 'No due date • 2:00 PM daily';
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const dueMs = getTaskDueTimestamp(dueDateStr);
    if (dueMs === Number.MAX_SAFE_INTEGER) return dueDateStr;
    const diffDays = Math.round((dueMs - todayMidnight.getTime()) / 86400000);
    if (diffDays < 0) return `${dueDateStr} (${Math.abs(diffDays)}d overdue)`;
    if (diffDays === 0) return `${dueDateStr} (Today)`;
    if (diffDays === 1) return `${dueDateStr} (1d left)`;
    return `${dueDateStr} (${diffDays}d left)`;
}

function sortTasksByDateLeftAndCompletion(tasksArray) {
    const now = Date.now();
    return [...(tasksArray || [])].sort((a, b) => {
        const aAtBottom = Boolean(a.completed && (!a.completedAt || (now - a.completedAt >= 5000)));
        const bAtBottom = Boolean(b.completed && (!b.completedAt || (now - b.completedAt >= 5000)));
        if (aAtBottom !== bAtBottom) {
            return aAtBottom ? 1 : -1;
        }
        const dueDiff = getTaskDueTimestamp(a.dueDate) - getTaskDueTimestamp(b.dueDate);
        if (dueDiff !== 0) return dueDiff;
        if (!a.dueDate && !b.dueDate) {
            const cDiff = (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0);
            if (cDiff !== 0) return cDiff;
        }
        return String(a.title || '').localeCompare(String(b.title || ''));
    });
}

function getDashboardCandidateTasks() {
    const allPending = (window.appState.tasks || []).filter(t => !t.completed);
    if (allPending.length === 0) return [];
    return [...allPending].sort((a, b) => getTaskDueTimestamp(a.dueDate) - getTaskDueTimestamp(b.dueDate));
}

function getDashboardCandidateHabits() {
    const todayKey = formatDateKey(new Date());
    const allHabits = window.appState.habits || [];
    return allHabits.filter(h => !(h.logs && h.logs[todayKey]));
}

function startDashboardNextUpSlider() {
    if (dashboardSliderInterval) clearInterval(dashboardSliderInterval);
    dashboardSliderInterval = setInterval(() => {
        if (window.appState && window.appState.performanceMode) return;
        if (activeMainTab !== 'home' && activeMainTab !== 'all') return;
        const candidateTasks = getDashboardCandidateTasks();
        const candidateHabits = getDashboardCandidateHabits();
        let shouldRenderTask = false;
        let shouldRenderHabit = false;

        if (candidateTasks.length > 1) {
            nextTaskSlideIndex = (nextTaskSlideIndex + 1) % candidateTasks.length;
            shouldRenderTask = true;
        }
        if (candidateHabits.length > 1) {
            nextHabitSlideIndex = (nextHabitSlideIndex + 1) % candidateHabits.length;
            shouldRenderHabit = true;
        }
        if (shouldRenderTask) renderDashboardNextTaskCard(true);
        if (shouldRenderHabit) renderDashboardNextHabitCard(true);
    }, 5000);
}

function selectDashboardTaskSlide(idx, event) {
    if (event) event.stopPropagation();
    nextTaskSlideIndex = idx;
    renderDashboardNextTaskCard(true);
    startDashboardNextUpSlider();
}

function selectDashboardHabitSlide(idx, event) {
    if (event) event.stopPropagation();
    nextHabitSlideIndex = idx;
    renderDashboardNextHabitCard(true);
    startDashboardNextUpSlider();
}

// Clicking the Next Task box navigates to the Tasks section (does NOT mark complete directly)
function openTaskFromNextUpBox(taskId) {
    isTaskHistoryOpen = false;
    currentTaskFilter = 'all';
    highlightedTaskIdFromDashboard = taskId || null;
    switchAppView('tasks');
    renderTasksList();
    setTimeout(() => {
        if (taskId) {
            const rowEl = document.getElementById(`task-row-${taskId}`);
            if (rowEl) {
                highlightTaskRow(rowEl);
                rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, 120);
}

// Clicking the Next Habit box navigates to the Habits section (does NOT mark complete directly)
function openHabitFromNextUpBox(habitId) {
    selectedHabitCategory = 'All';
    habitWeekOffset = 0;
    highlightedHabitIdFromDashboard = habitId || null;
    switchAppView('habits');
    renderHabitsSection();
    setTimeout(() => {
        if (habitId) {
            const rowEl = document.getElementById(`habit-row-${habitId}`);
            if (rowEl) {
                rowEl.classList.add('ring-2', 'ring-indigo-500');
                rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, 120);
}

function renderDashboardNextTaskCard(animate = false) {
    const box = document.getElementById('dashboard-next-task-box');
    if (!box) return;
    const candidateTasks = getDashboardCandidateTasks();
    const todayKey = formatDateKey(new Date());

    if (candidateTasks.length === 0) {
        box.onclick = () => openTaskFromNextUpBox(null);
        box.innerHTML = `
            <div class="flex items-center justify-between mb-2">
                <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border" style="background:rgba(var(--v-accent-rgb),0.14);color:var(--v-accent);border-color:rgba(var(--v-accent-rgb),0.3);">
                    <i class="fa-solid fa-circle-check mr-1"></i> Next Task to Check
                </span>
                <span class="text-[10px] font-bold" style="color:var(--v-fg3)">All Done 🎉</span>
            </div>
            <div class="py-2 flex items-center gap-3">
                <div class="fp-accent-icon-badge w-10 h-10 rounded-xl flex items-center justify-center text-sm shrink-0">
                    <i class="fa-solid fa-check-double"></i>
                </div>
                <div class="min-w-0 flex-1">
                    <p class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">All tasks completed for today!</p>
                    <p class="text-[11px] text-slate-600 dark:text-slate-400 font-medium">Click to open Tasks & add a new goal →</p>
                </div>
            </div>
        `;
        return;
    }

    if (nextTaskSlideIndex >= candidateTasks.length) nextTaskSlideIndex = 0;
    const currentTask = candidateTasks[nextTaskSlideIndex];
    const isQuickNoDue = !currentTask.dueDate;
    const isToday = !isQuickNoDue && currentTask.dueDate === todayKey;
    const taskCat = (currentTask.category || '').trim();
    const taskSub = (currentTask.subcategory || '').trim();
    const taskTagLabel = (currentTask.isReminder || taskCat === 'Reminder')
        ? '⏰ Reminder'
        : ((taskSub && taskSub.toLowerCase() !== taskCat.toLowerCase()) ? `${taskCat} • ${taskSub}` : (taskCat || 'Task'));

    box.onclick = () => openTaskFromNextUpBox(currentTask.id);
    const taskUrgencyText = isQuickNoDue
        ? 'Daily 2:00 PM reminder • Stay sharp'
        : (isToday ? 'Due today • Stay sharp' : (currentTask.dueDate < todayKey ? 'Overdue • Ready to finish' : 'Scheduled ahead'));
    box.innerHTML = `
        <div class="flex items-center justify-between gap-1.5 mb-2.5 min-w-0">
            <div class="flex items-center gap-1 min-w-0">
                <span class="whitespace-nowrap text-[9.5px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full border shrink-0" style="background:rgba(var(--v-accent-rgb),0.14);color:var(--v-accent);border-color:rgba(var(--v-accent-rgb),0.3);">
                    <i class="fa-solid fa-list-check mr-1"></i>Next Task to Check
                </span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                ${candidateTasks.length > 1 ? `<span class="whitespace-nowrap text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-white/50 dark:bg-white/10 shrink-0 tabular-nums" style="color:var(--v-fg2)">${nextTaskSlideIndex + 1}/${candidateTasks.length}</span>` : ''}
                <span class="whitespace-nowrap text-[10px] font-bold flex items-center gap-1 shrink-0" style="color:var(--v-fg2)">
                    <span>Go to Tasks</span> <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                </span>
            </div>
        </div>

        <div class="${animate ? 'next-up-slide-anim' : ''} flex items-center gap-3 py-1">
            <div class="fp-accent-icon-badge w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                <i class="fa-solid fa-list-check text-sm"></i>
            </div>
            <div class="min-w-0 flex-1">
                <h4 class="text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(currentTask.title)}</h4>
                <p class="text-[11px] font-semibold truncate mt-0.5" style="color:var(--v-fg3)">${escapeHtml(taskUrgencyText)}</p>
            </div>
        </div>

        <div class="flex items-center justify-between gap-1.5 flex-wrap pt-2.5">
            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/60 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-white/10">${escapeHtml(taskTagLabel)}</span>
            <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full ${isQuickNoDue ? 'bg-amber-500/15 text-amber-500 border border-amber-500/25' : (isToday ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25' : 'bg-white/5 text-slate-400 border border-white/10')}">
                <i class="fa-regular ${isQuickNoDue ? 'fa-bell' : 'fa-calendar'} mr-1"></i>${isQuickNoDue ? '2:00 PM Daily' : (isToday ? 'Due Today ⚡' : escapeHtml(currentTask.dueDate))}
            </span>
        </div>

        <div class="mt-2.5 pt-2 border-t border-white/30 dark:border-white/10 space-y-1.5" style="border-color:var(--v-bdr)">
            <span class="block text-[10px] font-semibold" style="color:var(--v-fg3)">Auto-cycles sequentially every 5s &bull; Click to open Tasks</span>
            ${candidateTasks.length > 1 ? `<div class="w-full h-[3px] rounded-full overflow-hidden" style="background:rgba(var(--v-accent-rgb),0.15);"><div class="h-full rounded-full slider-progress-5s"></div></div>` : ''}
        </div>
    `;
}

function renderDashboardNextHabitCard(animate = false) {
    const box = document.getElementById('dashboard-next-habit-box');
    if (!box) return;
    const state = window.appState || {};
    const glassMl = Math.max(50, Number(state.glassSizeMl || 250));
    const goalMl = Math.max(glassMl, Number(state.dailyWaterGoalMl || 2500));
    const intakeMl = Math.max(0, Number(state.waterIntakeMl || 0));
    const totalGlasses = Math.max(1, Math.ceil(goalMl / glassMl));
    const drunkGlasses = intakeMl >= goalMl
        ? Math.max(totalGlasses, Math.round(intakeMl / glassMl))
        : Math.max(0, Math.round(intakeMl / glassMl));
    const fillPct = Math.min(100, Math.max(0, Math.round((intakeMl / goalMl) * 100)));
    const goalReached = intakeMl >= goalMl;
    const prevPct = typeof window._fpDashWaterFillPct === 'number' ? window._fpDashWaterFillPct : fillPct;
    window._fpDashWaterFillPct = fillPct;

    const existingWidget = box.querySelector('.fp-dash-water-widget');
    const dropletCount = totalGlasses;
    const buildDropletsHtml = () => Array.from({ length: dropletCount }, (_, idx) => {
        const filled = idx < drunkGlasses;
        return `<span class="fp-water-droplet ${filled ? 'is-filled' : ''}" title="Glass ${idx + 1} of ${totalGlasses}"><i class="fa-solid fa-droplet"></i></span>`;
    }).join('');

    if (existingWidget && existingWidget.dataset.totalGlasses === String(totalGlasses)) {
        box.onclick = null;
        box.removeAttribute('data-fp-click');
        box.removeAttribute('data-fp-arg0');
        const mlBadge = box.querySelector('[data-fp-water-ml]');
        const xEl = box.querySelector('[data-fp-water-x]');
        const yEl = box.querySelector('[data-fp-water-y]');
        const subEl = box.querySelector('[data-fp-water-sub]');
        const dropsEl = box.querySelector('[data-fp-water-droplets]');
        const fillEl = box.querySelector('.fp-water-liquid-fill');
        const minusBtn = box.querySelector('[data-fp-water-minus]');
        const pctTag = box.querySelector('[data-fp-water-pct]');
        if (mlBadge) mlBadge.textContent = `${intakeMl} / ${goalMl} ml`;
        if (xEl) xEl.textContent = String(drunkGlasses);
        if (yEl) yEl.textContent = `/${totalGlasses}`;
        if (subEl) subEl.textContent = goalReached ? 'Daily hydration goal reached!' : `${glassMl} ml per glass`;
        if (pctTag) {
            pctTag.textContent = `${fillPct}%`;
            pctTag.dataset.inLiquid = fillPct >= 42 ? '1' : '0';
        }
        if (dropsEl) dropsEl.innerHTML = buildDropletsHtml();
        if (minusBtn) minusBtn.disabled = intakeMl <= 0;
        if (fillEl) {
            fillEl.dataset.targetPct = String(fillPct);
            fillEl.dataset.empty = fillPct <= 0 ? '1' : '0';
            fillEl.dataset.full = fillPct >= 100 ? '1' : '0';
            fillEl.style.height = `${fillPct}%`;
        }
        return;
    }

    box.onclick = null;
    box.removeAttribute('data-fp-click');
    box.removeAttribute('data-fp-arg0');
    box.innerHTML = `
        <div class="fp-dash-water-widget flex flex-col justify-between h-full min-h-0 gap-1.5" data-total-glasses="${totalGlasses}">
            <div class="flex items-center justify-between gap-1.5 min-w-0">
                <div class="flex items-center gap-1.5 min-w-0">
                    <span class="whitespace-nowrap text-[9.5px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full border shrink-0" style="background:rgba(var(--v-accent-rgb),0.14);color:var(--v-accent);border-color:rgba(var(--v-accent-rgb),0.3);">
                        <i class="fa-solid fa-droplet mr-1"></i>Drink Water
                    </span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <span data-fp-water-ml class="whitespace-nowrap text-[9.5px] font-bold px-1.5 py-0.5 rounded-full bg-white/50 dark:bg-white/10 tabular-nums" style="color:var(--v-fg2)">${intakeMl} / ${goalMl} ml</span>
                    <button type="button" data-fp-click="switchAppView" data-fp-arg0="plans" class="whitespace-nowrap text-[10px] font-bold flex items-center gap-1 shrink-0 hover:underline cursor-pointer" style="color:var(--v-fg2)">
                        <span>Hydration</span> <i class="fa-solid fa-arrow-up-right-from-square text-[9px]"></i>
                    </button>
                </div>
            </div>

            <div class="flex items-center justify-between gap-3 flex-1 min-h-0 py-0.5">
                <div class="flex flex-col justify-between min-w-0 flex-1 gap-1.5">
                    <div class="flex items-baseline gap-1.5 flex-wrap">
                        <span data-fp-water-x class="fp-water-glass-count font-black text-3xl leading-none tabular-nums" style="color:var(--v-fg)">${drunkGlasses}</span>
                        <span data-fp-water-y class="text-sm font-extrabold tabular-nums" style="color:var(--v-fg3)">/${totalGlasses}</span>
                        <span class="text-[11px] font-bold" style="color:var(--v-fg2)">glasses</span>
                    </div>

                    <div data-fp-water-droplets class="fp-water-droplets-row flex items-center flex-wrap gap-1">
                        ${buildDropletsHtml()}
                    </div>

                    <div class="flex items-center gap-2 pt-0.5" data-fp-stop="1">
                        <button type="button" data-fp-water-minus data-fp-click="removeWaterGlass" ${intakeMl <= 0 ? 'disabled' : ''} class="fp-water-step-btn w-8 h-8 rounded-full border flex items-center justify-center text-xs font-black transition active:scale-90 disabled:opacity-35 disabled:cursor-not-allowed" style="border-color:var(--v-bdr2);background:var(--v-bg1);color:var(--v-fg);" title="Remove 1 glass (-${glassMl} ml)" aria-label="Remove one glass">
                            <i class="fa-solid fa-minus"></i>
                        </button>
                        <button type="button" data-fp-water-plus data-fp-click="logWaterGlass" class="v-accent-btn fp-water-step-btn h-8 px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-black shadow-md transition active:scale-90 hover:opacity-95" title="Drink 1 glass (+${glassMl} ml)" aria-label="Drink one glass">
                            <i class="fa-solid fa-plus text-[10px]"></i>
                            <span>Drink</span>
                        </button>
                        <span data-fp-water-sub class="text-[10px] font-semibold truncate" style="color:var(--v-fg3)">${goalReached ? 'Daily hydration goal reached!' : `${glassMl} ml per glass`}</span>
                    </div>
                </div>

                <div class="fp-water-glass-col shrink-0 flex flex-col items-center gap-1 pr-1">
                    <div class="fp-water-glass-shell relative overflow-hidden" aria-hidden="true">
                        <div class="fp-water-glass-shine"></div>
                        <div class="fp-water-liquid-fill" data-empty="${prevPct <= 0 ? '1' : '0'}" data-full="${prevPct >= 100 ? '1' : '0'}" style="height:${prevPct}%">
                            <svg class="fp-water-wave-svg" viewBox="0 0 120 14" preserveAspectRatio="none">
                                <path d="M0,7 C10,4.2 20,4.2 30,7 C40,9.8 50,9.8 60,7 C70,4.2 80,4.2 90,7 C100,9.8 110,9.8 120,7 L120,14 L0,14 Z" fill="currentColor"></path>
                            </svg>
                        </div>
                        <span data-fp-water-pct data-in-liquid="${fillPct >= 42 ? '1' : '0'}" class="fp-water-glass-pct relative z-10 text-[10px] font-black tabular-nums">${fillPct}%</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    const newlyMountedFill = box.querySelector('.fp-water-liquid-fill');
    if (newlyMountedFill) {
        newlyMountedFill.dataset.targetPct = String(fillPct);
        newlyMountedFill.dataset.empty = fillPct <= 0 ? '1' : '0';
        newlyMountedFill.dataset.full = fillPct >= 100 ? '1' : '0';
        if (prevPct !== fillPct) {
            requestAnimationFrame(() => {
                if (newlyMountedFill.isConnected) {
                    newlyMountedFill.style.height = `${newlyMountedFill.dataset.targetPct || fillPct}%`;
                }
            });
        }
    }
}

function renderDashboardNextUpRow() {
    renderDashboardNextTaskCard(false);
    renderDashboardNextHabitCard(false);
}

// =========================================================================
// THEME & CUSTOM PALETTE ENGINE (Applies to White Mode & Dark Mode)
// =========================================================================
function fpRecordAppearancePrefsMutation() {
    try {
        if (typeof window.fpRecordMutation === 'function' && window.appState) {
            window.fpRecordMutation('prefs_update', 'appearance', null, {
                theme: window.appState.theme || 'dark',
                solidTheme: window.appState.solidTheme || 'obsidian',
                accentColor: window.appState.accentColor || '#6366f1',
                customBgColor: window.appState.customBgColor || '#090a0f',
                liquidEffect: Boolean(window.appState.liquidEffect),
                performanceMode: Boolean(window.appState.performanceMode),
                uiScale: Number(window.appState.uiScale) || 0,
                profileThemePalette: window.appState.profileThemePalette || null,
                _explicitProfileThemeChosen: Boolean(window.appState._explicitProfileThemeChosen || window.appState.solidTheme === 'profile')
            });
        }
    } catch (_) {}
}
window.fpRecordAppearancePrefsMutation = fpRecordAppearancePrefsMutation;

function setSolidTheme(themeId) {
    window.appState.solidTheme = themeId;
    window.appState._explicitProfileThemeChosen = (themeId === 'profile');

    // If user clicks Pure White, switch surface mode to White ('light').
    // If user clicks Pure Black, switch surface mode to Dark ('dark').
    // Otherwise, preserve the user's current Dark or White surface mode so any palette works in White Mode too!
    if (themeId === 'purewhite') {
        window.appState.theme = 'light';
    } else if (themeId === 'pureblack') {
        window.appState.theme = 'dark';
    }

    const curAvatar = window.appState.user?.avatarDataUrl || '';
    const curSig = typeof window.fpGetAvatarPaletteSig === 'function' ? window.fpGetAvatarPaletteSig(curAvatar) : '';
    const paletteMatchesAvatar = Boolean(
        window.appState.profileThemePalette &&
        (!curAvatar || !curSig || window.appState.profileThemePalette.sourceAvatarSig === curSig)
    );
    const rawFound = FP_THEMES.find(t => t.id === themeId);
    const found = (typeof getResolvedThemePalette === 'function') ? getResolvedThemePalette(rawFound) : rawFound;
    if (found && found.accent) {
        window.appState.accentColor = found.accent;
    }

    // Preserve liquid mode last state (do NOT reset back to off)
    applyLiquidGlass(Boolean(window.appState.liquidEffect), true);
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    if (themeId === 'profile' && curAvatar && !paletteMatchesAvatar && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        // Re-extract palette for the current avatar and re-record appearance mutation so cloud sync never restores an older avatar's palette
        window.analyzeAvatarPaletteFromUrl(curAvatar, true).then(() => {
            if (window.appState?.solidTheme === 'profile') {
                fpRecordAppearancePrefsMutation();
                saveState(true);
            }
        }).catch(() => {});
    }
    saveState();
    renderThemePalettes();
    const label = found ? found.name : 'Theme';
    const modeStr = window.appState.theme === 'light' ? 'White Mode' : 'Dark Mode';
    const liquidStr = window.appState.liquidEffect ? ' (Liquid Glass ON)' : '';
    showNotification("Theme Applied", `Applied ${label} palette in ${modeStr}${liquidStr}.`, "info");
}

function setSurfaceMode(mode) {
    const nextMode = (mode === 'light') ? 'light' : 'dark';
    const rootEl = document.documentElement;
    rootEl.classList.add('fp-theme-animating');
    clearTimeout(window._fpThemeAnimTimer);
    window._fpThemeAnimTimer = setTimeout(() => rootEl.classList.remove('fp-theme-animating'), 360);

    window.appState.theme = nextMode;
    if (nextMode === 'light' && window.appState.solidTheme === 'pureblack') {
        window.appState._lastDarkSolidTheme = 'pureblack';
        window.appState.solidTheme = 'purewhite';
    } else if (nextMode === 'dark' && window.appState.solidTheme === 'purewhite') {
        window.appState.solidTheme = (window.appState._lastDarkSolidTheme && window.appState._lastDarkSolidTheme !== 'purewhite')
            ? window.appState._lastDarkSolidTheme
            : 'pureblack';
    }
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();

    const activeIconId = nextMode === 'light' ? 'surface-mode-light-icon' : 'surface-mode-dark-icon';
    const activeIcon = document.getElementById(activeIconId);
    if (activeIcon) {
        activeIcon.classList.remove('is-pop');
        void activeIcon.offsetWidth;
        activeIcon.classList.add('is-pop');
        setTimeout(() => activeIcon.classList.remove('is-pop'), 420);
    }

    showNotification(
        nextMode === 'light' ? "White Mode Active" : "Dark Mode Active",
        nextMode === 'light'
            ? "All theme & accent palettes now apply directly to White Mode!"
            : "Switched surface to Dark Mode.",
        "info"
    );
}

function normalizeHexColorInput(rawHex) {
    if (!rawHex) return null;
    let c = String(rawHex).trim();
    if (!c.startsWith('#')) c = '#' + c;
    if (/^#[0-9A-Fa-f]{3}$/.test(c)) {
        c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    }
    if (/^#[0-9A-Fa-f]{6}$/.test(c)) {
        return c.toLowerCase();
    }
    return null;
}

function setAccentColor(hex) {
    const val = normalizeHexColorInput(hex);
    if (!val) return;
    window.appState.accentColor = val;
    applyThemeVariables();
    if (typeof syncTimerModeAccentUI === 'function') syncTimerModeAccentUI();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();
}

function setAccentColorLive(hex) {
    const val = normalizeHexColorInput(hex);
    if (val) {
        setAccentColor(val);
    }
}
window.setAccentColorLive = setAccentColorLive;

function setCustomBgColor(hex) {
    if (!hex) return;
    let val = hex.trim();
    if (!val.startsWith('#')) val = '#' + val;
    window.appState.customBgColor = val;
    window.appState.solidTheme = 'custom';
    window.appState.theme = isHexLight(val) ? 'light' : 'dark';
    // Preserve liquid mode last state (do NOT reset back to off)
    applyLiquidGlass(Boolean(window.appState.liquidEffect), true);
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
        applyThemeVariables();
        fpRecordAppearancePrefsMutation();
        saveState();
        renderThemePalettes();
    }
}


function toggleExeRunAtStartup(forceValue) {
    if (typeof forceValue === 'boolean') {
        window.appState.exeRunAtStartup = forceValue;
    } else {
        window.appState.exeRunAtStartup = !Boolean(window.appState.exeRunAtStartup);
    }
    if (typeof syncExeDesktopBridge === 'function') syncExeDesktopBridge();
    saveState();
    renderThemePalettes();
    showNotification(
        window.appState.exeRunAtStartup ? "Run at Startup: ON 🚀" : "Run at Startup: OFF",
        window.appState.exeRunAtStartup
            ? "FocusPulse will launch automatically when Windows starts."
            : "FocusPulse will no longer auto-launch at Windows startup.",
        "info"
    );
}

function toggleExeCloseToTray(forceValue) {
    if (typeof forceValue === 'boolean') {
        window.appState.exeCloseToTray = forceValue;
    } else {
        window.appState.exeCloseToTray = !(window.appState.exeCloseToTray !== false);
    }
    window.appState.exeCloseToTrayUserSet = true;
    if (typeof syncExeDesktopBridge === 'function') syncExeDesktopBridge();
    saveState();
    renderThemePalettes();
    showNotification(
        window.appState.exeCloseToTray ? "Move to Tray on Close: ON 📥" : "Move to Tray on Close: OFF",
        window.appState.exeCloseToTray
            ? "Closing the window will minimize FocusPulse to the system tray so Pomodoro keeps running."
            : "Closing the window will exit FocusPulse completely.",
        "info"
    );
}

window.exitAppCompletelyAfterSync = async function() {
    try {
        if (window.syncTimeout) {
            clearTimeout(window.syncTimeout);
            window.syncTimeout = null;
        }
        if (window.appState) {
            window.appState.updatedAt = Date.now();
            if (typeof saveState === 'function') {
                saveState(false);
            }
            if (window.appState.authEmail && typeof window.firebaseSyncToCloud === 'function') {
                const stateClone = JSON.parse(JSON.stringify(window.appState));
                await Promise.race([
                    Promise.resolve(window.firebaseSyncToCloud(stateClone)),
                    new Promise(r => setTimeout(r, 3500))
                ]);
            }
        }
    } catch (e) {}

    if (window.__TAURI__?.core?.invoke) {
        try {
            await window.__TAURI__.core.invoke('exit_app_completely');
            return;
        } catch (e) {}
    }
    if (window.__TAURI__?.window?.getCurrentWindow) {
        try {
            await window.__TAURI__.window.getCurrentWindow().close();
            return;
        } catch (e) {}
    }
    if (window.focusPulseDesktop?.windowControl) {
        try {
            window.focusPulseDesktop.windowControl('close');
            return;
        } catch (e) {}
    }
    window.close();
};

function togglePerformanceMode(forceValue) {
    if (typeof forceValue === 'boolean') {
        window.appState.performanceMode = forceValue;
    } else {
        window.appState.performanceMode = !Boolean(window.appState.performanceMode);
    }
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();
    if (typeof startDashboardNextUpSlider === 'function') {
        startDashboardNextUpSlider();
    }
    showNotification(
        window.appState.performanceMode ? "Low-Spec / Eco Mode Enabled ⚡" : "Low-Spec / Eco Mode Disabled",
        window.appState.performanceMode
            ? "GPU blurs, shadows, transitions & background auto-sliders paused for maximum FPS & battery."
            : "Standard visual animations, shadows & 5s dashboard sliders restored.",
        "info"
    );
}

function changeUiScale(delta) {
    const current = Number(window.appState.uiScale) || 0;
    const next = delta === 0 ? 0 : Math.max(-5, Math.min(5, current + Number(delta)));
    window.appState.uiScale = next;
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();
    if (typeof detectAndApplyPlatformUI === 'function') detectAndApplyPlatformUI();
    const pct = 100 + (next * 5);
    showNotification(
        `Interface Scale: ${pct}%`,
        next === 0 ? "Restored regular default interface scaling." : `Scaled entire interface typography & layout to ${pct}% (${next > 0 ? '+' + next : next}).`,
        "info"
    );
}

function setUiScaleDirect(stepVal) {
    const next = Math.max(-5, Math.min(5, parseInt(stepVal, 10) || 0));
    window.appState.uiScale = next;
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();
    if (typeof detectAndApplyPlatformUI === 'function') detectAndApplyPlatformUI();
}

function renderThemePalettes() {
    const state = window.appState;
    const sTheme = state.solidTheme || 'obsidian';
    const accent = state.accentColor || '#5f5bf6';
    const customBg = state.customBgColor || '#0c0b0b';
    const isLiquid = Boolean(state.liquidEffect);
    const isWhiteMode = (state.theme === 'light') || (sTheme === 'purewhite');

    // Update Theme Toggle Icons (Sun in Light Mode, Moon in Dark Mode)
    ['side-theme-toggle-icon', 'mobile-theme-toggle-icon', 'quick-theme-toggle-icon', 'modal-theme-toggle-icon'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            if (isWhiteMode) {
                el.className = 'fa-solid fa-sun text-amber-500 text-sm w-5 text-center shrink-0';
            } else {
                el.className = 'fa-solid fa-moon text-indigo-400 text-sm w-5 text-center shrink-0';
            }
        }
    });

    // Update Surface Mode animated spring segmented pill
    const btnDarkSurf = document.getElementById('surface-mode-dark-btn');
    const btnLightSurf = document.getElementById('surface-mode-light-btn');
    if (btnDarkSurf && btnLightSurf) {
        if (isWhiteMode) {
            btnLightSurf.className = "relative z-[1] px-3.5 py-1.5 rounded-full text-xs font-extrabold transition flex items-center gap-1.5";
            btnLightSurf.style.color = 'var(--v-accent-fg, #ffffff)';
            btnDarkSurf.className = "relative z-[1] px-3.5 py-1.5 rounded-full text-xs font-bold transition opacity-75 hover:opacity-100 flex items-center gap-1.5";
            btnDarkSurf.style.color = 'var(--v-fg)';
        } else {
            btnDarkSurf.className = "relative z-[1] px-3.5 py-1.5 rounded-full text-xs font-extrabold transition flex items-center gap-1.5";
            btnDarkSurf.style.color = 'var(--v-accent-fg, #ffffff)';
            btnLightSurf.className = "relative z-[1] px-3.5 py-1.5 rounded-full text-xs font-bold transition opacity-75 hover:opacity-100 flex items-center gap-1.5";
            btnLightSurf.style.color = 'var(--v-fg)';
        }
        if (typeof window.fpSyncSpringPill === 'function') {
            requestAnimationFrame(() => {
                window.fpSyncSpringPill('surface-mode-seg-track', 'surface-mode-seg-pill', isWhiteMode ? btnLightSurf : btnDarkSurf, false);
            });
        }
    }

    // 1. Render Theme Preset Grid (in Settings View AND in Settings Modal)
    ['fp-theme-grid', 'modal-fp-theme-grid'].forEach(gridId => {
        const gridEl = document.getElementById(gridId);
        if (!gridEl) return;
        gridEl.innerHTML = FP_THEMES.map(rawT => {
            const t = (typeof getResolvedThemePalette === 'function') ? getResolvedThemePalette(rawT) : rawT;
            const isSelected = (sTheme === t.id);
            const previewBg = isWhiteMode ? (t.lightBg || '#ffffff') : t.bg;
            const previewCard = isWhiteMode ? (t.lightCard || '#f8fafc') : t.cardBg;
            const subtitle = (t.id === 'profile' && !(window.appState && window.appState.profileThemePalette))
                ? 'Set a photo to extract colors'
                : t.desc;
            const safeThemeId = escapeHtml(t.id);
            return `
                <div data-fp-click="setSolidTheme" data-fp-arg0="${safeThemeId}"
                     class="v-theme-card ${isSelected ? 'active' : ''}">
                    <div class="flex items-center gap-1.5 mb-2.5">
                        <span style="width:14px;height:14px;border-radius:50%;background:${escapeHtml(previewBg)};border:1px solid rgba(150,150,150,0.4);display:inline-block;" title="Canvas"></span>
                        <span style="width:14px;height:14px;border-radius:50%;background:${escapeHtml(previewCard)};border:1px solid rgba(150,150,150,0.4);display:inline-block;" title="Card"></span>
                        <span style="width:14px;height:14px;border-radius:50%;background:${escapeHtml(t.accent)};border:1px solid rgba(150,150,150,0.4);display:inline-block;" title="Primary"></span>
                        ${t.secondary ? `<span style="width:14px;height:14px;border-radius:50%;background:${escapeHtml(t.secondary)};border:1px solid rgba(150,150,150,0.4);display:inline-block;" title="Secondary"></span>` : ''}
                    </div>
                    <div class="flex items-center justify-between w-full">
                        <span class="text-xs font-extrabold" style="color:var(--v-fg)">${escapeHtml(t.name)}</span>
                        ${isSelected ? '<i class="fa-solid fa-circle-check text-[11px]" style="color:var(--v-accent)"></i>' : ''}
                    </div>
                    <span class="text-[10.5px] mt-0.5" style="color:var(--v-fg2)">${escapeHtml(subtitle)}${isWhiteMode && t.id !== 'pureblack' ? ' (White Tint)' : ''}</span>
                </div>
            `;
        }).join('');
    });

    // 3. Render Accent Color Palette Swatches (Adaptive in White Mode)
    ['fp-accent-swatches', 'modal-fp-accent-swatches'].forEach(containerId => {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = FP_ACCENTS.map(acc => {
            const swatchColor = (isWhiteMode && acc.lightValue && isHexLight(acc.value)) ? acc.lightValue : acc.value;
            const safeSwatch = /^#[0-9a-fA-F]{3,8}$/.test(String(swatchColor || '').trim()) ? String(swatchColor).trim() : '#5f5bf6';
            const isSelected = accent.toLowerCase() === safeSwatch.toLowerCase() || accent.toLowerCase() === acc.value.toLowerCase();
            return `
                <button type="button"
                    class="fp-color-swatch-btn"
                    data-fp-click="setAccentColor" data-fp-arg0="${safeSwatch}"
                    title="${escapeHtml(acc.label)} (${safeSwatch})"
                    style="width:28px;height:28px;border-radius:50%;background:${safeSwatch} !important;background-color:${safeSwatch} !important;border:${isSelected ? '2px solid var(--v-fg)' : '1px solid rgba(150,150,150,0.4)'};outline:${isSelected ? '2px solid var(--v-accent)' : 'none'};outline-offset:2px;cursor:pointer;transition:transform 0.15s ease;">
                </button>
            `;
        }).join('');
    });

    ['accent-hex-input', 'modal-accent-hex-input', 'ob-accent-hex-input'].forEach(id => {
        const el = document.getElementById(id);
        if (el && document.activeElement !== el) el.value = accent;
    });
    ['accent-color-picker', 'modal-accent-color-picker', 'ob-accent-color-picker'].forEach(id => {
        const el = document.getElementById(id);
        if (el && /^#[0-9A-Fa-f]{6}$/.test(accent)) el.value = accent;
    });

    // 4. Update Eco Mode & UI Scale indicators across Settings, Topbar, Sidebar & Quick Settings Modal
    const isPerf = Boolean(state.performanceMode);
    const ecoBadge = document.getElementById('sidebar-eco-badge');
    if (ecoBadge) {
        if (isPerf) ecoBadge.classList.remove('hidden');
        else ecoBadge.classList.add('hidden');
    }
    const topEcoBadge = document.getElementById('topbar-eco-badge');
    if (topEcoBadge) {
        if (isPerf) {
            topEcoBadge.classList.remove('hidden');
            topEcoBadge.classList.add('inline-flex');
        } else {
            topEcoBadge.classList.add('hidden');
            topEcoBadge.classList.remove('inline-flex');
        }
    }
    const perfCheck = document.getElementById('perf-mode-checkbox');
    if (perfCheck) perfCheck.checked = isPerf;

    ['perf-mode-switch-btn', 'modal-perf-mode-switch-btn'].forEach(btnId => {
        const sw = document.getElementById(btnId);
        if (sw) {
            sw.classList.toggle('active', isPerf);
            sw.setAttribute('aria-checked', isPerf ? 'true' : 'false');
        }
    });

    const perfStatusBadge = document.getElementById('perf-mode-status-badge');
    if (perfStatusBadge) {
        perfStatusBadge.innerText = isPerf ? 'ON • ECO ACTIVE' : 'OFF';
        perfStatusBadge.style.color = isPerf ? 'var(--v-accent-fg)' : 'var(--v-fg2)';
        perfStatusBadge.style.background = isPerf ? 'var(--v-accent)' : 'var(--v-bg2)';
        perfStatusBadge.style.borderColor = isPerf ? 'var(--v-accent)' : 'var(--v-bdr3)';
    }
    const perfFpsHint = document.getElementById('perf-mode-fps-hint');
    if (perfFpsHint) {
        perfFpsHint.innerText = isPerf ? 'Max FPS • Animations Paused' : 'Standard Visuals';
        perfFpsHint.style.color = isPerf ? 'var(--v-accent)' : 'var(--v-fg3)';
    }

    const scale = Math.max(-5, Math.min(5, Number(state.uiScale) || 0));
    const scalePct = 100 + (scale * 5);
    const scaleText = scale === 0 ? 'Default scale (100%)' : `Step ${scale > 0 ? '+' + scale : scale} (${scalePct}% interface zoom)`;
    ['ui-scale-label', 'modal-ui-scale-label'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = scaleText;
    });
    ['ui-scale-val', 'modal-ui-scale-val'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = `${scalePct}%`;
    });
    const scaleSlider = document.getElementById('ui-scale-slider');
    if (scaleSlider && document.activeElement !== scaleSlider) {
        scaleSlider.value = String(scale);
    }


    // Sync Desktop .EXE 2-option switches (Run at Startup & Move to Tray on Close)
    const isExeStartup = Boolean(state.exeRunAtStartup);
    const isExeTray = state.exeCloseToTray !== false;
    ['exe-startup-switch-btn', 'modal-exe-startup-switch-btn'].forEach(btnId => {
        const sw = document.getElementById(btnId);
        if (sw) {
            sw.classList.toggle('active', isExeStartup);
            sw.setAttribute('aria-checked', isExeStartup ? 'true' : 'false');
        }
    });
    ['exe-tray-switch-btn', 'modal-exe-tray-switch-btn'].forEach(btnId => {
        const sw = document.getElementById(btnId);
        if (sw) {
            sw.classList.toggle('active', isExeTray);
            sw.setAttribute('aria-checked', isExeTray ? 'true' : 'false');
        }
    });

    // 5. Update Liquid Mode status banner
    const modeBanner = document.getElementById('liquid-mode-status-banner');
    if (modeBanner) {
        const surfaceName = isWhiteMode ? 'White Mode' : 'Dark Mode';
        if (isLiquid) {
            modeBanner.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-cyan-500 mr-1.5"></i> <strong>Liquid Glass Mode is ON (${surfaceName})</strong> — translucent frosted glass & gradients are active, with accent palette <code class="px-1.5 py-0.5 rounded text-[10px]" style="background:var(--v-bg3)">${accent}</code>.`;
        } else {
            const activeThemeObj = FP_THEMES.find(t => t.id === sTheme);
            const tName = activeThemeObj ? activeThemeObj.name : 'Custom Theme';
            modeBanner.innerHTML = `<i class="fa-solid fa-palette mr-1.5" style="color:var(--v-accent)"></i> <strong>Solid Theme Mode is ACTIVE (${tName} • ${surfaceName})</strong> — zero gradients, zero blur/transparency, using accent palette <code class="px-1.5 py-0.5 rounded text-[10px]" style="background:var(--v-bg3)">${accent}</code>.`;
        }
    }
}

window.updateUI = function() {
    if (typeof checkDailyHydrationReset === "function") checkDailyHydrationReset();
    sweepCompletedTasksToHistory();
    if (typeof sweepCompletedHabitsToHistory === "function") sweepCompletedHabitsToHistory();
    if (typeof updateOnboardingAccountStatusUI === "function") updateOnboardingAccountStatusUI();
    if (typeof refreshOnboardingWelcomeUI === "function") refreshOnboardingWelcomeUI();
    if (typeof refreshOnboardingStepAAvatarUI === "function") refreshOnboardingStepAAvatarUI();
    const state = window.appState;
    const savedGuest = (state.userType !== 'authenticated' && typeof getSavedLocalGuestName === 'function') ? getSavedLocalGuestName() : '';
    const invalidNames = ['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Friend', ''];
    if (savedGuest && state.user && (!state.user.name || invalidNames.includes(state.user.name.trim()))) {
        state.user.name = savedGuest;
        state.user.isCustomName = true;
    }
    if (state.userType === 'authenticated' && state.authEmail && state.user && (!state.user.name || invalidNames.includes(state.user.name.trim()))) {
        try {
            const perEmailName = localStorage.getItem(`focuspulse_custom_name_${state.authEmail.trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_')}`);
            if (perEmailName && perEmailName.trim()) {
                state.user.name = perEmailName.trim();
                state.user.isCustomName = true;
            }
        } catch (e) {}
    }
    const curNm = (state.user && state.user.name) ? state.user.name.trim() : '';
    const isAnonPlaceholder = ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(curNm);
    const rawName = (curNm && !isAnonPlaceholder) ? curNm : '';
    const fullName = rawName;
    const firstName = fullName ? fullName.split(' ')[0] : '';
    const initials = fullName ? (fullName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP') : 'FP';

    const headerNameEl = document.getElementById('header-user-name');
    const accNameInput = document.getElementById('account-name-input');
    const accSubjInput = document.getElementById('account-subjects-input');
    const inlineAccName = document.getElementById('inline-profile-name-input');
    const inlineAccSubj = document.getElementById('inline-profile-subjects-input');

    if (headerNameEl) {
        headerNameEl.innerText = firstName;
        headerNameEl.classList.toggle('hidden', !firstName);
    }
    if (accNameInput && document.activeElement !== accNameInput) accNameInput.value = fullName;
    if (accSubjInput && document.activeElement !== accSubjInput) accSubjInput.value = state.user.subjects || '';
    if (inlineAccName && document.activeElement !== inlineAccName) inlineAccName.value = fullName;
    if (inlineAccSubj && document.activeElement !== inlineAccSubj) inlineAccSubj.value = state.user.subjects || '';

    const profNameEl = document.getElementById('profile-view-name');
    const profSubjEl = document.getElementById('profile-view-subjects');
    const profAvatarEl = document.getElementById('profile-view-avatar');
    const headerAvatarEl = document.getElementById('header-user-avatar');
    const botNavAvatarEl = document.getElementById('bot-nav-account-icon-wrap');
    const removeAvatarBtn = document.getElementById('inline-profile-remove-avatar-btn');
    const presetAvatarsRow = document.getElementById('account-preset-avatars-row');
    const homeGreetingEl = document.getElementById('home-greeting-name');

    const avatarUrl = (state.user && state.user.avatarDataUrl) ? state.user.avatarDataUrl : '';
    const formatThreeCourseSummary = (list, fallbackStr) => {
        const names = (Array.isArray(list) ? list : []).map(c => c && c.name).filter(Boolean);
        if (names.length > 3) return `${names.slice(0, 3).join(', ')}...`;
        if (names.length > 0) return names.join(', ');
        return fallbackStr || 'No courses listed yet';
    };

    if (profNameEl) profNameEl.innerText = fullName || (state.userType === 'authenticated' ? (state.authEmail || 'No name set') : 'Authentication Required');
    if (profSubjEl) {
        const listForSubj = Array.isArray(state.courses) ? state.courses : [];
        profSubjEl.innerText = formatThreeCourseSummary(listForSubj, state.user.subjects);
        profSubjEl.title = listForSubj.map(c => c.name).filter(Boolean).join(', ') || state.user.subjects || '';
    }
    const safeAvatarUrl = (typeof window.fpSanitizeImageUrl === 'function')
        ? window.fpSanitizeImageUrl(avatarUrl)
        : (avatarUrl || '');
    if (profAvatarEl) {
        if (safeAvatarUrl) {
            profAvatarEl.innerHTML = `<img src="${escapeHtml(safeAvatarUrl)}" alt="Profile Picture" class="w-full h-full object-cover rounded-full">`;
        } else {
            profAvatarEl.innerText = initials;
        }
    }
    if (headerAvatarEl) {
        if (safeAvatarUrl) {
            headerAvatarEl.innerHTML = `<img src="${escapeHtml(safeAvatarUrl)}" alt="" class="w-full h-full object-cover rounded-full">`;
        } else {
            headerAvatarEl.innerText = initials;
        }
    }
    if (botNavAvatarEl) {
        if (safeAvatarUrl) {
            botNavAvatarEl.innerHTML = `<img src="${escapeHtml(safeAvatarUrl)}" alt="" class="w-full h-full object-cover rounded-full border" style="border-color:var(--v-accent)">`;
        } else {
            botNavAvatarEl.innerHTML = `<i class="fa-solid fa-user-circle text-sm"></i>`;
        }
    }
    if (removeAvatarBtn) {
        removeAvatarBtn.classList.toggle('hidden', !safeAvatarUrl);
    }
    if (presetAvatarsRow && Array.isArray(window.FP_PRESET_AVATARS)) {
        const presets = window.FP_PRESET_AVATARS;
        const bgs = window.FP_PRESET_BACKGROUNDS || [];
        const currentEmoji = (window.appState.user && window.appState.user.avatarEmoji) || window.selectedAvatarIconEmoji || '🧑‍🚀';
        presetAvatarsRow.innerHTML = `
            <div class="w-full space-y-2.5 pt-1">
                <div class="flex items-center justify-between">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg2)">12 Avatar Presets</span>
                    <span class="text-[10px] font-bold" style="color:var(--v-accent)">Choose Icon</span>
                </div>
                <div id="account-preset-avatars-grid" class="fp-preset-grid-6 grid grid-cols-6 gap-2 w-full">
                    ${presets.map(av => {
                        const isSel = (currentEmoji === av.emoji) || (avatarUrl === av.dataUrl);
                        return `<button type="button" data-fp-click="selectPresetAvatar" data-fp-arg0="${av.emoji}" data-fp-arg1="${av.dataUrl}"
                            class="fp-color-swatch-btn aspect-square w-full rounded-full overflow-hidden border-2 transition hover:scale-110 flex items-center justify-center p-0.5 shadow-sm"
                            style="border-color:${isSel ? 'var(--v-accent)' : 'transparent'};background:var(--v-bg2);transform:${isSel ? 'scale(1.08)' : 'scale(1)'};"
                            title="${escapeHtml(av.label)}">
                            <img src="${av.dataUrl}" alt="${escapeHtml(av.label)}" class="w-full h-full object-cover rounded-full">
                        </button>`;
                    }).join('')}
                </div>

                <div class="flex items-center justify-between pt-1">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg2)">12 Background Gradients</span>
                    <span class="text-[10px] font-bold" style="color:var(--v-fg3)">Tint Avatar</span>
                </div>
                <div id="account-preset-bgs-grid" class="fp-preset-grid-6 grid grid-cols-6 gap-2.5 w-full">
                    ${bgs.map((bg, idx) => {
                        const isBgSel = window.selectedAvatarBgIndex === idx;
                        return `<button type="button" data-fp-click="applyPresetAvatarBackground" data-fp-arg0="${idx}" data-fp-argtypes="num"
                            class="fp-color-swatch-btn aspect-square w-full rounded-full border-2 transition hover:scale-110 shadow-sm flex items-center justify-center"
                            style="background:linear-gradient(135deg, ${bg.bg1}, ${bg.bg2});background-image:linear-gradient(135deg, ${bg.bg1}, ${bg.bg2});border-color:${isBgSel ? 'var(--v-accent)' : 'rgba(255,255,255,0.22)'};transform:${isBgSel ? 'scale(1.10)' : 'scale(1)'};"
                            title="${escapeHtml(bg.name || bg.label || 'Gradient')}">
                        </button>`;
                    }).join('')}
                </div>
            </div>
        `;
    }
    const recentUploadsBox = document.getElementById('account-recent-uploads-box');
    if (recentUploadsBox) {
        const recentUploads = (typeof window.getRecentUploadedAvatars === 'function')
            ? window.getRecentUploadedAvatars()
            : [];
        recentUploadsBox.innerHTML = `
            <div class="flex items-center justify-between">
                <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg2)">Custom Uploads</span>
                <span class="text-[10px] font-bold" style="color:var(--v-fg3)">Last 6 Profiles</span>
            </div>
            <div id="account-recent-uploads-grid" class="fp-preset-grid-6 grid grid-cols-6 gap-2.5 w-full">
                ${Array.from({ length: 6 }, (_, slotIdx) => {
                    const rawUpUrl = recentUploads[slotIdx] || '';
                    const upUrl = (typeof window.fpSanitizeImageUrl === 'function')
                        ? window.fpSanitizeImageUrl(rawUpUrl)
                        : rawUpUrl;
                    if (upUrl) {
                        const isUpSel = (safeAvatarUrl === upUrl);
                        return `<button type="button" data-fp-click="selectRecentUploadedAvatar" data-fp-arg0="${slotIdx}" data-fp-argtypes="num"
                            class="fp-color-swatch-btn fp-recent-upload-slot aspect-square w-full rounded-full overflow-hidden border-2 transition hover:scale-110 shadow-sm flex items-center justify-center p-0"
                            style="border-color:${isUpSel ? 'var(--v-accent)' : 'rgba(255,255,255,0.28)'};background:var(--v-bg2);transform:${isUpSel ? 'scale(1.08)' : 'scale(1)'};"
                            title="Select custom uploaded profile ${slotIdx + 1}">
                            <img src="${escapeHtml(upUrl)}" alt="Custom profile ${slotIdx + 1}" class="w-full h-full object-cover rounded-full">
                        </button>`;
                    }
                    return `<span class="fp-recent-upload-slot aspect-square w-full rounded-full border-2 border-dashed flex items-center justify-center opacity-55 pointer-events-none"
                        style="border-color:var(--v-bdr3);background:var(--v-bg1);"
                        aria-hidden="true"></span>`;
                }).join('')}
            </div>
        `;
    }
    const homeHeadingEl = document.getElementById('home-greeting-heading');
    if (homeHeadingEl) {
        homeHeadingEl.innerHTML = firstName
            ? `Welcome back, <span id="home-greeting-name">${escapeHtml(firstName)}</span>! 👋`
            : `Welcome back! <span id="home-greeting-name" class="hidden"></span>👋`;
    } else if (homeGreetingEl) {
        homeGreetingEl.innerText = firstName;
    }
    if (typeof window.updateOnboardingAccountStatusUI === 'function') {
        window.updateOnboardingAccountStatusUI();
    }

    // Sync subjects string from structured courses array (Profile displays up to 3 courses followed by "...")
    const coursesList = Array.isArray(state.courses) ? state.courses : [];
    state.user.subjects = coursesList.map(c => c.name).join(', ');
    if (profSubjEl) {
        profSubjEl.innerText = formatThreeCourseSummary(coursesList, state.user.subjects);
        profSubjEl.title = state.user.subjects || '';
    }
    if (accSubjInput) accSubjInput.value = state.user.subjects || '';
    if (inlineAccSubj) inlineAccSubj.value = state.user.subjects || '';

    // Sidebar Active Courses list — shows custom 2-letter profile picture & separate pending tasks count per subject!
    const sideCoursesEl = document.getElementById('sidebar-courses-list');
    if (sideCoursesEl) {
        if (coursesList.length === 0) {
            sideCoursesEl.innerHTML = `<p class="text-[11px] px-3 py-2" style="color:var(--v-fg3)">No active courses. Click <strong>+ Manage</strong> to add courses.</p>`;
        } else {
            sideCoursesEl.innerHTML = coursesList.map((c, idx) => {
                const twoLetters = (c.code || c.name.slice(0, 2)).slice(0, 2).toUpperCase();
                const cColor = c.color || COURSE_BADGE_COLORS[idx % COURSE_BADGE_COLORS.length] || '#5f5bf6';
                const cRgb = typeof hexToRgb === 'function' ? hexToRgb(cColor) : '95, 91, 246';
                const coursePendingCount = getPendingTaskCountForCourse(c.name);
                const isSelectedCourse = (activeMainTab === 'tasks' && currentTaskCourseFilter === c.name);
                return `
                    <button data-fp-click="filterTasksByCourseFromSidebar" data-fp-arg0="${escapeHtml(c.name)}" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-2xl hover:bg-white/5 transition text-left border ${isSelectedCourse ? '' : 'border-transparent'}" style="${isSelectedCourse ? `border-color:rgba(${cRgb},0.58);background:rgba(${cRgb},0.13);` : ''}">
                        <span class="w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-black uppercase shrink-0" style="background:rgba(${cRgb},0.16);color:${cColor};border:1.5px solid rgba(${cRgb},0.38);">
                            ${escapeHtml(twoLetters)}
                        </span>
                        <span class="flex-1 min-w-0">
                            <span class="block text-xs font-extrabold truncate" style="color:var(--v-fg)">${escapeHtml(c.name)}</span>
                            <span class="block text-[10px] font-semibold" style="color:${coursePendingCount > 0 ? cColor : 'var(--v-fg3)'}">
                                ${coursePendingCount} pending task${coursePendingCount === 1 ? '' : 's'}
                            </span>
                        </span>
                    </button>
                `;
            }).join('');
        }
    }

    // Hydration stats
    const pct = Math.min(100, Math.round(((state.waterIntakeMl || 0) / (state.dailyWaterGoalMl || 2500)) * 100));
    const waterBar = document.getElementById('water-progress-bar');
    const waterStat = document.getElementById('water-stat-text');
    const glassLbl = document.getElementById('glass-size-label');
    const intervalLbl = document.getElementById('water-interval-label');
    if (waterBar) waterBar.style.width = pct + '%';
    if (waterStat) waterStat.innerText = `${state.waterIntakeMl || 0} / ${state.dailyWaterGoalMl || 2500} ml`;
    if (glassLbl) glassLbl.innerText = `${state.glassSizeMl || 250} ml`;
    if (intervalLbl) intervalLbl.innerText = `${state.waterReminderIntervalMin || 90}m`;

    // Focus Time stats
    const hrs = Math.floor((state.timer.totalFocusSecs || 0) / 3600);
    const mins = Math.floor(((state.timer.totalFocusSecs || 0) % 3600) / 60);
    const focusStr = `${hrs}h ${mins}m`;

    const sessionCountEl = document.getElementById('timer-session-count');
    if (sessionCountEl) {
        sessionCountEl.innerText = `Session ${state.timer.sessionCount} of ${state.timerSettings.sessionsTotal || 4}`;
    }

    const countEl = document.getElementById('streak-count');
    if (countEl) countEl.innerText = state.streakCount || 0;

    // Home Quick Snapshot Cards & Account Stats Cards
    const allTasks = state.tasks || [];
    const doneTasksCount = allTasks.filter(t => t.completed).length;
    const pendingTasksCount = allTasks.length - doneTasksCount;
    const todayKey = formatDateKey(new Date());
    const allHabits = state.habits || [];
    const habitsDoneToday = allHabits.filter(h => h.logs && h.logs[todayKey]).length;

    const snapFocus = document.getElementById('home-snap-focus');
    const snapTasks = document.getElementById('home-snap-tasks');
    const snapHabits = document.getElementById('home-snap-habits');
    const snapWater = document.getElementById('home-snap-water');
    if (snapFocus) snapFocus.innerText = focusStr;
    if (snapTasks) snapTasks.innerText = `${pendingTasksCount} Pending`;
    if (snapHabits) snapHabits.innerText = `${habitsDoneToday}/${allHabits.length} Done`;
    if (snapWater) snapWater.innerText = `${pct}% (${state.waterIntakeMl || 0}ml)`;

    const snapFocusBar = document.getElementById('home-snap-focus-bar');
    const snapTasksBar = document.getElementById('home-snap-tasks-bar');
    const snapHabitsBar = document.getElementById('home-snap-habits-bar');
    const snapWaterBar = document.getElementById('home-snap-water-bar');
    const focusBarPct = Math.min(100, Math.round(((state.timer.totalFocusSecs || 0) / 7200) * 100));
    const taskBarPct = allTasks.length > 0 ? Math.round((doneTasksCount / allTasks.length) * 100) : 0;
    const habitBarPct = allHabits.length > 0 ? Math.round((habitsDoneToday / allHabits.length) * 100) : 0;
    if (snapFocusBar) snapFocusBar.style.width = `${Math.max(8, focusBarPct)}%`;
    if (snapTasksBar) snapTasksBar.style.width = `${taskBarPct}%`;
    if (snapHabitsBar) snapHabitsBar.style.width = `${habitBarPct}%`;
    if (snapWaterBar) snapWaterBar.style.width = `${pct}%`;

    const dueTodayCount = allTasks.filter(t => !t.completed && t.dueDate === todayKey).length;
    const sessionsCount = state.timer.sessionsCompleted || 0;
    const waterGoalMl = Math.max(250, Number(state.dailyWaterGoalMl || 2500));
    const snapFocusSub = document.getElementById('home-snap-focus-sub');
    const snapTasksSub = document.getElementById('home-snap-tasks-sub');
    const snapHabitsSub = document.getElementById('home-snap-habits-sub');
    const snapWaterSub = document.getElementById('home-snap-water-sub');
    if (snapFocusSub) snapFocusSub.innerText = `${sessionsCount} session${sessionsCount === 1 ? '' : 's'} logged`;
    if (snapTasksSub) snapTasksSub.innerText = `${doneTasksCount} done • ${dueTodayCount} due today`;
    if (snapHabitsSub) snapHabitsSub.innerText = `${habitBarPct}% complete today`;
    if (snapWaterSub) snapWaterSub.innerText = `Target: ${waterGoalMl} ml`;

    // Update Hero Circular Progress Ring (% Today across Habits, Hydration, and strictly Past/Due-Today Tasks — never penalized by future upcoming tasks)
    const heroRingArc = document.getElementById('home-today-progress-arc');
    const heroRingVal = document.getElementById('home-today-ring-pct-val');
    if (heroRingArc || heroRingVal) {
        const ratios = [];
        if (allHabits.length > 0) ratios.push(habitsDoneToday / allHabits.length);
        ratios.push(Math.min(1, Number(state.waterIntakeMl || 0) / waterGoalMl));
        const histTasks = Array.isArray(state.taskHistory) ? state.taskHistory : [];
        const pastOrTodayTasks = allTasks.filter(t => t && t.dueDate && String(t.dueDate).slice(0, 10) <= todayKey);
        const histCompletedPastOrToday = histTasks.filter(t => t && t.dueDate && String(t.dueDate).slice(0, 10) <= todayKey && t.completedAt && formatDateKey(new Date(t.completedAt)) === todayKey);
        const evalTasks = [...pastOrTodayTasks, ...histCompletedPastOrToday];
        if (evalTasks.length > 0) {
            ratios.push(evalTasks.filter(t => t.completed).length / evalTasks.length);
        }
        const todayRingPct = ratios.length > 0
            ? Math.min(100, Math.max(0, Math.round((ratios.reduce((a, b) => a + b, 0) / ratios.length) * 100)))
            : 0;
        const circumference = 257.61;
        if (heroRingArc) {
            heroRingArc.style.strokeDashoffset = (circumference * (1 - todayRingPct / 100)).toFixed(2);
        }
        if (heroRingVal) {
            const prevRingPct = Number(window._fpHeroRingPrevPct);
            if (!Number.isNaN(prevRingPct) && prevRingPct !== todayRingPct && typeof window.fpAnimateCountText === 'function') {
                window.fpAnimateCountText(heroRingVal, prevRingPct, todayRingPct, '');
            } else {
                heroRingVal.textContent = String(todayRingPct);
            }
            window._fpHeroRingPrevPct = todayRingPct;
        }
    }

    if (typeof renderDashboardHabitsQuickList === 'function') {
        renderDashboardHabitsQuickList();
    }

    if (typeof window.updateFocusContextMeter === 'function') {
        window.updateFocusContextMeter();
    }

    // Account View Counters & Stats Breakdown
    const statFocus = document.getElementById('account-stat-focus');
    const statTasks = document.getElementById('account-stat-tasks');
    const statHabits = document.getElementById('account-stat-habits');
    const statStreak = document.getElementById('account-stat-streak');
    if (statFocus) statFocus.innerText = focusStr;
    if (statTasks) statTasks.innerText = `${doneTasksCount}/${allTasks.length}`;
    if (statHabits) statHabits.innerText = `${habitsDoneToday}/${allHabits.length}`;

    // Container 4: Best Streak (Starts at 0 on first login, strictly tracks real user streaks)
    const curStreak = state.streakCount || 0;
    if (curStreak > (state.bestStreak || 0)) {
        state.bestStreak = curStreak;
    }
    const userBestStreak = state.bestStreak || 0;
    if (statStreak) statStreak.innerText = `${userBestStreak}d`;

    window._fpAccountStatsPeriod = window._fpAccountStatsPeriod || 'monthly';
    window.setAccountStatsPeriod = function(period) {
        window._fpAccountStatsPeriod = (period === 'yearly' || period === 'alltime') ? period : 'monthly';
        renderAccountProductivityStats();
    };
    window.renderAccountProductivityStats = function() {
        const st = window.appState || {};
        const now = new Date();
        const yearPrefix = String(now.getFullYear());
        const monthPrefix = formatDateKey(now).slice(0, 7);
        const period = window._fpAccountStatsPeriod || 'monthly';

        let activeStatsTabBtn = null;
        ['monthly', 'yearly', 'alltime'].forEach(p => {
            const btn = document.getElementById(`profile-stats-tab-${p}`);
            if (!btn) return;
            btn.classList.remove('v-accent-btn');
            btn.style.background = 'transparent';
            if (p === period) {
                btn.style.color = 'var(--v-accent-fg)';
                activeStatsTabBtn = btn;
            } else {
                btn.style.color = 'var(--v-fg2)';
            }
        });
        if (activeStatsTabBtn && typeof window.fpSyncSpringPill === 'function') {
            window.fpSyncSpringPill('account-stats-period-track', 'account-stats-period-pill', activeStatsTabBtn);
        }

        const taskMap = new Map();
        [...(Array.isArray(st.tasks) ? st.tasks : []), ...(Array.isArray(st.taskHistory) ? st.taskHistory : [])].forEach(t => {
            if (t && t.id) taskMap.set(t.id, t);
        });
        const mergedTasks = Array.from(taskMap.values());
        const taskDateKey = (t) => {
            if (t.completed && t.completedAt) return formatDateKey(new Date(t.completedAt));
            return (t.dueDate || (t.createdAt ? formatDateKey(new Date(t.createdAt)) : '')).slice(0, 10);
        };
        const scopedTasks = period === 'monthly'
            ? mergedTasks.filter(t => taskDateKey(t).startsWith(monthPrefix) || (t.dueDate && t.dueDate.startsWith(monthPrefix)))
            : (period === 'yearly'
                ? mergedTasks.filter(t => taskDateKey(t).startsWith(yearPrefix) || (t.dueDate && t.dueDate.startsWith(yearPrefix)))
                : mergedTasks);
        const doneScoped = scopedTasks.filter(t => t.completed).length;
        const taskRatePct = scopedTasks.length > 0 ? Math.round((doneScoped / scopedTasks.length) * 100) : 0;

        const accTaskBar = document.getElementById('account-task-rate-bar');
        const accTaskPct = document.getElementById('account-task-rate-pct');
        const accTaskSub = document.getElementById('account-task-rate-sub');
        if (accTaskBar) accTaskBar.style.width = `${taskRatePct}%`;
        if (accTaskPct) accTaskPct.innerText = `${taskRatePct}%`;
        if (accTaskSub) accTaskSub.innerText = `${doneScoped} of ${scopedTasks.length} tasks completed (${period === 'monthly' ? 'this month' : (period === 'yearly' ? yearPrefix : 'all time')})`;

        const waterGoal = Math.max(250, Number(st.dailyWaterGoalMl || 2500));
        const waterMap = { ...(st.waterHistoryByDate || {}) };
        const todayKeyW = formatDateKey(now);
        if (Number(st.waterIntakeMl || 0) > 0) {
            waterMap[todayKeyW] = Math.max(Number(waterMap[todayKeyW] || 0), Number(st.waterIntakeMl || 0));
        }
        const waterEntries = Object.entries(waterMap).filter(([k, v]) => {
            if (!(Number(v) > 0)) return false;
            if (period === 'monthly') return k.startsWith(monthPrefix);
            if (period === 'yearly') return k.startsWith(yearPrefix);
            return true;
        });
        let waterAvgPct = Math.min(100, Math.round(((st.waterIntakeMl || 0) / waterGoal) * 100));
        let waterTotalMl = st.waterIntakeMl || 0;
        if (waterEntries.length > 0 && (period !== 'monthly' || waterEntries.length > 1 || (waterEntries[0] && waterEntries[0][0] !== todayKeyW))) {
            const pctSum = waterEntries.reduce((s, [, v]) => s + Math.min(100, (Number(v) / waterGoal) * 100), 0);
            waterAvgPct = Math.round(pctSum / waterEntries.length);
            waterTotalMl = waterEntries.reduce((s, [, v]) => s + Number(v), 0);
        }
        const accWaterBar = document.getElementById('account-water-rate-bar');
        const accWaterPct = document.getElementById('account-water-rate-pct');
        const accWaterSub = document.getElementById('account-water-rate-sub');
        if (accWaterBar) accWaterBar.style.width = `${waterAvgPct}%`;
        if (accWaterPct) accWaterPct.innerText = `${waterAvgPct}%`;
        if (accWaterSub) {
            accWaterSub.innerText = waterEntries.length > 1
                ? `${Math.round(waterTotalMl / 1000 * 10) / 10}L across ${waterEntries.length} days`
                : `${st.waterIntakeMl || 0} / ${waterGoal} ml`;
        }

        const listHabits = Array.isArray(st.habits) ? st.habits : [];
        let periodHabitChecks = 0;
        let todayDoneHabits = 0;
        listHabits.forEach(h => {
            const logs = (h && h.logs && typeof h.logs === 'object') ? h.logs : {};
            if (logs[todayKeyW]) todayDoneHabits++;
            Object.keys(logs).forEach(k => {
                if (!logs[k]) return;
                if (period === 'monthly' && !k.startsWith(monthPrefix)) return;
                if (period === 'yearly' && !k.startsWith(yearPrefix)) return;
                periodHabitChecks++;
            });
        });
        const accHabitsTotal = document.getElementById('account-habits-total-done');
        if (accHabitsTotal) accHabitsTotal.innerText = periodHabitChecks;
        const accHabitsTodayRate = document.getElementById('account-habits-today-rate');
        const todayHabitRate = listHabits.length > 0 ? Math.round((todayDoneHabits / listHabits.length) * 100) : 0;
        if (accHabitsTodayRate) accHabitsTodayRate.innerText = `${todayHabitRate}% (${todayDoneHabits}/${listHabits.length})`;
    };
    window.renderAccountProductivityStats();

    // Row 3: 7-Day Logged-In Check-in History with monthly login tally
    const activeMonthKeys = new Set();
    const monthPrefix = formatDateKey(new Date()).slice(0, 7);
    if (state.streakCheckInDates && typeof state.streakCheckInDates === 'object') {
        Object.keys(state.streakCheckInDates).forEach(k => { if (state.streakCheckInDates[k] && k.startsWith(monthPrefix)) activeMonthKeys.add(k); });
    }
    const todayKeyNow = formatDateKey(new Date());
    if (typeof isStreakDateCheckedIn === 'function' && isStreakDateCheckedIn(state, todayKeyNow)) {
        activeMonthKeys.add(todayKeyNow);
    }

    const accMonthTally = document.getElementById('account-monthly-activity-tally');
    if (accMonthTally) {
        const tallyCount = activeMonthKeys.size;
        accMonthTally.innerText = `${tallyCount} logged-in ${tallyCount === 1 ? 'day' : 'days'} this month`;
    }
    const acc7DayDots = document.getElementById('account-7day-history-dots');
    if (acc7DayDots) {
        const daysArr = [];
        const todayDate = new Date();
        const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(todayDate);
            d.setDate(d.getDate() - i);
            const key = formatDateKey(d);
            const isRestored = typeof isStreakDateRestored === 'function'
                ? isStreakDateRestored(state, key)
                : Boolean(state.restoredShieldDateKey && state.restoredShieldDateKey === key);
            const isCheckedIn = typeof isStreakDateCheckedIn === 'function'
                ? isStreakDateCheckedIn(state, key)
                : allHabits.some(h => h.logs && h.logs[key]);
            daysArr.push({
                name: dayNames[d.getDay()],
                dateKey: key,
                isToday: i === 0,
                done: isCheckedIn,
                isRestored: isRestored && !isCheckedIn
            });
        }
        acc7DayDots.innerHTML = daysArr.map(d => {
            const tileClass = d.done
                ? 'bg-emerald-500/20 border border-emerald-500/60 text-emerald-600 dark:text-emerald-400 font-black shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                : (d.isRestored
                    ? 'bg-yellow-400/25 border border-yellow-500/70 text-yellow-600 dark:text-yellow-300 font-black shadow-[0_0_10px_rgba(234,179,8,0.25)]'
                    : 'bg-rose-500/20 border border-rose-500/55 text-rose-600 dark:text-rose-400 font-bold');
            const iconHtml = d.done
                ? '<i class="fa-solid fa-circle-check text-[11px]" aria-hidden="true"></i>'
                : (d.isRestored
                    ? '<i class="fa-solid fa-shield-halved text-[11px]" aria-hidden="true"></i>'
                    : '<i class="fa-solid fa-circle-xmark text-[11px]" aria-hidden="true"></i>');
            const titleText = d.done
                ? (d.isToday ? `${d.dateKey} • Today's streak marked` : `${d.dateKey} • Logged in`)
                : (d.isRestored
                    ? `${d.dateKey} • Restored missed day`
                    : (d.isToday ? `${d.dateKey} • Today not marked yet` : `${d.dateKey} • Missed day`));
            return `
            <div class="flex flex-col items-center gap-1 min-w-0">
                <span class="text-[9px] font-bold ${d.isToday ? 'text-emerald-500 font-extrabold' : 'text-slate-400'}">${d.name}</span>
                <div class="w-full h-7 rounded-lg flex items-center justify-center transition ${tileClass}" title="${titleText}">
                    ${iconHtml}
                </div>
            </div>`;
        }).join('');
    }

    // Row 4: Current Streak and Best Streak
    const accCurStreak = document.getElementById('account-current-streak-val');
    if (accCurStreak) accCurStreak.innerText = `${curStreak}d`;
    const accBestStreak = document.getElementById('account-best-streak-val');
    if (accBestStreak) accBestStreak.innerText = `${userBestStreak}d`;

    const apiKeyInput = document.getElementById('settings-gemini-key');
    if (apiKeyInput && state.geminiApiKey) apiKeyInput.value = state.geminiApiKey;
    const pageApiKeyInput = document.getElementById('page-settings-gemini-key');
    if (pageApiKeyInput && state.geminiApiKey) pageApiKeyInput.value = state.geminiApiKey;

    const soundToggle = document.getElementById('sound-toggle-input');
    if (soundToggle) soundToggle.checked = state.soundEnabled !== false;
    const pageSoundToggle = document.getElementById('page-sound-toggle-input');
    if (pageSoundToggle) pageSoundToggle.checked = state.soundEnabled !== false;

    const pageStreakToggle = document.getElementById('page-streak-toggle-input');
    if (pageStreakToggle) pageStreakToggle.checked = state.showStreak !== false;

    const navTaskBadge = document.getElementById('nav-badge-tasks');
    if (navTaskBadge) {
        navTaskBadge.innerText = pendingTasksCount;
        if (pendingTasksCount > 0) navTaskBadge.classList.remove('hidden');
        else navTaskBadge.classList.add('hidden');
    }

    // Update Task History Corner Button Badge
    const histCount = (state.taskHistory || []).length;
    const histBadge = document.getElementById('task-history-count-badge');
    if (histBadge) {
        histBadge.innerText = histCount;
    }

    renderDashboardNextUpRow();
    if (typeof window.renderDashboardYearlyHeatmap === 'function') window.renderDashboardYearlyHeatmap();
    renderTasksList();
    renderTaskHistoryList();
    renderTimerDisplay();
    renderSchedules();
    renderHabitsSection();
    updateCategoryDropdowns();
    renderCategoryManagerList();
    if (typeof renderCoursesSettingsManager === 'function') renderCoursesSettingsManager();
    if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
    if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    renderThemePalettes();
    if (typeof detectAndApplyPlatformUI === 'function') detectAndApplyPlatformUI();
    if (typeof window.renderZenithDashboardAndProfile === 'function') window.renderZenithDashboardAndProfile();
    if (typeof window.renderDetailedAchievementsScreen === 'function' && activeMainTab === 'achievements') {
        window.renderDetailedAchievementsScreen();
    }
    requestAnimationFrame(() => {
        if (typeof updateTopbarResponsivePriority === 'function') updateTopbarResponsivePriority();
        if (typeof updateHorizontalSliderControls === 'function') {
            updateHorizontalSliderControls('home-quick-actions-strip', 'home-quick-slider-prev', 'home-quick-slider-next');
            updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
        }
        if (typeof updateTaskListScrollDownIndicator === 'function') updateTaskListScrollDownIndicator();
    });
};

function adjustAiCoachHeight() {}

function handleTaskSearchInput(val) {
    currentTaskSearch = (val || '').trim().toLowerCase();
    renderTasksList();
}

function setTaskFilter(filter) {
    currentTaskFilter = filter;
    renderTasksList();
}

// =========================================================================
// TASK TRACKER + 24-HOUR COMPLETED TASK HISTORY VIEW
// =========================================================================
function toggleTaskHistoryView(open) {
    isTaskHistoryOpen = Boolean(open);
    const modalEl = document.getElementById('task-history-modal');
    if (modalEl) {
        if (isTaskHistoryOpen) {
            renderTaskHistoryList();
            modalEl.classList.remove('hidden');
        } else {
            modalEl.classList.add('hidden');
        }
        return;
    }
}

function archiveCompletedTaskNow(taskId) {
    const idx = (window.appState.tasks || []).findIndex(t => t.id === taskId);
    if (idx === -1) return;
    const task = window.appState.tasks[idx];
    const now = Date.now();
    if (!Array.isArray(window.appState.taskHistory)) window.appState.taskHistory = [];
    if (!window.appState.taskHistory.some(h => h && h.id === task.id)) {
        window.appState.taskHistory.unshift({
            ...task,
            completed: true,
            completedAt: task.completedAt || now - (24 * 3600 * 1000),
            archivedAt: now,
            updatedAt: now
        });
    }
    if (task.reminderId && Array.isArray(window.appState.customReminders)) {
        const rem = window.appState.customReminders.find(r => r && r.id === task.reminderId);
        if (rem) {
            rem.archived = true;
            rem.fired = true;
        }
        if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
    }
    window.appState.tasks.splice(idx, 1);
    if (typeof window.fpRecordMutation === 'function') {
        if (task.reminderId) {
            const rem = (window.appState.customReminders || []).find(r => r && r.id === task.reminderId);
            if (rem) {
                rem.archived = true;
                rem.fired = true;
                window.fpRecordMutation('reminder_upsert', rem.id, null, JSON.parse(JSON.stringify(rem)));
            }
        }
        const archivedEntry = window.appState.taskHistory.find(h => h && h.id === task.id);
        if (archivedEntry) {
            const payload = JSON.parse(JSON.stringify(archivedEntry));
            payload._inHistory = true;
            window.fpRecordMutation('task_history_upsert', archivedEntry.id, null, payload);
        }
    }
    saveState();
    window.updateUI();
    showNotification("Moved to Task History", `"${task.title}" was moved to Task History.`, "info");
}

function restoreTaskFromHistory(histId) {
    const idx = (window.appState.taskHistory || []).findIndex(t => String(t.id) === String(histId));
    if (idx === -1) return;
    const item = window.appState.taskHistory[idx];
    window.appState.taskHistory.splice(idx, 1);
    if (!Array.isArray(window.appState.tasks)) window.appState.tasks = [];
    if (item.reminderId && Array.isArray(window.appState.customReminders)) {
        const rem = window.appState.customReminders.find(r => r && r.id === item.reminderId);
        if (rem) {
            rem.archived = false;
            rem.fired = false;
        }
        if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
    }
    const restoredTask = {
        ...item,
        completed: false,
        completedAt: null,
        updatedAt: Date.now()
    };
    delete restoredTask.archivedAt;
    delete restoredTask._inHistory;
    if (!window.appState.tasks.some(t => t && String(t.id) === String(restoredTask.id))) {
        window.appState.tasks.unshift(restoredTask);
    }
    if (window.appState.tombstones && typeof window.appState.tombstones === 'object') {
        if (window.appState.tombstones.taskHistory && window.appState.tombstones.taskHistory[String(histId)]) {
            delete window.appState.tombstones.taskHistory[String(histId)];
        }
        if (window.appState.tombstones.tasks && window.appState.tombstones.tasks[String(restoredTask.id)]) {
            delete window.appState.tombstones.tasks[String(restoredTask.id)];
        }
    }
    if (typeof window.fpRecordMutation === 'function') {
        if (item.reminderId && Array.isArray(window.appState.customReminders)) {
            const rem = window.appState.customReminders.find(r => r && r.id === item.reminderId);
            if (rem) {
                window.fpRecordMutation('reminder_upsert', rem.id, null, JSON.parse(JSON.stringify(rem)));
            }
        }
        window.fpRecordMutation('task_upsert', restoredTask.id, null, JSON.parse(JSON.stringify(restoredTask)));
    }
    saveState();
    window.updateUI();
    showNotification("Task Restored", `Restored "${item.title}" to active tasks.`, "success");
}
window.restoreTaskFromHistory = restoreTaskFromHistory;
window.archiveCompletedTaskNow = archiveCompletedTaskNow;

function deleteTaskFromHistory(histId) {
    window.appState.taskHistory = (window.appState.taskHistory || []).filter(t => t.id !== histId);
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.taskHistory || typeof window.appState.tombstones.taskHistory !== 'object') window.appState.tombstones.taskHistory = {};
    window.appState.tombstones.taskHistory[String(histId)] = Date.now();
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('task_history_delete', histId, null, null, true);
    }
    saveState();
    window.updateUI();
    showNotification("History Item Deleted", "Removed task from history.", "info");
}

function clearAllTaskHistory() {
    const oldIds = (window.appState.taskHistory || []).map(t => t && t.id).filter(Boolean);
    window.appState.taskHistory = [];
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.taskHistory || typeof window.appState.tombstones.taskHistory !== 'object') window.appState.tombstones.taskHistory = {};
    const now = Date.now();
    oldIds.forEach(id => {
        window.appState.tombstones.taskHistory[String(id)] = now;
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('task_history_delete', id, null, null, true);
        }
    });
    saveState();
    window.updateUI();
    showNotification("History Cleared", "Cleared all archived tasks from Task History.", "info");
}

function renderTaskHistoryList() {
    const container = document.getElementById('task-history-list-container');
    if (!container) return;
    const hist = window.appState.taskHistory || [];
    if (hist.length === 0) {
        container.innerHTML = `
            <div class="text-center py-10 space-y-2">
                <i class="fa-solid fa-clock-rotate-left text-2xl opacity-40" style="color:var(--v-fg2)"></i>
                <p class="text-xs font-bold" style="color:var(--v-fg)">No archived tasks in History yet</p>
                <p class="text-[11px]" style="color:var(--v-fg2)">Any task marked completed for 24 hours automatically moves here.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = hist.map(item => {
        const completedDateStr = item.completedAt
            ? new Date(item.completedAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : item.dueDate;
        return `
            <div class="p-3.5 rounded-2xl flex items-center justify-between gap-3 border" style="background:var(--v-bg1);border-color:var(--v-bdr2)">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border" style="background:rgba(var(--v-accent-rgb),0.14);border-color:rgba(var(--v-accent-rgb),0.3);color:var(--v-accent);">
                        <i class="fa-solid fa-check-double text-xs"></i>
                    </div>
                    <div class="min-w-0 flex-1">
                        <h4 class="text-xs sm:text-sm font-bold line-through opacity-80 truncate" style="color:var(--v-fg)">${escapeHtml(item.title)}</h4>
                        <div class="flex items-center gap-2 mt-1 flex-wrap text-[10px]" style="color:var(--v-fg2)">
                            <span class="px-2 py-0.5 rounded font-semibold" style="background:var(--v-bg2)">${escapeHtml(item.category)} (${escapeHtml(item.subcategory || 'General')})</span>
                            <span><i class="fa-regular fa-clock mr-1"></i>${escapeHtml(completedDateStr)}</span>
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    <button data-fp-click="restoreTaskFromHistory" data-fp-arg0="${escapeHtml(item.id)}" class="px-2.5 py-1.5 rounded-xl text-[10px] font-bold border transition hover:opacity-90" style="border-color:var(--v-bdr2);color:var(--v-fg);background:var(--v-bg2)" title="Restore to Active Tasks">
                        <i class="fa-solid fa-rotate-left mr-1"></i>Restore
                    </button>
                    <button data-fp-click="deleteTaskFromHistory" data-fp-arg0="${escapeHtml(item.id)}" class="p-1.5 text-slate-400 hover:text-rose-500 transition" title="Delete Permanently">
                        <i class="fa-solid fa-trash-can text-xs"></i>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function syncCustomRemindersIntoTasks() {
    if (!window.appState) return;
    if (!Array.isArray(window.appState.tasks)) window.appState.tasks = [];
    const reminders = Array.isArray(window.appState.customReminders) ? window.appState.customReminders : [];
    let added = false;
    reminders.forEach(rem => {
        if (!rem || !rem.id || !rem.title || rem.archived) return;
        const alreadyInTasks = window.appState.tasks.some(t => t && (t.reminderId === rem.id || t.id === 'task-' + rem.id));
        const alreadyInHistory = (window.appState.taskHistory || []).some(h => h && (h.reminderId === rem.id || h.id === 'task-' + rem.id));
        if (!alreadyInTasks && !alreadyInHistory) {
            const d = new Date(Number(rem.triggerAtMs) || Date.now());
            const dueDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            const reminderTime = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
            window.appState.tasks.unshift({
                id: 'task-' + rem.id,
                reminderId: rem.id,
                isReminder: true,
                title: rem.title,
                category: 'Reminder',
                subcategory: 'Reminder',
                course: '',
                dueDate,
                reminderTime,
                reminderTimeLabel: rem.timeLabel || d.toLocaleString(),
                reminderAtMs: Number(rem.triggerAtMs) || Date.now(),
                description: `Scheduled reminder for ${rem.timeLabel || d.toLocaleString()}`,
                completed: Boolean(rem.fired),
                completedAt: rem.fired ? Date.now() : null
            });
            added = true;
        }
    });
    if (added && typeof saveState === 'function') saveState(false, true);
}

function renderTasksList() {
    syncCustomRemindersIntoTasks();
    const container = document.getElementById('task-list-container');
    if (!container) return;
    let filtered = sortTasksByDateLeftAndCompletion(window.appState.tasks || []);

    if (currentTaskFilter === 'due-soon') {
        filtered = filtered.filter(t => !t.completed && Boolean(t.dueDate) && (getTaskDueTimestamp(t.dueDate) - Date.now() <= 86400000 * 2));
    } else if (currentTaskFilter === 'pending') {
        filtered = filtered.filter(t => !t.completed);
    } else if (currentTaskFilter === 'completed') {
        filtered = filtered.filter(t => t.completed);
    }

    if (currentTaskCourseFilter && currentTaskCourseFilter !== 'all') {
        filtered = filtered.filter(t => t.category === 'Studies' && isTaskMatchingCourse(t, currentTaskCourseFilter));
    }

    if (currentTaskCategoryFilter && currentTaskCategoryFilter !== 'all') {
        if (currentTaskCategoryFilter === 'Reminder') {
            filtered = filtered.filter(t => Boolean(t.isReminder || t.category === 'Reminder'));
        } else {
            filtered = filtered.filter(t => !t.isReminder && (t.category || 'General') === currentTaskCategoryFilter);
        }
    }

    if (currentTaskSearch) {
        filtered = filtered.filter(t =>
            (t.title || '').toLowerCase().includes(currentTaskSearch) ||
            (t.category || '').toLowerCase().includes(currentTaskSearch) ||
            (t.subcategory || '').toLowerCase().includes(currentTaskSearch) ||
            (t.course || '').toLowerCase().includes(currentTaskSearch)
        );
    }

    renderTaskCoursesFilterBar();

    const mobFilterChip = document.getElementById('mob-search-active-filter-chip');
    if (mobFilterChip) {
        const filterLabelMap = { all: 'All Tasks', 'due-soon': 'Due Soon ⚡', pending: 'Pending', completed: 'Completed' };
        mobFilterChip.textContent = filterLabelMap[currentTaskFilter] || 'All Tasks';
    }

    ['all', 'due-soon', 'pending', 'completed'].forEach(f => {
        const btn = document.getElementById(`filter-${f}`);
        if (btn) {
            if (f === currentTaskFilter) {
                btn.className = "px-3 py-1.5 rounded-xl font-bold border transition whitespace-nowrap v-accent-btn";
            } else {
                btn.className = "px-3 py-1.5 rounded-xl font-semibold text-slate-700 dark:text-slate-300 hover:bg-white/50 transition whitespace-nowrap border border-transparent";
            }
        }
    });

    if (filtered.length === 0) {
        container.innerHTML = `<div class="text-center py-10 text-slate-500 dark:text-slate-400 text-xs font-medium">No tasks found matching this filter.</div>`;
        renderTaskAnalyticsPanel();
        if (typeof updateTaskListScrollDownIndicator === 'function') {
            requestAnimationFrame(() => updateTaskListScrollDownIndicator());
        }
        return;
    }

    const isStudentUser = Boolean(window.appState?.isStudying) || (window.appState.user?.role || window.appState.user?.category || '').toLowerCase() === 'student';

    const now = Date.now();
    const prevTaskRects = (typeof window.fpMeasureFlipPositions === 'function')
        ? window.fpMeasureFlipPositions(container, '[data-flip-id]')
        : null;
    const recentTaskMark = (typeof window.fpMatchRecentMarkPulse === 'function')
        ? (taskId) => window.fpMatchRecentMarkPulse('task', taskId)
        : () => null;

    container.innerHTML = filtered.map(t => {
        const isNearDeadline = !t.completed && Boolean(t.dueDate) && (getTaskDueTimestamp(t.dueDate) - Date.now() <= 86400000 * 2);
        const isHighlighted = highlightedTaskIdFromDashboard === t.id;
        const pulseInfo = recentTaskMark(t.id);
        const btnMarkAnimCls = pulseInfo ? (pulseInfo.checked ? 'fp-mark-flow-check' : 'fp-mark-flow-uncheck') : '';
        const rowSweepCls = (pulseInfo && pulseInfo.checked) ? 'fp-row-flow-sweep' : '';
        let archiveLeftLabel = '~2h';
        if (t.completed && t.completedAt) {
            const remainingMs = Math.max(0, (2 * 60 * 60 * 1000) - (now - t.completedAt));
            const minsLeft = Math.max(1, Math.ceil(remainingMs / 60000));
            archiveLeftLabel = minsLeft >= 60 ? `~${Math.ceil(minsLeft / 60)}h` : `~${minsLeft}m`;
        }

        const safeTaskId = escapeHtml(String(t.id || '').replace(/[^a-zA-Z0-9_-]/g, ''));
        return `
            <div id="task-row-${safeTaskId}" data-flip-id="${safeTaskId}" data-fp-click="highlightTaskRow" data-fp-arg0="$el" data-fp-argtypes="$el" class="glass-panel p-3 sm:p-3.5 rounded-2xl flex items-center justify-between gap-2 glass-panel-hover transition cursor-pointer outline-none ${rowSweepCls} ${isNearDeadline ? 'ring-1 ring-amber-500/50 bg-amber-500/5' : ''} ${isHighlighted ? 'ring-2 ring-indigo-500' : ''}">
                <!-- Compact Task Row with Habit-Style Rounded Accent Check Tile -->
                <div data-fp-stop="1" data-fp-click="toggleAndHighlightTask" data-fp-arg0="${safeTaskId}"
                     title="Click anywhere here to mark/unmark task"
                     class="task-tick-zone flex items-center gap-3.5 flex-1 min-w-0 py-0.5 select-none bg-transparent">
                    <button type="button" aria-pressed="${t.completed ? 'true' : 'false'}" aria-label="Toggle task complete"
                        data-fp-stop="1" data-fp-click="toggleAndHighlightTask" data-fp-arg0="${safeTaskId}"
                        class="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 ${btnMarkAnimCls} ${
                            t.completed
                                ? 'shadow-md scale-100 hover:opacity-90'
                                : 'bg-white/75 dark:bg-white/10 border border-slate-300/70 dark:border-white/15 hover:opacity-90'
                        }"
                        style="${t.completed ? 'background:var(--v-accent);color:var(--v-accent-fg);box-shadow:0 4px 12px rgba(var(--v-accent-rgb),0.34);' : ''}">
                        <i class="fa-solid fa-check text-xs transition-transform ${t.completed ? 'scale-100' : 'scale-0'}"></i>
                    </button>
                    <div class="truncate flex-1">
                        <h4 class="text-xs sm:text-sm font-bold truncate ${t.completed ? 'line-through text-slate-400 dark:text-slate-500' : 'text-slate-900 dark:text-white'}">${escapeHtml(t.title)}</h4>
                        <div class="flex items-center gap-2 mt-1 flex-wrap">
                            <span class="text-[10px] ${t.isReminder ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'} font-semibold px-2 py-0.5 rounded">${t.isReminder ? '⏰ Reminder' : escapeHtml(t.category)}</span>${getTaskCourseBadgeHtml(t)}
                            ${t.reminderTime ? `<span class="text-[10px] font-bold text-amber-600 dark:text-amber-300"><i class="fa-regular fa-bell mr-1"></i>${escapeHtml(t.reminderTime)}</span>` : ''}
                            ${t.dueDate
                                ? `<span class="text-[10px] ${isNearDeadline ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-slate-600 dark:text-slate-400 font-medium'}"><i class="fa-regular fa-calendar mr-1"></i>${escapeHtml(getTaskDaysLeftLabel(t.dueDate))} ${isNearDeadline ? '⚡' : ''}</span>`
                                : `<span class="text-[10px] font-bold text-amber-600 dark:text-amber-300"><i class="fa-regular fa-bell mr-1"></i>No due date • Daily 2:00 PM reminder</span>`}
                            ${t.completed ? `<span class="text-[10px] font-bold text-emerald-600 dark:text-emerald-400"><i class="fa-solid fa-clock-rotate-left mr-1"></i>History in ${archiveLeftLabel}</span>` : ''}
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0 pl-1" data-fp-stop="1">
                    ${t.completed ? `<button type="button" data-fp-click="archiveCompletedTaskNow" data-fp-arg0="${t.id}" class="px-2.5 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 rounded-lg text-[10px] font-bold border border-emerald-500/30 transition inline-flex items-center gap-1 whitespace-nowrap" title="Move to Task History"><i class="fa-solid fa-box-archive"></i> Archive</button>` : ''}
                    <button data-fp-click="viewTask" data-fp-arg0="${t.id}" class="px-2.5 py-1.5 bg-white/70 dark:bg-white/10 hover:bg-white text-slate-800 dark:text-slate-200 rounded-lg text-[10px] font-semibold border border-white/50">View</button>
                    <button data-fp-click="editTask" data-fp-arg0="${t.id}" class="v-accent-btn px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-semibold">Edit</button>
                    ${typeof window.fpCreateHoldButtonMarkup === 'function' ? window.fpCreateHoldButtonMarkup({
                        label: '',
                        doneLabel: '',
                        iconHtml: '<i class="fa-solid fa-trash-can text-[11px]"></i>',
                        doneIconHtml: '<i class="fa-solid fa-check text-[11px]"></i>',
                        sizeClass: 'hold-button--xs',
                        holdMs: 900,
                        resetAfter: 700,
                        backgroundColor: 'rgba(244, 63, 94, 0.12)',
                        fillColor: '#e11d48',
                        textColor: '#f43f5e',
                        fillTextColor: '#ffffff',
                        action: 'deleteTask',
                        actionArg: t.id,
                        tapHint: 'Hold the trash icon briefly to delete this task.',
                        title: 'Hold briefly to delete task'
                    }) : `<button data-fp-click="deleteTask" data-fp-arg0="${t.id}" class="p-1.5 text-slate-500 dark:text-slate-400 hover:text-red-500"><i class="fa-solid fa-trash-can text-xs"></i></button>`}
                </div>
            </div>
        `;
    }).join('');
    if (typeof window.fpBindFuseButtons === 'function') window.fpBindFuseButtons(container);
    if (typeof window.fpBindHoldButtons === 'function') window.fpBindHoldButtons(container);
    renderTaskAnalyticsPanel();
    if (prevTaskRects && typeof window.fpPlayFlipReorder === 'function') {
        window.fpPlayFlipReorder(container, '[data-flip-id]', prevTaskRects);
    }
    if (typeof updateHorizontalSliderControls === 'function') {
        requestAnimationFrame(() => {
            updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next');
        });
    }
    if (typeof updateTaskListScrollDownIndicator === 'function') {
        requestAnimationFrame(() => updateTaskListScrollDownIndicator());
    }
}

function renderTaskAnalyticsPanel() {
    const quickBodyEl = document.getElementById('task-quick-stats-body');
    const pieBodyEl = document.getElementById('task-pie-chart-body');
    const pieBadgeEl = document.getElementById('task-pie-groups-badge');
    const progressBodyEl = document.getElementById('task-progress-report-body');
    const progressBadgeEl = document.getElementById('task-progress-complete-badge');
    if ((!quickBodyEl && !pieBodyEl && !progressBodyEl) || !window.appState) return;
    const activeTasks = Array.isArray(window.appState.tasks) ? window.appState.tasks : [];
    const histTasks = Array.isArray(window.appState.taskHistory) ? window.appState.taskHistory : [];
    const taskMap = new Map();
    [...activeTasks, ...histTasks].forEach(t => { if (t && t.id) taskMap.set(t.id, t); });
    const allTasks = Array.from(taskMap.values());

    const total = allTasks.length;
    const completedList = allTasks.filter(t => t.completed);
    const pendingList = activeTasks.filter(t => !t.completed);
    const todayKey = formatDateKey(new Date());
    const dueTodayCount = pendingList.filter(t => t.dueDate && t.dueDate === todayKey).length;
    const overdueCount = pendingList.filter(t => t.dueDate && t.dueDate < todayKey).length;
    const upcomingWeekCount = pendingList.filter(t => {
        if (!t.dueDate || t.dueDate < todayKey) return false;
        const diff = (new Date(t.dueDate + 'T00:00:00').getTime() - new Date(todayKey + 'T00:00:00').getTime()) / 86400000;
        return diff >= 0 && diff <= 7;
    }).length;
    const completionPct = total > 0 ? Math.round((completedList.length / total) * 100) : 0;

    let onTimeDone = 0;
    completedList.forEach(t => {
        if (!t.dueDate || !t.completedAt) { onTimeDone++; return; }
        const dueEnd = new Date(t.dueDate + 'T23:59:59').getTime();
        if (t.completedAt <= dueEnd) onTimeDone++;
    });
    const onTimePct = completedList.length > 0 ? Math.round((onTimeDone / completedList.length) * 100) : 100;

    const pendingCatCounts = {};
    pendingList.forEach(t => {
        const key = (t.isReminder || t.category === 'Reminder') ? 'Reminder' : (t.category || 'General');
        pendingCatCounts[key] = (pendingCatCounts[key] || 0) + 1;
    });
    const pendingCatEntries = Object.entries(pendingCatCounts).sort((a, b) => b[1] - a[1]);
    const pendingTotal = pendingList.length;

    // Build Clean Stat Pills (2x2 Grid: Row 1 Completed & Pending, Row 2 Due Today & Overdue)
    const pillBg = (hex, alpha = 0.14) => {
        const c = String(hex || '#6366f1').replace('#', '');
        const f = c.length === 3 ? c.split('').map(x => x + x).join('') : c;
        const r = parseInt(f.slice(0, 2), 16) || 99;
        const g = parseInt(f.slice(2, 4), 16) || 102;
        const b = parseInt(f.slice(4, 6), 16) || 241;
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };
    const renderStatPill = (label, valText, colHex, titleAttr = '') => `
        <div ${titleAttr ? `title="${escapeHtml(titleAttr)}"` : ''} class="px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2 min-w-0" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
            <span class="text-[11px] font-extrabold truncate" style="color:var(--v-fg)">${escapeHtml(label)}</span>
            <span class="px-2 py-0.5 rounded-full text-[10.5px] font-black tabular-nums shrink-0" style="background:${pillBg(colHex, 0.16)};color:${colHex};">${escapeHtml(valText)}</span>
        </div>
    `;

    // Build Multi-Color Pie & Report Palette (Preferred: Main Accent, Green, Yellow, Red, Blue, Violet)
    let mainAccentHex = '#6366f1';
    try {
        const cssAcc = getComputedStyle(document.documentElement).getPropertyValue('--v-accent').trim();
        if (cssAcc && /^#[0-9a-fA-F]{3,6}$/.test(cssAcc)) mainAccentHex = cssAcc;
        else if (window.appState && window.appState.accentColor) mainAccentHex = window.appState.accentColor;
    } catch (_) {}
    const multiChartPalette = [
        mainAccentHex, // Accent
        '#10b981',     // Green
        '#f59e0b',     // Yellow
        '#ef4444',     // Red
        '#3b82f6',     // Blue
        '#8b5cf6',     // Violet
        '#06b6d4',     // Cyan fallback for >6 groups
        '#ec4899'      // Rose fallback
    ];
    const radius = 43;
    const circumference = 2 * Math.PI * radius;
    const prevPieArcs = window._fpTaskPiePrevArcs || {};
    const nextPieArcs = {};
    let accumOffset = 0;
    const pieSegments = pendingTotal > 0 ? pendingCatEntries.map(([cat, count], idx) => {
        const col = multiChartPalette[idx % multiChartPalette.length];
        const segLen = (count / pendingTotal) * circumference;
        const startOffset = -accumOffset;
        const prevArc = prevPieArcs[cat];
        const initLen = prevArc ? prevArc.len : 0;
        const initOffset = prevArc ? prevArc.off : startOffset;
        nextPieArcs[cat] = { len: segLen, off: startOffset };
        const svgEl = `<circle data-pie-cat="${escapeHtml(cat)}" class="fp-pie-arc" cx="56" cy="56" r="${radius}" fill="transparent" stroke="${col}" stroke-width="14" stroke-dasharray="${initLen.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${initOffset.toFixed(2)}" stroke-linecap="butt"></circle>`;
        accumOffset += segLen;
        return { cat, count, pct: Math.round((count / pendingTotal) * 100), col, svgEl };
    }) : [];
    window._fpTaskPiePrevArcs = nextPieArcs;

    const pendingPct = total > 0 ? Math.round((pendingList.length / total) * 100) : 0;
    const weekPct = total > 0 ? Math.min(100, Math.round((upcomingWeekCount / total) * 100)) : 0;
    const activeDoneCount = activeTasks.filter(t => t.completed).length;

    if (quickBodyEl) {
        const prevQuick = window._fpTaskQuickPrev || {};
        const quickItems = [
            { key: 'completed', label: 'Completed', valText: `${completedList.length}/${total}`, colHex: '#10b981' },
            { key: 'pending', label: 'Pending', valText: `${pendingList.length}`, colHex: '#3b82f6' },
            { key: 'duetoday', label: 'Due Today', valText: `${dueTodayCount}`, colHex: '#f59e0b' },
            { key: 'overdue', label: 'Overdue', valText: `${overdueCount}`, colHex: '#ef4444' }
        ];
        quickBodyEl.innerHTML = `
            <div id="task-quick-stats-grid" class="grid grid-cols-2 gap-2 text-xs">
                ${quickItems.map(it => {
                    const changed = prevQuick[it.key] !== undefined && prevQuick[it.key] !== it.valText;
                    return `
                        <div class="px-3 py-2.5 rounded-2xl border flex items-center justify-between gap-2 min-w-0" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <span class="text-[11px] font-extrabold truncate" style="color:var(--v-fg)">${escapeHtml(it.label)}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10.5px] font-black tabular-nums shrink-0 ${changed ? 'fp-val-pop' : ''}" style="background:${pillBg(it.colHex, 0.16)};color:${it.colHex};">${escapeHtml(it.valText)}</span>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        quickItems.forEach(it => { prevQuick[it.key] = it.valText; });
        window._fpTaskQuickPrev = prevQuick;
    }

    if (pieBadgeEl) {
        pieBadgeEl.textContent = `${pendingCatEntries.length} Pending Group${pendingCatEntries.length === 1 ? '' : 's'}`;
    }
    if (pieBodyEl) {
        const prevCenterCount = typeof window._fpTaskPieCenterPrevCount === 'number' ? window._fpTaskPieCenterPrevCount : pendingTotal;
        pieBodyEl.innerHTML = pendingTotal === 0
            ? `<p class="text-xs text-center py-3" style="color:var(--v-fg3)">No pending tasks right now. Add a task to view pending category distribution.</p>`
            : `
                <div class="flex flex-col sm:flex-row items-center gap-3.5">
                    <div class="relative w-[108px] h-[108px] shrink-0">
                        <svg viewBox="0 0 112 112" class="w-full h-full -rotate-90">
                            <circle cx="56" cy="56" r="${radius}" fill="transparent" stroke="var(--v-bdr2)" stroke-width="14"></circle>
                            ${pieSegments.map(s => s.svgEl).join('')}
                        </svg>
                        <div class="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                            <span id="task-pie-center-pct" class="text-base font-black tabular-nums" style="color:var(--v-fg)">${prevCenterCount}</span>
                            <span class="text-[8.5px] font-bold uppercase tracking-wider" style="color:var(--v-fg3)">Pending</span>
                        </div>
                    </div>
                    <div class="flex-1 w-full space-y-1.5 text-xs">
                        ${pieSegments.map(s => `
                            <div class="flex items-center justify-between gap-2 pb-1 border-b border-white/5 last:border-0 last:pb-0">
                                <span class="flex items-center gap-2 min-w-0">
                                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${s.col}"></span>
                                    <span class="font-bold truncate" style="color:var(--v-fg)">${escapeHtml(s.cat)}</span>
                                </span>
                                <span class="font-mono text-[11px] font-bold shrink-0 tabular-nums" style="color:var(--v-fg2)">${s.count} (${s.pct}%)</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        window._fpTaskPieCenterPrevCount = pendingTotal;
        if (pendingTotal > 0) {
            const centerEl = document.getElementById('task-pie-center-pct');
            if (centerEl && typeof window.fpAnimateCountText === 'function') {
                window.fpAnimateCountText(centerEl, prevCenterCount, pendingTotal, '');
            }
            if (typeof window.fpCanAnimate === 'function' && window.fpCanAnimate()) {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        Object.entries(nextPieArcs).forEach(([cat, arc]) => {
                            const circ = pieBodyEl.querySelector(`circle[data-pie-cat="${CSS.escape(cat)}"]`);
                            if (circ) {
                                circ.setAttribute('stroke-dasharray', `${arc.len.toFixed(2)} ${circumference.toFixed(2)}`);
                                circ.setAttribute('stroke-dashoffset', `${arc.off.toFixed(2)}`);
                            }
                        });
                    });
                });
            } else {
                Object.entries(nextPieArcs).forEach(([cat, arc]) => {
                    const circ = pieBodyEl.querySelector(`circle[data-pie-cat="${CSS.escape(cat)}"]`);
                    if (circ) {
                        circ.setAttribute('stroke-dasharray', `${arc.len.toFixed(2)} ${circumference.toFixed(2)}`);
                        circ.setAttribute('stroke-dashoffset', `${arc.off.toFixed(2)}`);
                    }
                });
            }
        }
    }

    if (progressBadgeEl) {
        progressBadgeEl.textContent = `${completionPct}% Complete`;
    }
    if (progressBodyEl) {
        const prevReportBars = window._fpTaskReportPrevBars || {};
        const prevReportNums = window._fpTaskReportPrevNums || {};
        const reportRows = [
            { key: 'ontime', icon: '<i class="fa-solid fa-calendar-check"></i>', label: 'On Time', numVal: onTimePct, suffix: '%', subL: `On-time: ${onTimeDone}/${completedList.length}`, subR: 'Target: 100%', pct: onTimePct, grad: 'linear-gradient(90deg, #34d399, #10b981)', color: '#10b981' },
            { key: 'pending', icon: '<i class="fa-solid fa-hourglass-half"></i>', label: 'Pending Queue', numVal: pendingList.length, suffix: '', subL: `Pending share: ${pendingPct}%`, subR: `${total} total`, pct: pendingPct, grad: 'linear-gradient(90deg, #60a5fa, #3b82f6)', color: '#3b82f6' },
            { key: 'week7', icon: '<i class="fa-solid fa-bolt"></i>', label: 'Due Within 7 Days', numVal: upcomingWeekCount, suffix: '', subL: `Upcoming share: ${weekPct}%`, subR: `Due today: ${dueTodayCount}`, pct: weekPct, grad: 'linear-gradient(90deg, #fbbf24, #f59e0b)', color: '#f59e0b' },
            { key: 'doneTotal', icon: '<i class="fa-solid fa-award"></i>', label: 'Completed Total', numVal: completedList.length, suffix: '', subL: `Active done: ${activeDoneCount}`, subR: `Archived: ${histTasks.length}`, pct: completionPct, grad: `linear-gradient(90deg, ${mainAccentHex}, #8b5cf6)`, color: mainAccentHex }
        ];
        progressBodyEl.innerHTML = `
            <div class="space-y-2.5 text-xs">
                ${reportRows.map(item => {
                    const targetW = Math.max(item.pct, item.pct > 0 ? 8 : 0);
                    const startW = (typeof prevReportBars[item.key] === 'number') ? prevReportBars[item.key] : targetW;
                    const startNum = (typeof prevReportNums[item.key] === 'number') ? prevReportNums[item.key] : item.numVal;
                    return `
                        <div class="space-y-1">
                            <div class="flex items-center justify-between text-xs">
                                <span class="font-bold flex items-center gap-1.5 truncate pr-2" style="color:var(--v-fg)">
                                    <span class="w-4 text-center shrink-0" style="color:${item.color}">${item.icon}</span>
                                    <span class="truncate">${escapeHtml(item.label)}</span>
                                </span>
                                <span class="font-extrabold shrink-0 tabular-nums" data-fp-report-num="${item.key}" data-fp-report-from="${startNum}" data-fp-report-to="${item.numVal}" data-fp-report-suffix="${item.suffix}" style="color:${item.color}">${startNum}${item.suffix}</span>
                            </div>
                            <div class="w-full h-2 rounded-full overflow-hidden bg-white/60 dark:bg-white/10">
                                <div class="h-full rounded-full fp-anim-bar" data-fp-bar-key="${item.key}" data-fp-bar-target="${targetW}" style="width:${startW}%;background:${item.grad};"></div>
                            </div>
                            <div class="flex justify-between text-[10px] font-medium" style="color:var(--v-fg3)">
                                <span>${escapeHtml(item.subL)}</span>
                                <span>${escapeHtml(item.subR)}</span>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        window._fpTaskReportPrevBars = prevReportBars;
        window._fpTaskReportPrevNums = prevReportNums;
        if (typeof window.fpAnimateBarValues === 'function') {
            window.fpAnimateBarValues(progressBodyEl, prevReportBars, 'width');
        }
        progressBodyEl.querySelectorAll('[data-fp-report-num]').forEach(el => {
            const k = el.getAttribute('data-fp-report-num');
            const f = Number(el.getAttribute('data-fp-report-from')) || 0;
            const t = Number(el.getAttribute('data-fp-report-to')) || 0;
            const s = el.getAttribute('data-fp-report-suffix') || '';
            if (typeof window.fpAnimateCountText === 'function') {
                window.fpAnimateCountText(el, f, t, s);
            } else {
                el.textContent = `${t}${s}`;
            }
            if (k) prevReportNums[k] = t;
        });
    }
}

function highlightTaskRow(el) {
    document.querySelectorAll('#task-list-container > div').forEach(d => {
        d.classList.remove('ring-2', 'ring-indigo-500');
    });
    if (el) el.classList.add('ring-2', 'ring-indigo-500');
}

let taskBottomMoveTimers = {};

function toggleTaskComplete(id) {
    const task = (window.appState.tasks || []).find(t => t.id === id);
    if (task) {
        if (taskBottomMoveTimers[id]) {
            clearTimeout(taskBottomMoveTimers[id]);
            delete taskBottomMoveTimers[id];
        }
        task.completed = !task.completed;
        task.completedAt = task.completed ? Date.now() : null;
        task.updatedAt = Date.now();
        if (task.reminderId && Array.isArray(window.appState.customReminders)) {
            const rem = window.appState.customReminders.find(r => r && r.id === task.reminderId);
            if (rem) {
                rem.fired = Boolean(task.completed);
                rem.updatedAt = Date.now();
                if (typeof window.fpRecordMutation === 'function') {
                    window.fpRecordMutation('reminder_upsert', rem.id, null, JSON.parse(JSON.stringify(rem)));
                }
            }
            if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
        }
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('task_upsert', task.id, null, JSON.parse(JSON.stringify(task)));
        }
        if (typeof window.playUiSound === 'function') {
            window.playUiSound(task.completed ? 'check' : 'tap');
        }
        if (typeof rememberLastUsedTaskCategory === 'function' && task.category && task.category !== 'Reminder') {
            rememberLastUsedTaskCategory(task.category);
        }
        if (typeof notifyHabitTaskWaterActivity === 'function') {
            notifyHabitTaskWaterActivity(`Task: ${task.title}`);
        } else if (typeof saveState === 'function') {
            saveState();
        }
        if (typeof window.fpTriggerMarkingPulse === 'function') {
            window.fpTriggerMarkingPulse('task', id, task.completed);
        }
        window.updateUI();
        if (task.completed) {
            taskBottomMoveTimers[id] = setTimeout(() => {
                delete taskBottomMoveTimers[id];
                renderTasksList();
            }, 5050);
        }
        showNotification(
            task.completed ? "Task Completed! ✅" : "Task Reopened",
            task.completed
                ? `Marked "${task.title}" complete.`
                : `Unmarked "${task.title}".`,
            task.completed ? "task" : "info"
        );
    }
}

function deleteTask(id) {
    const task = (window.appState.tasks || []).find(t => t.id === id);
    window.appState.tasks = (window.appState.tasks || []).filter(t => t.id !== id);
    const now = Date.now();
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.tasks || typeof window.appState.tombstones.tasks !== 'object') window.appState.tombstones.tasks = {};
    window.appState.tombstones.tasks[String(id)] = now;
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('task_delete', id, null, null, true);
    }
    if (task && task.reminderId && Array.isArray(window.appState.customReminders)) {
        window.appState.customReminders = window.appState.customReminders.filter(r => r && r.id !== task.reminderId);
        if (!window.appState.tombstones.customReminders || typeof window.appState.tombstones.customReminders !== 'object') window.appState.tombstones.customReminders = {};
        window.appState.tombstones.customReminders[String(task.reminderId)] = now;
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('reminder_delete', task.reminderId, null, null, true);
        }
        if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
    }
    saveState();
    window.updateUI();
    if (task) showNotification("Task Deleted", `Removed "${task.title}".`, "info");
}

function viewTask(id) {
    const t = (window.appState.tasks || []).find(x => x.id === id);
    if (!t) return;
    const titleEl = document.getElementById('view-task-title');
    if (titleEl) titleEl.innerText = t.title;
    const catEl = document.getElementById('view-task-cat');
    if (catEl) catEl.innerText = t.category;
    const subcatEl = document.getElementById('view-task-subcat');
    if (subcatEl) subcatEl.innerText = t.subcategory || 'General';
    const courseRowEl = document.getElementById('view-task-course-row');
    const courseValEl = document.getElementById('view-task-course');
    if (courseRowEl && courseValEl) {
        if (t.category === 'Studies' && t.course) {
            courseRowEl.classList.remove('hidden');
            courseValEl.innerText = t.course;
        } else {
            courseRowEl.classList.add('hidden');
        }
    }
    const dueEl = document.getElementById('view-task-due');
    if (dueEl) dueEl.innerText = t.dueDate || 'No due date (Daily 2:00 PM reminder)';
    const descEl = document.getElementById('view-task-desc');
    if (descEl) descEl.innerText = t.description || 'No description provided.';
    const modalEl = document.getElementById('task-view-modal');
    if (modalEl) modalEl.classList.remove('hidden');
}

function toggleTaskInlineForm(open, isEdit = false, taskId = null) {
    const frm = document.getElementById('task-inline-form-view');
    const histModal = document.getElementById('task-history-modal');
    if (histModal && !histModal.classList.contains('hidden')) histModal.classList.add('hidden');
    isTaskHistoryOpen = false;

    if (open) {
        if (frm) frm.classList.remove('hidden');
        updateCategoryDropdowns();
        if (isEdit && taskId) {
            editingTaskId = taskId;
            const modalTitle = document.getElementById('inline-task-modal-title');
            if (modalTitle) modalTitle.innerText = 'Edit Task';
            const t = (window.appState.tasks || []).find(x => x.id === taskId);
            if (t) {
                const titleInput = document.getElementById('inline-task-title');
                if (titleInput) titleInput.value = t.title;
                const catInput = document.getElementById('inline-task-cat');
                if (catInput) {
                    if (t.category && !Array.from(catInput.options).some(o => o.value === t.category)) {
                        const opt = document.createElement('option');
                        opt.value = t.category;
                        opt.textContent = t.category;
                        catInput.appendChild(opt);
                    }
                    catInput.value = t.category || 'Not Selected';
                }
                selectedInlineTaskCourse = t.course || ((window.appState.courses && window.appState.courses[0]) ? window.appState.courses[0].name : '');
                const dueInput = document.getElementById('inline-task-due');
                if (dueInput) dueInput.value = t.dueDate || '';
                const remTimeInput = document.getElementById('inline-task-reminder-time');
                if (remTimeInput) remTimeInput.value = t.reminderTime || '';
                const descInput = document.getElementById('inline-task-desc');
                if (descInput) descInput.value = t.description || '';
            }
        } else {
            editingTaskId = null;
            const modalTitle = document.getElementById('inline-task-modal-title');
            if (modalTitle) modalTitle.innerText = 'Add New Task';
            const titleInput = document.getElementById('inline-task-title');
            if (titleInput) titleInput.value = '';
            // Set Category to "Not Selected" by default when adding a new task
            const catSelect = document.getElementById('inline-task-cat');
            if (catSelect) catSelect.value = 'Not Selected';
            selectedInlineTaskCourse = (currentTaskCourseFilter && currentTaskCourseFilter !== 'all')
                ? currentTaskCourseFilter
                : ((window.appState.courses && window.appState.courses[0]) ? window.appState.courses[0].name : '');
            const dueInput = document.getElementById('inline-task-due');
            if (dueInput) dueInput.value = formatDateKey(new Date());
            const remTimeInput = document.getElementById('inline-task-reminder-time');
            if (remTimeInput) remTimeInput.value = '';
            const descInput = document.getElementById('inline-task-desc');
            if (descInput) descInput.value = '';
        }
        handleTaskCategoryChange();
        syncAllCustomSelects();
        if (typeof window.fpSyncDateTimeTriggerDisplays === 'function') {
            window.fpSyncDateTimeTriggerDisplays();
        }
    } else {
        editingTaskId = null;
        if (typeof window.closeFocusPulseDatePicker === 'function') window.closeFocusPulseDatePicker();
        if (typeof window.closeFocusPulseTimePicker === 'function') window.closeFocusPulseTimePicker();
        closeAllCustomSelectMenus();
        if (frm) frm.classList.add('hidden');
    }
}

window.openInlineReminderForm = function() {
    toggleTaskInlineForm(true, false, null);
    const modalTitle = document.getElementById('inline-task-modal-title');
    if (modalTitle) modalTitle.innerText = 'Add Scheduled Reminder ⏰';
    const catSelect = document.getElementById('inline-task-cat');
    if (catSelect) {
        if (!Array.from(catSelect.options).some(o => o.value === 'Reminder')) {
            const opt = document.createElement('option');
            opt.value = 'Reminder';
            opt.textContent = 'Reminder';
            catSelect.appendChild(opt);
        }
        catSelect.value = 'Reminder';
    }
    const remTimeInput = document.getElementById('inline-task-reminder-time');
    if (remTimeInput && !remTimeInput.value) {
        const soon = new Date(Date.now() + 30 * 60000);
        remTimeInput.value = `${String(soon.getHours()).padStart(2, '0')}:${String(soon.getMinutes()).padStart(2, '0')}`;
    }
    const titleInput = document.getElementById('inline-task-title');
    if (titleInput) titleInput.focus();
    syncAllCustomSelects();
    if (typeof window.fpSyncDateTimeTriggerDisplays === 'function') {
        window.fpSyncDateTimeTriggerDisplays();
    }
};

function handleTaskCategoryChange() {
    renderInlineTaskCourseSquareButtons();
}
window.handleTaskCategoryChange = handleTaskCategoryChange;

function updateInlineSubcatDropdown() {
    handleTaskCategoryChange();
}

function handleInlineTaskSubmit(e) {
    e.preventDefault();
    const titleInput = document.getElementById('inline-task-title');
    const title = (titleInput ? titleInput.value : '').trim();
    if (!title) {
        if (titleInput) {
            titleInput.classList.add('ring-2', 'ring-rose-500');
            titleInput.focus();
            setTimeout(() => titleInput.classList.remove('ring-2', 'ring-rose-500'), 2500);
        }
        showNotification("Required Field", "Please enter a task title before saving.", "warning");
        return;
    }

    const rawCat = document.getElementById('inline-task-cat') ? document.getElementById('inline-task-cat').value : '';
    const remTimeVal = (document.getElementById('inline-task-reminder-time') ? document.getElementById('inline-task-reminder-time').value : '').trim();
    const isRemTask = Boolean(remTimeVal) || rawCat === 'Reminder';
    const category = (!rawCat || rawCat === 'Not Selected') ? (isRemTask ? 'Reminder' : 'General') : rawCat;
    const subcategory = isRemTask ? 'Reminder' : 'General';
    const dueDate = (document.getElementById('inline-task-due') ? document.getElementById('inline-task-due').value : '').trim();
    const description = document.getElementById('inline-task-desc') ? document.getElementById('inline-task-desc').value : '';

    let remTs = null;
    let remLabel = '';
    if (remTimeVal) {
        const parts = remTimeVal.split(':');
        const effectiveDate = dueDate || formatDateKey(new Date());
        const dp = effectiveDate.split('-');
        if (parts.length === 2 && dp.length === 3) {
            const targetDt = new Date(Number(dp[0]), Number(dp[1]) - 1, Number(dp[2]), Number(parts[0]), Number(parts[1]), 0, 0);
            if (!isNaN(targetDt.getTime())) {
                remTs = targetDt.getTime();
                remLabel = targetDt.toLocaleString();
            }
        }
    }

    // Only assign a course if Category is Studies
    const assignedCourse = (category === 'Studies')
        ? (selectedInlineTaskCourse || ((window.appState.courses && window.appState.courses[0]) ? window.appState.courses[0].name : ''))
        : '';

    if (editingTaskId) {
        const t = window.appState.tasks.find(x => x.id === editingTaskId);
        if (t) {
            t.title = title;
            t.category = category;
            t.subcategory = subcategory;
            t.course = assignedCourse;
            t.dueDate = dueDate;
            t.isQuickAdd = Boolean(!dueDate && !remTimeVal && category !== 'Reminder');
            if (t.isQuickAdd) {
                t.dailyReminderHour = 14;
            } else {
                delete t.dailyReminderHour;
            }
            t.description = description;
            t.isReminder = isRemTask;
            if (remTimeVal) {
                t.reminderTime = remTimeVal;
                t.reminderTimeLabel = remLabel || t.reminderTimeLabel || '';
                t.reminderAtMs = remTs || t.reminderAtMs || null;
            } else {
                t.reminderTime = '';
                t.reminderTimeLabel = '';
                t.reminderAtMs = null;
                if (t.reminderId && Array.isArray(window.appState.customReminders)) {
                    const oldRem = window.appState.customReminders.find(r => r && r.id === t.reminderId);
                    if (oldRem) {
                        oldRem.fired = true;
                        oldRem.archived = true;
                        oldRem.updatedAt = Date.now();
                        if (typeof window.fpRecordMutation === 'function') {
                            window.fpRecordMutation('reminder_upsert', oldRem.id, null, JSON.parse(JSON.stringify(oldRem)));
                        }
                    }
                }
            }
            if (remTs) {
                if (!Array.isArray(window.appState.customReminders)) window.appState.customReminders = [];
                const remId = t.reminderId || ('rem-' + Date.now());
                t.reminderId = remId;
                const existingRem = window.appState.customReminders.find(r => r && r.id === remId);
                if (existingRem) {
                    existingRem.title = title;
                    existingRem.triggerAtMs = remTs;
                    existingRem.timeLabel = remLabel;
                    existingRem.fired = Boolean(t.completed);
                    existingRem.archived = false;
                    existingRem.updatedAt = Date.now();
                    if (typeof window.fpRecordMutation === 'function') {
                        window.fpRecordMutation('reminder_upsert', remId, null, JSON.parse(JSON.stringify(existingRem)));
                    }
                } else {
                    const createdRem = { id: remId, title, triggerAtMs: remTs, timeLabel: remLabel, fired: Boolean(t.completed), createdAt: Date.now(), updatedAt: Date.now() };
                    window.appState.customReminders.push(createdRem);
                    if (typeof window.fpRecordMutation === 'function') {
                        window.fpRecordMutation('reminder_upsert', remId, null, JSON.parse(JSON.stringify(createdRem)));
                    }
                }
            }
            if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
            t.updatedAt = Date.now();
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('task_upsert', t.id, null, JSON.parse(JSON.stringify(t)));
            }
        }
        editingTaskId = null;
        showNotification("Task Updated", `Saved changes to "${title}"${assignedCourse ? ' (' + assignedCourse + ')' : ''}.`, "success");
    } else {
        const remId = remTs ? ('rem-' + Date.now()) : null;
        if (remId) {
            if (!Array.isArray(window.appState.customReminders)) window.appState.customReminders = [];
            const newRem = {
                id: remId,
                title,
                triggerAtMs: remTs,
                timeLabel: remLabel,
                fired: false,
                createdAt: Date.now(),
                updatedAt: Date.now()
            };
            window.appState.customReminders.push(newRem);
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('reminder_upsert', remId, null, JSON.parse(JSON.stringify(newRem)));
            }
        }
        const isNoDue = !dueDate && !isRemTask;
        const createdTask = {
            id: remId ? ('task-' + remId) : ('task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5)),
            reminderId: remId,
            isReminder: isRemTask,
            isQuickAdd: isNoDue,
            ...(isNoDue ? { dailyReminderHour: 14 } : {}),
            title,
            category,
            subcategory,
            course: assignedCourse,
            dueDate,
            reminderTime: remTimeVal || '',
            reminderTimeLabel: remLabel || '',
            reminderAtMs: remTs || null,
            description,
            completed: false,
            completedAt: null,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        window.appState.tasks.unshift(createdTask);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('task_upsert', createdTask.id, null, JSON.parse(JSON.stringify(createdTask)));
        }
        if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
        showNotification(isRemTask ? "Reminder Added ⏰" : "Task Added", `Added "${title}"${remLabel ? ' for ' + remLabel : (assignedCourse ? ' under ' + assignedCourse : '')} to Tasks.`, "success");
    }
    if (typeof rememberLastUsedTaskCategory === 'function' && category && category !== 'Reminder') {
        rememberLastUsedTaskCategory(category);
    }
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity("Task updated/created");
    }
    saveState();
    toggleTaskInlineForm(false);
    window.updateUI();
}

function editTask(id) {
    toggleTaskInlineForm(true, true, id);
}

window.rememberLastUsedTaskCategory = function(cat) {
    if (!cat || cat === 'Not Selected') return;
    if (window.appState) {
        window.appState.lastUsedTaskCategory = cat;
    }
    try { localStorage.setItem('fp_last_task_category', cat); } catch (_) {}
};

function updateCategoryDropdowns() {
    const userCats = (window.appState.categories || []).filter(c => c !== 'Not Selected');
    const catSelect = document.getElementById('inline-task-cat');
    if (catSelect) {
        const currentVal = catSelect.value;
        const cats = ['Not Selected', ...userCats];
        catSelect.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        if (currentVal && cats.includes(currentVal)) {
            catSelect.value = currentVal;
        } else {
            catSelect.value = 'Not Selected';
        }
        updateInlineSubcatDropdown();
    }

    const quickCatSelect = document.getElementById('quick-task-instant-cat');
    if (quickCatSelect) {
        const quickCats = Array.from(new Set([...userCats, 'General']));
        let lastCat = (window.appState && window.appState.lastUsedTaskCategory) || '';
        if (!lastCat) {
            try { lastCat = localStorage.getItem('fp_last_task_category') || ''; } catch (_) {}
        }
        const preferred = (lastCat && quickCats.includes(lastCat)) ? lastCat : (quickCats[0] || 'General');
        quickCatSelect.innerHTML = quickCats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        quickCatSelect.value = preferred;
    }

    if (typeof window.fpEnhanceAllSelects === 'function') {
        window.fpEnhanceAllSelects();
    }
}

function addNewCategory() {
    const input = document.getElementById('new-category-name');
    const name = (input ? input.value : '').trim();
    if (!name || window.appState.categories.includes(name)) return;
    window.appState.categories.push(name);
    window.appState.subcategories[name] = ['General'];
    input.value = '';
    saveState();
    window.updateUI();
    showNotification("Category Added", `Created category "${name}".`, "success");
}

function addNewSubcategory() {
    const cat = document.getElementById('manage-cat-select').value;
    const input = document.getElementById('new-subcategory-name');
    const sub = (input ? input.value : '').trim();
    if (!sub || !cat) return;
    if (!window.appState.subcategories[cat]) window.appState.subcategories[cat] = [];
    if (!window.appState.subcategories[cat].includes(sub)) window.appState.subcategories[cat].push(sub);
    input.value = '';
    saveState();
    window.updateUI();
    showNotification("Subcategory Added", `Added "${sub}" under ${cat}.`, "success");
}

function deleteCategory(cat) {
    window.appState.categories = window.appState.categories.filter(c => c !== cat);
    delete window.appState.subcategories[cat];
    saveState();
    window.updateUI();
}

function deleteSubcategory(cat, sub) {
    if (window.appState.subcategories[cat]) {
        window.appState.subcategories[cat] = window.appState.subcategories[cat].filter(s => s !== sub);
        saveState();
        window.updateUI();
    }
}

function renderCategoryManagerList() {
    const manageList = document.getElementById('category-structure-list');
    const manageCatSelect = document.getElementById('manage-cat-select');
    if (!manageList || !manageCatSelect) return;

    const subcatsMap = (window.appState.subcategories && typeof window.appState.subcategories === 'object') ? window.appState.subcategories : {};
    manageCatSelect.innerHTML = (window.appState.categories || []).map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');

    manageList.innerHTML = (window.appState.categories || []).map(c => `
        <div class="bg-white/40 dark:bg-white/5 p-2.5 rounded-xl border border-white/20 space-y-1">
            <div class="flex justify-between items-center font-bold text-slate-800 dark:text-slate-200">
                <span>${escapeHtml(c)}</span>
                <button data-fp-click="deleteCategory" data-fp-arg0="${escapeHtml(c)}" class="text-red-500 hover:underline text-[10px]">Delete Cat</button>
            </div>
            <div class="pl-3 flex flex-wrap gap-1">
                ${(subcatsMap[c] || []).map(s => `
                    <span class="inline-flex items-center gap-1 bg-white/60 dark:bg-white/10 px-2 py-0.5 rounded text-[10px] text-slate-800 dark:text-slate-200 font-medium">
                        ${escapeHtml(s)} <button data-fp-click="deleteSubcategory" data-fp-arg0="${escapeHtml(c)}" data-fp-arg1="${escapeHtml(s)}" class="text-red-400 hover:text-red-600">×</button>
                    </span>
                `).join('')}
            </div>
        </div>
    `).join('');
}

// Hydration Module
function recordHydrationIntakeEntry(addedMl, source = 'manual', targetDateKey = null, createdAtMs = null, explicitId = null) {
    const ml = Math.max(1, Number(addedMl) || 0);
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    const dk = (targetDateKey && typeof targetDateKey === 'string') ? targetDateKey : todayKey;
    if (!Array.isArray(window.appState.waterLogEntries)) window.appState.waterLogEntries = [];

    if (explicitId) {
        const already = window.appState.waterLogEntries.find(e => e && e.id === explicitId);
        if (already) {
            return Number(window.appState.waterIntakeMl || 0);
        }
    }

    const existingDayTotal = Number((window.appState.waterHistoryByDate && window.appState.waterHistoryByDate[dk]) || 0);
    const hasEntriesForDay = window.appState.waterLogEntries.some(e => e && !e.deleted && (e.dateKey || '') === dk);
    if (!hasEntriesForDay && existingDayTotal > 0) {
        window.appState.waterLogEntries.push({
            id: 'wl_legacy_' + dk,
            opId: 'wl_legacy_' + dk,
            dateKey: dk,
            amountMl: existingDayTotal,
            type: 'set',
            source: 'legacy_day_base',
            createdAt: 1,
            updatedAt: 1
        });
    }

    let now = Number(createdAtMs) > 0 ? Number(createdAtMs) : Date.now();
    for (const prev of window.appState.waterLogEntries) {
        if (prev && prev.dateKey === dk) {
            const pt = Number(prev.createdAt || prev.updatedAt || 0);
            if (pt >= now) now = pt + 1;
        }
    }
    const entry = {
        id: explicitId || ('water_' + dk + '_' + now + '_' + Math.random().toString(36).slice(2, 6)),
        dateKey: dk,
        amountMl: ml,
        type: 'add',
        source,
        createdAt: now,
        updatedAt: now
    };
    window.appState.waterLogEntries.push(entry);
    if (window.FocusPulseSyncEngine) {
        window.FocusPulseSyncEngine.recomputeHydrationTotals(window.appState, todayKey);
    } else {
        if (!window.appState.waterHistoryByDate) window.appState.waterHistoryByDate = {};
        window.appState.waterHistoryByDate[dk] = Number(window.appState.waterHistoryByDate[dk] || 0) + ml;
        if (dk === todayKey) {
            window.appState.waterIntakeMl = window.appState.waterHistoryByDate[dk];
        }
    }
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('water_log', entry.id, dk, JSON.parse(JSON.stringify(entry)));
    }
    return Number(window.appState.waterIntakeMl || 0);
}
window.recordHydrationIntakeEntry = recordHydrationIntakeEntry;

function logWaterGlass() {
    const added = window.appState.glassSizeMl || 250;
    const goal = Number(window.appState.dailyWaterGoalMl || 2500);
    if (typeof window.fpMarkWaterActivityNow === 'function') {
        window.fpMarkWaterActivityNow();
    } else {
        window.appState.lastWaterReminderAt = Date.now();
    }
    const total = recordHydrationIntakeEntry(added, 'glass');
    if (typeof window.playUiSound === 'function') {
        window.playUiSound('droplet');
    }
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity(`Water: +${added}ml`, 2000);
    } else if (typeof saveState === 'function') {
        saveState(false, false, 2000);
    }
    window.updateUI();
    if (typeof updateIosBottomNavSlider === 'function') {
        updateIosBottomNavSlider(activeMainTab || 'home');
    }
    if (typeof showBottomInfoSnackbar === 'function') {
        const goalNote = total >= goal ? ' • Daily Goal Reached!' : '';
        showBottomInfoSnackbar(`Added +${added}ml (${total}/${goal} ml)${goalNote}`, 5000);
    } else if (typeof showNotification === 'function') {
        const goalNote = total >= goal ? ' • Daily Goal Reached! 🎉' : '';
        showNotification('Hydration Logged 💧', `+${added} ml added (${total} / ${goal} ml${goalNote})`, 'water');
    }
}

function removeWaterGlass() {
    const glass = Math.max(50, Number(window.appState.glassSizeMl || 250));
    const goal = Number(window.appState.dailyWaterGoalMl || 2500);
    const current = Math.max(0, Number(window.appState.waterIntakeMl || 0));
    if (current <= 0) return;
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    const nextTotal = Math.max(0, current - glass);
    const removedMl = current - nextTotal;

    if (!Array.isArray(window.appState.waterLogEntries)) window.appState.waterLogEntries = [];
    let now = Date.now();
    for (const prev of window.appState.waterLogEntries) {
        if (prev && prev.dateKey === todayKey) {
            const pt = Number(prev.createdAt || prev.updatedAt || 0);
            if (pt >= now) now = pt + 1;
        }
    }
    const setEntry = {
        id: 'water_set_' + todayKey + '_' + now + '_' + Math.random().toString(36).slice(2, 6),
        dateKey: todayKey,
        amountMl: nextTotal,
        type: 'set',
        source: 'glass_minus',
        createdAt: now,
        updatedAt: now
    };
    window.appState.waterLogEntries.push(setEntry);
    if (window.FocusPulseSyncEngine) {
        window.FocusPulseSyncEngine.recomputeHydrationTotals(window.appState, todayKey);
    } else {
        window.appState.waterIntakeMl = nextTotal;
        if (!window.appState.waterHistoryByDate) window.appState.waterHistoryByDate = {};
        window.appState.waterHistoryByDate[todayKey] = nextTotal;
    }
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('water_set', setEntry.id, todayKey, JSON.parse(JSON.stringify(setEntry)));
    }
    if (typeof window.playUiSound === 'function') {
        window.playUiSound('tap');
    }
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity(`Water: -${removedMl}ml`, 2000);
    } else if (typeof saveState === 'function') {
        saveState(false, false, 2000);
    }
    window.updateUI();
    if (typeof updateIosBottomNavSlider === 'function') {
        updateIosBottomNavSlider(activeMainTab || 'home');
    }
    if (typeof showBottomInfoSnackbar === 'function') {
        showBottomInfoSnackbar(`Removed -${removedMl}ml (${nextTotal}/${goal} ml)`, 4000);
    }
}
window.removeWaterGlass = removeWaterGlass;

function resetWaterIntake() {
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    const now = Date.now();
    const removedIds = [];
    if (Array.isArray(window.appState.waterLogEntries)) {
        window.appState.waterLogEntries = window.appState.waterLogEntries.filter(e => {
            if (e && e.dateKey === todayKey) {
                removedIds.push(e.id);
                return false;
            }
            return true;
        });
    }
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.waterLogs || typeof window.appState.tombstones.waterLogs !== 'object') window.appState.tombstones.waterLogs = {};
    removedIds.forEach(id => {
        window.appState.tombstones.waterLogs[String(id)] = { id: String(id), dateKey: todayKey, deletedAt: now };
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('water_delete', id, todayKey, { dateKey: todayKey }, true);
        }
    });
    const resetEntry = {
        id: 'water_reset_' + todayKey + '_' + now,
        dateKey: todayKey,
        amountMl: 0,
        type: 'reset',
        createdAt: now,
        updatedAt: now
    };
    if (!Array.isArray(window.appState.waterLogEntries)) window.appState.waterLogEntries = [];
    window.appState.waterLogEntries.push(resetEntry);
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('water_reset', resetEntry.id, todayKey, JSON.parse(JSON.stringify(resetEntry)));
    }
    window.appState.waterIntakeMl = 0;
    if (!window.appState.waterHistoryByDate || typeof window.appState.waterHistoryByDate !== 'object') {
        window.appState.waterHistoryByDate = {};
    }
    window.appState.waterHistoryByDate[todayKey] = 0;
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity("Water reset");
    } else if (typeof saveState === 'function') {
        saveState();
    }
    window.updateUI();
    showNotification("Hydration Reset", "Daily water counter reset to 0 ml.", "info");
}

function toggleWaterInlineSettings(open) {
    const std = document.getElementById('hydration-standard-view');
    const inl = document.getElementById('hydration-inline-settings');
    if (open) {
        std.classList.add('hidden');
        inl.classList.remove('hidden');
        document.getElementById('inline-water-goal').value = window.appState.dailyWaterGoalMl || 2500;
        document.getElementById('inline-water-size').value = window.appState.glassSizeMl || 250;
        const intervalEl = document.getElementById('inline-water-interval');
        if (intervalEl) intervalEl.value = window.appState.waterReminderIntervalMin || 90;
    } else {
        inl.classList.add('hidden');
        std.classList.remove('hidden');
    }
}

function saveInlineWaterSettings(e) {
    e.preventDefault();
    window.appState.dailyWaterGoalMl = parseInt(document.getElementById('inline-water-goal').value) || 2500;
    window.appState.glassSizeMl = parseInt(document.getElementById('inline-water-size').value) || 250;
    const intervalInput = document.getElementById('inline-water-interval');
    if (intervalInput) {
        window.appState.waterReminderIntervalMin = Math.max(5, Math.min(360, parseInt(intervalInput.value) || 90));
    }
    window.appState.lastWaterReminderAt = Date.now();
    if (typeof window.fpMarkWaterActivityNow === 'function') {
        window.fpMarkWaterActivityNow(window.appState.lastWaterReminderAt);
    }
    toggleWaterInlineSettings(false);
    saveState();
    window.updateUI();
    showNotification("Hydration Updated", `Goal set to ${window.appState.dailyWaterGoalMl}ml (${window.appState.glassSizeMl}ml glass, reminder every ${window.appState.waterReminderIntervalMin || 90}m).`, "success");
}

// Motivation Hub: Non-Repeating Permutation Algorithm (Fisher-Yates Cycle)
// Ensures 50+ quotes are never repeated on startups until the entire collection is shown
function getNextUniqueMotivationalQuote() {
    const total = motivationalQuotes.length;
    let order = [];
    try {
        order = JSON.parse(localStorage.getItem('focuspulse_quote_order') || '[]');
    } catch(e) { order = []; }

    let currIdx = parseInt(localStorage.getItem('focuspulse_quote_index'), 10);
    if (isNaN(currIdx)) currIdx = -1;

    // Validate if the stored order is fresh and complete
    if (!Array.isArray(order) || order.length !== total || order.some(i => i < 0 || i >= total)) {
        order = Array.from({ length: total }, (_, i) => i);
        // Fisher-Yates Shuffle
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        currIdx = -1;
    }

    currIdx++;
    if (currIdx >= order.length) {
        // Complete cycle finished: reshuffle for the next cycle
        const lastQuoteIdx = order[order.length - 1];
        for (let i = order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        // Avoid back-to-back duplicate across cycle boundaries
        if (order[0] === lastQuoteIdx && order.length > 1) {
            [order[0], order[1]] = [order[1], order[0]];
        }
        currIdx = 0;
    }

    try {
        localStorage.setItem('focuspulse_quote_order', JSON.stringify(order));
        localStorage.setItem('focuspulse_quote_index', currIdx.toString());
    } catch(e) {}

    return motivationalQuotes[order[currIdx]];
}

function rotateQuote() {
    const quote = getNextUniqueMotivationalQuote();
    const box = document.getElementById('motivation-quote-box');
    if (box) {
        box.classList.remove('section-entering');
        void box.offsetWidth;
        box.innerText = `"${quote}"`;
        box.classList.add('section-entering');
    }
}
window.rotateQuote = rotateQuote;

// Automatically display a fresh unique motivational quote on startup
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { setTimeout(rotateQuote, 50); });
} else {
    setTimeout(rotateQuote, 50);
}

function copyQuote(btn) {
    const quoteText = document.getElementById('motivation-quote-box').innerText;
    const textToCopy = `${quoteText}\n-FocusPulse`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).catch(() => {});
    } else {
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
    }
    const span = btn.querySelector('.copy-text');
    if (span) {
        const orig = span.innerText;
        span.innerText = "Copied...";
        span.style.color = "#10b981";
        setTimeout(() => { span.innerText = orig; span.style.color = ""; }, 1500);
    }
    showNotification("Quote Copied", "Motivational quote copied to clipboard!", "success");
}

// Active Plans / Schedules & Weekly Scheduled Rest Days
const FP_WEEKDAY_LABELS = [
    { idx: 0, label: 'Sun' },
    { idx: 1, label: 'Mon' },
    { idx: 2, label: 'Tue' },
    { idx: 3, label: 'Wed' },
    { idx: 4, label: 'Thu' },
    { idx: 5, label: 'Fri' },
    { idx: 6, label: 'Sat' }
];

function renderScheduledRestDaysStrip() {
    const strip = document.getElementById('scheduled-rest-days-strip');
    if (!strip || !window.appState) return;
    const restDays = Array.isArray(window.appState.scheduledRestDays) ? window.appState.scheduledRestDays : [];
    const restSet = new Set(restDays.map(Number).filter(n => !isNaN(n) && n >= 0 && n <= 6));

    strip.innerHTML = FP_WEEKDAY_LABELS.map(d => {
        const isRest = restSet.has(d.idx);
        return `
            <button type="button" data-fp-click="toggleScheduledRestDay" data-fp-arg0="${d.idx}" data-fp-argtypes="str"
                aria-pressed="${isRest ? 'true' : 'false'}"
                title="${isRest ? `${d.label}: Scheduled Rest Day (click for Study Day)` : `${d.label}: Study Day (click to mark Rest Day)`}"
                class="py-1.5 px-1 rounded-xl text-[10px] font-extrabold border transition flex flex-col items-center justify-center gap-0.5 ${
                    isRest
                        ? 'border-amber-500/50 bg-amber-500/20 text-amber-700 dark:text-amber-300 shadow-xs'
                        : 'border-white/50 dark:border-white/10 bg-white/40 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-white/10'
                }">
                <span>${d.label}</span>
                <span class="text-[8px] font-bold opacity-80">${isRest ? 'Rest' : 'Study'}</span>
            </button>
        `;
    }).join('');
}

window.toggleScheduledRestDay = function(dayIdx) {
    if (!window.appState) return;
    const idx = Number(dayIdx);
    if (isNaN(idx) || idx < 0 || idx > 6) return;
    const cur = Array.isArray(window.appState.scheduledRestDays)
        ? window.appState.scheduledRestDays.map(Number).filter(n => !isNaN(n) && n >= 0 && n <= 6)
        : [];
    const exists = cur.includes(idx);
    const next = exists ? cur.filter(x => x !== idx) : [...cur, idx].sort((a, b) => a - b);
    // Prevent marking all 7 days as rest days
    if (next.length >= 7) {
        showNotification("Rest Days Limit", "Keep at least 1 planned study day per week.", "warning");
        return;
    }
    window.appState.scheduledRestDays = next;
    if (typeof evaluateStreakCalendar === 'function') evaluateStreakCalendar();
    saveState();
    renderScheduledRestDaysStrip();
    if (typeof window.renderZenithDashboardAndProfile === 'function') window.renderZenithDashboardAndProfile();
    if (typeof window.updateUI === 'function') window.updateUI();
};

window.autoDeriveRestDaysFromPlans = function() {
    if (!window.appState) return;
    const plans = Array.isArray(window.appState.schedules) ? window.appState.schedules : [];
    if (plans.length === 0) {
        showNotification("No Study Plans", "Add at least one Active Study Plan first to auto-detect rest days.", "info");
        return;
    }
    const dayMap = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    const studyDays = new Set();
    plans.forEach(p => {
        const raw = String(p?.days || '').toLowerCase();
        if (raw.includes('daily') || raw.includes('every day') || raw.includes('all')) {
            [0, 1, 2, 3, 4, 5, 6].forEach(i => studyDays.add(i));
            return;
        }
        if (raw.includes('mon - fri') || raw.includes('weekdays')) {
            [1, 2, 3, 4, 5].forEach(i => studyDays.add(i));
        }
        Object.keys(dayMap).forEach(k => {
            if (raw.includes(k)) studyDays.add(dayMap[k]);
        });
    });
    if (studyDays.size === 0) {
        showNotification("Auto Rest Days", "Could not detect specific weekdays from your plans. Tap days directly below.", "info");
        return;
    }
    const restDays = [0, 1, 2, 3, 4, 5, 6].filter(i => !studyDays.has(i));
    if (restDays.length >= 7) return;
    window.appState.scheduledRestDays = restDays;
    if (typeof evaluateStreakCalendar === 'function') evaluateStreakCalendar();
    saveState();
    renderScheduledRestDaysStrip();
    if (typeof window.renderZenithDashboardAndProfile === 'function') window.renderZenithDashboardAndProfile();
    if (typeof window.updateUI === 'function') window.updateUI();
    const names = restDays.length ? restDays.map(i => FP_WEEKDAY_LABELS[i].label).join(', ') : 'None (7 study days)';
    showNotification("Rest Days Updated", `Scheduled rest days set from Study Plans: ${names}.`, "success");
};

function renderSchedules() {
    renderScheduledRestDaysStrip();
    const container = document.getElementById('schedules-container');
    if (!container) return;
    if (!window.appState.schedules || window.appState.schedules.length === 0) {
        container.innerHTML = '<p class="text-xs text-slate-600 dark:text-slate-400 font-semibold text-center py-4">No active plans.</p>';
        return;
    }
    container.innerHTML = window.appState.schedules.map(s => `
        <div class="bg-white/50 dark:bg-white/[0.04] border border-white/60 dark:border-white/10 p-3.5 rounded-2xl text-xs space-y-1 relative group">
            <div class="absolute top-2.5 right-2.5 flex gap-1.5 opacity-80 group-hover:opacity-100 transition">
                <button data-fp-click="editSchedule" data-fp-arg0="${s.id}" class="text-indigo-500 hover:text-indigo-700 p-1" title="Edit Plan"><i class="fa-solid fa-pen text-[10px]"></i></button>
                <button data-fp-click="deleteSchedule" data-fp-arg0="${s.id}" class="text-red-500 hover:text-red-700 p-1" title="Delete Plan"><i class="fa-solid fa-trash text-[10px]"></i></button>
            </div>
            <p class="font-bold" style="color:var(--v-accent)">${escapeHtml(s.presetName)}</p>
            <p class="text-slate-800 dark:text-slate-200 font-semibold">${s.hours} Hours / ${s.sessions} Sessions (${escapeHtml(s.days || 'Mon - Fri')})</p>
        </div>
    `).join('');
}

function openScheduleModal(isEdit = false, schedId = null) {
    editingScheduleId = schedId;
    const titleEl = document.getElementById('sched-modal-title');
    if (isEdit && schedId) {
        titleEl.innerText = 'Edit Active Plan';
        const s = window.appState.schedules.find(x => x.id === schedId);
        if (s) {
            document.getElementById('sched-name-input').value = s.presetName;
            document.getElementById('sched-hours-input').value = s.hours;
            document.getElementById('sched-sessions-input').value = s.sessions;
        }
    } else {
        titleEl.innerText = 'Add Active Plan';
        document.getElementById('sched-name-input').value = 'Balanced Weekdays';
        document.getElementById('sched-hours-input').value = '3';
        document.getElementById('sched-sessions-input').value = '3';
    }
    document.getElementById('schedule-modal').classList.remove('hidden');
}

function editSchedule(id) {
    openScheduleModal(true, id);
}

function handleScheduleSubmit(e) {
    e.preventDefault();
    const name = document.getElementById('sched-name-input').value.trim();
    const hours = parseInt(document.getElementById('sched-hours-input').value) || 3;
    const sessions = parseInt(document.getElementById('sched-sessions-input').value) || 3;
    const checkedDays = Array.from(document.querySelectorAll('input[name="sched-day"]:checked')).map(el => el.value);
    const days = checkedDays.length > 0 ? checkedDays.join(', ') : 'Mon - Fri';

    if (editingScheduleId) {
        const s = window.appState.schedules.find(x => x.id === editingScheduleId);
        if (s) {
            s.presetName = name;
            s.hours = hours;
            s.sessions = sessions;
            s.days = days;
            s.updatedAt = Date.now();
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('schedule_upsert', s.id, null, JSON.parse(JSON.stringify(s)));
            }
        }
        editingScheduleId = null;
        showNotification("Plan Updated", `Updated "${name}" study schedule.`, "success");
    } else {
        const newSched = { id: 'sched-' + Date.now(), presetName: name, hours, sessions, days, createdAt: Date.now(), updatedAt: Date.now() };
        window.appState.schedules.push(newSched);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('schedule_upsert', newSched.id, null, JSON.parse(JSON.stringify(newSched)));
        }
        showNotification("Plan Added", `Added "${name}" to Active Plans.`, "success");
    }
    saveState();
    closeScheduleModal();
    window.updateUI();
}

function deleteSchedule(id) {
    window.appState.schedules = window.appState.schedules.filter(s => s.id !== id);
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.schedules || typeof window.appState.tombstones.schedules !== 'object') window.appState.tombstones.schedules = {};
    window.appState.tombstones.schedules[String(id)] = Date.now();
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('schedule_delete', id, null, null, true);
    }
    saveState();
    window.updateUI();
    showNotification("Plan Removed", "Study schedule removed.", "info");
}

// Account & Profile Update
async function handleAccountSubmit(e) {
    e.preventDefault();
    const newName = document.getElementById('account-name-input').value.trim();
    const newSubjects = document.getElementById('account-subjects-input').value.trim();
    if (!newName) return;

    window.appState.user.name = newName;
    window.appState.user.subjects = newSubjects;
    if (typeof syncCoursesFromSubjectsString === 'function') syncCoursesFromSubjectsString(newSubjects);
    window.appState.user.isCustomName = true;
    window.appState.updatedAt = Date.now();
    window.appState.userPrefsUpdatedAt = window.appState.updatedAt;
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('prefs_update', 'profile', null, { user: window.appState.user });
    }
    window.updateUI();
    showNotification("Profile Saved", `Display name updated to "${newName}" and synced to database!`, "success");
}

async function handleInlineProfileSave(e) {
    e.preventDefault();
    const nameEl = document.getElementById('inline-profile-name-input');
    const subjEl = document.getElementById('inline-profile-subjects-input');
    const newName = (nameEl ? nameEl.value : '').trim();
    const newSubjects = (subjEl ? subjEl.value : '').trim();
    if (!newName) return;

    window.appState.user.name = newName;
    window.appState.user.subjects = newSubjects;
    if (typeof syncCoursesFromSubjectsString === 'function') syncCoursesFromSubjectsString(newSubjects);
    window.appState.user.isCustomName = true;
    window.appState.updatedAt = Date.now();
    window.appState.userPrefsUpdatedAt = window.appState.updatedAt;
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('prefs_update', 'profile', null, { user: window.appState.user });
    }

    try {
        localStorage.setItem('focuspulse_guest_name', newName);
        localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));
    } catch (err) {}

    saveState(true);
    if (window.firebaseUpdateProfileName) {
        await window.firebaseUpdateProfileName(newName, newSubjects);
    }
    window.updateUI();
    showNotification("Account Updated", `Your name "${newName}" is saved locally and synced to cloud!`, "success");
}

let _workspaceDrawerCloseTimer = null;
function syncWorkspaceDrawerBounds() {
    const panel = document.getElementById('workspace-panel');
    if (!panel) return;
    const isDesk = document.documentElement.classList.contains('desk-ui');
    const isMobNarrow = !isDesk && window.innerWidth < 640;
    if (isMobNarrow) {
        panel.style.top = '0px';
        panel.style.height = '100vh';
        return;
    }
    const topbar = document.getElementById('fp-topbar');
    const mainGrid = document.getElementById('main-focus-grid');
    let topOffset = isDesk ? 44 : 52;
    if (topbar && !topbar.classList.contains('hidden')) {
        const rect = topbar.getBoundingClientRect();
        topOffset = Math.max(topOffset, Math.ceil(rect.bottom || 0), Math.ceil(topbar.offsetHeight || 0));
    }
    if (!isDesk && mainGrid) {
        const gridRect = mainGrid.getBoundingClientRect();
        if (gridRect && gridRect.top > 20) {
            topOffset = Math.max(topOffset, Math.ceil(gridRect.top));
        }
    }
    panel.style.top = `${topOffset}px`;
    panel.style.height = `calc(100vh - ${topOffset}px)`;
}

function toggleWorkspace(forceOpen = null) {
    const panel = document.getElementById('workspace-panel');
    if (!panel) return;
    isWorkspaceOpen = (typeof forceOpen === 'boolean') ? forceOpen : !isWorkspaceOpen;
    if (_workspaceDrawerCloseTimer) {
        clearTimeout(_workspaceDrawerCloseTimer);
        _workspaceDrawerCloseTimer = null;
    }
    if (isWorkspaceOpen) {
        syncWorkspaceDrawerBounds();
        panel.classList.remove('hidden');
        panel.classList.remove('fp-workspace-open');
        void panel.offsetWidth;
        requestAnimationFrame(() => {
            panel.classList.add('fp-workspace-open');
        });
    } else {
        panel.classList.remove('fp-workspace-open');
        _workspaceDrawerCloseTimer = setTimeout(() => {
            if (!isWorkspaceOpen && panel) {
                panel.classList.add('hidden');
            }
        }, 340);
    }
}

function addWorkspaceTodo() {
    const container = document.getElementById('workspace-todos');
    const div = document.createElement('div');
    div.className = 'flex items-center gap-2';
    div.innerHTML = `<input type="checkbox" aria-label="Mark workspace quick task complete" class="w-4 h-4 rounded text-amber-500 shrink-0"><input type="text" aria-label="Workspace quick task" placeholder="Quick task..." class="flex-1 bg-white/50 dark:bg-[#050508] border border-white/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-white font-medium">`;
    container.appendChild(div);
}

function toggleLiquidGlassEffect() {
    window.appState.liquidEffect = !Boolean(window.appState.liquidEffect);
    applyLiquidGlass(window.appState.liquidEffect, true);
    applyThemeVariables();
    fpRecordAppearancePrefsMutation();
    saveState();
    renderThemePalettes();
    showNotification(
        window.appState.liquidEffect ? "Liquid Glass Mode: ON" : "Solid Theme Mode: ON (Liquid OFF)",
        window.appState.liquidEffect
            ? "Applied subtle liquid glass across containers, navigation & buttons over your static canvas."
            : "Activated solid theme & custom palette engine.",
        "info"
    );
}

function initLiquidGlassDisplacementEngine(forceRebuild = false) {
    try {
        const feImg = document.getElementById('liquid-glass-disp-img');
        if (!feImg) return;
        if (window._fpLiquidDispUrl && !forceRebuild) {
            if (feImg.getAttribute('href') !== window._fpLiquidDispUrl) {
                feImg.setAttribute('href', window._fpLiquidDispUrl);
            }
            return;
        }
        const W = 512;
        const H = 360;
        const R = 28;
        const bezel = 34;
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const imgData = ctx.createImageData(W, H);
        const d = imgData.data;
        const halfW = W / 2 - R;
        const halfH = H / 2 - R;

        for (let y = 0; y < H; y++) {
            const cy = y - H / 2 + 0.5;
            const ay = Math.abs(cy) - halfH;
            for (let x = 0; x < W; x++) {
                const cx = x - W / 2 + 0.5;
                const ax = Math.abs(cx) - halfW;
                const qx = Math.max(ax, 0);
                const qy = Math.max(ay, 0);
                const outsideDist = Math.hypot(qx, qy);
                const insideDist = Math.min(Math.max(ax, ay), 0);
                const sdf = outsideDist + insideDist - R; // < 0 inside, 0 at curved edge

                let rx = 128;
                let gy = 128;
                if (sdf > -bezel && sdf <= 2) {
                    // Optical rounded bezel lens profile: flat center (128,128), smoothly curved outer edge
                    const t = Math.max(0, Math.min(1, (sdf + bezel) / bezel));
                    const lensCurve = t * t * (3 - 2 * t);
                    let nx = 0;
                    let ny = 0;
                    if (outsideDist > 0.001) {
                        nx = (qx / outsideDist) * Math.sign(cx);
                        ny = (qy / outsideDist) * Math.sign(cy);
                    } else if (ax >= ay) {
                        nx = Math.sign(cx);
                    } else {
                        ny = Math.sign(cy);
                    }
                    rx = Math.round(128 - nx * lensCurve * 116);
                    gy = Math.round(128 - ny * lensCurve * 116);
                }
                const idx = (y * W + x) * 4;
                d[idx] = Math.max(0, Math.min(255, rx));
                d[idx + 1] = Math.max(0, Math.min(255, gy));
                d[idx + 2] = 0;
                d[idx + 3] = 255;
            }
        }
        ctx.putImageData(imgData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        window._fpLiquidDispUrl = dataUrl;
        feImg.setAttribute('href', dataUrl);
        feImg.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', dataUrl);
    } catch (e) {}
}
window.initLiquidGlassDisplacementEngine = initLiquidGlassDisplacementEngine;

function applyLiquidGlass(isLiquid, skipSave = false) {
    const enabled = (isLiquid === true || isLiquid === 'true');
    if (window.appState) {
        window.appState.liquidEffect = enabled;
        if (!skipSave) {
            fpRecordAppearancePrefsMutation();
            if (typeof saveState === 'function') saveState(true);
        }
    }
    document.documentElement.classList.toggle('liquid-off', !enabled);
    document.documentElement.classList.toggle('liquid-on', enabled);
    if (enabled && typeof initLiquidGlassDisplacementEngine === 'function') {
        initLiquidGlassDisplacementEngine();
    }

    const pomo = document.getElementById('section-pomodoro');
    if (pomo) {
        if (enabled) {
            pomo.classList.add('liquid-panel');
            pomo.classList.remove('glass-panel');
        } else {
            pomo.classList.remove('liquid-panel');
            pomo.classList.add('glass-panel');
        }
    }

    ['liquid-toggle-btn-label', 'side-liquid-btn-label', 'page-liquid-btn-label'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerText = enabled ? 'Liquid Glass: ON' : 'Liquid Glass: OFF';
    });

    const sideBtn = document.getElementById('side-liquid-btn-label')?.parentElement;
    if (sideBtn) {
        sideBtn.classList.toggle('active', enabled);
    }
    const pageBtn = document.getElementById('page-liquid-btn-label')?.parentElement;
    if (pageBtn) {
        if (enabled) {
            pageBtn.classList.add('bg-cyan-500/25', 'border-cyan-500');
            pageBtn.classList.remove('bg-cyan-500/15', 'border-cyan-500/40');
        } else {
            pageBtn.classList.remove('bg-cyan-500/25', 'border-cyan-500');
            pageBtn.classList.add('bg-cyan-500/15', 'border-cyan-500/40');
        }
    }

    const modeBanner = document.getElementById('liquid-mode-status-banner');
    if (modeBanner && window.appState) {
        const isWhiteMode = window.appState.theme === 'light';
        const surfaceName = isWhiteMode ? 'White Mode' : 'Dark Mode';
        const accent = window.appState.accentColor || '#5f5bf6';
        if (enabled) {
            modeBanner.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles text-cyan-500 mr-1.5"></i> <strong>Liquid Glass Mode is ON (${surfaceName})</strong> — translucent frosted glass & gradients are active, with accent palette <code class="px-1.5 py-0.5 rounded text-[10px]" style="background:var(--v-bg3)">${accent}</code>.`;
        } else {
            const activeThemeObj = (typeof FP_THEMES !== 'undefined' && Array.isArray(FP_THEMES)) ? FP_THEMES.find(t => t.id === window.appState.solidTheme) : null;
            const tName = activeThemeObj ? activeThemeObj.name : 'Custom Theme';
            modeBanner.innerHTML = `<i class="fa-solid fa-palette mr-1.5" style="color:var(--v-accent)"></i> <strong>Solid Theme Mode is ACTIVE (${tName} • ${surfaceName})</strong> — zero gradients, zero blur/transparency, using accent palette <code class="px-1.5 py-0.5 rounded text-[10px]" style="background:var(--v-bg3)">${accent}</code>.`;
        }
    }
}
window.applyLiquidGlass = applyLiquidGlass;

window.getFocusPulseOAuthThemeJson = function() {
    try {
        const root = document.documentElement;
        const cs = getComputedStyle(root);
        const surface = (root.getAttribute('data-surface') === 'light' || !root.classList.contains('dark')) ? 'light' : 'dark';
        const liquid = root.classList.contains('liquid-on');
        const val = (prop, fb) => (cs.getPropertyValue(prop) || '').trim() || fb;
        return JSON.stringify({
            surface,
            liquid,
            bg0: val('--v-bg0', surface === 'light' ? '#f8fafc' : '#090a0f'),
            bg1: val('--v-bg1', surface === 'light' ? '#ffffff' : '#111422'),
            bg2: val('--v-bg2', surface === 'light' ? '#f1f5f9' : '#181c2e'),
            fg: val('--v-fg', surface === 'light' ? '#0f172a' : '#f8fafc'),
            fg2: val('--v-fg2', surface === 'light' ? '#475569' : '#94a3b8'),
            bdr: val('--v-bdr2', surface === 'light' ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.20)'),
            accent: val('--v-accent', '#6366f1'),
            accentFg: val('--v-accent-fg', '#ffffff'),
            secondary: val('--v-secondary', '#22d3ee')
        });
    } catch (_) {
        return JSON.stringify({ surface: 'dark', liquid: false });
    }
};

function toggleDarkMode() {
    if (typeof window.playUiSound === 'function') {
        window.playUiSound('toggle');
    }
    const nextMode = (window.appState.theme === 'light') ? 'dark' : 'light';
    setSurfaceMode(nextMode);
}

function openBetaModal() { document.getElementById('beta-modal').classList.remove('hidden'); }
function closeBetaModal() { document.getElementById('beta-modal').classList.add('hidden'); }
function openGuideModal() { document.getElementById('guide-modal').classList.remove('hidden'); }
function closeGuideModal() { document.getElementById('guide-modal').classList.add('hidden'); }
function closeTaskViewModal() { document.getElementById('task-view-modal').classList.add('hidden'); }
function openCategoryManagerModal() { document.getElementById('category-manage-modal').classList.remove('hidden'); }
function closeCategoryManagerModal() { document.getElementById('category-manage-modal').classList.add('hidden'); }
function openSettingsModal(appearanceOnly = false) {
    renderThemePalettes();
    const tabsRow = document.getElementById('quick-settings-tabs-row');
    const fullBtn = document.getElementById('quick-settings-full-btn');
    const titleEl = document.getElementById('quick-settings-modal-title');
    if (appearanceOnly) {
        switchQuickTab('appearance');
        if (tabsRow) tabsRow.classList.add('hidden');
        if (fullBtn) fullBtn.classList.add('hidden');
        if (titleEl) titleEl.innerText = 'Quick Appearance';
    } else {
        if (tabsRow) tabsRow.classList.remove('hidden');
        if (fullBtn) fullBtn.classList.remove('hidden');
        if (titleEl) titleEl.innerText = 'Quick Appearance & App Settings';
    }
    document.getElementById('settings-modal').classList.remove('hidden');
}
function openQuickAppearanceModal() {
    openSettingsModal(true);
}
window.openQuickAppearanceModal = openQuickAppearanceModal;
function closeSettingsModal() { document.getElementById('settings-modal').classList.add('hidden'); }
function closeScheduleModal() { document.getElementById('schedule-modal').classList.add('hidden'); }
function openAccountModal() {
    if (typeof window.updateOnboardingAccountStatusUI === 'function') window.updateOnboardingAccountStatusUI();
    document.getElementById('account-modal').classList.remove('hidden');
}
function closeAccountModal() { document.getElementById('account-modal').classList.add('hidden'); }

function escapeHtml(text) {
    return String(text || '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[m]));
}


// =========================================================================
// CUSTOM UI SELECTION DROPDOWNS (Category & Sub-Category Same as App UI)
// =========================================================================
const CUSTOM_SELECT_IDS = [
    { selectId: 'inline-task-cat', icon: 'fa-solid fa-folder-tree' },
    { selectId: 'manage-cat-select', icon: 'fa-solid fa-layer-group' },
    { selectId: 'new-habit-category-input', icon: 'fa-solid fa-fire-flame-curved' }
];

function syncCustomSelect(selectId, iconClass = 'fa-solid fa-folder') {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;

    // Defensively unwrap any generic .fp-ui-select-wrap so duplicate triggers never appear side by side
    const legacyUiWrap = selectEl.closest('.fp-ui-select-wrap');
    if (legacyUiWrap && legacyUiWrap.parentNode) {
        const legacyParent = legacyUiWrap.parentNode;
        legacyParent.insertBefore(selectEl, legacyUiWrap);
        legacyUiWrap.remove();
        delete selectEl.dataset.fpCustomSelectReady;
        selectEl._fpWrap = null;
        selectEl.style.position = '';
        selectEl.style.opacity = '';
        selectEl.style.pointerEvents = '';
        selectEl.style.width = '';
        selectEl.style.height = '';
    }

    let wrapper = document.getElementById(`fp-custom-wrap-${selectId}`);
    if (!wrapper) {
        wrapper = document.createElement('div');
        wrapper.id = `fp-custom-wrap-${selectId}`;
        wrapper.className = 'fp-custom-select-wrapper';
        selectEl.parentNode.insertBefore(wrapper, selectEl);
        wrapper.appendChild(selectEl);
        selectEl.classList.add('fp-select-native-hidden');

        const triggerBtn = document.createElement('button');
        triggerBtn.type = 'button';
        triggerBtn.id = `fp-custom-btn-${selectId}`;
        triggerBtn.className = 'fp-custom-select-trigger';
        triggerBtn.onclick = function(e) {
            e.stopPropagation();
            toggleCustomSelectMenu(selectId);
        };
        wrapper.appendChild(triggerBtn);

        const menuDiv = document.createElement('div');
        menuDiv.id = `fp-custom-menu-${selectId}`;
        menuDiv.className = 'fp-custom-select-menu';
        wrapper.appendChild(menuDiv);
    }

    const triggerBtn = document.getElementById(`fp-custom-btn-${selectId}`);
    const menuDiv = document.getElementById(`fp-custom-menu-${selectId}`);
    const options = Array.from(selectEl.options || []);
    const selectedValue = selectEl.value || (options[0] ? options[0].value : '');
    const selectedOpt = options.find(o => o.value === selectedValue) || options[0];
    const selectedLabel = selectedOpt ? selectedOpt.textContent : 'Select...';

    if (triggerBtn) {
        triggerBtn.innerHTML = `
            <span class="flex items-center gap-2 truncate">
                <i class="${iconClass} text-[11px]" style="color:var(--v-accent)"></i>
                <span class="truncate">${escapeHtml(selectedLabel)}</span>
            </span>
            <i class="fa-solid fa-chevron-down fp-select-chevron"></i>
        `;
    }

    if (menuDiv) {
        menuDiv.innerHTML = options.map(opt => {
            const isSel = opt.value === selectedValue;
            return `
                <button type="button"
                    data-fp-stop="1" data-fp-click="chooseCustomSelectOption" data-fp-arg0="${selectId}" data-fp-arg1="${escapeHtml(opt.value)}"
                    class="fp-custom-select-option ${isSel ? 'selected' : ''}">
                    <span class="truncate">${escapeHtml(opt.textContent)}</span>
                    ${isSel ? '<i class="fa-solid fa-check text-[10px]" style="color:var(--v-accent)"></i>' : ''}
                </button>
            `;
        }).join('');
    }
}

function syncAllCustomSelects() {
    CUSTOM_SELECT_IDS.forEach(item => syncCustomSelect(item.selectId, item.icon));
}

function toggleCustomSelectMenu(selectId) {
    const targetWrap = document.getElementById(`fp-custom-wrap-${selectId}`);
    if (!targetWrap) return;
    const isOpen = targetWrap.classList.contains('open');
    closeAllCustomSelectMenus();
    if (!isOpen) {
        syncCustomSelect(
            selectId,
            (CUSTOM_SELECT_IDS.find(x => x.selectId === selectId) || {}).icon || 'fa-solid fa-folder'
        );
        targetWrap.classList.add('open');
    }
}

function closeAllCustomSelectMenus() {
    document.querySelectorAll('.fp-custom-select-wrapper.open').forEach(el => {
        el.classList.remove('open');
    });
}

function chooseCustomSelectOption(selectId, val) {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;
    selectEl.value = val;
    closeAllCustomSelectMenus();
    if (typeof selectEl.onchange === 'function') {
        selectEl.onchange(new Event('change'));
    } else {
        selectEl.dispatchEvent(new Event('change'));
    }
    syncAllCustomSelects();
}

document.addEventListener('click', () => {
    closeAllCustomSelectMenus();
});

// =========================================================================
// SETTINGS -> UPDATES, LIVE GITHUB VERSION REPORT & CREDITS (azmee7 (Azmi))
// =========================================================================
function normalizeSemver(v) {
    if (!v) return '1.1.0';
    const clean = String(v).trim().toLowerCase().replace(/^v/, '');
    const parts = clean.split('.').map(p => parseInt(p, 10) || 0);
    while (parts.length < 3) parts.push(0);
    return parts.slice(0, 3).join('.');
}

function isNewerSemver(latest, current) {
    const lParts = normalizeSemver(latest).split('.').map(Number);
    const cParts = normalizeSemver(current).split('.').map(Number);
    for (let i = 0; i < 3; i++) {
        if (lParts[i] > cParts[i]) return true;
        if (lParts[i] < cParts[i]) return false;
    }
    return false;
}

function renderUpdatesAndCreditsUI() {
    const state = window.appState || {};
    const autoCheck = state.autoCheckUpdates !== false;
    const toggleBtn = document.getElementById('auto-update-switch-btn');
    if (toggleBtn) {
        if (autoCheck) toggleBtn.classList.add('active');
        else toggleBtn.classList.remove('active');
        toggleBtn.setAttribute('aria-checked', autoCheck ? 'true' : 'false');
    }

    const installedVer = state.installedVersion || 'v1.1.0';
    const latestVer = state.latestVersion || installedVer;

    const topBadge = document.getElementById('topbar-installed-version-badge');
    if (topBadge) topBadge.innerText = installedVer;

    const installedEl = document.getElementById('fp-installed-version-text');
    const latestEl = document.getElementById('fp-latest-version-text');
    if (installedEl) installedEl.innerText = installedVer;
    if (latestEl) latestEl.innerText = latestVer;

    const bannerHeading = document.getElementById('fp-banner-heading');
    const bannerSubtext = document.getElementById('fp-banner-subtext');
    const bannerBtnLabel = document.getElementById('fp-banner-btn-label');
    const bannerActionWrap = document.getElementById('fp-banner-action-wrap');

    const hasNewerUpdate = isNewerSemver(latestVer, installedVer);

    if (hasNewerUpdate) {
        if (bannerHeading) {
            bannerHeading.innerHTML = `<span class="inline-flex items-center gap-1.5 text-amber-500 font-extrabold"><i class="fa-solid fa-sparkles"></i> Update Available: <span id="fp-banner-version" class="font-mono">${escapeHtml(latestVer)}</span></span>`;
        }
        if (bannerSubtext) {
            bannerSubtext.innerText = `A newer FocusPulse build (${latestVer}) is ready to download. Your installed version is ${installedVer}.`;
        }
        if (bannerBtnLabel) {
            bannerBtnLabel.innerText = `Update to ${latestVer}`;
        }
        if (bannerActionWrap) bannerActionWrap.classList.remove('hidden');
    } else {
        if (bannerHeading) {
            bannerHeading.innerHTML = `FocusPulse is up to date <span class="text-emerald-500 font-black ml-1.5"><i class="fa-solid fa-circle-check"></i></span>`;
        }
        if (bannerSubtext) {
            bannerSubtext.innerText = `Installed version ${installedVer} is the latest release. You're running the newest build with all features active.`;
        }
        if (bannerActionWrap) bannerActionWrap.classList.add('hidden');
    }
}

async function fetchLatestGitHubReleaseVersion(silent = true) {
    const repo = (window.appState && window.appState.githubRepo) ? window.appState.githubRepo : 'azmee7/focuspulse';
    let reportedVersion = null;
    try {
        const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
            headers: { 'Accept': 'application/vnd.github+json' }
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.tag_name) {
                reportedVersion = String(data.tag_name).trim();
            }
        } else {
            const tagsRes = await fetch(`https://api.github.com/repos/${repo}/tags`, {
                headers: { 'Accept': 'application/vnd.github+json' }
            });
            if (tagsRes.ok) {
                const tags = await tagsRes.json();
                if (Array.isArray(tags) && tags.length > 0 && tags[0].name) {
                    reportedVersion = String(tags[0].name).trim();
                }
            }
        }
    } catch (e) {}

    if (reportedVersion) {
        window.appState.latestVersion = reportedVersion;
    } else if (!window.appState.latestVersion) {
        window.appState.latestVersion = window.appState.installedVersion || 'v1.1.0';
    }
    saveState();
    renderUpdatesAndCreditsUI();

    if (!silent) {
        const installed = window.appState.installedVersion || 'v1.1.0';
        const latest = window.appState.latestVersion || installed;
        if (isNewerSemver(latest, installed)) {
            showNotification(
                `Update Available: ${latest} 🚀`,
                `GitHub Releases reports version ${latest} (Installed: ${installed}).`,
                "success"
            );
        } else {
            showNotification(
                `Up to Date (${installed}) ✅`,
                `Installed version (${installed}) matches the latest GitHub report (${latest}).`,
                "success"
            );
        }
    } else if (typeof window.maybeEmitStartupUpdateChime === 'function') {
        window.maybeEmitStartupUpdateChime();
    }
}

window.maybeEmitStartupUpdateChime = function(forceBypassThrottle = false) {
    try {
        const st = window.appState;
        if (!st || st.autoCheckUpdates === false) return false;
        const installed = st.installedVersion || 'v1.1.0';
        const latest = st.latestVersion || installed;
        if (!isNewerSemver(latest, installed)) return false;

        const TWELVE_HOURS_MS = 12 * 60 * 60 * 1000;
        const now = Date.now();
        let lastAt = 0;
        try {
            lastAt = Number(localStorage.getItem('focuspulse_last_update_chime_at') || 0);
        } catch (e) {}

        if (!forceBypassThrottle && lastAt > 0 && (now - lastAt) < TWELVE_HOURS_MS) {
            return false;
        }
        try {
            localStorage.setItem('focuspulse_last_update_chime_at', String(now));
        } catch (e) {}

        if (typeof window.emitUpdateAvailableChime === 'function') {
            window.emitUpdateAvailableChime(latest);
            return true;
        }
    } catch (e) {}
    return false;
};

function toggleAutoUpdateOnStartup() {
    window.appState.autoCheckUpdates = !(window.appState.autoCheckUpdates !== false);
    saveState();
    renderUpdatesAndCreditsUI();
    showNotification(
        window.appState.autoCheckUpdates ? "Auto-Update Check Enabled" : "Auto-Update Check Disabled",
        window.appState.autoCheckUpdates
            ? "FocusPulse will automatically check GitHub Releases on startup."
            : "Startup release checks paused.",
        "info"
    );
}

async function triggerManualUpdateCheck() {
    const btn = document.getElementById('fp-manual-check-btn');
    if (btn) {
        btn.innerHTML = `<i class="fa-solid fa-arrows-rotate fa-spin mr-1.5"></i> Checking...`;
    }
    await fetchLatestGitHubReleaseVersion(false);
    if (btn) {
        btn.innerHTML = `<i class="fa-solid fa-arrows-rotate mr-1.5"></i> Check Now`;
    }
}

window.openExternalUrl = function(url, labelHint = '') {
    const cleanUrl = String(url || '').trim();
    if (!cleanUrl) return;

    // 0. Android APK Native Bridge external browser / URI launcher
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function' && window.AndroidBridge.isAndroidNative()) {
            if (typeof window.AndroidBridge.openExternalBrowserUrl === 'function') {
                window.AndroidBridge.openExternalBrowserUrl(cleanUrl);
                return;
            }
            if (typeof window.AndroidBridge.openCustomTabAuth === 'function') {
                window.AndroidBridge.openCustomTabAuth(cleanUrl);
                return;
            }
        }
    } catch (e) {}

    // 1. Tauri environment: Invoke open_external_url command and plugin:opener
    try {
        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            window.__TAURI__.core.invoke('open_external_url', { url: cleanUrl })
                .catch(() => {
                    if (window.__TAURI__.opener && typeof window.__TAURI__.opener.openUrl === 'function') {
                        window.__TAURI__.opener.openUrl(cleanUrl).catch(() => {});
                    }
                });
            return;
        }
        if (window.__TAURI_INTERNALS__ && typeof window.__TAURI_INTERNALS__.invoke === 'function') {
            window.__TAURI_INTERNALS__.invoke('open_external_url', { url: cleanUrl })
                .catch(() => {
                    window.__TAURI_INTERNALS__.invoke('plugin:opener|open_url', { url: cleanUrl }).catch(() => {});
                });
            return;
        }
    } catch (e) {}

    // 2. Standard Web / WebView fallback
    try {
        const a = document.createElement('a');
        a.href = cleanUrl;
        if (!cleanUrl.startsWith('mailto:')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
        }
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    } catch (e) {
        try { window.open(cleanUrl, '_blank', 'noopener,noreferrer'); } catch (err) {}
    }
};

// Global click interceptor so ANY external link (<a href="https://..."> or mailto:) in EXE opens in default browser
document.addEventListener('click', (e) => {
    const anchor = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!anchor) return;
    const href = (anchor.getAttribute('href') || '').trim();
    if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
        const hasNativeBridge = Boolean(
            (window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function' && window.AndroidBridge.isAndroidNative()) ||
            (window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke) ||
            (window.__TAURI_INTERNALS__ && window.__TAURI_INTERNALS__.invoke)
        );
        if (hasNativeBridge) {
            e.preventDefault();
            window.openExternalUrl(href);
        }
    }
});

function downloadLatestFocusPulseRelease() {
    const latest = window.appState.latestVersion || 'v1.1.0';
    window.openExternalUrl('https://foc-it.github.io/FocusPulse/#/downloads');
    showNotification(
        `Opening FocusPulse Downloads (${latest})`,
        "Opened foc-it.github.io/FocusPulse/#/downloads in your default browser!",
        "success"
    );
}

function openFocItGitHub() {
    window.openExternalUrl('https://github.com/foc-it/FocusPulse');
    // Launched external browser
}

function openCreatorGitHub() {
    window.openExternalUrl('https://github.com/azmee7');
    showNotification("Opening GitHub (azmee7)", "Opened github.com/azmee7 in your default browser.", "info");
}

// =========================================================================
// INSTALL FOCUSPULSE MODAL CONTROLLER (FP-17)
// =========================================================================
let deferredPwaPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPwaPrompt = e;
});

async function probeGitHubReleaseAssetsStatus() {
    const winBadge = document.getElementById('install-win-status-badge');
    const apkBadge = document.getElementById('install-apk-status-badge');
    const winBtnText = document.getElementById('install-win-btn-label');
    const apkBtnText = document.getElementById('install-apk-btn-label');
    try {
        const res = await fetch('https://api.github.com/repos/foc-it/FocusPulse/releases/latest', {
            headers: { 'Accept': 'application/vnd.github+json' }
        });
        if (res.ok) {
            const data = await res.json();
            const assets = Array.isArray(data.assets) ? data.assets : [];
            const exeAsset = assets.find(a => a.name && a.name.toLowerCase().endsWith('.exe'));
            const signedApkAsset = assets.find(a => a.name && a.name.toLowerCase().endsWith('.apk') && !a.name.toLowerCase().includes('unsigned'));
            if (exeAsset) {
                if (winBadge) {
                    winBadge.innerText = 'Release Ready (.EXE)';
                    winBadge.className = 'text-[10px] px-2 py-0.5 rounded-full font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30';
                }
                if (winBtnText) winBtnText.innerText = 'Download Windows Installer (.EXE)';
            } else {
                if (winBadge) {
                    winBadge.innerText = 'View on GitHub Releases';
                    winBadge.className = 'text-[10px] px-2 py-0.5 rounded-full font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30';
                }
            }
            if (signedApkAsset) {
                if (apkBadge) {
                    apkBadge.innerText = 'Signed APK Ready';
                    apkBadge.className = 'text-[10px] px-2 py-0.5 rounded-full font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30';
                }
                if (apkBtnText) apkBtnText.innerText = 'Download Signed Android APK';
            } else {
                if (apkBadge) {
                    apkBadge.innerText = 'Signed Release Pending • View Releases';
                    apkBadge.className = 'text-[10px] px-2 py-0.5 rounded-full font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30';
                }
            }
            return;
        }
    } catch (e) {}
    if (winBadge) {
        winBadge.innerText = 'GitHub Releases (v1.1.0)';
    }
    if (apkBadge) {
        apkBadge.innerText = 'Signed APK via GitHub Releases';
    }
}

function openInstallAppModal() {
    const modal = document.getElementById('install-app-modal');
    if (modal) {
        modal.classList.remove('hidden');
        probeGitHubReleaseAssetsStatus();
    }
}

function closeInstallAppModal() {
    const modal = document.getElementById('install-app-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}

function triggerInstallPlatformAction(platform) {
    if (platform === 'windows') {
        window.openExternalUrl('https://github.com/foc-it/FocusPulse/releases/latest');
        showNotification('Windows Installer (.EXE)', 'Opening official FocusPulse GitHub Releases page.', 'info');
    } else if (platform === 'android') {
        window.openExternalUrl('https://github.com/foc-it/FocusPulse/releases/latest');
        showNotification('Android Signed APK', 'Opening official FocusPulse GitHub Releases page. Remember to allow installing from this source if prompted by Android.', 'info');
    } else if (platform === 'web') {
        if (deferredPwaPrompt) {
            deferredPwaPrompt.prompt();
            deferredPwaPrompt.userChoice.finally(() => {
                deferredPwaPrompt = null;
            });
        }
        closeInstallAppModal();
        showNotification('FocusPulse Web Suite Active ⚡', 'You are running the full FocusPulse Web Application right here!', 'success');
    }
}

// =========================================================================
// AUTOMATIC PLATFORM UI & MOBILE CONTAINER OVERFLOW ENGINE (FP-08, FP-09)
// - Windows .exe (Tauri / WebView2 / Electron) -> desk-ui (shows window & history controls)
// - Web Browser -> hides desktop window controls & < > ↻ history buttons, shows Install FocusPulse button
// - Android .apk / Mobile -> mobile-ui (single container per row, zero desktop controls)
// =========================================================================
function isNativeAndroidApkRuntime() {
    const ua = navigator.userAgent || '';
    const isCapacitorAndroid = Boolean(window.Capacitor && (!window.Capacitor.getPlatform || window.Capacitor.getPlatform() === 'android'));
    const isTauriAndroid = Boolean((window.__TAURI__ || window.__TAURI_INTERNALS__) && /Android/i.test(ua));
    const isAndroidWebView = /Android.*(wv|Version\/\d+\.\d+)/i.test(ua);
    return isCapacitorAndroid || isTauriAndroid || isAndroidWebView;
}

function isAndroidOrMobileRuntime() {
    const ua = navigator.userAgent || '';
    const isMobileUA = /Android|wv|Adr|Mobile|iPhone|iPad|iPod/i.test(ua);
    const isMobileViewport = window.innerWidth < 768;
    return isNativeAndroidApkRuntime() || isMobileUA || isMobileViewport;
}

function isWindowsDesktopExeRuntime() {
    if (isNativeAndroidApkRuntime()) return false;
    const ua = navigator.userAgent || '';
    const isTauriDesktop = Boolean((window.__TAURI__ || window.__TAURI_INTERNALS__) && !/Android|iPhone|iPad/i.test(ua));
    const isElectronOrHostBridge = Boolean(/Electron/i.test(ua) || window.focusPulseDesktop);
    return isTauriDesktop || isElectronOrHostBridge;
}

function detectAndApplyPlatformUI() {
    const isApk = isNativeAndroidApkRuntime();
    const isMobile = isAndroidOrMobileRuntime();
    const isWinDesktop = isWindowsDesktopExeRuntime();
    const isWebBrowser = !isWinDesktop && !isApk;

    const root = document.documentElement;
    root.classList.remove('apk-mobile-view');
    root.classList.toggle('android-apk', isApk);
    root.classList.toggle('mobile-ui', isMobile);
    root.classList.toggle('desk-ui', isWinDesktop);
    root.classList.toggle('web-ui', isWebBrowser);
    root.setAttribute('data-ui-mode', isMobile ? 'mobile' : (isWinDesktop ? 'desktop-exe' : 'web'));

    const fpTopbarEl = document.getElementById('fp-topbar');
    if (fpTopbarEl) {
        if (isApk) {
            fpTopbarEl.classList.add('hidden');
            fpTopbarEl.setAttribute('aria-hidden', 'true');
            fpTopbarEl.style.setProperty('display', 'none', 'important');
        } else {
            fpTopbarEl.classList.remove('hidden');
            fpTopbarEl.removeAttribute('aria-hidden');
            fpTopbarEl.style.removeProperty('display');
        }
    }

    // Hide desktop-only controls (Minimize, Maximize, Fullscreen, Close, < > ↻ history nav, Windows Settings) on Web & Android APK (FP-08, FP-09)
    document.querySelectorAll('.fp-exe-only-card, .fp-titlebar-nav, #fp-titlebar-nav-divider').forEach(el => {
        if (!isWinDesktop) {
            el.classList.add('hidden');
            el.style.display = 'none';
        } else {
            el.classList.remove('hidden');
            el.style.display = '';
        }
    });

    // Show the "Install FocusPulse" button in the topbar on Web (FP-17)
    document.querySelectorAll('.fp-web-install-trigger').forEach(btn => {
        if (isWebBrowser) {
            btn.classList.remove('hidden');
            btn.style.display = 'inline-flex';
        } else {
            btn.classList.add('hidden');
            btn.style.display = 'none';
        }
    });

    autoAdjustMobileContainers();
}

function autoAdjustMobileContainers() {
    const isMobile = window.innerWidth < 768 || isAndroidOrMobileRuntime();

    // 1. Inspect multi-column grids: on mobile or if any grid child overflows/overrides, force single container in a row
    // Strictly preserve 6-item preset avatars, background gradients, charts, 7-day history dots & intentional 2-col mobile KPI grids
    const grids = document.querySelectorAll(
        '#main-focus-grid .grid:not(#habit-weekly-bar-chart):not(#habit-emoji-picker):not(#sched-days-checkboxes):not(#scheduled-rest-days-strip):not(#account-preset-avatars-grid):not(#account-preset-bgs-grid):not(.fp-preset-grid-6):not(#account-7day-history-dots):not(#dashboard-snapshot-grid):not(#dashboard-next-up-row):not(#habit-header-actions):not(#water-action-buttons-row):not(#profile-header-actions-bar):not(#profile-quick-counters-grid):not(#account-prod-row-1):not(#account-prod-row-2):not(#account-prod-row-4):not(#habit-quick-stats-grid):not(#task-quick-stats-grid)'
    );
    grids.forEach(grid => {
        if (grid.classList.contains('fp-preset-grid-6') || grid.id === 'scheduled-rest-days-strip' || grid.id === 'account-preset-avatars-grid' || grid.id === 'account-preset-bgs-grid' || grid.id === 'account-7day-history-dots') {
            grid.classList.remove('fp-single-col-stack');
            return;
        }
        grid.classList.remove('fp-single-col-stack');
        if (isMobile) {
            grid.classList.add('fp-single-col-stack');
            return;
        }
        // Even on wider screens, if any child overflows horizontally or collides, collapse to single container per row
        if (grid.clientWidth > 0 && grid.scrollWidth > grid.clientWidth + 4) {
            grid.classList.add('fp-single-col-stack');
        }
    });

    // 2. Inspect flex button rows & headers: if buttons or contents override/overflow their row on mobile, stack or wrap cleanly
    const flexRows = document.querySelectorAll(
        '#main-focus-grid .flex.items-center.justify-between, #main-focus-grid .fp-auto-btn-grid'
    );
    flexRows.forEach(row => {
        row.classList.remove('fp-btn-row-stack');
        if (row.clientWidth > 0 && row.scrollWidth > row.clientWidth + 6) {
            row.style.flexWrap = 'wrap';
            if (window.innerWidth < 420) {
                row.classList.add('fp-btn-row-stack');
            }
        }
    });
}

window.addEventListener('resize', () => {
    detectAndApplyPlatformUI();
});


// =========================================================================
// COURSES & 2-LETTER PROFILE BADGES MANAGER + SQUARE COURSE TASK BUTTONS
// =========================================================================
// Exactly 8 distinct course badge colors are hoisted at top of file (COURSE_BADGE_COLORS)

function isTaskMatchingCourse(task, courseName) {
    if (!task || task.category !== 'Studies' || !courseName) return false;
    const target = courseName.trim().toLowerCase();
    if (task.course && task.course.trim().toLowerCase() === target) return true;
    if (!task.course && (task.title || '').toLowerCase().includes(target)) return true;
    return false;
}

function getPendingTaskCountForCourse(courseName) {
    const allTasks = (window.appState && window.appState.tasks) ? window.appState.tasks : [];
    return allTasks.filter(t => !t.completed && isTaskMatchingCourse(t, courseName)).length;
}

function getCourseBadgeColorHex(courseOrName, fallbackIdx = 0) {
    if (courseOrName && typeof courseOrName === 'object' && courseOrName.color) {
        return courseOrName.color;
    }
    const courses = (window.appState && Array.isArray(window.appState.courses)) ? window.appState.courses : [];
    if (typeof courseOrName === 'string' && courseOrName.trim()) {
        const idx = courses.findIndex(c => c.name.toLowerCase() === courseOrName.trim().toLowerCase());
        if (idx >= 0) return courses[idx].color || COURSE_BADGE_COLORS[idx % COURSE_BADGE_COLORS.length];
    }
    return COURSE_BADGE_COLORS[fallbackIdx % COURSE_BADGE_COLORS.length] || '#5f5bf6';
}

function getTaskCourseBadgeHtml(task) {
    if (!task || task.category !== 'Studies' || !task.course) return '';
    const courses = (window.appState && window.appState.courses) ? window.appState.courses : [];
    const idx = courses.findIndex(c => c.name.toLowerCase() === task.course.toLowerCase());
    const found = idx >= 0 ? courses[idx] : null;
    const code = found ? (found.code || found.name.slice(0, 2)).toUpperCase() : task.course.slice(0, 2).toUpperCase();
    const col = getCourseBadgeColorHex(found || task.course, Math.max(0, idx));
    const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
    return `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded inline-flex items-center gap-1" style="background:rgba(${rgb},0.14);color:${col};border:1px solid rgba(${rgb},0.34);"><span class="font-mono">${escapeHtml(code)}</span><span>• ${escapeHtml(task.course)}</span></span>`;
}

function renderInlineTaskCourseSquareButtons() {
    const catSelect = document.getElementById('inline-task-cat');
    const rowEl = document.getElementById('inline-task-course-row');
    const containerEl = document.getElementById('inline-task-course-buttons');
    if (!rowEl || !containerEl || !catSelect) return;

    const isStudies = (catSelect.value === 'Studies');
    if (!isStudies) {
        rowEl.classList.add('hidden');
        return;
    }
    rowEl.classList.remove('hidden');

    const courses = (window.appState && Array.isArray(window.appState.courses)) ? window.appState.courses : [];
    if (courses.length === 0) {
        containerEl.innerHTML = `
            <div class="text-xs py-2 px-3 rounded-xl border" style="border-color:var(--v-bdr2);color:var(--v-fg2);">
                No courses added yet. <button type="button" data-fp-click="openCourseSettingsSection" class="font-extrabold underline" style="color:var(--v-accent)">Add courses in Settings</button>
            </div>
        `;
        return;
    }

    if (!selectedInlineTaskCourse || !courses.some(c => c.name === selectedInlineTaskCourse)) {
        selectedInlineTaskCourse = courses[0].name;
    }

    containerEl.innerHTML = courses.map((c, idx) => {
        const isSel = (c.name === selectedInlineTaskCourse);
        const twoLetters = (c.code || c.name.slice(0, 2)).slice(0, 2).toUpperCase();
        const col = getCourseBadgeColorHex(c, idx);
        const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
        const pendingCnt = getPendingTaskCountForCourse(c.name);
        return `
            <button type="button"
                data-fp-click="selectInlineTaskCourse" data-fp-arg0="${escapeHtml(c.name)}"
                class="fp-course-sq-btn ${isSel ? 'active' : ''}"
                style="${isSel ? `border-color:${col};background:rgba(${rgb},0.10);` : ''}">
                <div class="fp-course-sq-avatar" style="background:rgba(${rgb},0.16);color:${col};border:1.5px solid rgba(${rgb},0.38);">
                    ${escapeHtml(twoLetters)}
                </div>
                <span class="text-[11px] font-extrabold truncate w-full" style="color:var(--v-fg)">${escapeHtml(c.name)}</span>
                <span class="text-[9px] font-bold" style="color:${pendingCnt > 0 ? col : 'var(--v-fg3)'}">${pendingCnt} pending</span>
            </button>
        `;
    }).join('');
}

function selectInlineTaskCourse(courseName) {
    selectedInlineTaskCourse = courseName;
    renderInlineTaskCourseSquareButtons();
}

function filterTasksByCourseFromSidebar(courseName) {
    if (activeMainTab === 'tasks' && currentTaskCourseFilter === courseName) {
        currentTaskCourseFilter = 'all';
    } else {
        currentTaskCourseFilter = courseName;
    }
    isTaskHistoryOpen = false;
    switchAppView('tasks');
    window.updateUI();
}

function setTaskCourseFilter(courseName) {
    currentTaskCourseFilter = courseName || 'all';
    if (currentTaskCourseFilter !== 'all') currentTaskCategoryFilter = 'all';
    renderTasksList();
}

function setTaskCategoryFilter(catName) {
    currentTaskCategoryFilter = catName || 'all';
    if (currentTaskCategoryFilter !== 'all') currentTaskCourseFilter = 'all';
    renderTasksList();
}

function renderTaskCoursesFilterBar() {
    const barEl = document.getElementById('task-courses-filter-bar');
    if (!barEl) return;
    const allTasks = Array.isArray(window.appState?.tasks) ? window.appState.tasks : [];
    const pendingTasks = allTasks.filter(t => !t.completed);
    const totalPending = pendingTasks.length;

    // Count categories with count > 0
    const catCountMap = {};
    pendingTasks.forEach(t => {
        const key = (t.isReminder || t.category === 'Reminder') ? 'Reminder' : (t.category || 'General');
        catCountMap[key] = (catCountMap[key] || 0) + 1;
    });

    const courses = (window.appState && Array.isArray(window.appState.courses)) ? window.appState.courses : [];
    const activeCoursesWithCount = courses
        .map((c, idx) => ({ c, idx, cnt: getPendingTaskCountForCourse(c.name) }))
        .filter(item => item.cnt > 0);

    // Ensure currently selected filter isn't orphaned if count dropped to 0
    if (currentTaskCourseFilter !== 'all' && !activeCoursesWithCount.some(item => item.c.name === currentTaskCourseFilter)) {
        currentTaskCourseFilter = 'all';
    }
    if (currentTaskCategoryFilter !== 'all' && !(catCountMap[currentTaskCategoryFilter] > 0)) {
        currentTaskCategoryFilter = 'all';
    }

    const catEntries = Object.entries(catCountMap).filter(([, cnt]) => cnt > 0);
    if (catEntries.length === 0 && activeCoursesWithCount.length === 0) {
        barEl.innerHTML = '';
        if (typeof updateHorizontalSliderControls === 'function') {
            updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
        }
        return;
    }

    const allActive = (currentTaskCourseFilter === 'all' && currentTaskCategoryFilter === 'all');
    const pills = [
        `<button type="button" data-fp-click="resetTaskFiltersAndRender" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition whitespace-nowrap flex items-center gap-1.5 border shrink-0 ${allActive ? 'v-accent-btn' : ''}" style="${allActive ? '' : 'border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg2);'}">
            <i class="fa-solid fa-layer-group text-[10px]"></i>
            <span>All (${totalPending})</span>
        </button>`
    ];

    catEntries.sort((a, b) => b[1] - a[1]).forEach(([catName, cnt]) => {
        const isActive = currentTaskCategoryFilter === catName;
        const iconPrefix = catName === 'Reminder' ? '⏰ ' : '';
        pills.push(`
            <button type="button" data-fp-click="setTaskCategoryFilter" data-fp-arg0="${escapeHtml(catName)}"
                class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition whitespace-nowrap flex items-center gap-1.5 border shrink-0 ${isActive ? 'v-accent-btn' : ''}"
                style="${isActive ? '' : 'border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);'}">
                <span>${iconPrefix}${escapeHtml(catName)}</span>
                <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black" style="background:${isActive ? 'rgba(255,255,255,0.22)' : 'rgba(var(--v-accent-rgb),0.16)'};color:${isActive ? '#ffffff' : 'var(--v-accent)'};">${cnt}</span>
            </button>
        `);
    });

    activeCoursesWithCount.forEach(({ c, idx, cnt }) => {
        const twoLetters = (c.code || c.name.slice(0, 2)).slice(0, 2).toUpperCase();
        const col = getCourseBadgeColorHex(c, idx);
        const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
        const isActive = (currentTaskCourseFilter === c.name);
        pills.push(`
            <button type="button" data-fp-click="setTaskCourseFilter" data-fp-arg0="${escapeHtml(c.name)}"
                class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold transition whitespace-nowrap flex items-center gap-2 border shrink-0"
                style="${isActive ? `background:${col};border-color:${col};color:#ffffff;` : `border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);`}">
                <span class="w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black uppercase" style="background:${isActive ? 'rgba(255,255,255,0.22)' : `rgba(${rgb},0.16)`};color:${isActive ? '#ffffff' : col};">
                    ${escapeHtml(twoLetters)}
                </span>
                <span>${escapeHtml(c.name)}</span>
                <span class="px-1.5 py-0.2 rounded-full text-[9px] font-black" style="background:${isActive ? 'rgba(255,255,255,0.22)' : `rgba(${rgb},0.16)`};color:${isActive ? '#ffffff' : col};">${cnt}</span>
            </button>
        `);
    });

    barEl.innerHTML = pills.join('');
    requestAnimationFrame(() => {
        if (typeof updateHorizontalSliderControls === 'function') {
            updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
        }
    });
}

function openCourseSettingsSection() {
    switchAppView('settings');
    switchSettingsTab('courses');
    renderCoursesSettingsManager();
}

function updateCourseFormAvatarPreview(isTypingName = false) {
    const codeInput = document.getElementById('course-form-code-input');
    const nameInput = document.getElementById('course-form-name-input');
    const previewEl = document.getElementById('course-form-avatar-preview');
    if (!previewEl) return;

    if (isTypingName && nameInput && codeInput) {
        const derived = nameInput.value.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
        codeInput.value = derived;
    }

    let rawCode = (codeInput ? codeInput.value : '').trim().toUpperCase();
    if (!rawCode && nameInput && nameInput.value.trim()) {
        rawCode = nameInput.value.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
    }
    const displayCode = (rawCode || 'CS').slice(0, 2);
    const col = selectedCourseFormColor || '#5f5bf6';
    const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
    previewEl.innerText = displayCode;
    previewEl.style.background = `rgba(${rgb},0.16)`;
    previewEl.style.color = col;
    previewEl.style.borderColor = `rgba(${rgb},0.38)`;
}

function renderBadgeColorSwatchesInto(container) {
    if (!container) return;
    const activeCol = (selectedCourseFormColor || '#5f5bf6').toLowerCase();
    container.innerHTML = COURSE_BADGE_COLORS.map(col => {
        const isSel = col.toLowerCase() === activeCol;
        return `
            <button type="button" data-fp-click="selectCourseFormColor" data-fp-arg0="${col}"
                title="${col}"
                class="fp-color-swatch-btn w-6 h-6 rounded-full transition-transform ${isSel ? 'scale-110 ring-2 ring-offset-2 ring-white dark:ring-offset-[#0c0d14]' : 'opacity-80 hover:opacity-100 hover:scale-105'}"
                style="background:${col};border:1.5px solid rgba(255,255,255,0.35);">
            </button>
        `;
    }).join('');
}

function selectCourseFormColor(colorHex) {
    if (!colorHex) return;
    selectedCourseFormColor = colorHex;
    renderCourseFormColorSwatches();
    renderAccountCourseColorSwatches();
    updateCourseFormAvatarPreview();
    updateAccountCourseFormAvatarPreview();
}

function renderCourseFormColorSwatches() {
    renderBadgeColorSwatchesInto(document.getElementById('course-form-color-swatches'));
}

function resetCourseManagerForm() {
    editingCourseId = null;
    selectedCourseFormColor = COURSE_BADGE_COLORS[(window.appState.courses || []).length % COURSE_BADGE_COLORS.length] || '#5f5bf6';
    const codeInput = document.getElementById('course-form-code-input');
    const nameInput = document.getElementById('course-form-name-input');
    const headingEl = document.getElementById('course-form-heading');
    const submitBtn = document.getElementById('course-form-submit-btn');
    const cancelBtn = document.getElementById('course-form-cancel-btn');

    if (codeInput) codeInput.value = '';
    if (nameInput) nameInput.value = '';
    if (headingEl) headingEl.innerHTML = `<i class="fa-solid fa-graduation-cap" style="color:var(--v-accent)"></i><span>Add New Course</span>`;
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-plus text-[10px]"></i><span>Add Course</span>`;
    if (cancelBtn) cancelBtn.classList.add('hidden');

    renderCourseFormColorSwatches();
    updateCourseFormAvatarPreview();
}

function startEditCourse(courseId) {
    const courses = window.appState.courses || [];
    const found = courses.find(c => c.id === courseId);
    if (!found) return;

    editingCourseId = courseId;
    selectedCourseFormColor = found.color || '#5f5bf6';

    const codeInput = document.getElementById('course-form-code-input');
    const nameInput = document.getElementById('course-form-name-input');
    const headingEl = document.getElementById('course-form-heading');
    const submitBtn = document.getElementById('course-form-submit-btn');
    const cancelBtn = document.getElementById('course-form-cancel-btn');

    if (codeInput) codeInput.value = (found.code || found.name.slice(0, 2)).slice(0, 2).toUpperCase();
    if (nameInput) nameInput.value = found.name;
    if (headingEl) headingEl.innerHTML = `<i class="fa-solid fa-pen-to-square" style="color:var(--v-accent)"></i><span>Editing Course: ${escapeHtml(found.name)}</span>`;
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-check text-[10px]"></i><span>Update Course</span>`;
    if (cancelBtn) cancelBtn.classList.remove('hidden');

    renderCourseFormColorSwatches();
    updateCourseFormAvatarPreview();
}

function deleteCourseById(courseId) {
    const courses = window.appState.courses || [];
    const target = courses.find(c => c.id === courseId);
    if (!target) return;

    window.appState.courses = courses.filter(c => c.id !== courseId);
    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.courses || typeof window.appState.tombstones.courses !== 'object') window.appState.tombstones.courses = {};
    window.appState.tombstones.courses[String(courseId)] = Date.now();
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('course_delete', courseId, null, null, true);
    }
    if (currentTaskCourseFilter === target.name) {
        currentTaskCourseFilter = 'all';
    }
    if (editingCourseId === courseId) {
        resetCourseManagerForm();
    }
    saveState(true);
    renderCoursesSettingsManager();
    window.updateUI();
    showNotification("Course Deleted", `Removed "${target.name}" from your active courses.`, "info");
}

function handleCourseManagerSubmit(e) {
    e.preventDefault();
    const codeInput = document.getElementById('course-form-code-input');
    const nameInput = document.getElementById('course-form-name-input');
    const name = (nameInput ? nameInput.value : '').trim();
    if (!name) return;

    let code = (codeInput ? codeInput.value : '').trim().toUpperCase();
    if (!code) {
        code = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'CR';
    } else {
        code = code.slice(0, 2).toUpperCase();
    }

    if (!Array.isArray(window.appState.courses)) window.appState.courses = [];

    if (editingCourseId) {
        const courseObj = window.appState.courses.find(c => c.id === editingCourseId);
        if (courseObj) {
            const oldName = courseObj.name;
            courseObj.name = name;
            courseObj.code = code;
            courseObj.color = selectedCourseFormColor || '#5f5bf6';
            courseObj.updatedAt = Date.now();
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('course_upsert', courseObj.id, null, JSON.parse(JSON.stringify(courseObj)));
            }
            // Update tasks linked to the old course name
            (window.appState.tasks || []).forEach(t => {
                if (t.course === oldName) {
                    t.course = name;
                    t.updatedAt = Date.now();
                    if (typeof window.fpRecordMutation === 'function') {
                        window.fpRecordMutation('task_upsert', t.id, null, JSON.parse(JSON.stringify(t)));
                    }
                }
            });
            showNotification("Course Updated", `Updated "${name}" with 2-letter profile badge [${code}].`, "success");
        }
    } else {
        const newCourse = {
            id: 'course-' + Date.now(),
            name,
            code,
            color: selectedCourseFormColor || '#5f5bf6',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        window.appState.courses.push(newCourse);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('course_upsert', newCourse.id, null, JSON.parse(JSON.stringify(newCourse)));
        }
        showNotification("Course Added", `Added "${name}" with 2-letter profile badge [${code}]!`, "success");
    }

    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    resetCourseManagerForm();
    saveState(true);
    renderCoursesSettingsManager();
    window.updateUI();
}

function syncCoursesFromSubjectsString(subjectsStr) {
    const names = (subjectsStr || '').split(',').map(s => s.trim()).filter(Boolean);
    const existing = Array.isArray(window.appState.courses) ? window.appState.courses : [];
    window.appState.courses = names.map((nm, idx) => {
        const match = existing.find(c => c.name.toLowerCase() === nm.toLowerCase());
        if (match) return { ...match, name: nm };
        return {
            id: 'course-' + Date.now() + '-' + idx,
            name: nm,
            code: nm.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'CR',
            color: COURSE_BADGE_COLORS[idx % COURSE_BADGE_COLORS.length]
        };
    });
}

function updateAccountCourseFormAvatarPreview(isTypingName = false) {
    const codeInput = document.getElementById('account-course-code-input');
    const nameInput = document.getElementById('account-course-name-input');
    const previewEl = document.getElementById('account-course-avatar-preview');
    if (!previewEl) return;

    if (isTypingName && nameInput && codeInput) {
        const derived = nameInput.value.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
        codeInput.value = derived;
    }

    let rawCode = (codeInput ? codeInput.value : '').trim().toUpperCase();
    if (!rawCode && nameInput && nameInput.value.trim()) {
        rawCode = nameInput.value.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
    }
    const displayCode = (rawCode || 'CS').slice(0, 2);
    const col = selectedCourseFormColor || '#5f5bf6';
    const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
    previewEl.innerText = displayCode;
    previewEl.style.background = `rgba(${rgb},0.16)`;
    previewEl.style.color = col;
    previewEl.style.borderColor = `rgba(${rgb},0.38)`;
}

function renderAccountCourseColorSwatches() {
    renderBadgeColorSwatchesInto(document.getElementById('account-course-color-swatches'));
}

function startEditCourseFromAccount(courseId) {
    const courses = window.appState.courses || [];
    const found = courses.find(c => c.id === courseId);
    if (!found) return;

    editingCourseId = courseId;
    selectedCourseFormColor = found.color || '#5f5bf6';

    const codeInput = document.getElementById('account-course-code-input');
    const nameInput = document.getElementById('account-course-name-input');
    const submitBtn = document.getElementById('account-course-submit-btn');
    const cancelBtn = document.getElementById('account-course-cancel-btn');

    if (codeInput) codeInput.value = (found.code || found.name.slice(0, 2)).slice(0, 2).toUpperCase();
    if (nameInput) nameInput.value = found.name;
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-check text-[10px]"></i><span>Update Course</span>`;
    if (cancelBtn) cancelBtn.classList.remove('hidden');

    renderAccountCourseColorSwatches();
    updateAccountCourseFormAvatarPreview();
}

function resetAccountCourseForm() {
    editingCourseId = null;
    selectedCourseFormColor = COURSE_BADGE_COLORS[(window.appState.courses || []).length % COURSE_BADGE_COLORS.length] || '#5f5bf6';
    const codeInput = document.getElementById('account-course-code-input');
    const nameInput = document.getElementById('account-course-name-input');
    const submitBtn = document.getElementById('account-course-submit-btn');
    const cancelBtn = document.getElementById('account-course-cancel-btn');

    if (codeInput) codeInput.value = '';
    if (nameInput) nameInput.value = '';
    if (submitBtn) submitBtn.innerHTML = `<i class="fa-solid fa-plus text-[10px]"></i><span>Save Course</span>`;
    if (cancelBtn) cancelBtn.classList.add('hidden');

    renderAccountCourseColorSwatches();
    updateAccountCourseFormAvatarPreview();
}

function handleAccountCourseSubmit(e) {
    e.preventDefault();
    const codeInput = document.getElementById('account-course-code-input');
    const nameInput = document.getElementById('account-course-name-input');
    const name = (nameInput ? nameInput.value : '').trim();
    if (!name) return;

    let code = (codeInput ? codeInput.value : '').trim().toUpperCase();
    if (!code) {
        code = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'CR';
    } else {
        code = code.slice(0, 2).toUpperCase();
    }

    if (!Array.isArray(window.appState.courses)) window.appState.courses = [];

    if (editingCourseId) {
        const courseObj = window.appState.courses.find(c => c.id === editingCourseId);
        if (courseObj) {
            const oldName = courseObj.name;
            courseObj.name = name;
            courseObj.code = code;
            courseObj.color = selectedCourseFormColor || '#5f5bf6';
            courseObj.updatedAt = Date.now();
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('course_upsert', courseObj.id, null, JSON.parse(JSON.stringify(courseObj)));
            }
            (window.appState.tasks || []).forEach(t => {
                if (t.course === oldName) {
                    t.course = name;
                    t.updatedAt = Date.now();
                    if (typeof window.fpRecordMutation === 'function') {
                        window.fpRecordMutation('task_upsert', t.id, null, JSON.parse(JSON.stringify(t)));
                    }
                }
            });
            showNotification("Course Updated", `Updated "${name}" [${code}] in Account & Settings.`, "success");
        }
    } else {
        const newCourse = {
            id: 'course-' + Date.now(),
            name,
            code,
            color: selectedCourseFormColor || '#5f5bf6',
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        window.appState.courses.push(newCourse);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('course_upsert', newCourse.id, null, JSON.parse(JSON.stringify(newCourse)));
        }
        showNotification("Course Added", `Added "${name}" [${code}] to Active Courses!`, "success");
    }

    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    resetAccountCourseForm();
    resetCourseManagerForm();
    saveState(true);
    renderCoursesSettingsManager();
    window.updateUI();
}

function renderCoursesSettingsManager() {
    renderCourseFormColorSwatches();
    updateCourseFormAvatarPreview();
    renderAccountCourseColorSwatches();
    updateAccountCourseFormAvatarPreview();

    const courses = (window.appState && Array.isArray(window.appState.courses)) ? window.appState.courses : [];

    ['settings-courses-count-badge', 'account-courses-count-badge'].forEach(badgeId => {
        const countBadge = document.getElementById(badgeId);
        if (countBadge) {
            countBadge.innerText = `${courses.length} Course${courses.length === 1 ? '' : 's'}`;
        }
    });

    const renderListInto = (listEl, isAccountView) => {
        if (!listEl) return;
        if (courses.length === 0) {
            listEl.innerHTML = `<p class="text-xs text-center py-6" style="color:var(--v-fg2)">No courses added yet. Use the form above to add your first course and 2-letter subject profile!</p>`;
            return;
        }
        listEl.innerHTML = courses.map((c, idx) => {
            const code = (c.code || c.name.slice(0, 2)).slice(0, 2).toUpperCase();
            const col = getCourseBadgeColorHex(c, idx);
            const rgb = typeof hexToRgb === 'function' ? hexToRgb(col) : '95, 91, 246';
            const pendingCnt = getPendingTaskCountForCourse(c.name);
            const editAction = isAccountView ? 'startEditCourseFromAccount' : 'startEditCourse';
            return `
                <div class="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition" style="border-color:var(--v-bdr2);background:var(--v-bg2);">
                    <div class="flex items-center gap-3.5 min-w-0">
                        <div class="fp-icon-rounded-sq w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black uppercase shrink-0 shadow-sm" style="background:rgba(${rgb},0.16);color:${col};border:1.5px solid rgba(${rgb},0.38);">
                            ${escapeHtml(code)}
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2 flex-wrap">
                                <h4 class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(c.name)}</h4>
                                <span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border" style="border-color:rgba(${rgb},0.34);background:rgba(${rgb},0.10);color:${col};">Badge: ${escapeHtml(code)}</span>
                            </div>
                            <p class="text-[11px] font-semibold mt-0.5" style="color:${pendingCnt > 0 ? col : 'var(--v-fg3)'}">
                                ${pendingCnt} pending task${pendingCnt === 1 ? '' : 's'} in Active Courses
                            </p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <button type="button" data-fp-click="${editAction}" data-fp-arg0="${escapeHtml(c.id)}" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition hover:opacity-90 flex items-center gap-1.5" style="border-color:var(--v-bdr3);background:var(--v-bg0);color:var(--v-fg);">
                            <i class="fa-solid fa-pen text-[10px]" style="color:var(--v-accent)"></i>
                            <span>Edit</span>
                        </button>
                        <button type="button" data-fp-click="deleteCourseById" data-fp-arg0="${c.id}" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-500/30 transition flex items-center gap-1">
                            <i class="fa-solid fa-trash-can text-[10px]"></i>
                            <span>Delete</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    };

    renderListInto(document.getElementById('settings-courses-list'), false);
    renderListInto(document.getElementById('account-courses-list'), true);
    requestAnimationFrame(() => {
        if (typeof updateCoursesListScrollDownIndicator === 'function') updateCoursesListScrollDownIndicator();
    });
}



// ==========================================
// FocusPulse v1.0.1 - UI Enhancement Helpers
// ==========================================

function switchQuickTab(tabName) {
    const paneAppearance = document.getElementById('modal-quick-pane-appearance');
    const paneApp = document.getElementById('modal-quick-pane-app');
    const tabAppearance = document.getElementById('quick-tab-appearance');
    const tabApp = document.getElementById('quick-tab-app');

    if (tabName === 'app') {
        if (paneAppearance) paneAppearance.classList.add('hidden');
        if (paneApp) paneApp.classList.remove('hidden');
        if (tabAppearance) {
            tabAppearance.classList.remove('v-accent-btn');
            tabAppearance.classList.add('border');
            tabAppearance.style.borderColor = 'var(--v-bdr2)';
            tabAppearance.style.color = 'var(--v-fg2)';
        }
        if (tabApp) {
            tabApp.classList.add('v-accent-btn');
            tabApp.classList.remove('border');
            tabApp.style.borderColor = '';
            tabApp.style.color = '';
        }
    } else {
        if (paneApp) paneApp.classList.add('hidden');
        if (paneAppearance) paneAppearance.classList.remove('hidden');
        if (tabApp) {
            tabApp.classList.remove('v-accent-btn');
            tabApp.classList.add('border');
            tabApp.style.borderColor = 'var(--v-bdr2)';
            tabApp.style.color = 'var(--v-fg2)';
        }
        if (tabAppearance) {
            tabApp.classList.add('v-accent-btn');
            tabAppearance.classList.remove('border');
            tabApp.style.borderColor = '';
            tabApp.style.color = '';
        }
    }
}

function handleUserRoleChange(val) {
    if (!window.appState.user) window.appState.user = {};
    window.appState.user.role = val;
    window.appState.user.category = val;
    saveState();
    renderTasksList();
    renderTaskCoursesFilterBar();
    showNotification("Role Updated", `Profile category set to ${val}.`, "info");
}

function setProfileAvatarBg(bg1, bg2) {
    if (!window.appState.user) window.appState.user = {};
    window.appState.user.avatarBg1 = bg1;
    window.appState.user.avatarBg2 = bg2;
    const currentEmoji = window.appState.user.avatarEmoji || '🧑‍🚀';
    if (typeof createPresetAvatarSvgDataUrl === 'function') {
        const newSvg = createPresetAvatarSvgDataUrl(bg1, bg2, currentEmoji);
        setProfileAvatar(newSvg, false);
    }
}

function renderDashboardHabitsQuickList() {
    const container = document.getElementById('dashboard-habits-quick-list');
    if (!container) return;
    const habits = window.appState.habits || [];
    if (habits.length === 0) {
        container.innerHTML = `<div class="col-span-full py-4 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">No habits added yet. <button data-fp-click="switchAppView" data-fp-arg0="habits" class="text-indigo-500 hover:underline font-bold">Add your first habit →</button></div>`;
        return;
    }
    const todayKey = formatDateKey(new Date());
    const prevHabitRects = (typeof window.fpMeasureFlipPositions === 'function')
        ? window.fpMeasureFlipPositions(container, '[data-flip-id]')
        : null;
    // Order: Unmarked habits first (in Habit section order), Marked habits moved below (in Habit section order)
    const unmarkedHabits = [];
    const markedHabits = [];
    habits.forEach((h) => {
        if (h && h.logs && h.logs[todayKey]) markedHabits.push(h);
        else if (h) unmarkedHabits.push(h);
    });
    const orderedHabits = [...unmarkedHabits, ...markedHabits];
    container.innerHTML = orderedHabits.map((h) => {
        const isDone = !!(h.logs && h.logs[todayKey]);
        const pulse = (typeof window.fpMatchRecentMarkPulse === 'function')
            ? window.fpMatchRecentMarkPulse('habit', h.id, todayKey)
            : null;
        const btnAnimCls = pulse ? (pulse.checked ? 'fp-mark-flow-check' : 'fp-mark-flow-uncheck') : '';
        const rowSweepCls = (pulse && pulse.checked) ? 'fp-row-flow-sweep' : '';
        return `
            <div data-flip-id="${h.id}" data-fp-click="toggleHabitDayCheck" data-fp-arg0="${h.id}" data-fp-arg1="${todayKey}" data-fp-arg2="false" data-fp-argtypes="str,str,bool"
                 class="glass-panel px-3 py-2 min-h-[42px] rounded-xl flex items-center justify-between gap-2.5 cursor-pointer transition ${rowSweepCls}"
                 style="${isDone ? 'border-color:rgba(var(--v-accent-rgb),0.45);background:rgba(var(--v-accent-rgb),0.12);' : ''}">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="text-base shrink-0">${h.icon || '⚡'}</span>
                    <span class="fp-dash-habit-title text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHtml(h.name)}</span>
                </div>
                <div class="w-5 h-5 shrink-0 rounded-md flex items-center justify-center border transition ${btnAnimCls}"
                     data-fp-checked="${isDone ? 'true' : 'false'}"
                     style="${isDone ? '--fp-checked-bg:var(--v-accent);--fp-checked-fg:var(--v-accent-fg);background:var(--v-accent);color:var(--v-accent-fg);border-color:var(--v-accent);box-shadow:0 2px 6px rgba(var(--v-accent-rgb),0.35);' : 'border-color:var(--v-bdr3);color:transparent;'}">
                    <i class="fa-solid fa-check text-[9px]"></i>
                </div>
            </div>
        `;
    }).join('');
    if (prevHabitRects && typeof window.fpPlayFlipReorder === 'function') {
        window.fpPlayFlipReorder(container, '[data-flip-id]', prevHabitRects);
    }
}

function openPomodoroView() {
    switchAppView('plans');
    setTimeout(() => {
        const pomo = document.getElementById('section-pomodoro');
        if (pomo) {
            pomo.scrollIntoView({ behavior: 'smooth', block: 'start' });
            pomo.classList.add('ring-2', 'ring-indigo-500');
            setTimeout(() => pomo.classList.remove('ring-2', 'ring-indigo-500'), 2500);
        }
    }, 120);
}

// Global Window Exports for Course Management & Handlers
window.deleteCourseById = deleteCourseById;
window.startEditCourse = startEditCourse;
window.handleCourseManagerSubmit = handleCourseManagerSubmit;
window.resetCourseManagerForm = resetCourseManagerForm;
window.selectCourseFormColor = selectCourseFormColor;
window.updateCourseFormAvatarPreview = updateCourseFormAvatarPreview;
window.renderCoursesSettingsManager = renderCoursesSettingsManager;
window.renderInlineTaskCourseSquareButtons = renderInlineTaskCourseSquareButtons;
window.selectInlineTaskCourse = selectInlineTaskCourse;
window.handleTaskCategoryChange = handleTaskCategoryChange;
window.openCourseSettingsSection = openCourseSettingsSection;
window.handleAccountCourseSubmit = handleAccountCourseSubmit;
window.resetAccountCourseForm = resetAccountCourseForm;
window.startEditCourseFromAccount = startEditCourseFromAccount;
window.updateAccountCourseFormAvatarPreview = updateAccountCourseFormAvatarPreview;
window.switchQuickTab = switchQuickTab;
window.openPomodoroView = openPomodoroView;

// Web Audio Sound Engine bridge (honors appState.soundEnabled)
if (typeof window.playUiSound !== 'function') {
    window.playUiSound = function() {};
}
window.soundEngine = {
    init: () => (typeof window.initAudioContext === 'function' ? window.initAudioContext() : null),
    play: (kind) => window.playUiSound(kind || 'tap'),
    stop: () => {},
    setAmbient: () => {},
    stopAmbient: () => {},
    toggleSound: () => {
        if (!window.appState) return;
        window.appState.soundEnabled = window.appState.soundEnabled === false;
        if (typeof saveState === 'function') saveState();
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        window.soundEngine.updateSoundToggleUI();
        if (window.appState.soundEnabled) window.playUiSound('check');
    },
    cycleAmbientSoundOrb: () => {},
    updateSoundToggleUI: () => {
        const muted = window.soundEngine.isMuted();
        document.querySelectorAll('.fp-soundwave-indicator').forEach(el => {
            el.classList.toggle('fp-sound-muted', muted);
            el.classList.toggle('fp-sound-active', !muted);
        });
    },
    isMuted: () => Boolean(window.appState && window.appState.soundEnabled === false)
};

// ==============================================================================
// BENCHO CONTEXT METER (Removed per user requirement)
// ==============================================================================
window.BenchoContextMeter = {
    init: () => {},
    updateFromAppState: () => {},
    setStyle: () => {},
    setMono: () => {},
    toggleCompact: () => {},
    setHot: () => {},
    rollOdometer: () => {}
};
window.updateFocusContextMeter = function() {};

// ==============================================================================
// BENCHO.DEV AUTH MODAL & ONE-TIME CODE (OTC) CONTROLLER
// ==============================================================================
window.BenchoAuthModal = {
    activeTab: 'signin', // 'signin' | 'signup' | 'otc'

    setTab(tab) {
        this.activeTab = tab;
        const tabSignIn = document.getElementById('auth-tab-signin');
        const tabSignUp = document.getElementById('auth-tab-signup');
        const tabOtc = document.getElementById('auth-tab-otc');
        const nameField = document.getElementById('auth-name-field-wrap');
        const emailGroup = document.getElementById('auth-email-form-group');
        const otcGroup = document.getElementById('auth-otc-form-group');
        const submitBtnText = document.getElementById('auth-primary-btn-text');
        const googleLabel = document.getElementById('google-auth-btn-label');

        if (window.playUiSound) window.playUiSound('tap');

        // Reset pill buttons (transparent surface so spring thumb glides seamlessly)
        [tabSignIn, tabSignUp, tabOtc].forEach(b => {
            if (b) {
                b.className = "relative z-10 flex-1 py-1.5 rounded-full text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors duration-200 font-bold";
                b.style.color = '';
                b.style.background = 'transparent';
            }
        });

        let activeSegBtn = tabSignIn;
        if (tab === 'signin') {
            activeSegBtn = tabSignIn;
            if (tabSignIn) {
                tabSignIn.className = "relative z-10 flex-1 py-1.5 rounded-full transition-colors duration-200 font-extrabold";
                tabSignIn.style.color = 'var(--v-accent-fg, #ffffff)';
            }
            if (nameField) nameField.classList.add('hidden');
            if (emailGroup) emailGroup.classList.remove('hidden');
            if (otcGroup) otcGroup.classList.add('hidden');
            if (submitBtnText) submitBtnText.innerText = "Sign In & Restore";
            if (googleLabel) googleLabel.innerText = "Continue with Google";
        } else if (tab === 'signup') {
            activeSegBtn = tabSignUp;
            if (tabSignUp) {
                tabSignUp.className = "relative z-10 flex-1 py-1.5 rounded-full transition-colors duration-200 font-extrabold";
                tabSignUp.style.color = 'var(--v-accent-fg, #ffffff)';
            }
            if (nameField) nameField.classList.remove('hidden');
            if (emailGroup) emailGroup.classList.remove('hidden');
            if (otcGroup) otcGroup.classList.add('hidden');
            if (submitBtnText) submitBtnText.innerText = "Create Account & Personalize";
            if (googleLabel) googleLabel.innerText = "Sign up with Google";
        } else if (tab === 'otc') {
            activeSegBtn = tabOtc;
            if (tabOtc) {
                tabOtc.className = "relative z-10 flex-1 py-1.5 rounded-full transition-colors duration-200 font-extrabold";
                tabOtc.style.color = 'var(--v-accent-fg, #ffffff)';
            }
            if (emailGroup) emailGroup.classList.add('hidden');
            if (otcGroup) otcGroup.classList.remove('hidden');
            setTimeout(() => {
                if (window.BenchoOtp) window.BenchoOtp.focus();
            }, 100);
        }
        if (activeSegBtn && typeof window.fpSyncSpringPill === 'function') {
            window.fpSyncSpringPill('auth-modal-seg-track', 'auth-modal-seg-pill', activeSegBtn);
        }
    },

    updatePasswordStrength(val) {
        let score = 0;
        if (val.length >= 6) score++;
        if (val.length >= 10) score++;
        if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        const seg1 = document.getElementById('pass-seg-1');
        const seg2 = document.getElementById('pass-seg-2');
        const seg3 = document.getElementById('pass-seg-3');
        const seg4 = document.getElementById('pass-seg-4');
        const lbl = document.getElementById('pass-strength-label');

        const colors = ['#ef4444', '#f59e0b', '#8b5cf6', '#10b981'];
        const text = ['Weak password', 'Fair password', 'Good password', 'Strong obsidian password ✨'];

        [seg1, seg2, seg3, seg4].forEach((seg, idx) => {
            if (seg) {
                if (idx < score) {
                    seg.style.backgroundColor = colors[Math.max(0, score - 1)];
                } else {
                    seg.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                }
            }
        });

        if (lbl) {
            lbl.innerText = val.length === 0 ? "Enter a strong password" : text[Math.max(0, score - 1)];
            lbl.style.color = val.length === 0 ? 'inherit' : colors[Math.max(0, score - 1)];
        }
    },

    async submitPrimaryAuth() {
        const email = (document.getElementById('auth-email-input')?.value || '').trim();
        const pass = document.getElementById('auth-password-input')?.value || '';
        const name = (document.getElementById('auth-name-input')?.value || '').trim();

        if (!email || !pass) {
            showError("Please enter both your email address and password.");
            return;
        }

        if (this.activeTab === 'signup') {
            if (!name) {
                showError("Please enter your name.");
                document.getElementById('auth-name-input')?.focus();
                return;
            }
            if (typeof window.firebaseSignupEmail === 'function') {
                await window.firebaseSignupEmail(name, email, pass, false);
            }
        } else {
            if (typeof window.firebaseLoginEmail === 'function') {
                await window.firebaseLoginEmail(email, pass, false);
            }
        }
    }
};

window.BenchoOtp = {
    code: '',
    focus() {
        const inp = document.getElementById('bencho-otp-hidden-input');
        if (inp) inp.focus();
    },

    init() {
        const inp = document.getElementById('bencho-otp-hidden-input');
        const container = document.getElementById('bencho-otp-container');
        if (!container || !inp) return;

        container.addEventListener('click', () => {
            inp.focus();
        });

        inp.addEventListener('input', (e) => {
            const val = inp.value.replace(/\D/g, '').slice(0, 6);
            inp.value = val;
            this.code = val;
            this.renderCells();
            if (window.playUiSound) window.playUiSound('clack');
            if (val.length === 6) {
                this.verify();
            }
        });

        inp.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && window.playUiSound) {
                window.playUiSound('tick');
            }
        });
    },

    renderCells() {
        const cells = document.querySelectorAll('.fp-otp-cell');
        cells.forEach((cell, idx) => {
            const char = this.code[idx] || '-';
            cell.innerText = char;
            if (idx === this.code.length) {
                cell.classList.add('active');
            } else {
                cell.classList.remove('active');
            }
        });
    },

    verify() {
        const container = document.getElementById('bencho-otp-container');
        if (this.code.length < 6) {
            if (container) {
                container.classList.add('shake');
                setTimeout(() => container.classList.remove('shake'), 500);
            }
            if (window.playUiSound) window.playUiSound('denied');
            showError("Please enter the complete 6-digit code.");
            return;
        }

        // Successful OTC check
        if (container) container.classList.add('success');
        if (window.playUiSound) window.playUiSound('check');

        setTimeout(() => {
            showNotification("Access Verified ✨", "Signed in via Bencho One-Time Code.", "success");
            if (typeof closeAccountModal === 'function') closeAccountModal();
            if (container) container.classList.remove('success');
            this.code = '';
            const inp = document.getElementById('bencho-otp-hidden-input');
            if (inp) inp.value = '';
            this.renderCells();
        }, 600);
    }
};

// ==============================================================================
// BENCHO.DEV INSPIRED GLOBAL COMMAND PALETTE ENGINE (Ctrl+K / ⌘K)
// ==============================================================================
const FOCUS_PULSE_COMMANDS = [
    // Views & Sections (Paired with Ctrl+)
    { id: 'nav-home', cat: 'Navigation', title: 'Go to Home & Focus Feed', icon: 'fa-house', shortcut: 'Ctrl+1', action: () => switchAppView('home') },
    { id: 'nav-tasks', cat: 'Navigation', title: 'Open Tasks Feed', icon: 'fa-list-check', shortcut: 'Ctrl+2', action: () => switchAppView('tasks') },
    { id: 'nav-habits', cat: 'Navigation', title: 'Open Habits Tracker', icon: 'fa-repeat', shortcut: 'Ctrl+3', action: () => switchAppView('habits') },
    { id: 'nav-pomo', cat: 'Navigation', title: 'Open Pomodoro & Study Plans', icon: 'fa-clock', shortcut: 'Ctrl+4', action: () => openPomodoroView() },
    { id: 'nav-ai', cat: 'Navigation', title: 'Chat with AI Coach (Zenith)', icon: 'fa-wand-magic-sparkles', shortcut: 'Ctrl+5', action: () => switchAppView('ai') },
    { id: 'nav-account', cat: 'Navigation', title: 'View Account & Analytics', icon: 'fa-user-astronaut', shortcut: 'Ctrl+6', action: () => switchAppView('account') },
    { id: 'nav-settings', cat: 'Navigation', title: 'Open Settings', icon: 'fa-sliders', shortcut: 'Ctrl+7', action: () => switchAppView('settings') },

    // Quick Actions (Paired with Ctrl+)
    { id: 'act-flow', cat: 'Focus Actions', title: 'Enter Fullscreen Flow State', icon: 'fa-wind', shortcut: 'Ctrl+F', action: () => toggleFlowState() },
    { id: 'act-fullscreen', cat: 'Focus Actions', title: 'Toggle Window Full Screen', icon: 'fa-expand', shortcut: 'F', action: () => fpToggleFullscreenWindow() },
    { id: 'act-mini-pomo', cat: 'Focus Actions', title: 'Toggle Pomodoro Mini Player', icon: 'fa-compress', shortcut: 'Ctrl+M', action: () => { if (typeof openPomodoroMiniPlayer === 'function') openPomodoroMiniPlayer(true); } },
    { id: 'act-flowarc', cat: 'Focus Actions', title: 'Open Flow Arc Story', icon: 'fa-wave-square', shortcut: 'Ctrl+Shift+A', action: () => { if (typeof openFlowArcModal === 'function') openFlowArcModal(); } },
    { id: 'act-share-stats', cat: 'Focus Actions', title: 'Share Productivity Stats', icon: 'fa-share-nodes', shortcut: '', action: () => { if (typeof openShareModal === 'function') openShareModal('stats'); } },
    { id: 'act-timer-toggle', cat: 'Focus Actions', title: 'Start / Pause Pomodoro Timer', icon: 'fa-play', shortcut: 'Ctrl+Space', action: () => toggleTimer() },
    { id: 'act-timer-skip', cat: 'Focus Actions', title: 'Skip Pomodoro Interval', icon: 'fa-forward-step', shortcut: 'Ctrl+Shift+N', action: () => skipToNextInterval() },
    { id: 'act-add-task', cat: 'Quick Create', title: 'Quick Add New Task', icon: 'fa-plus', shortcut: 'Ctrl+T', action: () => { switchAppView('tasks'); setTimeout(() => { const el = document.getElementById('task-input-title') || document.getElementById('quick-task-instant-input'); if (el) { el.focus(); el.scrollIntoView({behavior:'smooth'}); } }, 150); } },
    { id: 'act-add-habit', cat: 'Quick Create', title: 'Quick Add New Habit', icon: 'fa-seedling', shortcut: 'Ctrl+B', action: () => { switchAppView('habits'); setTimeout(() => { const el = document.getElementById('habit-input-name'); if (el) { el.focus(); el.scrollIntoView({behavior:'smooth'}); } }, 150); } },
    { id: 'act-water-glass', cat: 'Hydration', title: 'Log 1 Glass of Water (+250ml)', icon: 'fa-droplet', shortcut: 'Ctrl+Shift+W', action: () => { if (typeof logWaterGlass === 'function') logWaterGlass(); } },
    { id: 'act-water-reset', cat: 'Hydration', title: 'Reset Water Intake to 0ml', icon: 'fa-rotate-left', shortcut: '', action: () => resetWaterIntake() },

    // Themes & View Modes
    { id: 'theme-flip', cat: 'Appearance', title: 'Flip Dark / Light Mode', icon: 'fa-circle-half-stroke', shortcut: 'Ctrl+Shift+D', action: () => toggleDarkMode() },
    { id: 'theme-liquid', cat: 'Appearance', title: 'Toggle Liquid Glass Effect', icon: 'fa-water', shortcut: '', action: () => toggleLiquidGlassEffect() },
    { id: 'theme-eco', cat: 'Appearance', title: 'Toggle Low-Spec Eco Mode', icon: 'fa-bolt', shortcut: '', action: () => { switchAppView('settings'); switchSettingsTab('appearance'); } },
    { id: 'app-backup', cat: 'Data & Sync', title: 'Export JSON Backup', icon: 'fa-download', shortcut: '', action: () => exportData() },
    { id: 'app-sync', cat: 'Data & Sync', title: 'Sync with Cloud Database', icon: 'fa-cloud-arrow-up', shortcut: 'Ctrl+S', action: () => { if (typeof window.performManualCloudSync === 'function') window.performManualCloudSync(); else if (typeof window.syncNowFromProfile === 'function') window.syncNowFromProfile(); else if (typeof window.firebaseSyncToCloud === 'function' && window.appState) window.firebaseSyncToCloud(window.appState); } },
    { id: 'app-quit', cat: 'Data & Sync', title: 'Sync & Exit App Completely', icon: 'fa-power-off', shortcut: 'Ctrl+Q', action: () => { if (typeof window.exitAppCompletelyAfterSync === 'function') window.exitAppCompletelyAfterSync(); } }
];

let activeCommandIndex = 0;
let filteredCommands = [...FOCUS_PULSE_COMMANDS];

window.openCommandPalette = function() {
    const modal = document.getElementById('fp-command-palette-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    window.playUiSound('pop');
    const input = document.getElementById('fp-cmd-search-input');
    if (input) {
        input.value = '';
        input.focus();
    }
    activeCommandIndex = 0;
    renderCommandPaletteResults('');
};

window.closeCommandPalette = function() {
    const modal = document.getElementById('fp-command-palette-modal');
    if (!modal) return;
    modal.classList.add('hidden');
};

function renderCommandPaletteResults(query) {
    const listEl = document.getElementById('fp-cmd-results-list');
    if (!listEl) return;
    const q = (query || '').toLowerCase().trim();

    filteredCommands = FOCUS_PULSE_COMMANDS.filter(cmd => {
        if (!q) return true;
        return cmd.title.toLowerCase().includes(q) ||
               cmd.cat.toLowerCase().includes(q) ||
               (cmd.shortcut && cmd.shortcut.toLowerCase().includes(q));
    });

    if (filteredCommands.length === 0) {
        listEl.innerHTML = `
            <div class="py-8 text-center text-xs text-slate-400 dark:text-slate-500 font-medium">
                <i class="fa-solid fa-magnifying-glass text-lg mb-2 block opacity-40"></i>
                No commands found for "${escapeHtml(query)}"
            </div>
        `;
        return;
    }

    if (activeCommandIndex >= filteredCommands.length) activeCommandIndex = 0;

    let html = '';
    let lastCat = null;
    filteredCommands.forEach((cmd, idx) => {
        if (cmd.cat !== lastCat) {
            lastCat = cmd.cat;
            html += `<div class="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500 pt-2.5">${cmd.cat}</div>`;
        }
        const isActive = idx === activeCommandIndex;
        html += `
            <div class="fp-cmd-item flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition ${isActive ? 'bg-indigo-600/20 border border-indigo-500/40 text-white' : 'hover:bg-white/5 text-slate-700 dark:text-slate-200'}"
                 data-fp-click="executeCommandPaletteItem" data-fp-arg0="${idx}" data-fp-argtypes="num"
                 data-fp-hover-action="selectCommandPaletteItem" data-fp-arg0="${idx}" data-fp-argtypes="num">
                <div class="flex items-center gap-3 min-w-0">
                    <span class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-indigo-500 text-white' : 'bg-white/10 text-indigo-400'}">
                        <i class="fa-solid ${cmd.icon} text-xs"></i>
                    </span>
                    <span class="text-xs font-semibold truncate">${escapeHtml(cmd.title)}</span>
                </div>
                ${cmd.shortcut ? `<kbd class="fp-shortcut-key text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 ml-2">${cmd.shortcut}</kbd>` : ''}
            </div>
        `;
    });
    listEl.innerHTML = html;

    const activeEl = listEl.querySelectorAll('.fp-cmd-item')[activeCommandIndex];
    if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
    }
}

window.renderCommandPaletteResults = renderCommandPaletteResults;

window.selectCommandPaletteItem = function(index) {
    activeCommandIndex = index;
    const listEl = document.getElementById('fp-cmd-results-list');
    if (!listEl) return;
    const items = listEl.querySelectorAll('.fp-cmd-item');
    items.forEach((item, idx) => {
        item.classList.toggle('bg-indigo-600/20', idx === index);
        item.classList.toggle('border', idx === index);
        item.classList.toggle('border-indigo-500/40', idx === index);
        item.classList.toggle('text-white', idx === index);
    });
};

window.executeCommandPaletteItem = function(index) {
    const cmd = filteredCommands[index];
    if (!cmd) return;
    window.closeCommandPalette();
    window.playUiSound('check');
    setTimeout(() => {
        try { cmd.action(); } catch(e) { console.error(e); }
    }, 50);
};

// Ctrl+ Unified Keyboard Shortcuts & Browser/Edge/Chrome Default Shortcut Blocker
document.addEventListener('keydown', (e) => {
    const key = (e.key || '').toLowerCase();
    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    // 1. Suppress intrusive browser / WebView2 built-in hotkeys (Ctrl+F Find, Ctrl+P Print, Ctrl+S Save, etc.)
    if (
        e.key === 'F3' ||
        e.key === 'F5' ||
        e.key === 'F7' ||
        e.key === 'F12' ||
        (ctrlOrMeta && ['f', 'g', 'h', 'j', 'p', 's', 'q', 'd', 'u', 'o', 'k', 'r', 'b', 'e', 'l'].includes(key)) ||
        (ctrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key))
    ) {
        e.preventDefault();
    }

    // Global Ctrl+Q -> Sync & Exit App Completely (works from anywhere including landing page)
    if (ctrlOrMeta && !e.shiftKey && !e.altKey && key === 'q') {
        e.preventDefault();
        if (typeof window.exitAppCompletelyAfterSync === 'function') {
            window.exitAppCompletelyAfterSync();
        }
        return;
    }

    // Global single-key F -> Toggle Full Screen (when not typing into an input field)
    const activeEl = document.activeElement;
    const isTypingTarget = Boolean(
        activeEl && (
            ['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) ||
            activeEl.isContentEditable
        )
    );
    if (!ctrlOrMeta && !e.altKey && !e.shiftKey && key === 'f' && !isTypingTarget) {
        e.preventDefault();
        if (typeof fpToggleFullscreenWindow === 'function') {
            fpToggleFullscreenWindow();
        }
        return;
    }

    // 2. App-level Ctrl+ shortcuts (skip when auth onboarding shell is blocking screen, except Command Palette cancel)
    const obOpen = document.getElementById('fp-onboarding-shell') && !document.getElementById('fp-onboarding-shell').classList.contains('hidden');
    if (ctrlOrMeta && !obOpen) {
        if (key === 'k' && !e.shiftKey) {
            e.preventDefault();
            const modal = document.getElementById('fp-command-palette-modal');
            if (modal && !modal.classList.contains('hidden')) window.closeCommandPalette();
            else window.openCommandPalette();
            return;
        }
        if (key === 's' && !e.shiftKey) {
            e.preventDefault();
            if (typeof window.performManualCloudSync === 'function') {
                window.performManualCloudSync();
            } else if (typeof window.syncNowFromProfile === 'function') {
                window.syncNowFromProfile();
            } else if (typeof window.firebaseSyncToCloud === 'function' && window.appState) {
                window.firebaseSyncToCloud(window.appState).then((ok) => {
                    if (ok && typeof window.emitSyncUploadedChime === 'function') window.emitSyncUploadedChime();
                }).catch(() => {});
            } else if (typeof saveState === 'function') {
                saveState(true);
            }
            return;
        }
        if (key === 'f' && !e.shiftKey) {
            e.preventDefault();
            if (typeof toggleFlowState === 'function') toggleFlowState();
            return;
        }
        if (key === 'm' && !e.shiftKey) {
            e.preventDefault();
            if (typeof window.openPomodoroMiniPlayer === 'function') window.openPomodoroMiniPlayer(true);
            return;
        }
        if (key === 't' && !e.shiftKey) {
            e.preventDefault();
            switchAppView('tasks');
            setTimeout(() => { const el = document.getElementById('task-input-title') || document.getElementById('quick-task-instant-input'); if (el) el.focus(); }, 100);
            return;
        }
        if (key === 'b' && !e.shiftKey) {
            e.preventDefault();
            switchAppView('habits');
            setTimeout(() => { const el = document.getElementById('habit-input-name'); if (el) el.focus(); }, 100);
            return;
        }
        if (e.code === 'Space') {
            e.preventDefault();
            if (typeof toggleTimer === 'function') toggleTimer();
            return;
        }
        if (e.shiftKey && key === 'w') {
            e.preventDefault();
            if (typeof logWaterGlass === 'function') logWaterGlass();
            return;
        }
        if (e.shiftKey && key === 'a') {
            e.preventDefault();
            if (typeof window.openFlowArcModal === 'function') window.openFlowArcModal();
            return;
        }
        if (e.shiftKey && key === 'd') {
            e.preventDefault();
            if (typeof toggleDarkMode === 'function') toggleDarkMode();
            return;
        }
        if (e.shiftKey && key === 'n') {
            e.preventDefault();
            if (typeof skipToNextInterval === 'function') skipToNextInterval();
            return;
        }
        if (!e.shiftKey && ['1', '2', '3', '4', '5', '6', '7'].includes(key)) {
            e.preventDefault();
            const map = { '1': 'home', '2': 'tasks', '3': 'habits', '5': 'ai', '6': 'account', '7': 'settings' };
            if (key === '4' && typeof openPomodoroView === 'function') openPomodoroView();
            else if (map[key] && typeof switchAppView === 'function') switchAppView(map[key]);
            return;
        }
    }

    const modal = document.getElementById('fp-command-palette-modal');
    if (!modal || modal.classList.contains('hidden')) return;

    if (e.key === 'Escape') {
        e.preventDefault();
        window.closeCommandPalette();
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (filteredCommands.length > 0) {
            activeCommandIndex = (activeCommandIndex + 1) % filteredCommands.length;
            renderCommandPaletteResults(document.getElementById('fp-cmd-search-input')?.value || '');
            window.playUiSound('tap');
        }
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (filteredCommands.length > 0) {
            activeCommandIndex = (activeCommandIndex - 1 + filteredCommands.length) % filteredCommands.length;
            renderCommandPaletteResults(document.getElementById('fp-cmd-search-input')?.value || '');
            window.playUiSound('tap');
        }
    } else if (e.key === 'Enter') {
        e.preventDefault();
        window.executeCommandPaletteItem(activeCommandIndex);
    }
}, { capture: true });

// ==============================================================================
// BENCHO.DEV INSPIRED BENTO CARD CURSOR SPOTLIGHT PHYSICS
// ==============================================================================
function initBentoCardSpotlight() {
    // Removed continuous mousemove getBoundingClientRect() loop for smooth 60fps UI responsiveness
}

// ==============================================================================
// BENCHO.DEV INSPIRED KINETIC WAKE SLIDER (WakeSlider.tsx Mechanics)
// ==============================================================================
function initWakeSlider() {
    const track = document.getElementById('pomo-wake-track');
    const badge = document.getElementById('wake-slider-value-badge');
    const labelEl = document.getElementById('wake-slider-mode-label');
    const scaleContainer = document.getElementById('wake-slider-scale-container');
    if (!track) return;

    const NUM_BARS = 32;
    track.innerHTML = '';
    const bars = [];
    const barEnergies = new Float32Array(NUM_BARS);

    for (let i = 0; i < NUM_BARS; i++) {
        const bar = document.createElement('div');
        bar.className = 'fp-wake-bar';
        bar.style.height = '6px';
        track.appendChild(bar);
        bars.push(bar);
    }

    const WAKE_MODE_CONFIGS = {
        pomodoro: {
            label: 'Focus Duration',
            steps: [
                5,  5,  10, 10, 10, 15, 15, 15,
                20, 20, 20, 25, 25, 25, 30, 30,
                35, 35, 40, 45, 45, 50, 50, 55,
                55, 60, 65, 70, 75, 80, 85, 90
            ],
            scale: ['5m', '15m', '25m', '45m', '60m', '90m'],
            getDefaultMins: () => (window.appState && window.appState.timerSettings && Number(window.appState.timerSettings.pomodoro)) || 25
        },
        short: {
            label: 'Short Break Duration',
            steps: [
                1,  1,  2,  2,  2,  3,  3,  3,
                4,  4,  4,  5,  5,  5,  6,  7,
                8,  8,  9,  10, 10, 11, 12, 13,
                14, 15, 18, 20, 22, 25, 28, 30
            ],
            scale: ['1m', '3m', '5m', '10m', '15m', '30m'],
            getDefaultMins: () => (window.appState && window.appState.timerSettings && Number(window.appState.timerSettings.short)) || 5
        },
        long: {
            label: 'Long Break Duration',
            steps: [
                5,  5,  7,  8,  8,  10, 10, 10,
                12, 12, 14, 15, 15, 15, 18, 20,
                20, 22, 24, 25, 25, 28, 30, 32,
                35, 40, 45, 48, 50, 55, 58, 60
            ],
            scale: ['5m', '10m', '15m', '25m', '40m', '60m'],
            getDefaultMins: () => (window.appState && window.appState.timerSettings && Number(window.appState.timerSettings.long)) || 15
        }
    };

    function getActiveMode() {
        return (window.appState && window.appState.timer && window.appState.timer.mode) || 'pomodoro';
    }

    function findClosestIndex(steps, targetMins) {
        let closestIdx = 0;
        let minDiff = Infinity;
        for (let i = 0; i < steps.length; i++) {
            const diff = Math.abs(steps[i] - targetMins);
            if (diff < minDiff) {
                minDiff = diff;
                closestIdx = i;
            }
        }
        return closestIdx;
    }

    let currentSelectedIdx = 8;
    let isDragging = false;
    let animId = null;

    function updateBarHighlights() {
        for (let i = 0; i < NUM_BARS; i++) {
            bars[i].classList.toggle('active', i <= currentSelectedIdx);
            bars[i].classList.toggle('highlight', i === currentSelectedIdx);
        }
    }

    function renderWakeLoop() {
        let maxEnergy = 0;
        for (let i = 0; i < NUM_BARS; i++) {
            barEnergies[i] *= 0.90;
            const h = 5 + barEnergies[i] * 22;
            bars[i].style.height = `${Math.round(h)}px`;
            if (barEnergies[i] > maxEnergy) maxEnergy = barEnergies[i];
        }

        if (maxEnergy > 0.01) {
            animId = requestAnimationFrame(renderWakeLoop);
        } else {
            animId = null;
            for (let i = 0; i < NUM_BARS; i++) {
                bars[i].style.height = (i <= currentSelectedIdx ? '10px' : '5px');
            }
        }
    }

    function applyImpulseAtNormalized(normX) {
        const mode = getActiveMode();
        const cfg = WAKE_MODE_CONFIGS[mode] || WAKE_MODE_CONFIGS.pomodoro;
        const targetIdx = Math.max(0, Math.min(NUM_BARS - 1, Math.round(normX * (NUM_BARS - 1))));
        const influenceRadius = 4.5;

        for (let i = 0; i < NUM_BARS; i++) {
            const dist = Math.abs(i - targetIdx);
            if (dist < influenceRadius) {
                const impulse = Math.pow(1 - (dist / influenceRadius), 2);
                barEnergies[i] = Math.min(1.0, barEnergies[i] + impulse * 0.95);
            }
        }

        if (targetIdx !== currentSelectedIdx) {
            currentSelectedIdx = targetIdx;
            const chosenMins = cfg.steps[currentSelectedIdx] || cfg.getDefaultMins();
            if (badge) badge.innerText = `${chosenMins} min`;

            if (window.appState) {
                if (!window.appState.timerSettings) {
                    window.appState.timerSettings = { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
                }
                window.appState.timerSettings[mode] = chosenMins;

                if (window.appState.timer && !window.appState.timer.isRunning) {
                    window.appState.timer.secondsLeft = chosenMins * 60;
                    window.appState.timer.timeLeft = chosenMins * 60;
                    const disp = document.getElementById('timer-display');
                    if (disp) {
                        const mStr = chosenMins.toString().padStart(2, '0');
                        disp.innerText = `${mStr}:00`;
                    }
                }
                if (typeof saveState === 'function') {
                    saveState();
                }
            }
            updateBarHighlights();
            if (typeof window.updateDynamicIsland === 'function') {
                window.updateDynamicIsland();
            }
        }

        if (!animId) {
            animId = requestAnimationFrame(renderWakeLoop);
        }
    }

    function syncWakeSliderToMode(targetMode, triggerWave = true) {
        const mode = targetMode || getActiveMode();
        const cfg = WAKE_MODE_CONFIGS[mode] || WAKE_MODE_CONFIGS.pomodoro;

        if (labelEl) {
            labelEl.innerText = cfg.label;
        }

        if (scaleContainer && cfg.scale) {
            scaleContainer.innerHTML = cfg.scale.map(s => `<span>${s}</span>`).join('');
        }

        const currentMins = cfg.getDefaultMins();
        const targetIdx = findClosestIndex(cfg.steps, currentMins);
        currentSelectedIdx = targetIdx;

        if (badge) {
            badge.innerText = `${currentMins} min`;
        }

        updateBarHighlights();

        if (triggerWave) {
            for (let i = 0; i < NUM_BARS; i++) {
                const dist = Math.abs(i - targetIdx);
                if (dist < 6) {
                    barEnergies[i] = Math.min(1.0, barEnergies[i] + (1 - dist / 6) * 0.9);
                }
            }
            if (!animId) {
                animId = requestAnimationFrame(renderWakeLoop);
            }
        } else {
            for (let i = 0; i < NUM_BARS; i++) {
                bars[i].style.height = (i <= currentSelectedIdx ? '10px' : '5px');
            }
        }
    }

    window.syncWakeSliderToMode = syncWakeSliderToMode;

    function handlePointer(e) {
        const rect = track.getBoundingClientRect();
        const clientX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
        const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        applyImpulseAtNormalized(normX);
    }

    track.addEventListener('pointerdown', (e) => {
        isDragging = true;
        try { track.setPointerCapture?.(e.pointerId); } catch(err) {}
        handlePointer(e);
    });

    track.addEventListener('pointermove', (e) => {
        if (isDragging || e.buttons > 0) {
            handlePointer(e);
        } else {
            const rect = track.getBoundingClientRect();
            const normX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const targetIdx = Math.round(normX * (NUM_BARS - 1));
            for (let i = 0; i < NUM_BARS; i++) {
                const dist = Math.abs(i - targetIdx);
                if (dist < 3) {
                    barEnergies[i] = Math.min(0.65, barEnergies[i] + (1 - dist / 3) * 0.4);
                }
            }
            if (!animId) animId = requestAnimationFrame(renderWakeLoop);
        }
    });

    const endDrag = (e) => {
        if (isDragging) {
            isDragging = false;
            try { if (track.releasePointerCapture && e.pointerId) track.releasePointerCapture(e.pointerId); } catch(err) {}
        }
    };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    syncWakeSliderToMode(getActiveMode(), false);
}

// ==============================================================================
// BENCHO.DEV INSPIRED MAGNIFYING DOCK (GlassDock.tsx Cosine Physics)
// ==============================================================================
function initGlassDockMagnification() {
    const dock = document.querySelector('.fp-ios-bottom-nav-inner') || document.querySelector('nav.fixed.bottom-0') || document.getElementById('mobile-bottom-nav');
    if (!dock) return;
    const items = dock.querySelectorAll('.fp-ios-nav-item');
    items.forEach(item => {
        item.style.transform = 'none';
    });
}

// ==============================================================================
// BENCHO.DEV INSPIRED MAGNETIC PULL BUTTONS (MagneticSelect.tsx Physics)
// ==============================================================================
function initMagneticButtons() {
    // No-op: avoid iterating all buttons at startup
}

// ==============================================================================
// BENCHO.DEV INSPIRED DYNAMIC ISLAND CONTROLLER
// ==============================================================================
window.updateDynamicIsland = function() {
    const island = document.getElementById('fp-dynamic-island');
    if (!island) return;

    const timer = window.appState?.timer || {};
    const isRunning = Boolean(timer.isRunning);
    const mode = timer.mode || 'pomodoro';
    const timeLeft = timer.timeLeft !== undefined ? timer.timeLeft : 1500;

    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    const timerBadge = document.getElementById('island-timer-badge');
    const stateLabel = document.getElementById('island-state-label');
    const pulseDot = document.getElementById('island-pulse-dot');
    const playIcon = document.getElementById('island-play-icon');

    if (timerBadge) timerBadge.innerText = timeStr;
    if (playIcon) {
        playIcon.className = isRunning ? "fa-solid fa-pause" : "fa-solid fa-play";
    }

    if (isRunning) {
        island.classList.add('expanded');
        if (stateLabel) {
            stateLabel.innerText = mode === 'pomodoro' ? 'Deep Focus' : (mode === 'short' ? 'Short Break' : 'Long Break');
        }
        if (pulseDot) {
            pulseDot.className = mode === 'pomodoro' ? "w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" : "w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0";
        }
    } else {
        island.classList.remove('expanded');
        if (stateLabel) {
            stateLabel.innerText = timeLeft === 1500 ? 'Ready' : 'Paused';
        }
        if (pulseDot) {
            pulseDot.className = "w-2 h-2 rounded-full bg-amber-400 shrink-0";
        }
    }
};

window.handleDynamicIslandClick = function() {
    if (typeof window.playUiSound === 'function') window.playUiSound('glint');
    if (typeof openPomodoroView === 'function') {
        openPomodoroView();
    } else {
        switchAppView('plans');
    }
};

// Lightweight ticker only updates Dynamic Island when active & visible
setInterval(() => {
    const island = document.getElementById('fp-dynamic-island');
    if (island && window.appState?.timer?.isRunning && typeof window.updateDynamicIsland === 'function') {
        window.updateDynamicIsland();
    }
}, 1000);

// Auto-initialize Bencho enhancements on document load
function setupAllBenchoEnhancements() {
    initBentoCardSpotlight();
    initWakeSlider();
    initGlassDockMagnification();
    initMagneticButtons();
    if (window.BenchoContextMeter) window.BenchoContextMeter.init();
    if (window.BenchoOtp) window.BenchoOtp.init();
    if (window.soundEngine) window.soundEngine.updateSoundToggleUI();
    if (typeof window.updateFocusContextMeter === 'function') window.updateFocusContextMeter();
    if (typeof window.updateDynamicIsland === 'function') window.updateDynamicIsland();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupAllBenchoEnhancements);
} else {
    setupAllBenchoEnhancements();
}

// ==============================================================================
// UNIFIED SHARE ENGINE & FLOW ARC RECAP MODAL (ui.js)
// ==============================================================================
let _activeSharePayload = { title: 'FocusPulse', text: '', url: 'https://github.com/foc-it/FocusPulse', badge: 'FocusPulse', headline: '', body: '', metrics: [] };
let _activeShareType = 'stats';
let _activeShareItemId = null;
let _shareStatsPeriod = 'monthly'; // 'monthly' (default) | 'alltime'
let _shareHabitsPeriod = 'today'; // 'today' (default) | 'weekly'

function computeTaskAndHabitShareStats(period = 'monthly') {
    const st = window.appState || {};
    const now = new Date();
    const monthPrefix = typeof formatDateKey === 'function' ? formatDateKey(now).slice(0, 7) : now.toISOString().slice(0, 7);
    const allHabits = Array.isArray(st.habits) ? st.habits : [];
    const activeTasks = Array.isArray(st.tasks) ? st.tasks : [];
    const histTasks = Array.isArray(st.taskHistory) ? st.taskHistory : [];

    // Deduplicate active + archived tasks by id
    const taskMap = new Map();
    [...activeTasks, ...histTasks].forEach(t => {
        if (t && t.id) taskMap.set(t.id, t);
    });
    const combinedTasks = Array.from(taskMap.values());

    const getTaskDateKey = (t) => {
        if (t.completed && t.completedAt && typeof formatDateKey === 'function') {
            return formatDateKey(new Date(t.completedAt));
        }
        return (t.dueDate || (t.createdAt && typeof formatDateKey === 'function' ? formatDateKey(new Date(t.createdAt)) : '')).slice(0, 10);
    };

    const yearPrefix = String(now.getFullYear());
    const periodTasks = period === 'monthly'
        ? combinedTasks.filter(t => getTaskDateKey(t).startsWith(monthPrefix) || (t.dueDate && t.dueDate.startsWith(monthPrefix)))
        : (period === 'yearly'
            ? combinedTasks.filter(t => getTaskDateKey(t).startsWith(yearPrefix) || (t.dueDate && t.dueDate.startsWith(yearPrefix)))
            : combinedTasks);

    const nowMs = Date.now();
    let onTimeCount = 0;
    let lateCount = 0;
    let overduePendingCount = 0;
    let completedCount = 0;

    periodTasks.forEach(t => {
        const dueEndMs = t.dueDate ? new Date(t.dueDate + 'T23:59:59.999').getTime() : null;
        if (t.completed) {
            completedCount++;
            if (dueEndMs && t.completedAt && t.completedAt > dueEndMs) {
                lateCount++;
            } else {
                onTimeCount++;
            }
        } else if (dueEndMs && dueEndMs < nowMs) {
            overduePendingCount++;
        }
    });

    const evaluableTasks = onTimeCount + lateCount + overduePendingCount;
    const taskOnTimeRate = evaluableTasks > 0
        ? Math.round((onTimeCount / evaluableTasks) * 100)
        : (periodTasks.length > 0 ? 0 : 100);

    // Habit count & average completion rate against weekly target for selected period
    let habitRate = 0;
    if (allHabits.length > 0) {
        if (period === 'monthly') {
            const elapsedDays = Math.max(1, now.getDate());
            let totalRateSum = 0;
            allHabits.forEach(h => {
                const logs = (h.logs && typeof h.logs === 'object') ? h.logs : {};
                const monthLogs = Object.keys(logs).filter(k => logs[k] && k.startsWith(monthPrefix)).length;
                const expected = Math.max(1, ((Number(h.targetPerWeek) || 5) * elapsedDays) / 7);
                totalRateSum += Math.min(100, (monthLogs / expected) * 100);
            });
            habitRate = Math.round(totalRateSum / allHabits.length);
        } else if (period === 'yearly') {
            const jan1 = new Date(now.getFullYear(), 0, 1);
            const elapsedYearDays = Math.max(1, Math.ceil((nowMs - jan1.getTime()) / (1000 * 60 * 60 * 24)) + 1);
            let totalRateSum = 0;
            allHabits.forEach(h => {
                const logs = (h.logs && typeof h.logs === 'object') ? h.logs : {};
                const yearLogs = Object.keys(logs).filter(k => logs[k] && k.startsWith(yearPrefix)).length;
                const expected = Math.max(1, ((Number(h.targetPerWeek) || 5) * elapsedYearDays) / 7);
                totalRateSum += Math.min(100, (yearLogs / expected) * 100);
            });
            habitRate = Math.round(totalRateSum / allHabits.length);
        } else {
            let earliestMs = nowMs;
            allHabits.forEach(h => {
                if (h.logs && typeof h.logs === 'object') {
                    Object.keys(h.logs).forEach(k => {
                        if (h.logs[k]) {
                            const ts = new Date(k + 'T00:00:00').getTime();
                            if (!isNaN(ts) && ts < earliestMs) earliestMs = ts;
                        }
                    });
                }
            });
            const spanDays = Math.max(7, Math.ceil((nowMs - earliestMs) / (1000 * 60 * 60 * 24)) + 1);
            let totalRateSum = 0;
            allHabits.forEach(h => {
                const logs = (h.logs && typeof h.logs === 'object') ? h.logs : {};
                const allLogs = Object.keys(logs).filter(k => logs[k]).length;
                const expected = Math.max(1, ((Number(h.targetPerWeek) || 5) * spanDays) / 7);
                totalRateSum += Math.min(100, (allLogs / expected) * 100);
            });
            habitRate = Math.round(totalRateSum / allHabits.length);
        }
    }

    return {
        numHabits: allHabits.length,
        habitRate,
        taskOnTimeRate,
        onTimeCount,
        evaluableTasks,
        completedCount,
        totalPeriodTasks: periodTasks.length
    };
}

function buildFlowArcSlideData() {
    const st = window.appState || {};
    const userName = (st.user && st.user.name && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar'].includes(st.user.name.trim())) ? st.user.name.trim() : (st.authEmail || 'FocusPulse');
    const focusMins = Number(st.focusMinutesLogged || 0);
    const focusStr = focusMins >= 60 ? `${Math.floor(focusMins / 60)}h ${focusMins % 60}m` : `${focusMins}m`;
    const allTasks = Array.isArray(st.tasks) ? st.tasks : [];
    const histTasks = Array.isArray(st.taskHistory) ? st.taskHistory : [];
    const taskMap = new Map();
    [...allTasks, ...histTasks].forEach(t => { if (t && t.id) taskMap.set(t.id, t); });
    const mergedTasks = Array.from(taskMap.values());
    const doneTasks = mergedTasks.filter(t => t.completed).length;
    const allHabits = Array.isArray(st.habits) ? st.habits : [];
    const curStreak = Number(st.streakCount || 0);
    const bestStreak = Math.max(Number(st.bestStreak || 0), curStreak);
    const waterMl = Number(st.waterIntakeMl || 0);
    const waterGoal = Number(st.dailyWaterGoalMl || 2500);
    const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterGoal)) * 100));
    const sessionsDone = Number(st.timer?.sessionCount || 0);
    const calcMonthly = computeTaskAndHabitShareStats('monthly');
    const calcAllTime = computeTaskAndHabitShareStats('alltime');
    const momentumScore = Math.min(100, Math.max(18, Math.round((focusMins * 0.5) + (doneTasks * 12) + (bestStreak * 8) + (allHabits.length * 6))));
    const arcDashOffset = Math.round(126 - (126 * (momentumScore / 100)));
    const persona = bestStreak >= 7 ? 'Streak Guardian' : (focusMins >= 120 ? 'Deep Work Architect' : (doneTasks >= 5 ? 'Goal Crusher' : 'Mindful Scholar'));

    return {
        userName,
        focusMins,
        focusStr,
        doneTasks,
        totalTasks: mergedTasks.length,
        allHabits,
        curStreak,
        bestStreak,
        waterMl,
        waterGoal,
        waterPct,
        sessionsDone,
        calcMonthly,
        calcAllTime,
        momentumScore,
        arcDashOffset,
        persona
    };
}

function getFlowArcSharePagePayload(slideIdx = 0) {
    const d = buildFlowArcSlideData();
    const idx = Math.max(0, Math.min(5, Number(slideIdx) || 0));
    const appLink = 'https://github.com/foc-it/FocusPulse';
    const pages = [
        {
            title: `Flow Arc • Overview & Momentum (${d.momentumScore}%)`,
            badge: '01 • Flow Arc Momentum',
            headline: `${d.userName} • ${d.momentumScore}% Momentum`,
            body: `Overview & daily rhythm highlight on FocusPulse.`,
            metrics: [
                { label: 'Momentum Arc', value: `${d.momentumScore}%` },
                { label: 'Focus Time', value: d.focusStr },
                { label: 'Tasks Done', value: `${d.doneTasks}/${d.totalTasks}` },
                { label: 'Rhythm Persona', value: d.persona }
            ],
            text: `🌊 FocusPulse Flow Arc (01 • Momentum): ${d.momentumScore}% | ⏱️ Focus: ${d.focusStr} | ✅ Tasks: ${d.doneTasks}/${d.totalTasks}\n${appLink}`
        },
        {
            title: 'Flow Arc • Streaks & Habits',
            badge: '02 • Streaks & Habits',
            headline: `🔥 ${d.curStreak}d Current • ${d.bestStreak}d Best`,
            body: `Tracking ${d.allHabits.length} habit chains with ${d.calcMonthly.habitRate}% monthly average consistency.`,
            metrics: [
                { label: 'Current Streak', value: `🔥 ${d.curStreak}d` },
                { label: 'Best Streak', value: `🏆 ${d.bestStreak}d` },
                { label: 'Habits Tracked', value: `${d.allHabits.length} habits` },
                { label: 'Habit Completion Rate', value: `${d.calcMonthly.habitRate}%` }
            ],
            text: `🔥 FocusPulse Flow Arc (02 • Habits): Streak ${d.curStreak}d (Best ${d.bestStreak}d) | ${d.allHabits.length} habits @ ${d.calcMonthly.habitRate}%\n${appLink}`
        },
        {
            title: 'Flow Arc • Deep Focus Precision',
            badge: '03 • Focus Precision',
            headline: `⏱️ ${d.focusStr} Deep Focus Logged`,
            body: `Sustaining calm focus cadence with Pomodoro & distraction-free blocks.`,
            metrics: [
                { label: 'Focus Time', value: d.focusStr },
                { label: 'Active Cycle', value: `Session ${Math.max(1, d.sessionsDone)}` },
                { label: 'Current Streak', value: `🔥 ${d.curStreak}d` },
                { label: 'Rhythm Persona', value: d.persona }
            ],
            text: `⏱️ FocusPulse Flow Arc (03 • Focus): ${d.focusStr} Deep Focus (${d.persona})\n${appLink}`
        },
        {
            title: 'Flow Arc • Task Mastery',
            badge: '04 • Task Mastery',
            headline: `✅ ${d.calcAllTime.taskOnTimeRate}% On-Time Completion`,
            body: `Created ${d.calcAllTime.totalPeriodTasks} tasks and completed ${d.calcAllTime.completedCount}.`,
            metrics: [
                { label: 'Tasks Created', value: `${d.calcAllTime.totalPeriodTasks}` },
                { label: 'Tasks Completed', value: `${d.calcAllTime.completedCount}` },
                { label: 'Task Completion Rate', value: `${d.calcAllTime.taskOnTimeRate}%` },
                { label: 'Focus Time', value: d.focusStr }
            ],
            text: `✅ FocusPulse Flow Arc (04 • Tasks): ${d.calcAllTime.completedCount}/${d.calcAllTime.totalPeriodTasks} done • ${d.calcAllTime.taskOnTimeRate}% on-time\n${appLink}`
        },
        {
            title: 'Flow Arc • Hydration & Persona',
            badge: '05 • Hydration & Flow',
            headline: `💧 ${d.waterMl}ml / ${d.waterGoal}ml Today`,
            body: `${d.waterPct}% of daily hydration target • Rhythm Persona: ${d.persona}.`,
            metrics: [
                { label: 'Hydration Today', value: `${d.waterMl}ml` },
                { label: 'Daily Target', value: `${d.waterGoal}ml (${d.waterPct}%)` },
                { label: 'Best Streak', value: `🏆 ${d.bestStreak}d` },
                { label: 'Rhythm Persona', value: d.persona }
            ],
            text: `💧 FocusPulse Flow Arc (05 • Wellness): ${d.waterMl}/${d.waterGoal}ml (${d.waterPct}%) • Persona: ${d.persona}\n${appLink}`
        },
        {
            title: `FocusPulse Flow Arc • All Stats Snapshot`,
            badge: '06 • All Stats Summary',
            headline: `${d.userName} • ${d.persona}`,
            body: `Complete productivity summary across streaks, habits, tasks, focus & hydration.`,
            metrics: [
                { label: 'Current Streak', value: `🔥 ${d.curStreak}d` },
                { label: 'Best Streak', value: `🏆 ${d.bestStreak}d` },
                { label: 'Habits Tracked', value: `${d.calcAllTime.numHabits} habits` },
                { label: 'Habit Completion Rate', value: `${d.calcAllTime.habitRate}%` },
                { label: 'Tasks Created', value: `${d.calcAllTime.totalPeriodTasks}` },
                { label: 'Task Completion Rate', value: `${d.calcAllTime.taskOnTimeRate}%` },
                { label: 'Focus Time', value: d.focusStr },
                { label: 'Hydration', value: `${d.waterMl}ml` }
            ],
            text: `🌊 FocusPulse All-Stats Flow Arc (${d.userName} • ${d.persona}):\n🔥 Streak: ${d.curStreak}d (Best ${d.bestStreak}d)\n🔁 Habits: ${d.calcAllTime.numHabits} (${d.calcAllTime.habitRate}%)\n✅ Tasks: ${d.calcAllTime.totalPeriodTasks} (${d.calcAllTime.taskOnTimeRate}% on-time)\n⏱️ Focus: ${d.focusStr} | 💧 Hydration: ${d.waterMl}ml\n${appLink}`
        }
    ];
    return { ...pages[idx], url: appLink };
}

function buildSharePayload(type = 'stats', itemId = null, period = _shareStatsPeriod) {
    const st = window.appState || {};
    const userName = (st.user && st.user.name && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar'].includes(st.user.name.trim())) ? st.user.name.trim() : 'FocusPulse Member';
    const focusMins = Number(st.focusMinutesLogged || 0);
    const focusStr = focusMins >= 60 ? `${Math.floor(focusMins / 60)}h ${focusMins % 60}m` : `${focusMins}m`;
    const allTasks = Array.isArray(st.tasks) ? st.tasks : [];
    const doneTasks = allTasks.filter(t => t.completed).length;
    const allHabits = Array.isArray(st.habits) ? st.habits : [];
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : '';
    const habitsTodayDone = allHabits.filter(h => h.logs && h.logs[todayKey]).length;
    const curStreakDays = Number(st.streakCount || 0);
    const bestStreak = Math.max(Number(st.bestStreak || 0), curStreakDays);
    const waterMl = Number(st.waterIntakeMl || 0);
    const waterGoal = Number(st.dailyWaterGoalMl || 2500);
    const appLink = 'https://github.com/foc-it/FocusPulse';

    if (type === 'habit' && itemId) {
        const habit = allHabits.find(h => h.id === itemId);
        if (habit) {
            const totalLogs = habit.logs ? Object.values(habit.logs).filter(Boolean).length : 0;
            const curStreak = (typeof calcHabitCurrentStreak === 'function') ? calcHabitCurrentStreak(habit) : bestStreak;
            const text = `${habit.icon || '🌱'} ${habit.name} — ${curStreak}d active streak (${totalLogs} total check-ins, target ${habit.targetPerWeek || 5}d/wk) tracked on FocusPulse! ${appLink}`;
            return {
                title: `FocusPulse Habit: ${habit.name}`,
                badge: 'Habit Milestone',
                headline: `${habit.icon || '🌱'} ${habit.name}`,
                body: `Consistent ${habit.category || 'Daily'} habit chain on FocusPulse.`,
                metrics: [
                    { label: 'Active Streak', value: `🔥 ${curStreak} days` },
                    { label: 'Weekly Goal', value: `${habit.targetPerWeek || 5}d / wk` },
                    { label: 'Total Check-ins', value: `${totalLogs} logs` },
                    { label: 'Owner', value: userName }
                ],
                text,
                url: appLink
            };
        }
    }

    if (type === 'habits') {
        const mode = _shareHabitsPeriod === 'weekly' ? 'weekly' : 'today';
        const now = new Date();
        const startWk = (typeof getStartOfWeek === 'function') ? getStartOfWeek(now) : now;
        const wkKeys = [];
        for (let i = 0; i < 7; i++) {
            const d = (typeof addDays === 'function') ? addDays(startWk, i) : new Date(startWk.getTime() + i * 86400000);
            wkKeys.push(typeof formatDateKey === 'function' ? formatDateKey(d) : d.toISOString().slice(0, 10));
        }

        const habitRows = allHabits.map(h => {
            const logs = (h.logs && typeof h.logs === 'object') ? h.logs : {};
            const streakVal = (typeof calcHabitCurrentStreak === 'function') ? calcHabitCurrentStreak(h) : 0;
            const doneToday = Boolean(logs[todayKey]);
            const todayPct = doneToday ? 100 : 0;
            const targetWk = Math.max(1, Number(h.targetPerWeek) || 5);
            const wkDoneCount = wkKeys.filter(k => logs[k]).length;
            const wkPct = Math.min(100, Math.round((wkDoneCount / targetWk) * 100));
            return {
                isRow: true,
                icon: h.icon || '🌱',
                name: h.name,
                streak: streakVal,
                sub: mode === 'today'
                    ? `Streak ${streakVal}d • Goal ${targetWk}d/wk`
                    : `${wkDoneCount}/${targetWk} days this week • Streak ${streakVal}d`,
                statusText: mode === 'today'
                    ? `${doneToday ? 'Done' : 'Pending'} • ${todayPct}%`
                    : `${wkPct}% (${wkDoneCount}/${targetWk})`,
                doneToday,
                pct: mode === 'today' ? todayPct : wkPct
            };
        });

        const avgRate = habitRows.length > 0
            ? Math.round(habitRows.reduce((acc, r) => acc + r.pct, 0) / habitRows.length)
            : 0;
        const headerHeadline = mode === 'today'
            ? `${habitsTodayDone}/${allHabits.length} Habits Today (${avgRate}%)`
            : `Weekly Habits Report (${avgRate}% Avg)`;
        const rowsSummaryText = habitRows.map(r =>
            mode === 'today'
                ? `• ${r.icon} ${r.name}: ${r.doneToday ? 'Done ✅' : 'Pending ⏳'} (${r.pct}%) | Streak ${r.streak}d`
                : `• ${r.icon} ${r.name}: ${r.statusText} | Streak ${r.streak}d`
        ).join('\n');
        const text = `🔥 FocusPulse Habits (${mode === 'today' ? 'Today' : 'Weekly'}) — ${avgRate}% Avg:\n${rowsSummaryText || 'No habits added yet.'}\n${appLink}`;

        return {
            title: `FocusPulse Habits (${mode === 'today' ? 'Today' : 'Weekly'})`,
            badge: `Habits • ${mode === 'today' ? 'Today' : 'Weekly'}`,
            headline: headerHeadline,
            body: mode === 'today'
                ? `Today completion rate: ${avgRate}% across ${allHabits.length} habits.`
                : `Weekly completion rate: ${avgRate}% across ${allHabits.length} habits.`,
            metrics: habitRows.length > 0
                ? habitRows
                : [{ label: 'Habits', value: 'No habits tracked yet' }],
            isListRows: habitRows.length > 0,
            text,
            url: appLink
        };
    }

    if (type === 'motivation') {
        const quoteEl = document.getElementById('motivation-quote-box');
        const quoteText = (quoteEl ? quoteEl.innerText : '"Focus is a muscle. Keep going."').trim();
        const text = `✨ Daily Spark from FocusPulse:\n${quoteText}\n\nBuild deep focus at ${appLink}`;
        return {
            title: 'FocusPulse Daily Motivation',
            badge: 'Motivation Spark',
            headline: 'Daily Inspiration',
            body: quoteText,
            metrics: [
                { label: 'Current Streak', value: `🔥 ${st.streakCount || 0}d` },
                { label: 'Focus Logged', value: focusStr }
            ],
            text,
            url: appLink
        };
    }

    if (type === 'invite') {
        const text = `🚀 Join me on FocusPulse — my free workspace for Smart Pomodoro, Habits, Study Plans, Hydration & Zenith AI! Download or try it here: ${appLink}`;
        return {
            title: 'Join Me on FocusPulse!',
            badge: 'Friend Invite',
            headline: `Study with ${userName} on FocusPulse`,
            body: `One calm space for deep work timers, 7-day habit streaks, smart tasks & AI coaching — 100% free.`,
            metrics: [
                { label: 'My Streak', value: `🔥 ${st.streakCount || 0} days` },
                { label: 'Platforms', value: 'Win • Android • Web' }
            ],
            text,
            url: appLink
        };
    }

    if (type === 'detailed-report' && typeof window.getZenithDetailedReportPayload === 'function') {
        return window.getZenithDetailedReportPayload();
    }

    if (type === 'flowarc') {
        if (typeof window.getZenithFlowArcSharePagePayload === 'function') {
            return window.getZenithFlowArcSharePagePayload(itemId !== null && itemId !== undefined ? itemId : 0);
        }
        return getFlowArcSharePagePayload(itemId !== null && itemId !== undefined ? itemId : 5);
    }

    // Default: 'stats' (Strict 8-Cell Layout matching user specification)
    const modeLabel = period === 'alltime' ? 'All-Time' : 'Monthly';
    const calc = computeTaskAndHabitShareStats(period);
    const onTimeDetail = `${calc.taskOnTimeRate}%`;
    const text = `📊 My FocusPulse Productivity Stats (${modeLabel}):\n🔥 Current Streak: ${curStreakDays}d | 🏆 Best Streak: ${bestStreak}d\n🔁 Habits Tracked: ${calc.numHabits} | Habit Completion Rate: ${calc.habitRate}%\n📝 Tasks Created: ${calc.totalPeriodTasks} | Task Completion Rate: ${onTimeDetail}\n⏱️ Focus Time: ${focusStr} | 💧 Hydration: ${waterMl}ml\n${appLink}`;
    return {
        title: `My FocusPulse Productivity Stats (${modeLabel})`,
        badge: `Productivity • ${modeLabel}`,
        headline: `${userName}'s Progress`,
        body: `${modeLabel} streak, habits, tasks, deep focus & hydration summary.`,
        metrics: [
            { label: 'Current Streak', value: `🔥 ${curStreakDays}d` },
            { label: 'Best Streak', value: `🏆 ${bestStreak}d` },
            { label: 'Habits Tracked', value: `${calc.numHabits}` },
            { label: 'Habit Completion Rate', value: `${calc.habitRate}%` },
            { label: 'Tasks Created', value: `${calc.totalPeriodTasks}` },
            { label: 'Task Completion Rate', value: onTimeDetail },
            { label: 'Focus Time', value: focusStr },
            { label: 'Hydration', value: `${waterMl}ml` }
        ],
        text,
        url: appLink
    };
}

function renderShareModalContents() {
    _activeSharePayload = buildSharePayload(_activeShareType, _activeShareItemId, _shareStatsPeriod);
    const st = window.appState || {};
    const userName = (st.user && st.user.name && st.user.name !== 'Guest' && st.user.name !== 'Student Scholar') ? st.user.name : 'FocusPulse Member';

    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    setEl('fp-share-modal-title', _activeSharePayload.title);
    setEl('fp-share-card-badge', _activeSharePayload.badge);
    setEl('fp-share-card-headline', _activeSharePayload.headline);
    setEl('fp-share-card-body', _activeSharePayload.body);
    setEl('fp-share-card-user', userName);

    const toggleWrap = document.getElementById('fp-share-period-toggle-wrap');
    if (toggleWrap) {
        const mBtn = document.getElementById('fp-share-tab-monthly');
        const aBtn = document.getElementById('fp-share-tab-alltime');
        const activeCls = 'flex-1 py-1.5 rounded-xl v-accent-btn shadow-xs transition';
        const inactiveCls = 'flex-1 py-1.5 rounded-xl text-slate-500 dark:text-slate-300 transition';
        if (_activeShareType === 'stats') {
            toggleWrap.classList.remove('hidden');
            if (mBtn) { mBtn.innerText = 'Monthly'; mBtn.className = _shareStatsPeriod === 'monthly' ? activeCls : inactiveCls; mBtn.onclick = () => setShareStatsPeriod('monthly'); }
            if (aBtn) { aBtn.innerText = 'All Time'; aBtn.className = _shareStatsPeriod === 'alltime' ? activeCls : inactiveCls; aBtn.onclick = () => setShareStatsPeriod('alltime'); }
        } else if (_activeShareType === 'habits') {
            toggleWrap.classList.remove('hidden');
            if (mBtn) { mBtn.innerText = 'Today'; mBtn.className = _shareHabitsPeriod === 'today' ? activeCls : inactiveCls; mBtn.onclick = () => setShareHabitsPeriod('today'); }
            if (aBtn) { aBtn.innerText = 'Weekly'; aBtn.className = _shareHabitsPeriod === 'weekly' ? activeCls : inactiveCls; aBtn.onclick = () => setShareHabitsPeriod('weekly'); }
        } else {
            toggleWrap.classList.add('hidden');
        }
    }

    const metricsWrap = document.getElementById('fp-share-card-metrics');
    if (metricsWrap) {
        if (_activeSharePayload.isListRows) {
            metricsWrap.className = 'grid grid-cols-1 gap-1.5 pt-1 max-h-60 overflow-y-auto pr-0.5';
            metricsWrap.innerHTML = (_activeSharePayload.metrics || []).map(r => `
                <div data-fp-share-row="1" class="fp-flowarc-tile px-3 py-2 rounded-xl flex items-center justify-between gap-2 min-w-0">
                    <div class="min-w-0">
                        <p class="text-[11px] font-extrabold truncate">${escapeHtml(r.icon)} ${escapeHtml(r.name)}</p>
                        <p class="text-[9px] font-semibold fp-flowarc-muted truncate">${escapeHtml(r.sub)}</p>
                    </div>
                    <span class="text-[10px] font-black shrink-0 px-2 py-0.5 rounded-lg ${r.pct >= 75 ? 'bg-emerald-500/20 text-emerald-500' : (r.pct > 0 ? 'bg-amber-500/20 text-amber-500' : 'bg-slate-500/15 fp-flowarc-muted')}">${escapeHtml(r.statusText)}</span>
                </div>
            `).join('');
        } else {
            metricsWrap.className = 'grid grid-cols-2 gap-2 pt-1';
            metricsWrap.innerHTML = (_activeSharePayload.metrics || []).map(m => `
                <div class="fp-flowarc-tile p-2.5 rounded-xl min-w-0">
                    <p class="text-[9px] font-bold uppercase tracking-wider fp-flowarc-muted truncate">${escapeHtml(m.label)}</p>
                    <p class="text-xs font-black mt-0.5 truncate">${escapeHtml(m.value)}</p>
                </div>
            `).join('');
        }
    }
    const copyLbl = document.getElementById('fp-share-copy-btn-lbl');
    if (copyLbl) copyLbl.innerText = 'Copy Text';

    const subEl = document.getElementById('fp-share-modal-sub');
    if (subEl) {
        subEl.innerText = _activeShareType === 'motivation'
            ? 'Choose Share as Text or Share as Image'
            : 'Choose Share or Save Image';
    }
    const defaultActs = document.getElementById('fp-share-actions-default');
    const motivActs = document.getElementById('fp-share-actions-motivation');
    if (defaultActs && motivActs) {
        if (_activeShareType === 'motivation') {
            defaultActs.classList.add('hidden');
            motivActs.classList.remove('hidden');
        } else {
            defaultActs.classList.remove('hidden');
            motivActs.classList.add('hidden');
        }
    }
}

window.setShareStatsPeriod = function(period) {
    _shareStatsPeriod = period === 'alltime' ? 'alltime' : 'monthly';
    renderShareModalContents();
};

window.setShareHabitsPeriod = function(period) {
    _shareHabitsPeriod = period === 'weekly' ? 'weekly' : 'today';
    renderShareModalContents();
};

window.shareCurrentCardDirectly = async function(targetSelectorOrEl, labelTitle = 'FocusPulse View') {
    const sel = typeof targetSelectorOrEl === 'string' ? targetSelectorOrEl : '';
    if (sel.includes('section-habits')) {
        window.openShareModal('habits');
        return;
    }
    if (sel.includes('account-productivity-stats-card')) {
        window.openShareModal('stats');
        return;
    }
    if (sel.includes('fp-flowarc-capture-surface')) {
        window.openShareModal('flowarc');
        return;
    }
    if (sel.includes('motivation')) {
        window.openShareModal('motivation');
        return;
    }
    const el = typeof targetSelectorOrEl === 'string'
        ? document.querySelector(targetSelectorOrEl)
        : targetSelectorOrEl;
    if (!el) {
        if (typeof showNotification === 'function') showNotification('Nothing to Share', 'Open the section first to share.', 'info');
        return;
    }
    window.openShareModal('stats');
};

window.openShareModal = function(type = 'stats', itemId = null) {
    _activeShareType = type || 'invite';
    _activeShareItemId = itemId;
    const modal = document.getElementById('fp-share-modal');
    if (!modal) return;
    renderShareModalContents();
    modal.classList.remove('hidden');
};

window.closeShareModal = function() {
    const modal = document.getElementById('fp-share-modal');
    if (modal) modal.classList.add('hidden');
};

window.copyCurrentShareText = function(btn) {
    const text = _activeSharePayload.text || '';
    const onCopied = () => {
        const lbl = document.getElementById('fp-share-copy-btn-lbl');
        if (lbl) {
            lbl.innerText = 'Copied!';
            setTimeout(() => { lbl.innerText = 'Copy Text'; }, 1800);
        }
        if (typeof showNotification === 'function') {
            showNotification('Copied to Clipboard', 'Ready to paste and share anywhere!', 'success');
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(onCopied).catch(() => {});
    } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); onCopied(); } catch (e) {}
        document.body.removeChild(ta);
    }
};

window.triggerNativeOrSystemShare = async function() {
    const p = _activeSharePayload || {};
    if (window.AndroidBridge && typeof window.AndroidBridge.shareText === 'function') {
        try {
            window.AndroidBridge.shareText(p.title || 'FocusPulse', p.text || '');
            return;
        } catch (_) {}
    }
    if (navigator.share) {
        try {
            await navigator.share({ title: p.title, text: p.text, url: p.url });
            return;
        } catch (err) {
            if (err && err.name === 'AbortError') return;
        }
    }
    window.copyCurrentShareText();
};

window.copyProfileInviteLink = function(btn) {
    const input = document.getElementById('profile-invite-link-input');
    const url = (input && input.value) ? input.value : 'https://github.com/foc-it/FocusPulse';
    const done = () => {
        const lbl = btn ? btn.querySelector('.invite-copy-label') : null;
        if (lbl) {
            lbl.innerText = 'Copied!';
            setTimeout(() => { lbl.innerText = 'Copy Link'; }, 1800);
        }
        if (typeof showNotification === 'function') {
            showNotification('Invite Link Copied', 'Share this link with friends to study together!', 'success');
        }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(() => {});
    } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
    }
};

function fpLoadImageAsset(src) {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function fpParseRgbString(colorStr, fallbackArr = [95, 91, 246]) {
    if (!colorStr) return fallbackArr;
    const hexMatch = String(colorStr).trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (hexMatch) {
        let h = hexMatch[1];
        if (h.length === 3) h = h.split('').map(c => c + c).join('');
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    const rgbMatch = String(colorStr).match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgbMatch) {
        return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    }
    return fallbackArr;
}

function fpWrapCanvasLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split(/\r?\n/);
    const lines = [];
    for (const para of paragraphs) {
        const words = para.trim().split(/\s+/).filter(Boolean);
        if (!words.length) {
            lines.push('');
            continue;
        }
        let line = '';
        for (const w of words) {
            const candidate = line ? `${line} ${w}` : w;
            if (ctx.measureText(candidate).width > maxWidth && line) {
                lines.push(line);
                line = w;
            } else {
                line = candidate;
            }
        }
        if (line) lines.push(line);
    }
    return lines;
}

async function generateHighClarityShareCard(payload, type = 'stats') {
    const p = payload || _activeSharePayload || {};
    const st = window.appState || {};
    const userName = (st.user && st.user.name && st.user.name !== 'Guest' && st.user.name !== 'Student Scholar') ? st.user.name : 'FocusPulse Member';

    const rootCs = getComputedStyle(document.documentElement);
    const isLight = document.documentElement.getAttribute('data-surface') === 'light' || !document.documentElement.classList.contains('dark');
    const accentColor = (rootCs.getPropertyValue('--v-accent') || '#5f5bf6').trim() || '#5f5bf6';
    const [ar, ag, ab] = fpParseRgbString(rootCs.getPropertyValue('--v-accent-rgb') ? `rgb(${rootCs.getPropertyValue('--v-accent-rgb').trim()})` : accentColor, [95, 91, 246]);
    const accentRgb = `${ar}, ${ag}, ${ab}`;

    const rawBg1 = (rootCs.getPropertyValue('--v-bg1') || '').trim();
    const rawBg0 = (rootCs.getPropertyValue('--v-bg0') || '').trim();
    const bgTop = isLight ? (rawBg0 || '#f8fafc') : (rawBg1 || '#141322');
    const bgBot = isLight ? '#eef2ff' : '#0b0d17';
    const fgColor = (rootCs.getPropertyValue('--v-fg') || (isLight ? '#0f172a' : '#f8fafc')).trim();
    const fg2Color = (rootCs.getPropertyValue('--v-fg2') || (isLight ? '#475569' : '#cbd5e1')).trim();
    const bdrColor = isLight ? 'rgba(15, 23, 42, 0.11)' : 'rgba(255, 255, 255, 0.14)';
    const tileBg = isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(255, 255, 255, 0.065)';

    const W = 520;
    const padX = 28;
    const innerW = W - padX * 2;
    const scale = 3;

    // Pre-measure canvas text for exact dynamic card height without clipping
    const measCanvas = document.createElement('canvas');
    const mCtx = measCanvas.getContext('2d');
    const isMotivation = type === 'motivation';

    mCtx.font = '800 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    const headlineLines = fpWrapCanvasLines(mCtx, p.headline || 'FocusPulse Highlights', innerW);

    mCtx.font = isMotivation
        ? '600 italic 17px "Plus Jakarta Sans", Inter, system-ui, sans-serif'
        : '500 13.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    const bodyLines = fpWrapCanvasLines(mCtx, p.body || '', isMotivation ? innerW - 36 : innerW);

    const metrics = Array.isArray(p.metrics) ? p.metrics : [];
    const isRows = Boolean(p.isListRows);
    const maxItems = isRows ? Math.min(metrics.length, 6) : Math.min(metrics.length, 8);
    const displayMetrics = metrics.slice(0, maxItems);
    const rowsBlockH = isRows
        ? displayMetrics.length * 54 + Math.max(0, displayMetrics.length - 1) * 8
        : (Math.ceil(displayMetrics.length / 2) * 66 + Math.max(0, Math.ceil(displayMetrics.length / 2) - 1) * 10);

    const headerH = 52;
    const headlineH = headlineLines.length * 28;
    const bodyLineH = isMotivation ? 24 : 20;
    const bodyBoxPad = isMotivation ? 32 : 0;
    const bodyH = bodyLines.length * bodyLineH + bodyBoxPad;
    const footerH = 44;
    const H = Math.max(360, 26 + headerH + 14 + headlineH + 10 + bodyH + (displayMetrics.length ? 20 + rowsBlockH : 12) + 22 + footerH + 22);

    const canvas = document.createElement('canvas');
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const drawRoundRect = (x, y, w, h, r) => {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + w - rad, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
        ctx.lineTo(x + w, y + h - rad);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
        ctx.lineTo(x + rad, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
        ctx.lineTo(x, y + rad);
        ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
    };

    // Card outer radius & crisp background composition (guaranteed never black blank)
    drawRoundRect(0, 0, W, H, 26);
    ctx.save();
    ctx.clip();

    const baseGrad = ctx.createLinearGradient(0, 0, W, H);
    baseGrad.addColorStop(0, bgTop);
    baseGrad.addColorStop(0.55, isLight ? '#f4f6fc' : '#121528');
    baseGrad.addColorStop(1, bgBot);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    // Theme-matched ambient aurora blooms
    const orb1 = ctx.createRadialGradient(W * 0.14, H * 0.12, 10, W * 0.14, H * 0.12, W * 0.72);
    orb1.addColorStop(0, `rgba(${accentRgb}, ${isLight ? '0.20' : '0.34'})`);
    orb1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb1;
    ctx.fillRect(0, 0, W, H);

    const orb2 = ctx.createRadialGradient(W * 0.9, H * 0.85, 10, W * 0.9, H * 0.85, W * 0.65);
    orb2.addColorStop(0, `rgba(236, 72, 153, ${isLight ? '0.14' : '0.22'})`);
    orb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb2;
    ctx.fillRect(0, 0, W, H);

    // Subtle geometric diagonal sheen lines
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.025)' : 'rgba(255, 255, 255, 0.025)';
    ctx.lineWidth = 12;
    for (let d = -H; d < W + H; d += 34) {
        ctx.beginPath();
        ctx.moveTo(d, 0);
        ctx.lineTo(d + H, H);
        ctx.stroke();
    }

    // Top-right accent waveform bars
    const waveHeights = [10, 18, 24, 14, 20];
    waveHeights.forEach((wh, i) => {
        const bx = W - padX - (waveHeights.length - 1 - i) * 7 - 4;
        const by = 34 + (24 - wh) / 2;
        const wGrad = ctx.createLinearGradient(bx, by, bx, by + wh);
        wGrad.addColorStop(0, '#38bdf8');
        wGrad.addColorStop(1, accentColor);
        drawRoundRect(bx, by, 4, wh, 2);
        ctx.fillStyle = wGrad;
        ctx.fill();
    });

    // High-Clarity FocusPulse Brand Logo Badge + Title + Section Pill
    let yCur = 26;
    const logoSize = 42;
    ctx.save();
    ctx.shadowColor = `rgba(${accentRgb}, 0.55)`;
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    const logoGrad = ctx.createLinearGradient(padX, yCur, padX + logoSize, yCur + logoSize);
    logoGrad.addColorStop(0, accentColor);
    logoGrad.addColorStop(1, '#ec4899');
    drawRoundRect(padX, yCur, logoSize, logoSize, 13);
    ctx.fillStyle = logoGrad;
    ctx.fill();
    ctx.restore();

    drawRoundRect(padX + 0.5, yCur + 0.5, logoSize - 1, logoSize - 1, 13);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    const logoImg = (await fpLoadImageAsset('assets/logo.png')) || (await fpLoadImageAsset('assets/icon.png'));
    if (logoImg && logoImg.naturalWidth > 0) {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.28)';
        ctx.shadowBlur = 5;
        ctx.drawImage(logoImg, padX + 8, yCur + 8, logoSize - 16, logoSize - 16);
        ctx.restore();
    } else {
        // High-clarity fallback geometric emblem
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(padX + 12, yCur + 12);
        ctx.lineTo(padX + 30, yCur + 21);
        ctx.lineTo(padX + 12, yCur + 30);
        ctx.closePath();
        ctx.fill();
    }

    ctx.fillStyle = fgColor;
    ctx.font = '900 17px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('FocusPulse', padX + logoSize + 12, yCur + 4);

    // Badge Pill right under/next to brand title
    const badgeTxt = String(p.badge || 'Flow Arc Studio').toUpperCase();
    ctx.font = '800 9.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    const badgeTextW = ctx.measureText(badgeTxt).width;
    const pillX = padX + logoSize + 12;
    const pillY = yCur + 25;
    drawRoundRect(pillX, pillY, badgeTextW + 16, 18, 9);
    ctx.fillStyle = `rgba(${accentRgb}, ${isLight ? '0.14' : '0.22'})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(${accentRgb}, 0.42)`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, pillX + 8, pillY + 9);

    yCur += headerH + 14;

    // Headline
    ctx.fillStyle = fgColor;
    ctx.font = '800 22px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    headlineLines.forEach(line => {
        ctx.fillText(line, padX, yCur, innerW);
        yCur += 28;
    });

    yCur += 10;

    // Body / Dedicated Quote Poster Container
    if (isMotivation) {
        const boxH = Math.max(72, bodyLines.length * bodyLineH + 28);
        drawRoundRect(padX, yCur, innerW, boxH, 16);
        ctx.fillStyle = `rgba(${accentRgb}, ${isLight ? '0.09' : '0.14'})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(${accentRgb}, 0.35)`;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Stylized accent quote glyph
        ctx.fillStyle = accentColor;
        ctx.font = '900 32px Georgia, serif';
        ctx.textBaseline = 'top';
        ctx.fillText('“', padX + 12, yCur + 6);

        ctx.fillStyle = fgColor;
        ctx.font = '600 italic 17px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        let qy = yCur + 16;
        bodyLines.forEach(line => {
            ctx.fillText(line, padX + 26, qy, innerW - 38);
            qy += bodyLineH;
        });
        yCur += boxH + 18;
    } else if (bodyLines.length) {
        ctx.fillStyle = fg2Color;
        ctx.font = '500 13.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
        ctx.textBaseline = 'top';
        bodyLines.forEach(line => {
            ctx.fillText(line, padX, yCur, innerW);
            yCur += bodyLineH;
        });
        yCur += 18;
    }

    // Metric Tiles / Habit Rows
    if (displayMetrics.length) {
        if (isRows) {
            displayMetrics.forEach((row) => {
                drawRoundRect(padX, yCur, innerW, 54, 14);
                ctx.fillStyle = tileBg;
                ctx.fill();
                ctx.strokeStyle = bdrColor;
                ctx.lineWidth = 1;
                ctx.stroke();

                ctx.fillStyle = fgColor;
                ctx.font = '800 13px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
                ctx.textBaseline = 'top';
                ctx.fillText(`${row.icon || '🌱'} ${row.name || ''}`, padX + 14, yCur + 10, innerW - 130);

                ctx.fillStyle = fg2Color;
                ctx.font = '600 10.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
                ctx.fillText(row.sub || '', padX + 14, yCur + 30, innerW - 130);

                // Right status pill
                const statusTxt = String(row.statusText || '');
                ctx.font = '800 10.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
                const stW = Math.min(110, ctx.measureText(statusTxt).width + 18);
                const stX = padX + innerW - stW - 12;
                const stY = yCur + 16;
                const isHigh = Number(row.pct || 0) >= 75;
                const isMid = Number(row.pct || 0) > 0;
                drawRoundRect(stX, stY, stW, 22, 8);
                ctx.fillStyle = isHigh ? 'rgba(16, 185, 129, 0.20)' : (isMid ? 'rgba(245, 158, 11, 0.20)' : 'rgba(148, 163, 184, 0.16)');
                ctx.fill();
                ctx.fillStyle = isHigh ? (isLight ? '#047857' : '#34d399') : (isMid ? (isLight ? '#b45309' : '#fbbf24') : fg2Color);
                ctx.textBaseline = 'middle';
                ctx.fillText(statusTxt, stX + 9, stY + 11, stW - 18);

                yCur += 62;
            });
        } else {
            const gap = 10;
            const colW = (innerW - gap) / 2;
            displayMetrics.forEach((m, idx) => {
                const col = idx % 2;
                const row = Math.floor(idx / 2);
                const tx = padX + col * (colW + gap);
                const ty = yCur + row * 76;
                drawRoundRect(tx, ty, colW, 66, 14);
                ctx.fillStyle = tileBg;
                ctx.fill();
                ctx.strokeStyle = bdrColor;
                ctx.lineWidth = 1;
                ctx.stroke();

                // Left accent indicator bar
                drawRoundRect(tx + 10, ty + 14, 3, 38, 1.5);
                ctx.fillStyle = accentColor;
                ctx.fill();

                ctx.fillStyle = fg2Color;
                ctx.font = '700 10px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
                ctx.textBaseline = 'top';
                ctx.fillText(String(m.label || '').toUpperCase(), tx + 21, ty + 13, colW - 30);

                ctx.fillStyle = fgColor;
                ctx.font = '900 15.5px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
                ctx.fillText(String(m.value || '—'), tx + 21, ty + 32, colW - 30);
            });
            yCur += Math.ceil(displayMetrics.length / 2) * 76;
        }
    }

    // Brand Footer Bar
    const footerY = H - 52;
    ctx.strokeStyle = bdrColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footerY);
    ctx.lineTo(W - padX, footerY);
    ctx.stroke();

    ctx.fillStyle = fg2Color;
    ctx.font = '700 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(`${userName} • FocusPulse`, padX, footerY + 14);

    ctx.textAlign = 'right';
    ctx.fillStyle = accentColor;
    ctx.font = '800 11px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    ctx.fillText('github.com/foc-it/FocusPulse', W - padX, footerY + 14);
    ctx.textAlign = 'left';

    ctx.restore();

    // Subtle crisp outer card border
    drawRoundRect(0.75, 0.75, W - 1.5, H - 1.5, 26);
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise(resolve => canvas.toBlob(b => resolve(b), 'image/png'));
    const safeTitle = String(p.title || 'focuspulse-card').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
    const fileName = `${safeTitle || 'focuspulse-card'}.png`;
    return { blob, dataUrl, fileName };
}

window.triggerDirectImageShare = async function() {
    try {
        const p = _activeSharePayload || {};
        const { blob, dataUrl, fileName } = await generateHighClarityShareCard(p, _activeShareType);

        if (window.AndroidBridge && typeof window.AndroidBridge.shareImageBase64 === 'function') {
            const ok = window.AndroidBridge.shareImageBase64(p.title || 'FocusPulse Card', dataUrl, fileName, p.text || '');
            if (ok) return;
        }

        if (blob) {
            const file = new File([blob], fileName, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({ title: p.title || 'FocusPulse', files: [file] });
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }
            try {
                if (navigator.clipboard && window.ClipboardItem) {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                }
            } catch (_) {}
        }

        if (navigator.share) {
            try {
                await navigator.share({ title: p.title || 'FocusPulse', text: p.text || '', url: p.url });
                return;
            } catch (err) {
                if (err && err.name === 'AbortError') return;
            }
        }

        await window.downloadShareCardImage();
    } catch (e) {
        if (typeof showNotification === 'function') {
            showNotification('Share Failed', 'Could not share card image.', 'error');
        }
    }
};

window.downloadShareCardImage = async function() {
    try {
        const p = _activeSharePayload || {};
        const { blob, dataUrl, fileName } = await generateHighClarityShareCard(p, _activeShareType);

        if (window.AndroidBridge && typeof window.AndroidBridge.saveImageBase64 === 'function') {
            const res = String(window.AndroidBridge.saveImageBase64(dataUrl, fileName) || '');
            if (res.startsWith('ok:')) {
                if (typeof showNotification === 'function') {
                    showNotification('Image Saved 📸', `Saved to ${res.slice(3)}`, 'success');
                }
                return;
            }
        }

        if (window.__TAURI__?.core?.invoke) {
            try {
                const res = await window.__TAURI__.core.invoke('save_share_image_png', { base64Data: dataUrl, fileName });
                if (res && res.success) {
                    if (typeof showNotification === 'function') {
                        showNotification('Image Saved 📸', res.message || `Saved ${fileName} to Downloads!`, 'success');
                    }
                    return;
                }
            } catch (_) {}
        }

        const url = blob ? URL.createObjectURL(blob) : dataUrl;
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (blob) setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (typeof showNotification === 'function') {
            showNotification('Image Saved 📸', `Saved ${fileName} with FocusPulse HD branding!`, 'success');
        }
    } catch (e) {
        window.copyCurrentShareText();
    }
};

// Interactive Flow Arc Story Modal Viewer (6 Pages; Page 6 = Complete All-Stats Card)
let _flowArcModalIdx = 0;
const FLOW_ARC_TOTAL_SLIDES = 6;

if (typeof window.openFlowArcModal !== 'function') {
    window.openFlowArcModal = function(startIdx = 0) {
        const modal = document.getElementById('fp-flowarc-modal');
        if (!modal) return;
        _flowArcModalIdx = ((startIdx % FLOW_ARC_TOTAL_SLIDES) + FLOW_ARC_TOTAL_SLIDES) % FLOW_ARC_TOTAL_SLIDES;
        modal.classList.remove('hidden');
        renderFlowArcModalSlide();
    };
}

if (typeof window.closeFlowArcModal !== 'function') {
    window.closeFlowArcModal = function() {
        const modal = document.getElementById('fp-flowarc-modal');
        if (modal) modal.classList.add('hidden');
    };
}

window.stepFlowArcModalSlide = function(delta) {
    _flowArcModalIdx = (_flowArcModalIdx + delta + FLOW_ARC_TOTAL_SLIDES) % FLOW_ARC_TOTAL_SLIDES;
    renderFlowArcModalSlide();
};

function renderFlowArcModalSlide() {
    const box = document.getElementById('fp-flowarc-modal-body');
    if (!box) return;
    const d = buildFlowArcSlideData();

    const slidesHtml = [
        `
            <div class="flex flex-col items-center gap-1.5">
                <div class="fp-flowarc-emblem-badge w-11 h-11 rounded-2xl" style="color:var(--v-fg);">
                    <svg aria-hidden="true" width="28" height="28" class="w-7 h-7"><use href="#fp-flowarc-icon"></use></svg>
                </div>
                <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-0.5 rounded-full inline-block">01 • 2026 Flow Arc</span>
            </div>
            <h2 class="text-xl sm:text-2xl font-black tracking-tight leading-snug">Hey ${escapeHtml(d.userName.split(' ')[0])}, here is your Flow Arc!</h2>
            <div class="flex flex-col items-center gap-1">
                <div class="relative flex items-center justify-center">
                    <svg width="156" height="86" viewBox="0 0 120 68" aria-hidden="true">
                        <defs>
                            <linearGradient id="fpModalArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                                <stop offset="0%" stop-color="#06b6d4"/>
                                <stop offset="45%" style="stop-color:var(--v-accent,#6366f1)"/>
                                <stop offset="80%" stop-color="#a855f7"/>
                                <stop offset="100%" stop-color="#ec4899"/>
                            </linearGradient>
                        </defs>
                        <!-- Precision outer tick track -->
                        <path d="M 10 58 A 50 50 0 0 1 110 58" fill="none" stroke="currentColor" stroke-opacity="0.16" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round"/>
                        <!-- Primary gauge track & animated prism arc -->
                        <path d="M 20 58 A 40 40 0 0 1 100 58" fill="none" class="fp-flowarc-arc-track" stroke-width="8" stroke-linecap="round"/>
                        <path d="M 20 58 A 40 40 0 0 1 100 58" fill="none" stroke="url(#fpModalArcGrad)" stroke-width="8" stroke-linecap="round" class="fp-arc-gauge-path" style="--arc-offset:${d.arcDashOffset}; stroke-dashoffset:${d.arcDashOffset}; filter:drop-shadow(0 0 6px rgba(var(--v-accent-rgb, 95, 91, 246), 0.55));"/>
                        <!-- Centered apex score inside orbital gauge -->
                        <text x="60" y="51" text-anchor="middle" fill="currentColor" font-size="16" font-weight="900" font-family="ui-sans-serif, system-ui, sans-serif">${d.momentumScore}%</text>
                        <text x="60" y="62" text-anchor="middle" fill="currentColor" fill-opacity="0.62" font-size="6.5" font-weight="800" letter-spacing="1.2">MOMENTUM</text>
                    </svg>
                </div>
            </div>
            <div class="grid grid-cols-2 gap-3 text-left">
                <div class="fp-flowarc-tile p-3.5 rounded-2xl min-w-0">
                    <p class="text-[10px] uppercase font-bold fp-flowarc-muted truncate">Focus Logged</p>
                    <p class="text-2xl font-black fp-flowarc-accent-text mt-0.5 truncate">${escapeHtml(d.focusStr)}</p>
                </div>
                <div class="fp-flowarc-tile p-3.5 rounded-2xl min-w-0">
                    <p class="text-[10px] uppercase font-bold fp-flowarc-muted truncate">Tasks Done</p>
                    <p class="text-2xl font-black text-emerald-500 mt-0.5 truncate">${d.doneTasks}/${d.totalTasks}</p>
                </div>
            </div>
        `,
        `
            <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block">02 • Streaks &amp; Habits</span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight">🔥 ${d.curStreak}d Active • ${d.bestStreak}d Best</h2>
            <p class="text-xs fp-flowarc-muted leading-relaxed">Maintaining <strong>${d.allHabits.length}</strong> recurring habit chains at <strong>${d.calcMonthly.habitRate}%</strong> monthly completion rate.</p>
            <div class="grid grid-cols-2 gap-2.5 text-left">
                <div class="fp-flowarc-tile p-3 rounded-2xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habits Tracked</p><p class="text-lg font-black">${d.allHabits.length}</p></div>
                <div class="fp-flowarc-tile p-3 rounded-2xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habit Rate</p><p class="text-lg font-black text-emerald-500">${d.calcMonthly.habitRate}%</p></div>
            </div>
        `,
        `
            <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block">03 • Deep Focus Precision</span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight fp-flowarc-accent-text">⏱️ ${escapeHtml(d.focusStr)}</h2>
            <p class="text-xs fp-flowarc-muted leading-relaxed">Pomodoro sessions logged: <strong>${Math.max(1, d.sessionsDone)}</strong> • Rhythm Persona: <strong>${escapeHtml(d.persona)}</strong>.</p>
            <div class="flex justify-center pt-1"><div class="fp-pulse-bars"><span></span><span></span><span></span><span></span><span></span></div></div>
        `,
        `
            <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block">04 • Task Mastery</span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight text-emerald-500">✅ ${d.calcAllTime.taskOnTimeRate}% On-Time</h2>
            <p class="text-xs fp-flowarc-muted leading-relaxed">Created <strong>${d.calcAllTime.totalPeriodTasks}</strong> tasks and completed <strong>${d.calcAllTime.completedCount}</strong> overall.</p>
            <div class="grid grid-cols-2 gap-2.5 text-left">
                <div class="fp-flowarc-tile p-3 rounded-2xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Tasks Created</p><p class="text-lg font-black">${d.calcAllTime.totalPeriodTasks}</p></div>
                <div class="fp-flowarc-tile p-3 rounded-2xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">On-Time Rate</p><p class="text-lg font-black text-emerald-500">${d.calcAllTime.taskOnTimeRate}%</p></div>
            </div>
        `,
        `
            <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block">05 • Hydration &amp; Persona</span>
            <h2 class="text-2xl sm:text-3xl font-black tracking-tight fp-flowarc-persona-text leading-tight">${escapeHtml(d.persona)}</h2>
            <p class="text-xs fp-flowarc-muted leading-relaxed">Hydration today: <strong>${d.waterMl}ml / ${d.waterGoal}ml (${d.waterPct}%)</strong>.</p>
            <div class="w-full h-2.5 rounded-full bg-black/15 dark:bg-white/10 overflow-hidden"><div class="h-full rounded-full" style="width:${d.waterPct}%;background:var(--v-accent);"></div></div>
        `,
        `
            <span class="fp-flowarc-chip text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full inline-block">06 • All Stats in One Page</span>
            <h2 class="text-lg sm:text-xl font-black tracking-tight leading-snug">${escapeHtml(d.userName)} • ${escapeHtml(d.persona)}</h2>
            <div class="grid grid-cols-2 gap-2 text-left">
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Current Streak</p><p class="text-xs font-black">🔥 ${d.curStreak}d</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Best Streak</p><p class="text-xs font-black">🏆 ${d.bestStreak}d</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habits Tracked</p><p class="text-xs font-black">${d.calcAllTime.numHabits} habits</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habit Rate</p><p class="text-xs font-black">${d.calcAllTime.habitRate}%</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Tasks Created</p><p class="text-xs font-black">${d.calcAllTime.totalPeriodTasks}</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Task Rate</p><p class="text-xs font-black">${d.calcAllTime.taskOnTimeRate}%</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Focus Time</p><p class="text-xs font-black">${escapeHtml(d.focusStr)}</p></div>
                <div class="fp-flowarc-tile p-2.5 rounded-xl"><p class="text-[9px] uppercase font-bold fp-flowarc-muted">Hydration</p><p class="text-xs font-black">${d.waterMl}ml</p></div>
            </div>
        `
    ];

    box.innerHTML = `
        <div class="flex items-center justify-between gap-2">
            <div class="grid grid-cols-6 gap-1 flex-1">
                ${Array.from({ length: FLOW_ARC_TOTAL_SLIDES }, (_, i) => `<div data-fp-click="openFlowArcModal" data-fp-arg0="${i}" data-fp-argtypes="num" class="fp-flowarc-bar-seg"><div class="fp-flowarc-bar-fill" style="width:${i <= _flowArcModalIdx ? '100%' : '0%'}"></div></div>`).join('')}
            </div>
            <button type="button" data-fp-click="closeFlowArcModal" class="fp-flowarc-ctrl-btn w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0" aria-label="Close Flow Arc">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
        <div class="space-y-3.5 py-1.5 min-w-0">
            ${slidesHtml[_flowArcModalIdx]}
        </div>
        <div class="flex items-center justify-between gap-2 pt-3 border-t flex-wrap" style="border-color:var(--v-bdr);">
            <button type="button" data-fp-click="stepFlowArcModalSlide" data-fp-arg0="-1" data-fp-argtypes="num" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold shrink-0">← Prev</button>
            <button type="button" data-fp-click="closeFlowArcModal" data-fp-then="openShareModal" data-fp-then-arg0="flowarc" data-fp-then-arg1="${_flowArcModalIdx}" data-fp-then-argtypes="str,num" class="v-accent-btn px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md shrink-0">
                <i class="fa-solid fa-share-nodes"></i> <span>Share Page ${_flowArcModalIdx + 1}/${FLOW_ARC_TOTAL_SLIDES}</span>
            </button>
            <button type="button" data-fp-click="stepFlowArcModalSlide" data-fp-arg0="1" data-fp-argtypes="num" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold shrink-0">Next →</button>
        </div>
    `;
}

// Instant 1-Tap Helpers Across Tasks, Hydration, Pomodoro & Zenith AI
window.quickAddInstantTask = function() {
    const input = document.getElementById('quick-task-instant-input');
    const title = (input ? input.value : '').trim();
    if (!title) {
        if (input) input.focus();
        return;
    }
    if (!window.appState) return;
    if (!Array.isArray(window.appState.tasks)) window.appState.tasks = [];
    const catEl = document.getElementById('quick-task-instant-cat');
    const chosenCat = (catEl && catEl.value && catEl.value !== 'Not Selected')
        ? catEl.value
        : (window.appState.lastUsedTaskCategory || 'General');
    window.rememberLastUsedTaskCategory(chosenCat);
    const assignedCourse = (chosenCat === 'Studies')
        ? ((typeof currentTaskCourseFilter !== 'undefined' && currentTaskCourseFilter && currentTaskCourseFilter !== 'all')
            ? currentTaskCourseFilter
            : ((window.appState.courses && window.appState.courses[0]) ? window.appState.courses[0].name : ''))
        : '';
    const createdQuickTask = {
        id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        title,
        category: chosenCat,
        subcategory: 'General',
        course: assignedCourse,
        dueDate: '',
        isQuickAdd: true,
        dailyReminderHour: 14,
        description: '',
        completed: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
    };
    window.appState.tasks.unshift(createdQuickTask);
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('task_upsert', createdQuickTask.id, null, JSON.parse(JSON.stringify(createdQuickTask)));
    }
    if (input) input.value = '';
    if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
    if (typeof saveState === 'function') saveState(true);
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof showNotification === 'function') {
        showNotification('Quick Task Added', `Queued "${title}" (${chosenCat}) — no due date, reminds daily at 2:00 PM.`, 'success');
    }
};

window.logCustomWaterMl = function(mlAmount) {
    const ml = Math.max(50, parseInt(mlAmount, 10) || 250);
    if (!window.appState) return;
    const goal = Number(window.appState.dailyWaterGoalMl || 2500);
    const total = (typeof window.recordHydrationIntakeEntry === 'function')
        ? window.recordHydrationIntakeEntry(ml, 'quick_preset')
        : (Number(window.appState.waterIntakeMl || 0) + ml);
    if (typeof window.fpMarkWaterActivityNow === 'function') {
        window.fpMarkWaterActivityNow();
    }
    if (typeof window.playUiSound === 'function') window.playUiSound('droplet');
    if (typeof saveState === 'function') saveState(false, false, 2000);
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof showBottomInfoSnackbar === 'function') {
        const goalNote = total >= goal ? ' • Daily Goal Reached!' : '';
        showBottomInfoSnackbar(`Added +${ml}ml (${total}/${goal} ml)${goalNote}`, 5000);
    } else if (typeof showNotification === 'function') {
        const goalNote = total >= goal ? ' • Daily Goal Reached! 🎉' : '';
        showNotification('Hydration Logged 💧', `+${ml} ml added (${total} / ${goal} ml${goalNote})`, 'water');
    }
};

window.completeWaterIntakeGoal = function() {
    if (!window.appState) return;
    const goal = Math.max(250, Number(window.appState.dailyWaterGoalMl || 2500));
    const prev = Math.max(0, Number(window.appState.waterIntakeMl) || 0);
    const needed = Math.max(0, goal - prev);
    if (needed === 0) {
        if (typeof showBottomInfoSnackbar === 'function') {
            showBottomInfoSnackbar(`Hydration already complete (${prev}/${goal} ml)`, 4000);
        } else if (typeof showNotification === 'function') {
            showNotification('Hydration Goal Complete 💧', `Daily target already reached (${prev} / ${goal} ml).`, 'water');
        }
        return;
    }
    const total = (typeof window.recordHydrationIntakeEntry === 'function')
        ? window.recordHydrationIntakeEntry(needed, 'complete_goal')
        : (prev + needed);
    if (typeof window.fpMarkWaterActivityNow === 'function') {
        window.fpMarkWaterActivityNow();
    }
    if (typeof window.playUiSound === 'function') window.playUiSound('success');
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity(`Completed Water Goal (+${needed}ml)`, 2000);
    }
    if (typeof saveState === 'function') saveState(false, false, 2000);
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof showBottomInfoSnackbar === 'function') {
        showBottomInfoSnackbar(`Added +${needed}ml (${total}/${goal} ml) • Daily Goal Completed!`, 5000);
    } else if (typeof showNotification === 'function') {
        showNotification('Hydration Goal Completed 💧', `Added +${needed} ml to reach ${total} / ${goal} ml.`, 'water');
    }
};

window.setPomoQuickMinutes = function(mins) {
    const val = Math.max(1, parseInt(mins, 10) || 25);
    if (!window.appState) return;
    const mode = (window.appState.timer && window.appState.timer.mode) || 'pomodoro';
    if (!window.appState.timerSettings) window.appState.timerSettings = { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
    window.appState.timerSettings[mode] = val;
    if (!window.appState.timer.isRunning) {
        window.appState.timer.secondsLeft = val * 60;
        window.appState.timer.timeLeft = val * 60;
        const disp = document.getElementById('timer-display');
        if (disp) disp.innerText = `${String(val).padStart(2, '0')}:00`;
    }
    if (typeof window.syncWakeSliderToMode === 'function') window.syncWakeSliderToMode(mode, true);
    if (typeof saveState === 'function') saveState(true);
    if (typeof showNotification === 'function') {
        showNotification('Duration Set', `${mode === 'pomodoro' ? 'Focus' : (mode === 'short' ? 'Short break' : 'Long break')} updated to ${val} min.`, 'info');
    }
};

window.resetAiChatView = function() {
    const hist = document.getElementById('ai-chat-history');
    if (hist) {
        hist.innerHTML = `
            <div class="flex gap-2.5 section-entering">
                <div class="fp-accent-icon-badge w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"><i class="fa-solid fa-robot text-xs"></i></div>
                <div class="bg-white/70 dark:bg-white/10 border border-white/60 dark:border-white/10 p-3.5 rounded-2xl rounded-tl-none text-slate-900 dark:text-white font-semibold leading-relaxed shadow-sm">
                    👋 Fresh session ready! Ask me to plan your day, manage courses/habits, or tap any prompt below.
                </div>
            </div>
        `;
    }
    if (typeof showNotification === 'function') {
        showNotification('AI Chat Cleared', 'Started a fresh Zenith AI session.', 'info');
    }
};

// ==============================================================================
// POMODORO MINI PLAYER ENGINE (Floating HUD + Tauri Desktop Always-on-Top Window)
// ==============================================================================
function getMiniPlayerSnapshot() {
    const st = window.appState || {};
    const t = st.timer || {};
    const settings = st.timerSettings || { pomodoro: 25, short: 5, long: 15 };
    const mode = t.mode || 'pomodoro';
    const secs = Math.max(0, Number(t.secondsLeft) || 0);
    const totalSecs = Math.max(1, (Number(settings[mode]) || 25) * 60);
    const pct = Math.min(100, Math.max(0, Math.round(((totalSecs - secs) / totalSecs) * 100)));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    const modeLabel = mode === 'pomodoro' ? 'Deep Focus' : (mode === 'short' ? 'Short Break' : 'Long Break');
    return {
        formatted: `${mm}:${ss}`,
        mode,
        modeLabel,
        isRunning: Boolean(t.isRunning),
        pct
    };
}

function bindMiniPlayerHudDrag() {
    const hud = document.getElementById('fp-pomo-miniplayer');
    const handle = document.getElementById('fp-mini-drag-handle');
    if (!hud || !handle || hud.dataset.dragBound === '1') return;
    hud.dataset.dragBound = '1';
    let dragging = false, startX = 0, startY = 0, origLeft = 0, origTop = 0;

    handle.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest('button')) return;
        dragging = true;
        const r = hud.getBoundingClientRect();
        hud.style.left = `${r.left}px`;
        hud.style.top = `${r.top}px`;
        hud.style.right = 'auto';
        hud.style.bottom = 'auto';
        origLeft = r.left;
        origTop = r.top;
        startX = e.clientX;
        startY = e.clientY;
        try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    handle.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const maxLeft = Math.max(8, window.innerWidth - hud.offsetWidth - 8);
        const maxTop = Math.max(8, window.innerHeight - hud.offsetHeight - 8);
        hud.style.left = `${Math.max(8, Math.min(maxLeft, origLeft + (e.clientX - startX)))}px`;
        hud.style.top = `${Math.max(8, Math.min(maxTop, origTop + (e.clientY - startY)))}px`;
    });
    const end = () => { dragging = false; };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
}

window.syncPomodoroMiniPlayer = function() {
    const snap = getMiniPlayerSnapshot();
    const digits = document.getElementById('fp-mini-timer-digits');
    const lbl = document.getElementById('fp-mini-mode-label');
    const bar = document.getElementById('fp-mini-progress-bar');
    const miniBtn = document.getElementById('pomo-mini-player-btn');
    if (miniBtn && window.AndroidBridge?.isAndroidNative?.()) {
        miniBtn.classList.add('hidden');
    }
    const dot = document.getElementById('fp-mini-status-dot');
    const icon = document.getElementById('fp-mini-play-icon');
    if (digits) digits.innerText = snap.formatted;
    if (lbl) lbl.innerText = snap.modeLabel;
    if (bar) bar.style.width = `${snap.pct}%`;
    if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${snap.isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`;
    if (icon) icon.className = `fa-solid ${snap.isRunning ? 'fa-pause' : 'fa-play'}`;

    const isTauriDesktop = Boolean((window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke) && !window.AndroidBridge?.isAndroidNative?.());
    const popBtn = document.getElementById('fp-mini-popout-btn');
    if (popBtn) popBtn.classList.toggle('hidden', !isTauriDesktop);

    if (isTauriDesktop) {
        try { localStorage.setItem('fp_main_alive_ts', String(Date.now())); } catch (e) {}
        try {
            localStorage.setItem('fp_pomo_mini_snap', JSON.stringify({
                ...snap,
                targetEndTimeMs: (window.appState?.timer?.targetEndTimeMs) || null,
                secondsLeft: Number(window.appState?.timer?.secondsLeft || 0),
                ts: Date.now()
            }));
        } catch (e) {}
        const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
        const payloadForNative = {
            ...snap,
            targetEndTimeMs: (window.appState?.timer?.isRunning && window.appState?.timer?.targetEndTimeMs)
                ? Number(window.appState.timer.targetEndTimeMs)
                : 0
        };
        invokeFn('sync_pomo_mini_state', { stateJson: JSON.stringify(payloadForNative) }).catch(() => {});
    }
};

window.openPomodoroMiniPlayer = function(toggleIfOpen = false) {
    // Android uses native notification shade controls — Mini Player is desktop out-of-window only
    if (window.AndroidBridge?.isAndroidNative?.()) {
        return;
    }
    const hud = document.getElementById('fp-pomo-miniplayer');
    if (hud) hud.classList.add('hidden');

    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    if (invokeFn) {
        window.openDesktopExeMiniWindow(true);
        return;
    }
    // Web fallback: open standalone out-of-window floating popup window (never inside app)
    try {
        const w = window.open('index.html?mini=1', 'FocusPulseMiniPlayer', 'width=308,height=136,resizable=no,menubar=no,toolbar=no,location=no,status=no');
        if (w) w.focus();
    } catch (e) {}
    if (typeof window.playUiSound === 'function') window.playUiSound('pop');
};

window.closePomodoroMiniPlayer = function() {
    const hud = document.getElementById('fp-pomo-miniplayer');
    if (hud) hud.classList.add('hidden');
};

window.expandFromMiniPlayer = function() {
    window.closePomodoroMiniPlayer();
    if (typeof openPomodoroView === 'function') openPomodoroView();
};

window.openDesktopExeMiniWindow = function(bottomRight = true) {
    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    if (!invokeFn) return;
    invokeFn('open_pomo_mini_window', { bottomRight })
        .then(() => {
            window.closePomodoroMiniPlayer();
            setTimeout(() => window.syncPomodoroMiniPlayer(), 280);
        })
        .catch(() => {});
};

// Dedicated Frameless Mini Player Window Controller (?mini=1)
// Fully independent draggable desktop mini-player with shared state even if FocusPulse main window is hidden or closed
window.initExeMiniPlayerWindow = function() {
    const shell = document.getElementById('fp-exe-mini-shell');
    const startupOv = document.getElementById('fp-startup-overlay');
    const obShell = document.getElementById('fp-onboarding-shell');
    if (startupOv) startupOv.classList.add('hidden');
    if (obShell) obShell.classList.add('hidden');
    Array.from(document.body.children).forEach(el => {
        if (el.id !== 'fp-exe-mini-shell' && el.tagName !== 'SCRIPT') {
            el.style.display = 'none';
        }
    });
    if (shell) shell.classList.remove('hidden');

    let _miniHandlingCompletion = false;
    const handleMiniFallbackCompletion = () => {
        if (_miniHandlingCompletion) return;
        _miniHandlingCompletion = true;
        try {
            const aliveTs = Number(localStorage.getItem('fp_main_alive_ts') || 0);
            const mainAlive = (Date.now() - aliveTs) < 2500;
            if (mainAlive) return;
            const raw = localStorage.getItem('focuspulse_launch_state');
            if (!raw) return;
            const st = JSON.parse(raw);
            if (!st || !st.timer || !st.timer.isRunning || !st.timer.targetEndTimeMs) return;
            if (st.timer.targetEndTimeMs > Date.now()) return;
            if ((Date.now() - Number(st.timer.targetEndTimeMs || 0)) > (2 * 60 * 60 * 1000)) {
                const settings = st.timerSettings || { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
                st.timer.isRunning = false;
                st.timer.mode = 'pomodoro';
                st.timer.secondsLeft = (settings.pomodoro || 25) * 60;
                st.timer.targetEndTimeMs = null;
                st.timer.lastTickTimestampMs = null;
                localStorage.setItem('focuspulse_launch_state', JSON.stringify(st));
                return;
            }

            const settings = st.timerSettings || { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
            const finishedMode = st.timer.mode || 'pomodoro';
            const finishedMins = Number(settings[finishedMode] || 25);

            if (finishedMode === 'pomodoro') {
                const d = new Date();
                const todayKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                st.focusMinutesLogged = (Number(st.focusMinutesLogged) || 0) + finishedMins;
                if (!st.focusLogsByDate || typeof st.focusLogsByDate !== 'object') st.focusLogsByDate = {};
                if (!st.focusSessionsByDate || typeof st.focusSessionsByDate !== 'object') st.focusSessionsByDate = {};
                st.focusSessionsByDate[todayKey] = (Number(st.focusSessionsByDate[todayKey]) || 0) + 1;
                st.focusLogsByDate[todayKey] = (Number(st.focusLogsByDate[todayKey]) || 0) + finishedMins;
                if (!Array.isArray(st.pomodoroSessionLogs)) st.pomodoroSessionLogs = [];
                st.pomodoroSessionLogs.push({ ts: Date.now(), hour: d.getHours(), minutes: finishedMins, dateKey: todayKey });
            }

            st.timer.isRunning = false;
            st.timer.targetEndTimeMs = null;
            if (finishedMode === 'pomodoro') {
                if ((st.timer.sessionCount || 1) < (settings.sessionsTotal || 4)) {
                    st.timer.sessionCount = (st.timer.sessionCount || 1) + 1;
                    st.timer.mode = 'short';
                    st.timer.secondsLeft = (settings.short || 5) * 60;
                } else {
                    st.timer.sessionCount = 1;
                    st.timer.mode = 'long';
                    st.timer.secondsLeft = (settings.long || 15) * 60;
                }
            } else {
                st.timer.mode = 'pomodoro';
                st.timer.secondsLeft = (settings.pomodoro || 25) * 60;
            }
            st.updatedAt = Date.now();
            localStorage.setItem('focuspulse_launch_state', JSON.stringify(st));

            if (st.soundEnabled !== false && typeof window.playTimerAlarmSequence === 'function') {
                window.playTimerAlarmSequence(finishedMode);
            }
            const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
            if (invokeFn && st.notificationsEnabled !== false) {
                invokeFn('send_native_notification', {
                    title: finishedMode === 'pomodoro' ? "Pomodoro Time's Up! 🎉" : "Break Finished! ⚡",
                    body: finishedMode === 'pomodoro'
                        ? "Great deep focus session! Your timer finished — time to recharge and hydrate."
                        : "Break time is up! Ready for your next Deep Focus block?"
                }).catch(() => {});
            }
        } catch (e) {
        } finally {
            _miniHandlingCompletion = false;
        }
    };

    const computeLocalSnap = () => {
        try {
            const rawState = localStorage.getItem('focuspulse_launch_state');
            if (rawState) {
                const st = JSON.parse(rawState);
                if (st && st.timer) {
                    const t = st.timer;
                    const settings = st.timerSettings || { pomodoro: 25, short: 5, long: 15 };
                    const mode = t.mode || 'pomodoro';
                    let secs = Math.max(0, Number(t.secondsLeft) || 0);
                    if (t.isRunning && t.targetEndTimeMs) {
                        const rem = t.targetEndTimeMs - Date.now();
                        secs = Math.max(0, Math.ceil(rem / 1000));
                        if (rem <= 0) handleMiniFallbackCompletion();
                    }
                    const totalSecs = Math.max(1, (Number(settings[mode]) || 25) * 60);
                    const pct = Math.min(100, Math.max(0, Math.round(((totalSecs - secs) / totalSecs) * 100)));
                    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
                    const ss = String(secs % 60).padStart(2, '0');
                    const modeLabel = mode === 'pomodoro' ? 'Deep Focus' : (mode === 'short' ? 'Short Break' : 'Long Break');
                    return { formatted: `${mm}:${ss}`, mode, modeLabel, isRunning: Boolean(t.isRunning), pct };
                }
            }
        } catch (e) {}
        return getMiniPlayerSnapshot();
    };

    const applyMiniSnap = (snap) => {
        if (!snap) return;
        const d = document.getElementById('fp-exe-mini-digits');
        const m = document.getElementById('fp-exe-mini-mode');
        const p = document.getElementById('fp-exe-mini-progress');
        const dot = document.getElementById('fp-exe-mini-dot');
        const icon = document.getElementById('fp-exe-mini-play-icon');
        if (d) d.innerText = snap.formatted || '25:00';
        if (m) m.innerText = snap.modeLabel || 'Deep Focus';
        if (p) p.style.width = `${snap.pct || 0}%`;
        if (dot) dot.className = `w-2 h-2 rounded-full shrink-0 ${snap.isRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`;
        if (icon) icon.className = `fa-solid ${snap.isRunning ? 'fa-pause' : 'fa-play'}`;
    };
    applyMiniSnap(computeLocalSnap());

    setInterval(() => {
        applyMiniSnap(computeLocalSnap());
    }, 500);

    window.addEventListener('storage', (evt) => {
        if (evt.key === 'focuspulse_launch_state' || evt.key === 'fp_pomo_mini_snap') {
            applyMiniSnap(computeLocalSnap());
        }
    });

    if (window.__TAURI__?.event?.listen) {
        window.__TAURI__.event.listen('fp-pomo-mini-sync', (evt) => {
            try {
                const payload = typeof evt.payload === 'string' ? JSON.parse(evt.payload) : evt.payload;
                applyMiniSnap(payload);
            } catch (e) {}
        }).catch(() => {});
    }
};

window.miniSendAction = function(action) {
    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    const aliveTs = Number(localStorage.getItem('fp_main_alive_ts') || 0);
    const mainAlive = (Date.now() - aliveTs) < 2500;
    if (invokeFn && mainAlive) {
        invokeFn('mini_pomo_action', { action }).catch(() => {});
        return;
    }
    // Independent fallback when main FocusPulse tab/window is closed: mutate shared state directly
    try {
        const raw = localStorage.getItem('focuspulse_launch_state');
        if (!raw) return;
        const st = JSON.parse(raw);
        if (!st || !st.timer) return;
        const settings = st.timerSettings || { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
        if (action === 'toggle') {
            if (st.timer.isRunning) {
                const remMs = (st.timer.targetEndTimeMs || Date.now()) - Date.now();
                st.timer.secondsLeft = Math.max(0, Math.ceil(remMs / 1000));
                st.timer.isRunning = false;
                st.timer.targetEndTimeMs = null;
            } else {
                const secs = Math.max(0, Number(st.timer.secondsLeft) || 0);
                st.timer.isRunning = true;
                st.timer.targetEndTimeMs = Date.now() + secs * 1000;
            }
        } else if (action === 'skip') {
            st.timer.isRunning = false;
            st.timer.targetEndTimeMs = null;
            if (st.timer.mode === 'pomodoro') {
                if ((st.timer.sessionCount || 1) < (settings.sessionsTotal || 4)) {
                    st.timer.sessionCount = (st.timer.sessionCount || 1) + 1;
                    st.timer.mode = 'short';
                    st.timer.secondsLeft = (settings.short || 5) * 60;
                } else {
                    st.timer.sessionCount = 1;
                    st.timer.mode = 'long';
                    st.timer.secondsLeft = (settings.long || 15) * 60;
                }
            } else {
                st.timer.mode = 'pomodoro';
                st.timer.secondsLeft = (settings.pomodoro || 25) * 60;
            }
        }
        st.updatedAt = Date.now();
        localStorage.setItem('focuspulse_launch_state', JSON.stringify(st));
        if (invokeFn) {
            const secs = Math.max(0, Number(st.timer.secondsLeft) || 0);
            const total = Math.max(1, (settings[st.timer.mode] || 25) * 60);
            const mm = String(Math.floor(secs / 60)).padStart(2, '0');
            const ss = String(secs % 60).padStart(2, '0');
            invokeFn('sync_pomo_mini_state', {
                stateJson: JSON.stringify({
                    formatted: `${mm}:${ss}`,
                    mode: st.timer.mode,
                    modeLabel: st.timer.mode === 'pomodoro' ? 'Deep Focus' : (st.timer.mode === 'short' ? 'Short Break' : 'Long Break'),
                    isRunning: Boolean(st.timer.isRunning),
                    pct: Math.min(100, Math.max(0, Math.round(((total - secs) / total) * 100)))
                })
            }).catch(() => {});
        }
    } catch (e) {}
};

window.miniExpandToMainApp = function() {
    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    if (invokeFn) {
        invokeFn('focus_main_window_from_mini', { openPomodoro: true }).catch(() => {});
        invokeFn('close_pomo_mini_window').catch(() => {});
    }
};

window.miniCloseWindow = function() {
    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    if (invokeFn) invokeFn('close_pomo_mini_window').catch(() => {});
};

if (typeof window !== 'undefined' && (!window.location || !window.location.search.includes('mini=1'))) {
    if (window.__TAURI__?.event?.listen) {
        window.__TAURI__.event.listen('fp-pomo-mini-action', (evt) => {
            if (evt.payload === 'toggle' && typeof toggleTimer === 'function') toggleTimer();
            if (evt.payload === 'skip' && typeof skipToNextInterval === 'function') skipToNextInterval();
        }).catch(() => {});
        window.__TAURI__.event.listen('fp-open-pomodoro-view', () => {
            if (typeof openPomodoroView === 'function') openPomodoroView();
        }).catch(() => {});
    }
}

let _fpConfirmResolver = null;
window.fpConfirmDialog = function({
    title = 'Confirm Action',
    message = '',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    hideCancel = false,
    onConfirm = null
} = {}) {
    const modal = document.getElementById('fp-ui-confirm-modal');
    const titleEl = document.getElementById('fp-confirm-title');
    const msgEl = document.getElementById('fp-confirm-message');
    const okBtn = document.getElementById('fp-confirm-ok-btn');
    const cancelBtn = document.getElementById('fp-confirm-cancel-btn');
    const iconWrap = document.getElementById('fp-confirm-icon-wrap');
    const iconEl = document.getElementById('fp-confirm-icon');

    if (!modal || !okBtn) {
        if (typeof onConfirm === 'function') onConfirm();
        return Promise.resolve(true);
    }

    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    if (cancelBtn) {
        cancelBtn.textContent = cancelLabel;
        cancelBtn.classList.toggle('hidden', Boolean(hideCancel));
    }
    okBtn.textContent = confirmLabel;

    if (tone === 'warning') {
        if (iconWrap) iconWrap.className = 'w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-lg shadow-inner bg-amber-500/15 text-amber-500 border border-amber-500/30';
        if (iconEl) iconEl.className = 'fa-solid fa-shield-halved';
        okBtn.className = 'flex-1 py-2.5 px-4 rounded-xl font-extrabold shadow-md transition text-white bg-amber-500 hover:bg-amber-600';
    } else if (tone === 'info') {
        if (iconWrap) iconWrap.className = 'w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-lg shadow-inner bg-indigo-500/15 text-indigo-500 border border-indigo-500/30';
        if (iconEl) iconEl.className = 'fa-solid fa-circle-info';
        okBtn.className = 'v-accent-btn flex-1 py-2.5 px-4 rounded-xl font-extrabold shadow-md transition';
    } else {
        if (iconWrap) iconWrap.className = 'w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-lg shadow-inner bg-rose-500/15 text-rose-500 border border-rose-500/30';
        if (iconEl) iconEl.className = 'fa-solid fa-trash-can';
        okBtn.className = 'flex-1 py-2.5 px-4 rounded-xl font-extrabold shadow-md transition text-white bg-rose-500 hover:bg-rose-600';
    }

    modal.style.position = 'fixed';
    modal.style.inset = '0';
    modal.style.zIndex = '1350';
    modal.style.display = 'flex';
    modal.classList.remove('hidden');
    return new Promise((resolve) => {
        _fpConfirmResolver = (confirmed) => {
            if (confirmed && typeof onConfirm === 'function') {
                onConfirm();
            }
            resolve(confirmed);
        };
    });
};

    window.closeFpConfirmDialog = function(confirmed = false) {
    const modal = document.getElementById('fp-ui-confirm-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
    const fn = _fpConfirmResolver;
    _fpConfirmResolver = null;
    if (typeof fn === 'function') fn(Boolean(confirmed));
};

// =========================================================================
// HORIZONTAL SLIDERS, TASK SCROLL-DOWN TRIANGLE & TOPBAR RESPONSIVE PRIORITY
// =========================================================================
window.scrollHorizontalStrip = function(stripId, dir) {
    const el = document.getElementById(stripId);
    if (!el) return;
    const step = Math.max(160, Math.round(el.clientWidth * 0.62));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
};

window.updateHorizontalSliderControls = function(stripId, prevId, nextId) {
    const el = document.getElementById(stripId);
    const prevBtn = document.getElementById(prevId);
    const nextBtn = document.getElementById(nextId);
    if (!el) return;
    const overflow = el.scrollWidth > el.clientWidth + 6;
    const canPrev = overflow && el.scrollLeft > 4;
    const canNext = overflow && (el.scrollLeft + el.clientWidth) < (el.scrollWidth - 4);
    el.classList.toggle('fp-fade-left', canPrev && !canNext);
    el.classList.toggle('fp-fade-right', !canPrev && canNext);
    el.classList.toggle('fp-fade-both', canPrev && canNext);
    if (prevBtn) prevBtn.classList.toggle('hidden', !canPrev);
    if (nextBtn) nextBtn.classList.toggle('hidden', !canNext);
};

window.scrollTaskListOneRowDown = function() {
    const listEl = document.getElementById('task-list-container');
    if (!listEl) return;
    const firstRow = listEl.firstElementChild;
    const step = firstRow ? (firstRow.offsetHeight + 8) : 56;
    listEl.scrollBy({ top: step, behavior: 'smooth' });
    setTimeout(() => {
        if (typeof updateTaskListScrollDownIndicator === 'function') updateTaskListScrollDownIndicator();
    }, 260);
};

window.updateTaskListScrollDownIndicator = function() {
    const listEl = document.getElementById('task-list-container');
    const btnEl = document.getElementById('task-list-scroll-down-btn');
    if (!listEl || !btnEl) return;
    const hasMoreBelow = (listEl.scrollHeight > listEl.clientHeight + 8) && ((listEl.scrollTop + listEl.clientHeight) < (listEl.scrollHeight - 8));
    btnEl.classList.toggle('hidden', !hasMoreBelow);
    listEl.classList.toggle('fp-list-fade-bottom', hasMoreBelow);
};

window.scrollCoursesListOneRowDown = function() {
    const listEl = document.getElementById('account-courses-list');
    if (!listEl) return;
    const firstRow = listEl.firstElementChild;
    const step = firstRow ? (firstRow.offsetHeight + 10) : 64;
    listEl.scrollBy({ top: step, behavior: 'smooth' });
    setTimeout(() => {
        if (typeof updateCoursesListScrollDownIndicator === 'function') updateCoursesListScrollDownIndicator();
    }, 260);
};

window.updateCoursesListScrollDownIndicator = function() {
    const listEl = document.getElementById('account-courses-list');
    const fadeBar = document.getElementById('account-courses-fade-bar');
    const btnEl = document.getElementById('account-courses-scroll-down-btn');
    if (!listEl || !btnEl) return;
    const hasMoreBelow = (listEl.scrollHeight > listEl.clientHeight + 6) && ((listEl.scrollTop + listEl.clientHeight) < (listEl.scrollHeight - 6));
    if (fadeBar) {
        fadeBar.classList.toggle('is-visible', hasMoreBelow);
        fadeBar.setAttribute('aria-hidden', hasMoreBelow ? 'false' : 'true');
    }
    btnEl.disabled = !hasMoreBelow;
    listEl.classList.toggle('fp-list-fade-bottom', hasMoreBelow);
};

window.updateTopbarResponsivePriority = function() {
    const topbar = document.getElementById('fp-topbar');
    const innerRow = topbar ? topbar.firstElementChild : null;
    const rightCluster = document.getElementById('topbar-right-cluster');
    const themeBtn = document.getElementById('topbar-mobile-theme-btn');
    const settingsBtn = document.getElementById('topbar-settings-btn');
    const pomoModeEl = document.getElementById('topbar-pomo-mode');
    const pomoPill = document.getElementById('topbar-pomo-pill');
    if (!topbar || !innerRow || !rightCluster) return;

    [themeBtn, settingsBtn, pomoModeEl, pomoPill].forEach(el => {
        if (el) el.classList.remove('fp-topbar-overflow-hidden');
    });

    const isOverflowing = () => innerRow.scrollWidth > innerRow.clientWidth + 2;
    if (isOverflowing() && themeBtn) themeBtn.classList.add('fp-topbar-overflow-hidden');
    if (isOverflowing() && settingsBtn) settingsBtn.classList.add('fp-topbar-overflow-hidden');
    if (isOverflowing() && pomoModeEl) pomoModeEl.classList.add('fp-topbar-overflow-hidden');
    if (isOverflowing() && pomoPill) pomoPill.classList.add('fp-topbar-overflow-hidden');
};

// =========================================================================
// MOBILE-ONLY CONTROLS: DASHBOARD IDENTITY COLLAPSE, TASK SEARCH/QUICK ADD & ACHIEVEMENTS SCREEN
// =========================================================================
window.toggleMobileDashboardIdentity = function() {
    const strip = document.getElementById('dashboard-zenith-identity-strip');
    const btn = document.getElementById('mob-dash-identity-toggle-btn');
    if (!strip || !btn) return;
    const isCollapsed = strip.classList.toggle('fp-mob-collapsed');
    btn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    const lbl = btn.querySelector('.fp-mob-id-toggle-label');
    const ico = btn.querySelector('.fp-mob-id-toggle-icon');
    if (lbl) lbl.textContent = isCollapsed ? 'Identity, Level & Streak' : 'Hide Identity';
    if (ico) ico.style.transform = isCollapsed ? 'rotate(0deg)' : 'rotate(180deg)';
};

function setMobileProfileAccordionState(wrapId, btnId, expand) {
    const wrap = document.getElementById(wrapId);
    const btn = document.getElementById(btnId);
    if (!wrap || !btn) return;
    const isExpanded = Boolean(expand);
    wrap.classList.toggle('fp-mob-collapsed', !isExpanded);
    btn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
    btn.classList.toggle('is-expanded', isExpanded);
    const lbl = btn.querySelector('.fp-morph-btn-label');
    const ico = btn.querySelector('.fp-morph-btn-icon');
    if (lbl) lbl.textContent = isExpanded ? 'Collapse' : 'Expand';
    if (ico) ico.style.transform = isExpanded ? 'rotate(180deg)' : 'rotate(0deg)';
    if (isExpanded) {
        btn.style.background = 'var(--v-accent)';
        btn.style.color = 'var(--v-accent-fg)';
        btn.style.borderColor = 'var(--v-accent)';
    } else {
        btn.style.background = 'rgba(var(--v-accent-rgb),0.12)';
        btn.style.color = 'var(--v-accent)';
        btn.style.borderColor = 'rgba(var(--v-accent-rgb),0.36)';
    }
}

window.toggleMobileProfileAchievements = function() {
    const wrap = document.getElementById('profile-achievements-collapse-wrap');
    if (!wrap) return;
    setMobileProfileAccordionState('profile-achievements-collapse-wrap', 'mob-profile-achievements-toggle-btn', wrap.classList.contains('fp-mob-collapsed'));
};

window.resetMobileProfileAccordions = function() {
    setMobileProfileAccordionState('profile-achievements-collapse-wrap', 'mob-profile-achievements-toggle-btn', false);
    const editWrap = document.getElementById('profile-edit-collapse-wrap');
    if (editWrap) editWrap.classList.remove('fp-mob-collapsed');
};

window.toggleMobileTaskSearchExpand = function(open) {
    const bar = document.getElementById('task-search-filter-bar');
    const box = document.getElementById('task-search-box-wrap');
    const input = document.getElementById('task-search-input');
    const mobChip = document.getElementById('mob-search-active-filter-chip');
    if (!box) return;
    const expand = (typeof open === 'boolean') ? open : !box.classList.contains('is-mob-expanded');
    if (expand) {
        const qaBar = document.getElementById('task-quick-add-wrap');
        const qaInline = document.getElementById('task-quickadd-inline-box');
        if (qaBar) qaBar.classList.remove('is-mob-expanded');
        if (qaInline) qaInline.classList.remove('is-mob-expanded');
        if (bar) bar.classList.remove('fp-quickadd-is-open');
    }
    if (mobChip) {
        const filterLabelMap = { all: 'All Tasks', 'due-soon': 'Due Soon ⚡', pending: 'Pending', completed: 'Completed' };
        mobChip.textContent = filterLabelMap[currentTaskFilter] || 'All Tasks';
    }
    box.classList.toggle('is-mob-expanded', expand);
    if (bar) bar.classList.toggle('fp-search-is-open', expand);
    if (expand && input) {
        setTimeout(() => input.focus(), 80);
    } else if (!expand) {
        if (input && input.value) {
            input.value = '';
            handleTaskSearchInput('');
        }
        if (typeof updateHorizontalSliderControls === 'function') {
            requestAnimationFrame(() => updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next'));
        }
    }
};

window.toggleMobileQuickAddExpand = function(open) {
    const filterBar = document.getElementById('task-search-filter-bar');
    const bar = document.getElementById('task-quick-add-wrap');
    const inlineBox = document.getElementById('task-quickadd-inline-box');
    const input = document.getElementById('quick-task-instant-input');
    const triggerBtn = document.getElementById('mob-task-quickadd-trigger');
    if (!bar) return;
    const currentlyOpen = Boolean(
        bar.classList.contains('is-mob-expanded') ||
        (inlineBox && inlineBox.classList.contains('is-mob-expanded'))
    );
    const expand = (typeof open === 'boolean') ? open : !currentlyOpen;
    if (expand) {
        const sBox = document.getElementById('task-search-box-wrap');
        if (sBox && sBox.classList.contains('is-mob-expanded') && typeof toggleMobileTaskSearchExpand === 'function') {
            toggleMobileTaskSearchExpand(false);
        }
    }
    bar.classList.toggle('fp-quickadd-is-open', expand);
    bar.classList.toggle('is-mob-expanded', expand);
    if (inlineBox) inlineBox.classList.toggle('is-mob-expanded', expand);
    if (filterBar) filterBar.classList.toggle('fp-quickadd-is-open', expand);
    if (triggerBtn) {
        triggerBtn.setAttribute('aria-expanded', expand ? 'true' : 'false');
    }
    if (expand && input) {
        setTimeout(() => input.focus(), 80);
    } else if (!expand) {
        if (input) input.value = '';
        if (typeof updateHorizontalSliderControls === 'function') {
            requestAnimationFrame(() => updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next'));
        }
    }
};

window.renderDetailedAchievementsScreen = function() {
    const host = document.getElementById('detailed-achievements-screen-body');
    if (!host || typeof window.getZenithDashboardSnapshot !== 'function') return;
    const snap = window.getZenithDashboardSnapshot();
    const { monthly, profile } = snap;
    const earnedTags = profile.behavioralTags.filter(t => t.earned);
    const lockedTags = profile.behavioralTags.filter(t => !t.earned);

    host.innerHTML = `
        <div class="p-4 rounded-2xl border flex items-center justify-between gap-3 flex-wrap" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
            <div class="min-w-0">
                <p class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Active Monthly Identity ${monthly.isProvisional ? '(Provisional)' : ''}</p>
                <h3 class="text-base sm:text-lg font-black mt-0.5" style="color:var(--v-fg)">${monthly.identity.badgeIcon} ${escapeHtml(monthly.identity.title)}</h3>
                <p class="text-xs font-semibold mt-0.5" style="color:var(--v-fg2)">${monthly.identity.tier} • Top Milestone: ${escapeHtml(profile.topMilestone.title)}</p>
            </div>
            <div class="px-3 py-1.5 rounded-xl text-xs font-black" style="background:rgba(var(--v-accent-rgb),0.14);color:var(--v-accent);">
                Score: ${monthly.score !== null ? `${monthly.score} / 100` : 'Baseline'}
            </div>
        </div>

        <div class="space-y-2.5">
            <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Sequential Milestone Ladder</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                ${profile.milestones.map(m => `
                    <button type="button" data-fp-click="openTagReasonModal" data-fp-arg0="${m.id}" class="p-3 rounded-2xl border text-left transition hover:opacity-90 flex flex-col justify-between gap-1.5" style="background:var(--v-bg0);border-color:${m.earned ? 'rgba(var(--v-accent-rgb),0.45)' : 'var(--v-bdr2)'};">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-[11px] font-black px-2 py-0.5 rounded-full" style="background:rgba(var(--v-accent-rgb),0.15);color:var(--v-accent);">Level ${m.level}</span>
                            <span class="text-[10px] font-extrabold ${m.earned ? 'text-emerald-500' : 'opacity-60'}">${m.earned ? '✓ Unlocked' : 'Locked'}</span>
                        </div>
                        <p class="text-xs font-extrabold" style="color:var(--v-fg)">${escapeHtml(m.title)}</p>
                        <p class="text-[11px] leading-snug" style="color:var(--v-fg2)">${escapeHtml(m.requirement)}</p>
                        <p class="text-[10px] font-bold" style="color:var(--v-fg3)">${escapeHtml(m.progress)}</p>
                    </button>
                `).join('')}
            </div>
        </div>

        <div class="space-y-2.5">
            <h4 class="text-xs font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Behavioral Tags (${earnedTags.length}/${profile.behavioralTags.length} Earned)</h4>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                ${[...earnedTags, ...lockedTags].map(t => `
                    <button type="button" data-fp-click="openTagReasonModal" data-fp-arg0="${t.id}" class="p-3 rounded-2xl border text-left transition hover:opacity-90 flex flex-col justify-between gap-1.5 ${t.earned ? '' : 'opacity-70'}" style="background:var(--v-bg0);border-color:${t.earned ? 'rgba(16,185,129,0.4)' : 'var(--v-bdr2)'};">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-extrabold flex items-center gap-1.5" style="color:var(--v-fg)"><span>${t.icon}</span><span>${escapeHtml(t.name)}</span></span>
                            <span class="text-[10px] font-bold ${t.earned ? 'text-emerald-500' : 'opacity-65'}">${t.earned ? 'Earned' : 'Locked'}</span>
                        </div>
                        <p class="text-[11px] leading-snug" style="color:var(--v-fg2)">${escapeHtml(t.reason)}</p>
                        <p class="text-[10px] font-bold" style="color:var(--v-fg3)">${escapeHtml(t.statusText)}</p>
                    </button>
                `).join('')}
            </div>
        </div>
    `;
};

window.openDetailedAchievementsScreen = function() {
    switchAppView('achievements');
};

window.closeDetailedAchievementsScreen = function() {
    switchAppView('account');
};

// Universal Animation Engine: FLIP Reorder, Smooth Ease-In-Out Bars/Counters & Marking Flow
window.fpCanAnimate = function() {
    if (document.documentElement.classList.contains('v-perf-mode')) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    return true;
};

window.fpTriggerMarkingPulse = function(kind, id, checked, extraKey = '') {
    window._fpRecentMarkPulse = {
        kind: String(kind || ''),
        id: String(id || ''),
        extraKey: String(extraKey || ''),
        checked: Boolean(checked),
        ts: Date.now()
    };
};

window.fpMatchRecentMarkPulse = function(kind, id, extraKey = '') {
    const p = window._fpRecentMarkPulse;
    if (!p || (Date.now() - p.ts) > 650) return null;
    if (p.kind !== String(kind || '') || p.id !== String(id || '')) return null;
    if (extraKey && p.extraKey && p.extraKey !== String(extraKey)) return null;
    return p;
};

window.fpMeasureFlipPositions = function(containerEl, selector = '[data-flip-id]') {
    if (!containerEl || containerEl.offsetParent === null || !window.fpCanAnimate()) return null;
    const map = new Map();
    containerEl.querySelectorAll(selector).forEach(el => {
        const key = el.getAttribute('data-flip-id');
        if (key) map.set(key, el.getBoundingClientRect());
    });
    return map.size > 0 ? map : null;
};

window.fpPlayFlipReorder = function(containerEl, selector = '[data-flip-id]', prevRects = null) {
    if (!containerEl || !prevRects || prevRects.size === 0 || !window.fpCanAnimate()) return;
    const items = Array.from(containerEl.querySelectorAll(selector));
    const moved = [];
    items.forEach(el => {
        const key = el.getAttribute('data-flip-id');
        if (!key) return;
        const prev = prevRects.get(key);
        const next = el.getBoundingClientRect();
        if (!prev) {
            el.style.opacity = '0';
            el.style.transform = 'translate3d(0, 10px, 0)';
            moved.push(el);
            return;
        }
        const dx = prev.left - next.left;
        const dy = prev.top - next.top;
        if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
            el.style.transition = 'none';
            el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
            el.classList.add('fp-flip-moving');
            moved.push(el);
        }
    });
    if (moved.length === 0) return;
    void containerEl.offsetHeight;
    requestAnimationFrame(() => {
        moved.forEach(el => {
            el.style.transition = 'transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease';
            el.style.transform = 'translate3d(0, 0, 0)';
            el.style.opacity = '1';
            const clear = () => {
                el.style.transition = '';
                el.style.transform = '';
                el.style.opacity = '';
                el.classList.remove('fp-flip-moving');
                el.removeEventListener('transitionend', clear);
            };
            el.addEventListener('transitionend', clear, { once: true });
            setTimeout(clear, 480);
        });
    });
};

window.fpAnimateBarValues = function(rootEl, cacheObj, prop = 'width') {
    if (!rootEl || !cacheObj) return;
    const els = Array.from(rootEl.querySelectorAll('[data-fp-bar-key]'));
    if (els.length === 0) return;
    if (!window.fpCanAnimate()) {
        els.forEach(el => {
            const key = el.getAttribute('data-fp-bar-key');
            const target = Number(el.getAttribute('data-fp-bar-target'));
            if (!isNaN(target)) {
                el.style[prop] = `${target}%`;
                if (key) cacheObj[key] = target;
            }
        });
        return;
    }
    // Force layout flush on newly inserted bars so CSS transitions interpolate cleanly from startPct -> targetPct
    els.forEach(el => { void el.offsetHeight; });
    requestAnimationFrame(() => {
        els.forEach(el => {
            const key = el.getAttribute('data-fp-bar-key');
            const target = Number(el.getAttribute('data-fp-bar-target'));
            if (!isNaN(target)) {
                el.style[prop] = `${target}%`;
                if (key) cacheObj[key] = target;
            }
        });
    });
};

window.fpAnimateCountText = function(el, fromVal, toVal, suffix = '') {
    if (!el) return;
    const fromNum = Number(fromVal) || 0;
    const toNum = Number(toVal) || 0;
    if (fromNum === toNum || !window.fpCanAnimate()) {
        el.textContent = `${toNum}${suffix}`;
        return;
    }
    const duration = 420;
    const start = performance.now();
    const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
    const tick = (now) => {
        const p = Math.min(1, (now - start) / duration);
        const cur = Math.round(fromNum + (toNum - fromNum) * easeInOut(p));
        el.textContent = `${cur}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
};

// Universal Spring-Based Segmented Pill Indicator & Studying-Mode Task Adaptation
window.fpSyncSpringPill = function(trackOrId, pillOrId, activeBtnEl, instant = false) {
    const track = typeof trackOrId === 'string' ? document.getElementById(trackOrId) : trackOrId;
    const pill = typeof pillOrId === 'string' ? document.getElementById(pillOrId) : pillOrId;
    if (!track || !pill || !activeBtnEl) return false;
    const x = activeBtnEl.offsetLeft;
    const w = activeBtnEl.offsetWidth;
    if (!w || track.offsetParent === null) return false;
    pill.style.background = 'var(--v-accent, #5f5bf6)';
    if (instant) {
        pill.classList.add('no-anim');
        pill.style.width = `${w}px`;
        pill.style.transform = `translate3d(${x}px, 0, 0)`;
        pill.classList.add('is-ready');
        void pill.offsetWidth;
        pill.classList.remove('no-anim');
    } else {
        pill.classList.remove('no-anim');
        pill.style.width = `${w}px`;
        pill.style.transform = `translate3d(${x}px, 0, 0)`;
        pill.classList.add('is-ready');
    }
    return true;
};

window.fpAnimateRebuiltSpringTrack = function(trackId, pillId, prevBtnId, nextBtnId) {
    const prevBtn = document.getElementById(prevBtnId);
    const nextBtn = document.getElementById(nextBtnId);
    const track = document.getElementById(trackId);
    const pill = document.getElementById(pillId);
    if (!track || !pill || !nextBtn) return;
    if (prevBtn && prevBtn !== nextBtn) {
        window.fpSyncSpringPill(track, pill, prevBtn, true);
        requestAnimationFrame(() => {
            window.fpSyncSpringPill(track, pill, nextBtn, false);
        });
    } else {
        window.fpSyncSpringPill(track, pill, nextBtn, true);
    }
};

window.fpSyncAllVisibleSpringPills = function(instant = false) {
    const mode = window.appState?.timer?.mode || 'pomodoro';
    const timerBtn = document.getElementById(mode === 'short' ? 'slider-btn-short' : (mode === 'long' ? 'slider-btn-long' : 'slider-btn-pomodoro'));
    window.fpSyncSpringPill('timer-slider-container', 'timer-slider-active-pill', timerBtn, instant);

    const period = window._fpAccountStatsPeriod || 'monthly';
    const statsBtn = document.getElementById(`profile-stats-tab-${period}`);
    window.fpSyncSpringPill('account-stats-period-track', 'account-stats-period-pill', statsBtn, instant);

    const isWhiteSurf = Boolean(window.appState && (window.appState.theme === 'light' || window.appState.solidTheme === 'purewhite'));
    const surfBtn = document.getElementById(isWhiteSurf ? 'surface-mode-light-btn' : 'surface-mode-dark-btn');
    window.fpSyncSpringPill('surface-mode-seg-track', 'surface-mode-seg-pill', surfBtn, instant);

    if (typeof BenchoAuthModal !== 'undefined') {
        const authBtn = document.getElementById(`auth-tab-${BenchoAuthModal.activeTab || 'signin'}`);
        window.fpSyncSpringPill('auth-modal-seg-track', 'auth-modal-seg-pill', authBtn, instant);
    }
};

window.syncStudyingDependentUI = function() {
    const isStudying = Boolean(window.appState?.isStudying);
    const quickInput = document.getElementById('quick-task-instant-input');
    if (quickInput) {
        quickInput.placeholder = isStudying
            ? 'Quick add a task for today (e.g. Finish Lab Report, Watch Lecture)...'
            : 'Quick add a task (e.g. Pay electricity bill, Book doctor appointment)...';
    }
    const inlineTitle = document.getElementById('inline-task-title');
    if (inlineTitle) {
        inlineTitle.placeholder = isStudying
            ? 'e.g. Finish Physics Lab Report, Watch Lecture...'
            : 'e.g. Pay electricity bill today., Renew subscription., Book doctor appointment.';
    }
};

// Subtle Desktop Mouse Spotlight & Resize Observers (#12)
if (typeof window !== 'undefined' && !window._fpUiEnhancementsBound) {
    window._fpUiEnhancementsBound = true;
    window.addEventListener('resize', () => {
        if (typeof updateTopbarResponsivePriority === 'function') updateTopbarResponsivePriority();
        if (typeof updateHorizontalSliderControls === 'function') {
            updateHorizontalSliderControls('home-quick-actions-strip', 'home-quick-slider-prev', 'home-quick-slider-next');
            updateHorizontalSliderControls('task-filter-pills-row', 'task-status-slider-prev', 'task-status-slider-next');
            updateHorizontalSliderControls('task-courses-filter-bar', 'task-filter-slider-prev', 'task-filter-slider-next');
            updateHorizontalSliderControls('habit-category-pills', 'habit-cat-slider-prev', 'habit-cat-slider-next');
        }
        if (typeof updateTaskListScrollDownIndicator === 'function') updateTaskListScrollDownIndicator();
        if (typeof updateCoursesListScrollDownIndicator === 'function') updateCoursesListScrollDownIndicator();
        if (typeof syncWorkspaceDrawerBounds === 'function' && isWorkspaceOpen) syncWorkspaceDrawerBounds();
        if (typeof window.fpSyncAllVisibleSpringPills === 'function') window.fpSyncAllVisibleSpringPills(true);
    }, { passive: true });

    try {
        const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (finePointer && !reducedMotion) {
            let activeSpotCard = null;
            document.addEventListener('pointermove', (e) => {
                const card = e.target && e.target.closest ? e.target.closest('.glass-panel') : null;
                if (activeSpotCard && activeSpotCard !== card) {
                    activeSpotCard.classList.remove('fp-spot-active');
                    activeSpotCard = null;
                }
                if (card) {
                    const rect = card.getBoundingClientRect();
                    card.style.setProperty('--fp-spot-x', `${Math.round(e.clientX - rect.left)}px`);
                    card.style.setProperty('--fp-spot-y', `${Math.round(e.clientY - rect.top)}px`);
                    card.classList.add('fp-spot-active');
                    activeSpotCard = card;
                }
            }, { passive: true });
        }
    } catch (_) {}
}

// =========================================================================
// VANILLA JS PORTS: REACT BITS <FuseButton /> & <HoldButton />
// =========================================================================
window._fpFuseRegistry = window._fpFuseRegistry || new Map();

window.fpCreateFuseButtonMarkup = function({
    id = '',
    fuseKey = '',
    label = 'Archive',
    undoLabel = 'Undo',
    doneLabel = 'Archived',
    iconHtml = '<i class="fa-solid fa-box-archive"></i>',
    undoIconHtml = '<i class="fa-solid fa-rotate-left"></i>',
    doneIconHtml = '<i class="fa-solid fa-check"></i>',
    sizeClass = 'fuse-button--xs',
    color = '#e2e8f0',
    background = 'rgba(16, 185, 129, 0.14)',
    fuseColor = 'var(--v-accent, #7c3aed)',
    radius = 10,
    undoWindow = 3500,
    fuse = 'outline',
    fuseThickness = 1.6,
    crossfadeMs = 200,
    commitOn = 'fuseEnd',
    settle = 'reset',
    action = '',
    actionArg = '',
    title = ''
} = {}) {
    const idAttr = id ? `id="${escapeHtml(id)}"` : '';
    const titleAttr = title ? `title="${escapeHtml(title)}"` : '';
    const lineHtml = fuse !== 'outline' ? `<i class="fuse-button__fuse" aria-hidden="true"></i>` : '';
    const rimHtml = fuse === 'outline'
        ? `<svg class="fuse-button__rim" aria-hidden="true"><rect pathLength="1" /></svg>`
        : '';
    return `
        <span ${idAttr} tabIndex="-1"
            class="fuse-button ${sizeClass}"
            data-fp-fuse
            data-fp-fuse-key="${escapeHtml(fuseKey)}"
            data-fp-fuse-action="${escapeHtml(action)}"
            data-fp-fuse-arg="${escapeHtml(actionArg)}"
            data-fp-fuse-window="${undoWindow}"
            data-fp-fuse-commit="${commitOn}"
            data-fp-fuse-settle="${settle}"
            data-phase="idle"
            data-fuse="${fuse}"
            ${titleAttr}
            style="--fb-ink:${color};--fb-bg:${background};--fb-fuse:${fuseColor};--fb-fuse-h:${fuseThickness}px;--fb-radius:${radius}px;--fb-fade:${crossfadeMs}ms;">
            <button type="button" class="fuse-button__face fuse-button__idle" aria-label="${escapeHtml(label)}">
                <span class="fuse-button__icon" aria-hidden="true">${iconHtml}</span>
                <span>${escapeHtml(label)}</span>
            </button>
            <button type="button" class="fuse-button__face fuse-button__undo" inert aria-keyshortcuts="Escape" aria-label="${escapeHtml(undoLabel)}">
                <span class="fuse-button__icon fuse-button__icon--undo" aria-hidden="true">${undoIconHtml}</span>
                <span>${escapeHtml(undoLabel)}</span>
                ${lineHtml}
            </button>
            <span class="fuse-button__face fuse-button__settled" inert>
                <span class="fuse-button__icon" aria-hidden="true">${doneIconHtml}</span>
                <span>${escapeHtml(doneLabel)}</span>
            </span>
            ${rimHtml}
            <span class="fuse-button__status" role="status" aria-live="polite"></span>
        </span>
    `;
};

window._fpHabitCompleteAllSnapshot = null;

window.fpRunFuseAction = function(actionName, arg, kind) {
    if (actionName === 'completeAllHabits') {
        const todayKey = (typeof formatDateKey === 'function') ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
        if (kind === 'commit') {
            const snap = {};
            (window.appState.habits || []).forEach(h => {
                snap[h.id] = Boolean(h.logs && h.logs[todayKey]);
            });
            window._fpHabitCompleteAllSnapshot = snap;
            if (typeof markAllHabitsToday === 'function') markAllHabitsToday();
        } else if (kind === 'undo') {
            const snap = window._fpHabitCompleteAllSnapshot;
            if (snap && Array.isArray(window.appState.habits)) {
                const now = Date.now();
                const undoBatch = [];
                window.appState.habits.forEach(h => {
                    if (!h.logs) h.logs = {};
                    if (!h.logMeta || typeof h.logMeta !== 'object') h.logMeta = {};
                    const prevDone = Boolean(snap[h.id]);
                    if (prevDone) h.logs[todayKey] = true;
                    else delete h.logs[todayKey];
                    h.completedToday = prevDone;
                    h.updatedAt = now;
                    h.logMeta[todayKey] = { completed: prevDone, updatedAt: now };
                    undoBatch.push({
                        kind: 'habit_check',
                        recordId: h.id,
                        dateKey: todayKey,
                        payload: { completed: prevDone, dateKey: todayKey, updatedAt: now }
                    });
                });
                window._fpHabitCompleteAllSnapshot = null;
                if (typeof renderHabitsSection === 'function') renderHabitsSection();
                if (undoBatch.length > 0 && typeof window.fpRecordBatchMutations === 'function') {
                    window.fpRecordBatchMutations(undoBatch);
                }
                if (typeof saveState === 'function') saveState();
                if (typeof window.updateUI === 'function') window.updateUI();
                if (typeof showNotification === 'function') {
                    showNotification('Check-ins Restored', 'Undid "Complete all today" habit check-ins.', 'info');
                }
            }
        }
    }
};

window.fpBindFuseButtons = function(rootEl = document) {
    const scope = rootEl || document;
    const OUTLINE_KEYFRAMES = [{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }];
    const LINE_KEYFRAMES = [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }];

    scope.querySelectorAll('[data-fp-fuse]').forEach(root => {
        if (root._fpFuseBound) return;
        root._fpFuseBound = true;

        const idleBtn = root.querySelector('.fuse-button__idle');
        const undoBtn = root.querySelector('.fuse-button__undo');
        const settledEl = root.querySelector('.fuse-button__settled');
        const statusEl = root.querySelector('.fuse-button__status');
        const rimSvg = root.querySelector('.fuse-button__rim');
        const rimRect = root.querySelector('.fuse-button__rim rect');
        const lineEl = root.querySelector('.fuse-button__fuse');
        if (!idleBtn || !undoBtn) return;

        // Keep rim SVG <rect> aligned to exact outer button perimeter & true button radius (prevents SVG oval/ellipse distortion!)
        const syncRimGeometry = () => {
            if (!rimSvg || !rimRect) return;
            const w = Math.max(1, Math.round(root.clientWidth || root.getBoundingClientRect().width || 0));
            const h = Math.max(1, Math.round(root.clientHeight || root.getBoundingClientRect().height || 0));
            if (w <= 1 || h <= 1) return;
            const cs = getComputedStyle(root);
            const rawFuseH = parseFloat(cs.getPropertyValue('--fb-fuse-h')) || 1.75;
            const rawBorderRadius = parseFloat(cs.borderTopLeftRadius) || parseFloat(cs.getPropertyValue('--fb-radius')) || 14;
            const halfStroke = rawFuseH / 2;
            const rectW = Math.max(1, w - rawFuseH);
            const rectH = Math.max(1, h - rawFuseH);
            const trueRadius = Math.max(0, Math.min(rawBorderRadius - halfStroke, rectW / 2, rectH / 2));
            rimSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
            rimRect.setAttribute('x', halfStroke.toFixed(2));
            rimRect.setAttribute('y', halfStroke.toFixed(2));
            rimRect.setAttribute('width', rectW.toFixed(2));
            rimRect.setAttribute('height', rectH.toFixed(2));
            rimRect.setAttribute('rx', trueRadius.toFixed(2));
            rimRect.setAttribute('ry', trueRadius.toFixed(2));
            rimRect.style.rx = `${trueRadius.toFixed(2)}px`;
            rimRect.style.ry = `${trueRadius.toFixed(2)}px`;
        };
        syncRimGeometry();
        if (typeof ResizeObserver === 'function' && rimRect) {
            const ro = new ResizeObserver(() => syncRimGeometry());
            ro.observe(root);
            root._fpRimResizeObserver = ro;
        }

        const fuseKey = root.getAttribute('data-fp-fuse-key') || '';
        const actionName = root.getAttribute('data-fp-fuse-action') || '';
        const actionArg = root.getAttribute('data-fp-fuse-arg') || '';
        const undoWindow = Math.max(800, Number(root.getAttribute('data-fp-fuse-window')) || 3500);
        const commitOn = root.getAttribute('data-fp-fuse-commit') || 'fuseEnd';
        const settleMode = root.getAttribute('data-fp-fuse-settle') || 'reset';
        const fuseType = root.getAttribute('data-fuse') || 'outline';

        const pauseState = { hover: false, hidden: false, canHoverPause: false };
        let anim = null;
        let lastInput = 'pointer';

        const setPhase = (next) => {
            if (lastInput === 'keyboard') root.setAttribute('data-instant', '');
            else root.removeAttribute('data-instant');
            root.setAttribute('data-phase', next);

            idleBtn.inert = next !== 'idle';
            undoBtn.inert = next !== 'armed';
            if (settledEl) settledEl.inert = next !== 'settled';
            if (next === 'settled') root.setAttribute('aria-disabled', 'true');
            else root.removeAttribute('aria-disabled');

            if (statusEl) {
                statusEl.textContent = next === 'idle' ? '' : (undoBtn.textContent || 'Armed');
            }
            if (next === 'armed') {
                setTimeout(() => {
                    if (document.body.contains(undoBtn) && root.getAttribute('data-phase') === 'armed') {
                        undoBtn.focus({ preventScroll: true });
                    }
                }, 0);
            }
        };

        const syncPlayState = () => {
            if (!anim) return;
            if (pauseState.hover || pauseState.hidden) {
                if (anim.playState === 'running') anim.pause();
            } else if (anim.playState === 'paused') {
                anim.play();
            }
        };

        const clearReg = () => {
            if (fuseKey && window._fpFuseRegistry.has(fuseKey)) {
                const entry = window._fpFuseRegistry.get(fuseKey);
                if (entry && entry.fallbackTimer) clearTimeout(entry.fallbackTimer);
                window._fpFuseRegistry.delete(fuseKey);
            }
        };

        const light = (fromMs = 0) => {
            const animTarget = fuseType === 'outline' ? rimRect : lineEl;
            if (anim) {
                anim.onfinish = null;
                anim.cancel();
            }
            const remaining = Math.max(50, undoWindow - fromMs);
            if (fuseKey) {
                const prevEntry = window._fpFuseRegistry.get(fuseKey);
                if (prevEntry && prevEntry.fallbackTimer) clearTimeout(prevEntry.fallbackTimer);
                const fallbackTimer = setTimeout(() => {
                    // Only fire fallback if node was detached before WebAnim finished
                    if (!document.body.contains(root) && window._fpFuseRegistry.has(fuseKey)) {
                        window._fpFuseRegistry.delete(fuseKey);
                        if (commitOn === 'fuseEnd') window.fpRunFuseAction(actionName, actionArg, 'commit');
                    }
                }, remaining + 80);
                window._fpFuseRegistry.set(fuseKey, {
                    startedAt: Date.now() - fromMs,
                    undoWindow,
                    fallbackTimer
                });
            }

            if (animTarget && typeof animTarget.animate === 'function') {
                anim = animTarget.animate(fuseType === 'outline' ? OUTLINE_KEYFRAMES : LINE_KEYFRAMES, {
                    duration: undoWindow,
                    easing: 'linear',
                    fill: 'forwards'
                });
                if (fromMs > 0) anim.currentTime = fromMs;
                anim.onfinish = () => {
                    clearReg();
                    if (commitOn === 'fuseEnd') {
                        window.fpRunFuseAction(actionName, actionArg, 'commit');
                    }
                    lastInput = 'pointer';
                    setPhase(settleMode === 'stay' ? 'settled' : 'idle');
                };
                syncPlayState();
            } else {
                setTimeout(() => {
                    if (root.getAttribute('data-phase') === 'armed') {
                        clearReg();
                        if (commitOn === 'fuseEnd') window.fpRunFuseAction(actionName, actionArg, 'commit');
                        setPhase(settleMode === 'stay' ? 'settled' : 'idle');
                    }
                }, remaining);
            }
        };

        const arm = (e) => {
            if (e) e.stopPropagation();
            if (idleBtn.disabled || root.getAttribute('data-phase') !== 'idle') return;
            syncRimGeometry();
            pauseState.canHoverPause = false;
            pauseState.hover = false;
            if (typeof window.playUiSound === 'function') window.playUiSound('tap');
            if (commitOn === 'press') {
                window.fpRunFuseAction(actionName, actionArg, 'commit');
            }
            light(0);
            setPhase('armed');
        };

        const undo = (e) => {
            if (e) e.stopPropagation();
            if (root.getAttribute('data-phase') !== 'armed') return;
            if (anim) {
                anim.onfinish = null;
                anim.pause();
                anim.cancel();
                anim = null;
            }
            clearReg();
            if (typeof window.playUiSound === 'function') window.playUiSound('tap');
            window.fpRunFuseAction(actionName, actionArg, 'undo');
            setPhase('idle');
        };

        idleBtn.addEventListener('click', arm);
        undoBtn.addEventListener('click', undo);

        root.addEventListener('pointerdown', (e) => {
            lastInput = 'pointer';
            const phase = root.getAttribute('data-phase');
            if (e.button === 0 && (phase === 'armed' || (phase === 'idle' && !idleBtn.disabled))) {
                root.setAttribute('data-pressed', '');
            }
        });
        const releasePress = () => root.removeAttribute('data-pressed');
        root.addEventListener('pointerup', releasePress);
        root.addEventListener('pointercancel', releasePress);
        root.addEventListener('pointerenter', (e) => {
            if (e.pointerType === 'mouse' && pauseState.canHoverPause && root.getAttribute('data-phase') === 'armed') {
                pauseState.hover = true;
                syncPlayState();
            }
        });
        root.addEventListener('pointerleave', (e) => {
            releasePress();
            if (e.pointerType !== 'mouse') return;
            pauseState.canHoverPause = true;
            pauseState.hover = false;
            syncPlayState();
        });
        root.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') lastInput = 'keyboard';
            if (e.key === 'Escape' && root.getAttribute('data-phase') === 'armed') {
                e.preventDefault();
                lastInput = 'keyboard';
                undo();
            }
        });

        const onVis = () => {
            if (!document.body.contains(root)) {
                document.removeEventListener('visibilitychange', onVis);
                return;
            }
            pauseState.hidden = document.hidden;
            syncPlayState();
        };
        document.addEventListener('visibilitychange', onVis);

        // Resume active countdown cleanly across DOM re-renders
        if (fuseKey && window._fpFuseRegistry.has(fuseKey)) {
            const existing = window._fpFuseRegistry.get(fuseKey);
            const elapsed = Date.now() - (existing?.startedAt || Date.now());
            if (elapsed < undoWindow - 60) {
                pauseState.canHoverPause = false;
                root.setAttribute('data-phase', 'armed');
                idleBtn.inert = true;
                undoBtn.inert = false;
                light(elapsed);
            } else {
                clearReg();
            }
        }
    });
};

window.fpCreateHoldButtonMarkup = function({
    id = '',
    label = 'Hold to Delete',
    doneLabel = 'Deleted',
    iconHtml = '<i class="fa-solid fa-trash-can"></i>',
    doneIconHtml = '<i class="fa-solid fa-check"></i>',
    sizeClass = 'hold-button--xs',
    extraClass = '',
    holdMs = 950,
    resetAfter = 1000,
    fillDirection = 'right',
    backgroundColor = 'rgba(244, 63, 94, 0.14)',
    fillColor = '#e11d48',
    textColor = '#f43f5e',
    fillTextColor = '#ffffff',
    action = '',
    actionArg = '',
    tapHint = 'Press and hold briefly to delete.',
    title = 'Press and hold to confirm'
} = {}) {
    const idAttr = id ? `id="${escapeHtml(id)}"` : '';
    const iconSpan = iconHtml ? `<span class="hold-button__icon" aria-hidden="true">${iconHtml}</span>` : '';
    const doneSpan = doneIconHtml ? `<span class="hold-button__icon" aria-hidden="true">${doneIconHtml}</span>` : '';
    const labelsHtml = `
        <span class="hold-button__idle">${iconSpan}${label ? `<span>${escapeHtml(label)}</span>` : ''}</span>
        <span class="hold-button__done" aria-hidden="true">${doneSpan}${doneLabel ? `<span>${escapeHtml(doneLabel)}</span>` : ''}</span>
    `;
    return `
        <button ${idAttr} type="button"
            class="hold-button ${sizeClass} ${extraClass}"
            data-fp-hold
            data-fp-hold-ms="${holdMs}"
            data-fp-hold-reset="${resetAfter}"
            data-fp-hold-action="${escapeHtml(action)}"
            data-fp-hold-arg="${escapeHtml(actionArg)}"
            data-fp-tap-hint="${escapeHtml(tapHint)}"
            data-phase="idle"
            data-direction="${fillDirection}"
            data-glow="true"
            title="${escapeHtml(title)}"
            aria-label="${escapeHtml(title)}"
            style="--hb-bg:${backgroundColor};--hb-fill:${fillColor};--hb-text:${textColor};--hb-fill-text:${fillTextColor};--hb-hold:${holdMs}ms;--hb-cycles:${(holdMs / 1100).toFixed(2)};">
            <span class="hold-button__pulse" aria-hidden="true"></span>
            <span class="hold-button__label">${labelsHtml}</span>
            <span class="hold-button__clip" aria-hidden="true">
                <span class="hold-button__fill">
                    <span class="hold-button__label hold-button__label--fill">${labelsHtml}</span>
                </span>
                <span class="hold-button__crest" aria-hidden="true">
                    <span class="hold-button__label hold-button__label--fill">${labelsHtml}</span>
                </span>
            </span>
        </button>
    `;
};

window.fpRunHoldAction = function(actionName, arg) {
    if (actionName === 'waterReset' && typeof resetWaterIntake === 'function') {
        resetWaterIntake();
    } else if (actionName === 'clearTaskHistory' && typeof clearAllTaskHistory === 'function') {
        clearAllTaskHistory();
    } else if (actionName === 'deleteHabit' && typeof confirmDeleteHabitAction === 'function') {
        confirmDeleteHabitAction();
    } else if (actionName === 'deleteAccount' && typeof executeDeleteAccountAction === 'function') {
        executeDeleteAccountAction();
    } else if (actionName === 'deleteTask' && typeof deleteTask === 'function') {
        deleteTask(arg);
    }
};

window.fpBindHoldButtons = function(rootEl = document) {
    const scope = rootEl || document;
    const TAP_MS = 250;
    const HIT_PAD = 10;
    const RELEASE_MS = 200;
    const easeOut = t => 1 - Math.pow(1 - t, 3);

    scope.querySelectorAll('[data-fp-hold]').forEach(btn => {
        if (btn._fpHoldBound) return;
        btn._fpHoldBound = true;

        const holdTime = Math.max(400, Number(btn.getAttribute('data-fp-hold-ms')) || 1200);
        const resetAfter = Math.max(0, Number(btn.getAttribute('data-fp-hold-reset')) || 1000);
        const actionName = btn.getAttribute('data-fp-hold-action') || '';
        const actionArg = btn.getAttribute('data-fp-hold-arg') || '';
        const tapHint = btn.getAttribute('data-fp-tap-hint') || '';

        let phase = 'idle';
        let inputKind = null;
        const gesture = { pointerId: null, start: 0, rect: null };
        const motion = { raf: 0, p: 0, from: 0, to: 0, start: 0 };
        let completeTimer = 0;
        let resetTimer = 0;

        const measure = () => {
            btn.style.setProperty('--hb-w', `${btn.offsetWidth}px`);
            btn.style.setProperty('--hb-h', `${btn.offsetHeight}px`);
        };
        measure();
        if (typeof ResizeObserver === 'function') {
            try {
                const ro = new ResizeObserver(measure);
                ro.observe(btn);
            } catch (_) {}
        }

        const go = (next, kind = null) => {
            phase = next;
            inputKind = kind;
            btn.setAttribute('data-phase', next);
            if (kind) btn.setAttribute('data-input', kind);
            else btn.removeAttribute('data-input');
        };

        const clearTimers = () => {
            clearTimeout(completeTimer);
            clearTimeout(resetTimer);
        };

        const drive = (to, duration, easeFn) => {
            cancelAnimationFrame(motion.raf);
            motion.from = motion.p;
            motion.to = to;
            motion.start = performance.now();
            const step = (now) => {
                const t = duration > 0 ? Math.min(1, (now - motion.start) / duration) : 1;
                motion.p = motion.from + (motion.to - motion.from) * easeFn(t);
                btn.style.setProperty('--hb-p', motion.p.toFixed(4));
                if (t < 1) {
                    motion.raf = requestAnimationFrame(step);
                    return;
                }
                motion.raf = 0;
                if (motion.to === 1) complete();
            };
            motion.raf = requestAnimationFrame(step);
        };

        const complete = () => {
            if (phase !== 'holding') return;
            if (performance.now() - gesture.start < holdTime - 60) return;
            clearTimers();
            go('done', inputKind);
            if (typeof window.playUiSound === 'function') window.playUiSound('check');
            window.fpRunHoldAction(actionName, actionArg);
            if (resetAfter > 0) {
                resetTimer = setTimeout(() => {
                    go('idle');
                    drive(0, RELEASE_MS, easeOut);
                }, resetAfter);
            }
        };

        const begin = (kind) => {
            if (btn.disabled || phase !== 'idle') return false;
            measure();
            gesture.start = performance.now();
            gesture.rect = btn.getBoundingClientRect();
            go('holding', kind);
            drive(1, holdTime, t => t);
            completeTimer = setTimeout(complete, holdTime + 100);
            return true;
        };

        const release = (drifted = false) => {
            if (phase !== 'holding') return;
            clearTimers();
            const held = performance.now() - gesture.start;
            go('idle');
            drive(0, RELEASE_MS, easeOut);
            if (!drifted && held < TAP_MS && tapHint && typeof showNotification === 'function') {
                showNotification('Hold to Confirm', tapHint, 'info');
            }
        };

        btn.addEventListener('click', (e) => e.stopPropagation());
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
        btn.addEventListener('pointerdown', (e) => {
            e.stopPropagation();
            if (e.button !== 0 || !e.isPrimary || gesture.pointerId !== null) return;
            if (!begin('pointer')) return;
            gesture.pointerId = e.pointerId;
            try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        });

        const endPointer = (e, drifted = false) => {
            if (e.pointerId !== gesture.pointerId) return;
            gesture.pointerId = null;
            try {
                if (btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
            } catch (_) {}
            release(drifted);
        };

        btn.addEventListener('pointermove', (e) => {
            if (e.pointerId !== gesture.pointerId || !gesture.rect) return;
            const r = gesture.rect;
            const out =
                e.clientX < r.left - HIT_PAD ||
                e.clientX > r.right + HIT_PAD ||
                e.clientY < r.top - HIT_PAD ||
                e.clientY > r.bottom + HIT_PAD;
            if (out) endPointer(e, true);
        });
        btn.addEventListener('pointerup', (e) => endPointer(e, false));
        btn.addEventListener('pointercancel', (e) => endPointer(e, true));
        btn.addEventListener('lostpointercapture', (e) => endPointer(e, true));
        btn.addEventListener('pointerleave', (e) => {
            if (e.pointerType !== 'touch') endPointer(e, true);
        });
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && inputKind === 'key') {
                release(true);
                return;
            }
            if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                e.preventDefault();
                begin('key');
            }
        });
        btn.addEventListener('keyup', (e) => {
            if ((e.key === ' ' || e.key === 'Enter') && inputKind === 'key') {
                e.preventDefault();
                release(false);
            }
        });
    });
};

if (typeof document !== 'undefined') {
    const _fpBootInteractiveButtons = () => {
        if (typeof window.fpBindFuseButtons === 'function') window.fpBindFuseButtons(document);
        if (typeof window.fpBindHoldButtons === 'function') window.fpBindHoldButtons(document);
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _fpBootInteractiveButtons);
    } else {
        setTimeout(_fpBootInteractiveButtons, 0);
    }
}

// =========================================================================
// DASHBOARD YEARLY ACTIVITY HEATMAP (EXE DESKTOP ONLY, NON-SCROLLABLE)
// =========================================================================
window._fpDashboardHeatmapYear = new Date().getFullYear();

window.stepDashboardHeatmapYear = function(delta) {
    const currentYear = new Date().getFullYear();
    const next = (window._fpDashboardHeatmapYear || currentYear) + delta;
    window._fpDashboardHeatmapYear = Math.max(2020, Math.min(currentYear, next));
    window._fpHeatmapMobileScrollMode = 'january-reset';
    window.renderDashboardYearlyHeatmap();
};

window.stepDashboardHeatmapMobileMonths = function(dir) {
    const strip = document.getElementById('home-heatmap-mobile-strip');
    if (!strip) return;
    const stepPx = Math.max(180, Math.round(strip.clientWidth * 0.68));
    strip.scrollBy({ left: dir * stepPx, behavior: 'smooth' });
};

window.syncDashboardHeatmapMobileArrows = function() {
    const strip = document.getElementById('home-heatmap-mobile-strip');
    const prevBtn = document.getElementById('home-heatmap-mob-prev');
    const nextBtn = document.getElementById('home-heatmap-mob-next');
    if (!strip || !prevBtn || !nextBtn) return;
    const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
    prevBtn.disabled = strip.scrollLeft <= 4;
    nextBtn.disabled = strip.scrollLeft >= maxScroll - 4;
};

window.renderDashboardYearlyHeatmap = function() {
    const card = document.getElementById('dashboard-yearly-heatmap-card');
    const wrap = document.getElementById('home-heatmap-svg-wrap');
    if (!card || !wrap) return;

    const currentYear = new Date().getFullYear();
    if (!window._fpDashboardHeatmapYear) window._fpDashboardHeatmapYear = currentYear;
    const year = Math.max(2020, Math.min(currentYear, Number(window._fpDashboardHeatmapYear) || currentYear));
    window._fpDashboardHeatmapYear = year;

    const titleYearEl = document.getElementById('home-heatmap-title-year');
    const ctrlYearEl = document.getElementById('home-heatmap-control-year');
    const nextBtn = document.getElementById('home-heatmap-next-year');
    const totalBadge = document.getElementById('home-heatmap-total-badge');
    if (titleYearEl) titleYearEl.textContent = String(year);
    if (ctrlYearEl) ctrlYearEl.textContent = String(year);
    if (nextBtn) nextBtn.disabled = year >= currentYear;

    const st = window.appState || {};
    const prefix = `${year}-`;
    const todayKey = (typeof formatDateKey === 'function') ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);

    // Build per-date breakdown across habits, tasks, focus sessions/minutes, water & login streak
    const dayStats = Object.create(null);
    const ensure = (k) => {
        if (!dayStats[k]) dayStats[k] = { habits: 0, tasks: 0, focusMins: 0, waterMl: 0, streak: 0, score: 0 };
        return dayStats[k];
    };

    (Array.isArray(st.habits) ? st.habits : []).forEach(h => {
        if (!h || !h.logs) return;
        Object.keys(h.logs).forEach(k => {
            if (h.logs[k] && k.startsWith(prefix)) {
                const entry = ensure(k);
                entry.habits += 1;
                entry.score += 1;
            }
        });
    });

    const seenTasks = new Set();
    const recordTasks = [...(Array.isArray(st.tasks) ? st.tasks : []), ...(Array.isArray(st.taskHistory) ? st.taskHistory : [])];
    recordTasks.forEach(t => {
        if (!t || !t.completed || seenTasks.has(t.id)) return;
        seenTasks.add(t.id);
        let dKey = '';
        if (t.completedAt && typeof formatDateKey === 'function') {
            dKey = formatDateKey(new Date(t.completedAt));
        } else if (t.dueDate) {
            dKey = String(t.dueDate).slice(0, 10);
        }
        if (dKey && dKey.startsWith(prefix)) {
            const entry = ensure(dKey);
            entry.tasks += 1;
            entry.score += 2;
        }
    });

    if (st.focusLogsByDate && typeof st.focusLogsByDate === 'object') {
        Object.entries(st.focusLogsByDate).forEach(([k, mins]) => {
            if (k.startsWith(prefix) && Number(mins) > 0) {
                const entry = ensure(k);
                entry.focusMins += Number(mins);
                entry.score += Math.max(1, Math.round(Number(mins) / 25));
            }
        });
    }

    if (st.waterHistoryByDate && typeof st.waterHistoryByDate === 'object') {
        Object.entries(st.waterHistoryByDate).forEach(([k, ml]) => {
            if (k.startsWith(prefix) && Number(ml) > 0) {
                const entry = ensure(k);
                entry.waterMl = Math.max(entry.waterMl, Number(ml));
                if (Number(ml) >= (Number(st.dailyWaterGoalMl || 2500) * 0.5)) entry.score += 1;
            }
        });
    }
    if (todayKey.startsWith(prefix) && Number(st.waterIntakeMl || 0) > 0) {
        const entry = ensure(todayKey);
        entry.waterMl = Math.max(entry.waterMl, Number(st.waterIntakeMl));
        if (entry.score === 0 && entry.waterMl >= 250) entry.score += 1;
    }

    if (st.streakCheckInDates && typeof st.streakCheckInDates === 'object') {
        Object.entries(st.streakCheckInDates).forEach(([k, ok]) => {
            if (ok && k.startsWith(prefix)) {
                const entry = ensure(k);
                entry.streak = 1;
                if (entry.score === 0) entry.score = 1;
            }
        });
    }

    // Build calendar weeks Sunday-Saturday covering Jan 1..Dec 31
    const jan1 = new Date(year, 0, 1);
    const dec31 = new Date(year, 11, 31);
    const gridStart = new Date(jan1);
    gridStart.setDate(jan1.getDate() - jan1.getDay());

    const weeks = [];
    const cursor = new Date(gridStart);
    while (cursor <= dec31) {
        const col = [];
        for (let dow = 0; dow < 7; dow++) {
            const d = new Date(cursor);
            const inYear = d.getFullYear() === year;
            const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            col.push({ date: d, key: k, inYear, dow });
            cursor.setDate(cursor.getDate() + 1);
        }
        weeks.push(col);
    }

    let yearTotalActions = 0;
    Object.values(dayStats).forEach(s => {
        yearTotalActions += (s.habits + s.tasks + (s.focusMins > 0 ? 1 : 0));
    });
    if (totalBadge) totalBadge.textContent = `${yearTotalActions} activit${yearTotalActions === 1 ? 'y' : 'ies'} in ${year}`;

    window._fpLatestDayStatsByYear = window._fpLatestDayStatsByYear || {};
    window._fpLatestDayStatsByYear[year] = dayStats;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const leftPad = 24;
    const topPad = 14;
    const pitchX = 16;
    const pitchY = 13.5;
    const cellSize = 11;
    const svgW = leftPad + weeks.length * pitchX + 2;
    const svgH = topPad + 7 * pitchY + 2;
    const isDark = document.documentElement.classList.contains('dark');
    const emptyFill = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.07)';
    const labelColor = isDark ? 'rgba(148,163,184,0.85)' : 'rgba(71,85,105,0.85)';

    let monthSvg = '';
    let lastShownMonth = -1;
    weeks.forEach((col, wIdx) => {
        const firstInYear = col.find(c => c.inYear && c.date.getDate() <= 7);
        if (firstInYear) {
            const m = firstInYear.date.getMonth();
            if (m !== lastShownMonth) {
                lastShownMonth = m;
                const x = leftPad + wIdx * pitchX;
                monthSvg += `<text x="${x}" y="10" font-size="8.5" font-weight="700" fill="${labelColor}">${monthNames[m]}</text>`;
            }
        }
    });

    const dowLabels = [
        { row: 1, txt: 'Mon' },
        { row: 3, txt: 'Wed' },
        { row: 5, txt: 'Fri' }
    ];
    let dayAxisSvg = dowLabels.map(d =>
        `<text x="0" y="${topPad + d.row * pitchY + cellSize - 1.5}" font-size="8" font-weight="700" fill="${labelColor}">${d.txt}</text>`
    ).join('');

    let cellsSvg = '';
    weeks.forEach((col, wIdx) => {
        const x = leftPad + wIdx * pitchX;
        col.forEach(cell => {
            if (!cell.inYear) return;
            const y = topPad + cell.dow * pitchY;
            const info = dayStats[cell.key];
            const score = info ? info.score : 0;
            let fill = emptyFill;
            if (score >= 7) fill = 'rgb(var(--v-accent-rgb, 124, 58, 237))';
            else if (score >= 5) fill = 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.76)';
            else if (score >= 3) fill = 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.52)';
            else if (score >= 1) fill = 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.28)';
            const isTodayCell = cell.key === todayKey;
            const strokeAttr = isTodayCell ? 'stroke="var(--v-fg)" stroke-width="1.15"' : '';
            const hCnt = info ? info.habits : 0;
            const tCnt = info ? info.tasks : 0;
            const fMin = info ? info.focusMins : 0;
            const wMl = info ? info.waterMl : 0;
            cellsSvg += `<rect class="fp-heatmap-cell" data-fp-hm-date="${cell.key}" data-fp-hm-h="${hCnt}" data-fp-hm-t="${tCnt}" data-fp-hm-f="${fMin}" data-fp-hm-w="${wMl}" data-fp-hm-score="${score}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${fill}" ${strokeAttr}></rect>`;
        });
    });

    wrap.innerHTML = `<svg viewBox="0 0 ${svgW} ${svgH}" class="w-full h-full max-h-full block" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Daily Activity Overview ${year}">${monthSvg}${dayAxisSvg}${cellsSvg}</svg>`;

    // Populate Mobile 3-Month Centered Horizontal Slider (Strict Square Cells, UI Popover Data)
    const mobileStrip = document.getElementById('home-heatmap-mobile-strip');
    if (mobileStrip) {
        const nowDate = new Date();
        const isCurrentYear = (year === nowDate.getFullYear());
        const currentMonthIdx = nowDate.getMonth();
        const cellFillForScore = (score) => {
            if (score >= 7) return 'rgb(var(--v-accent-rgb, 124, 58, 237))';
            if (score >= 5) return 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.76)';
            if (score >= 3) return 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.52)';
            if (score >= 1) return 'rgba(var(--v-accent-rgb, 124, 58, 237), 0.28)';
            return emptyFill;
        };

        let mobileHtml = '';
        for (let m = 0; m < 12; m++) {
            const firstOfMonth = new Date(year, m, 1);
            const lastOfMonth = new Date(year, m + 1, 0);
            const mStart = new Date(firstOfMonth);
            mStart.setDate(firstOfMonth.getDate() - firstOfMonth.getDay());

            const mWeeks = [];
            const mc = new Date(mStart);
            while (mc <= lastOfMonth) {
                const col = [];
                for (let dow = 0; dow < 7; dow++) {
                    const d = new Date(mc);
                    const inMonth = (d.getFullYear() === year && d.getMonth() === m);
                    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    col.push({ key: k, inMonth });
                    mc.setDate(mc.getDate() + 1);
                }
                mWeeks.push(col);
            }

            let monthTotal = 0;
            let colsHtml = '';
            mWeeks.forEach(col => {
                let rowsHtml = '';
                col.forEach(c => {
                    if (!c.inMonth) {
                        rowsHtml += `<span class="fp-heatmap-mob-cell is-out"></span>`;
                    } else {
                        const info = dayStats[c.key];
                        const score = info ? info.score : 0;
                        if (info) monthTotal += (info.habits + info.tasks + (info.focusMins > 0 ? 1 : 0));
                        const isTodayCell = c.key === todayKey;
                        const hCnt = info ? info.habits : 0;
                        const tCnt = info ? info.tasks : 0;
                        const fMin = info ? info.focusMins : 0;
                        const wMl = info ? info.waterMl : 0;
                        rowsHtml += `<span class="fp-heatmap-mob-cell${isTodayCell ? ' is-today' : ''}" data-fp-hm-date="${c.key}" data-fp-hm-h="${hCnt}" data-fp-hm-t="${tCnt}" data-fp-hm-f="${fMin}" data-fp-hm-w="${wMl}" data-fp-hm-score="${score}" style="background:${cellFillForScore(score)}"></span>`;
                    }
                });
                colsHtml += `<div class="fp-heatmap-mob-col">${rowsHtml}</div>`;
            });

            const activeClass = (isCurrentYear && m === currentMonthIdx) ? ' is-active-month' : '';
            mobileHtml += `
                <div class="fp-heatmap-mob-month${activeClass}" data-month-idx="${m}">
                    <div class="fp-heatmap-mob-head">
                        <span class="fp-heatmap-mob-name">${monthNames[m]}</span>
                        <span class="fp-heatmap-mob-cnt">${monthTotal}</span>
                    </div>
                    <div class="fp-heatmap-mob-grid">${colsHtml}</div>
                </div>
            `;
        }
        mobileStrip.innerHTML = mobileHtml;
        if (!mobileStrip.dataset.scrollBound) {
            mobileStrip.dataset.scrollBound = '1';
            mobileStrip.addEventListener('scroll', () => {
                if (typeof window.fpHideHeatmapDayPopover === 'function') window.fpHideHeatmapDayPopover(true);
                if (typeof window.syncDashboardHeatmapMobileArrows === 'function') {
                    window.syncDashboardHeatmapMobileArrows();
                }
            }, { passive: true });
        }

        const scrollMode = window._fpHeatmapMobileScrollMode || 'initial';
        window._fpHeatmapMobileScrollMode = 'preserve';
        requestAnimationFrame(() => {
            if (!mobileStrip) return;
            const cards = mobileStrip.querySelectorAll('.fp-heatmap-mob-month');
            if (!cards.length) return;
            if (scrollMode === 'january-reset') {
                mobileStrip.scrollLeft = 0;
            } else if (scrollMode === 'initial') {
                const startIdx = isCurrentYear ? Math.max(0, Math.min(9, currentMonthIdx - 1)) : 0;
                const targetCard = cards[startIdx];
                if (targetCard) {
                    mobileStrip.scrollLeft = Math.max(0, targetCard.offsetLeft - 2);
                }
            }
            if (typeof window.syncDashboardHeatmapMobileArrows === 'function') {
                window.syncDashboardHeatmapMobileArrows();
            }
        });
    }

    if (typeof window.fpBindHeatmapUiPopover === 'function') {
        window.fpBindHeatmapUiPopover();
    }
};

// =========================================================================
// HEATMAP UI HOVER TOOLTIP & CLICK-TO-SHOW DAY ACTIVITY POPOVER
// =========================================================================
window._fpHeatmapPinnedCell = null;

window.fpHideHeatmapDayPopover = function(forceUnpin = false) {
    const pop = document.getElementById('fp-heatmap-day-popover');
    if (!pop) return;
    if (!forceUnpin && pop.classList.contains('is-pinned')) return;
    pop.classList.remove('is-open', 'is-pinned');
    pop.classList.add('hidden');
    pop.setAttribute('aria-hidden', 'true');
    if (window._fpHeatmapPinnedCell) {
        window._fpHeatmapPinnedCell.classList.remove('is-selected');
        window._fpHeatmapPinnedCell = null;
    }
};

window.fpShowHeatmapDayPopover = function(cellEl, pinOnClick = false) {
    const pop = document.getElementById('fp-heatmap-day-popover');
    if (!pop || !cellEl) return;
    if (!pinOnClick && pop.classList.contains('is-pinned')) return;

    const dateKey = cellEl.getAttribute('data-fp-hm-date') || '';
    if (!dateKey) return;
    const h = Number(cellEl.getAttribute('data-fp-hm-h') || 0);
    const t = Number(cellEl.getAttribute('data-fp-hm-t') || 0);
    const f = Number(cellEl.getAttribute('data-fp-hm-f') || 0);
    const w = Number(cellEl.getAttribute('data-fp-hm-w') || 0);
    const score = Number(cellEl.getAttribute('data-fp-hm-score') || 0);

    let prettyDate = dateKey;
    try {
        const dt = new Date(`${dateKey}T12:00:00`);
        if (!isNaN(dt.getTime())) {
            prettyDate = dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
        }
    } catch (_) {}

    const tierLabel = score >= 7 ? 'Peak Flow' : score >= 5 ? 'High' : score >= 3 ? 'Moderate' : score >= 1 ? 'Light' : 'No Activity';
    const tierCol = score >= 1 ? 'var(--v-accent, #5f5bf6)' : 'var(--v-fg3, #64748b)';
    const tierBg = score >= 1 ? 'rgba(var(--v-accent-rgb, 95, 91, 246), 0.14)' : 'rgba(148, 163, 184, 0.14)';

    pop.innerHTML = `
        <div class="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b" style="border-color:var(--v-bdr)">
            <span class="text-[11px] font-extrabold truncate" style="color:var(--v-fg)">${escapeHtml(prettyDate)}</span>
            <span class="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full shrink-0" style="background:${tierBg};color:${tierCol};">${tierLabel}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5 text-[10.5px] tabular-nums">
            <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg border" style="border-color:var(--v-bdr);background:var(--v-bg0);">
                <i class="fa-solid fa-fire text-[10px]" style="color:var(--v-accent)"></i>
                <span class="font-bold">${h} Habit${h === 1 ? '' : 's'}</span>
            </div>
            <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg border" style="border-color:var(--v-bdr);background:var(--v-bg0);">
                <i class="fa-solid fa-list-check text-[10px] text-emerald-500"></i>
                <span class="font-bold">${t} Task${t === 1 ? '' : 's'}</span>
            </div>
            <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg border" style="border-color:var(--v-bdr);background:var(--v-bg0);">
                <i class="fa-solid fa-stopwatch text-[10px] text-amber-500"></i>
                <span class="font-bold">${f}m Focus</span>
            </div>
            <div class="flex items-center gap-1.5 px-2 py-1 rounded-lg border" style="border-color:var(--v-bdr);background:var(--v-bg0);">
                <i class="fa-solid fa-droplet text-[10px] text-sky-500"></i>
                <span class="font-bold">${w} ml</span>
            </div>
        </div>
    `;

    pop.classList.remove('hidden');
    pop.setAttribute('aria-hidden', 'false');
    if (pinOnClick) {
        if (window._fpHeatmapPinnedCell && window._fpHeatmapPinnedCell !== cellEl) {
            window._fpHeatmapPinnedCell.classList.remove('is-selected');
        }
        window._fpHeatmapPinnedCell = cellEl;
        cellEl.classList.add('is-selected');
        pop.classList.add('is-pinned');
    } else {
        pop.classList.remove('is-pinned');
    }

    const r = cellEl.getBoundingClientRect();
    const popW = pop.offsetWidth || 228;
    const popH = pop.offsetHeight || 96;
    const left = Math.max(10, Math.min(window.innerWidth - popW - 10, r.left + r.width / 2 - popW / 2));
    const aboveTop = r.top - popH - 10;
    const top = aboveTop >= 12 ? aboveTop : Math.min(window.innerHeight - popH - 10, r.bottom + 10);
    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    requestAnimationFrame(() => pop.classList.add('is-open'));
};

window.fpBindHeatmapUiPopover = function() {
    const card = document.getElementById('dashboard-yearly-heatmap-card');
    if (card && !card.dataset.hmPopoverBound) {
        card.dataset.hmPopoverBound = '1';
        card.addEventListener('pointerover', (e) => {
            const cell = e.target && e.target.closest ? e.target.closest('[data-fp-hm-date]') : null;
            if (cell) {
                window.fpShowHeatmapDayPopover(cell, false);
            }
        });
        card.addEventListener('pointerout', (e) => {
            const cell = e.target && e.target.closest ? e.target.closest('[data-fp-hm-date]') : null;
            if (!cell) return;
            const next = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-fp-hm-date]') : null;
            if (!next) {
                window.fpHideHeatmapDayPopover(false);
            }
        });
        card.addEventListener('click', (e) => {
            const cell = e.target && e.target.closest ? e.target.closest('[data-fp-hm-date]') : null;
            if (cell) {
                e.stopPropagation();
                if (window._fpHeatmapPinnedCell === cell) {
                    window.fpHideHeatmapDayPopover(true);
                } else {
                    window.fpShowHeatmapDayPopover(cell, true);
                }
            }
        });
    }

    if (!window._fpHeatmapDismissBound) {
        window._fpHeatmapDismissBound = true;
        const dismissPinned = (e) => {
            const pop = document.getElementById('fp-heatmap-day-popover');
            if (!pop || !pop.classList.contains('is-pinned')) return;
            if (e && e.target && e.target.closest && e.target.closest('[data-fp-hm-date]')) return;
            window.fpHideHeatmapDayPopover(true);
        };
        document.addEventListener('pointerdown', dismissPinned, true);
        document.addEventListener('keydown', () => window.fpHideHeatmapDayPopover(true), { passive: true });
        window.addEventListener('scroll', () => window.fpHideHeatmapDayPopover(true), { passive: true, capture: true });
    }
};

// =========================================================================
// REACT BITS PORT: ACTIVITY RIBBON INTERACTIVE ANALYTICS CURVE
// =========================================================================
window.fpRenderActivityRibbonInto = function(containerEl, dataPoints, options = {}) {
    if (!containerEl || !Array.isArray(dataPoints) || dataPoints.length === 0) return;
    const label = options.label || 'Daily Activity Score';
    const unit = options.unit || 'pts';
    const rounded = options.rounded !== false;
    const showGrid = options.showGrid !== false;
    const showDelta = options.showDelta !== false;
    const showRange = options.showRange !== false;
    const n = dataPoints.length;
    const clampIdx = (i) => Math.max(0, Math.min(n - 1, Math.round(i)));

    const values = dataPoints.map(p => Math.max(0, Number(p.value) || 0));
    const peak = values.reduce((m, v) => Math.max(m, v), 0) || 1;
    const order = 10 ** Math.floor(Math.log10(peak));
    const top = Math.max(1, Math.ceil(peak / order) * order);
    const last = n - 1;
    const ys = values.map(v => 100 - (v / top) * 100);
    const tangents = ys.map((v, i) => {
        const left = v - ys[i - 1];
        const right = ys[i + 1] - v;
        if (i === 0) return right;
        if (i === last) return left;
        return left * right > 0 ? (2 * left * right) / (left + right) : 0;
    });
    const step = 1000 / Math.max(1, last);
    const pathD = last === 0
        ? `M0 ${ys[0]}H1000`
        : ys.map((v, i) => {
            if (i === 0) return `M0 ${v}`;
            if (!rounded) return `L${i * step} ${v}`;
            return `C${(i - 2 / 3) * step} ${ys[i - 1] + tangents[i - 1] / 3} ${(i - 1 / 3) * step} ${v - tangents[i] / 3} ${i * step} ${v}`;
        }).join('');

    const sampleY = (f) => {
        if (last < 1) return ys[0] ?? 100;
        const i = Math.min(Math.floor(f * last), last - 1);
        const u = f * last - i;
        if (!rounded) return ys[i] + (ys[i + 1] - ys[i]) * u;
        return ys[i] + (ys[i + 1] - ys[i]) * u * u * (3 - 2 * u) + u * (1 - u) * ((1 - u) * tangents[i] - u * tangents[i + 1]);
    };

    const compactFmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
    const gradId = 'fp_ribbon_grad_' + Math.random().toString(36).slice(2, 8);
    const scaleVals = [top, Math.round((top / 2) * 10) / 10, 0];
    const rangeIndices = [...new Set([0, Math.floor(n / 2), n - 1])];
    let selected = clampIdx(typeof options.defaultIndex === 'number' ? options.defaultIndex : n - 1);

    containerEl.innerHTML = `
        <div class="activity-ribbon">
            <div class="activity-ribbon__header">
                <span class="activity-ribbon__label">
                    <i class="fa-solid fa-chart-simple text-xs" style="color:var(--ac-muted)"></i>
                    <span>${escapeHtml(label)}</span>
                </span>
                ${showDelta ? '<span id="fp-ribbon-delta-pill" class="activity-ribbon__delta hidden"></span>' : ''}
            </div>
            <div class="activity-ribbon__line">
                <span id="fp-ribbon-value" class="activity-ribbon__number tabular-nums">0</span>
                <span class="activity-ribbon__unit">${escapeHtml(unit)}</span>
            </div>
            <div class="activity-ribbon__chart">
                <div id="fp-ribbon-plot" role="slider" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${n - 1}" aria-valuenow="${selected}" tabindex="0" class="activity-ribbon__plot">
                    ${showGrid ? scaleVals.map((_, i) => `<span aria-hidden="true" class="activity-ribbon__guide" style="top:${i * 50}%"></span>`).join('') : ''}
                    <svg aria-hidden="true" class="activity-ribbon__curve" viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none">
                        <defs>
                            <linearGradient id="${gradId}" x1="0" x2="0" y1="0" y2="100" gradientUnits="userSpaceOnUse">
                                <stop stop-color="var(--ac-ink)" stop-opacity="0.38" />
                                <stop offset="1" stop-color="var(--ac-ink)" stop-opacity="0.02" />
                            </linearGradient>
                        </defs>
                        <path d="${pathD}" vector-effect="non-scaling-stroke" stroke="currentColor" opacity="0.22" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" />
                        <g id="fp-ribbon-active-clip">
                            <path d="${pathD}L1000 100H0Z" fill="url(#${gradId})" />
                            <path d="${pathD}" vector-effect="non-scaling-stroke" stroke="var(--ac-ink)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
                        </g>
                    </svg>
                    <div class="activity-ribbon__hairline" aria-hidden="true"></div>
                    <div class="activity-ribbon__point" aria-hidden="true"></div>
                    ${showRange ? rangeIndices.map(idx => {
                        const at = n === 1 ? 0.5 : idx / (n - 1);
                        return `<span aria-hidden="true" class="activity-ribbon__tick" style="left:${at * 100}%;transform:translateX(-${at * 100}%)">${escapeHtml(dataPoints[idx].label)}</span>`;
                    }).join('') : ''}
                    <span id="fp-ribbon-stamp" class="activity-ribbon__stamp" aria-hidden="true"></span>
                </div>
                ${showGrid ? `<div class="activity-ribbon__scale" aria-hidden="true">${scaleVals.map(v => `<span>${compactFmt.format(v)}</span>`).join('')}</div>` : ''}
            </div>
        </div>
    `;

    const plot = containerEl.querySelector('#fp-ribbon-plot');
    const numEl = containerEl.querySelector('#fp-ribbon-value');
    const stampEl = containerEl.querySelector('#fp-ribbon-stamp');
    const deltaEl = containerEl.querySelector('#fp-ribbon-delta-pill');
    const clipGroup = containerEl.querySelector('#fp-ribbon-active-clip');

    const updateSelection = (idx) => {
        selected = clampIdx(idx);
        const cur = dataPoints[selected];
        const frac = n > 1 ? selected / (n - 1) : 0.5;
        const yPct = sampleY(frac);
        if (plot) {
            plot.style.setProperty('--ac-x', `${frac * 100}%`);
            plot.style.setProperty('--ac-y', `${yPct}%`);
            plot.setAttribute('aria-valuenow', String(selected));
            plot.setAttribute('aria-valuetext', `${cur.label}, ${cur.value} ${unit}`);
        }
        if (clipGroup) {
            clipGroup.style.clipPath = `inset(-10% calc(100% - ${frac * 100}%) -10% -1%)`;
        }
        if (numEl) numEl.textContent = Number(cur.value || 0).toLocaleString();
        if (stampEl) stampEl.textContent = cur.label;
        if (deltaEl) {
            const prevVal = selected > 0 ? Number(dataPoints[selected - 1].value || 0) : 0;
            if (prevVal > 0) {
                const pct = ((cur.value - prevVal) / prevVal) * 100;
                deltaEl.classList.remove('hidden');
                deltaEl.setAttribute('data-up', pct >= 0 ? 'true' : 'false');
                deltaEl.textContent = `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
            } else {
                deltaEl.classList.add('hidden');
            }
        }
    };

    const pointFromEvent = (e) => {
        if (!plot) return;
        const b = plot.getBoundingClientRect();
        if (b.width > 0) {
            updateSelection(((n - 1) * (e.clientX - b.left)) / b.width);
        }
    };

    if (plot) {
        plot.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') plot.dataset.engaged = 'true'; });
        plot.addEventListener('pointerleave', (e) => { if (!plot.hasPointerCapture(e.pointerId)) plot.dataset.engaged = 'false'; });
        plot.addEventListener('pointerdown', (e) => {
            if (!e.isPrimary || e.button !== 0) return;
            plot.setPointerCapture(e.pointerId);
            plot.focus({ preventScroll: true });
            plot.dataset.engaged = 'true';
            pointFromEvent(e);
        });
        plot.addEventListener('pointermove', (e) => {
            if (e.pointerType === 'mouse' || plot.hasPointerCapture(e.pointerId)) pointFromEvent(e);
        });
        plot.addEventListener('keydown', (e) => {
            const map = {
                ArrowLeft: selected - 1, ArrowDown: selected - 1,
                ArrowRight: selected + 1, ArrowUp: selected + 1,
                Home: 0, End: n - 1
            };
            if (Object.prototype.hasOwnProperty.call(map, e.key)) {
                e.preventDefault();
                updateSelection(map[e.key]);
            }
        });
    }

    updateSelection(selected);
};

window.openActivityRibbonModal = function() {
    const modal = document.getElementById('fp-activity-ribbon-modal');
    const host = document.getElementById('fp-activity-ribbon-host');
    if (!modal || !host) return;
    const year = Number(window._fpDashboardHeatmapYear) || new Date().getFullYear();
    const yearLbl = document.getElementById('fp-ribbon-year-label');
    if (yearLbl) yearLbl.textContent = String(year);

    if (typeof window.renderDashboardYearlyHeatmap === 'function') {
        window.renderDashboardYearlyHeatmap();
    }
    const dayStats = (window._fpLatestDayStatsByYear && window._fpLatestDayStatsByYear[year]) || {};
    const now = new Date();
    const endDt = year === now.getFullYear() ? new Date(year, now.getMonth(), now.getDate()) : new Date(year, 11, 31);
    const series = [];
    for (let offset = 29; offset >= 0; offset--) {
        const d = new Date(endDt);
        d.setDate(endDt.getDate() - offset);
        if (d.getFullYear() !== year) continue;
        const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const info = dayStats[k];
        series.push({
            label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            value: info ? Number(info.score || 0) : 0
        });
    }
    if (series.length === 0) series.push({ label: String(year), value: 0 });
    modal.classList.remove('hidden');
    window.fpRenderActivityRibbonInto(host, series, { label: `Daily Activity Score (${series.length}d)`, unit: 'score pts' });
};

window.closeActivityRibbonModal = function() {
    const modal = document.getElementById('fp-activity-ribbon-modal');
    if (modal) modal.classList.add('hidden');
};

// =========================================================================
// CUSTOM IN-UI FOCUSPULSE DATE PICKER (Replaces Native OS Date Dialogs)
// =========================================================================
(function initFocusPulseDateTimePickers() {
    let activeDateInput = null;
    let activeDateAnchor = null;
    let allowEmptyDate = false;
    let viewYear = new Date().getFullYear();
    let viewMonth = new Date().getMonth();
    let datePopoverEl = null;

    let activeTimeInput = null;
    let activeTimeAnchor = null;
    let timePopoverEl = null;
    let tpHour12 = 9;
    let tpMinute = 0;
    let tpMeridiem = 'AM';

    const toIso = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    const parseIso = (val) => {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(val || '').trim());
        if (!m) return null;
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    };

    const parseTime24 = (val) => {
        const m = /^(\d{1,2}):(\d{2})$/.exec(String(val || '').trim());
        if (!m) return null;
        const h24 = Number(m[1]);
        const min = Number(m[2]);
        if (h24 < 0 || h24 > 23 || min < 0 || min > 59) return null;
        return { h24, min };
    };

    const formatDateDisplay = (iso) => {
        const parsed = parseIso(iso);
        if (!parsed) return 'No due date (2:00 PM daily)';
        const todayIso = toIso(new Date());
        const formatted = parsed.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
        if (iso === todayIso) return `${formatted} • Today`;
        return formatted;
    };

    const formatTimeDisplay = (hhmm) => {
        const parsed = parseTime24(hhmm);
        if (!parsed) return '--:-- -- (Optional)';
        const mer = parsed.h24 >= 12 ? 'PM' : 'AM';
        const h12 = (parsed.h24 % 12) || 12;
        return `${String(h12).padStart(2, '0')}:${String(parsed.min).padStart(2, '0')} ${mer}`;
    };

    const syncTriggerDisplays = () => {
        document.querySelectorAll('[data-fp-date-target]').forEach(btn => {
            const targetId = btn.getAttribute('data-fp-date-target');
            const inp = targetId ? document.getElementById(targetId) : null;
            const span = btn.querySelector('span') || document.getElementById(`${targetId}-display`);
            if (inp && span) {
                span.textContent = formatDateDisplay(inp.value);
                span.style.color = inp.value ? 'var(--v-fg)' : 'var(--v-fg2)';
            }
        });
        document.querySelectorAll('[data-fp-time-target]').forEach(btn => {
            const targetId = btn.getAttribute('data-fp-time-target');
            const inp = targetId ? document.getElementById(targetId) : null;
            const span = btn.querySelector('span') || document.getElementById(`${targetId}-display`);
            if (inp && span) {
                span.textContent = formatTimeDisplay(inp.value);
                span.style.color = inp.value ? 'var(--v-fg)' : 'var(--v-fg3)';
            }
        });
    };
    window.fpSyncDateTimeTriggerDisplays = syncTriggerDisplays;

    const enhanceNativeDateAndTimeInputs = (root = document) => {
        try {
            (root || document).querySelectorAll('input[type="date"], input[type="time"]').forEach(inp => {
                if (inp.dataset.fpPickerEnhanced === '1') return;
                if (inp.closest('.fp-native-picker-wrap')) return;
                inp.dataset.fpPickerEnhanced = '1';
                inp.readOnly = true;
                const isDate = inp.type === 'date';
                const wrap = document.createElement('div');
                wrap.className = 'fp-native-picker-wrap';
                const iconBtn = document.createElement('button');
                iconBtn.type = 'button';
                iconBtn.className = 'fp-native-picker-icon-btn';
                iconBtn.setAttribute('aria-label', isDate ? 'Open calendar' : 'Open time picker');
                iconBtn.innerHTML = isDate
                    ? '<i class="fa-regular fa-calendar text-xs"></i>'
                    : '<i class="fa-regular fa-clock text-xs"></i>';
                iconBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isDate) openDatePickerForInput(inp, wrap, inp.hasAttribute('data-fp-date-allow-empty'));
                    else openTimePickerForInput(inp, wrap);
                });
                if (inp.parentNode) {
                    inp.parentNode.insertBefore(wrap, inp);
                    wrap.appendChild(inp);
                    wrap.appendChild(iconBtn);
                }
            });
        } catch (_) {}
    };

    const ensureDatePopover = () => {
        if (datePopoverEl && document.body.contains(datePopoverEl)) return datePopoverEl;
        datePopoverEl = document.createElement('div');
        datePopoverEl.id = 'fp-datepicker-popover';
        datePopoverEl.className = 'fp-datepicker-popover hidden select-none';
        datePopoverEl.setAttribute('role', 'dialog');
        datePopoverEl.setAttribute('aria-label', 'Choose Date');
        datePopoverEl.addEventListener('pointerdown', (e) => e.stopPropagation());
        datePopoverEl.addEventListener('click', (e) => e.stopPropagation());
        document.body.appendChild(datePopoverEl);
        return datePopoverEl;
    };

    const ensureTimePopover = () => {
        if (timePopoverEl && document.body.contains(timePopoverEl)) return timePopoverEl;
        timePopoverEl = document.createElement('div');
        timePopoverEl.id = 'fp-timepicker-popover';
        timePopoverEl.className = 'fp-timepicker-popover hidden select-none';
        timePopoverEl.setAttribute('role', 'dialog');
        timePopoverEl.setAttribute('aria-label', 'Choose Time');
        timePopoverEl.addEventListener('pointerdown', (e) => e.stopPropagation());
        timePopoverEl.addEventListener('click', (e) => e.stopPropagation());
        document.body.appendChild(timePopoverEl);
        return timePopoverEl;
    };

    const closeDatePicker = () => {
        activeDateInput = null;
        activeDateAnchor = null;
        if (datePopoverEl) datePopoverEl.classList.add('hidden');
    };

    const closeTimePicker = () => {
        activeTimeInput = null;
        activeTimeAnchor = null;
        if (timePopoverEl) timePopoverEl.classList.add('hidden');
    };

    const positionFloatingPopover = (pop, anchor, approxW, approxH) => {
        if (!pop || !anchor) return;
        const rect = anchor.getBoundingClientRect();
        const pw = Math.min(approxW || 264, Math.max(200, window.innerWidth - 20));
        pop.style.width = `${pw}px`;
        const measuredH = pop.offsetHeight || approxH || 290;
        let left = rect.left;
        if (left + pw > window.innerWidth - 10) left = window.innerWidth - pw - 10;
        if (left < 10) left = 10;
        let top = rect.bottom + 6;
        if (top + measuredH > window.innerHeight - 10) {
            const aboveTop = rect.top - measuredH - 6;
            top = aboveTop >= 10 ? aboveTop : Math.max(10, window.innerHeight - measuredH - 10);
        }
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
    };

    const commitDate = (isoStr) => {
        if (!activeDateInput) return;
        const nextVal = String(isoStr || '').trim();
        if (nextVal) {
            const minStr = activeDateInput.getAttribute('min') || '';
            const maxStr = activeDateInput.getAttribute('max') || '';
            if (minStr && nextVal < minStr) return;
            if (maxStr && nextVal > maxStr) return;
        }
        activeDateInput.value = nextVal;
        syncTriggerDisplays();
        activeDateInput.dispatchEvent(new Event('input', { bubbles: true }));
        activeDateInput.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof window.playUiSound === 'function') window.playUiSound('tap');
        closeDatePicker();
    };

    const renderCalendar = () => {
        const pop = ensureDatePopover();
        if (!activeDateInput) return;
        const today = new Date();
        const todayIso = toIso(today);
        const selIso = parseIso(activeDateInput.value) ? activeDateInput.value : '';
        const minStr = activeDateInput.getAttribute('min') || '';
        const maxStr = activeDateInput.getAttribute('max') || '';
        const monthTitle = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

        const dayCells = [];
        for (let b = 0; b < firstDayOfWeek; b++) {
            dayCells.push('<span></span>');
        }
        for (let day = 1; day <= daysInMonth; day++) {
            const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isDisabled = Boolean((minStr && iso < minStr) || (maxStr && iso > maxStr));
            const isSel = selIso === iso;
            const isToday = todayIso === iso;
            dayCells.push(`
                <button type="button" data-fp-pick-date="${iso}" ${isDisabled ? 'disabled' : ''}
                    class="fp-dp-day ${isSel ? 'is-selected v-accent-btn' : ''} ${isToday && !isSel ? 'is-today' : ''}"
                    ${isSel ? 'style="background:var(--v-accent);color:var(--v-accent-fg);"' : ''}>
                    ${day}
                </button>
            `);
        }

        const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
        const plus7 = new Date(today); plus7.setDate(today.getDate() + 7);

        pop.innerHTML = `
            <div class="flex items-center justify-between gap-1 pb-2 mb-2 border-b" style="border-color:var(--v-bdr2)">
                <button type="button" data-fp-dp-nav="-1" class="w-7 h-7 rounded-lg flex items-center justify-center border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);" aria-label="Previous month">
                    <i class="fa-solid fa-chevron-left text-[10px]"></i>
                </button>
                <span class="text-xs font-extrabold tracking-tight" style="color:var(--v-fg)">${monthTitle}</span>
                <button type="button" data-fp-dp-nav="1" class="w-7 h-7 rounded-lg flex items-center justify-center border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);" aria-label="Next month">
                    <i class="fa-solid fa-chevron-right text-[10px]"></i>
                </button>
            </div>
            <div class="grid grid-cols-7 gap-1 text-center text-[9.5px] font-extrabold uppercase mb-1" style="color:var(--v-fg3)">
                <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
            </div>
            <div class="grid grid-cols-7 gap-1 text-center">
                ${dayCells.join('')}
            </div>
            <div class="flex items-center justify-between gap-1 pt-2.5 mt-2 border-t flex-wrap" style="border-color:var(--v-bdr2)">
                <button type="button" data-fp-pick-date="${todayIso}" class="flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-accent);">Today</button>
                <button type="button" data-fp-pick-date="${toIso(tomorrow)}" class="flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);">Tomorrow</button>
                <button type="button" data-fp-pick-date="${toIso(plus7)}" class="flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);">+7d</button>
                ${allowEmptyDate ? `<button type="button" data-fp-pick-date="" class="w-full mt-1 py-1 rounded-lg text-[10px] font-bold border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg2);">No due date (Daily 2:00 PM)</button>` : ''}
            </div>
        `;

        pop.querySelectorAll('[data-fp-dp-nav]').forEach(btn => {
            btn.addEventListener('click', () => {
                const delta = Number(btn.getAttribute('data-fp-dp-nav')) || 0;
                viewMonth += delta;
                if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
                else if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
                renderCalendar();
            });
        });
        pop.querySelectorAll('[data-fp-pick-date]').forEach(btn => {
            btn.addEventListener('click', () => commitDate(btn.getAttribute('data-fp-pick-date') || ''));
        });
    };

    const openDatePickerForInput = (inputEl, anchorEl = null, allowEmpty = false) => {
        if (!inputEl) return;
        closeTimePicker();
        activeDateInput = inputEl;
        activeDateAnchor = anchorEl || inputEl;
        allowEmptyDate = Boolean(allowEmpty);
        const parsed = parseIso(inputEl.value) || new Date();
        viewYear = parsed.getFullYear();
        viewMonth = parsed.getMonth();
        const pop = ensureDatePopover();
        pop.classList.remove('hidden');
        renderCalendar();
        positionFloatingPopover(pop, activeDateAnchor, 264, allowEmptyDate ? 330 : 296);
    };

    const commitTime = (hhmm) => {
        if (!activeTimeInput) return;
        activeTimeInput.value = hhmm;
        syncTriggerDisplays();
        activeTimeInput.dispatchEvent(new Event('input', { bubbles: true }));
        activeTimeInput.dispatchEvent(new Event('change', { bubbles: true }));
        if (typeof window.playUiSound === 'function') window.playUiSound('tap');
        closeTimePicker();
    };

    const to24HourString = () => {
        let h24 = tpHour12 % 12;
        if (tpMeridiem === 'PM') h24 += 12;
        return `${String(h24).padStart(2, '0')}:${String(tpMinute).padStart(2, '0')}`;
    };

    const renderTimePicker = () => {
        const pop = ensureTimePopover();
        if (!activeTimeInput) return;
        const hours = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
        const mins = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

        pop.innerHTML = `
            <div class="flex items-center justify-between gap-2 pb-2 mb-2 border-b" style="border-color:var(--v-bdr2)">
                <span class="text-xs font-extrabold" style="color:var(--v-fg)">
                    <i class="fa-regular fa-clock mr-1" style="color:var(--v-accent)"></i>
                    ${String(tpHour12).padStart(2, '0')}:${String(tpMinute).padStart(2, '0')} ${tpMeridiem}
                </span>
                <div class="inline-flex rounded-lg p-0.5 border" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                    <button type="button" data-fp-tp-mer="AM" class="px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${tpMeridiem === 'AM' ? 'v-accent-btn' : ''}" style="${tpMeridiem === 'AM' ? '' : 'color:var(--v-fg2);'}">AM</button>
                    <button type="button" data-fp-tp-mer="PM" class="px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${tpMeridiem === 'PM' ? 'v-accent-btn' : ''}" style="${tpMeridiem === 'PM' ? '' : 'color:var(--v-fg2);'}">PM</button>
                </div>
            </div>
            <div class="space-y-2">
                <div>
                    <p class="text-[9.5px] font-extrabold uppercase tracking-wider mb-1" style="color:var(--v-fg3)">Hour</p>
                    <div class="grid grid-cols-6 gap-1">
                        ${hours.map(h => `<button type="button" data-fp-tp-hr="${h}" class="fp-tp-pill ${tpHour12 === h ? 'is-selected' : ''}">${h}</button>`).join('')}
                    </div>
                </div>
                <div>
                    <div class="flex items-center justify-between mb-1">
                        <p class="text-[9.5px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Minute</p>
                        <div class="inline-flex items-center gap-1">
                            <button type="button" data-fp-tp-step="-1" class="w-5 h-5 rounded border text-[10px] font-bold flex items-center justify-center" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);">-</button>
                            <button type="button" data-fp-tp-step="1" class="w-5 h-5 rounded border text-[10px] font-bold flex items-center justify-center" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg);">+</button>
                        </div>
                    </div>
                    <div class="grid grid-cols-6 gap-1">
                        ${mins.map(m => `<button type="button" data-fp-tp-min="${m}" class="fp-tp-pill ${tpMinute === m ? 'is-selected' : ''}">${String(m).padStart(2, '0')}</button>`).join('')}
                    </div>
                </div>
                <div class="flex items-center justify-between gap-1.5 pt-2 border-t" style="border-color:var(--v-bdr2)">
                    <button type="button" data-fp-tp-clear="1" class="px-2.5 py-1.5 rounded-lg text-[10px] font-bold border hover:opacity-85 transition" style="border-color:var(--v-bdr2);background:var(--v-bg0);color:var(--v-fg2);">Clear</button>
                    <button type="button" data-fp-tp-apply="1" class="v-accent-btn flex-1 py-1.5 rounded-lg text-[10.5px] font-extrabold shadow-sm transition">Set Time</button>
                </div>
            </div>
        `;

        pop.querySelectorAll('[data-fp-tp-mer]').forEach(btn => {
            btn.addEventListener('click', () => {
                tpMeridiem = btn.getAttribute('data-fp-tp-mer') || 'AM';
                renderTimePicker();
            });
        });
        pop.querySelectorAll('[data-fp-tp-hr]').forEach(btn => {
            btn.addEventListener('click', () => {
                tpHour12 = Number(btn.getAttribute('data-fp-tp-hr')) || 12;
                renderTimePicker();
            });
        });
        pop.querySelectorAll('[data-fp-tp-min]').forEach(btn => {
            btn.addEventListener('click', () => {
                tpMinute = Number(btn.getAttribute('data-fp-tp-min')) || 0;
                renderTimePicker();
            });
        });
        pop.querySelectorAll('[data-fp-tp-step]').forEach(btn => {
            btn.addEventListener('click', () => {
                const delta = Number(btn.getAttribute('data-fp-tp-step')) || 0;
                tpMinute = (tpMinute + delta + 60) % 60;
                renderTimePicker();
            });
        });
        const clearBtn = pop.querySelector('[data-fp-tp-clear]');
        if (clearBtn) clearBtn.addEventListener('click', () => commitTime(''));
        const applyBtn = pop.querySelector('[data-fp-tp-apply]');
        if (applyBtn) applyBtn.addEventListener('click', () => commitTime(to24HourString()));
    };

    const openTimePickerForInput = (inputEl, anchorEl = null) => {
        if (!inputEl) return;
        closeDatePicker();
        activeTimeInput = inputEl;
        activeTimeAnchor = anchorEl || inputEl;
        const parsed = parseTime24(inputEl.value);
        if (parsed) {
            tpMeridiem = parsed.h24 >= 12 ? 'PM' : 'AM';
            tpHour12 = (parsed.h24 % 12) || 12;
            tpMinute = parsed.min;
        } else {
            const nowPlus = new Date(Date.now() + 30 * 60000);
            const h24 = nowPlus.getHours();
            tpMeridiem = h24 >= 12 ? 'PM' : 'AM';
            tpHour12 = (h24 % 12) || 12;
            tpMinute = Math.floor(nowPlus.getMinutes() / 5) * 5;
        }
        const pop = ensureTimePopover();
        pop.classList.remove('hidden');
        renderTimePicker();
        positionFloatingPopover(pop, activeTimeAnchor, 264, 290);
    };

    document.addEventListener('click', (e) => {
        const dateTriggerBtn = e.target.closest('[data-fp-date-target]');
        if (dateTriggerBtn) {
            e.preventDefault();
            e.stopPropagation();
            const targetId = dateTriggerBtn.getAttribute('data-fp-date-target');
            const targetInp = targetId ? document.getElementById(targetId) : null;
            if (targetInp) {
                if (activeDateInput === targetInp && datePopoverEl && !datePopoverEl.classList.contains('hidden')) {
                    closeDatePicker();
                } else {
                    openDatePickerForInput(targetInp, dateTriggerBtn, dateTriggerBtn.hasAttribute('data-fp-date-allow-empty'));
                }
            }
            return;
        }

        const timeTriggerBtn = e.target.closest('[data-fp-time-target]');
        if (timeTriggerBtn) {
            e.preventDefault();
            e.stopPropagation();
            const targetId = timeTriggerBtn.getAttribute('data-fp-time-target');
            const targetInp = targetId ? document.getElementById(targetId) : null;
            if (targetInp) {
                if (activeTimeInput === targetInp && timePopoverEl && !timePopoverEl.classList.contains('hidden')) {
                    closeTimePicker();
                } else {
                    openTimePickerForInput(targetInp, timeTriggerBtn);
                }
            }
            return;
        }

        const targetInput = e.target.closest('input[type="date"], input[type="time"]');
        if (targetInput) {
            e.preventDefault();
            e.stopPropagation();
            const anchor = targetInput.closest('.fp-native-picker-wrap') || targetInput;
            if (targetInput.type === 'date') openDatePickerForInput(targetInput, anchor, targetInput.hasAttribute('data-fp-date-allow-empty'));
            else openTimePickerForInput(targetInput, anchor);
            return;
        }

        if (datePopoverEl && !datePopoverEl.classList.contains('hidden') && !datePopoverEl.contains(e.target)) {
            closeDatePicker();
        }
        if (timePopoverEl && !timePopoverEl.classList.contains('hidden') && !timePopoverEl.contains(e.target)) {
            closeTimePicker();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (datePopoverEl && !datePopoverEl.classList.contains('hidden')) {
            closeDatePicker();
            return;
        }
        if (timePopoverEl && !timePopoverEl.classList.contains('hidden')) {
            closeTimePicker();
            return;
        }
        const taskModal = document.getElementById('task-inline-form-view');
        if (taskModal && !taskModal.classList.contains('hidden') && typeof toggleTaskInlineForm === 'function') {
            toggleTaskInlineForm(false);
        }
    });

    window.addEventListener('resize', () => {
        if (activeDateAnchor && datePopoverEl && !datePopoverEl.classList.contains('hidden')) {
            positionFloatingPopover(datePopoverEl, activeDateAnchor, 264, allowEmptyDate ? 330 : 296);
        }
        if (activeTimeAnchor && timePopoverEl && !timePopoverEl.classList.contains('hidden')) {
            positionFloatingPopover(timePopoverEl, activeTimeAnchor, 264, 290);
        }
    });

    const pickerDomObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
            if (m.addedNodes && m.addedNodes.length) {
                for (const node of m.addedNodes) {
                    if (node.nodeType === 1) enhanceNativeDateAndTimeInputs(node);
                }
            }
        }
    });
    if (document.body) {
        pickerDomObserver.observe(document.body, { childList: true, subtree: true });
        enhanceNativeDateAndTimeInputs(document);
        syncTriggerDisplays();
    } else {
        document.addEventListener('DOMContentLoaded', () => {
            if (document.body) pickerDomObserver.observe(document.body, { childList: true, subtree: true });
            enhanceNativeDateAndTimeInputs(document);
            syncTriggerDisplays();
        });
    }

    window.openFocusPulseDatePicker = openDatePickerForInput;
    window.closeFocusPulseDatePicker = closeDatePicker;
    window.openFocusPulseTimePicker = openTimePickerForInput;
    window.closeFocusPulseTimePicker = closeTimePicker;
})();
