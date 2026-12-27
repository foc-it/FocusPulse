window.continueAsGuest = function() {
    try {
        localStorage.removeItem('focuspulse_explicitly_logged_out');
        localStorage.setItem('focuspulse_explicitly_logged_out', 'false');
    } catch(e) {}
    if (!window.appState) window.appState = {};
    window.appState.userType = 'guest';
    window.appState.lastLoginMethod = 'guest';
    if (!window.appState.user) window.appState.user = {};
    if (!window.appState.user.name || ['Scholar', 'Guest', 'Guest Scholar', 'Student Scholar'].includes(window.appState.user.name.trim())) {
        const savedGuest = (typeof getSavedLocalGuestName === 'function') ? getSavedLocalGuestName() : '';
        window.appState.user.name = (savedGuest && !['Scholar', 'Guest', 'Guest Scholar', 'Student Scholar'].includes(savedGuest.trim())) ? savedGuest.trim() : '';
    }
    saveState(true);
    if (!window.appState.hasCompletedOnboarding) {
        openOnboardingWizard('step_a', false);
    } else {
        if (typeof window.snapshotLastAccountSummary === 'function') {
            window.snapshotLastAccountSummary(window.appState, 'guest');
        }
        window.continueToDashboard();
    }
};

window.continueToDashboard = function() {
    try {
        localStorage.removeItem('focuspulse_explicitly_logged_out');
        localStorage.setItem('focuspulse_explicitly_logged_out', 'false');
    } catch(e) {}
    if (!window.appState) window.appState = {};
    window.appState.hasCompletedOnboarding = true;
    if (!window.appState.userType) {
        window.appState.userType = window.appState.authEmail ? 'authenticated' : 'guest';
    }
    saveState(true);
    closeOnboardingShell(true);
    if (typeof switchAppView === 'function') {
        const dashTarget = (typeof window.resolveInitialWebDashboardTarget === 'function')
            ? window.resolveInitialWebDashboardTarget()
            : { viewName: 'home', canonical: 'Focus', subSelector: '' };
        window.appState.activeSection = dashTarget.viewName || 'home';
        switchAppView(dashTarget.viewName || 'home', false, true, dashTarget.canonical || '');
    }
    if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    if (typeof window.updateUI === 'function') window.updateUI();

    const isAuthedNow = window.appState.userType === 'authenticated';
    const curUserNm = (window.appState.user?.name || '').trim();
    const validUserNm = (curUserNm && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(curUserNm)) ? curUserNm : '';
    const greetName = isAuthedNow
        ? validUserNm
        : ((typeof getSavedLocalGuestName === 'function' ? getSavedLocalGuestName() : '') || validUserNm || '');
    if (typeof showNotification === 'function') {
        showNotification(
            greetName ? ("Welcome back, " + greetName.split(' ')[0] + "! 👋") : "Welcome back! 👋",
            "Your workspace is ready. Let's make today count!",
            "success"
        );
    }
    if (typeof window.promptEnableMobileNotificationsIfNeeded === 'function') {
        setTimeout(() => window.promptEnableMobileNotificationsIfNeeded(), 650);
    }
};

window._fpMobileNotifPromptedThisSession = false;
window.promptEnableMobileNotificationsIfNeeded = function() {
    try {
        if (window._fpMobileNotifPromptedThisSession) return;
        const isMobileNative = Boolean(window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function' && window.AndroidBridge.isAndroidNative());
        if (!isMobileNative) return;
        if (!window.appState || window.appState.userType !== 'authenticated') return;

        const osPermGranted = typeof window.AndroidBridge.checkNotificationPermission === 'function'
            ? Boolean(window.AndroidBridge.checkNotificationPermission())
            : true;
        const appEnabled = window.appState.notificationsEnabled !== false;
        if (osPermGranted && appEnabled) return;

        window._fpMobileNotifPromptedThisSession = true;
        if (typeof window.fpConfirmDialog === 'function') {
            window.fpConfirmDialog({
                title: 'Enable Notifications 🔔',
                message: 'Notifications are currently disabled on this device. Enable notifications so you receive Pomodoro alerts, due task reminders, and habit check-ins.',
                confirmLabel: 'Enable Notifications',
                cancelLabel: 'Later',
                tone: 'accent',
                onConfirm: () => {
                    if (typeof window.requestBrowserNotificationPermission === 'function') {
                        window.requestBrowserNotificationPermission(false);
                    } else if (window.AndroidBridge?.requestNotificationPermission) {
                        window.appState.notificationsEnabled = true;
                        if (typeof saveState === 'function') saveState();
                        window.AndroidBridge.requestNotificationPermission();
                    }
                }
            });
        } else if (typeof window.requestBrowserNotificationPermission === 'function') {
            window.requestBrowserNotificationPermission(false);
        }
    } catch (e) {}
};

// ==========================================
// FocusPulse - Animated Startup, Auth & Casual Personal Onboarding Engine (onboarding.js)
// ==========================================

const ONBOARDING_STEPS_ORDER = ['step_a', 'step_b', 'step_c', 'step_d', 'step_e', 'step_f'];

const QUICK_SUBJECT_SUGGESTIONS = [
    { name: 'English', code: 'EN', color: '#ef4444' },
    { name: 'Biology', code: 'BI', color: '#10b981' },
    { name: 'Languages', code: 'LA', color: '#06b6d4' },
    { name: 'Mathematics', code: 'MA', color: '#5f5bf6' },
    { name: 'Programming', code: 'PR', color: '#10b981' },
    { name: 'Physics', code: 'PH', color: '#f97316' },
    { name: 'History', code: 'HI', color: '#eab308' },
    { name: 'Chemistry', code: 'CH', color: '#eab308' },
    { name: 'Data Structures', code: 'DS', color: '#06b6d4' },
    { name: 'AI & ML', code: 'AI', color: '#d946ef' },
    { name: 'Literature', code: 'LI', color: '#8b5cf6' },
    { name: 'Digital Electronics', code: 'DE', color: '#8b5cf6' }
];

const QUICK_HABIT_SUGGESTIONS = [
    { name: 'Wake Up on Time', category: 'Productivity', icon: '⏰', color: 'amber', targetPerWeek: 7 },
    { name: 'Morning Hydration (Drink 1 Glass)', category: 'Health', icon: '💧', color: 'blue', targetPerWeek: 7 },
    { name: 'Sleep on Time', category: 'Health', icon: '😴', color: 'blue', targetPerWeek: 7 },
    { name: 'Read for 20 Minutes', category: 'Learning', icon: '📚', color: 'violet', targetPerWeek: 5 },
    { name: "Revise Today's Lessons", category: 'Learning', icon: '📝', color: 'amber', targetPerWeek: 5 },
    { name: 'Exercise or Stretch (30 mins)', category: 'Fitness', icon: '💪', color: 'emerald', targetPerWeek: 4 },
    { name: 'Deep Work Session (No Phone)', category: 'Productivity', icon: '⚡', color: 'amber', targetPerWeek: 5 },
    { name: 'Evening Mindfulness (10 mins)', category: 'Mindfulness', icon: '🧘', color: 'rose', targetPerWeek: 7 },
    { name: 'Plan Tomorrow Today', category: 'Productivity', icon: '📋', color: 'emerald', targetPerWeek: 7 },
    { name: 'Eat a Healthy Meal', category: 'Health', icon: '🥗', color: 'emerald', targetPerWeek: 7 }
];

const QUICK_PERSONAL_TASK_SUGGESTIONS = [
    { title: 'Pay electricity bill today.', category: 'Personal' },
    { title: 'Book a doctor appointment.', category: 'Health' },
    { title: 'Renew subscription.', category: 'Personal' },
    { title: 'Schedule vehicle servicing.', category: 'Personal' },
    { title: "Remember friend's birthday.", category: 'Personal' }
];

let startupSequenceTimers = [];
let startupCompletedThisSession = false;
const COURSE_DISTINCT_PALETTE = [
    '#5f5bf6', '#10b981', '#f97316', '#8b5cf6', '#06b6d4',
    '#ec4899', '#eab308', '#ef4444', '#14b8a6', '#6366f1',
    '#f43f5e', '#84cc16'
];
let obSelectedCourseColor = '';
let obLastTaskAddedFeedback = '';
let obLastHabitAddedFeedback = '';
let obSelectedStudyPreset = 'Balanced Weekdays';

function getSavedLocalGuestName() {
    try {
        const directGuest = (localStorage.getItem('focuspulse_guest_profile_name') || localStorage.getItem('focuspulse_guest_name') || '').trim();
        if (directGuest && directGuest !== 'Guest' && directGuest !== 'Student Scholar' && directGuest !== 'Student') {
            return directGuest;
        }
    } catch (e) {}
    return '';
}

function saveLocalGuestName(nameVal) {
    const clean = String(nameVal || '').trim();
    if (!clean || clean === 'Guest' || clean === 'Student Scholar') return;
    if (window.appState && window.appState.user) {
        window.appState.user.name = clean;
        window.appState.user.isCustomName = true;
    }
    try {
        localStorage.setItem('focuspulse_guest_profile_name', clean);
        localStorage.setItem('focuspulse_guest_name', clean);
        const userRec = {
            name: clean,
            subjects: (window.appState && window.appState.user && window.appState.user.subjects) || '',
            avatarDataUrl: (window.appState && window.appState.user && window.appState.user.avatarDataUrl) || '',
            isCustomName: true
        };
        if (window.fpSecureStorage?.setJson) window.fpSecureStorage.setJson('focuspulse_custom_user', userRec);
        else localStorage.setItem('focuspulse_custom_user', JSON.stringify(userRec));
    } catch (e) {}
}

window.handleOnboardingStepANameInput = function(nameVal) {
    saveLocalGuestName(nameVal);
    const clean = String(nameVal || '').trim();
    const errEl = document.getElementById('ob-step-a-name-error');
    const nameInput = document.getElementById('ob-step-a-name');
    if (clean) {
        if (errEl) errEl.classList.add('hidden');
        if (nameInput) nameInput.style.borderColor = '';
    }
    const initials = clean ? clean.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'FP';
    const initEl = document.getElementById('ob-step-a-initials');
    if (initEl && (!window.appState?.user?.avatarDataUrl)) {
        initEl.innerText = initials;
    }
    if (typeof refreshOnboardingWelcomeUI === 'function') {
        refreshOnboardingWelcomeUI();
    }
};

function clearStartupTimers() {
    startupSequenceTimers.forEach(t => clearTimeout(t));
    startupSequenceTimers = [];
}

function isReducedMotionOrPerfActive() {
    const mediaReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const perfActive = Boolean(window.appState && window.appState.performanceMode);
    return mediaReduced || perfActive;
}

// =========================================================================
// 1. ANIMATED STARTUP SCREEN — RUNS ON EVERY APPLICATION LAUNCH (~1.5s)
// =========================================================================
function hasReturningDashboardSession() {
    if (!window.appState) return false;
    try {
        if (localStorage.getItem('focuspulse_explicitly_logged_out') === 'true') return false;
    } catch (e) {}
    const hasAuthedSession = Boolean(
        window.appState.userType === 'authenticated' &&
        window.appState.authEmail &&
        window.appState.hasCompletedOnboarding
    );
    const hasActiveGuestSession = Boolean(
        window.appState.userType === 'guest' &&
        window.appState.hasCompletedOnboarding
    );
    return hasAuthedSession || hasActiveGuestSession;
}

function runEveryLaunchStartupSequence() {
    if (startupCompletedThisSession) {
        routeAfterStartupScreen();
        return;
    }
    const overlay = document.getElementById('fp-startup-overlay');
    // For returning sessions, silently pre-mount the dashboard BEHIND the splash overlay so there is zero landing blink,
    // while keeping launch animation ultra-fast (~420ms).
    if (hasReturningDashboardSession()) {
        closeOnboardingShell();
        const preRouteTarget = (typeof window.resolveInitialWebDashboardTarget === 'function')
            ? window.resolveInitialWebDashboardTarget()
            : { viewName: 'home', canonical: 'Focus', subSelector: '' };
        if (window.appState) window.appState.activeSection = preRouteTarget.viewName || 'home';
        if (typeof switchAppView === 'function') switchAppView(preRouteTarget.viewName || 'home', false, true, preRouteTarget.canonical || '');
        if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
        if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    }

    if (!overlay) {
        routeAfterStartupScreen();
        return;
    }

    clearStartupTimers();
    overlay.classList.remove('hidden', 'fp-startup-stage-logo', 'fp-startup-stage-reveal', 'fp-startup-stage-exit');
    overlay.style.display = 'flex';

    const fastMode = isReducedMotionOrPerfActive();
    const logoRevealDelayMs = fastMode ? 30 : 380;
    const finishDelayMs = fastMode ? 240 : 2150;

    // Wait for first painted frame so Tauri reveals an already-maximized painted surface cleanly without titlebar or black blink
    const startReveal = () => {
        if (window.__TAURI__?.core?.invoke) {
            window.__TAURI__.core.invoke('window_ready_to_show').catch(() => {});
        }
        overlay.classList.add('fp-startup-stage-logo');
        startupSequenceTimers.push(setTimeout(() => {
            if (overlay) overlay.classList.add('fp-startup-stage-reveal');
        }, logoRevealDelayMs));
        startupSequenceTimers.push(setTimeout(() => {
            finishStartupAnimationAndRoute();
        }, finishDelayMs));
    };

    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => requestAnimationFrame(startReveal));
    } else {
        startReveal();
    }

    // Fallback safety timer: guarantees screen can never stall on startup overlay
    startupSequenceTimers.push(setTimeout(() => {
        if (overlay && !overlay.classList.contains('hidden')) {
            finishStartupAnimationAndRoute();
        }
    }, 3600));
}

function finishStartupAnimationAndRoute() {
    clearStartupTimers();
    const overlay = document.getElementById('fp-startup-overlay');
    if (overlay) {
        overlay.classList.add('fp-startup-stage-logo', 'fp-startup-stage-reveal');
    }
    try {
        routeAfterStartupScreen();
    } catch(err) {
        console.error("Routing error after startup:", err);
    }
    if (overlay) {
        overlay.classList.add('fp-startup-stage-exit');
        overlay.style.pointerEvents = 'none';
        const exitDelay = isReducedMotionOrPerfActive() ? 60 : 480;
        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.style.display = 'none';
            startupCompletedThisSession = true;
        }, exitDelay);
    }
}

function skipStartupAnimationNow() {
    finishStartupAnimationAndRoute();
}

window.runEveryLaunchStartupSequence = runEveryLaunchStartupSequence;
window.finishStartupAnimationAndRoute = finishStartupAnimationAndRoute;
window.skipStartupAnimationNow = skipStartupAnimationNow;

// =========================================================================
// 2. SMART FIRST-LAUNCH & RETURNING-USER ROUTING ENGINE
// =========================================================================
function routeAfterStartupScreen() {
    if (!window.appState) {
        if (typeof loadState === 'function') loadState();
        if (!window.appState) return;
    }
    if (typeof checkDailyHydrationReset === 'function') {
        checkDailyHydrationReset();
    }
    updateReturningUserHomeGreeting();
    updateOnboardingAccountStatusUI();
    if (window.appState.userType === 'authenticated' && typeof window.creditDailyStreak === 'function') {
        window.creditDailyStreak("Daily App Login");
    }

    // If user was not explicitly logged out on last use, directly open dashboard (respecting deep-linked URL section) with zero landing flash
    if (hasReturningDashboardSession()) {
        closeOnboardingShell();
        const routeTarget = (typeof window.resolveInitialWebDashboardTarget === 'function')
            ? window.resolveInitialWebDashboardTarget()
            : { viewName: 'home', canonical: 'Focus', subSelector: '' };
        window.appState.activeSection = routeTarget.viewName || 'home';
        switchAppView(routeTarget.viewName || 'home', false, true, routeTarget.canonical || '');
        if (routeTarget.subSelector) {
            setTimeout(() => {
                document.querySelector(routeTarget.subSelector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
        }
        return;
    }

    // Otherwise show Welcome Landing Page with Sign In & Sign Up options
    openOnboardingAuthScreen('welcome');
}

window.handlePostAuthRouting = function(user, isNewSignup = false) {
    if (!window.appState) return;
    if (window.appState.userType !== 'authenticated') {
        const savedGuest = getSavedLocalGuestName();
        if (savedGuest && (!window.appState.user.name || window.appState.user.name === 'Guest' || window.appState.user.name === 'Student Scholar')) {
            window.appState.user.name = savedGuest;
            window.appState.user.isCustomName = true;
        }
    }
    updateReturningUserHomeGreeting();
    updateOnboardingAccountStatusUI();
    if (window.appState.userType === 'authenticated' && typeof window.creditDailyStreak === 'function') {
        window.creditDailyStreak("Daily App Login");
    }

    // When signing into an existing account (!isNewSignup), NEVER ask landing onboarding questions — go straight to dashboard!
    if (!isNewSignup || window.appState.hasCompletedOnboarding) {
        window.appState.hasCompletedOnboarding = true;
        window.appState.onboardingStep = 'done';
        saveState(true);
        closeOnboardingShell();
        if (typeof window.updateUI === 'function') window.updateUI();
        const routeTarget = (typeof window.resolveInitialWebDashboardTarget === 'function')
            ? window.resolveInitialWebDashboardTarget()
            : { viewName: 'home', canonical: 'Focus', subSelector: '' };
        window.appState.activeSection = routeTarget.viewName || 'home';
        switchAppView(routeTarget.viewName || 'home', false, true, routeTarget.canonical || '');
        if (routeTarget.subSelector) {
            setTimeout(() => {
                document.querySelector(routeTarget.subSelector)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 120);
        }
        if (typeof window.promptEnableMobileNotificationsIfNeeded === 'function') {
            setTimeout(() => window.promptEnableMobileNotificationsIfNeeded(), 650);
        }
        return;
    }

    const resumeStep = ONBOARDING_STEPS_ORDER.includes(window.appState.onboardingStep)
        ? window.appState.onboardingStep
        : 'step_a';
    openOnboardingWizard(resumeStep, false);
};

function updateReturningUserHomeGreeting() {
    if (!window.appState) return;
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? 'Good morning' : (hour < 17 ? 'Good afternoon' : 'Good evening');

    const isAuthedGreet = window.appState.userType === 'authenticated';
    const curGreetNm = (window.appState.user && window.appState.user.name) ? window.appState.user.name.trim() : '';
    const hasCurValidNm = curGreetNm && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(curGreetNm);
    const rawName = hasCurValidNm
        ? curGreetNm
        : (!isAuthedGreet ? (typeof getSavedLocalGuestName === 'function' ? getSavedLocalGuestName() : '') : '');
    const cleanRawName = (rawName || '').trim();
    const hasPersonalName = Boolean(cleanRawName && !['Student Scholar', 'Student', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(cleanRawName));
    const firstName = hasPersonalName ? cleanRawName.split(' ')[0] : '';

    const eyebrowEl = document.getElementById('home-greeting-eyebrow');
    const titleEl = document.getElementById('home-greeting-heading');
    const nameSpan = document.getElementById('home-greeting-name');
    const subEl = document.getElementById('home-greeting-subtitle');

    if (eyebrowEl) {
        eyebrowEl.innerText = `${timeGreeting} • FocusPulse Studio`;
    }
    if (nameSpan) {
        nameSpan.innerText = firstName;
    }
    if (titleEl) {
        titleEl.innerHTML = firstName
            ? `Welcome back, <span id="home-greeting-name">${escapeHtml(firstName)}</span>! 👋`
            : `Welcome back! <span id="home-greeting-name" class="hidden"></span>👋`;
    }
    if (subEl) {
        const pendingCnt = (window.appState.tasks || []).filter(t => !t.completed).length;
        const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : '';
        const habitsLeft = (window.appState.habits || []).filter(h => !(h.logs && h.logs[todayKey])).length;
        if (pendingCnt > 0 || habitsLeft > 0) {
            subEl.innerText = `Ready to pick up where you left off? You have ${pendingCnt} pending task${pendingCnt === 1 ? '' : 's'} and ${habitsLeft} habit${habitsLeft === 1 ? '' : 's'} queued for today.`;
        } else {
            subEl.innerText = `Ready to pick up where you left off? Start a deep focus session or review your study plan.`;
        }
    }
    const nowDate = new Date();
    const weekdayEl = document.getElementById('home-greeting-weekday');
    const dateMonthEl = document.getElementById('home-greeting-date-month');
    const dateDayEl = document.getElementById('home-greeting-date-day');
    if (weekdayEl) {
        weekdayEl.textContent = nowDate.toLocaleDateString('en-US', { weekday: 'long' });
    }
    if (dateMonthEl) {
        dateMonthEl.textContent = nowDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    }
    if (dateDayEl) {
        dateDayEl.textContent = String(nowDate.getDate());
    }
}

function updateOnboardingAccountStatusUI() {
    if (!window.appState) return;
    const hasAuthed = localStorage.getItem('focuspulse_has_authed_account') === 'true';
    const savedEmail = localStorage.getItem('focuspulse_auth_email');
    if (hasAuthed && savedEmail && window.appState.userType !== 'authenticated') {
        window.appState.userType = 'authenticated';
        window.appState.authEmail = savedEmail;
    }
    const isAuthed = Boolean(window.currentFirebaseUser || window.appState.userType === 'authenticated');
    const isGuest = Boolean(!isAuthed && window.appState.userType === 'guest');
    const hasActiveProfile = isAuthed || isGuest;
    const badgeEl = document.getElementById('account-mode-pill-badge');
    if (badgeEl) {
        if (isAuthed) {
            const emailStr = window.currentFirebaseUser?.email || window.appState.authEmail || 'Cloud Synced';
            const hasGoogleProv = Boolean(
                (Array.isArray(window.currentFirebaseUser?.providerData) && window.currentFirebaseUser.providerData.some(p => p && p.providerId === 'google.com')) ||
                (!Array.isArray(window.currentFirebaseUser?.providerData) && window.appState.lastLoginMethod === 'google')
            );
            const methodText = hasGoogleProv ? 'Google' : 'Email & Password';
            const methodIcon = hasGoogleProv ? 'fa-brands fa-google' : 'fa-solid fa-envelope';
            badgeEl.innerHTML = `<i class="${methodIcon} mr-1"></i> ${methodText} (${escapeHtml(emailStr)})`;
            badgeEl.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 mx-auto sm:mx-0 w-fit';
        } else if (isGuest) {
            badgeEl.innerHTML = `<i class="fa-solid fa-user-clock mr-1"></i> Guest Profile (Local)`;
            badgeEl.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 mx-auto sm:mx-0 w-fit';
        } else {
            badgeEl.innerHTML = `<i class="fa-solid fa-lock mr-1"></i> Authentication Required`;
            badgeEl.className = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30 mx-auto sm:mx-0 w-fit';
        }
    }

    const guestLinkBtn = document.getElementById('profile-guest-link-email-btn');
    if (guestLinkBtn) {
        guestLinkBtn.classList.toggle('hidden', !isGuest);
    }

    const guestModalLogoutWrap = document.getElementById('account-guest-logout-wrap');
    if (guestModalLogoutWrap) {
        guestModalLogoutWrap.classList.toggle('hidden', !isGuest);
    }

    // Morph "Sign In / Sign Up" button into "Logout" button for authenticated OR Guest active profiles
    const morphBtns = document.querySelectorAll('#profile-auth-action-btn, .fp-auth-morph-trigger');
    morphBtns.forEach(btn => {
        if (hasActiveProfile) {
            btn.className = 'fp-auth-morph-trigger fp-auth-morph-btn fp-auth-morph-btn--logout px-3 py-1 rounded-full text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm';
            btn.innerHTML = `<i class="fa-solid fa-arrow-right-from-bracket text-[10px]"></i> <span>Logout</span>`;
            btn.title = isGuest ? 'Logout of Guest Profile' : 'Sync & Logout of Account';
            btn.onclick = () => {
                if (typeof window.firebaseLogout === 'function') window.firebaseLogout();
            };
        } else {
            btn.className = 'fp-auth-morph-trigger fp-auth-morph-btn v-accent-btn px-3 py-1 rounded-full text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm';
            btn.innerHTML = `<i class="fa-solid fa-user-shield text-[10px]"></i> <span>Sign In / Sign Up</span>`;
            btn.title = 'Sign In or Sign Up';
            btn.onclick = () => {
                openOnboardingAuthScreen('signin');
            };
        }
    });
}
window.updateOnboardingAccountStatusUI = updateOnboardingAccountStatusUI;

function closeOnboardingShell(force = false) {
    const shell = document.getElementById('fp-onboarding-shell');
    document.documentElement.classList.remove('fp-onboarding-active');
    if (!shell) return;
    shell.classList.add('hidden');
}
window.closeOnboardingShell = closeOnboardingShell;

// =========================================================================
// 3. WELCOME & AUTHENTICATION SCREENS ('welcome', 'signin', 'signup', 'forgot')
// =========================================================================
let authScreenSource = null; // 'profile' | 'settings' | 'welcome' | null

window.handleAuthBackNavigation = function() {
    if (!window.appState || window.appState.userType !== 'authenticated' || !window.appState.authEmail) {
        openOnboardingAuthScreen('signin');
        return;
    }
    if (authScreenSource === 'profile' || (typeof activeMainTab !== 'undefined' && activeMainTab === 'account')) {
        authScreenSource = null;
        closeOnboardingShell();
        if (typeof switchAppView === 'function') switchAppView('account', false);
        return;
    }
    if (authScreenSource === 'settings' || (typeof activeMainTab !== 'undefined' && activeMainTab === 'settings')) {
        authScreenSource = null;
        closeOnboardingShell();
        if (typeof switchAppView === 'function') switchAppView('settings', false);
        return;
    }
    closeOnboardingShell();
};

let _fpMobileEntryStage = 'getstarted'; // 'getstarted' | 'login'

window.setMobileOnboardingEntryStage = function(stageName = 'getstarted') {
    _fpMobileEntryStage = (stageName === 'login') ? 'login' : 'getstarted';
    renderOnboardingAuthView('welcome');
};

window.fpOnboardingBackFromAuth = function() {
    const isWinDesk = (typeof isWindowsDesktopExeRuntime === 'function' && isWindowsDesktopExeRuntime());
    const isMobileFlow = !isWinDesk && ((typeof isAndroidOrMobileRuntime === 'function' && isAndroidOrMobileRuntime()) || window.innerWidth < 768);
    if (isMobileFlow) {
        _fpMobileEntryStage = 'login';
        openOnboardingAuthScreen('welcome', 'back-to-login');
        return;
    }
    openOnboardingAuthScreen('welcome');
};

function openOnboardingAuthScreen(mode = 'welcome', source = null) {
    if (source === 'reset') {
        authScreenSource = null;
    } else if (source && source !== 'back-to-login') {
        authScreenSource = source;
    } else if (!source && typeof activeMainTab !== 'undefined' && activeMainTab === 'account') {
        authScreenSource = 'profile';
    } else if (!source && typeof activeMainTab !== 'undefined' && activeMainTab === 'settings') {
        authScreenSource = 'settings';
    }

    if (mode === 'welcome') {
        window._fpGuestLinkIntent = false;
        if (source !== 'back-to-login') {
            _fpMobileEntryStage = 'getstarted';
        }
    }

    const shell = document.getElementById('fp-onboarding-shell');
    if (!shell) return;
    const ov = document.getElementById('fp-startup-overlay');
    if (ov) {
        ov.classList.add('hidden');
        ov.style.pointerEvents = 'none';
    }
    document.documentElement.classList.add('fp-onboarding-active');
    shell.classList.remove('hidden');
    shell.style.pointerEvents = 'auto';
    if (!window.appState.hasCompletedOnboarding) {
        window.appState.onboardingStep = mode;
        saveState();
    }
    renderOnboardingAuthView(mode);
}

window.setOnboardingAuthLoading = function(isLoading, labelText = 'Working...') {
    const btn = document.getElementById('ob-auth-submit-btn');
    if (!btn) return;
    btn.disabled = Boolean(isLoading);
    if (isLoading) {
        btn.dataset.origHtml = btn.innerHTML;
        btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i><span>${escapeHtml(labelText)}</span>`;
    } else if (btn.dataset.origHtml) {
        btn.innerHTML = btn.dataset.origHtml;
    }
};

window.setGoogleAuthUiState = function(isLoading, labelText = 'Connecting to Google...', onCancelFn = null) {
    const googleBtns = document.querySelectorAll('button[onclick*="firebaseLoginGoogle"]');
    googleBtns.forEach((btn) => {
        btn.disabled = Boolean(isLoading);
        btn.style.opacity = isLoading ? '0.72' : '';
        btn.style.cursor = isLoading ? 'wait' : '';
        if (isLoading) {
            if (!btn.dataset.fpOrigHtml) btn.dataset.fpOrigHtml = btn.innerHTML;
            btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin text-xs shrink-0"></i><span>${escapeHtml(labelText)}</span>`;
        } else if (btn.dataset.fpOrigHtml) {
            btn.innerHTML = btn.dataset.fpOrigHtml;
            delete btn.dataset.fpOrigHtml;
        }
    });

    const cancelBanner = document.getElementById('fp-google-cancel-banner') || document.getElementById('ob-auth-error-banner');
    if (cancelBanner) {
        if (isLoading && typeof onCancelFn === 'function') {
            window._fpActiveGoogleCancelFn = onCancelFn;
            cancelBanner.dataset.fpGoogleCancel = '1';
            cancelBanner.className = "p-3 rounded-2xl text-xs font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 flex items-center justify-between gap-2";
            cancelBanner.innerHTML = `<span class="flex items-center gap-2"><i class="fa-solid fa-arrow-up-right-from-square text-[11px]"></i><span>${escapeHtml(labelText)}</span></span><button type="button" data-fp-click="cancelActiveGoogleAuth" class="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-500 font-bold text-[11px] hover:opacity-85 shrink-0">Cancel</button>`;
            cancelBanner.classList.remove('hidden');
            cancelBanner.style.display = 'flex';
        } else if (!isLoading && cancelBanner.dataset.fpGoogleCancel === '1') {
            window._fpActiveGoogleCancelFn = null;
            delete cancelBanner.dataset.fpGoogleCancel;
            cancelBanner.classList.add('hidden');
            cancelBanner.style.display = '';
            cancelBanner.innerHTML = '';
        }
    }
};

function toggleObPasswordVisibility(inputId, iconId) {
    const input = document.getElementById(inputId);
    const icon = document.getElementById(iconId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    if (icon) {
        icon.className = isPass ? 'fa-regular fa-eye-slash text-xs leading-none' : 'fa-regular fa-eye text-xs leading-none';
    }
}


function startGuestOnboardingFlow() {
    showNotification("Sign In Required 🔒", "Please sign in or create an account to use FocusPulse.", "info");
    openOnboardingAuthScreen('signup');
}

function skipSetupAndGoHomeNow() {
    if (!window.appState || window.appState.userType !== 'authenticated') {
        showNotification("Account Required 🔒", "Please sign in or create an account to access the dashboard.", "warning");
        openOnboardingAuthScreen('signin');
        return;
    }
    closeOnboardingShell();
    switchAppView('home', false);
}

function completeLocalAccountFallback() {}

async function handleOnboardingSignInSubmit(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const email = (document.getElementById('ob-signin-email')?.value || '').trim();
    const pass = document.getElementById('ob-signin-password')?.value || '';
    const errEl = document.getElementById('ob-auth-error-banner');
    if (errEl) {
        errEl.classList.add('hidden');
        errEl.innerText = '';
    }

    if (!email || !pass) {
        showError("Please enter both your email address and password.");
        return;
    }

    if (typeof window.firebaseLoginEmail === 'function') {
        await window.firebaseLoginEmail(email, pass, true);
    }
}

async function handleOnboardingSignUpSubmit(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    const name = (document.getElementById('ob-signup-name')?.value || '').trim();
    const email = (document.getElementById('ob-signup-email')?.value || '').trim();
    const pass = document.getElementById('ob-signup-password')?.value || '';
    const confirmPass = document.getElementById('ob-signup-confirm')?.value || '';
    const termsChecked = document.getElementById('ob-signup-terms')?.checked !== false;
    const errEl = document.getElementById('ob-auth-error-banner');
    if (errEl) {
        errEl.classList.add('hidden');
        errEl.innerText = '';
    }

    if (!name || name.length < 1) {
        showError("Please enter your name to create your account.");
        const nameInput = document.getElementById('ob-signup-name');
        if (nameInput) nameInput.focus();
        return;
    }
    if (!email || !email.includes('@')) {
        showError("Please enter a valid email address.");
        return;
    }
    if (!pass || pass.length < 6) {
        showError("Password must be at least 6 characters long.");
        return;
    }
    if (pass !== confirmPass) {
        showError("Passwords do not match. Please re-enter your password.");
        return;
    }
    if (!termsChecked) {
        showError("Please acknowledge the privacy & license terms to create an account.");
        return;
    }

    if (typeof window.firebaseSignupEmail === 'function') {
        await window.firebaseSignupEmail(name, email, pass, true);
    }
}

async function handleOnboardingForgotSubmit(e) {
    if (e) e.preventDefault();
    const email = (document.getElementById('ob-forgot-email')?.value || '').trim();
    const errEl = document.getElementById('ob-auth-error-banner');
    if (errEl) errEl.classList.add('hidden');

    if (!email || !email.includes('@')) {
        if (errEl) {
            errEl.innerText = "Please enter the email address associated with your account.";
            errEl.classList.remove('hidden');
        }
        return;
    }

    if (typeof window.firebaseResetPassword === 'function') {
        const ok = await window.firebaseResetPassword(email);
        if (ok && errEl) {
            errEl.className = "p-3 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30";
            errEl.innerText = `Password reset link sent to ${email}! Check your inbox and return to Sign In.`;
            errEl.classList.remove('hidden');
        }
    }
}

function renderOnboardingAuthView(mode = 'welcome') {
    const stage = document.getElementById('fp-onboarding-stage');
    const topProgressWrap = document.getElementById('fp-onboarding-top-progress');
    const topShellHeader = document.getElementById('fp-ob-shell-header');
    if (!stage) return;
    if (topProgressWrap) topProgressWrap.classList.add('hidden');
    if (topShellHeader) topShellHeader.classList.toggle('hidden', mode === 'welcome');

    // -------------------------------------------------------------------------
    // 1. SIGN IN SCREEN
    // -------------------------------------------------------------------------
    if (mode === 'signin') {
        stage.innerHTML = `
            <div class="fp-ob-card space-y-5">
                <div class="flex items-center justify-between">
                    <button type="button" data-fp-click="fpOnboardingBackFromAuth" class="text-xs font-bold flex items-center gap-1.5 hover:opacity-80 transition" style="color:var(--v-fg2)">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i>
                        <span>Back</span>
                    </button>
                    <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">Sign In</span>
                </div>

                <div class="space-y-1.5">
                    <div class="flex items-center -space-x-1.5 mb-1">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <span class="text-[10px] pl-2.5 font-bold" style="color:var(--v-fg2)">Join 13,000+ members</span>
                    </div>
                    <h2 class="text-2xl sm:text-3xl font-black tracking-tight" style="color:var(--v-fg)">Welcome back 👋</h2>
                    <p class="text-xs sm:text-sm font-medium leading-relaxed" style="color:var(--v-fg2)">Sign in to automatically restore your cloud-synced tasks, courses, habits, and profile.</p>
                </div>

                <button type="button" data-fp-click="firebaseLoginGoogle" data-fp-arg0="true" data-fp-argtypes="bool" class="w-full py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2.5 shadow-sm bg-white dark:bg-white/10 text-slate-800 dark:text-white border-slate-200 dark:border-white/20">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Continue with Google</span>
                </button>

                <div class="relative flex items-center justify-center my-1">
                    <div class="border-t w-full" style="border-color:var(--v-bdr)"></div>
                    <span class="bg-inherit px-3 text-[10px] font-bold uppercase tracking-wider absolute" style="color:var(--v-fg3);background:var(--v-bg2);">or sign in with email</span>
                </div>

                <form data-fp-submit="handleOnboardingSignInSubmit" data-fp-arg0="$ev" data-fp-argtypes="$ev" class="space-y-4 text-xs">
                    <div>
                        <label for="ob-signin-email" class="block font-bold mb-1.5" style="color:var(--v-fg2)">Email Address</label>
                        <input type="email" id="ob-signin-email" required placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-xl font-semibold focus:outline-none">
                    </div>
                    <div>
                        <div class="flex items-center justify-between mb-1.5">
                            <label for="ob-signin-password" class="font-bold" style="color:var(--v-fg2)">Password</label>
                            <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="forgot" class="text-[11px] font-bold hover:underline" style="color:var(--v-accent)">Forgot password?</button>
                        </div>
                        <div class="relative">
                            <input type="password" id="ob-signin-password" required placeholder="Enter your password" class="w-full px-3.5 py-2.5 pr-10 rounded-xl font-semibold focus:outline-none">
                            <button type="button" data-fp-click="toggleObPasswordVisibility" data-fp-arg0="ob-signin-password" data-fp-arg1="ob-signin-eye" class="fp-password-eye-btn" aria-label="Show or hide password">
                                <i id="ob-signin-eye" class="fa-regular fa-eye text-xs leading-none"></i>
                            </button>
                        </div>
                    </div>

                    <div id="ob-auth-error-banner" class="hidden p-3 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30"></div>

                    <button type="submit" id="ob-auth-submit-btn" class="v-accent-btn w-full py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg transition flex items-center justify-center gap-2">
                        <span>Sign In &amp; Restore Workspace</span>
                        <i class="fa-solid fa-arrow-right text-xs"></i>
                    </button>
                </form>

                <div class="pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signup" class="font-bold hover:underline" style="color:var(--v-accent)">
                        New to FocusPulse? Create an Account →
                    </button>
                    <button type="button" data-fp-click="fpOnboardingBackFromAuth" class="font-medium hover:underline" style="color:var(--v-fg3)">
                        Back to Start
                    </button>
                </div>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // 2. SIGN UP SCREEN
    // -------------------------------------------------------------------------
    if (mode === 'signup') {
        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="flex items-center justify-between">
                    <button type="button" data-fp-click="fpOnboardingBackFromAuth" class="text-xs font-bold flex items-center gap-1.5 hover:opacity-80 transition" style="color:var(--v-fg2)">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i>
                        <span>Back</span>
                    </button>
                    <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">Sign Up</span>
                </div>

                <div class="space-y-1">
                    <div class="flex items-center -space-x-1.5 mb-1">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <img class="w-6 h-6 rounded-full border border-white/50" src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=64&h=64&fit=crop&crop=faces" alt="Avatar">
                        <span class="text-[10px] pl-2.5 font-bold" style="color:var(--v-fg2)">Join 13,000+ members</span>
                    </div>
                    <h2 class="text-2xl sm:text-3xl font-black tracking-tight" style="color:var(--v-fg)">Create your space ✨</h2>
                    <p class="text-xs sm:text-sm font-medium leading-relaxed" style="color:var(--v-fg2)">Set up your account, then we'll personalize your courses, tasks, habits, and rhythm in a quick 1-minute walkthrough.</p>
                </div>

                <button type="button" data-fp-click="firebaseLoginGoogle" data-fp-arg0="true" data-fp-argtypes="bool" class="w-full py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2.5 shadow-sm bg-white dark:bg-white/10 text-slate-800 dark:text-white border-slate-200 dark:border-white/20">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Sign up with Google</span>
                </button>

                <div class="relative flex items-center justify-center my-0.5">
                    <div class="border-t w-full" style="border-color:var(--v-bdr)"></div>
                    <span class="bg-inherit px-3 text-[10px] font-bold uppercase tracking-wider absolute" style="color:var(--v-fg3);background:var(--v-bg2);">or sign up with email</span>
                </div>

                <form data-fp-submit="handleOnboardingSignUpSubmit" data-fp-arg0="$ev" data-fp-argtypes="$ev" class="space-y-3 text-xs">
                    <div>
                        <label for="ob-signup-name" class="block font-bold mb-1" style="color:var(--v-fg2)">Your Name <span class="text-rose-500">*</span></label>
                        <input type="text" id="ob-signup-name" required placeholder="Enter your name..." class="w-full px-3.5 py-2.5 rounded-xl font-semibold focus:outline-none">
                    </div>
                    <div>
                        <label for="ob-signup-email" class="block font-bold mb-1" style="color:var(--v-fg2)">Email Address *</label>
                        <input type="email" id="ob-signup-email" required placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-xl font-semibold focus:outline-none">
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label for="ob-signup-password" class="block font-bold mb-1" style="color:var(--v-fg2)">Password *</label>
                            <div class="relative">
                                <input type="password" id="ob-signup-password" required minlength="6" placeholder="Min. 6 characters" class="w-full px-3.5 py-2.5 pr-10 rounded-xl font-semibold focus:outline-none">
                                <button type="button" data-fp-click="toggleObPasswordVisibility" data-fp-arg0="ob-signup-password" data-fp-arg1="ob-signup-eye" class="fp-password-eye-btn" aria-label="Show or hide password">
                                    <i id="ob-signup-eye" class="fa-regular fa-eye text-xs leading-none"></i>
                                </button>
                            </div>
                        </div>
                        <div>
                            <label for="ob-signup-confirm" class="block font-bold mb-1" style="color:var(--v-fg2)">Confirm Password *</label>
                            <input type="password" id="ob-signup-confirm" required minlength="6" placeholder="Repeat password" class="w-full px-3.5 py-2.5 rounded-xl font-semibold focus:outline-none">
                        </div>
                    </div>

                    <label class="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                        <input type="checkbox" id="ob-signup-terms" checked class="mt-0.5 w-4 h-4 rounded accent-indigo-600">
                        <span class="text-[11px] leading-snug" style="color:var(--v-fg2)">I agree to FocusPulse terms and privacy-first local + cloud storage.</span>
                    </label>

                    <div id="ob-auth-error-banner" class="hidden p-3 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30"></div>

                    <button type="submit" id="ob-auth-submit-btn" class="v-accent-btn w-full py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg transition flex items-center justify-center gap-2">
                        <span>Create Account &amp; Personalize</span>
                        <i class="fa-solid fa-arrow-right text-xs"></i>
                    </button>
                </form>

                <div class="pt-3 border-t flex flex-wrap items-center justify-between gap-2 text-xs" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signin" class="font-bold hover:underline" style="color:var(--v-accent)">
                        Already have an account? Sign In →
                    </button>
                    <button type="button" data-fp-click="fpOnboardingBackFromAuth" class="font-medium hover:underline" style="color:var(--v-fg3)">
                        Back to Start
                    </button>
                </div>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // 3. FORGOT PASSWORD SCREEN (Sets new password to [Name]@123)
    // -------------------------------------------------------------------------
    if (mode === 'forgot') {
        stage.innerHTML = `
            <div class="fp-ob-card space-y-5">
                <div class="flex items-center justify-between">
                    <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signin" class="text-xs font-bold flex items-center gap-1.5 hover:opacity-80 transition" style="color:var(--v-fg2)">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i>
                        <span>Back to Sign In</span>
                    </button>
                    <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">Password Reset</span>
                </div>

                <div class="space-y-1.5">
                    <h2 class="text-2xl font-black tracking-tight" style="color:var(--v-fg)">Reset your password 🔑</h2>
                    <p class="text-xs sm:text-sm font-medium leading-relaxed" style="color:var(--v-fg2)">Enter your registered email address to receive a secure password reset link via Firebase.</p>
                </div>

                <form data-fp-submit="handleOnboardingForgotSubmit" data-fp-arg0="$ev" data-fp-argtypes="$ev" class="space-y-3.5 text-xs">
                    <div>
                        <label for="ob-forgot-email" class="block font-bold mb-1.5" style="color:var(--v-fg2)">Account Email</label>
                        <input type="email" id="ob-forgot-email" required placeholder="you@example.com" class="w-full px-3.5 py-2.5 rounded-xl font-semibold focus:outline-none">
                    </div>
                    <div id="ob-auth-error-banner" class="hidden"></div>
                    <button type="submit" id="ob-auth-submit-btn" class="v-accent-btn w-full py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg transition">
                        Reset Password
                    </button>
                </form>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // 4. WELCOME & LANDING SCREEN ('welcome') — Flow Arc Animated Edition
    // -------------------------------------------------------------------------
    let lastAccount = null;
    try {
        if (window.fpSecureStorage?.getJson) {
            lastAccount = window.fpSecureStorage.getJson('focuspulse_last_logged_in_account', null);
        } else {
            const raw = localStorage.getItem('focuspulse_last_logged_in_account');
            if (raw) lastAccount = JSON.parse(raw);
        }
    } catch (e) {}

    const isAuthed = Boolean(window.appState && window.appState.userType === 'authenticated' && window.appState.authEmail);
    // Only treat Guest as an active landing profile if they actually completed launching setup
    const isGuest = Boolean(window.appState && window.appState.userType === 'guest' && window.appState.hasCompletedOnboarding === true);
    const hasCompletedLastAcc = Boolean(
        lastAccount &&
        (lastAccount.userType !== 'guest' || lastAccount.hasCompletedOnboarding === true) &&
        (lastAccount.email || lastAccount.userType === 'guest' || lastAccount.name)
    );
    if (!isGuest && window.appState && window.appState.userType === 'guest' && !window.appState.hasCompletedOnboarding) {
        try {
            if (lastAccount && lastAccount.userType === 'guest' && !lastAccount.hasCompletedOnboarding) {
                localStorage.removeItem('focuspulse_last_logged_in_account');
                lastAccount = null;
            }
        } catch (e) {}
    }
    const rawUserNm = (window.appState?.user?.name || '').trim();
    const isGenericUserNm = !rawUserNm || ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(rawUserNm);
    const savedGuestName = (isGuest && typeof getSavedLocalGuestName === 'function') ? getSavedLocalGuestName() : '';
    const cleanSavedGuest = ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar'].includes(savedGuestName.trim()) ? '' : savedGuestName.trim();
    const authedName = isAuthed ? (!isGenericUserNm ? rawUserNm : '') : cleanSavedGuest;
    const authedEmail = isAuthed ? (window.appState?.authEmail || '').trim() : 'Local Workspace Profile';
    const avatarDataUrl = (isAuthed || isGuest) ? (window.appState?.user?.avatarDataUrl || '').trim() : '';
    const initials = (authedName || authedEmail).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';

    // Compute live Flow Arc momentum metrics
    const st = window.appState || {};
    const focusMins = Number(st.focusMinutesLogged || 0);
    const focusStr = focusMins >= 60 ? `${Math.floor(focusMins / 60)}h ${focusMins % 60}m` : `${focusMins}m`;
    const allTasks = Array.isArray(st.tasks) ? st.tasks : [];
    const doneTasks = allTasks.filter(t => t.completed).length;
    const allHabits = Array.isArray(st.habits) ? st.habits : [];
    const bestStreak = Math.max(Number(st.bestStreak || 0), Number(st.streakCount || 0));
    const waterMl = Number(st.waterIntakeMl || 0);
    const momentumScore = Math.min(100, Math.max(18, Math.round((focusMins * 0.5) + (doneTasks * 12) + (bestStreak * 8) + (allHabits.length * 6))));
    const arcDashOffset = Math.round(126 - (126 * (momentumScore / 100)));
    const personaTitle = bestStreak >= 7 ? 'Streak Guardian' : (focusMins >= 120 ? 'Deep Work Architect' : (doneTasks >= 5 ? 'Goal Crusher' : 'Mindful Scholar'));

    const buildAuthControlsHtml = () => {
        const hasProfileCard = Boolean(isGuest || isAuthed || hasCompletedLastAcc);
        if (!hasProfileCard) {
            return `
                <button type="button" data-fp-click="firebaseLoginGoogle" data-fp-arg0="true" data-fp-argtypes="bool" class="w-full py-3.5 px-4 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2.5 shadow-md bg-white dark:bg-white/10 text-slate-800 dark:text-white border-slate-200 dark:border-white/20">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Continue with Google</span>
                </button>
                <div class="mt-1 fp-external-link-hide-mobile">
                    <button type="button" data-fp-click="openGoogleExternalAuthModal" class="text-[11px] font-semibold text-slate-500 hover:text-indigo-500 hover:underline flex items-center justify-center gap-1.5 mx-auto">
                        <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                        <span>Open in external browser or copy link</span>
                    </button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signup" class="v-accent-btn py-3 px-3.5 rounded-2xl font-extrabold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-lg">
                        <i class="fa-solid fa-user-plus"></i>
                        <span>Create New Account</span>
                    </button>
                    <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signin" class="py-3 px-3.5 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2 shadow-sm" style="background:var(--v-bg0);border-color:var(--v-bdr3);color:var(--v-fg);">
                        <i class="fa-solid fa-envelope" style="color:var(--v-accent)"></i>
                        <span>Sign in with Email</span>
                    </button>
                </div>

                <div class="pt-0.5 text-center">
                    <button type="button" id="ob-welcome-guest-btn" data-fp-click="continueAsGuest" class="text-[11px] font-medium hover:underline opacity-70 hover:opacity-100 transition" style="color:var(--v-fg3);">
                        Continue as Guest
                    </button>
                </div>
            `;
        }

        const useActive = isGuest || isAuthed;
        const pIsGuest = isGuest || (!isAuthed && lastAccount && (lastAccount.lastLoginMethod === 'guest' || lastAccount.userType === 'guest'));
        const pMethod = useActive
            ? (isGuest ? 'guest' : (st.lastLoginMethod || 'email'))
            : (lastAccount?.lastLoginMethod || (pIsGuest ? 'guest' : 'email'));
        const pMethodLabel = pMethod === 'google' ? 'Google' : (pMethod === 'guest' ? 'Guest' : 'Email & Password');
        const pMethodBadgeCls = pMethod === 'google'
            ? 'border-blue-500/30 text-blue-500 bg-blue-500/10'
            : (pMethod === 'guest' ? 'border-amber-500/30 text-amber-500 bg-amber-500/10' : 'border-indigo-500/30 text-indigo-400 bg-indigo-500/10');
        const pMethodIcon = pMethod === 'google' ? 'fa-brands fa-google' : (pMethod === 'guest' ? 'fa-solid fa-user-clock' : 'fa-solid fa-envelope');

        const rawSavedNm = (lastAccount?.name || '').trim();
        const cleanSavedNm = ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(rawSavedNm) ? '' : rawSavedNm;
        const pSub = pIsGuest ? 'Local Guest Profile' : (useActive ? authedEmail : (lastAccount?.email || 'Saved Account'));
        const pName = (useActive ? authedName : cleanSavedNm) || (pIsGuest ? 'Guest Profile' : pSub);
        const pAvatar = useActive ? avatarDataUrl : (lastAccount?.avatarDataUrl || '');
        const pInit = pName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';

        const pStats = useActive ? {
            streakCount: Number(st.streakCount || 0),
            tasksDone: doneTasks,
            totalTasks: allTasks.length,
            habitsCount: allHabits.length,
            focusMins
        } : (lastAccount?.stats || { streakCount: 0, tasksDone: 0, totalTasks: 0, habitsCount: 0, focusMins: 0 });
        const pFocusStr = pStats.focusMins >= 60 ? `${Math.floor(pStats.focusMins / 60)}h ${pStats.focusMins % 60}m` : `${Number(pStats.focusMins || 0)}m`;

        const primaryActionName = useActive ? 'continueToDashboard' : 'quickSignInLastAccount';
        const removeActionName = pIsGuest ? 'confirmRemoveGuestProfile' : 'confirmRemoveAccountFromDevice';

        return `
            <div id="ob-welcome-profile-card" class="p-3.5 rounded-2xl border text-left backdrop-blur-md space-y-2.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                <div class="flex flex-wrap items-center justify-between gap-2.5">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <div id="ob-welcome-avatar" class="w-10 h-10 rounded-full flex items-center justify-center font-black text-white shrink-0 shadow-md overflow-hidden border" style="background:linear-gradient(135deg, var(--v-accent, #6366f1) 0%, var(--v-secondary, #22d3ee) 100%);border-color:rgba(255,255,255,0.25);">
                            ${(typeof window.fpSanitizeImageUrl === 'function' ? window.fpSanitizeImageUrl(pAvatar) : pAvatar)
                                ? `<img src="${escapeHtml(typeof window.fpSanitizeImageUrl === 'function' ? window.fpSanitizeImageUrl(pAvatar) : pAvatar)}" alt="Profile Picture" class="w-full h-full object-cover rounded-full">`
                                : `<span>${escapeHtml(pInit)}</span>`
                            }
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span id="ob-welcome-name" class="text-xs font-black truncate" style="color:var(--v-fg)">${escapeHtml(pName)}</span>
                                <span id="ob-welcome-method-badge" class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 shrink-0 ${pMethodBadgeCls}">
                                    <i class="${pMethodIcon} text-[9px]"></i>
                                    <span>${pMethodLabel}</span>
                                </span>
                            </div>
                            <div id="ob-welcome-email" class="text-[10px] font-medium truncate" style="color:var(--v-fg3)">${escapeHtml(pSub)}</div>
                        </div>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                        ${pIsGuest ? `
                            <button type="button" id="ob-row-link-email-btn" data-fp-click="linkEmailForListedGuest" class="px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold border transition hover:opacity-90 flex items-center gap-1" style="background:var(--v-bg2);border-color:var(--v-accent);color:var(--v-accent);">
                                <i class="fa-solid fa-link text-[9px]"></i>
                                <span>Link Email</span>
                            </button>
                            <button type="button" id="ob-row-login-btn" data-fp-click="loginListedGuestProfile" class="v-accent-btn px-3 py-1.5 rounded-xl text-[11px] font-extrabold shadow-sm transition flex items-center gap-1">
                                <i class="fa-solid fa-right-to-bracket text-[9px]"></i>
                                <span>Login</span>
                            </button>
                        ` : `
                            <button type="button" id="ob-row-signin-btn" data-fp-click="${primaryActionName}" class="v-accent-btn px-3 py-1.5 rounded-xl text-[11px] font-extrabold shadow-sm transition flex items-center gap-1">
                                <i class="fa-solid fa-right-to-bracket text-[9px]"></i>
                                <span>Sign In</span>
                            </button>
                        `}
                        <button type="button" data-fp-click="${removeActionName}" class="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition" title="Remove profile from this device" aria-label="Remove profile from this device">
                            <i class="fa-solid fa-xmark text-xs"></i>
                        </button>
                    </div>
                </div>

                <div class="grid grid-cols-4 gap-1.5 pt-2 border-t text-center tabular-nums" style="border-color:var(--v-bdr);">
                    <div class="px-1.5 py-1 rounded-xl" style="background:var(--v-bg2);">
                        <div class="text-[9px] font-bold uppercase" style="color:var(--v-fg3)">Streak</div>
                        <div class="text-[11px] font-black text-amber-500">${Number(pStats.streakCount || 0)}d</div>
                    </div>
                    <div class="px-1.5 py-1 rounded-xl" style="background:var(--v-bg2);">
                        <div class="text-[9px] font-bold uppercase" style="color:var(--v-fg3)">Tasks</div>
                        <div class="text-[11px] font-black text-emerald-500">${Number(pStats.tasksDone || 0)}/${Number(pStats.totalTasks || 0)}</div>
                    </div>
                    <div class="px-1.5 py-1 rounded-xl" style="background:var(--v-bg2);">
                        <div class="text-[9px] font-bold uppercase" style="color:var(--v-fg3)">Habits</div>
                        <div class="text-[11px] font-black" style="color:var(--v-accent)">${Number(pStats.habitsCount || 0)}</div>
                    </div>
                    <div class="px-1.5 py-1 rounded-xl" style="background:var(--v-bg2);">
                        <div class="text-[9px] font-bold uppercase" style="color:var(--v-fg3)">Focus</div>
                        <div class="text-[11px] font-black text-sky-500">${pFocusStr}</div>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                <button type="button" id="ob-another-account-btn" data-fp-click="firebaseLoginGoogle" data-fp-arg0="true" data-fp-argtypes="bool" class="py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2 shadow-sm bg-white dark:bg-white/10 text-slate-800 dark:text-white border-slate-200 dark:border-white/20">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>Sign in Another Account</span>
                </button>
                <button type="button" id="ob-create-account-btn" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signup" class="v-accent-btn py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm transition flex items-center justify-center gap-2 shadow-lg">
                    <i class="fa-solid fa-user-plus"></i>
                    <span>Create New Account</span>
                </button>
            </div>

            <button type="button" id="ob-long-email-signin-btn" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signin" class="w-full py-3.5 px-4 rounded-2xl font-extrabold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2 shadow-sm" style="background:var(--v-bg0);border-color:var(--v-bdr3);color:var(--v-fg);">
                <i class="fa-solid fa-envelope" style="color:var(--v-accent)"></i>
                <span>Sign In with Another Email</span>
            </button>

            ${(isAuthed || isGuest) ? `
                <div class="pt-0.5 flex items-center justify-center">
                    <button type="button" data-fp-click="firebaseLogout" class="text-xs font-semibold hover:underline flex items-center gap-1 text-rose-500">
                        <i class="fa-solid fa-arrow-right-from-bracket text-[10px]"></i>
                        <span>${isGuest ? 'Logout Guest Session' : 'Sign Out Current Session'}</span>
                    </button>
                </div>
            ` : `
                <div class="pt-0.5 flex items-center justify-center gap-4">
                    <button type="button" data-fp-click="openGoogleExternalAuthModal" class="fp-external-link-hide-mobile text-[11px] font-semibold text-slate-500 hover:text-indigo-500 hover:underline flex items-center gap-1">
                        <i class="fa-solid fa-arrow-up-right-from-square text-[10px]"></i>
                        <span>External Google Link</span>
                    </button>
                    ${!pIsGuest ? `
                        <button type="button" data-fp-click="continueAsGuest" class="text-[11px] font-semibold hover:underline flex items-center gap-1" style="color:var(--v-fg3)">
                            <i class="fa-solid fa-user-clock text-[10px]"></i>
                            <span>Continue as Guest</span>
                        </button>
                    ` : ''}
                </div>
            `}
        `;
    };

    const isWinDesk = (typeof isWindowsDesktopExeRuntime === 'function' && isWindowsDesktopExeRuntime());
    const isMobileFlow = !isWinDesk && ((typeof isAndroidOrMobileRuntime === 'function' && isAndroidOrMobileRuntime()) || window.innerWidth < 768);

    if (isMobileFlow && _fpMobileEntryStage === 'getstarted') {
        stage.innerHTML = `
            <div class="fp-ob-card fp-ob-welcome-card fp-mobile-getstarted-card text-center space-y-5">
                <div class="fp-arc-stagger-1 flex flex-col items-center pt-1">
                    <div class="fp-logo-box fp-ob-welcome-logo relative w-14 h-14 rounded-2xl flex items-center justify-center border shadow-xl"
                        data-logo-mode="badge"
                        style="background: var(--v-accent, #6366f1) !important;
                               color: var(--v-accent-fg, #ffffff) !important;
                               border-color: rgba(255, 255, 255, 0.30) !important;
                               box-shadow: 0 12px 26px -6px rgba(var(--v-accent-rgb, 99, 102, 241), 0.55), 0 4px 12px rgba(0, 0, 0, 0.32), inset 0 1px 1px rgba(255, 255, 255, 0.35) !important;">
                        <svg viewBox="0 0 100 100" class="fp-logo-svg w-full h-full p-2 drop-shadow-md" aria-label="FocusPulse Logo"><path fill="currentColor" fill-rule="evenodd" d="M18 16 L75 50 L18 84 Z M82 16 L25 50 L82 84 Z"/></svg>
                    </div>
                </div>

                <!-- Visual Rhythm Preview Card (Theme-Matched Light / Dark Surface) -->
                <div class="fp-mobile-getstarted-hero text-left space-y-3">
                    <div class="flex items-center justify-between">
                        <span class="fp-mobile-hero-badge text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full">Daily Pulse</span>
                        <span class="text-[11px] font-extrabold text-amber-500 tabular-nums"><i class="fa-solid fa-fire mr-1"></i>Streak Ready</span>
                    </div>
                    <div class="grid grid-cols-3 gap-2 text-center tabular-nums">
                        <div class="fp-mobile-hero-tile p-2.5 rounded-2xl">
                            <i class="fa-solid fa-stopwatch text-xs mb-1 block" style="color:var(--v-accent, #6366f1);"></i>
                            <div class="fp-mobile-hero-value text-xs font-black">25:00</div>
                            <div class="fp-mobile-hero-label text-[9px] font-semibold">Deep Focus</div>
                        </div>
                        <div class="fp-mobile-hero-tile p-2.5 rounded-2xl">
                            <i class="fa-solid fa-check-double text-xs mb-1 block" style="color:var(--v-accent, #6366f1);"></i>
                            <div class="fp-mobile-hero-value text-xs font-black">Habits</div>
                            <div class="fp-mobile-hero-label text-[9px] font-semibold">Smart Shield</div>
                        </div>
                        <div class="fp-mobile-hero-tile p-2.5 rounded-2xl">
                            <i class="fa-solid fa-droplet text-xs text-sky-500 mb-1 block"></i>
                            <div class="fp-mobile-hero-value text-xs font-black">+250ml</div>
                            <div class="fp-mobile-hero-label text-[9px] font-semibold">Hydration</div>
                        </div>
                    </div>
                    <div class="fp-mobile-hero-footer flex items-center justify-between pt-1.5 text-[10px] font-bold">
                        <span><i class="fa-solid fa-wand-magic-sparkles mr-1" style="color:var(--v-accent, #6366f1);"></i>Zenith AI Coach &bull; Flow Arc</span>
                        <span class="text-emerald-600 dark:text-emerald-400">Ready</span>
                    </div>
                </div>

                <div class="fp-arc-stagger-2 space-y-1.5 px-1">
                    <h1 class="text-2xl font-black tracking-tight leading-tight" style="color:var(--v-fg)">
                        Your day, your pulse.
                    </h1>
                    <p class="text-xs font-medium leading-relaxed" style="color:var(--v-fg2)">
                        Plan focused study blocks, build unbreakable habit chains, and track your growth effortlessly.
                    </p>
                </div>

                <div class="space-y-3 pt-1">
                    <button type="button" id="ob-mobile-getstarted-btn" data-fp-click="setMobileOnboardingEntryStage" data-fp-arg0="login"
                        class="v-accent-btn w-full py-3.5 px-5 rounded-full font-black text-sm shadow-xl transition flex items-center justify-between">
                        <span class="flex-1 text-center pl-6">Get Started</span>
                        <span class="w-7 h-7 rounded-full flex items-center justify-center bg-white/20 shrink-0">
                            <i class="fa-solid fa-arrow-right text-xs"></i>
                        </span>
                    </button>

                    <div class="text-center">
                        <button type="button" id="ob-mobile-already-signin-btn" data-fp-click="${(hasCompletedLastAcc || isAuthed || isGuest) ? 'setMobileOnboardingEntryStage' : 'openOnboardingAuthScreen'}" data-fp-arg0="${(hasCompletedLastAcc || isAuthed || isGuest) ? 'login' : 'signin'}" class="text-xs font-bold hover:underline" style="color:var(--v-fg2)">
                            Already have an account? <span style="color:var(--v-accent)">Sign in</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    if (isMobileFlow && _fpMobileEntryStage === 'login') {
        stage.innerHTML = `
            <div class="fp-ob-card fp-ob-welcome-card fp-mobile-getstarted-card text-center space-y-4">
                <div class="flex items-center justify-between">
                    <button type="button" id="ob-mobile-back-getstarted-btn" data-fp-click="setMobileOnboardingEntryStage" data-fp-arg0="getstarted" class="text-xs font-bold flex items-center gap-1.5 hover:opacity-80 transition px-2.5 py-1 rounded-full border" style="border-color:var(--v-bdr2);color:var(--v-fg2);">
                        <i class="fa-solid fa-arrow-left text-[10px]"></i>
                        <span>Get Started</span>
                    </button>
                    <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">Sign In</span>
                </div>

                <div class="text-left space-y-1">
                    <h2 class="text-2xl font-black tracking-tight" style="color:var(--v-fg)">Sign in to FocusPulse</h2>
                    <p class="text-xs font-medium leading-snug" style="color:var(--v-fg2)">Choose your account or continue as a guest to enter your workspace.</p>
                </div>

                <div class="space-y-2.5 text-center">
                    ${buildAuthControlsHtml()}
                </div>
                <div id="fp-google-cancel-banner" class="hidden"></div>
                <div id="ob-auth-error-banner" class="hidden"></div>
            </div>
        `;
        return;
    }

    stage.innerHTML = `
        <div class="fp-ob-card fp-ob-welcome-card text-center">
            <!-- Top Row: Brand Logo Top-Left inside Card + Quick Guide Top-Right (Matches Annotated Layout) -->
            <div class="fp-ob-welcome-top fp-arc-stagger-1 flex flex-col items-center">
                <div class="w-full flex items-center justify-between gap-2 pb-1">
                    <div class="flex items-center gap-2.5">
                        <div class="fp-logo-box w-8 h-8 rounded-xl flex items-center justify-center shadow-md shrink-0 overflow-hidden border"
                            data-logo-mode="badge"
                            style="background: var(--v-accent, #6366f1) !important;
                                   color: var(--v-accent-fg, #ffffff) !important;
                                   border-color: rgba(255, 255, 255, 0.24) !important;">
                            <svg viewBox="0 0 100 100" class="fp-logo-svg w-full h-full p-1" aria-label="FocusPulse Logo"><path fill="currentColor" fill-rule="evenodd" d="M18 16 L75 50 L18 84 Z M82 16 L25 50 L82 84 Z"/></svg>
                        </div>
                        <span class="font-extrabold text-sm tracking-tight" style="color:var(--v-fg)">FocusPulse</span>
                    </div>
                    <button type="button" data-fp-click="openGuideModal" class="text-[11px] font-bold px-2.5 py-1 rounded-full border transition hover:opacity-90 flex items-center gap-1" style="background:var(--v-bg0);border-color:var(--v-bdr2);color:var(--v-fg2);" title="How FocusPulse Works">
                        <i class="fa-solid fa-circle-question text-[10px]" style="color:var(--v-accent)"></i>
                        <span>Quick Guide</span>
                    </button>
                </div>

                <div class="fp-arc-stagger-2 mt-1 space-y-1 max-w-xl mx-auto">
                    <h1 class="text-2xl sm:text-3xl font-black tracking-tight leading-tight" style="color:var(--v-fg)">
                        Your day, your pulse.
                    </h1>
                    <p class="text-[11px] sm:text-xs font-medium leading-snug" style="color:var(--v-fg2)">
                        Master habits, smart reminders, Zenith AI guidance, streaks, and deep focus in one calm workspace.
                    </p>
                </div>
            </div>

            <!-- Desktop Split Grid (Left: Feature Showcase + Mini-UI | Right: Active Profile & Auth) -->
            <div class="fp-welcome-grid mt-3.5 text-left">
                <!-- Left Half: Interactive Flow Arc Feature Showcase Deck -->
                <div id="fp-flowarc-story-card" class="fp-arc-stagger-3 fp-flowarc-box fp-flowarc-stripe-bg rounded-3xl p-3.5 sm:p-4 text-left flex flex-col justify-between gap-2.5"
                     data-fp-hover-pause="landingFlowArc">
                    <!-- Top Progress Bars + Quick Feature Switch Tabs -->
                    <div class="space-y-2">
                        <div class="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Flow Arc Feature Slides">
                            ${[0, 1, 2, 3, 4].map(i => `
                                <div class="fp-flowarc-bar-seg" data-fp-click="setLandingFlowArcSlide" data-fp-arg0="${i}" data-fp-argtypes="num" title="Slide ${i + 1}">
                                    <div id="fp-landing-arc-fill-${i}" class="fp-flowarc-bar-fill" style="width:${i === 0 ? '100%' : '0%'}"></div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="flex flex-wrap items-center gap-1">
                            ${[
                                { idx: 0, icon: 'fa-fire', label: 'Habits' },
                                { idx: 1, icon: 'fa-bell', label: 'Tasks & Remind' },
                                { idx: 2, icon: 'fa-wand-magic-sparkles', label: 'Zenith AI' },
                                { idx: 3, icon: 'fa-bolt', label: 'Streak & Focus' },
                                { idx: 4, icon: 'fa-palette', label: 'Themes' }
                            ].map(tab => `
                                <button type="button" data-arc-tab-btn="${tab.idx}" data-fp-click="setLandingFlowArcSlide" data-fp-arg0="${tab.idx}" data-fp-argtypes="str"
                                    class="fp-arc-tab-pill px-2 py-0.5 rounded-full text-[9px] font-extrabold border transition flex items-center gap-1 ${tab.idx === 0 ? 'active' : ''}">
                                    <i class="fa-solid ${tab.icon}"></i><span>${tab.label}</span>
                                </button>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Slide Viewport (Content Details + Mini UI Preview Side-by-Side) -->
                    <div id="fp-landing-arc-viewport" class="flex-1 flex flex-col justify-center min-h-[188px] transition-all duration-300">
                        <!-- Slide 0: Habits & Safeguards -->
                        <div class="fp-landing-arc-slide" data-arc-slide="0">
                            <div class="fp-arc-slide-split">
                                <div class="space-y-1.5 min-w-0">
                                    <span class="fp-flowarc-chip inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">01 &bull; Smart Habits</span>
                                    <h3 class="text-sm sm:text-base font-black tracking-tight leading-snug">Weekly target habits built to never break unfairly.</h3>
                                    <p class="text-[11px] fp-flowarc-muted leading-snug">Set custom weekly goals per habit. Rest allowance equals <span class="font-bold" style="color:var(--v-fg)">7 &minus; Goal days</span> so real rest days never wipe out your hard-earned chain.</p>
                                    <div class="flex flex-wrap gap-1 pt-0.5 text-[9px] font-bold">
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Weekly Grace Rules</span>
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Streak Shield</span>
                                    </div>
                                </div>
                                <div class="fp-mini-ui-card" aria-hidden="true">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-[9px] font-black uppercase tracking-wider fp-flowarc-accent-text"><i class="fa-solid fa-fire mr-1 text-amber-400"></i>Habit Tracker</span>
                                        <span class="text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">12d Chain</span>
                                    </div>
                                    <div class="space-y-1.5">
                                        <div class="fp-mini-ui-row">
                                            <span class="w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[8px] shrink-0"><i class="fa-solid fa-check"></i></span>
                                            <div class="min-w-0 flex-1">
                                                <p class="text-[10px] font-extrabold truncate">Deep Reading (5/7d)</p>
                                                <div class="flex gap-0.5 mt-0.5">
                                                    <span class="fp-mini-dot done"></span><span class="fp-mini-dot done"></span><span class="fp-mini-dot done"></span><span class="fp-mini-dot done"></span><span class="fp-mini-dot"></span>
                                                </div>
                                            </div>
                                            <span class="text-[9px] font-black text-amber-400">🔥 8</span>
                                        </div>
                                        <div class="fp-mini-ui-row">
                                            <span class="w-4 h-4 rounded-full border border-indigo-400/50 flex items-center justify-center text-[8px] shrink-0"></span>
                                            <div class="min-w-0 flex-1">
                                                <p class="text-[10px] font-extrabold truncate">Night Review (6/7d)</p>
                                                <div class="flex gap-0.5 mt-0.5">
                                                    <span class="fp-mini-dot done"></span><span class="fp-mini-dot done"></span><span class="fp-mini-dot done"></span><span class="fp-mini-dot shield"></span><span class="fp-mini-dot done"></span>
                                                </div>
                                            </div>
                                            <span class="text-[9px] font-bold fp-flowarc-muted">Rest OK</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Slide 1: Tasks & Reminders -->
                        <div class="fp-landing-arc-slide hidden" data-arc-slide="1">
                            <div class="fp-arc-slide-split">
                                <div class="space-y-1.5 min-w-0">
                                    <span class="fp-flowarc-chip inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">02 &bull; Tasks &amp; Reminders</span>
                                    <h3 class="text-sm sm:text-base font-black tracking-tight leading-snug">Accent-matched tasks paired with exact-time reminders.</h3>
                                    <p class="text-[11px] fp-flowarc-muted leading-snug">See upcoming deadline reminders right inside your tasks list, check them off cleanly with one tap, and score Deadline Defender tags automatically.</p>
                                    <div class="flex flex-wrap gap-1 pt-0.5 text-[9px] font-bold">
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Course Badges</span>
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Timed Push Alerts</span>
                                    </div>
                                </div>
                                <div class="fp-mini-ui-card" aria-hidden="true">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-[9px] font-black uppercase tracking-wider fp-flowarc-accent-text"><i class="fa-solid fa-list-check mr-1"></i>Today&rsquo;s Queue</span>
                                        <span class="text-[9px] font-bold fp-flowarc-muted">2/3 Done</span>
                                    </div>
                                    <div class="space-y-1.5">
                                        <div class="fp-mini-ui-row">
                                            <span class="w-4 h-4 rounded-full flex items-center justify-center text-[8px] text-white shrink-0" style="background:var(--v-accent,#5f5bf6);"><i class="fa-solid fa-check"></i></span>
                                            <div class="min-w-0 flex-1">
                                                <p class="text-[10px] font-extrabold truncate line-through opacity-70">Algorithms Problem Set</p>
                                                <p class="text-[8px] text-emerald-400 font-bold">On-time completed</p>
                                            </div>
                                        </div>
                                        <div class="fp-mini-ui-row">
                                            <span class="w-4 h-4 rounded-full border-2 shrink-0" style="border-color:var(--v-accent,#5f5bf6);"></span>
                                            <div class="min-w-0 flex-1">
                                                <p class="text-[10px] font-extrabold truncate">Bio Lab Submission</p>
                                                <p class="text-[8px] text-amber-400 font-bold flex items-center gap-1"><i class="fa-solid fa-bell"></i> Remind 5:30 PM</p>
                                            </div>
                                            <span class="text-[8px] font-black px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400">Due</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Slide 2: Zenith AI Study Coach -->
                        <div class="fp-landing-arc-slide hidden" data-arc-slide="2">
                            <div class="fp-arc-slide-split">
                                <div class="space-y-1.5 min-w-0">
                                    <span class="fp-flowarc-chip inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">03 &bull; Zenith AI Coach</span>
                                    <h3 class="text-sm sm:text-base font-black tracking-tight leading-snug">Adaptive study planning &amp; performance coaching.</h3>
                                    <p class="text-[11px] fp-flowarc-muted leading-snug">Zenith analyzes your tasks, focus hours, hydration, and rest days to craft realistic routines and evaluate your 7-tier Personal Identity.</p>
                                    <div class="flex flex-wrap gap-1 pt-0.5 text-[9px] font-bold">
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Smart Schedule</span>
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Monthly Flow Arc</span>
                                    </div>
                                </div>
                                <div class="fp-mini-ui-card" aria-hidden="true">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-[9px] font-black uppercase tracking-wider text-pink-400"><i class="fa-solid fa-wand-magic-sparkles mr-1"></i>Zenith AI</span>
                                        <span class="text-[8px] font-bold px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300">Live Coach</span>
                                    </div>
                                    <div class="space-y-1.5">
                                        <div class="fp-mini-ui-row !py-1">
                                            <p class="text-[9px] font-bold fp-flowarc-muted truncate">&ldquo;Plan my 90m evening revision&rdquo;</p>
                                        </div>
                                        <div class="p-2 rounded-lg border text-[9px] space-y-1" style="background:rgba(var(--v-accent-rgb,95,91,246),0.12);border-color:rgba(var(--v-accent-rgb,95,91,246),0.28);">
                                            <p class="font-black" style="color:var(--v-fg)">45m Organic Chem &bull; 10m Break</p>
                                            <p class="fp-flowarc-muted leading-snug">35m Active Recall + drink 250ml water to hit 85% Flow Arc hydration.</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Slide 3: Streak, Pomodoro & Hydration -->
                        <div class="fp-landing-arc-slide hidden" data-arc-slide="3">
                            <div class="fp-arc-slide-split">
                                <div class="space-y-1.5 min-w-0">
                                    <span class="fp-flowarc-chip inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">04 &bull; Streaks &amp; Deep Focus</span>
                                    <h3 class="text-sm sm:text-base font-black tracking-tight leading-snug">Daily login streaks, Pomodoro mini-player &amp; live hydration.</h3>
                                    <p class="text-[11px] fp-flowarc-muted leading-snug">Track daily check-in streaks separately from habits, keep Pomodoro running smoothly in tray/mini-player or notifications, and unlock Lv 1&ndash;5 milestones in order.</p>
                                    <div class="flex flex-wrap gap-1 pt-0.5 text-[9px] font-bold">
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">4-4-4 Calm Breath</span>
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Floating Mini-Player</span>
                                    </div>
                                </div>
                                <div class="fp-mini-ui-card" aria-hidden="true">
                                    <div class="flex items-center justify-between mb-2">
                                        <span class="text-[9px] font-black uppercase tracking-wider text-cyan-400"><i class="fa-solid fa-stopwatch mr-1"></i>Focus &amp; Pulse</span>
                                        <span class="text-[9px] font-black text-amber-400">Lv 3 &bull; Seeker</span>
                                    </div>
                                    <div class="grid grid-cols-2 gap-1.5">
                                        <div class="p-1.5 rounded-lg text-center border" style="border-color:var(--v-bdr);background:rgba(255,255,255,0.03);">
                                            <p class="text-[11px] font-black tabular-nums">24:18</p>
                                            <p class="text-[8px] fp-flowarc-muted font-bold">Pomodoro Live</p>
                                        </div>
                                        <div class="p-1.5 rounded-lg text-center border" style="border-color:var(--v-bdr);background:rgba(255,255,255,0.03);">
                                            <p class="text-[11px] font-black text-amber-400">14d</p>
                                            <p class="text-[8px] fp-flowarc-muted font-bold">Daily Streak</p>
                                        </div>
                                    </div>
                                    <div class="mt-1.5 p-1.5 rounded-lg border" style="border-color:var(--v-bdr);background:rgba(255,255,255,0.03);">
                                        <div class="flex justify-between text-[8px] font-extrabold mb-1">
                                            <span class="text-cyan-400"><i class="fa-solid fa-droplet mr-1"></i>Today Hydration</span>
                                            <span>75%</span>
                                        </div>
                                        <div class="h-1.5 rounded-full bg-white/10 overflow-hidden"><div class="h-full w-3/4 rounded-full bg-cyan-400"></div></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Slide 4: Rhythm Themes -->
                        <div class="fp-landing-arc-slide hidden" data-arc-slide="4">
                            <div class="fp-arc-slide-split">
                                <div class="space-y-1.5 min-w-0">
                                    <span class="fp-flowarc-chip inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">05 &bull; Rhythm Themes</span>
                                    <h3 class="text-sm sm:text-base font-black tracking-tight leading-snug">Adaptive Flow themes crafted to match your focus.</h3>
                                    <p class="text-[11px] fp-flowarc-muted leading-snug">Switch cleanly between 6 signature rhythm flows or pick any custom hex palette across Light Mode and Dark Mode.</p>
                                    <div class="flex flex-wrap gap-1 pt-0.5 text-[9px] font-bold">
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Custom Accent Hex</span>
                                        <span class="fp-flowarc-chip px-2 py-0.5 rounded-lg">Real Liquid Glass</span>
                                    </div>
                                </div>
                                <div class="fp-mini-ui-card" aria-hidden="true">
                                    <div class="flex items-center justify-between mb-1.5">
                                        <span class="text-[9px] font-black uppercase tracking-wider fp-flowarc-accent-text">6 Signature Flows</span>
                                        <span class="text-[8px] font-bold fp-flowarc-muted">Live Theme</span>
                                    </div>
                                    <div class="grid grid-cols-2 gap-1 text-left">
                                        ${(Array.isArray(window.FP_RHYTHM_MODES) && window.FP_RHYTHM_MODES.length ? window.FP_RHYTHM_MODES : [
                                            { title: 'Zenith Flow', tag: 'Balanced Peak', accent: '#5f5bf6' },
                                            { title: '4-4-4 Breath', tag: 'Calm Reset', accent: '#06b6d4' },
                                            { title: 'Midnight Owl', tag: 'Night Craft', accent: '#8b5cf6' },
                                            { title: 'Solar Bird', tag: 'Morning Drive', accent: '#f59e0b' },
                                            { title: 'Emerald Run', tag: 'Chain Builder', accent: '#10b981' },
                                            { title: 'Sakura Studio', tag: 'Creative Spark', accent: '#f43f5e' }
                                        ]).slice(0, 6).map(r => `
                                            <div class="fp-flowarc-tile px-1.5 py-1 rounded-lg min-w-0 border" style="border-color:rgba(255,255,255,0.08);">
                                                <div class="flex items-center gap-1">
                                                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${r.accent};"></span>
                                                    <p class="text-[8.5px] font-black truncate">${escapeHtml(r.title)}</p>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Flow Arc Story Footer Controls + Live Marquee Strip -->
                    <div class="pt-2 border-t flex items-center justify-between gap-2" style="border-color:var(--v-bdr);">
                        <div class="flex-1 overflow-hidden text-[10px] font-bold fp-flowarc-muted min-w-0">
                            <div class="fp-flowarc-marquee gap-6 pr-6">
                                <span>🔥 Build Unbreakable Habit Chains</span>
                                <span>⏰ Smart Task Reminders</span>
                                <span>✨ Zenith AI Coach</span>
                                <span>⏱️ Kinetic Precision Timer</span>
                                <span>💧 Smart Hydration Progress</span>
                                <span>🔥 Build Unbreakable Habit Chains</span>
                                <span>⏰ Smart Task Reminders</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            <button type="button" data-fp-click="stepLandingFlowArcSlide" data-fp-arg0="-1" data-fp-argtypes="num" class="fp-flowarc-ctrl-btn w-6 h-6 rounded-full flex items-center justify-center text-[10px]" aria-label="Previous Flow Arc Slide">
                                <i class="fa-solid fa-chevron-left"></i>
                            </button>
                            <button type="button" data-fp-click="stepLandingFlowArcSlide" data-fp-arg0="1" data-fp-argtypes="num" class="fp-flowarc-ctrl-btn w-6 h-6 rounded-full flex items-center justify-center text-[10px]" aria-label="Next Flow Arc Slide">
                                <i class="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Right Half: Active Profile & Authentication Controls -->
                <div class="fp-welcome-right fp-arc-stagger-4 flex flex-col justify-between gap-2.5 text-center">
                    <div class="space-y-2.5">
                        ${buildAuthControlsHtml()}
                    </div>
                    <div id="fp-google-cancel-banner" class="hidden"></div>
                    <div id="ob-auth-error-banner" class="hidden"></div>

                    <div class="pt-2 border-t flex items-center justify-center text-xs" style="border-color:var(--v-bdr)">
                        <p class="text-[11px] font-medium text-center" style="color:var(--v-fg3)">
                            Sign in to unlock your personalized study workspace, habits, and daily goals.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    `;
    startLandingFlowArcLoop();
}

let _landingArcIdx = 0;
let _landingArcTimer = null;

window.setLandingFlowArcSlide = function(idx) {
    const totalSlides = 5;
    _landingArcIdx = ((idx % totalSlides) + totalSlides) % totalSlides;
    const slides = document.querySelectorAll('#fp-landing-arc-viewport .fp-landing-arc-slide');
    slides.forEach(s => {
        const sIdx = parseInt(s.getAttribute('data-arc-slide') || '0', 10);
        if (sIdx === _landingArcIdx) {
            s.classList.remove('hidden', 'section-entering');
            void s.offsetWidth;
            s.classList.add('section-entering');
        } else {
            s.classList.add('hidden');
        }
    });
    document.querySelectorAll('[data-arc-tab-btn]').forEach(btn => {
        const bIdx = parseInt(btn.getAttribute('data-arc-tab-btn') || '0', 10);
        btn.classList.toggle('active', bIdx === _landingArcIdx);
    });
    for (let i = 0; i < totalSlides; i++) {
        const fill = document.getElementById(`fp-landing-arc-fill-${i}`);
        if (fill) fill.style.width = i <= _landingArcIdx ? '100%' : '0%';
    }
};

window.stepLandingFlowArcSlide = function(delta) {
    window.setLandingFlowArcSlide(_landingArcIdx + delta);
};

function startLandingFlowArcLoop() {
    if (_landingArcTimer) clearInterval(_landingArcTimer);
    _landingArcIdx = 0;
    window.setLandingFlowArcSlide(0);
    _landingArcTimer = setInterval(() => {
        const card = document.getElementById('fp-flowarc-story-card');
        if (!card) {
            clearInterval(_landingArcTimer);
            _landingArcTimer = null;
            return;
        }
        if (!window._pauseLandingFlowArc) {
            window.setLandingFlowArcSlide((_landingArcIdx + 1) % 5);
        }
    }, 5200);
}

window.refreshOnboardingWelcomeUI = function() {
    const shell = document.getElementById('fp-onboarding-shell');
    if (!shell || shell.classList.contains('hidden')) return;

    const topWrap = document.getElementById('fp-onboarding-top-progress');
    const isWelcomeMode = topWrap && topWrap.classList.contains('hidden');
    if (!isWelcomeMode) return;

    const isAuthed = Boolean(window.appState && window.appState.userType === 'authenticated' && window.appState.authEmail);
    const isGuestCompleted = Boolean(window.appState && window.appState.userType === 'guest' && window.appState.hasCompletedOnboarding === true);
    const rawRefreshNm = (window.appState?.user?.name || '').trim();
    const isGenericRefreshNm = !rawRefreshNm || ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(rawRefreshNm);
    const savedGuestName = (isGuestCompleted && typeof getSavedLocalGuestName === 'function') ? getSavedLocalGuestName() : '';
    const cleanRefreshGuest = ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar'].includes(savedGuestName.trim()) ? '' : savedGuestName.trim();
    const authedEmail = isAuthed ? (window.appState?.authEmail || '').trim() : 'Local Workspace Profile';
    const authedName = (isAuthed ? (!isGenericRefreshNm ? rawRefreshNm : '') : cleanRefreshGuest) || (isAuthed ? authedEmail : 'Guest Profile');
    const avatarDataUrl = (isAuthed || isGuestCompleted) ? (window.appState?.user?.avatarDataUrl || '').trim() : '';
    const initials = authedName.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';
    const hasProfile = Boolean(isAuthed || isGuestCompleted);

    const card = document.getElementById('ob-welcome-profile-card');
    if (card) {
        const nameEl = document.getElementById('ob-welcome-name');
        const emailEl = document.getElementById('ob-welcome-email');
        const avEl = document.getElementById('ob-welcome-avatar');
        const badgeEl = document.getElementById('ob-welcome-badge');

        if (nameEl) nameEl.innerText = authedName;
        if (emailEl) emailEl.innerText = authedEmail;
        if (avEl) {
            if (avatarDataUrl) {
                avEl.innerHTML = `<img src="${avatarDataUrl}" alt="Profile Picture" class="w-full h-full object-cover rounded-full">`;
            } else {
                avEl.innerHTML = `<span>${escapeHtml(initials)}</span>`;
            }
        }
        if (badgeEl) {
            badgeEl.className = `text-[10px] font-extrabold px-2.5 py-1 rounded-full border shrink-0 ${isAuthed ? 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10' : 'text-cyan-500 border-cyan-500/30 bg-cyan-500/10'} flex items-center gap-1`;
            badgeEl.innerHTML = `<i class="fa-solid ${isAuthed ? 'fa-circle-check text-emerald-500' : 'fa-user-check text-cyan-500'} text-[9px]"></i> <span>${isAuthed ? 'Connected' : 'Active Profile'}</span>`;
        }
    } else if (hasProfile) {
        renderOnboardingAuthView('welcome');
    }
};

// =========================================================================
// 4. CASUAL 6-STEP PERSONAL ONBOARDING WIZARD (Steps A to F + Completion)
// =========================================================================
function openOnboardingWizard(stepKey = 'step_a', isManualReopen = false) {
    const shell = document.getElementById('fp-onboarding-shell');
    if (!shell) return;
    const topShellHeader = document.getElementById('fp-ob-shell-header');
    if (topShellHeader) topShellHeader.classList.remove('hidden');
    const ov = document.getElementById('fp-startup-overlay');
    if (ov) {
        ov.classList.add('hidden');
        ov.style.pointerEvents = 'none';
    }
    document.documentElement.classList.add('fp-onboarding-active');
    shell.classList.remove('hidden');
    shell.style.pointerEvents = 'auto';

    if (!window.appState.userType) {
        window.appState.userType = 'guest';
    }
    if (!isManualReopen && stepKey === 'step_a') {
        if (!window.appState._explicitProfileThemeChosen && (!window.appState.solidTheme || window.appState.solidTheme === 'profile')) {
            window.appState.solidTheme = 'obsidian';
            window.appState.accentColor = '#6366f1';
            if (typeof applyThemeVariables === 'function') applyThemeVariables();
        }
        if (typeof window.appState.isStudying !== 'boolean') {
            window.appState.isStudying = false;
        }
    }
    if (!isManualReopen) {
        window.appState.onboardingStep = stepKey;
        saveState();
    }
    renderOnboardingWizardStep(stepKey);
}

function updateWizardTopProgressBar(stepKey) {
    const wrap = document.getElementById('fp-onboarding-top-progress');
    const stepText = document.getElementById('fp-ob-step-counter');
    const fillBar = document.getElementById('fp-ob-progress-fill');
    if (!wrap) return;

    if (stepKey === 'complete') {
        wrap.classList.remove('hidden');
        if (stepText) stepText.innerText = 'Setup Complete 🎉';
        if (fillBar) fillBar.style.width = '100%';
        return;
    }

    const idx = ONBOARDING_STEPS_ORDER.indexOf(stepKey);
    if (idx === -1) {
        wrap.classList.add('hidden');
        return;
    }
    wrap.classList.remove('hidden');
    const stepNum = idx + 1;
    const total = ONBOARDING_STEPS_ORDER.length;
    const pct = Math.round((stepNum / total) * 100);
    if (stepText) stepText.innerText = `Step ${stepNum} of ${total}`;
    if (fillBar) fillBar.style.width = `${pct}%`;
}

function goOnboardingNext(currentStep, skipped = false) {
    if (currentStep === 'step_a') {
        const nameEl = document.getElementById('ob-step-a-name');
        const rawInputVal = (nameEl ? nameEl.value : '').trim();
        const existingName = String(window.appState?.user?.name || '').trim();
        const placeholders = new Set(['Scholar', 'Student Scholar', 'Guest', 'Guest Scholar', 'Friend']);
        const resolvedName = rawInputVal || (placeholders.has(existingName) ? '' : existingName);
        const errBanner = document.getElementById('ob-step-a-name-error');
        if (!resolvedName) {
            if (errBanner) {
                errBanner.textContent = 'Please enter your name to continue.';
                errBanner.classList.remove('hidden');
            }
            if (nameEl) {
                nameEl.focus();
                nameEl.style.borderColor = '#f43f5e';
            }
            if (typeof showNotification === 'function') {
                showNotification('Name Required', 'Please fill in your name before continuing onboarding.', 'warning');
            }
            return;
        }
        if (errBanner) errBanner.classList.add('hidden');
        if (nameEl) nameEl.style.borderColor = '';
    }
    if (!skipped) {
        try {
            commitCurrentStepInputs(currentStep);
        } catch (e) {
            console.warn("commitCurrentStepInputs error caught:", e);
        }
    }
    const idx = ONBOARDING_STEPS_ORDER.indexOf(currentStep);
    if (idx >= 0 && idx < ONBOARDING_STEPS_ORDER.length - 1) {
        const nextStep = ONBOARDING_STEPS_ORDER[idx + 1];
        window.appState.onboardingStep = nextStep;
        saveState();
        renderOnboardingWizardStep(nextStep);
    } else {
        window.appState.onboardingStep = 'complete';
        saveState();
        renderOnboardingWizardStep('complete');
    }
}

function goOnboardingBack(currentStep) {
    if (currentStep === 'complete') {
        openOnboardingWizard('step_f');
        return;
    }
    const idx = ONBOARDING_STEPS_ORDER.indexOf(currentStep);
    if (idx > 0) {
        const prevStep = ONBOARDING_STEPS_ORDER[idx - 1];
        window.appState.onboardingStep = prevStep;
        saveState();
        renderOnboardingWizardStep(prevStep);
    } else {
        openOnboardingAuthScreen('welcome');
    }
}

function commitCurrentStepInputs(stepKey) {
    if (!window.appState) return;
    window.appState.onboardingSummary = window.appState.onboardingSummary || {};

    if (stepKey === 'step_a') {
        const nameEl = document.getElementById('ob-step-a-name');
        const val = (nameEl ? nameEl.value : '').trim();
        if (val) {
            saveLocalGuestName(val);
            window.appState.onboardingSummary.nameSet = true;
            if (typeof window.firebaseUpdateProfileName === 'function') {
                try {
                    window.firebaseUpdateProfileName(val, (window.appState.user && window.appState.user.subjects) || '');
                } catch (e) {
                    console.warn("firebaseUpdateProfileName call caught:", e);
                }
            }
        }
        saveState(true);
        if (typeof window.updateUI === 'function') window.updateUI();
    } else if (stepKey === 'step_b') {
        const pendingCourseInput = document.getElementById('ob-course-name-input');
        if (pendingCourseInput && pendingCourseInput.value.trim()) {
            addCourseFromOnboarding(true);
        }
        window.appState.user.subjects = (window.appState.courses || []).map(c => c.name).join(', ');
        saveState(true);
        if (typeof window.updateUI === 'function') window.updateUI();
    } else if (stepKey === 'step_c') {
        const pendingTaskInput = document.getElementById('ob-task-title-input');
        if (pendingTaskInput && pendingTaskInput.value.trim()) {
            addTaskFromOnboarding(true);
        }
        saveState(true);
        if (typeof window.updateUI === 'function') window.updateUI();
    } else if (stepKey === 'step_d') {
        const pendingHabitInput = document.getElementById('ob-habit-name-input');
        if (pendingHabitInput && pendingHabitInput.value.trim()) {
            addHabitFromOnboarding(true);
        }
        saveState(true);
        if (typeof window.updateUI === 'function') window.updateUI();
    } else if (stepKey === 'step_e') {
        const goalEl = document.getElementById('ob-water-goal-input');
        const glassEl = document.getElementById('ob-water-glass-select');
        const intervalEl = document.getElementById('ob-water-interval-select');
        const pomoEl = document.getElementById('ob-pomo-duration-select');

        if (goalEl) window.appState.dailyWaterGoalMl = Math.max(500, parseInt(goalEl.value) || 2500);
        if (glassEl) window.appState.glassSizeMl = parseInt(glassEl.value) || 250;
        if (intervalEl) window.appState.waterReminderIntervalMin = parseInt(intervalEl.value) || 90;
        if (pomoEl && window.appState.studyPlanEnabled) {
            const pMins = parseInt(pomoEl.value) || 25;
            window.appState.timerSettings.pomodoro = pMins;
            if (!window.appState.timer.isRunning && window.appState.timer.mode === 'pomodoro') {
                window.appState.timer.secondsLeft = pMins * 60;
            }
        }
        window.appState.onboardingSummary.waterConfigured = true;
        window.appState.onboardingSummary.studyPlanConfigured = Boolean(window.appState.studyPlanEnabled);
        saveState(true);
        if (typeof window.updateUI === 'function') window.updateUI();
    }
}

window.refreshOnboardingStepAAvatarUI = function() {
    const avatarDataUrl = (window.appState?.user?.avatarDataUrl || '').trim();
    const obImg = document.getElementById('ob-step-a-avatar-img');
    const obInitials = document.getElementById('ob-step-a-initials');
    const obAvBox = obImg?.parentElement || obInitials?.parentElement;
    if (avatarDataUrl) {
        if (obImg) {
            obImg.src = avatarDataUrl;
        } else if (obAvBox) {
            obAvBox.innerHTML = `<img id="ob-step-a-avatar-img" src="${avatarDataUrl}" alt="Profile Picture" class="w-full h-full object-cover"><div class="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs"><i class="fa-solid fa-camera"></i></div>`;
        }
    } else if (obAvBox) {
        const currentName = getSavedLocalGuestName() || window.appState?.user?.name || 'FP';
        const initials = currentName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';
        obAvBox.innerHTML = `<span id="ob-step-a-initials">${initials}</span><div class="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs"><i class="fa-solid fa-camera"></i></div>`;
    }

    // Update active ring on preset avatars grid
    const presetGrid = document.getElementById('onboarding-preset-avatars-grid');
    if (presetGrid) {
        const buttons = presetGrid.querySelectorAll('button');
        buttons.forEach(btn => {
            const img = btn.querySelector('img');
            const isMatch = img && img.src === avatarDataUrl;
            btn.style.borderColor = isMatch ? 'var(--v-accent)' : 'var(--v-bdr2)';
            btn.style.transform = isMatch ? 'scale(1.12)' : 'scale(1)';
            btn.style.boxShadow = isMatch ? '0 0 0 2px var(--v-accent)' : 'none';
        });
    }

    if (typeof refreshOnboardingWelcomeUI === 'function') {
        refreshOnboardingWelcomeUI();
    }
};

function pickNextDistinctCourseColor(existingCourses = []) {
    const used = new Set((existingCourses || []).map(c => String(c.color || '').toLowerCase()).filter(Boolean));
    const unused = COURSE_DISTINCT_PALETTE.find(col => !used.has(col.toLowerCase()));
    return unused || COURSE_DISTINCT_PALETTE[(existingCourses ? existingCourses.length : 0) % COURSE_DISTINCT_PALETTE.length];
}

// Step B Helpers: Studying Mode Toggle + Courses & Subjects
window.toggleOnboardingIsStudying = function(forceVal = null) {
    if (!window.appState) return;
    const nextVal = (typeof forceVal === 'boolean') ? forceVal : !Boolean(window.appState.isStudying);
    window.appState.isStudying = nextVal;
    saveState(true);
    if (typeof window.syncStudyingDependentUI === 'function') window.syncStudyingDependentUI();
    renderOnboardingWizardStep('step_b');
};

window.enableStudyingAndRun = function(fn) {
    if (window.appState && !window.appState.isStudying) {
        window.appState.isStudying = true;
        saveState(true);
        if (typeof window.syncStudyingDependentUI === 'function') window.syncStudyingDependentUI();
    }
    if (typeof fn === 'function') fn();
};

function toggleQuickSubjectChip(name, code, color) {
    if (window.appState && !window.appState.isStudying) {
        window.appState.isStudying = true;
    }
    if (!Array.isArray(window.appState.courses)) window.appState.courses = [];
    const existingIdx = window.appState.courses.findIndex(c => c.name.toLowerCase() === name.toLowerCase());
    if (existingIdx !== -1) {
        const [removed] = window.appState.courses.splice(existingIdx, 1);
        if (removed?.id && typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('course_delete', removed.id, null, null, true);
        }
    } else {
        const usedColors = new Set(window.appState.courses.map(c => String(c.color || '').toLowerCase()));
        const chosenColor = (color && !usedColors.has(String(color).toLowerCase()))
            ? color
            : pickNextDistinctCourseColor(window.appState.courses);
        const createdCourse = {
            id: 'course-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            name,
            code: (code || name.slice(0, 2)).toUpperCase(),
            color: chosenColor
        };
        window.appState.courses.push(createdCourse);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('course_upsert', createdCourse.id, null, createdCourse);
        }
    }
    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    saveState(true);
    if (typeof renderCoursesSettingsManager === 'function') renderCoursesSettingsManager();
    if (typeof window.updateUI === 'function') window.updateUI();
    renderOnboardingWizardStep('step_b');
}

function addCourseFromOnboarding(silent = false) {
    const nameInput = document.getElementById('ob-course-name-input');
    const codeInput = document.getElementById('ob-course-code-input');
    const rawText = (nameInput ? nameInput.value : '').trim();
    if (!rawText) return;

    const customCode = (codeInput ? codeInput.value : '').trim().toUpperCase();
    const entries = rawText.split(',').map(s => s.trim()).filter(Boolean);
    if (!Array.isArray(window.appState.courses)) window.appState.courses = [];

    entries.forEach((entryName, idx) => {
        const exists = window.appState.courses.some(c => c.name.toLowerCase() === entryName.toLowerCase());
        if (!exists) {
            const badgeCode = (entries.length === 1 && customCode)
                ? customCode.slice(0, 2)
                : (entryName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase() || 'CR');
            const badgeColor = (entries.length === 1 && obSelectedCourseColor)
                ? obSelectedCourseColor
                : pickNextDistinctCourseColor(window.appState.courses);
            const createdCourse = {
                id: 'course-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 4),
                name: entryName,
                code: badgeCode,
                color: badgeColor
            };
            window.appState.courses.push(createdCourse);
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('course_upsert', createdCourse.id, null, createdCourse);
            }
            obSelectedCourseColor = '';
        }
    });

    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    if (nameInput) nameInput.value = '';
    if (codeInput) codeInput.value = '';
    saveState(true);
    if (typeof renderCoursesSettingsManager === 'function') renderCoursesSettingsManager();
    if (typeof window.updateUI === 'function') window.updateUI();
    if (!silent) {
        renderOnboardingWizardStep('step_b');
    }
}

function removeCourseFromOnboarding(courseId) {
    window.appState.courses = (window.appState.courses || []).filter(c => c.id !== courseId);
    window.appState.user.subjects = window.appState.courses.map(c => c.name).join(', ');
    if (courseId && typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('course_delete', courseId, null, null, true);
    }
    saveState();
    renderOnboardingWizardStep('step_b');
}

function clearSampleCoursesInOnboarding() {
    (window.appState.courses || []).forEach(c => {
        if (c?.id && typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('course_delete', c.id, null, null, true);
        }
    });
    window.appState.courses = [];
    window.appState.user.subjects = '';
    saveState();
    renderOnboardingWizardStep('step_b');
}

// Step C Helpers: First Pending Task
window.toggleQuickPersonalTaskChip = function(idx) {
    const item = QUICK_PERSONAL_TASK_SUGGESTIONS[idx];
    if (!item || !window.appState) return;
    if (!Array.isArray(window.appState.tasks)) window.appState.tasks = [];
    const existingIdx = window.appState.tasks.findIndex(
        t => !t.completed && t.title.trim().toLowerCase() === item.title.toLowerCase()
    );
    if (existingIdx !== -1) {
        window.appState.tasks.splice(existingIdx, 1);
        obLastTaskAddedFeedback = '';
        saveState();
        renderOnboardingWizardStep('step_c');
        return;
    }
    window.appState.tasks.unshift({
        id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        title: item.title,
        category: item.category || 'Personal',
        subcategory: 'General',
        course: '',
        dueDate: formatDateKey(new Date()),
        description: '',
        completed: false,
        completedAt: null
    });
    obLastTaskAddedFeedback = item.title;
    saveState();
    renderOnboardingWizardStep('step_c');
};

function addTaskFromOnboarding(silent = false) {
    const titleEl = document.getElementById('ob-task-title-input');
    const dueEl = document.getElementById('ob-task-due-input');
    const catEl = document.getElementById('ob-task-cat-select');
    const courseEl = document.getElementById('ob-task-course-select');

    const title = (titleEl ? titleEl.value : '').trim();
    if (!title) return;

    const dueDate = (dueEl && dueEl.value) ? dueEl.value : formatDateKey(new Date());
    const category = (catEl && catEl.value) ? catEl.value : 'Studies';
    const course = (category === 'Studies' && courseEl && courseEl.value) ? courseEl.value : '';

    if (!Array.isArray(window.appState.tasks)) window.appState.tasks = [];

    const alreadyExists = window.appState.tasks.some(
        t => !t.completed && t.title.trim().toLowerCase() === title.toLowerCase() && t.dueDate === dueDate
    );

    if (!alreadyExists) {
        const newTask = {
            id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            title,
            category,
            subcategory: category === 'Studies' ? 'Assignments' : 'General',
            course,
            dueDate,
            description: '',
            completed: false,
            completedAt: null
        };
        window.appState.tasks.unshift(newTask);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('task_upsert', newTask.id, null, newTask);
        }
        window.appState.onboardingSummary = window.appState.onboardingSummary || {};
        if (!Array.isArray(window.appState.onboardingSummary.tasksAdded)) {
            window.appState.onboardingSummary.tasksAdded = [];
        }
        window.appState.onboardingSummary.tasksAdded.push(title);
    }

    obLastTaskAddedFeedback = title;
    if (titleEl) titleEl.value = '';
    saveState();
    if (!silent) {
        renderOnboardingWizardStep('step_c');
    }
}

function removeTaskFromOnboarding(taskId) {
    window.appState.tasks = (window.appState.tasks || []).filter(t => t.id !== taskId);
    if (taskId && typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('task_delete', taskId, null, null, true);
    }
    saveState();
    renderOnboardingWizardStep('step_c');
}

// Step D Helpers: First Habit
function toggleQuickHabitSuggestion(idx) {
    const item = QUICK_HABIT_SUGGESTIONS[idx];
    if (!item) return;
    if (!Array.isArray(window.appState.habits)) window.appState.habits = [];

    const existingIdx = window.appState.habits.findIndex(h => h.name.trim().toLowerCase() === item.name.toLowerCase());

    if (existingIdx !== -1) {
        // Dismark to cancel that habit
        const removed = window.appState.habits[existingIdx];
        const removedName = removed.name;
        window.appState.habits.splice(existingIdx, 1);
        if (removed?.id && typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('habit_delete', removed.id, null, null, true);
        }
        obLastHabitAddedFeedback = '';
        saveState();
        renderOnboardingWizardStep('step_d');
        if (typeof showNotification === 'function') {
            showNotification("Habit Cancelled", `Removed "${removedName}" from your active habits.`, "info");
        }
        return;
    }

    // Leave habit unmarked for today for new users so they earn check-ins genuinely
    const newSuggestedHabit = {
        id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        name: item.name,
        category: item.category || 'Health',
        color: item.color || 'blue',
        icon: item.icon || '🌱',
        targetPerWeek: item.targetPerWeek || 7,
        logs: {},
        completedToday: false,
        completedAt: null,
        isDefaultHabit: false
    };
    window.appState.habits.unshift(newSuggestedHabit);
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('habit_upsert', newSuggestedHabit.id, null, newSuggestedHabit);
    }
    obLastHabitAddedFeedback = item.name;
    saveState();
    renderOnboardingWizardStep('step_d');
    if (typeof showNotification === 'function') {
        showNotification("Habit Added!", `Added "${item.name}" to your habits.`, "habit");
    }
}

function addHabitFromOnboarding(silent = false) {
    const nameEl = document.getElementById('ob-habit-name-input');
    const freqEl = document.getElementById('ob-habit-freq-select');
    const name = (nameEl ? nameEl.value : '').trim();
    if (!name) return;

    const targetPerWeek = freqEl ? (parseInt(freqEl.value) || 7) : 7;
    if (!Array.isArray(window.appState.habits)) window.appState.habits = [];

    const exists = window.appState.habits.some(h => h.name.trim().toLowerCase() === name.toLowerCase());
    if (!exists) {
        const newCustomHabit = {
            id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            name,
            category: 'Personal',
            color: 'emerald',
            icon: '🌱',
            targetPerWeek,
            logs: {}
        };
        window.appState.habits.unshift(newCustomHabit);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('habit_upsert', newCustomHabit.id, null, newCustomHabit);
        }
        window.appState.onboardingSummary = window.appState.onboardingSummary || {};
        if (!Array.isArray(window.appState.onboardingSummary.habitsAdded)) {
            window.appState.onboardingSummary.habitsAdded = [];
        }
        window.appState.onboardingSummary.habitsAdded.push(name);
    }

    obLastHabitAddedFeedback = name;
    if (nameEl) nameEl.value = '';
    saveState();
    if (!silent) {
        renderOnboardingWizardStep('step_d');
    }
}

function removeHabitFromOnboarding(habitId) {
    window.appState.habits = (window.appState.habits || []).filter(h => h.id !== habitId);
    if (habitId && typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('habit_delete', habitId, null, null, true);
    }
    saveState();
    renderOnboardingWizardStep('step_d');
    if (typeof showNotification === 'function') {
        showNotification("Habit Removed", "Habit removed from your active list.", "info");
    }
}
window.removeHabitFromOnboarding = removeHabitFromOnboarding;

window.updateHabitTargetFromOnboarding = function(habitId, targetVal) {
    if (!Array.isArray(window.appState?.habits)) return;
    const habit = window.appState.habits.find(h => h.id === habitId);
    if (habit) {
        habit.targetPerWeek = Math.max(1, Math.min(7, parseInt(targetVal) || 7));
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('habit_upsert', habit.id, null, habit);
        }
        saveState();
        renderOnboardingWizardStep('step_d');
        if (typeof showNotification === 'function') {
            showNotification("Target Updated", `Set goal for "${habit.name}" to ${habit.targetPerWeek} days/week.`, "info");
        }
    }
};

// Step E Helpers: Water & Study Plans
function toggleOnboardingWaterReminders() {
    window.appState.waterRemindersEnabled = !(window.appState.waterRemindersEnabled !== false);
    if (!window.appState.notificationChannels) {
        window.appState.notificationChannels = { pomodoro: true, tasks: true, habits: true, hydration: true };
    }
    window.appState.notificationChannels.hydration = window.appState.waterRemindersEnabled;
    saveState();
    renderOnboardingWizardStep('step_e');
}

function setOnboardingWaterGoalQuick(goalMl) {
    window.appState.dailyWaterGoalMl = goalMl;
    saveState();
    renderOnboardingWizardStep('step_e');
}

function toggleOnboardingStudyPlan() {
    window.appState.studyPlanEnabled = !Boolean(window.appState.studyPlanEnabled);
    saveState();
    renderOnboardingWizardStep('step_e');
}

window.toggleOnboardingRestDay = function(dayIdx) {
    const idx = Number(dayIdx);
    if (isNaN(idx) || idx < 0 || idx > 6) return;
    if (!Array.isArray(window.appState.scheduledRestDays)) window.appState.scheduledRestDays = [];
    const set = new Set(window.appState.scheduledRestDays.map(Number).filter(n => !isNaN(n) && n >= 0 && n <= 6));
    if (set.has(idx)) set.delete(idx);
    else set.add(idx);
    window.appState.scheduledRestDays = Array.from(set).sort((a, b) => a - b);
    saveState();
    renderOnboardingWizardStep('step_e');
};

function selectOnboardingStudyPlanPreset(presetName, hours, sessions, days) {
    obSelectedStudyPreset = presetName;
    window.appState.studyPlanEnabled = true;
    if (!Array.isArray(window.appState.schedules)) window.appState.schedules = [];
    const existing = window.appState.schedules.find(s => s.presetName === presetName);
    if (!existing) {
        window.appState.schedules[0] = {
            id: 'sched-ob-1',
            presetName,
            hours,
            sessions,
            days
        };
    }
    saveState();
    renderOnboardingWizardStep('step_e');
}

// Step F Helpers: Notifications, App Sound & Popups (ON by default — zero chimes during setup)
function toggleOnboardingSoundSwitch() {
    window.appState.soundEnabled = !(window.appState.soundEnabled !== false);
    saveState();
    renderOnboardingWizardStep('step_f');
}

function toggleOnboardingPopupSwitch() {
    window.appState.inAppPopupsEnabled = !(window.appState.inAppPopupsEnabled !== false);
    saveState();
    renderOnboardingWizardStep('step_f');
}

function toggleOnboardingNotifChannel(channelKey) {
    if (!window.appState.notificationChannels) {
        window.appState.notificationChannels = { pomodoro: true, tasks: true, habits: true, hydration: true };
    }
    window.appState.notificationChannels[channelKey] = !(window.appState.notificationChannels[channelKey] !== false);
    if (channelKey === 'hydration') {
        window.appState.waterRemindersEnabled = window.appState.notificationChannels.hydration;
    }
    saveState();
    renderOnboardingWizardStep('step_f');
}

async function handleOnboardingGrantNotifications() {
    window.appState.notificationsEnabled = true;
    window.appState.notificationPreference = 'enabled';
    saveState();
    await requestBrowserNotificationPermission(true);
    goOnboardingNext('step_f', false);
}

function handleOnboardingSkipNotifications() {
    window.appState.notificationPreference = 'later';
    saveState();
    goOnboardingNext('step_f', true);
}

function finishOnboardingAndEnterApp() {
    if (!window.appState) window.appState = {};
    window.appState.hasCompletedOnboarding = true;
    window.appState.onboardingStep = 'done';
    if (!window.appState.userType) {
        window.appState.userType = 'guest';
    }
    if (!window.appState.user) window.appState.user = {};
    if (window.appState.userType !== 'authenticated') {
        const guestName = getSavedLocalGuestName();
        if (guestName && (!window.appState.user.name || window.appState.user.name === 'Scholar' || window.appState.user.name === 'Guest')) {
            window.appState.user.name = guestName;
            window.appState.user.isCustomName = true;
        }
    }
    window.appState.user.subjects = (window.appState.courses || []).map(c => c.name).join(', ');
    if (typeof window.fpRecordAppearancePrefsMutation === 'function') {
        window.fpRecordAppearancePrefsMutation();
    }
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('prefs_update', 'profile', null, {
            user: window.appState.user,
            isStudying: Boolean(window.appState.isStudying)
        });
    }
    if (typeof window.fpEnqueueSyncOp === 'function') {
        window.fpEnqueueSyncOp({
            kind: 'full_snapshot_dirty',
            recordId: 'workspace',
            payload: { snapshot: JSON.parse(JSON.stringify(window.appState)) },
            updatedAt: Date.now()
        });
    }
    saveState(true);
    if (typeof window.snapshotLastAccountSummary === 'function') {
        window.snapshotLastAccountSummary(window.appState, window.appState.userType === 'authenticated' ? (window.appState.lastLoginMethod || 'email') : 'guest');
    }

    closeOnboardingShell();
    if (typeof applyLiquidGlass === 'function') applyLiquidGlass(Boolean(window.appState.liquidEffect), true);
    if (typeof applyThemeVariables === 'function') applyThemeVariables();
    if (typeof renderThemePalettes === 'function') renderThemePalettes();
    if (typeof renderCoursesPills === 'function') renderCoursesPills();
    if (typeof renderCoursesSettingsManager === 'function') renderCoursesSettingsManager();
    if (typeof renderHabitsSection === 'function') renderHabitsSection();
    if (typeof renderTasksList === 'function') renderTasksList();
    if (typeof renderSchedules === 'function') renderSchedules();

    if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    if (typeof window.updateUI === 'function') window.updateUI();

    if (typeof switchAppView === 'function') {
        const dashTarget = (typeof window.resolveInitialWebDashboardTarget === 'function')
            ? window.resolveInitialWebDashboardTarget()
            : { viewName: 'home', canonical: 'Focus', subSelector: '' };
        window.appState.activeSection = dashTarget.viewName || 'home';
        switchAppView(dashTarget.viewName || 'home', false, true, dashTarget.canonical || '');
    }

    const curEndNm = (window.appState.user?.name || '').trim();
    const greetName = (curEndNm && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(curEndNm))
        ? curEndNm
        : (window.appState.userType !== 'authenticated' ? getSavedLocalGuestName() : '');
    const cleanGreetEnd = (greetName || '').trim();
    if (typeof showNotification === 'function') {
        showNotification(
            cleanGreetEnd ? ("You're all set, " + cleanGreetEnd.split(' ')[0] + "! 🎉") : "You're all set! 🎉",
            "Your personalized space is ready. Let's make today count — one little step at a time.",
            "success"
        );
    }
}
window.finishOnboardingAndEnterApp = finishOnboardingAndEnterApp;
window.closeOnboardingShell = closeOnboardingShell;

// Render any of the 6 Wizard Steps or Final Completion Screen
function renderOnboardingWizardStep(stepKey = 'step_a') {
    const stage = document.getElementById('fp-onboarding-stage');
    if (!stage) return;
    updateWizardTopProgressBar(stepKey);

    const state = window.appState;

    // -------------------------------------------------------------------------
    // STEP A: Preferred Name, Profile Picture, Theme Presets & Accent (Wide 2-Col)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_a') {
        const curStepANm = (state.user && state.user.name) ? state.user.name.trim() : '';
        const hasValidStepANm = curStepANm && !['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(curStepANm);
        const currentName = hasValidStepANm
            ? curStepANm
            : ((state.userType !== 'authenticated' && state.onboardingSummary && state.onboardingSummary.nameSet) ? getSavedLocalGuestName() : '');
        const currentAvatar = (state.user && state.user.avatarDataUrl) ? state.user.avatarDataUrl : '';
        const initials = (currentName || 'FP').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'FP';
        const isLight = state.theme === 'light' || state.solidTheme === 'purewhite';
        const activeSolid = state.solidTheme || 'obsidian';
        const presetAvatars = window.FP_PRESET_AVATARS || [];
        const solidThemesList = (typeof FP_THEMES !== 'undefined' && Array.isArray(FP_THEMES)) ? FP_THEMES : [];

        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <!-- Left Column: Greeting, Name & Profile Picture / Presets -->
                    <div class="lg:col-span-6 flex flex-col justify-between gap-3.5">
                        <div class="p-3 rounded-2xl border flex items-start gap-2.5" style="background:rgba(var(--v-accent-rgb),0.1);border-color:rgba(var(--v-accent-rgb),0.28);">
                            <span class="text-base shrink-0">👋</span>
                            <p class="text-[11.5px] font-semibold leading-snug" style="color:var(--v-fg)">
                                Hey, welcome aboard! Let's set things up so your space feels like yours. Skip anything anytime.
                            </p>
                        </div>

                        <div class="space-y-1">
                            <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                                First things first — what should we call you?
                            </h2>
                            <p class="text-xs font-medium" style="color:var(--v-fg2)">
                                A name and profile picture personalize your dashboard &amp; Profile Based preset.
                            </p>
                        </div>

                        <div>
                            <label for="ob-step-a-name" class="block text-xs font-bold mb-1" style="color:var(--v-fg2)">Your Preferred Name or Nickname <span class="text-rose-500">*</span></label>
                            <input type="text" id="ob-step-a-name" required value="${escapeHtml(currentName)}" placeholder="Enter your name..."
                                data-fp-input="handleOnboardingStepANameInput" data-fp-arg0="$val" data-fp-argtypes="$val"
                                data-fp-enter="goOnboardingNext" data-fp-arg0="step_a" data-fp-arg1="false" data-fp-argtypes="str,bool"
                                class="w-full px-3.5 py-2.5 rounded-2xl text-sm font-bold focus:outline-none">
                            <p id="ob-step-a-name-error" class="hidden text-[11px] font-medium text-rose-500 mt-1"></p>
                        </div>

                        <!-- Profile Picture Upload & Preset Picker -->
                        <div class="p-3.5 rounded-2xl border space-y-2.5 flex-1 flex flex-col justify-between" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <div class="flex flex-wrap items-center justify-between gap-2.5">
                                <div class="flex items-center gap-3">
                                    <div data-fp-click="triggerProfileAvatarFilePicker" class="relative w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-base shadow-lg cursor-pointer overflow-hidden border-2 shrink-0 group" style="background:var(--v-accent);color:var(--v-accent-fg);border-color:rgba(255,255,255,0.3);" title="Click to upload profile picture">
                                        ${(typeof window.fpSanitizeImageUrl === 'function' ? window.fpSanitizeImageUrl(currentAvatar) : currentAvatar)
                                            ? `<img id="ob-step-a-avatar-img" src="${escapeHtml(typeof window.fpSanitizeImageUrl === 'function' ? window.fpSanitizeImageUrl(currentAvatar) : currentAvatar)}" alt="Profile Picture" class="w-full h-full object-cover">`
                                            : `<span id="ob-step-a-initials">${escapeHtml(initials)}</span>`
                                        }
                                        <div class="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs">
                                            <i class="fa-solid fa-camera"></i>
                                        </div>
                                    </div>
                                    <div>
                                        <span class="text-xs font-extrabold block" style="color:var(--v-fg)">Profile Picture <span class="font-normal opacity-75">(optional)</span></span>
                                        <span class="text-[11px]" style="color:var(--v-fg2)">Upload a custom photo or pick a badge</span>
                                    </div>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <button type="button" data-fp-click="triggerProfileAvatarFilePicker" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition hover:opacity-90 flex items-center gap-1.5" style="border-color:var(--v-accent);color:var(--v-accent);background:rgba(var(--v-accent-rgb),0.1);">
                                        <i class="fa-solid fa-camera text-[10px]"></i>
                                        <span>Upload Photo</span>
                                    </button>
                                    ${currentAvatar ? `
                                        <button type="button" data-fp-click="clearProfileAvatar" class="px-2 py-1.5 rounded-xl text-[11px] font-bold border text-rose-400 border-rose-500/30 hover:bg-rose-500/10" title="Remove photo">
                                            <i class="fa-solid fa-trash-can"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>

                            <div class="space-y-1.5">
                                <span class="text-[10px] font-extrabold uppercase tracking-wider block" style="color:var(--v-fg2)">Preset Avatars</span>
                                <div id="onboarding-preset-avatars-grid" class="fp-preset-grid-6 grid grid-cols-6 gap-2 w-full place-items-center">
                                    ${presetAvatars.map(av => {
                                        const isSel = currentAvatar === av.dataUrl;
                                        return `<button type="button" data-fp-click="selectPresetAvatar" data-fp-arg0="${av.emoji}" data-fp-arg1="${av.dataUrl}"
                                            class="w-9 h-9 rounded-full overflow-hidden border-2 transition hover:scale-110 flex items-center justify-center"
                                            style="border-color:${isSel ? 'var(--v-accent)' : 'var(--v-bdr2)'};transform:${isSel ? 'scale(1.10)' : 'scale(1)'};box-shadow:${isSel ? '0 0 0 2px var(--v-accent)' : 'none'};"
                                            title="${escapeHtml(av.label)}">
                                            <img src="${av.dataUrl}" alt="${escapeHtml(av.label)}" class="w-full h-full object-cover">
                                        </button>`;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Right Column: Theme Mode + Liquid Glass + Theme Preset Grid + Accent Picker -->
                    <div class="lg:col-span-6 p-3.5 rounded-2xl border flex flex-col justify-between gap-3" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        <div class="grid grid-cols-2 gap-2.5">
                            <div class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--v-bg2);border-color:var(--v-bdr2);">
                                <span class="text-[11px] font-extrabold block" style="color:var(--v-fg)">Theme</span>
                                <div class="flex items-center gap-1.5">
                                    <button type="button" data-fp-click="setSurfaceMode" data-fp-arg0="light" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a" class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition ${isLight ? 'v-accent-btn' : ''}" style="${isLight ? '' : 'border-color:var(--v-bdr3);color:var(--v-fg2);'}">
                                        ☀️ Light
                                    </button>
                                    <button type="button" data-fp-click="setSurfaceMode" data-fp-arg0="dark" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a" class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition ${!isLight ? 'v-accent-btn' : ''}" style="${!isLight ? '' : 'border-color:var(--v-bdr3);color:var(--v-fg2);'}">
                                        🌙 Dark
                                    </button>
                                </div>
                            </div>
                            <div class="p-2.5 rounded-xl border space-y-1.5" style="background:var(--v-bg2);border-color:var(--v-bdr2);">
                                <span class="text-[11px] font-extrabold block" style="color:var(--v-fg)">Liquid Glass</span>
                                <div class="flex items-center gap-1.5">
                                    <button type="button" data-fp-click="applyLiquidGlass" data-fp-arg0="true" data-fp-argtypes="bool" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a" class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition ${state.liquidEffect === true ? 'v-accent-btn' : ''}" style="${state.liquidEffect === true ? '' : 'border-color:var(--v-bdr3);color:var(--v-fg2);'}">
                                        💧 ON
                                    </button>
                                    <button type="button" data-fp-click="applyLiquidGlass" data-fp-arg0="false" data-fp-argtypes="bool" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a" class="flex-1 py-1.5 px-2 rounded-xl text-[11px] font-extrabold border transition ${state.liquidEffect !== true ? 'v-accent-btn' : ''}" style="${state.liquidEffect !== true ? '' : 'border-color:var(--v-bdr3);color:var(--v-fg2);'}">
                                        OFF
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Theme Preset Selector -->
                        <div class="space-y-1.5">
                            <div class="flex items-center justify-between">
                                <span class="text-[11px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg2)">Theme Preset</span>
                                <span class="text-[10px] font-bold" style="color:var(--v-fg3)">Default: Obsidian • Profile Based optional</span>
                            </div>
                            <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                ${solidThemesList.map(rawT => {
                                    const t = (typeof getResolvedThemePalette === 'function') ? getResolvedThemePalette(rawT) : rawT;
                                    const isSel = activeSolid === t.id;
                                    const dotBg = isLight ? (t.lightBg || '#ffffff') : t.bg;
                                    return `
                                        <button type="button" data-fp-click="setSolidTheme" data-fp-arg0="${t.id}" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a"
                                            class="px-2.5 py-2 rounded-xl border text-left transition flex items-center justify-between gap-1.5 ${isSel ? 'ring-1' : 'hover:opacity-90'}"
                                            style="background:var(--v-bg2);border-color:${isSel ? 'var(--v-accent)' : 'var(--v-bdr2)'};">
                                            <span class="flex items-center gap-1.5 min-w-0">
                                                <span class="w-3 h-3 rounded-full shrink-0 border border-white/25" style="background:${dotBg};"></span>
                                                <span class="w-3 h-3 rounded-full shrink-0 border border-white/25" style="background:${t.accent};"></span>
                                                <span class="text-[10.5px] font-extrabold truncate" style="color:var(--v-fg)">${escapeHtml(t.name)}</span>
                                            </span>
                                            ${isSel ? '<i class="fa-solid fa-check text-[9px] shrink-0" style="color:var(--v-accent)"></i>' : ''}
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <!-- Accent Color Swatches + Hex Picker -->
                        <div class="pt-1 border-t space-y-1.5" style="border-color:var(--v-bdr)">
                            <span class="text-[11px] font-extrabold block" style="color:var(--v-fg)">Pick Your Theme Accent Color</span>
                            <div class="flex items-center gap-2 flex-wrap">
                                ${FP_ACCENTS.map(acc => {
                                    const isSel = (state.accentColor || '').toLowerCase() === acc.value.toLowerCase();
                                    return `<button type="button" data-fp-click="setAccentColor" data-fp-arg0="${acc.value}" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a"
                                        style="width:24px;height:24px;border-radius:9999px;background:${acc.value};border:${isSel ? '3px solid var(--v-fg)' : '1px solid rgba(255,255,255,0.25)'};transform:${isSel ? 'scale(1.15)' : 'scale(1)'};"
                                        title="${escapeHtml(acc.label)}"></button>`;
                                }).join('')}
                                <div class="relative w-6 h-6 rounded-full flex items-center justify-center cursor-pointer border border-white/25"
                                     style="background:linear-gradient(45deg, #ff0055, #00ffcc, #9900ff) !important;"
                                     title="Custom Hex Accent Picker">
                                    <input type="color" id="ob-accent-color-picker" aria-label="Pick custom accent color" value="${escapeHtml(state.accentColor || '#5f5bf6')}"
                                        data-fp-input="setAccentColor" data-fp-arg0="$val" data-fp-argtypes="$val" data-fp-change="renderOnboardingWizardStep" data-fp-arg0="step_a"
                                        class="absolute inset-0 w-full h-full opacity-0 cursor-pointer">
                                    <span class="text-[10px] font-extrabold text-white pointer-events-none">+</span>
                                </div>
                                <input type="text" id="ob-accent-hex-input" aria-label="Custom accent color hex code" value="${escapeHtml(state.accentColor || '#5f5bf6')}" maxlength="7"
                                    data-fp-input="setAccentColorLive" data-fp-arg0="$val" data-fp-argtypes="$val" data-fp-change="setAccentColor" data-fp-arg0="$val" data-fp-argtypes="$val" data-fp-then="renderOnboardingWizardStep" data-fp-then-arg0="step_a"
                                    class="w-20 px-2 py-1 text-[11px] font-mono font-bold rounded-lg text-center focus:outline-none">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="pt-3 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_a" class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                        ← Back
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_a" data-fp-arg1="false" data-fp-argtypes="str,bool" class="v-accent-btn px-6 py-2 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5">
                            <span>Continue</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // STEP B: Courses / Subjects (Centered Header + Wide Left Inputs + Right Vector Element)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_b') {
        const courses = Array.isArray(state.courses) ? state.courses : [];
        const isStudyingOn = Boolean(state.isStudying);
        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="space-y-1 text-center max-w-xl mx-auto">
                    <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                        What are you studying these days? 📚
                    </h2>
                    <p class="text-xs font-medium" style="color:var(--v-fg2)">
                        Add only the courses or subjects you want to track.
                    </p>
                </div>

                <!-- First Option: Are You Studying? Toggle (Off by default; no auto-selected courses) -->
                <div data-fp-click="toggleOnboardingIsStudying" class="p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition hover:opacity-95" style="background:${isStudyingOn ? 'rgba(var(--v-accent-rgb),0.10)' : 'var(--v-bg0)'};border-color:${isStudyingOn ? 'var(--v-accent)' : 'var(--v-bdr2)'};">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0" style="background:${isStudyingOn ? 'var(--v-accent)' : 'var(--v-bg2)'};color:${isStudyingOn ? 'var(--v-accent-fg)' : 'var(--v-fg2)'};">
                            <i class="fa-solid fa-graduation-cap"></i>
                        </div>
                        <div class="min-w-0">
                            <p class="text-xs sm:text-sm font-extrabold" style="color:var(--v-fg)">Are You Studying?</p>
                            <p class="text-[11px] truncate" style="color:var(--v-fg2)">${isStudyingOn ? 'Select any subjects or add custom courses below.' : 'Turn ON or click any subject below to add courses.'}</p>
                        </div>
                    </div>
                    <button type="button" role="switch" aria-checked="${isStudyingOn}" data-fp-stop="1" data-fp-click="toggleOnboardingIsStudying" class="fp-toggle-switch ${isStudyingOn ? 'active' : ''} shrink-0" aria-label="Are You Studying?">
                        <span class="fp-toggle-knob"></span>
                    </button>
                </div>

                <div id="ob-step-b-study-content" class="relative grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch ${isStudyingOn ? '' : 'fp-locked'}">
                    <!-- Left Column: Subject Selector, Custom Course Input & Active List -->
                    <div class="lg:col-span-7 flex flex-col justify-between gap-3">
                        <div class="space-y-1.5">
                            <p class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Quick-Add Popular Subjects</p>
                            <div class="flex flex-wrap gap-1.5">
                                ${QUICK_SUBJECT_SUGGESTIONS.map(s => {
                                    const active = isStudyingOn && courses.some(c => c.name.toLowerCase() === s.name.toLowerCase());
                                    return `
                                        <button type="button" data-fp-click="toggleQuickSubjectChip" data-fp-arg0="${escapeHtml(s.name)}" data-fp-arg1="${escapeHtml(s.code)}" data-fp-arg2="${s.color}"
                                            class="fp-ob-chip ${active ? 'active' : ''}">
                                            <span class="w-4 h-4 rounded text-[9px] font-black flex items-center justify-center" style="background:${s.color}28;color:${s.color};">${escapeHtml(s.code)}</span>
                                            <span>${escapeHtml(s.name)}</span>
                                            ${active ? '<i class="fa-solid fa-check text-[10px]" style="color:var(--v-accent)"></i>' : '<i class="fa-solid fa-plus text-[9px] opacity-60"></i>'}
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <div class="p-3.5 rounded-2xl border space-y-2.5 ${isStudyingOn ? '' : 'pointer-events-none select-none'}" style="background:var(--v-bg0);border-color:var(--v-bdr2);" aria-disabled="${!isStudyingOn}">
                            <label for="ob-course-name-input" class="block text-xs font-bold" style="color:var(--v-fg)">Add Your Own Course or Subject</label>
                            <input type="text" id="ob-course-name-input" ${isStudyingOn ? '' : 'disabled'} placeholder="Subject Name (e.g. Mathematics, Programming, Biology)"
                                data-fp-enter="addCourseFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool"
                                class="w-full px-3.5 py-2 rounded-xl text-xs font-bold focus:outline-none">
                            <div class="flex flex-col sm:flex-row items-center gap-2">
                                <div class="w-full sm:w-28">
                                    <input type="text" id="ob-course-code-input" aria-label="Course 2-letter badge code" ${isStudyingOn ? '' : 'disabled'} maxlength="2" placeholder="Code (MA)"
                                        data-fp-upper="2"
                                        class="w-full px-3 py-2 rounded-xl text-xs font-mono font-extrabold uppercase text-center focus:outline-none">
                                </div>
                                <p class="text-[10.5px] flex-1 leading-snug" style="color:var(--v-fg3)">
                                    Optional 2-letter monogram for course badges &amp; filters.
                                </p>
                                <button type="button" ${isStudyingOn ? '' : 'disabled'} data-fp-click="addCourseFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool" class="v-accent-btn px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 w-full sm:w-auto">
                                    + Add Course
                                </button>
                            </div>
                        </div>

                        <div class="space-y-1.5 ${isStudyingOn ? '' : 'pointer-events-none select-none'}" aria-disabled="${!isStudyingOn}">
                            <div class="flex items-center justify-between">
                                <span class="text-xs font-extrabold" style="color:var(--v-fg)">Your Active Courses (${courses.length})</span>
                                ${isStudyingOn && courses.length > 0 ? `<button type="button" data-fp-click="clearSampleCoursesInOnboarding" class="text-[11px] font-bold hover:underline" style="color:var(--v-fg3)">Clear all</button>` : ''}
                            </div>
                            ${courses.length === 0 ? `
                                <p class="text-xs py-3 text-center rounded-2xl border" style="background:var(--v-bg0);border-color:var(--v-bdr2);color:var(--v-fg3);">
                                    No courses selected yet. Tap any subject chip above, add your own, or continue.
                                </p>
                            ` : `
                                <div class="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                                    ${courses.map(c => {
                                        const code = (c.code || c.name.slice(0, 2)).slice(0, 2).toUpperCase();
                                        const col = c.color || '#5f5bf6';
                                        return `
                                            <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-xs font-bold" style="background:var(--v-bg0);border-color:var(--v-bdr3);color:var(--v-fg);">
                                                <span class="w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-black" style="background:${col}28;color:${col};border:1px solid ${col}59;">${escapeHtml(code)}</span>
                                                <span>${escapeHtml(c.name)}</span>
                                                <button type="button" data-fp-click="removeCourseFromOnboarding" data-fp-arg0="${c.id}" class="opacity-60 hover:opacity-100 text-rose-400 ml-0.5" title="Remove course">
                                                    <i class="fa-solid fa-xmark"></i>
                                                </button>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            `}
                        </div>
                    </div>

                    <!-- Right Column: Clean Vector Element Illustration Showcase -->
                    <div class="lg:col-span-5 p-4 rounded-2xl border flex flex-col items-center justify-between text-center gap-3 ${isStudyingOn ? '' : 'pointer-events-none select-none'}" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        <div class="w-full flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider">
                            <span style="color:var(--v-accent)">Subject Workspace</span>
                            <span class="px-2 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-fg2);">${courses.length} Selected</span>
                        </div>
                        <svg viewBox="0 0 260 190" class="w-full max-w-[240px] h-auto" aria-hidden="true">
                            <defs>
                                <linearGradient id="fpVecGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" stop-color="var(--v-accent)" stop-opacity="0.92"/>
                                    <stop offset="100%" stop-color="var(--v-secondary)" stop-opacity="0.88"/>
                                </linearGradient>
                            </defs>
                            <circle cx="130" cy="95" r="74" fill="rgba(var(--v-accent-rgb), 0.12)"/>
                            <circle cx="130" cy="95" r="54" fill="rgba(var(--v-secondary-rgb), 0.10)" stroke="rgba(var(--v-accent-rgb), 0.35)" stroke-dasharray="5 5" stroke-width="1.5"/>
                            <!-- Stylized Books & Study Deck -->
                            <rect x="64" y="114" width="132" height="22" rx="7" fill="url(#fpVecGrad1)"/>
                            <rect x="74" y="92" width="112" height="19" rx="6" fill="var(--v-bg2)" stroke="var(--v-accent)" stroke-width="2"/>
                            <rect x="88" y="72" width="84" height="17" rx="5" fill="rgba(var(--v-secondary-rgb), 0.25)" stroke="var(--v-secondary)" stroke-width="1.8"/>
                            <!-- Accent Check Node & Pulse Line -->
                            <circle cx="190" cy="54" r="15" fill="var(--v-accent)"/>
                            <path d="M184 54 L188 58 L196 49" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                            <path d="M52 56 Q72 40 92 56 T132 56" fill="none" stroke="var(--v-secondary)" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
                            <circle cx="52" cy="56" r="4" fill="var(--v-secondary)"/>
                        </svg>
                        <div class="space-y-1">
                            <p class="text-xs font-extrabold" style="color:var(--v-fg)">Color-Coded Course Badges</p>
                            <p class="text-[11px] leading-snug" style="color:var(--v-fg2)">Every subject gets a unique badge for filtering tasks &amp; tracking study time.</p>
                        </div>
                    </div>
                </div>

                <div class="pt-3 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color:var(--v-bdr)">
                    <div class="flex items-center gap-3">
                        <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_b" class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                            ← Back
                        </button>
                        <span class="hidden sm:inline text-[11px] font-medium" style="color:var(--v-fg3)">Not studying right now? Leave OFF and continue.</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_b" data-fp-arg1="true" data-fp-argtypes="str,bool" class="px-4 py-2 rounded-xl text-xs font-bold transition hover:underline" style="color:var(--v-fg2)">
                            Skip for now
                        </button>
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_b" data-fp-arg1="false" data-fp-argtypes="str,bool" class="v-accent-btn px-6 py-2 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5">
                            <span>Continue</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // STEP C: First Pending Task (Adapts cleanly between Personal & Studying)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_c') {
        const isStudyingOn = Boolean(state.isStudying);
        const courses = isStudyingOn && Array.isArray(state.courses) ? state.courses : [];
        const pendingTasks = (state.tasks || []).filter(t => !t.completed);
        const todayStr = formatDateKey(new Date());
        const taskPlaceholder = isStudyingOn
            ? 'e.g. Finish Physics Lab Report, Watch Lecture...'
            : 'e.g. Pay electricity bill today., Book a doctor appointment, Renew subscription.';

        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="space-y-1 text-center max-w-xl mx-auto">
                    <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                        Got something on your to-do list? ✍️
                    </h2>
                    <p class="text-xs font-medium" style="color:var(--v-fg2)">
                        Let's get that first task out of your head and into your plan.
                    </p>
                </div>

                ${obLastTaskAddedFeedback ? `
                    <div class="p-3 rounded-2xl border bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-2.5">
                        <i class="fa-solid fa-circle-check text-sm shrink-0"></i>
                        <span>Nice! One less thing to keep track of (added "${escapeHtml(obLastTaskAddedFeedback)}"). Want to add another?</span>
                    </div>
                ` : ''}

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div class="lg:col-span-7 p-4 rounded-2xl border space-y-3 text-xs" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        ${!isStudyingOn ? `
                            <div class="space-y-1.5">
                                <p class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Personal Task Ideas (Tap to Add)</p>
                                <div class="flex flex-wrap gap-1.5">
                                    ${QUICK_PERSONAL_TASK_SUGGESTIONS.map((item, idx) => {
                                        const added = pendingTasks.some(t => t.title.trim().toLowerCase() === item.title.toLowerCase());
                                        return `
                                            <button type="button" data-fp-click="toggleQuickPersonalTaskChip" data-fp-arg0="${idx}" data-fp-argtypes="num" class="fp-ob-chip ${added ? 'active' : ''}">
                                                <span>${escapeHtml(item.title)}</span>
                                                ${added ? '<i class="fa-solid fa-check text-[10px]" style="color:var(--v-accent)"></i>' : '<i class="fa-solid fa-plus text-[9px] opacity-60"></i>'}
                                            </button>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        ` : ''}
                        <div>
                            <label for="ob-task-title-input" class="block font-bold mb-1" style="color:var(--v-fg2)">Task Title</label>
                            <input type="text" id="ob-task-title-input" placeholder="${escapeHtml(taskPlaceholder)}"
                                data-fp-enter="addTaskFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool"
                                class="w-full px-3.5 py-2.5 rounded-xl font-bold focus:outline-none">
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                                <label for="ob-task-due-input" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Due Date (optional)</label>
                                <input type="date" id="ob-task-due-input" value="${todayStr}" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                            </div>
                            <div>
                                <label for="ob-task-cat-select" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Category</label>
                                <select id="ob-task-cat-select" data-fp-change="toggleObTaskCourseVisibility" data-fp-arg0="$val" data-fp-argtypes="$val" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                                    ${isStudyingOn ? `<option value="Studies" selected>Studies</option>` : ''}
                                    <option value="Personal" ${!isStudyingOn ? 'selected' : ''}>Personal</option>
                                    <option value="Fitness">Fitness</option>
                                    <option value="Health">Health</option>
                                    <option value="Entertainment">Entertainment</option>
                                    ${!isStudyingOn ? `<option value="Studies">Studies</option>` : ''}
                                </select>
                            </div>
                        </div>
                        <div id="ob-task-course-wrap" class="pt-0.5 ${isStudyingOn ? '' : 'hidden'}">
                            <label for="ob-task-course-select" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Course (optional)</label>
                            <select id="ob-task-course-select" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                                <option value="">General / None</option>
                                ${courses.map(c => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)} (${escapeHtml(c.code)})</option>`).join('')}
                            </select>
                        </div>

                        <button type="button" data-fp-click="addTaskFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool" class="v-accent-btn w-full py-2.5 rounded-xl font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5">
                            <i class="fa-solid fa-plus"></i>
                            <span>Add Task to My List</span>
                        </button>
                    </div>

                    <div class="lg:col-span-5 p-4 rounded-2xl border flex flex-col justify-between gap-2.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-extrabold" style="color:var(--v-fg)">Pending Tasks Queued</span>
                            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">${pendingTasks.length}</span>
                        </div>
                        <div class="space-y-1.5 flex-1 max-h-56 overflow-y-auto pr-1">
                            ${pendingTasks.length === 0 ? `
                                <p class="text-xs py-8 text-center" style="color:var(--v-fg3)">Your new tasks will appear right here as you add them.</p>
                            ` : pendingTasks.slice(0, 8).map(t => `
                                <div class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs" style="background:var(--v-bg2);border-color:var(--v-bdr2);">
                                    <div class="flex items-center gap-2 min-w-0">
                                        <i class="fa-solid fa-list-check text-[11px]" style="color:var(--v-accent)"></i>
                                        <span class="font-bold truncate" style="color:var(--v-fg)">${escapeHtml(t.title)}</span>
                                        ${t.course ? `<span class="text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0" style="background:var(--v-bg0);color:var(--v-fg2);">${escapeHtml(t.course)}</span>` : ''}
                                    </div>
                                    <button type="button" data-fp-click="removeTaskFromOnboarding" data-fp-arg0="${t.id}" class="text-rose-400 opacity-70 hover:opacity-100 px-1" title="Remove task">
                                        <i class="fa-solid fa-xmark"></i>
                                    </button>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <div class="pt-3 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_c" class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                        ← Back
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_c" data-fp-arg1="true" data-fp-argtypes="str,bool" class="px-4 py-2 rounded-xl text-xs font-bold transition hover:underline" style="color:var(--v-fg2)">
                            Skip for now
                        </button>
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_c" data-fp-arg1="false" data-fp-argtypes="str,bool" class="v-accent-btn px-6 py-2 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5">
                            <span>Continue</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        if (typeof window.fpEnhanceAllSelects === 'function') window.fpEnhanceAllSelects(stage);
        return;
    }

    // -------------------------------------------------------------------------
    // STEP D: First Habit (Wide 2-Col)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_d') {
        const habits = Array.isArray(state.habits) ? state.habits : [];
        const isStudyingOn = Boolean(state.isStudying);
        const visibleHabits = QUICK_HABIT_SUGGESTIONS.filter(h => isStudyingOn || h.name !== "Revise Today's Lessons");
        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="space-y-1 text-center max-w-xl mx-auto">
                    <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                        Anything you'd like to do more often? 🌱
                    </h2>
                    <p class="text-xs font-medium" style="color:var(--v-fg2)">
                        A small habit can make a big difference. Let's start with one.
                    </p>
                </div>

                ${obLastHabitAddedFeedback ? `
                    <div class="p-3 rounded-2xl border bg-emerald-500/15 border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-2.5">
                        <i class="fa-solid fa-seedling text-sm shrink-0"></i>
                        <span>Love that! Small steps, steady progress ("${escapeHtml(obLastHabitAddedFeedback)}"). Want to add one more?</span>
                    </div>
                ` : ''}

                <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                    <div class="lg:col-span-6 flex flex-col justify-between gap-3">
                        <div class="space-y-1.5">
                            <p class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Starter Habit Ideas (Click to Add)</p>
                            <div class="flex flex-wrap gap-1.5">
                                ${visibleHabits.map((h) => {
                                    const origIdx = QUICK_HABIT_SUGGESTIONS.indexOf(h);
                                    const active = habits.some(existing => existing.name.trim().toLowerCase() === h.name.toLowerCase());
                                    return `
                                        <button type="button" data-fp-click="toggleQuickHabitSuggestion" data-fp-arg0="${origIdx}" data-fp-argtypes="num" class="fp-ob-chip ${active ? 'active' : ''}">
                                            <span>${h.icon}</span>
                                            <span>${escapeHtml(h.name)}</span>
                                            ${active ? '<i class="fa-solid fa-check text-[10px]" style="color:var(--v-accent)"></i>' : '<i class="fa-solid fa-plus text-[9px] opacity-60"></i>'}
                                        </button>
                                    `;
                                }).join('')}
                            </div>
                        </div>

                        <div class="p-3.5 rounded-2xl border space-y-2.5 text-xs" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <label for="ob-habit-name-input" class="block font-bold" style="color:var(--v-fg)">Or Create Your Own Habit</label>
                            <input type="text" id="ob-habit-name-input" placeholder="${isStudyingOn ? 'e.g. Practice coding for 30 mins...' : 'e.g. Morning walk for 20 mins, Read 10 pages...'}"
                                data-fp-enter="addHabitFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool"
                                class="w-full px-3.5 py-2 rounded-xl font-bold focus:outline-none">
                            <div class="flex flex-col sm:flex-row gap-2">
                                <select id="ob-habit-freq-select" aria-label="Habit weekly frequency" class="flex-1 px-3 py-2 rounded-xl font-bold focus:outline-none">
                                    <option value="7">Every day (7d/wk)</option>
                                    <option value="5">Weekdays (5d/wk)</option>
                                    <option value="4">4 days / week</option>
                                    <option value="3">3 days / week</option>
                                </select>
                                <button type="button" data-fp-click="addHabitFromOnboarding" data-fp-arg0="false" data-fp-argtypes="bool" class="v-accent-btn px-4 py-2 rounded-xl font-extrabold shrink-0">
                                    + Add Habit
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="lg:col-span-6 p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        <div class="flex items-center justify-between">
                            <span class="text-xs font-extrabold" style="color:var(--v-fg)">Your Active Habits &amp; Targets (${habits.length})</span>
                            ${habits.length > 0 ? `<span class="text-[10.5px] font-semibold" style="color:var(--v-fg3)">Adjust targets</span>` : ''}
                        </div>
                        ${habits.length === 0 ? `
                            <p class="text-xs py-8 text-center" style="color:var(--v-fg3);">
                                No habits added yet. Tap any idea or create your own.
                            </p>
                        ` : `
                            <div class="space-y-2 max-h-56 overflow-y-auto pr-1 flex-1">
                                ${habits.map((h) => {
                                    const targetVal = h.targetPerWeek || 7;
                                    return `
                                        <div class="p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs" style="background:var(--v-bg2);border-color:var(--v-bdr2);">
                                            <div class="flex items-center gap-2 min-w-0 flex-1">
                                                <span class="text-base shrink-0">${h.icon || '🌱'}</span>
                                                <div class="truncate">
                                                    <p class="font-bold truncate" style="color:var(--v-fg)">${escapeHtml(h.name)}</p>
                                                    <span class="text-[10px] font-semibold opacity-75" style="color:var(--v-fg2)">${escapeHtml(h.category || 'Personal')}</span>
                                                </div>
                                            </div>
                                            <div class="flex items-center gap-1.5 shrink-0">
                                                <select aria-label="Weekly goal for ${escapeHtml(h.name)}" data-fp-change="updateHabitTargetFromOnboarding" data-fp-arg0="${h.id}" data-fp-arg1="$val" data-fp-argtypes="str,$val" class="px-2 py-1 rounded-lg font-bold text-xs border focus:outline-none cursor-pointer">
                                                    <option value="7" ${targetVal === 7 ? 'selected' : ''}>7d / wk</option>
                                                    <option value="6" ${targetVal === 6 ? 'selected' : ''}>6d / wk</option>
                                                    <option value="5" ${targetVal === 5 ? 'selected' : ''}>5d / wk</option>
                                                    <option value="4" ${targetVal === 4 ? 'selected' : ''}>4d / wk</option>
                                                    <option value="3" ${targetVal === 3 ? 'selected' : ''}>3d / wk</option>
                                                    <option value="2" ${targetVal === 2 ? 'selected' : ''}>2d / wk</option>
                                                    <option value="1" ${targetVal === 1 ? 'selected' : ''}>1d / wk</option>
                                                </select>
                                                <button type="button" data-fp-click="removeHabitFromOnboarding" data-fp-arg0="${h.id}" class="p-1 rounded-lg text-rose-400 opacity-70 hover:opacity-100 hover:bg-rose-500/10 transition cursor-pointer" title="Remove habit">
                                                    <i class="fa-solid fa-xmark text-xs"></i>
                                                </button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        `}
                    </div>
                </div>

                <div class="pt-3 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_d" class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                        ← Back
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_d" data-fp-arg1="true" data-fp-argtypes="str,bool" class="px-4 py-2 rounded-xl text-xs font-bold transition hover:underline" style="color:var(--v-fg2)">
                            Skip for now
                        </button>
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_d" data-fp-arg1="false" data-fp-argtypes="str,bool" class="v-accent-btn px-6 py-2 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5">
                            <span>Continue</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        if (typeof window.fpEnhanceAllSelects === 'function') window.fpEnhanceAllSelects(stage);
        return;
    }

    // -------------------------------------------------------------------------
    // STEP E: Water Settings & Study Plans (Wide 2-Col)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_e') {
        const waterOn = state.waterRemindersEnabled !== false;
        const studyOn = Boolean(state.studyPlanEnabled);
        const goalMl = state.dailyWaterGoalMl || 2500;
        const glassMl = state.glassSizeMl || 250;
        const intervalMin = state.waterReminderIntervalMin || 90;
        const pomoMin = (state.timerSettings && state.timerSettings.pomodoro) || 25;

        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="space-y-1 text-center max-w-xl mx-auto">
                    <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                        Let's make your routine work for you 💧
                    </h2>
                    <p class="text-xs font-medium" style="color:var(--v-fg2)">
                        Personalize your hydration reminders, Pomodoro pace, and weekly rest days.
                    </p>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch text-xs">
                    <!-- Left Column: Water Goal & Rest Days -->
                    <div class="flex flex-col justify-between gap-3">
                        <div class="p-4 rounded-2xl border space-y-3" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <div class="flex items-center justify-between gap-3">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center text-sm shrink-0">
                                        <i class="fa-solid fa-glass-water"></i>
                                    </div>
                                    <div>
                                        <h3 class="font-extrabold text-xs sm:text-sm" style="color:var(--v-fg)">Water &amp; Hydration Reminders</h3>
                                        <p class="text-[11px]" style="color:var(--v-fg2)">Stay hydrated while you study</p>
                                    </div>
                                </div>
                                <button type="button" role="switch" aria-checked="${waterOn}" data-fp-click="toggleOnboardingWaterReminders" class="fp-toggle-switch ${waterOn ? 'active' : ''} shrink-0">
                                    <span class="fp-toggle-knob"></span>
                                </button>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 ${waterOn ? '' : 'opacity-50'}">
                                <div>
                                    <label for="ob-water-goal-input" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Goal (ml)</label>
                                    <input type="number" id="ob-water-goal-input" step="250" min="1000" max="6000" value="${goalMl}" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                                </div>
                                <div>
                                    <label for="ob-water-glass-select" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Glass Size</label>
                                    <select id="ob-water-glass-select" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                                        <option value="200" ${glassMl === 200 ? 'selected' : ''}>200 ml (Small cup)</option>
                                        <option value="250" ${glassMl === 250 ? 'selected' : ''}>250 ml (Standard)</option>
                                        <option value="300" ${glassMl === 300 ? 'selected' : ''}>300 ml (Mug)</option>
                                        <option value="500" ${glassMl === 500 ? 'selected' : ''}>500 ml (Bottle)</option>
                                    </select>
                                </div>
                                <div>
                                    <label for="ob-water-interval-select" class="block font-bold mb-1 text-[11px]" style="color:var(--v-fg2)">Reminder Frequency</label>
                                    <select id="ob-water-interval-select" class="w-full px-3 py-2 rounded-xl font-bold focus:outline-none">
                                        <option value="60" ${intervalMin === 60 ? 'selected' : ''}>Every 60 mins</option>
                                        <option value="90" ${intervalMin === 90 ? 'selected' : ''}>Every 90 mins</option>
                                        <option value="120" ${intervalMin === 120 ? 'selected' : ''}>Every 2 hours</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="p-4 rounded-2xl border space-y-2.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div>
                                    <h3 class="font-extrabold text-xs sm:text-sm" style="color:var(--v-fg)">Weekly Scheduled Rest Days</h3>
                                    <p class="text-[11px]" style="color:var(--v-fg2)">Excluded from Streak Consistency penalty</p>
                                </div>
                                <span class="text-[10px] font-bold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);color:var(--v-accent);">
                                    ${(state.scheduledRestDays || []).length} selected
                                </span>
                            </div>
                            <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                                ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dName, dIdx) => {
                                    const active = Array.isArray(state.scheduledRestDays) && state.scheduledRestDays.includes(dIdx);
                                    return `<button type="button" data-fp-click="toggleOnboardingRestDay" data-fp-arg0="${dIdx}" data-fp-argtypes="num"
                                        class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border transition ${active ? 'v-accent-btn shadow-sm' : ''}"
                                        style="${active ? '' : 'background:var(--v-bg2);border-color:var(--v-bdr3);color:var(--v-fg2);'}">
                                        ${dName}
                                    </button>`;
                                }).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Right Column: Study Plan & Pomodoro Target -->
                    <div class="p-4 rounded-2xl border flex flex-col justify-between gap-3.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                        <div class="flex items-center justify-between gap-3">
                            <div class="flex items-center gap-2.5">
                                <div class="w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0" style="background:rgba(var(--v-accent-rgb),0.15);color:var(--v-accent);">
                                    <i class="fa-solid fa-calendar-check"></i>
                                </div>
                                <div>
                                    <h3 class="font-extrabold text-xs sm:text-sm" style="color:var(--v-fg)">Study Plan &amp; Pomodoro Target</h3>
                                    <p class="text-[11px]" style="color:var(--v-fg2)">Choose your preferred daily study pace</p>
                                </div>
                            </div>
                            <button type="button" role="switch" aria-checked="${studyOn}" data-fp-click="toggleOnboardingStudyPlan" class="fp-toggle-switch ${studyOn ? 'active' : ''} shrink-0">
                                <span class="fp-toggle-knob"></span>
                            </button>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 ${studyOn ? '' : 'opacity-45 pointer-events-none'}" aria-disabled="${!studyOn}">
                            ${[
                                { name: 'Light Daily Flow', hrs: 2, sess: 2, days: 'Mon, Tue, Wed, Thu, Fri', desc: '2h / 2 sessions' },
                                { name: 'Balanced Weekdays', hrs: 3, sess: 3, days: 'Mon, Tue, Wed, Thu, Fri', desc: '3h / 3 sessions' },
                                { name: 'Exam Sprint', hrs: 5, sess: 5, days: 'Mon, Tue, Wed, Thu, Fri, Sat', desc: '5h / 5 sessions' }
                            ].map(p => {
                                const active = studyOn && obSelectedStudyPreset === p.name;
                                return `
                                    <button type="button" ${studyOn ? '' : 'disabled'} data-fp-click="selectOnboardingStudyPlanPreset" data-fp-arg0="${p.name}" data-fp-arg1="${p.hrs}" data-fp-arg2="${p.sess}" data-fp-arg3="${p.days}" data-fp-argtypes="str,num,num,str"
                                        class="p-3 rounded-xl border text-left transition ${active ? 'ring-2' : ''}"
                                        style="background:var(--v-bg2);border-color:${active ? 'var(--v-accent)' : 'var(--v-bdr3)'};">
                                        <p class="font-extrabold text-xs" style="color:var(--v-fg)">${p.name}</p>
                                        <p class="text-[10px] mt-0.5 font-semibold" style="color:var(--v-accent)">${p.desc}</p>
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        <div class="flex items-center justify-between gap-3 pt-1 ${studyOn ? '' : 'opacity-45 pointer-events-none'}">
                            <label for="ob-pomo-duration-select" class="font-bold text-[11px]" style="color:var(--v-fg2)">Default Pomodoro Session Length:</label>
                            <select id="ob-pomo-duration-select" ${studyOn ? '' : 'disabled'} class="px-3 py-1.5 rounded-xl font-bold focus:outline-none">
                                <option value="15" ${pomoMin === 15 ? 'selected' : ''}>15 mins (Blitz)</option>
                                <option value="25" ${pomoMin === 25 ? 'selected' : ''}>25 mins (Classic)</option>
                                <option value="45" ${pomoMin === 45 ? 'selected' : ''}>45 mins (Deep Work)</option>
                                <option value="60" ${pomoMin === 60 ? 'selected' : ''}>60 mins (Extra+)</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div class="pt-3 border-t flex items-center justify-between gap-2 flex-wrap" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_e" class="px-4 py-2 rounded-xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                        ← Back
                    </button>
                    <div class="flex items-center gap-2">
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_e" data-fp-arg1="true" data-fp-argtypes="str,bool" class="px-4 py-2 rounded-xl text-xs font-bold transition hover:underline" style="color:var(--v-fg2)">
                            Skip for now
                        </button>
                        <button type="button" data-fp-click="goOnboardingNext" data-fp-arg0="step_e" data-fp-arg1="false" data-fp-argtypes="str,bool" class="v-accent-btn px-6 py-2 rounded-xl text-xs font-extrabold shadow-md transition flex items-center gap-1.5">
                            <span>Continue</span>
                            <i class="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        if (typeof window.fpEnhanceAllSelects === 'function') window.fpEnhanceAllSelects(stage);
        return;
    }

    // -------------------------------------------------------------------------
    // STEP F: Notifications, App Sound & Popups (Wide 2-Col)
    // -------------------------------------------------------------------------
    if (stepKey === 'step_f') {
        const soundOn = state.soundEnabled !== false;
        const popupsOn = state.inAppPopupsEnabled !== false;
        const channels = state.notificationChannels || { pomodoro: true, tasks: true, habits: true, hydration: true };
        const permState = typeof getSystemNotificationPermissionState === 'function' ? getSystemNotificationPermissionState() : 'default';

        stage.innerHTML = `
            <div class="fp-ob-card space-y-4">
                <div class="space-y-1 text-center max-w-xl mx-auto">
                    <h2 class="text-xl sm:text-2xl font-black tracking-tight" style="color:var(--v-fg)">
                        Want a little nudge when you need it? 🔔
                    </h2>
                    <p class="text-xs font-medium" style="color:var(--v-fg2)">
                        Tasks, habits, study time — gentle reminders so things don't slip your mind.
                    </p>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch text-xs">
                    <!-- Left Column: Sound, Popups & Reminder Channels -->
                    <div class="space-y-3">
                        <div class="p-3.5 rounded-2xl border space-y-2.5" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <div class="flex items-center justify-between">
                                <span class="text-[11px] font-extrabold uppercase tracking-wider" style="color:var(--v-accent)">App Sound &amp; Popups</span>
                                <button type="button" data-fp-click="playNotificationChime" data-fp-arg0="success" class="text-[11px] font-bold px-2.5 py-1 rounded-lg border hover:opacity-90" style="border-color:var(--v-bdr3);color:var(--v-fg);">
                                    🔊 Preview Chime
                                </button>
                            </div>

                            <div data-fp-click="toggleOnboardingSoundSwitch" class="p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer" style="background:var(--v-bg2);border-color:var(--v-bdr3);">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-8 h-8 rounded-lg flex items-center justify-center" style="background:rgba(var(--v-accent-rgb),0.15);color:var(--v-accent);">
                                        <i class="fa-solid fa-volume-high"></i>
                                    </div>
                                    <div>
                                        <p class="font-extrabold text-xs" style="color:var(--v-fg)">App Sound &amp; Harmonic Chimes</p>
                                        <p class="text-[10.5px]" style="color:var(--v-fg2)">Pomodoro alarms &amp; gentle check-in chimes</p>
                                    </div>
                                </div>
                                <button type="button" role="switch" aria-checked="${soundOn}" data-fp-stop="1" data-fp-click="toggleOnboardingSoundSwitch" class="fp-toggle-switch ${soundOn ? 'active' : ''} shrink-0">
                                    <span class="fp-toggle-knob"></span>
                                </button>
                            </div>

                            <div data-fp-click="toggleOnboardingPopupSwitch" class="p-2.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer" style="background:var(--v-bg2);border-color:var(--v-bdr3);">
                                <div class="flex items-center gap-2.5">
                                    <div class="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
                                        <i class="fa-solid fa-message"></i>
                                    </div>
                                    <div>
                                        <p class="font-extrabold text-xs" style="color:var(--v-fg)">In-App Toast Popups</p>
                                        <p class="text-[10.5px]" style="color:var(--v-fg2)">Floating popups for reminders &amp; streaks</p>
                                    </div>
                                </div>
                                <button type="button" role="switch" aria-checked="${popupsOn}" data-fp-stop="1" data-fp-click="toggleOnboardingPopupSwitch" class="fp-toggle-switch ${popupsOn ? 'active' : ''} shrink-0">
                                    <span class="fp-toggle-knob"></span>
                                </button>
                            </div>
                        </div>

                        <div class="p-3.5 rounded-2xl border space-y-2" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                            <p class="text-[10.5px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Reminder Channels</p>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                ${[
                                    { key: 'pomodoro', icon: '⏱️', title: 'Pomodoro Timer', desc: 'Focus & breaks' },
                                    { key: 'tasks', icon: '📋', title: 'Due-Today Tasks', desc: 'Morning 8 AM alerts' },
                                    { key: 'habits', icon: '🔥', title: 'Habit Streak', desc: 'Evening 7 PM check' },
                                    { key: 'hydration', icon: '💧', title: 'Hydration', desc: `Every ${state.waterReminderIntervalMin || 90}m` }
                                ].map(ch => {
                                    const isOn = channels[ch.key] !== false;
                                    return `
                                        <div data-fp-click="toggleOnboardingNotifChannel" data-fp-arg0="${ch.key}" class="p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition" style="background:var(--v-bg2);border-color:${isOn ? 'var(--v-accent)' : 'var(--v-bdr3)'};">
                                            <div class="flex items-center gap-2 min-w-0">
                                                <span class="text-sm shrink-0">${ch.icon}</span>
                                                <div class="min-w-0">
                                                    <p class="font-extrabold text-[11px] truncate" style="color:var(--v-fg)">${ch.title}</p>
                                                    <p class="text-[10px] truncate" style="color:var(--v-fg2)">${ch.desc}</p>
                                                </div>
                                            </div>
                                            <input type="checkbox" aria-label="Enable ${ch.title} notifications" ${isOn ? 'checked' : ''} data-fp-stop="1" data-fp-click="toggleOnboardingNotifChannel" data-fp-arg0="${ch.key}" class="w-4 h-4 rounded accent-indigo-600 shrink-0 cursor-pointer">
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Right Column: System Notification Access Card -->
                    <div class="p-5 rounded-2xl border flex flex-col justify-between gap-4" style="background:rgba(var(--v-accent-rgb),0.1);border-color:rgba(var(--v-accent-rgb),0.32);">
                        <div class="space-y-3">
                            <div class="flex items-center justify-between gap-2 flex-wrap">
                                <div class="flex items-center gap-2">
                                    <i class="fa-solid fa-bell text-base" style="color:var(--v-accent)"></i>
                                    <span class="text-sm font-extrabold" style="color:var(--v-fg)">System Notification Access</span>
                                </div>
                                <span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border" style="border-color:var(--v-bdr3);background:var(--v-bg0);color:var(--v-accent);">
                                    ${permState === 'granted' ? 'Permission Granted ✅' : (permState === 'denied' ? 'Blocked in Browser Settings' : 'Click Below to Allow')}
                                </span>
                            </div>
                            <p class="text-xs leading-relaxed" style="color:var(--v-fg2)">
                                Allowing notification access lets FocusPulse alert you when a Pomodoro finishes or when it's time to drink water — even if the app is minimized or in the background.
                            </p>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <button type="button" data-fp-click="handleOnboardingGrantNotifications" class="v-accent-btn py-3 px-4 rounded-2xl font-extrabold text-xs sm:text-sm shadow-lg transition flex items-center justify-center gap-2">
                                <i class="fa-solid fa-bell"></i>
                                <span>Yep, let's do it!</span>
                            </button>
                            <button type="button" data-fp-click="handleOnboardingSkipNotifications" class="py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm border transition hover:opacity-90 flex items-center justify-center gap-2" style="background:var(--v-bg0);border-color:var(--v-bdr3);color:var(--v-fg2);">
                                <span>Maybe later</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="pt-2 border-t flex items-center justify-between text-xs" style="border-color:var(--v-bdr)">
                    <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="step_f" class="px-4 py-2 rounded-xl font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                        ← Back
                    </button>
                    <span class="text-[11px] font-medium" style="color:var(--v-fg3)">You can change these anytime in Settings → Notifications</span>
                </div>
            </div>
        `;
        return;
    }

    // -------------------------------------------------------------------------
    // FINAL COMPLETION SCREEN ('complete')
    // -------------------------------------------------------------------------
    const rawDisplayNm = ((state.user && state.user.name) ? state.user.name.trim() : '');
    const cleanDisplayNm = ['Student Scholar', 'Guest', 'Guest Scholar', 'Scholar', 'Google Scholar'].includes(rawDisplayNm) ? '' : rawDisplayNm;
    const displayName = cleanDisplayNm || (state.userType !== 'authenticated' ? getSavedLocalGuestName() : '') || '';
    const courses = Array.isArray(state.courses) ? state.courses : [];
    const pendingTasks = (state.tasks || []).filter(t => !t.completed);
    const habits = Array.isArray(state.habits) ? state.habits : [];
    const soundOn = state.soundEnabled !== false;
    const popupsOn = state.inAppPopupsEnabled !== false;

    stage.innerHTML = `
        <div class="fp-ob-card text-center space-y-6">
            <div class="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-2xl shadow-xl border overflow-hidden" style="background:var(--v-accent);color:var(--v-accent-fg);border-color:rgba(255,255,255,0.2);">
                ${state.user && state.user.avatarDataUrl
                    ? `<img src="${state.user.avatarDataUrl}" alt="" class="w-full h-full object-cover">`
                    : '🎉'
                }
            </div>

            <div class="space-y-2 max-w-md mx-auto">
                <h2 class="text-2xl sm:text-3xl font-black tracking-tight" style="color:var(--v-fg)">
                    ${displayName ? `You're all set, ${escapeHtml(displayName.split(' ')[0])}! 🎉` : `You're all set! 🎉`}
                </h2>
                <p class="text-xs sm:text-sm font-medium leading-relaxed" style="color:var(--v-fg2)">
                    Your space is ready. Let's make today count — one little step at a time.
                </p>
            </div>

            <!-- Dynamic Personalized Summary Grid -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs">
                <div class="p-3.5 rounded-2xl border space-y-1" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-accent)">👋 Profile &amp; Space</span>
                    <p class="font-extrabold text-sm" style="color:var(--v-fg)">${escapeHtml(displayName || state.authEmail || 'Ready')}</p>
                    <p class="text-[11px]" style="color:var(--v-fg2)">${state.userType === 'authenticated' ? 'Cloud Synced Account Active' : 'Guest Workspace Saved Locally'} • ${state.theme === 'light' ? 'Light Surface' : 'Dark Surface'}</p>
                </div>

                <div class="p-3.5 rounded-2xl border space-y-1" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-accent)">📚 Courses (${courses.length})</span>
                    <p class="font-extrabold text-sm truncate" style="color:var(--v-fg)">${courses.length > 0 ? escapeHtml(courses.map(c => c.name).join(', ')) : 'No courses added yet'}</p>
                    <p class="text-[11px]" style="color:var(--v-fg2)">${courses.length > 0 ? '2-letter subject badges ready' : 'Add anytime in Courses & Badges'}</p>
                </div>

                <div class="p-3.5 rounded-2xl border space-y-1" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-accent)">✍️ Tasks &amp; Habits</span>
                    <p class="font-extrabold text-sm" style="color:var(--v-fg)">${pendingTasks.length} Pending Task${pendingTasks.length === 1 ? '' : 's'} • ${habits.length} Habit${habits.length === 1 ? '' : 's'}</p>
                    <p class="text-[11px] truncate" style="color:var(--v-fg2)">${pendingTasks[0] ? 'Next: ' + escapeHtml(pendingTasks[0].title) : 'Ready for your first task'}</p>
                </div>

                <div class="p-3.5 rounded-2xl border space-y-1" style="background:var(--v-bg0);border-color:var(--v-bdr2);">
                    <span class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-accent)">🔔 Reminders &amp; Routine</span>
                    <p class="font-extrabold text-sm" style="color:var(--v-fg)">Sound ${soundOn ? 'ON' : 'OFF'} • Popups ${popupsOn ? 'ON' : 'OFF'}</p>
                    <p class="text-[11px]" style="color:var(--v-fg2)">Water: ${state.dailyWaterGoalMl || 2500}ml (${state.waterReminderIntervalMin || 90}m) • Pomodoro: ${(state.timerSettings && state.timerSettings.pomodoro) || 25}m</p>
                </div>
            </div>

            <div class="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button type="button" data-fp-click="goOnboardingBack" data-fp-arg0="complete" class="w-full sm:w-auto px-4 py-3 rounded-2xl text-xs font-bold border transition hover:opacity-80" style="border-color:var(--v-bdr3);color:var(--v-fg2);">
                    ← Review Steps
                </button>
                <button type="button" data-fp-click="finishOnboardingAndEnterApp" class="v-accent-btn w-full sm:flex-1 py-3.5 px-6 rounded-2xl font-extrabold text-sm shadow-xl transition flex items-center justify-center gap-2">
                    <span>Let's get started</span>
                    <i class="fa-solid fa-arrow-right"></i>
                </button>
            </div>
        </div>
    `;
}

// Explicit window exports for inline HTML event handlers
window.handleOnboardingSignInSubmit = handleOnboardingSignInSubmit;
window.handleOnboardingSignUpSubmit = handleOnboardingSignUpSubmit;
window.handleOnboardingForgotSubmit = handleOnboardingForgotSubmit;
window.openOnboardingAuthScreen = openOnboardingAuthScreen;
window.completeLocalAccountFallback = completeLocalAccountFallback;
window.toggleObPasswordVisibility = toggleObPasswordVisibility;
window.startGuestOnboardingFlow = startGuestOnboardingFlow;
window.skipSetupAndGoHomeNow = skipSetupAndGoHomeNow;


function startGuestOnboardingFlow() {
    showNotification("Sign In Required 🔒", "Please sign in or create an account to use FocusPulse.", "info");
    openOnboardingAuthScreen('signup');
}

function skipSetupAndGoHomeNow() {
    if (!window.appState || window.appState.userType !== 'authenticated') {
        showNotification("Account Required 🔒", "Please sign in or create an account to access the dashboard.", "warning");
        openOnboardingAuthScreen('signin');
        return;
    }
    closeOnboardingShell();
    switchAppView('home', false);
}

function toggleObTaskCourseVisibility(catValue) {
    const wrap = document.getElementById('ob-task-course-wrap');
    const select = document.getElementById('ob-task-course-select');
    if (!wrap) return;
    if (catValue === 'Studies') {
        wrap.classList.remove('hidden');
    } else {
        wrap.classList.add('hidden');
        if (select) select.value = '';
    }
}
window.toggleObTaskCourseVisibility = toggleObTaskCourseVisibility;

function restoreGuestWorkspaceBackupIfAny() {
    try {
        const raw = localStorage.getItem('focuspulse_guest_cache_backup');
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return false;
        window.appState = Object.assign(window.appState || {}, parsed);
        window.appState.userType = 'guest';
        window.appState.lastLoginMethod = 'guest';
        window.appState.authEmail = '';
        window.appState.authUid = null;
        return true;
    } catch (e) {
        return false;
    }
}

window.linkEmailForListedGuest = function() {
    if (!window.appState || window.appState.userType !== 'guest') {
        restoreGuestWorkspaceBackupIfAny();
    }
    window._fpGuestLinkIntent = true;
    openOnboardingAuthScreen('signup', 'link-guest');
};

window.loginListedGuestProfile = function() {
    if (!window.appState || window.appState.userType !== 'guest') {
        restoreGuestWorkspaceBackupIfAny();
    }
    window.continueAsGuest();
};

window.quickSignInLastAccount = async function() {
    if (typeof window.directLoginLastAccount === 'function') {
        return await window.directLoginLastAccount();
    }
    let lastAccount = null;
    try {
        if (window.fpSecureStorage?.getJson) {
            lastAccount = window.fpSecureStorage.getJson('focuspulse_last_logged_in_account', null);
        } else {
            const raw = localStorage.getItem('focuspulse_last_logged_in_account');
            if (raw) lastAccount = JSON.parse(raw);
        }
    } catch (e) {}

    if (lastAccount && (lastAccount.lastLoginMethod === 'guest' || lastAccount.userType === 'guest')) {
        window.loginListedGuestProfile();
    } else if (lastAccount && lastAccount.email) {
        openOnboardingAuthScreen('signin');
    } else {
        openOnboardingAuthScreen('signin');
    }
};

window.confirmRemoveAccountFromDevice = function() {
    const doRemove = () => {
        let removedEmail = '';
        let removedUid = '';
        try {
            const parsed = window.fpSecureStorage?.getJson
                ? window.fpSecureStorage.getJson('focuspulse_last_logged_in_account', null)
                : (() => { const r = localStorage.getItem('focuspulse_last_logged_in_account'); return r ? JSON.parse(r) : null; })();
            if (parsed) {
                removedEmail = (parsed?.email || '').trim().toLowerCase();
                removedUid = (parsed?.uid || '').trim();
            }
        } catch (e) {}
        if (window.appState?.authEmail) removedEmail = removedEmail || window.appState.authEmail.trim().toLowerCase();
        if (window.appState?.authUid) removedUid = removedUid || window.appState.authUid;

        if (typeof window.teardownRealtimeCloudListeners === 'function') {
            window.teardownRealtimeCloudListeners();
        }
        window.currentFirebaseUser = null;
        window._fpGuestLinkIntent = false;
        localStorage.setItem('focuspulse_explicitly_logged_out', 'true');
        [
            'focuspulse_last_logged_in_account',
            'focuspulse_has_authed_account',
            'focuspulse_auth_email',
            'focuspulse_auth_uid',
            'focuspulse_custom_user',
            'focuspulse_launch_state',
            'focuspulse_state',
            'focuspulse_onboarding_v1',
            'focuspulse_guest_cache_backup'
        ].forEach(k => localStorage.removeItem(k));
        if (removedEmail) {
            localStorage.removeItem(`focuspulse_account_cache_${removedEmail}`);
        }
        if (removedUid) {
            localStorage.removeItem(`focuspulse_account_uid_${removedUid}`);
            localStorage.removeItem(`focuspulse_onboarding_${removedUid}`);
        }
        if (window.appState) {
            window.appState.userType = null;
            window.appState.authEmail = '';
            window.appState.authUid = null;
            window.appState.lastLoginMethod = null;
            window.appState.hasCompletedOnboarding = false;
            window.appState.onboardingStep = 'welcome';
            window.appState.user = { name: '', subjects: '', isCustomName: false, avatarDataUrl: '' };
            window.appState.tasks = [];
            window.appState.taskHistory = [];
            window.appState.habits = [];
            window.appState.courses = [];
            window.appState.streakCount = 0;
            window.appState.bestStreak = 0;
            window.appState.waterIntakeMl = 0;
            window.appState.focusMinutesLogged = 0;
        }
        if (typeof saveState === 'function') saveState(false);
        if (typeof window.updateOnboardingAccountStatusUI === 'function') window.updateOnboardingAccountStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof showNotification === 'function') {
            showNotification("Account Removed", "Profile removed from this device.", "info");
        }
        renderOnboardingAuthView('welcome');
    };
    if (typeof window.fpConfirmDialog === 'function') {
        window.fpConfirmDialog({
            title: 'Remove Account from Device?',
            message: 'Remove this profile and cached workspace from this device? You can sign in again anytime.',
            confirmLabel: 'Remove Profile',
            tone: 'danger',
            onConfirm: doRemove
        });
    } else {
        doRemove();
    }
};

window.handleAccountDeletedReset = function(emailKey = '', uid = '') {
    try {
        localStorage.setItem('focuspulse_explicitly_logged_out', 'true');
        [
            'focuspulse_last_logged_in_account',
            'focuspulse_has_authed_account',
            'focuspulse_auth_email',
            'focuspulse_auth_uid',
            'fp_has_authed_account',
            'focuspulse_guest_name',
            'focuspulse_guest_profile_name',
            'focuspulse_custom_user',
            'focuspulse_state',
            'focuspulse_onboarding_v1',
            'focuspulse_auth_token',
            'focuspulse_local_guest_name',
            'focuspulse_guest_avatar',
            'focuspulse_launch_state'
        ].forEach(k => localStorage.removeItem(k));
        if (uid) {
            localStorage.removeItem('focuspulse_cloud_user_' + uid);
            localStorage.removeItem(`focuspulse_account_uid_${uid}`);
            localStorage.removeItem(`focuspulse_onboarding_${uid}`);
        }
        if (emailKey) {
            localStorage.removeItem('focuspulse_cloud_user_' + emailKey);
            localStorage.removeItem('focuspulse_cloud_user_user_' + emailKey);
            localStorage.removeItem(`focuspulse_account_cache_${emailKey}`);
            try {
                const rawAcc = localStorage.getItem('focuspulse_registered_accounts');
                if (rawAcc) {
                    const accs = JSON.parse(rawAcc);
                    if (accs && accs[emailKey]) {
                        delete accs[emailKey];
                        localStorage.setItem('focuspulse_registered_accounts', JSON.stringify(accs));
                    }
                }
            } catch (err) {}
        }
    } catch (e) {}
    if (window.appState) {
        if (typeof getDefaultCourses === 'function') window.appState.courses = getDefaultCourses();
        if (typeof generateSampleHabits === 'function') window.appState.habits = generateSampleHabits();
        if (typeof generateInitialTasks === 'function') window.appState.tasks = generateInitialTasks();
        window.appState.userType = null;
        window.appState.authEmail = '';
        window.appState.authUid = null;
        window.appState.hasCompletedOnboarding = false;
        window.appState.onboardingStep = 'welcome';
        window.appState.user = {
            name: '',
            subjects: '',
            avatar: 'fa-user-astronaut',
            avatarDataUrl: '',
            isCustomName: false
        };
    }
    if (typeof saveState === 'function') saveState(false);
    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof switchAppView === 'function') switchAppView('home', false);
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    if (typeof window.updateUI === 'function') window.updateUI();
    openOnboardingAuthScreen('welcome', 'reset');
};

window.confirmRemoveGuestProfile = function() {
    const doRemoveGuest = () => {
        if (typeof window.teardownRealtimeCloudListeners === 'function') {
            window.teardownRealtimeCloudListeners();
        }
        window._fpGuestLinkIntent = false;
        localStorage.setItem('focuspulse_explicitly_logged_out', 'true');
        [
            'focuspulse_local_guest_name',
            'focuspulse_guest_name',
            'focuspulse_guest_profile_name',
            'focuspulse_guest_avatar',
            'focuspulse_custom_user',
            'focuspulse_guest_cache_backup',
            'focuspulse_launch_state',
            'focuspulse_state',
            'focuspulse_onboarding_v1'
        ].forEach(k => localStorage.removeItem(k));
        try {
            const parsed = window.fpSecureStorage?.getJson
                ? window.fpSecureStorage.getJson('focuspulse_last_logged_in_account', null)
                : (() => { const r = localStorage.getItem('focuspulse_last_logged_in_account'); return r ? JSON.parse(r) : null; })();
            if (parsed && (parsed.lastLoginMethod === 'guest' || parsed.userType === 'guest')) {
                localStorage.removeItem('focuspulse_last_logged_in_account');
            }
        } catch (e) {}
        if (window.appState) {
            window.appState.userType = null;
            window.appState.authEmail = '';
            window.appState.authUid = null;
            window.appState.lastLoginMethod = null;
            window.appState.hasCompletedOnboarding = false;
            window.appState.onboardingStep = 'welcome';
            window.appState.user = { name: '', subjects: '', isCustomName: false, avatarDataUrl: '' };
            window.appState.tasks = [];
            window.appState.taskHistory = [];
            window.appState.habits = [];
            window.appState.courses = [];
            window.appState.streakCount = 0;
            window.appState.bestStreak = 0;
            window.appState.waterIntakeMl = 0;
            window.appState.focusMinutesLogged = 0;
        }
        if (typeof saveState === 'function') saveState(false);
        if (typeof window.updateOnboardingAccountStatusUI === 'function') window.updateOnboardingAccountStatusUI();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof showNotification === 'function') {
            showNotification("Guest Profile Removed", "Guest data has been cleared from this device.", "info");
        }
        openOnboardingAuthScreen('welcome', 'reset');
    };
    if (typeof window.fpConfirmDialog === 'function') {
        window.fpConfirmDialog({
            title: 'Remove Guest Profile?',
            message: 'Guest session data on this device will be cleared. Are you sure you want to remove this profile from this device?',
            confirmLabel: 'Remove Profile',
            tone: 'danger',
            onConfirm: doRemoveGuest
        });
    } else {
        doRemoveGuest();
    }
};

window.openGoogleExternalAuthModal = async function() {
    const modal = document.getElementById('google-external-auth-modal');
    const input = document.getElementById('google-auth-link-input');
    if (modal) modal.classList.remove('hidden');
    if (input) {
        input.value = (window.location.protocol.startsWith('http') && !window.location.hostname.includes('tauri.localhost'))
            ? window.location.href
            : 'Preparing local auth session...';
    }
    if (typeof window.prepareExternalGoogleAuthLink === 'function') {
        const authUrl = await window.prepareExternalGoogleAuthLink();
        if (authUrl && input) input.value = authUrl;
    }
};

window.closeGoogleExternalAuthModal = function() {
    const modal = document.getElementById('google-external-auth-modal');
    if (modal) modal.classList.add('hidden');
};

window.copyGoogleAuthLink = function() {
    const input = document.getElementById('google-auth-link-input');
    const label = document.getElementById('copy-google-auth-label');
    const link = (input && input.value && input.value.startsWith('http')) ? input.value : '';
    if (!link) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(() => {
            if (label) label.innerText = 'Copied!';
            setTimeout(() => { if (label) label.innerText = 'Copy'; }, 2000);
            if (typeof showNotification === 'function') {
                showNotification("Link Copied", "Google sign-in link copied to clipboard.", "info");
            }
        }).catch(() => {});
    }
};

window.openGoogleAuthExternal = function() {
    const input = document.getElementById('google-auth-link-input');
    const link = (input && input.value && input.value.startsWith('http')) ? input.value : '';
    if (!link) {
        window.closeGoogleExternalAuthModal();
        if (typeof window.firebaseLoginGoogle === 'function') {
            window.firebaseLoginGoogle(true);
        }
        return;
    }
    if (window.AndroidBridge?.isAndroidNative?.()) {
        if (typeof window.AndroidBridge.openExternalBrowserUrl === 'function') {
            window.AndroidBridge.openExternalBrowserUrl(link);
        } else if (typeof window.AndroidBridge.openCustomTabAuth === 'function') {
            window.AndroidBridge.openCustomTabAuth(link);
        } else if (typeof window.openExternalUrl === 'function') {
            window.openExternalUrl(link);
        }
    } else if (typeof window.openExternalUrl === 'function') {
        window.openExternalUrl(link);
    } else {
        window.open(link, '_blank');
    }
    if (typeof showNotification === 'function') {
        showNotification("Browser Opened", "Complete Google sign-in in your browser to return automatically.", "info");
    }
};

window.fpRunGoogleAuthFlow = async function({ auth, firebaseConfig, googleProvider, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithCredential, finishGoogleSignInResult, showError }) {
    const tauriInvoke = (cmd, args) => {
        if (window.__TAURI__?.core?.invoke) return window.__TAURI__.core.invoke(cmd, args);
        if (window.__TAURI_INTERNALS__?.invoke) return window.__TAURI_INTERNALS__.invoke(cmd, args);
        return null;
    };
    const isAndroidNative = Boolean(window.AndroidBridge?.isAndroidNative?.());
    const isDesktopExe = Boolean((window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke) && !isAndroidNative);
    const setUiLoading = (on, txt, cancelFn) => {
        if (typeof window.setGoogleAuthUiState === 'function') window.setGoogleAuthUiState(on, txt, cancelFn);
        if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(on, txt);
    };

    try {
        if (isAndroidNative) {
            const webClientId = (
                window.FP_PRIVATE_CONFIG?.googleWebClientId ||
                window.FOCUSPULSE_PRIVATE_CONFIG?.googleWebClientId ||
                '515313105970-oscflg0hc572ce1u55hbhqcobb0odrqh.apps.googleusercontent.com'
            ).trim();
            if (!webClientId || !window.AndroidBridge?.startNativeGoogleSignIn) {
                throw new Error("Native Google account sign-in is unavailable on this device build.");
            }
            // Pure web-free native Android flow: lists all Google accounts already signed into
            // the mobile device without opening a browser or asking to log in again.
            // External browser / Custom Tab is ONLY opened if the user explicitly uses the external link option.
            const skipNativeKey = 'fp_skip_broken_native_google_v110';
            let skipBrokenNative = false;
            try { skipBrokenNative = sessionStorage.getItem(skipNativeKey) === '1'; } catch (_) {}
            let nativeRes = null;
            if (!skipBrokenNative) {
                setUiLoading(true, 'Choose a Google account on this device...');
                nativeRes = await new Promise((resolve) => {
                    const timer = setTimeout(() => {
                        window.__fpReceiveNativeGoogleSignInResult = null;
                        resolve({ ok: false, timedOut: true, error: 'Google account selection timed out. Please try again.' });
                    }, 90000);
                    window.__fpReceiveNativeGoogleSignInResult = (p) => {
                        clearTimeout(timer);
                        window.__fpReceiveNativeGoogleSignInResult = null;
                        resolve(p || { ok: false, error: 'No response from device Google account picker.' });
                    };
                    window.AndroidBridge.startNativeGoogleSignIn(webClientId);
                });
            } else {
                nativeRes = { ok: false, statusCode: 10, error: 'Using browser Google Sign-In.' };
            }
            if (nativeRes?.cancelled) {
                if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
                return false;
            }
            if (!nativeRes?.ok || !nativeRes.idToken) {
                const isCode10OrDev = nativeRes?.statusCode === 10 || (nativeRes?.error && /code 10|SHA-1|unavailable|No Google account/i.test(nativeRes.error));
                if (isCode10OrDev) {
                    try { sessionStorage.setItem(skipNativeKey, '1'); } catch (_) {}
                }
                if (isCode10OrDev && typeof tauriInvoke === 'function') {
                    // Fallback to system browser / Custom Tab OAuth with strict single-completion guard
                    const started = await tauriInvoke('start_google_oauth', {
                        firebaseConfigJson: JSON.stringify(firebaseConfig),
                        openInBrowser: false,
                        openInAppWindow: false,
                        platform: 'android',
                        themeJson: typeof window.getFocusPulseOAuthThemeJson === 'function' ? window.getFocusPulseOAuthThemeJson() : null
                    });
                    if (started?.authUrl && (window.AndroidBridge?.openCustomTabAuth || window.AndroidBridge?.openExternalBrowserUrl)) {
                        setUiLoading(true, 'Choose your Google account in browser...', () => tauriInvoke('cancel_google_oauth', { state: started.state }));
                        let androidOAuthHandled = false;
                        const completeWithPayload = async (idToken, accessToken) => {
                            if (androidOAuthHandled) return true;
                            androidOAuthHandled = true;
                            window.__fpOnAndroidAuthDeepLink = null;
                            try { tauriInvoke('cancel_google_oauth', { state: started.state }); } catch (_) {}
                            const res = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken || null, accessToken || null));
                            return await finishGoogleSignInResult(res);
                        };
                        const deepLinkPromise = new Promise((resolve) => {
                            window.__fpOnAndroidAuthDeepLink = (payload) => {
                                if (!payload || (payload.state && payload.state !== started.state)) return;
                                window.__fpOnAndroidAuthDeepLink = null;
                                if (payload.cancelled || payload.deepLinkStatus === 'cancelled') {
                                    resolve({ cancelled: true });
                                    return;
                                }
                                resolve({ ok: Boolean(payload.idToken || payload.accessToken), idToken: payload.idToken || '', accessToken: payload.accessToken || '' });
                            };
                        });
                        if (window.AndroidBridge.openCustomTabAuth) {
                            window.AndroidBridge.openCustomTabAuth(started.authUrl);
                        } else {
                            window.AndroidBridge.openExternalBrowserUrl(started.authUrl);
                        }
                        const cb = await Promise.race([
                            tauriInvoke('wait_google_oauth_result', { state: started.state }),
                            deepLinkPromise
                        ]);
                        window.__fpOnAndroidAuthDeepLink = null;
                        if (cb?.cancelled) {
                            try { tauriInvoke('cancel_google_oauth', { state: started.state }); } catch (_) {}
                            if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
                            return false;
                        }
                        if (cb?.ok && (cb.idToken || cb.accessToken)) {
                            return await completeWithPayload(cb.idToken, cb.accessToken);
                        }
                    }
                }
                throw new Error(nativeRes?.error || "Could not sign in with a device Google account on this build.");
            }
            const cred = GoogleAuthProvider.credential(nativeRes.idToken, null);
            const res = await signInWithCredential(auth, cred);
            return await finishGoogleSignInResult(res);
        }

        if (isDesktopExe) {
            const started = await tauriInvoke('start_google_oauth', {
                firebaseConfigJson: JSON.stringify(firebaseConfig),
                openInBrowser: true,
                openInAppWindow: false,
                platform: 'desktop',
                themeJson: typeof window.getFocusPulseOAuthThemeJson === 'function' ? window.getFocusPulseOAuthThemeJson() : null
            });
            setUiLoading(true, 'Complete sign-in in your default browser...', () => tauriInvoke('cancel_google_oauth', { state: started.state }));
            const linkEl = document.getElementById('google-auth-link-input');
            if (linkEl && started.authUrl) linkEl.value = started.authUrl;
            const cb = await tauriInvoke('wait_google_oauth_result', { state: started.state });
            if (cb?.cancelled) {
                if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
                return false;
            }
            if (!cb?.ok || (!cb.idToken && !cb.accessToken)) throw new Error(cb?.error || "Could not complete Google Sign-In.");
            const cred = GoogleAuthProvider.credential(cb.idToken || null, cb.accessToken || null);
            const res = await signInWithCredential(auth, cred);
            return await finishGoogleSignInResult(res);
        }

        setUiLoading(true, 'Connecting to Google...');
        const provider = googleProvider || new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        const result = await signInWithPopup(auth, provider);
        return await finishGoogleSignInResult(result);
    } catch (err) {
        if ((err?.code === 'auth/popup-blocked' || err?.code === 'auth/operation-not-supported-in-this-environment') && !isDesktopExe && !isAndroidNative) {
            try {
                const provider = googleProvider || new GoogleAuthProvider();
                provider.setCustomParameters({ prompt: 'select_account' });
                await signInWithRedirect(auth, provider);
                return true;
            } catch (redirErr) {}
        }
        if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
            if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
            return false;
        }
        let message = "Could not complete Google Sign-In. Please try again or use email.";
        if (err?.code === 'auth/unauthorized-domain') message = `Domain "${window.location.hostname}" is not authorized in Firebase Auth settings.`;
        else if (err?.code === 'auth/popup-blocked') message = "Popup was blocked. Please allow popups in your browser.";
        else if (err?.code === 'auth/network-request-failed') message = "Network error. Please check your internet connection.";
        else if (err?.message) message = err.message;
        showError(message);
        return false;
    } finally {
        setUiLoading(false);
    }
};

window.tryGooglePopupDirect = async function() {
    window.closeGoogleExternalAuthModal();
    if (typeof window.firebaseLoginGoogle === 'function') {
        await window.firebaseLoginGoogle(true);
    }
};
