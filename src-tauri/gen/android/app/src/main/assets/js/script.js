// FocusPulse - Main Timer & App Controller (script.js)

let timerInterval = null;
let pomoBgWorker = null;
let pomoWakeLock = null;
let pomoKeepAliveOsc = null;
let pomoKeepAliveGain = null;
let activeSecondsToday = 0;

document.addEventListener('contextmenu', e => e.preventDefault());

// Initialize Inline Web Worker for background ticking when minimized to tray or screen off
function initPomodoroBackgroundWorker() {
    if (pomoBgWorker) return pomoBgWorker;
    try {
        const workerCode = `
            let iv = null;
            self.onmessage = function(e) {
                if (e.data === 'start') {
                    if (iv) clearInterval(iv);
                    iv = setInterval(() => {
                        self.postMessage('tick');
                    }, 500);
                } else if (e.data === 'stop') {
                    if (iv) {
                        clearInterval(iv);
                        iv = null;
                    }
                }
            };
        `;
        const blob = new Blob([workerCode], { type: 'application/javascript' });
        pomoBgWorker = new Worker(URL.createObjectURL(blob));
        pomoBgWorker.onmessage = function(e) {
            if (e.data === 'tick' && window.appState && window.appState.timer && window.appState.timer.isRunning) {
                syncPomodoroWallClock();
            }
        };
    } catch (e) {
        pomoBgWorker = null;
    }
    return pomoBgWorker;
}

// Silent Background Keep-Alive + MediaSession so mobile & desktop OSes keep Pomodoro active when screen is off
function startPomodoroBackgroundKeepAlive() {
    // Acquire Screen Wake Lock if supported
    requestPomodoroWakeLock();

    // Update MediaSession metadata so lock-screen / background audio controller knows FocusPulse is active
    updatePomodoroMediaSession();
}

function stopPomodoroBackgroundKeepAlive() {
    try {
        if (pomoKeepAliveOsc) {
            pomoKeepAliveOsc.stop();
            pomoKeepAliveOsc.disconnect();
            pomoKeepAliveOsc = null;
        }
        if (pomoKeepAliveGain) {
            pomoKeepAliveGain.disconnect();
            pomoKeepAliveGain = null;
        }
    } catch (e) {}

    releasePomodoroWakeLock();

    try {
        if ('mediaSession' in navigator) {
            navigator.mediaSession.playbackState = 'paused';
        }
    } catch (e) {}
}

async function requestPomodoroWakeLock() {
    try {
        if ('wakeLock' in navigator && window.appState && window.appState.timer && window.appState.timer.isRunning) {
            if (!pomoWakeLock) {
                pomoWakeLock = await navigator.wakeLock.request('screen');
                pomoWakeLock.addEventListener('release', () => {
                    pomoWakeLock = null;
                });
            }
        }
    } catch (e) {}
}

function releasePomodoroWakeLock() {
    try {
        if (pomoWakeLock) {
            pomoWakeLock.release().catch(() => {});
            pomoWakeLock = null;
        }
    } catch (e) {}
}

function updatePomodoroMediaSession() {
    try {
        if ('mediaSession' in navigator && window.appState && window.appState.timer) {
            const t = window.appState.timer;
            const mins = Math.floor((t.secondsLeft || 0) / 60);
            const secs = (t.secondsLeft || 0) % 60;
            const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            const modeLabel = t.mode === 'pomodoro' ? 'Deep Focus' : (t.mode === 'short' ? 'Short Break' : 'Long Break');
            navigator.mediaSession.metadata = new MediaMetadata({
                title: `${modeLabel} — ${timeStr}`,
                artist: 'FocusPulse Pomodoro Timer',
                album: `Session ${t.sessionCount} of ${window.appState.timerSettings.sessionsTotal || 4}`
            });
            navigator.mediaSession.playbackState = t.isRunning ? 'playing' : 'paused';
            if (!window._fpMediaHandlersBound) {
                window._fpMediaHandlersBound = true;
                try { navigator.mediaSession.setActionHandler('play', () => startTimer()); } catch (e) {}
                try { navigator.mediaSession.setActionHandler('pause', () => pauseTimer()); } catch (e) {}
                try { navigator.mediaSession.setActionHandler('stop', () => {
                    pauseTimer();
                    if (typeof setTimerMode === 'function') setTimerMode(window.appState?.timer?.mode || 'pomodoro');
                    if (window.AndroidBridge?.cancelPomodoroNotification) window.AndroidBridge.cancelPomodoroNotification();
                }); } catch (e) {}
                try { navigator.mediaSession.setActionHandler('nexttrack', () => skipToNextInterval()); } catch (e) {}
            }
        }
    } catch (e) {}
    try {
        if (window.AndroidBridge && window.appState && window.appState.timer) {
            const t = window.appState.timer;
            const mins = Math.floor((t.secondsLeft || 0) / 60);
            const secs = (t.secondsLeft || 0) % 60;
            const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
            const modeLabel = t.mode === 'pomodoro' ? 'Deep Focus' : (t.mode === 'short' ? 'Short Break' : 'Long Break');
            if (!t.isRunning && t.secondsLeft > 0 && t.secondsLeft !== (window.appState.timerSettings[t.mode] || 25) * 60) {
                if (typeof window.AndroidBridge.updatePomodoroNotification === 'function') {
                    window.AndroidBridge.updatePomodoroNotification(modeLabel, timeStr, false, 0);
                }
            } else if (!t.isRunning && t.secondsLeft <= 0) {
                if (typeof window.AndroidBridge.cancelPomodoroNotification === 'function') {
                    window.AndroidBridge.cancelPomodoroNotification();
                }
            }
        }
    } catch (e) {}
}

window.__fpOnAndroidPomodoroControl = function(action) {
    if (action === 'toggle') {
        toggleTimer();
    } else if (action === 'skip') {
        skipToNextInterval();
    } else if (action === 'startNext') {
        skipToNextInterval();
        startTimer();
    } else if (action === 'stop') {
        pauseTimer();
        if (typeof setTimerMode === 'function') setTimerMode(window.appState?.timer?.mode || 'pomodoro');
        if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroNotification === 'function') {
            window.AndroidBridge.cancelPomodoroNotification();
        }
        if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroAlarm === 'function') {
            window.AndroidBridge.cancelPomodoroAlarm();
        }
    }
};

function updatePomodoroRunningUI(isRunning) {
    const btn = document.getElementById('timer-toggle-btn');
    const icon = document.getElementById('timer-play-icon');
    const txt = document.getElementById('timer-play-text');
    const screenOffBadge = document.getElementById('pomo-screenoff-badge');

    if (isRunning) {
        if (btn) btn.className = "px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-full text-xs font-extrabold shadow-lg transition flex items-center gap-2";
        if (icon) icon.className = "fa-solid fa-pause";
        if (txt) txt.innerText = "Pause";
        if (screenOffBadge) {
            screenOffBadge.classList.remove('hidden');
            screenOffBadge.classList.add('inline-flex');
        }
    } else {
        if (btn) btn.className = "v-accent-btn px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-xs font-extrabold shadow-lg transition flex items-center gap-2";
        if (icon) icon.className = "fa-solid fa-play";
        if (txt) txt.innerText = "Start Focus";
        if (screenOffBadge) {
            screenOffBadge.classList.add('hidden');
            screenOffBadge.classList.remove('inline-flex');
        }
    }
    syncTopbarPomodoroWidget();
}

function syncTopbarPomodoroWidget() {
    const t = window.appState && window.appState.timer ? window.appState.timer : null;
    if (!t) return;
    const totalSecs = Math.max(0, Number(t.secondsLeft) || 0);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    const mode = t.mode || 'pomodoro';
    const shortMode = mode === 'pomodoro' ? 'Focus' : (mode === 'short' ? 'Break' : 'Rest');
    const fullMode = mode === 'pomodoro' ? 'Deep Focus' : (mode === 'short' ? 'Short Break' : 'Long Break');
    const running = Boolean(t.isRunning);

    const digitsEl = document.getElementById('topbar-pomo-digits');
    const modeEl = document.getElementById('topbar-pomo-mode');
    const dotEl = document.getElementById('topbar-pomo-dot');
    const toggleBtn = document.getElementById('topbar-pomo-toggle-btn');
    const toggleIcon = document.getElementById('topbar-pomo-toggle-icon');
    const readoutBtn = document.getElementById('topbar-pomo-readout');

    if (digitsEl) digitsEl.innerText = formatted;
    if (modeEl) modeEl.innerText = shortMode;
    if (dotEl) {
        dotEl.className = `w-1.5 h-1.5 rounded-full shrink-0 ${running ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`;
    }
    if (toggleIcon) {
        toggleIcon.className = `fa-solid ${running ? 'fa-pause' : 'fa-play'} text-[8px]`;
    }
    if (toggleBtn) {
        toggleBtn.title = running ? 'Pause Pomodoro (Ctrl+Space)' : 'Resume / Start Pomodoro (Ctrl+Space)';
        toggleBtn.setAttribute('aria-label', running ? 'Pause Pomodoro' : 'Start Pomodoro');
        if (running) {
            toggleBtn.style.background = '#d97706';
            toggleBtn.style.color = '#ffffff';
        } else {
            toggleBtn.style.background = 'var(--v-accent)';
            toggleBtn.style.color = 'var(--v-accent-fg)';
        }
    }
    if (readoutBtn) {
        const sess = Math.max(1, Number(t.sessionCount || 1));
        const totalSess = Number(window.appState?.timerSettings?.sessionsTotal || 4);
        readoutBtn.title = `${fullMode} • ${formatted} (Session ${sess}/${totalSess}) — Click to open Pomodoro`;
    }
}
window.syncTopbarPomodoroWidget = syncTopbarPomodoroWidget;

// Sync Pomodoro / Short / Long mode buttons, smooth sliding indicator pill, and Deep Focus badge with active accent color
function syncTimerModeAccentUI() {
    const mode = (window.appState && window.appState.timer && window.appState.timer.mode) ? window.appState.timer.mode : 'pomodoro';
    const btnPom = document.getElementById('slider-btn-pomodoro');
    const btnShort = document.getElementById('slider-btn-short');
    const btnLong = document.getElementById('slider-btn-long');
    const sliderPill = document.getElementById('timer-slider-active-pill');

    const inactiveClass = "relative z-10 flex-1 py-2 rounded-full text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors duration-200 text-center cursor-pointer";
    const activeClass = "relative z-10 flex-1 py-2 rounded-full text-xs font-extrabold transition-colors duration-200 text-center cursor-pointer";

    [btnPom, btnShort, btnLong].forEach(b => {
        if (b) {
            b.className = inactiveClass;
            b.style.background = 'transparent';
            b.style.color = '';
            b.style.borderColor = 'transparent';
        }
    });

    const activeBtn = mode === 'short' ? btnShort : (mode === 'long' ? btnLong : btnPom);
    if (activeBtn) {
        activeBtn.className = activeClass;
        activeBtn.style.background = sliderPill ? 'transparent' : 'var(--v-accent)';
        activeBtn.style.color = 'var(--v-accent-fg)';
    }
    if (sliderPill && activeBtn) {
        sliderPill.style.background = 'var(--v-accent)';
        if (typeof window.fpSyncSpringPill === 'function') {
            window.fpSyncSpringPill('timer-slider-container', 'timer-slider-active-pill', activeBtn);
        } else {
            const idx = mode === 'short' ? 1 : (mode === 'long' ? 2 : 0);
            sliderPill.style.transform = `translate3d(${idx * 100}%, 0, 0)`;
        }
    }

    const badge = document.getElementById('timer-mode-badge');
    if (badge) {
        badge.innerText = mode === 'pomodoro' ? 'Deep Focus' : (mode === 'short' ? 'Short Break' : 'Long Break');
        badge.style.background = 'rgba(var(--v-accent-rgb), 0.18)';
        badge.style.color = 'var(--v-accent)';
        badge.style.borderColor = 'rgba(var(--v-accent-rgb), 0.42)';
    }

    if (typeof window.syncWakeSliderToMode === 'function') {
        window.syncWakeSliderToMode(mode);
    }
}

// Inactivity Guard: Reset expired/abandoned Pomodoro sessions after prolonged absence or cross-day gap
function validateAndResetAbandonedPomodoro() {
    if (!window.appState || !window.appState.timer) return false;
    const t = window.appState.timer;
    const settings = window.appState.timerSettings || { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
    const now = Date.now();
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date(now)) : new Date(now).toISOString().slice(0, 10);
    const resetToIdle = (reasonMsg = null) => {
        t.isRunning = false;
        t.mode = 'pomodoro';
        t.secondsLeft = (Number(settings.pomodoro) || 25) * 60;
        t.targetEndTimeMs = null;
        t.lastTickTimestampMs = null;
        clearInterval(timerInterval);
        timerInterval = null;
        if (pomoBgWorker) {
            try { pomoBgWorker.postMessage('stop'); } catch (e) {}
        }
        try {
            if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroAlarm === 'function') {
                window.AndroidBridge.cancelPomodoroAlarm();
            }
            if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroNotification === 'function') {
                window.AndroidBridge.cancelPomodoroNotification();
            }
        } catch (e) {}
        stopPomodoroBackgroundKeepAlive();
        updatePomodoroRunningUI(false);
        renderTimerDisplay();
        updatePomodoroMediaSession();
        if (typeof saveState === 'function') saveState(false, false);
        if (reasonMsg && typeof showNotification === 'function') {
            showNotification("Pomodoro Reset ⏱️", reasonMsg, "info");
        }
        return true;
    };

    const MAX_EXPIRED_GRACE_MS = 2 * 60 * 60 * 1000;   // 2 hours past scheduled end -> abandoned
    const MAX_STALE_TICK_MS = 4 * 60 * 60 * 1000;      // 4 hours with zero ticks -> stale
    const MAX_PAUSED_STALE_MS = 12 * 60 * 60 * 1000;   // 12 hours inactive while mid-timer

    if (t.isRunning) {
        const endMs = Number(t.targetEndTimeMs || 0);
        const tickMs = Number(t.lastTickTimestampMs || 0);
        const endDay = endMs > 0 && typeof formatDateKey === 'function' ? formatDateKey(new Date(endMs)) : todayKey;
        const tickDay = tickMs > 0 && typeof formatDateKey === 'function' ? formatDateKey(new Date(tickMs)) : todayKey;

        if (endMs > 0 && (now - endMs) > MAX_EXPIRED_GRACE_MS) {
            return resetToIdle("Previous Pomodoro session expired during inactivity and was reset.");
        }
        if (tickMs > 0 && ((now - tickMs) > MAX_STALE_TICK_MS || tickDay !== todayKey)) {
            return resetToIdle("Previous Pomodoro session ended due to prolonged inactivity.");
        }
        if (endMs > 0 && endDay !== todayKey && now > endMs) {
            return resetToIdle("Previous Pomodoro session expired overnight and was reset.");
        }
        if (!endMs) {
            return resetToIdle();
        }
    } else {
        const mode = t.mode || 'pomodoro';
        const fullSecs = (Number(settings[mode]) || 25) * 60;
        const activityMs = Number(t.lastTickTimestampMs || window.appState.updatedAt || 0);
        const actDay = activityMs > 0 && typeof formatDateKey === 'function' ? formatDateKey(new Date(activityMs)) : todayKey;
        if ((t.secondsLeft < fullSecs || mode !== 'pomodoro') && activityMs > 0 && ((now - activityMs) > MAX_PAUSED_STALE_MS || actDay !== todayKey)) {
            return resetToIdle();
        }
    }
    return false;
}
window.validateAndResetAbandonedPomodoro = validateAndResetAbandonedPomodoro;

// Core Wall-Clock Synchronization Engine (immune to screen-off / tray sleep drift)
function syncPomodoroWallClock() {
    if (!window.appState || !window.appState.timer || !window.appState.timer.isRunning) return;
    if (validateAndResetAbandonedPomodoro()) return;
    const t = window.appState.timer;
    const now = Date.now();

    if (!t.targetEndTimeMs || t.targetEndTimeMs <= 0) {
        t.targetEndTimeMs = now + ((t.secondsLeft || 0) * 1000);
        t.lastTickTimestampMs = now;
    }

    const prevSecsLeft = t.secondsLeft;
    const remainingMs = t.targetEndTimeMs - now;
    const newSecsLeft = Math.max(0, Math.ceil(remainingMs / 1000));

    // Calculate exact elapsed seconds since last wall-clock check to credit totalFocusSecs even if screen was off
    if (t.mode === 'pomodoro') {
        const deltaSecs = Math.max(0, prevSecsLeft - newSecsLeft);
        if (deltaSecs > 0) {
            t.totalFocusSecs = (t.totalFocusSecs || 0) + deltaSecs;
        }
    }

    t.secondsLeft = newSecsLeft;
    t.lastTickTimestampMs = now;

    if (newSecsLeft !== prevSecsLeft) {
        renderTimerDisplay();
        updatePomodoroMediaSession();
        // Periodically persist state so totalFocusSecs and targetEndTimeMs survive any OS kill
        if (newSecsLeft % 5 === 0) {
            saveState();
        }
    }

    if (remainingMs <= 0) {
        handlePomodoroTimeUp();
    }
}

function handlePomodoroTimeUp() {
    const finishedMode = window.appState.timer.mode;
    const finishedMins = Number(window.appState?.timerSettings?.[finishedMode] || 25);
    const completedEndMs = Number(window.appState?.timer?.targetEndTimeMs || 0);
    let alreadyCompletedNatively = false;
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.consumeNativeFinishedPomodoroMs === 'function') {
            const nativeDoneMs = Number(window.AndroidBridge.consumeNativeFinishedPomodoroMs() || 0);
            if (nativeDoneMs > 0 && (completedEndMs <= 0 || Math.abs(nativeDoneMs - completedEndMs) < 10000)) {
                alreadyCompletedNatively = true;
            }
        }
    } catch (e) {}
    pauseTimer();

    try {
        if (!alreadyCompletedNatively) {
            if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroAlarm === 'function') {
                window.AndroidBridge.cancelPomodoroAlarm();
            }
            if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroNotification === 'function') {
                window.AndroidBridge.cancelPomodoroNotification();
            }
        }
    } catch (e) {}

    if (finishedMode === 'pomodoro') {
        try {
            const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
            window.appState.focusMinutesLogged = (Number(window.appState.focusMinutesLogged) || 0) + finishedMins;
            if (!window.appState.focusLogsByDate || typeof window.appState.focusLogsByDate !== 'object') {
                window.appState.focusLogsByDate = {};
            }
            if (!window.appState.focusSessionsByDate || typeof window.appState.focusSessionsByDate !== 'object') {
                window.appState.focusSessionsByDate = {};
            }
            window.appState.focusSessionsByDate[todayKey] = (Number(window.appState.focusSessionsByDate[todayKey]) || 0) + 1;
            window.appState.focusLogsByDate[todayKey] = (Number(window.appState.focusLogsByDate[todayKey]) || 0) + finishedMins;
            if (!Array.isArray(window.appState.pomodoroSessionLogs)) {
                window.appState.pomodoroSessionLogs = [];
            }
            const logEntry = {
                id: 'pomo_' + todayKey + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
                ts: Date.now(),
                hour: new Date().getHours(),
                minutes: finishedMins,
                dateKey: todayKey
            };
            window.appState.pomodoroSessionLogs.push(logEntry);
            if (window.appState.pomodoroSessionLogs.length > 400) {
                window.appState.pomodoroSessionLogs = window.appState.pomodoroSessionLogs.slice(-400);
            }
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('focus_log', logEntry.id, todayKey, JSON.parse(JSON.stringify(logEntry)));
            }
        } catch (e) {}

        if (typeof saveState === 'function') saveState(false);
    }

    if (!alreadyCompletedNatively) {
        if (typeof window.playTimerAlarmSequence === 'function') {
            window.playTimerAlarmSequence(finishedMode);
        }

        // Update browser/window title briefly so tray/taskbar also shows alert
        try {
            document.title = finishedMode === 'pomodoro' ? "🔔 TIME'S UP! — FocusPulse" : "⚡ BREAK OVER! — FocusPulse";
            setTimeout(() => { document.title = "FocusPulse"; }, 12000);
        } catch (e) {}

        showNotification(
            finishedMode === 'pomodoro' ? "Pomodoro Time's Up! 🎉" : "Break Finished! ⚡",
            finishedMode === 'pomodoro'
                ? "Great deep focus session! Your timer finished — time to recharge and hydrate."
                : "Break time is up! Ready for your next Deep Focus block?",
            "timer",
            true,
            true
        );
    } else if (typeof showNotification === 'function') {
        showNotification(
            finishedMode === 'pomodoro' ? "Pomodoro Completed! 🎉" : "Break Finished! ⚡",
            "Session finished while screen was off and has been logged!",
            "success",
            false,
            true
        );
    }

    skipToNextInterval();
}

// Re-sync wall clock immediately whenever screen turns back on, window is restored from tray, or tab gains focus
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        if (validateAndResetAbandonedPomodoro()) return;
    }
    if (window.appState && window.appState.timer && window.appState.timer.isRunning) {
        syncPomodoroWallClock();
        if (document.visibilityState === 'visible') {
            requestPomodoroWakeLock();
        }
    }
});

window.addEventListener('focus', () => {
    if (validateAndResetAbandonedPomodoro()) return;
    if (window.appState && window.appState.timer && window.appState.timer.isRunning) {
        syncPomodoroWallClock();
    }
});

window.addEventListener('pageshow', () => {
    if (validateAndResetAbandonedPomodoro()) return;
    if (window.appState && window.appState.timer && window.appState.timer.isRunning) {
        syncPomodoroWallClock();
    }
});

window.__fpSyncTimerOnForeground = function() {
    try {
        if (typeof window.syncPendingAndroidWaterDrinks === 'function') {
            window.syncPendingAndroidWaterDrinks();
        }
        if (window.appState && window.appState.userType === 'authenticated' && typeof window.performSilentSync === 'function') {
            window.performSilentSync(false, { reason: 'mobile_open_or_foreground', showLoadedChime: true }).catch(() => {});
        }
        if (validateAndResetAbandonedPomodoro()) return;
        if (window.appState && window.appState.timer && window.appState.timer.isRunning) {
            syncPomodoroWallClock();
        }
    } catch (e) {}
};

window.__fpSetTopFadeActive = function(isScrolled) {
    try {
        document.documentElement.classList.toggle('fp-scrolled-top', Boolean(isScrolled));
    } catch (_) {}
};

window.__fpApplyNativeInsets = function(insets) {
    try {
        if (!insets || typeof insets !== 'object') return;
        const root = document.documentElement;
        const topDp = Math.max(0, Number(insets.topDp) || 0);
        const bottomDp = Math.max(0, Number(insets.bottomDp) || 0);
        const leftDp = Math.max(0, Number(insets.leftDp) || 0);
        const rightDp = Math.max(0, Number(insets.rightDp) || 0);
        root.style.setProperty('--fp-native-sat', `${topDp}px`);
        root.style.setProperty('--fp-native-sab', `${bottomDp}px`);
        root.style.setProperty('--fp-native-sal', `${leftDp}px`);
        root.style.setProperty('--fp-native-sar', `${rightDp}px`);
    } catch (_) {}
};

function initTopScrollFadeEngine() {
    if (window._fpTopScrollFadeBound) return;
    window._fpTopScrollFadeBound = true;
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.getWindowInsetsJson === 'function') {
            const raw = window.AndroidBridge.getWindowInsetsJson();
            if (raw) window.__fpApplyNativeInsets(JSON.parse(raw));
        }
    } catch (_) {}

    let rafPending = false;
    const syncScrollFade = () => {
        rafPending = false;
        const bodyRoot = document.getElementById('app-body-root');
        const scrollTop = Math.max(
            bodyRoot ? bodyRoot.scrollTop : 0,
            window.scrollY || document.documentElement.scrollTop || 0
        );
        window.__fpSetTopFadeActive(scrollTop > 6);
    };
    const onScroll = () => {
        if (!rafPending) {
            rafPending = true;
            requestAnimationFrame(syncScrollFade);
        }
    };
    const bodyRoot = document.getElementById('app-body-root');
    if (bodyRoot) bodyRoot.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    syncScrollFade();
}

let appBooted = false;
function bootApp() {
    if (appBooted) return;
    appBooted = true;
    initTopScrollFadeEngine();

    try {
        loadState();
        if (typeof window.fpResetSessionNotificationBaseline === 'function') {
            window.fpResetSessionNotificationBaseline();
        }
        if (typeof window.syncPendingAndroidWaterDrinks === 'function') {
            window.syncPendingAndroidWaterDrinks();
        }
    } catch(e) { console.error(e); }

    // If launched as Tauri Always-On-Top Desktop Mini Player window (?mini=1), mount compact UI immediately
    if (typeof window !== 'undefined' && window.location && window.location.search.includes('mini=1')) {
        if (typeof window.initExeMiniPlayerWindow === 'function') {
            window.initExeMiniPlayerWindow();
            return;
        }
    }

    try {
        if (typeof runEveryLaunchStartupSequence === 'function') {
            runEveryLaunchStartupSequence();
        }
    } catch(e) { console.error(e); }

    try {
        if (typeof detectAndApplyPlatformUI === 'function') detectAndApplyPlatformUI();
        if (typeof syncExeDesktopBridge === 'function') syncExeDesktopBridge();
        if (window.__TAURI__?.core?.invoke) {
            window.__TAURI__.core.invoke('get_exe_startup_status').then((enabled) => {
                if (window.appState && typeof enabled === 'boolean' && window.appState.exeRunAtStartup !== enabled) {
                    if (window.appState.exeRunAtStartup === undefined) {
                        window.appState.exeRunAtStartup = enabled;
                        if (typeof renderThemePalettes === 'function') renderThemePalettes();
                    }
                }
            }).catch(() => {});
        }
    } catch(e) { console.error(e); }

    try {
        evaluateStreakCalendar();
        if (window.appState && window.appState.userType === 'authenticated' && typeof creditDailyStreak === 'function') {
            creditDailyStreak("Daily App Login");
        }
    } catch(e) { console.error(e); }

    try {
        if (typeof window.updateUI === 'function') window.updateUI();
    } catch(e) { console.error(e); }

    try {
        if (window.appState && window.appState.autoCheckUpdates !== false && typeof fetchLatestGitHubReleaseVersion === 'function') {
            fetchLatestGitHubReleaseVersion(true);
        }
    } catch(e) { console.error(e); }

    try {
        if (typeof startDashboardNextUpSlider === 'function') {
            startDashboardNextUpSlider();
        }
    } catch(e) { console.error(e); }

    window.addEventListener('resize', adjustAiCoachHeight);

    // If a Pomodoro timer was active before reload or screen lock, validate inactivity first, then resume wall-clock tracking
    try {
        validateAndResetAbandonedPomodoro();
        if (window.appState && window.appState.timer && window.appState.timer.isRunning && window.appState.timer.targetEndTimeMs) {
            resumeRunningTimerFromState();
        }
    } catch(e) { console.error(e); }

    // 1-minute daily interaction streak tracker (increments streak after 1 min active in browser, exe, or mobile)
    initOneMinuteStreakTracker();

    // Background 24h task history & hydration reminder sweep
    window._fpBootReady = true;
    setInterval(() => {
        if (typeof runScheduledNotificationChecks === 'function') {
            runScheduledNotificationChecks();
        }
    }, 10000);
}

window.bootApp = bootApp;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
} else {
    bootApp();
}

// =========================================================================
// WALL-CLOCK ACCURATE 1-MINUTE STREAK ENGINE (Mobile APK, Desktop EXE, Web)
// =========================================================================
function initOneMinuteStreakTracker() {
    // Daily App Streak tracks App Logged-In days only and updates live immediately
    if (!window.appState) return;
    const ensureLiveLoginStreak = () => {
        if (!window.appState || window.appState.userType !== 'authenticated') return;
        const currentTodayStr = new Date().toDateString();
        const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
        const alreadyCredited = window.appState.lastCreditedStreakDate === currentTodayStr &&
            window.appState.streakCheckInDates &&
            window.appState.streakCheckInDates[todayKey] &&
            (window.appState.streakCount || 0) > 0;
        if (!alreadyCredited) {
            creditDailyStreak("Daily App Login");
        }
    };

    ensureLiveLoginStreak();
    setInterval(ensureLiveLoginStreak, 30000);
    window.addEventListener('focus', ensureLiveLoginStreak);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) ensureLiveLoginStreak();
    });
}
window.initOneMinuteStreakTracker = initOneMinuteStreakTracker;

function getMidnight(dStr) {
    const d = dStr ? new Date(dStr) : new Date();
    d.setHours(0, 0, 0, 0);
    return d;
}

// Automatic bridge-only safeguard finder:
// Only returns a missed day within the past 7 days if there is genuinely checked-in
// activity BOTH before it AND after it in that 7-day window (never trailing/isolated misses).
function findBridgeableMissedDateIn7Days(state, todayMidnight) {
    if (!state || typeof isStreakDateCheckedIn !== 'function' || typeof isStreakDateRestored !== 'function') {
        return null;
    }
    const existingRestoredIn7 = [];
    for (let i = 0; i <= 6; i++) {
        const key = formatDateKey(addDays(todayMidnight, -i));
        if (isStreakDateRestored(state, key)) {
            existingRestoredIn7.push(key);
        }
    }
    if (existingRestoredIn7.length > 0) return null;

    const restSet = new Set(
        (Array.isArray(state.scheduledRestDays) ? state.scheduledRestDays : [])
            .map(Number)
            .filter(n => !isNaN(n) && n >= 0 && n <= 6)
    );

    // Candidate missed day cannot be today (0) or oldest day (6) and must sit strictly
    // BETWEEN two immediately adjacent checked-in days (never bridging >= 2 missed days or empty gaps).
    for (let i = 1; i <= 5; i++) {
        const candidateDate = addDays(todayMidnight, -i);
        const candidateKey = formatDateKey(candidateDate);
        if (restSet.has(candidateDate.getDay())) continue;
        if (isStreakDateCheckedIn(state, candidateKey) || isStreakDateRestored(state, candidateKey)) continue;

        const prevKey = formatDateKey(addDays(todayMidnight, -(i + 1)));
        const nextKey = formatDateKey(addDays(todayMidnight, -(i - 1)));
        if (isStreakDateCheckedIn(state, prevKey) && isStreakDateCheckedIn(state, nextKey)) {
            return candidateKey;
        }
    }
    return null;
}
window.findBridgeableMissedDateIn7Days = findBridgeableMissedDateIn7Days;

function evaluateStreakCalendar() {
    if (!window.appState) return;
    const todayMidnight = getMidnight();
    const todayKey = formatDateKey(todayMidnight);

    if (!window.appState.streakCheckInDates || typeof window.appState.streakCheckInDates !== 'object') {
        window.appState.streakCheckInDates = {};
    }
    if (!window.appState.restoredStreakDates || typeof window.appState.restoredStreakDates !== 'object') {
        window.appState.restoredStreakDates = {};
    }
    if (window.appState.restoredShieldDateKey && !window.appState.restoredStreakDates[window.appState.restoredShieldDateKey]) {
        window.appState.restoredStreakDates[window.appState.restoredShieldDateKey] = true;
    }

    // Track last missed date in the past 6 days
    let latestMissedKey = null;
    for (let i = 1; i <= 6; i++) {
        const key = formatDateKey(addDays(todayMidnight, -i));
        const covered = (typeof isStreakDateCheckedIn === 'function' && isStreakDateCheckedIn(window.appState, key)) ||
                        (typeof isStreakDateRestored === 'function' && isStreakDateRestored(window.appState, key));
        if (!covered) {
            latestMissedKey = key;
            break;
        }
    }
    if (latestMissedKey) {
        window.appState.lastMissedDateKey = latestMissedKey;
    }

    // Automatic Bridge-Only Safeguard: if a single missed day sits strictly between two checked-in
    // days within the 7-day window and no safeguard is already used in these 7 days, auto-restore it yellow.
    const autoBridgeKey = findBridgeableMissedDateIn7Days(window.appState, todayMidnight);
    let autoRestoredNow = false;
    if (autoBridgeKey) {
        const currentWeekKey = formatDateKey(getStartOfWeek(todayMidnight));
        window.appState.restoredStreakDates[autoBridgeKey] = true;
        window.appState.restoredShieldDateKey = autoBridgeKey;
        window.appState.streakRestoredThisWeek = true;
        window.appState.lastStreakRestoreWeek = currentWeekKey;
        autoRestoredNow = true;
    }

    // Recompute current streak after the last missed day if we have tracked check-in history
    if (typeof calculateStreakAfterLastMissedDay === 'function') {
        const hasAnyTrackedDay = Object.keys(window.appState.streakCheckInDates).length > 0 ||
            Object.keys(window.appState.restoredStreakDates).length > 0;
        if (hasAnyTrackedDay) {
            window.appState.streakCount = calculateStreakAfterLastMissedDay(window.appState);
            if (window.appState.streakCount > (window.appState.bestStreak || 0)) {
                window.appState.bestStreak = window.appState.streakCount;
            }
            if (autoRestoredNow) {
                saveState();
                if (typeof showNotification === 'function') {
                    showNotification("Streak Safeguard Applied 🛡️", `Automatically bridged missed day ${autoBridgeKey} between active check-ins.`, "success");
                }
            } else if (!window.appState.lastActiveDate || window.appState.streakCount === 0) {
                const diffDays = window.appState.lastActiveDate
                    ? Math.round((todayMidnight - getMidnight(window.appState.lastActiveDate)) / (1000 * 60 * 60 * 24))
                    : 0;
                if (diffDays >= 2) saveState();
            }
            return;
        }
    }

    if (!window.appState.lastActiveDate) return;
    const lastActiveMidnight = getMidnight(window.appState.lastActiveDate);
    const diffDays = Math.round((todayMidnight - lastActiveMidnight) / (1000 * 60 * 60 * 24));
    if (diffDays >= 2) {
        window.appState.streakCount = 0;
        const lastMissed = new Date(todayMidnight);
        lastMissed.setDate(lastMissed.getDate() - 1);
        window.appState.lastMissedDateKey = formatDateKey(lastMissed);
        saveState();
    } else if (diffDays === 0 && (window.appState.streakCount || 0) > 0) {
        window.appState.streakCheckInDates[todayKey] = true;
    }
}
window.evaluateStreakCalendar = evaluateStreakCalendar;

let isCreditingStreak = false;
function creditDailyStreak(reason = "Daily Activity") {
    if (isCreditingStreak || !window.appState) return;
    const today = new Date();
    const todayStr = today.toDateString();
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(today) : today.toISOString().slice(0, 10);

    if (!window.appState.streakCheckInDates || typeof window.appState.streakCheckInDates !== 'object') {
        window.appState.streakCheckInDates = {};
    }

    if (window.appState.lastCreditedStreakDate === todayStr && window.appState.streakCheckInDates[todayKey] && (window.appState.streakCount || 0) > 0) {
        return;
    }

    isCreditingStreak = true;
    try {
        window.appState.streakCheckInDates[todayKey] = true;
        window.appState.lastCreditedStreakDate = todayStr;
        window.appState.lastActiveDate = todayStr;

        // Re-evaluate streak calendar AFTER marking today checked-in so an isolated missed day
        // between a prior check-in and today gets bridged automatically!
        evaluateStreakCalendar();

        const computed = (typeof calculateStreakAfterLastMissedDay === 'function')
            ? calculateStreakAfterLastMissedDay(window.appState)
            : ((window.appState.streakCount || 0) + 1);
        window.appState.streakCount = Math.max(1, computed);
        if (window.appState.streakCount > (window.appState.bestStreak || 0)) {
            window.appState.bestStreak = window.appState.streakCount;
        }
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('streak_checkin', todayKey, todayKey, {
                dateKey: todayKey,
                streakCheckInDates: { [todayKey]: true },
                streakCount: window.appState.streakCount,
                bestStreak: window.appState.bestStreak,
                lastCreditedStreakDate: todayStr,
                lastActiveDate: todayStr
            });
        }

        saveState();
        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof renderHabitsSection === 'function') renderHabitsSection();

        // Visual celebration on mobile and desktop
        const streakBadgeEl = document.getElementById('streak-badge');
        if (streakBadgeEl) {
            streakBadgeEl.classList.remove('fp-tab-pop');
            void streakBadgeEl.offsetWidth;
            streakBadgeEl.classList.add('fp-tab-pop');
            setTimeout(() => { if (streakBadgeEl) streakBadgeEl.classList.remove('fp-tab-pop'); }, 500);
        }
        if (typeof showNotification === 'function') {
            showNotification(
                "Daily Streak Increased! 🔥",
                `Streak updated to ${window.appState.streakCount} day${window.appState.streakCount === 1 ? '' : 's'} (${reason})!`,
                "success"
            );
        }
    } finally {
        isCreditingStreak = false;
    }
}
window.creditDailyStreak = creditDailyStreak;

function restoreMissedStreak() {
    if (!window.appState) return;
    const today = getMidnight();
    const targetMissedKey = findBridgeableMissedDateIn7Days(window.appState, today);
    if (!targetMissedKey) {
        showNotification(
            "Automatic Safeguard Rules 🛡️",
            "Safeguard automatically restores a single missed day only when checked-in days exist both before and after it (max 1 per 7 days).",
            "info"
        );
        return;
    }
    evaluateStreakCalendar();
}


function toggleStreakFeature(checkbox) {
    if (!window.appState) return;
    window.appState.showStreak = Boolean(checkbox && checkbox.checked);
    toggleStreakBadgeVisibility(window.appState.showStreak);
    if (typeof window.fpRecordNotificationPrefsMutation === 'function') {
        window.fpRecordNotificationPrefsMutation();
    }
    if (typeof updateNotificationSettingsUI === 'function') {
        updateNotificationSettingsUI();
    }
    saveState();
}

function toggleStreakBadgeVisibility(show) {
    const badge = document.getElementById('streak-badge');
    if (badge) {
        if (show) badge.classList.remove('hidden');
        else badge.classList.add('hidden');
    }
}

// Pomodoro Timer Engine
function setTimerMode(mode) {
    const prevMode = window.appState?.timer?.mode;
    pauseTimer();
    window.appState.timer.mode = mode;
    if (mode === 'pomodoro') window.appState.timer.secondsLeft = window.appState.timerSettings.pomodoro * 60;
    else if (mode === 'short') window.appState.timer.secondsLeft = window.appState.timerSettings.short * 60;
    else if (mode === 'long') window.appState.timer.secondsLeft = window.appState.timerSettings.long * 60;
    window.appState.timer.targetEndTimeMs = null;
    window.appState.timer.lastTickTimestampMs = null;

    if (prevMode && prevMode !== mode) {
        ['timer-display', 'timer-mode-badge'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.classList.remove('fp-pomo-state-shift');
            void el.offsetWidth;
            el.classList.add('fp-pomo-state-shift');
        });
    }

    syncTimerModeAccentUI();
    renderTimerDisplay();
    saveState();
}

function toggleTimer() {
    window.appState.timer.isRunning ? pauseTimer() : startTimer();
}

function startTimer() {
    clearInterval(timerInterval);
    if (typeof window.initAudioContext === 'function') window.initAudioContext();
    const now = Date.now();
    window.appState.timer.isRunning = true;
    window.appState.timer.targetEndTimeMs = now + ((window.appState.timer.secondsLeft || 0) * 1000);
    window.appState.timer.lastTickTimestampMs = now;

    // Request OS notification permission proactively if not yet decided so time-up alert can show on lock screen
    try {
        if ("Notification" in window && Notification.permission === "default") {
            Notification.requestPermission().catch(() => {});
        }
    } catch (e) {}

    updatePomodoroRunningUI(true);
    startPomodoroBackgroundKeepAlive();
    updatePomodoroMediaSession();
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.schedulePomodoroAlarm === 'function') {
            const m = window.appState.timer.mode || 'pomodoro';
            const lbl = m === 'pomodoro' ? 'Deep Focus' : (m === 'short' ? 'Short Break' : 'Long Break');
            window.AndroidBridge.schedulePomodoroAlarm(Number(window.appState.timer.targetEndTimeMs || 0), m, lbl);
        }
    } catch (e) {}

    const worker = initPomodoroBackgroundWorker();
    if (worker) {
        try { worker.postMessage('start'); } catch (e) {}
    }

    timerInterval = setInterval(() => {
        syncPomodoroWallClock();
    }, 500);

    saveState();
}

function resumeRunningTimerFromState() {
    clearInterval(timerInterval);
    if (typeof window.initAudioContext === 'function') window.initAudioContext();
    updatePomodoroRunningUI(true);
    startPomodoroBackgroundKeepAlive();
    updatePomodoroMediaSession();
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.schedulePomodoroAlarm === 'function' && window.appState.timer.targetEndTimeMs) {
            const m = window.appState.timer.mode || 'pomodoro';
            const lbl = m === 'pomodoro' ? 'Deep Focus' : (m === 'short' ? 'Short Break' : 'Long Break');
            window.AndroidBridge.schedulePomodoroAlarm(Number(window.appState.timer.targetEndTimeMs), m, lbl);
        }
    } catch (e) {}
    const worker = initPomodoroBackgroundWorker();
    if (worker) {
        try { worker.postMessage('start'); } catch (e) {}
    }
    syncPomodoroWallClock();
    if (window.appState.timer.isRunning) {
        timerInterval = setInterval(() => {
            syncPomodoroWallClock();
        }, 500);
    }
}

function pauseTimer() {
    if (window.appState && window.appState.timer && window.appState.timer.isRunning && window.appState.timer.targetEndTimeMs) {
        const remMs = window.appState.timer.targetEndTimeMs - Date.now();
        window.appState.timer.secondsLeft = Math.max(0, Math.ceil(remMs / 1000));
    }
    window.appState.timer.isRunning = false;
    window.appState.timer.targetEndTimeMs = null;
    window.appState.timer.lastTickTimestampMs = null;
    clearInterval(timerInterval);
    timerInterval = null;

    if (pomoBgWorker) {
        try { pomoBgWorker.postMessage('stop'); } catch (e) {}
    }
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.cancelPomodoroAlarm === 'function') {
            window.AndroidBridge.cancelPomodoroAlarm();
        }
    } catch (e) {}
    stopPomodoroBackgroundKeepAlive();
    updatePomodoroRunningUI(false);
    renderTimerDisplay();
    updatePomodoroMediaSession();
    saveState();
}

function skipToNextInterval() {
    pauseTimer();
    if (window.appState.timer.mode === 'pomodoro') {
        if (window.appState.timer.sessionCount < (window.appState.timerSettings.sessionsTotal || 4)) {
            window.appState.timer.sessionCount++;
            setTimerMode('short');
        } else {
            window.appState.timer.sessionCount = 1;
            setTimerMode('long');
        }
    } else {
        setTimerMode('pomodoro');
    }
    saveState();
    window.updateUI();
}

function renderTimerDisplay() {
    const totalSecs = Math.max(0, Number(window.appState.timer.secondsLeft) || 0);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    const disp = document.getElementById('timer-display');
    if (disp) disp.innerText = formatted;
    syncTimerModeAccentUI();
    syncTopbarPomodoroWidget();
    if (typeof window.syncPomodoroMiniPlayer === 'function') {
        window.syncPomodoroMiniPlayer();
    }
}

function selectPomoPreset(name, focus, short, long, count) {
    document.getElementById('inline-focus-input').value = focus;
    document.getElementById('inline-short-input').value = short;
    document.getElementById('inline-long-input').value = long;
    document.getElementById('inline-sessions-input').value = count;
    showNotification("Preset Selected", `Loaded ${name} preset (${focus}m / ${short}m). Click Save Settings to apply.`, "info");
}

function togglePomoInlineSettings(open) {
    if (open) {
        document.getElementById('pomo-standard-view').classList.add('hidden');
        document.getElementById('pomo-inline-settings').classList.remove('hidden');
        document.getElementById('inline-focus-input').value = window.appState.timerSettings.pomodoro;
        document.getElementById('inline-short-input').value = window.appState.timerSettings.short;
        document.getElementById('inline-long-input').value = window.appState.timerSettings.long || 15;
        document.getElementById('inline-sessions-input').value = window.appState.timerSettings.sessionsTotal || 4;
    } else {
        document.getElementById('pomo-inline-settings').classList.add('hidden');
        document.getElementById('pomo-standard-view').classList.remove('hidden');
    }
    setTimeout(adjustAiCoachHeight, 50);
}

function saveInlinePomoSettings(e) {
    e.preventDefault();
    window.appState.timerSettings.pomodoro = parseInt(document.getElementById('inline-focus-input').value) || 25;
    window.appState.timerSettings.short = parseInt(document.getElementById('inline-short-input').value) || 5;
    window.appState.timerSettings.long = parseInt(document.getElementById('inline-long-input').value) || 15;
    window.appState.timerSettings.sessionsTotal = parseInt(document.getElementById('inline-sessions-input').value) || 4;
    setTimerMode('pomodoro');
    togglePomoInlineSettings(false);
    saveState();
    window.updateUI();
    showNotification("Timer Saved", `Configured ${window.appState.timerSettings.pomodoro}m Focus / ${window.appState.timerSettings.short}m Break.`, "success");
}

// Unsynced dirty edits are pushed at visibilitychange/beforeunload by firebase.js after verifying updatedAt > _fpLastSyncedCloudAt.
