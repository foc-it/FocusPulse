// ==========================================
// FocusPulse - Notification, Reminder, Audio & Native OS Push Engine (notifications.js)
// Supports Native Windows Toast (Tauri), Android/Web ServiceWorker Push & Background Catch-Up
// ==========================================

let audioCtx = null;
let notificationHistory = [];

window.CASUAL_ERROR_MSG = "An unexpected operation error occurred. Please try again or submit feedback if the issue persists.";

window.showCasualError = function(contextTitle = "System Notice") {
    showNotification(contextTitle, window.CASUAL_ERROR_MSG, "warning");
};

// Register Service Worker for Android / Web system notification delivery
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
}

// Listen for Tauri system tray "Start / Pause Pomodoro" menu action
if (window.__TAURI__ && window.__TAURI__.event && typeof window.__TAURI__.event.listen === 'function') {
    window.__TAURI__.event.listen('tray_toggle_timer', () => {
        if (typeof toggleTimer === 'function') {
            toggleTimer();
        }
    }).catch(() => {});
    window.__TAURI__.event.listen('fp_window_restored', () => {
        runScheduledNotificationChecks();
    }).catch(() => {});
}

// Catch unexpected runtime errors gracefully
window.addEventListener('error', function(e) {
    if (e && e.message && (e.message.includes('ResizeObserver') || e.message.includes('Script error'))) return;
});

window.addEventListener('unhandledrejection', function(e) {
    // Prevent noisy unhandled promise popups on offline network probes
});

function initAudioContext() {
    try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        if (!audioCtx) {
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    } catch (e) {
        return null;
    }
}
window.initAudioContext = initAudioContext;

document.addEventListener('pointerdown', () => { initAudioContext(); }, { once: true, passive: true });
document.addEventListener('keydown', () => { initAudioContext(); }, { once: true, passive: true });

// Lazily generated 16-bit PCM WAV Blob URL fallback so timer alarms still sound reliably
// if Chromium / WebView2 suspends AudioContext in backgrounded or long sessions
let _cachedTimerAlarmWavUrl = null;
function getTimerAlarmWavUrl() {
    if (_cachedTimerAlarmWavUrl) return _cachedTimerAlarmWavUrl;
    try {
        const sampleRate = 22050;
        const notes = [
            { freq: 587.33, start: 0.00, dur: 0.16 },
            { freq: 880.00, start: 0.14, dur: 0.18 },
            { freq: 1174.66, start: 0.30, dur: 0.34 },
            { freq: 587.33, start: 0.72, dur: 0.16 },
            { freq: 880.00, start: 0.86, dur: 0.18 },
            { freq: 1174.66, start: 1.02, dur: 0.38 }
        ];
        const totalSecs = 1.5;
        const numSamples = Math.floor(sampleRate * totalSecs);
        const dataBytes = numSamples * 2;
        const buf = new ArrayBuffer(44 + dataBytes);
        const view = new DataView(buf);
        const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + dataBytes, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, dataBytes, true);

        for (let i = 0; i < numSamples; i++) {
            const t = i / sampleRate;
            let sample = 0;
            for (const n of notes) {
                if (t >= n.start && t <= n.start + n.dur) {
                    const lt = t - n.start;
                    const env = Math.min(1, lt / 0.015) * Math.exp(-lt * 6.5);
                    sample += (Math.sin(2 * Math.PI * n.freq * lt) + 0.35 * Math.sin(2 * Math.PI * n.freq * 2 * lt)) * env;
                }
            }
            const clamped = Math.max(-0.95, Math.min(0.95, sample * 0.32));
            view.setInt16(44 + i * 2, Math.floor(clamped * 32767), true);
        }
        _cachedTimerAlarmWavUrl = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
        return _cachedTimerAlarmWavUrl;
    } catch (e) {
        return null;
    }
}

function playTimerAlarmWavFallback() {
    try {
        const url = getTimerAlarmWavUrl();
        if (!url) return false;
        const audio = new Audio(url);
        audio.volume = 0.85;
        const p = audio.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        return true;
    } catch (e) {
        return false;
    }
}

// Clear, warm multi-burst harmonic bell alarm for Pomodoro / Break completion
function playTimerAlarmSequence(finishedMode = null) {
    try {
        if (navigator.vibrate) {
            navigator.vibrate([450, 180, 450, 180, 650]);
        }
    } catch (e) {}

    if (window.appState && window.appState.soundEnabled === false) return;

    // On Windows Desktop EXE, trigger native WinMM audio chime so sound ALWAYS plays even when minimized or hidden in tray
    const isDesktopTauri = Boolean(
        window.__TAURI__?.core?.invoke &&
        !(window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function' && window.AndroidBridge.isAndroidNative())
    );
    if (isDesktopTauri) {
        try {
            window.__TAURI__.core.invoke('play_timer_alarm_sound', {
                mode: finishedMode || (window.appState?.timer?.mode) || 'pomodoro'
            }).catch(() => {
                playTimerAlarmWavFallback();
            });
            return;
        } catch (e) {}
    }

    try {
        const ctx = initAudioContext();
        const doPlay = () => {
            const burstOffsets = [0, 0.72, 1.44];
            burstOffsets.forEach(offset => {
                const start = ctx.currentTime + offset;
                const osc = ctx.createOscillator();
                const osc2 = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc2.type = 'sine';
                osc.frequency.setValueAtTime(587.33, start);
                osc.frequency.setValueAtTime(880.00, start + 0.14);
                osc.frequency.setValueAtTime(1174.66, start + 0.28);
                osc2.frequency.setValueAtTime(1174.66, start);
                osc2.frequency.setValueAtTime(1760.00, start + 0.28);

                gain.gain.setValueAtTime(0.001, start);
                gain.gain.linearRampToValueAtTime(0.24, start + 0.03);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.64);

                osc.connect(gain);
                osc2.connect(gain);
                gain.connect(ctx.destination);
                osc.start(start);
                osc2.start(start);
                osc.stop(start + 0.66);
                osc2.stop(start + 0.66);
            });
        };
        if (!ctx) {
            playTimerAlarmWavFallback();
            return;
        }
        if (ctx.state === 'suspended') {
            ctx.resume().then(doPlay).catch(() => {
                playTimerAlarmWavFallback();
            });
            // Safety check if resume stays pending in backgrounded WebView
            setTimeout(() => {
                try {
                    if (ctx.state !== 'running') playTimerAlarmWavFallback();
                } catch (err) {}
            }, 120);
        } else {
            doPlay();
        }
    } catch (e) {
        playTimerAlarmWavFallback();
    }
}
window.playTimerAlarmSequence = playTimerAlarmSequence;

function isOnboardingOrPrefsActive() {
    try {
        const shell = document.getElementById('fp-onboarding-shell');
        return Boolean(shell && !shell.classList.contains('hidden'));
    } catch (e) {
        return false;
    }
}
window.isOnboardingOrPrefsActive = isOnboardingOrPrefsActive;

function playNotificationChime(type = 'info') {
    if (isOnboardingOrPrefsActive()) return;
    if (window.appState && window.appState.soundEnabled === false) return;
    if (type === 'timer') {
        playTimerAlarmSequence();
        return;
    }
    try {
        const ctx = initAudioContext();
        if (!ctx) return;
        const trigger = () => {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            if (type === 'success' || type === 'habit' || type === 'task') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(523.25, now);
                osc.frequency.setValueAtTime(659.25, now + 0.05);
                osc.frequency.setValueAtTime(783.99, now + 0.10);
                gain.gain.setValueAtTime(0.032, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
                osc.start(now);
                osc.stop(now + 0.19);
            } else if (type === 'water' || type === 'droplet') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(560, now);
                osc.frequency.exponentialRampToValueAtTime(920, now + 0.08);
                gain.gain.setValueAtTime(0.028, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.14);
                osc.start(now);
                osc.stop(now + 0.15);
            } else if (type === 'error' || type === 'warning') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(420, now);
                osc.frequency.setValueAtTime(340, now + 0.06);
                gain.gain.setValueAtTime(0.028, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.15);
                osc.start(now);
                osc.stop(now + 0.16);
            } else {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(620, now);
                osc.frequency.setValueAtTime(740, now + 0.04);
                gain.gain.setValueAtTime(0.024, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
                osc.start(now);
                osc.stop(now + 0.14);
            }
        };
        if (ctx.state === 'suspended') {
            ctx.resume().then(trigger).catch(() => {});
        } else {
            trigger();
        }
    } catch (e) {}
}
window.playNotificationChime = playNotificationChime;

window.playUiSound = function(kind = 'tap') {
    if (isOnboardingOrPrefsActive()) return;
    if (window.appState && window.appState.soundEnabled === false) return;
    try {
        const ctx = initAudioContext();
        if (!ctx) return;
        const playTone = () => {
            const now = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            if (kind === 'check' || kind === 'streak') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(587.33, now);
                osc.frequency.setValueAtTime(880, now + 0.04);
                gain.gain.setValueAtTime(0.026, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.10);
                osc.start(now);
                osc.stop(now + 0.11);
            } else if (kind === 'droplet') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(500, now);
                osc.frequency.exponentialRampToValueAtTime(880, now + 0.07);
                gain.gain.setValueAtTime(0.026, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.10);
                osc.start(now);
                osc.stop(now + 0.11);
            } else if (kind === 'glint' || kind === 'pop') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(660, now);
                osc.frequency.exponentialRampToValueAtTime(880, now + 0.04);
                gain.gain.setValueAtTime(0.018, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (kind === 'denied') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(280, now);
                osc.frequency.setValueAtTime(220, now + 0.04);
                gain.gain.setValueAtTime(0.022, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
                osc.start(now);
                osc.stop(now + 0.10);
            } else {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(kind === 'toggle' ? 540 : 460, now);
                gain.gain.setValueAtTime(0.016, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
                osc.start(now);
                osc.stop(now + 0.05);
            }
        };
        if (ctx.state === 'suspended') {
            ctx.resume().then(playTone).catch(() => {});
        } else {
            playTone();
        }
    } catch (e) {}
};

function getSystemNotificationPermissionState() {
    // 1. Android Native Bridge
    if (window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function') {
        if (typeof window.AndroidBridge.checkNotificationPermission === 'function') {
            return window.AndroidBridge.checkNotificationPermission() ? 'granted' : 'default';
        }
        return 'granted';
    }
    // 2. Desktop Tauri (.exe)
    if (window.__TAURI__ && window.__TAURI__.core) {
        return 'granted';
    }
    // 3. Web PWA / Browser
    if (!("Notification" in window)) {
        return 'unsupported';
    }
    return Notification.permission || 'default';
}

function requestSystemNotificationPermission() {
    // 1. Android Native Offline Notification Bridge
    if (window.AndroidBridge && typeof window.AndroidBridge.requestNotificationPermission === 'function') {
        window.AndroidBridge.requestNotificationPermission();
        showNotification("Offline Notifications 🔔", "Please allow notifications in the Android system prompt.", "info");
        return Promise.resolve('prompted');
    }
    // 2. Desktop Windows Toast
    if (window.__TAURI__ && window.__TAURI__.core) {
        showNotification("Desktop Notifications Active 🔔", "Native Windows toast notifications are ready.", "success");
        return Promise.resolve('granted');
    }
    // 3. Web Browser
    if ("Notification" in window && typeof Notification.requestPermission === 'function') {
        return Notification.requestPermission().then(status => {
            if (status === 'denied') {
                showNotification("Permission Denied", "System notifications are blocked. You can re-enable them anytime in your device or browser app settings.", "warning");
            } else if (status === 'granted') {
                showNotification("Notifications Enabled", "FocusPulse reminders will keep your study sessions on track!", "success");
            }
            return status;
        }).catch(() => 'default');
    }
    return Promise.resolve('granted');
}

function deliverNativeSystemNotification(title, message, type = 'info') {
    if (window.appState && window.appState.notificationsEnabled === false) return;

    // 1. Android Native Bridge notification via Kotlin MainActivity (100% OFFLINE)
    if (window.AndroidBridge && typeof window.AndroidBridge.triggerNotification === 'function') {
        try {
            const channel = (type === 'timer') ? 'pomodoro' : (type === 'habit' ? 'habits' : (type === 'task' ? 'tasks' : 'hydration'));
            window.AndroidBridge.triggerNotification(channel, title, message);
            return;
        } catch (e) {
            console.warn("Android native notification bridge error:", e);
        }
    }

    // 2. Native Windows Desktop (.exe) notification via Tauri backend command (100% OFFLINE)
    try {
        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            window.__TAURI__.core.invoke('send_native_notification', { title, body: message }).catch(() => {});
        }
        if (window.focusPulseDesktop && typeof window.focusPulseDesktop.notifyTimerComplete === 'function') {
            window.focusPulseDesktop.notifyTimerComplete(title, message);
        }
    } catch (e) {}

    // 3. Web Browser OS Notification (Strictly for web browsers; bypassed on native Android APK & Desktop EXE)
    const isNativeBridgeAvailable = Boolean(window.AndroidBridge || (window.__TAURI__ && window.__TAURI__.core));
    if (!isNativeBridgeAvailable && "Notification" in window) {
        const fireWebNotif = () => {
            const notifOptions = {
                body: message,
                icon: 'assets/icon.png',
                badge: 'assets/favicon.png',
                tag: type === 'timer'
                    ? 'focuspulse-pomodoro-alarm'
                    : (type === 'water' || type === 'hydration' ? 'focuspulse-hydration-reminder' : ('focuspulse-alert-' + Date.now())),
                renotify: true,
                requireInteraction: type === 'timer',
                vibrate: type === 'timer' ? [450, 180, 450, 180, 650] : [220, 100, 220],
                silent: false
            };
            try {
                if (navigator.serviceWorker && navigator.serviceWorker.ready) {
                    navigator.serviceWorker.ready.then(reg => {
                        if (reg && typeof reg.showNotification === 'function') {
                            reg.showNotification(title, notifOptions);
                        } else {
                            new Notification(title, notifOptions);
                        }
                    }).catch(() => {
                        try { new Notification(title, notifOptions); } catch (err) {}
                    });
                } else {
                    new Notification(title, notifOptions);
                }
            } catch (e) {}
        };

        if (Notification.permission === "granted") {
            fireWebNotif();
        } else if (Notification.permission === "default") {
            try {
                Notification.requestPermission().then(perm => {
                    if (perm === "granted") fireWebNotif();
                }).catch(() => {});
            } catch(e) {}
        }
    }
}

let _fpLastShownToastKey = '';
let _fpLastShownToastAt = 0;

function showNotification(title, message = '', type = 'info', sendBrowserPush = false, skipSound = false) {
    if (isOnboardingOrPrefsActive()) {
        return;
    }
    if (!message && title) {
        message = title;
        title = '';
    }
    const toastKey = `${type}|${title}|${message}`;
    const nowMs = Date.now();
    if (toastKey && toastKey === _fpLastShownToastKey && (nowMs - _fpLastShownToastAt) < 3000) {
        return;
    }
    _fpLastShownToastKey = toastKey;
    _fpLastShownToastAt = nowMs;

    if (!skipSound) {
        playNotificationChime(type);
    }

    // Respect user's In-App Toast Popups setting (ON by default; zero history stored)
    const allowPopup = !window.appState || window.appState.inAppPopupsEnabled !== false;
    const container = document.getElementById('toast-container');
    if (container && allowPopup) {
        const iconMap = {
            success: '<i class="fa-solid fa-circle-check text-emerald-500 text-sm"></i>',
            habit: '<i class="fa-solid fa-fire-flame-curved text-amber-500 text-sm"></i>',
            task: '<i class="fa-solid fa-list-check text-indigo-500 text-sm"></i>',
            water: '<i class="fa-solid fa-droplet text-sky-400 text-sm"></i>',
            error: '<i class="fa-solid fa-circle-exclamation text-rose-500 text-sm"></i>',
            warning: '<i class="fa-solid fa-triangle-exclamation text-amber-500 text-sm"></i>',
            timer: '<i class="fa-solid fa-bell text-indigo-500 text-sm animate-bounce"></i>',
            info: '<i class="fa-solid fa-sparkles text-sky-400 text-sm"></i>'
        };
        const borderMap = {
            success: 'border-emerald-500/35',
            habit: 'border-amber-500/35',
            task: 'border-indigo-500/35',
            water: 'border-sky-500/35',
            error: 'border-rose-500/35',
            warning: 'border-amber-500/35',
            timer: 'border-indigo-500/45',
            info: 'border-white/25'
        };

        // Keep bottom-center chime pills concise and stack-bounded (latest 2 pills cleanly centered)
        while (container.children.length >= 2) {
            container.firstElementChild.remove();
        }
        const bar = document.getElementById('fp-bottom-snackbar');
        if (bar) {
            bar.style.opacity = '0';
            bar.style.pointerEvents = 'none';
        }

        const isShortSingleLine = message && message.length <= 42 && !message.includes('\n');
        const pillText = (title === 'FocusPulse' || !title)
            ? escapeHtml(message)
            : (isShortSingleLine
                ? `<span class="font-extrabold">${escapeHtml(title)}</span> <span class="opacity-75 font-semibold">• ${escapeHtml(message)}</span>`
                : `<span class="font-extrabold">${escapeHtml(title)}</span><span class="block text-[10.5px] opacity-80 font-medium leading-tight mt-0.5">${escapeHtml(message)}</span>`);

        const toast = document.createElement('div');
        toast.className = `toast-animate glass-panel px-4 py-2.5 rounded-full shadow-2xl border ${borderMap[type] || borderMap.info} inline-flex items-center gap-2.5 max-w-[90vw] sm:max-w-md pointer-events-auto`;
        toast.style.cssText = 'background:var(--v-bg2, rgba(20,18,18,0.92));color:var(--v-fg, #ffffff);box-shadow:0 12px 32px rgba(0,0,0,0.28);';
        toast.innerHTML = `
            <span class="shrink-0 inline-flex items-center justify-center">${iconMap[type] || '<i class="fa-solid fa-bell text-indigo-400 text-sm"></i>'}</span>
            <div class="min-w-0 text-[11.5px] font-bold leading-snug truncate">${pillText}</div>
            <button type="button" data-fp-click="removeParentElement" class="opacity-60 hover:opacity-100 text-[11px] p-0.5 shrink-0 ml-0.5" aria-label="Dismiss notification"><i class="fa-solid fa-xmark"></i></button>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            if (toast && toast.parentElement) toast.remove();
        }, 4200);
    }

    // Deliver native OS notification when app/exe is backgrounded, in tray, minimized, or not focused,
    // or when explicitly requested (e.g. background push / Pomodoro alarm)
    const isBackgrounded = typeof document !== 'undefined' && (document.hidden || (typeof document.hasFocus === 'function' && !document.hasFocus()));
    if (sendBrowserPush || type === 'timer' || isBackgrounded) {
        deliverNativeSystemNotification(title, message, type);
    }
}

window.emitUpdateAvailableChime = function(latestTag) {
    try {
        if (window.appState && window.appState.inAppPopupsEnabled === false) return;
        const cleanTag = String(latestTag || '').trim();
        const displayTag = /^v/i.test(cleanTag) ? cleanTag : (cleanTag ? `v${cleanTag}` : '');
        if (!displayTag) return;

        if (!window.appState || window.appState.soundEnabled !== false) {
            playNotificationChime('info');
        }

        const container = document.getElementById('toast-container');
        if (!container) return;
        const prev = document.getElementById('fp-update-available-chime');
        if (prev) prev.remove();

        while (container.children.length >= 2) {
            container.firstElementChild.remove();
        }

        const toast = document.createElement('div');
        toast.id = 'fp-update-available-chime';
        toast.className = 'toast-animate glass-panel px-4 py-2 rounded-full shadow-2xl border border-amber-500/40 inline-flex items-center gap-2.5 max-w-[92vw] sm:max-w-lg pointer-events-auto';
        toast.style.cssText = 'background:var(--v-bg2, rgba(20,18,18,0.92));color:var(--v-fg, #ffffff);box-shadow:0 12px 32px rgba(0,0,0,0.28);';
        toast.innerHTML = `
            <span class="shrink-0 inline-flex items-center justify-center"><i class="fa-solid fa-circle-arrow-up text-sm" style="color:var(--v-accent)"></i></span>
            <span class="text-[11.5px] font-extrabold whitespace-nowrap">Update Available: <span class="font-mono">${escapeHtml(displayTag)}</span></span>
            <button type="button" data-fp-click="downloadUpdateAndDismissChime" class="v-accent-btn px-2.5 py-1 rounded-full text-[10.5px] font-extrabold shrink-0 hover:opacity-90 transition cursor-pointer whitespace-nowrap">Update Now</button>
            <button type="button" data-fp-click="removeParentElement" class="opacity-60 hover:opacity-100 text-[11px] p-0.5 shrink-0" aria-label="Dismiss update chime"><i class="fa-solid fa-xmark"></i></button>
        `;
        container.appendChild(toast);
        setTimeout(() => {
            if (toast && toast.parentElement) toast.remove();
        }, 8500);
    } catch (e) {}
};

async function requestBrowserNotificationPermission(fromOnboarding = false) {
    initAudioContext();
    if (!window.appState) return 'unsupported';
    window.appState.notificationsEnabled = true;
    window.appState.notificationPreference = 'enabled';
    if (typeof window.fpRecordNotificationPrefsMutation === 'function') {
        window.fpRecordNotificationPrefsMutation();
    }
    saveState();
    if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();

    // 1. Android Native Offline Notification Bridge (Pure Android OS Notifications, Zero Chrome Dependency)
    if (window.AndroidBridge && typeof window.AndroidBridge.isAndroidNative === 'function') {
        try {
            if (typeof window.AndroidBridge.requestNotificationPermission === 'function') {
                window.AndroidBridge.requestNotificationPermission();
            }
            deliverNativeSystemNotification(
                "Offline Notifications Active 🔔",
                "Android native system alerts, vibration, and lockscreen reminders are ready!",
                "timer"
            );
            showNotification(
                "Android Notifications Active 🔔",
                "Native OS alerts and offline study reminders are enabled!",
                "success",
                true
            );
            if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
            setTimeout(() => {
                if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
            }, 1200);
            return 'granted';
        } catch (e) {
            console.warn("AndroidBridge notification error:", e);
        }
    }

    const isAndroid = /android/i.test(navigator.userAgent) || Boolean(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android');
    const isMobile = isAndroid || /iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
    const isWindowsDesktop = !isMobile && (
        /windows/i.test(navigator.userAgent) ||
        Boolean(window.__TAURI__ && !isMobile)
    );

    // 2. Windows Desktop App (.exe):
    if (isWindowsDesktop && window.__TAURI__ && window.__TAURI__.core) {
        showNotification("Desktop Notifications Active 🔔", "System notifications and audio alerts are enabled!", "success", true);
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        return 'granted';
    }

    // 3. Web PWA / Browser only:
    if (!("Notification" in window)) {
        showNotification("In-App Notifications Active 🔔", "In-app alerts and audio chimes are enabled.", "success", false);
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        return 'unsupported';
    }

    if (Notification.permission === "granted") {
        showNotification("Notifications Active ✅", "System push notifications and study alarms are ready.", "success", true);
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        return 'granted';
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
            window.appState.notificationsEnabled = true;
            window.appState.notificationPreference = 'enabled';
            if (typeof window.fpRecordNotificationPrefsMutation === 'function') window.fpRecordNotificationPrefsMutation();
            saveState();
            if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
            showNotification("Notifications Enabled 🔔", "System notifications are active! You will receive timely reminders.", "success", true);
        } else if (permission === "denied") {
            window.appState.notificationPreference = 'denied';
            if (typeof window.fpRecordNotificationPrefsMutation === 'function') window.fpRecordNotificationPrefsMutation();
            saveState();
            showNotification("Notifications Denied", "System notification permission was denied. You can enable it in device Settings.", "warning", false);
        } else {
            showNotification("In-App Alerts Active", "FocusPulse in-app toast notifications and sound alerts are active.", "info", false);
        }
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        return permission;
    } catch (err) {
        if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
        return 'denied';
    }
}

function sendTestNotification() {
    initAudioContext();
    showNotification(
        "FocusPulse System Notification 🔔",
        "Native OS push notification, in-app toast popup, and harmonic audio chime fired!",
        "timer",
        true
    );
}

const FP_LOCAL_ALERT_DEDUP_KEY = 'focuspulse_local_alert_dedup_v1';
function fpReadLocalAlertDedup() {
    try {
        const raw = localStorage.getItem(FP_LOCAL_ALERT_DEDUP_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return (parsed && typeof parsed === 'object') ? parsed : {};
    } catch (_) {
        return {};
    }
}
function fpWriteLocalAlertDedup(patch) {
    try {
        const cur = fpReadLocalAlertDedup();
        const next = { ...cur, ...(patch || {}) };
        localStorage.setItem(FP_LOCAL_ALERT_DEDUP_KEY, JSON.stringify(next));
        return next;
    } catch (_) {
        return {};
    }
}
function fpRecordNotificationPrefsMutation() {
    try {
        if (!window.appState) return;
        if (!window.appState.prefMeta || typeof window.appState.prefMeta !== 'object') {
            window.appState.prefMeta = {};
        }
        const stamp = Math.max(
            Date.now(),
            Number(window.appState.prefMeta.notificationsUpdatedAt || 0) + 1,
            Number(window.appState.updatedAt || 0) + 1
        );
        window.appState.prefMeta.notificationsUpdatedAt = stamp;
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('prefs_update', 'notifications', null, {
                notificationsEnabled: window.appState.notificationsEnabled !== false,
                notificationPreference: window.appState.notificationPreference || (window.appState.notificationsEnabled !== false ? 'enabled' : 'muted'),
                waterRemindersEnabled: window.appState.waterRemindersEnabled !== false,
                soundEnabled: window.appState.soundEnabled !== false,
                inAppPopupsEnabled: window.appState.inAppPopupsEnabled !== false,
                showStreak: window.appState.showStreak !== false,
                notificationChannels: {
                    pomodoro: true,
                    tasks: true,
                    habits: true,
                    hydration: true,
                    ...(window.appState.notificationChannels || {})
                }
            });
        }
    } catch (_) {}
}
window.fpRecordNotificationPrefsMutation = fpRecordNotificationPrefsMutation;

let _fpLastScheduledNotifRunMs = 0;
let _fpSessionStartedAt = Date.now();
let _fpSessionWaterBaselineAt = Date.now();
let _fpLastHiddenAt = 0;
const _fpSessionAlertsShown = new Set();

function fpResetSessionNotificationBaseline() {
    const now = Date.now();
    _fpSessionStartedAt = now;
    _fpSessionWaterBaselineAt = now;
    _fpLastScheduledNotifRunMs = 0;
}
window.fpResetSessionNotificationBaseline = fpResetSessionNotificationBaseline;

function fpMarkWaterActivityNow(tsMs = Date.now()) {
    const now = Number(tsMs) > 0 ? Number(tsMs) : Date.now();
    _fpSessionWaterBaselineAt = Math.max(_fpSessionWaterBaselineAt, now);
    if (window.appState) {
        window.appState.lastWaterReminderAt = Math.max(Number(window.appState.lastWaterReminderAt || 0), now);
    }
    fpWriteLocalAlertDedup({ lastWaterReminderAt: Math.max(Number(fpReadLocalAlertDedup().lastWaterReminderAt || 0), now) });
}
window.fpMarkWaterActivityNow = fpMarkWaterActivityNow;

function fpReadNativeAndroidAlertHistory() {
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.getNativeAlertHistoryJson === 'function') {
            const raw = window.AndroidBridge.getNativeAlertHistoryJson();
            const parsed = raw ? JSON.parse(raw) : null;
            return (parsed && typeof parsed === 'object') ? parsed : {};
        }
    } catch (_) {}
    return {};
}

// Comprehensive background & catch-up reminder checks for Water, Tasks, Habits, and Streaks (FP-14)
function runScheduledNotificationChecks() {
    if (!window.appState || !window._fpBootReady) return;
    if (isOnboardingOrPrefsActive() || window.appState.hasCompletedOnboarding === false) return;
    if (typeof window.checkDailyHydrationReset === 'function') {
        window.checkDailyHydrationReset();
    }
    if (typeof sweepCompletedTasksToHistory === 'function') {
        const moved = sweepCompletedTasksToHistory();
    if (typeof sweepCompletedHabitsToHistory === "function") sweepCompletedHabitsToHistory();
        if (moved && typeof window.updateUI === 'function') {
            window.updateUI();
        }
    }

    if (window.appState.notificationsEnabled === false) return;
    const now = Date.now();
    // Wait out initial startup/auth/sync hydration and avoid repeated rapid checks on focus/restore
    if ((now - _fpSessionStartedAt) < 8000) return;
    if ((now - _fpLastScheduledNotifRunMs) < 15000) return;
    _fpLastScheduledNotifRunMs = now;

    const channels = window.appState.notificationChannels || { pomodoro: true, tasks: true, habits: true, hydration: true };
    const nowDate = new Date();
    const currentHour = nowDate.getHours();
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(nowDate) : nowDate.toISOString().slice(0, 10);
    const acctScope = String(window.appState.authUid || window.appState.authEmail || 'local').trim().toLowerCase() || 'local';
    const localDedup = fpReadLocalAlertDedup();
    const nativeHistory = fpReadNativeAndroidAlertHistory();
    let sentScheduledAlertThisPass = false;

    // 0. Fire any due custom offline reminders
    if (Array.isArray(window.appState.customReminders) && window.appState.customReminders.length > 0) {
        let changedRem = false;
        window.appState.customReminders.forEach(rem => {
            if (rem && !rem.fired && Number(rem.triggerAtMs) > 0 && now >= Number(rem.triggerAtMs)) {
                rem.fired = true;
                changedRem = true;
                showNotification(
                    `⏰ Reminder: ${rem.title}`,
                    `Scheduled for ${rem.timeLabel || 'now'}.`,
                    "info",
                    true
                );
            }
        });
        if (changedRem) {
            saveState();
        }
    }

    // 1. Water / Hydration Reminder (strictly once per configured interval; never fires early at app open)
    if (window.appState.waterRemindersEnabled !== false && channels.hydration !== false) {
        const intervalMin = Math.max(5, Number(window.appState.waterReminderIntervalMin) || 90);
        const sessionFloor = Math.max(_fpSessionStartedAt, _fpSessionWaterBaselineAt);
        const recordedWaterMs = Math.max(
            Number(window.appState.lastWaterReminderAt || 0),
            Number(localDedup.lastWaterReminderAt || 0),
            Number(nativeHistory.lastWaterMs || 0)
        );
        const lastWater = Math.max(recordedWaterMs, sessionFloor);
        if (recordedWaterMs < sessionFloor) {
            window.appState.lastWaterReminderAt = sessionFloor;
            fpWriteLocalAlertDedup({ lastWaterReminderAt: sessionFloor });
        } else if (now - lastWater >= intervalMin * 60 * 1000) {
            window.appState.lastWaterReminderAt = now;
            _fpSessionWaterBaselineAt = now;
            fpWriteLocalAlertDedup({ lastWaterReminderAt: now });
            saveState(false, true);
            if ((window.appState.waterIntakeMl || 0) < (window.appState.dailyWaterGoalMl || 2500)) {
                sentScheduledAlertThisPass = true;
                showNotification(
                    "Hydration Reminder 💧",
                    `Time for a ${window.appState.glassSizeMl || 250}ml glass of water! (${window.appState.waterIntakeMl || 0}/${window.appState.dailyWaterGoalMl || 2500}ml today)`,
                    "water",
                    true
                );
            }
        }
    }

    // 2. Daily 8:00 AM Due Tasks Alert (strictly once per day at 8 AM hour)
    if (!sentScheduledAlertThisPass && channels.tasks !== false && currentHour === 8) {
        const taskSessionKey = `tasks_8am_${acctScope}_${todayKey}`;
        const alreadySentTasksToday = _fpSessionAlertsShown.has(taskSessionKey)
            || (window.appState.lastDueTaskMorningAlertDate === todayKey)
            || (localDedup.lastDueTaskMorningAlertDate === todayKey)
            || (localDedup.tasks8AmByAcct && localDedup.tasks8AmByAcct[acctScope] === todayKey)
            || (nativeHistory.tasks8AmDate === todayKey);
        const dueTodayTasks = (window.appState.tasks || []).filter(t => !t.completed && t.dueDate && t.dueDate <= todayKey);
        if (dueTodayTasks.length > 0 && !alreadySentTasksToday) {
            _fpSessionAlertsShown.add(taskSessionKey);
            window.appState.lastDueTaskMorningAlertDate = todayKey;
            window.appState.lastTaskReminderAt = now;
            const nextTasksByAcct = { ...(localDedup.tasks8AmByAcct || {}), [acctScope]: todayKey };
            fpWriteLocalAlertDedup({ lastDueTaskMorningAlertDate: todayKey, tasks8AmByAcct: nextTasksByAcct });
            saveState(false, true);
            sentScheduledAlertThisPass = true;
            showNotification(
                `Today's Due Tasks 📋 (${dueTodayTasks.length})`,
                `Morning check-in: "${dueTodayTasks[0].title}"${dueTodayTasks.length > 1 ? ` and ${dueTodayTasks.length - 1} more due today.` : ' is due today.'}`,
                "task",
                true
            );
        } else if (alreadySentTasksToday && window.appState.lastDueTaskMorningAlertDate !== todayKey) {
            window.appState.lastDueTaskMorningAlertDate = todayKey;
        }
    }

    // 2.5. Daily 2:00 PM (14:00) Quick Add (No Due Date) Tasks Alert (once per day until completed or given a due date)
    if (!sentScheduledAlertThisPass && channels.tasks !== false && currentHour === 14) {
        const quickSessionKey = `quick_tasks_2pm_${acctScope}_${todayKey}`;
        const alreadySentQuickToday = _fpSessionAlertsShown.has(quickSessionKey)
            || (window.appState.lastQuickTask2PmAlertDate === todayKey)
            || (localDedup.lastQuickTask2PmAlertDate === todayKey)
            || (localDedup.quickTasks2PmByAcct && localDedup.quickTasks2PmByAcct[acctScope] === todayKey)
            || (nativeHistory.quickTasks2PmDate === todayKey);
        const pendingQuickTasks = (window.appState.tasks || []).filter(t => t && !t.completed && !t.dueDate && !t.isReminder);
        if (pendingQuickTasks.length > 0 && !alreadySentQuickToday) {
            _fpSessionAlertsShown.add(quickSessionKey);
            window.appState.lastQuickTask2PmAlertDate = todayKey;
            const nextQuickByAcct = { ...(localDedup.quickTasks2PmByAcct || {}), [acctScope]: todayKey };
            fpWriteLocalAlertDedup({ lastQuickTask2PmAlertDate: todayKey, quickTasks2PmByAcct: nextQuickByAcct });
            saveState(false, true);
            sentScheduledAlertThisPass = true;
            showNotification(
                `2:00 PM Task Reminder 📌 (${pendingQuickTasks.length})`,
                `"${pendingQuickTasks[0].title}"${pendingQuickTasks.length > 1 ? ` and ${pendingQuickTasks.length - 1} more waiting` : ' is waiting'} — complete it or set a due date.`,
                "task",
                true
            );
        } else if (alreadySentQuickToday && window.appState.lastQuickTask2PmAlertDate !== todayKey) {
            window.appState.lastQuickTask2PmAlertDate = todayKey;
        }
    }

    // 3. Daily 7:00 PM (19:00) Unmarked Habits Alert (strictly once per day at 7 PM hour)
    if (!sentScheduledAlertThisPass && channels.habits !== false && currentHour === 19) {
        const habitSessionKey = `habits_7pm_${acctScope}_${todayKey}`;
        const alreadySentHabitsToday = _fpSessionAlertsShown.has(habitSessionKey)
            || (window.appState.lastUnmarkedHabit7PmDate === todayKey)
            || (localDedup.lastUnmarkedHabit7PmDate === todayKey)
            || (localDedup.habits7PmByAcct && localDedup.habits7PmByAcct[acctScope] === todayKey)
            || (nativeHistory.habits7PmDate === todayKey);
        const uncheckedHabits = (window.appState.habits || []).filter(h => !(h.logs && h.logs[todayKey]));
        if (uncheckedHabits.length > 0 && !alreadySentHabitsToday) {
            _fpSessionAlertsShown.add(habitSessionKey);
            window.appState.lastUnmarkedHabit7PmDate = todayKey;
            window.appState.lastHabitReminderAt = now;
            const nextHabitsByAcct = { ...(localDedup.habits7PmByAcct || {}), [acctScope]: todayKey };
            fpWriteLocalAlertDedup({ lastUnmarkedHabit7PmDate: todayKey, habits7PmByAcct: nextHabitsByAcct });
            saveState(false, true);
            showNotification(
                `7:00 PM Habit Check-In 🔥 (${uncheckedHabits.length} Unmarked)`,
                `Don't leave today unfinished — complete "${uncheckedHabits[0].name}"${uncheckedHabits.length > 1 ? ` and ${uncheckedHabits.length - 1} more` : ''}.`,
                "habit",
                true
            );
        } else if (alreadySentHabitsToday && window.appState.lastUnmarkedHabit7PmDate !== todayKey) {
            window.appState.lastUnmarkedHabit7PmDate = todayKey;
        }
    }

    if (typeof syncPendingAndroidWaterDrinks === 'function') {
        syncPendingAndroidWaterDrinks();
    }
    if (typeof syncNativeBackgroundReminders === 'function') {
        syncNativeBackgroundReminders();
    }
}

function showBottomInfoSnackbar(message, durationMs = 4500) {
    try {
        if (window.appState && window.appState.inAppPopupsEnabled === false) return;
        const container = document.getElementById('toast-container');
        if (container) {
            showNotification('', message, 'water', false, true);
            return;
        }
        let bar = document.getElementById('fp-bottom-snackbar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'fp-bottom-snackbar';
            bar.style.cssText = [
                'position:fixed',
                'left:50%',
                'bottom:22px',
                'transform:translateX(-50%) translateY(16px)',
                'z-index:1600',
                'padding:10px 18px',
                'border-radius:9999px',
                'font-size:12px',
                'font-weight:800',
                'display:flex',
                'align-items:center',
                'gap:8px',
                'box-shadow:0 12px 32px rgba(0,0,0,0.42)',
                'border:1px solid var(--v-bdr3, rgba(255,255,255,0.2))',
                'background:var(--v-bg2, #141212)',
                'color:var(--v-fg, #ffffff)',
                'opacity:0',
                'pointer-events:none',
                'transition:opacity 0.22s ease, transform 0.22s ease'
            ].join(';');
            document.body.appendChild(bar);
        }
        bar.innerHTML = `<i class="fa-solid fa-droplet text-sky-400"></i><span>${escapeHtml(message)}</span>`;
        requestAnimationFrame(() => {
            bar.style.opacity = '1';
            bar.style.transform = 'translateX(-50%) translateY(0)';
        });
        if (window._fpBottomSnackTimer) clearTimeout(window._fpBottomSnackTimer);
        window._fpBottomSnackTimer = setTimeout(() => {
            if (bar) {
                bar.style.opacity = '0';
                bar.style.transform = 'translateX(-50%) translateY(16px)';
            }
        }, Math.max(1500, durationMs));
    } catch (e) {}
}
window.showBottomInfoSnackbar = showBottomInfoSnackbar;

function applyLoggedDrinkMl(addedMl, fromBackground = false, opts = {}) {
    if (!window.appState || !(addedMl > 0)) return false;
    const ml = Math.max(1, Number(addedMl) || 0);
    const goal = Number(window.appState.dailyWaterGoalMl || 2500);
    const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    const targetDateKey = (opts && typeof opts.dateKey === 'string' && opts.dateKey) ? opts.dateKey : todayKey;
    const createdAtMs = (opts && Number(opts.createdAt) > 0) ? Number(opts.createdAt) : Date.now();
    const eventId = (opts && typeof opts.eventId === 'string' && opts.eventId) ? opts.eventId : null;
    const immediateSync = Boolean(opts && opts.immediateSync);

    window.appState.lastWaterReminderAt = Math.max(Number(window.appState.lastWaterReminderAt || 0), createdAtMs);
    fpWriteLocalAlertDedup({ lastWaterReminderAt: window.appState.lastWaterReminderAt });
    _fpSessionWaterBaselineAt = Math.max(_fpSessionWaterBaselineAt, createdAtMs);

    let totalToday = Number(window.appState.waterIntakeMl || 0);
    if (typeof window.recordHydrationIntakeEntry === 'function') {
        totalToday = window.recordHydrationIntakeEntry(ml, fromBackground ? 'android_notification_bg' : 'notification_action', targetDateKey, createdAtMs, eventId);
    } else {
        if (!window.appState.waterHistoryByDate || typeof window.appState.waterHistoryByDate !== 'object') {
            window.appState.waterHistoryByDate = {};
        }
        window.appState.waterHistoryByDate[targetDateKey] = Number(window.appState.waterHistoryByDate[targetDateKey] || 0) + ml;
        if (targetDateKey === todayKey) {
            totalToday = window.appState.waterHistoryByDate[targetDateKey];
            window.appState.waterIntakeMl = totalToday;
        }
    }

    if (!fromBackground && typeof window.playUiSound === 'function') {
        window.playUiSound('droplet');
    }

    if (immediateSync) {
        if (typeof saveState === 'function') saveState(true, false, 0);
        if (window.appState.userType === 'authenticated' && typeof window.performSilentSync === 'function') {
            window.performSilentSync(false, { reason: 'notification_drink' }).catch(() => {});
        }
    } else if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity(`Water: +${ml}ml`, 1200);
    } else if (typeof saveState === 'function') {
        saveState(true, false, 1200);
    }

    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();

    if (targetDateKey === todayKey) {
        const goalNote = totalToday >= goal ? ' • Daily Goal Reached!' : '';
        showBottomInfoSnackbar(`Added +${ml}ml (${totalToday}/${goal} ml)${goalNote}`, 5000);
    } else {
        const dayTotal = Number((window.appState.waterHistoryByDate && window.appState.waterHistoryByDate[targetDateKey]) || ml);
        showBottomInfoSnackbar(`Logged +${ml}ml for ${targetDateKey} (${dayTotal}/${goal} ml)`, 5000);
    }
    return true;
}

window.__fpOnAndroidHydrationDrinkEvent = function(rawEvt) {
    if (!window.appState) return 'not_ready';
    try {
        const evt = (typeof rawEvt === 'string') ? JSON.parse(rawEvt) : (rawEvt || {});
        const ml = Number(evt.amountMl) || Number(window.appState?.glassSizeMl || 250);
        const applied = applyLoggedDrinkMl(ml, false, {
            dateKey: evt.dateKey || null,
            createdAt: evt.createdAt || Date.now(),
            eventId: evt.id || null,
            immediateSync: true
        });
        return applied ? 'applied' : 'not_ready';
    } catch (e) {
        return 'err';
    }
};

window.__fpOnAndroidHydrationDrink = function(glassMl) {
    if (!window.appState) return 'not_ready';
    const applied = applyLoggedDrinkMl(Number(glassMl) || Number(window.appState?.glassSizeMl || 250), false, { immediateSync: true });
    return applied ? 'applied' : 'not_ready';
};

function syncPendingAndroidWaterDrinks() {
    if (!window.appState) return;
    try {
        if (window.AndroidBridge && typeof window.AndroidBridge.consumePendingWaterDrinkEventsJson === 'function') {
            const rawJson = window.AndroidBridge.consumePendingWaterDrinkEventsJson();
            if (rawJson && rawJson !== '[]') {
                const events = JSON.parse(rawJson);
                if (Array.isArray(events)) {
                    events.forEach((evt) => {
                        if (!evt || !(Number(evt.amountMl) > 0)) return;
                        applyLoggedDrinkMl(Number(evt.amountMl), true, {
                            dateKey: evt.dateKey || null,
                            createdAt: evt.createdAt || Date.now(),
                            eventId: evt.id || null,
                            immediateSync: true
                        });
                    });
                }
            }
        }
        if (window.AndroidBridge && typeof window.AndroidBridge.consumePendingWaterDrinkMl === 'function') {
            const pendingMl = Number(window.AndroidBridge.consumePendingWaterDrinkMl() || 0);
            if (pendingMl > 0) {
                applyLoggedDrinkMl(pendingMl, true, { immediateSync: true });
            }
        }
    } catch (e) {}
}
window.syncPendingAndroidWaterDrinks = syncPendingAndroidWaterDrinks;

let _lastNativeRemSyncKey = '';
function syncNativeBackgroundReminders() {
    if (!window.appState) return;
    try {
        const st = window.appState;
        const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
        const channels = st.notificationChannels || { pomodoro: true, tasks: true, habits: true, hydration: true };
        const dueTasks = (st.tasks || []).filter(t => !t.completed && t.dueDate && t.dueDate <= todayKey);
        const quickNoDueTasks = (st.tasks || []).filter(t => t && !t.completed && !t.dueDate && !t.isReminder);
        const unmarkedHabits = (st.habits || []).filter(h => !(h.logs && h.logs[todayKey]));
        const upcomingCustom = (st.customReminders || [])
            .filter(r => r && !r.fired && Number(r.triggerAtMs) > Date.now() - 5000)
            .slice(0, 12)
            .map(r => ({ id: String(r.id), title: String(r.title || 'Reminder'), triggerAtMs: Number(r.triggerAtMs) }));

        const payload = {
            enabled: st.notificationsEnabled !== false,
            tasksEnabled: channels.tasks !== false,
            habitsEnabled: channels.habits !== false,
            waterEnabled: st.waterRemindersEnabled !== false && channels.hydration !== false,
            waterIntervalMin: Math.max(15, Number(st.waterReminderIntervalMin) || 90),
            glassSizeMl: Number(st.glassSizeMl) || 250,
            waterDateKey: todayKey,
            waterIntakeMl: Math.max(0, Number(st.waterIntakeMl) || 0),
            dailyWaterGoalMl: Math.max(250, Number(st.dailyWaterGoalMl) || 2500),
            waterRemainingMl: Math.max(0, (Number(st.dailyWaterGoalMl) || 2500) - (Number(st.waterIntakeMl) || 0)),
            dueTodayCount: dueTasks.length,
            firstDueTaskTitle: dueTasks[0] ? String(dueTasks[0].title || '') : '',
            quickNoDueCount: quickNoDueTasks.length,
            firstQuickNoDueTitle: quickNoDueTasks[0] ? String(quickNoDueTasks[0].title || '') : '',
            unmarkedHabitsCount: unmarkedHabits.length,
            firstUnmarkedHabitName: unmarkedHabits[0] ? String(unmarkedHabits[0].name || '') : '',
            customReminders: upcomingCustom
        };
        const jsonStr = JSON.stringify(payload);
        if (jsonStr === _lastNativeRemSyncKey) return;
        _lastNativeRemSyncKey = jsonStr;

        if (window.AndroidBridge && typeof window.AndroidBridge.syncBackgroundReminders === 'function') {
            window.AndroidBridge.syncBackgroundReminders(jsonStr);
        }
        if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
            window.__TAURI__.core.invoke('sync_desktop_reminders', { payloadJson: jsonStr }).catch(() => {});
        }
    } catch (e) {}
}
window.syncNativeBackgroundReminders = syncNativeBackgroundReminders;

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
        _fpLastHiddenAt = Date.now();
    } else if (document.visibilityState === 'visible') {
        if (_fpLastHiddenAt > 0 && (Date.now() - _fpLastHiddenAt) >= 60000) {
            _fpSessionWaterBaselineAt = Date.now();
        }
        runScheduledNotificationChecks();
    }
});

window.addEventListener('focus', () => {
    runScheduledNotificationChecks();
});

function toggleNotificationCenter() {
    // Notification Center & history storage removed intentionally
}

function clearNotificationHistory() {
    notificationHistory = [];
}

function renderNotificationCenter() {
    notificationHistory = [];
}

function toggleSoundEffects(checkbox) {
    initAudioContext();
    window.appState.soundEnabled = Boolean(checkbox.checked);
    fpRecordNotificationPrefsMutation();
    saveState();
    if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
    if (window.soundEngine && typeof window.soundEngine.updateSoundToggleUI === 'function') {
        window.soundEngine.updateSoundToggleUI();
    }
    if (checkbox.checked) {
        showNotification("Sound Effects On 🔊", "Audio chimes will play on timers, tasks & check-ins.", "success");
    }
}

function toggleInAppPopups(checkbox) {
    window.appState.inAppPopupsEnabled = Boolean(checkbox.checked);
    fpRecordNotificationPrefsMutation();
    saveState();
    if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
    if (checkbox.checked) {
        showNotification("In-App Popups On 💬", "Floating toast popups are enabled for reminders & actions.", "success");
    }
}

function toggleNotificationChannel(channelKey, isChecked) {
    if (!window.appState.notificationChannels) {
        window.appState.notificationChannels = { pomodoro: true, tasks: true, habits: true, hydration: true };
    }
    window.appState.notificationChannels[channelKey] = Boolean(isChecked);
    if (channelKey === 'hydration') {
        window.appState.waterRemindersEnabled = Boolean(isChecked);
    }
    fpRecordNotificationPrefsMutation();
    saveState();
    if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
    if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
}

function updateNotificationSettingsUI() {
    if (!window.appState) return;
    const soundToggle = document.getElementById('sound-toggle-input');
    if (soundToggle) soundToggle.checked = window.appState.soundEnabled !== false;
    const pageSoundToggle = document.getElementById('page-sound-toggle-input');
    if (pageSoundToggle) pageSoundToggle.checked = window.appState.soundEnabled !== false;
    const pagePopupToggle = document.getElementById('page-popup-toggle-input');
    if (pagePopupToggle) pagePopupToggle.checked = window.appState.inAppPopupsEnabled !== false;
    const modalPopupToggle = document.getElementById('modal-popup-toggle-input');
    if (modalPopupToggle) modalPopupToggle.checked = window.appState.inAppPopupsEnabled !== false;
    const pageStreakToggle = document.getElementById('page-streak-toggle-input');
    if (pageStreakToggle) pageStreakToggle.checked = window.appState.showStreak !== false;
    const streakToggle = document.getElementById('streak-toggle-input');
    if (streakToggle) streakToggle.checked = window.appState.showStreak !== false;
    if (typeof toggleStreakBadgeVisibility === 'function') {
        toggleStreakBadgeVisibility(window.appState.showStreak !== false);
    }

    const perm = getSystemNotificationPermissionState();
    const isNotifEnabled = perm === 'granted' && window.appState.notificationsEnabled !== false;

    const statusBadge = document.getElementById('settings-notif-perm-badge');
    if (statusBadge) {
        if (isNotifEnabled) {
            statusBadge.innerHTML = '<i class="fa-solid fa-shield-check mr-1"></i><span>Notifications Active</span>';
            statusBadge.className = 'text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 inline-flex items-center';
        } else if (perm === 'denied') {
            statusBadge.innerHTML = '<i class="fa-solid fa-circle-exclamation mr-1"></i><span>Browser Blocked (In-App Active)</span>';
            statusBadge.className = 'text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 inline-flex items-center';
        } else {
            statusBadge.innerHTML = '<i class="fa-regular fa-bell mr-1"></i><span>Ready to Enable</span>';
            statusBadge.className = 'text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/30 inline-flex items-center';
        }
    }

    const bellRoot = document.getElementById('settings-bell-toggle');
    if (bellRoot) {
        bellRoot.setAttribute('data-on', isNotifEnabled ? 'true' : 'false');
    }
    const settingsBtn = document.getElementById('settings-enable-notif-btn');
    if (settingsBtn) {
        settingsBtn.setAttribute('aria-pressed', isNotifEnabled ? 'true' : 'false');
        settingsBtn.setAttribute('aria-label', isNotifEnabled ? 'Notifications Active (click to mute)' : 'Enable Notifications');
    }

    const modalBtn = document.getElementById('modal-enable-notif-btn');
    if (modalBtn) {
        modalBtn.innerHTML = isNotifEnabled
            ? '<i class="fa-solid fa-bell mr-1"></i><span>Notifications Active</span>'
            : '<i class="fa-regular fa-bell mr-1"></i><span>Enable Notification</span>';
        modalBtn.className = isNotifEnabled
            ? 'px-2.5 py-1 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 rounded-lg text-[10px] font-bold inline-flex items-center'
            : 'px-2.5 py-1 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 rounded-lg text-[10px] font-bold inline-flex items-center';
    }
}

window.triggerBellToggleSwing = function() {
    const root = document.getElementById('settings-bell-toggle');
    if (!root) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const glyph = root.querySelector('.bell-toggle__glyph');
    const clapper = root.querySelector('.bell-toggle__clapper');
    const waveLeft = root.querySelector('.bell-toggle__wave--left');
    const waveRight = root.querySelector('.bell-toggle__wave--right');
    const SEG_EASE = 'cubic-bezier(0.77, 0, 0.175, 1)';
    const passOffset = (k, passes) => 1 - Math.pow(1 - (k + 2 / 3) / (passes + 1), 0.6);
    const buildFrames = (amp, passes, decay) => {
        const frames = [{ transform: 'rotate(0deg)', offset: 0, easing: SEG_EASE }];
        for (let k = 0; k < passes; k++) {
            const ang = amp * Math.pow(1 - k / passes, decay) * (k % 2 ? 1 : -1);
            frames.push({ transform: `rotate(${ang.toFixed(2)}deg)`, offset: passOffset(k, passes), easing: SEG_EASE });
        }
        frames.push({ transform: 'rotate(0deg)', offset: 1 });
        return frames;
    };
    const passes = 5;
    const duration = 820;
    if (glyph && glyph.animate) {
        glyph.getAnimations().forEach(a => a.cancel());
        glyph.animate(buildFrames(17, passes, 1), { duration, easing: 'linear' });
    }
    if (clapper && clapper.animate) {
        clapper.getAnimations().forEach(a => a.cancel());
        clapper.animate(buildFrames(17 * 1.6, passes, 1), { duration, delay: 55, fill: 'backwards', easing: 'linear' });
    }
    for (let k = 0; k < passes; k++) {
        const side = k % 2 ? waveRight : waveLeft;
        if (!side || !side.animate) continue;
        const strength = Math.pow(1 - k / passes, 1);
        side.animate(
            [
                { opacity: 0, transform: 'scale(0.55)' },
                { opacity: 0.9 * strength, offset: 0.3 },
                { opacity: 0, transform: 'scale(1.25)' }
            ],
            { duration: 380, delay: passOffset(k, passes) * duration, easing: 'ease-out' }
        );
    }
};

window.handleBellNotificationToggle = async function() {
    if (!window.appState) return;
    const perm = getSystemNotificationPermissionState();
    const currentlyOn = perm === 'granted' && window.appState.notificationsEnabled !== false;
    if (!currentlyOn) {
        if (typeof window.triggerBellToggleSwing === 'function') window.triggerBellToggleSwing();
        await requestBrowserNotificationPermission(false);
    } else {
        window.appState.notificationsEnabled = false;
        window.appState.notificationPreference = 'muted';
        fpRecordNotificationPrefsMutation();
        saveState();
        if (typeof syncNativeBackgroundReminders === 'function') syncNativeBackgroundReminders();
        updateNotificationSettingsUI();
        if (typeof showNotification === 'function') {
            showNotification('System Alerts Muted', 'System notifications paused cleanly. Toggle anytime to re-enable.', 'info');
        }
    }
};

window.addEventListener('focus', () => {
    if (typeof updateNotificationSettingsUI === 'function') updateNotificationSettingsUI();
});
