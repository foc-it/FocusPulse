import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import {
    getAuth,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    signInWithCredential,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendPasswordResetEmail,
    signOut,
    onAuthStateChanged,
    updateProfile,
    deleteUser,
    GoogleAuthProvider,
    getAdditionalUserInfo
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { initializeFirestore, getFirestore, doc, setDoc, getDoc, deleteDoc, onSnapshot, runTransaction, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const defaultFirebaseConfig = {
    apiKey: "AIzaSyBuj-VMtRbGBF8GHgSLPmbG44I5UiaMoYY",
    authDomain: "focuspulse-3fbdd.firebaseapp.com",
    projectId: "focuspulse-3fbdd",
    storageBucket: "focuspulse-3fbdd.firebasestorage.app",
    messagingSenderId: "515313105970",
    appId: "1:515313105970:web:e07ecf985ca985eb99902b",
    measurementId: "G-MZN9BNN0KP"
};

const firebaseConfig = (
    window.FP_PRIVATE_CONFIG &&
    window.FP_PRIVATE_CONFIG.firebaseConfig &&
    window.FP_PRIVATE_CONFIG.firebaseConfig.apiKey
)
    ? window.FP_PRIVATE_CONFIG.firebaseConfig
    : defaultFirebaseConfig;

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

let pendingAuthIntent = null; // { mode: 'signin' | 'signup', name: '' }
window._guestLoginWarningAcknowledged = false;

try {
    if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        try {
            db = initializeFirestore(app, { ignoreUndefinedProperties: true });
        } catch (fsErr) {
            db = getFirestore(app);
        }
        
        // Always prompt the Google Account Chooser listing accounts signed into the device
        try {
            googleProvider = new GoogleAuthProvider();
            googleProvider.setCustomParameters({ prompt: 'select_account' });
        } catch (e) {
            console.warn("GoogleAuthProvider init error:", e);
        }
    }
} catch (initErr) {
    console.warn("Firebase initialization warning:", initErr);
}

if (auth && !googleProvider) {
    try {
        googleProvider = new GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: 'select_account' });
    } catch(e) {}
}

function fpReadSealedJson(key, fallback = null) {
    try {
        if (window.fpSecureStorage && typeof window.fpSecureStorage.getJson === 'function') {
            return window.fpSecureStorage.getJson(key, fallback);
        }
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
        return fallback;
    }
}

function fpWriteSealedJson(key, obj) {
    try {
        if (window.fpSecureStorage && typeof window.fpSecureStorage.setJson === 'function') {
            window.fpSecureStorage.setJson(key, obj);
        } else {
            localStorage.setItem(key, JSON.stringify(obj));
        }
    } catch (e) {}
}

function saveDeviceGoogleAccountEntry(entry) {
    if (!entry || !entry.email) return;
    try {
        const list = fpReadSealedJson('focuspulse_saved_device_accounts', []);
        const normEmail = entry.email.trim().toLowerCase();
        const idx = list.findIndex(a => (a.email && a.email.trim().toLowerCase() === normEmail) || (entry.uid && a.uid === entry.uid));
        const record = {
            uid: entry.uid || '',
            email: normEmail,
            name: entry.name || '',
            photoURL: entry.photoURL || '',
            lastUsed: Date.now()
        };
        if (idx >= 0) {
            list[idx] = { ...list[idx], ...record };
        } else {
            list.push(record);
        }
        fpWriteSealedJson('focuspulse_saved_device_accounts', list);
    } catch(e) {}
}
window.saveDeviceGoogleAccountEntry = saveDeviceGoogleAccountEntry;

window.currentFirebaseUser = null;

function showError(msg) {
    const safeMsg = String(msg || 'An error occurred during authentication.');
    const safeHtml = safeMsg.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const obErr = document.getElementById('ob-auth-error-banner');
    if (obErr) {
        obErr.removeAttribute('data-fp-google-cancel');
        obErr.className = "p-3.5 rounded-2xl text-xs font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 flex items-center gap-2 shadow-sm text-left";
        obErr.innerHTML = `<i class="fa-solid fa-circle-exclamation shrink-0 text-sm"></i><span>${safeHtml}</span>`;
        obErr.classList.remove('hidden');
        obErr.style.display = 'flex';
    }
    const modalErr = document.getElementById('auth-error-msg');
    if (modalErr) {
        modalErr.textContent = safeMsg;
        modalErr.classList.remove('hidden');
        modalErr.style.display = 'block';
    }
    if (typeof showNotification === 'function') {
        showNotification("Authentication", safeMsg, "error");
    }
}
window.showError = showError;


// Salted Iterated SHA-256 Verifier (prevents storing plaintext passwords in localStorage)
const FP_SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function fpSha256Bytes(bytes) {
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < paddedLen; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
        for (let i = 0; i < 64; i++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ ((~e) & g);
            const temp1 = (h + S1 + ch + FP_SHA256_K[i] + w[i]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + temp1) >>> 0;
            d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
        }
        h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
        h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
    return out;
}

function fpUtf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str || ''));
    const encoded = unescape(encodeURIComponent(String(str || '')));
    const bytes = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) bytes[i] = encoded.charCodeAt(i);
    return bytes;
}

function fpBytesToHex(bytes) {
    let hex = '';
    for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
    }
    return hex;
}

function fpHexToBytes(hex) {
    const clean = String(hex || '');
    const out = new Uint8Array(Math.floor(clean.length / 2));
    for (let i = 0; i < out.length; i++) {
        out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
    }
    return out;
}

function fpRandomSaltHex() {
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
        crypto.getRandomValues(bytes);
        return fpBytesToHex(bytes);
    }
    throw new Error('CSPRNG (crypto.getRandomValues) is required for password hashing.');
}

function fpConstantTimeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    const maxLen = Math.max(sa.length, sb.length);
    let diff = sa.length ^ sb.length;
    for (let i = 0; i < maxLen; i++) {
        const ca = i < sa.length ? sa.charCodeAt(i) : 0;
        const cb = i < sb.length ? sb.charCodeAt(i) : 0;
        diff |= (ca ^ cb);
    }
    return diff === 0;
}

function fpDerivePasswordDigestHex(password, saltHex, rounds = 4096) {
    const saltBytes = fpHexToBytes(saltHex);
    const pwBytes = fpUtf8ToBytes(password);
    const initBuf = new Uint8Array(saltBytes.length + 1 + pwBytes.length);
    initBuf.set(saltBytes, 0);
    initBuf[saltBytes.length] = 0x3a; // ':'
    initBuf.set(pwBytes, saltBytes.length + 1);
    let state = fpSha256Bytes(initBuf);
    const iterBuf = new Uint8Array(saltBytes.length + state.length);
    iterBuf.set(saltBytes, 0);
    for (let i = 1; i < rounds; i++) {
        iterBuf.set(state, saltBytes.length);
        state = fpSha256Bytes(iterBuf);
    }
    return fpBytesToHex(state);
}

function fpCreateSaltedPasswordHash(password) {
    const pw = String(password || '');
    if (!pw) return '';
    const saltHex = fpRandomSaltHex();
    const rounds = 4096;
    const digestHex = fpDerivePasswordDigestHex(pw, saltHex, rounds);
    return `v2:${rounds}:${saltHex}:${digestHex}`;
}

function fpVerifyPasswordHash(password, accountRecord) {
    if (!accountRecord || typeof accountRecord !== 'object') return false;
    const pw = String(password || '');
    if (!pw) return false;
    if (typeof accountRecord.pwHash === 'string' && accountRecord.pwHash.startsWith('v2:')) {
        const parts = accountRecord.pwHash.split(':');
        if (parts.length !== 4) return false;
        const rounds = Math.max(1, Math.min(100000, parseInt(parts[1], 10) || 0));
        const saltHex = parts[2];
        const expectedHex = parts[3];
        const actualHex = fpDerivePasswordDigestHex(pw, saltHex, rounds);
        return fpConstantTimeEqual(actualHex, expectedHex);
    }
    return false;
}
window.fpCreateSaltedPasswordHash = fpCreateSaltedPasswordHash;
window.fpVerifyPasswordHash = fpVerifyPasswordHash;

// Persistent Accounts Store (Ensures strict account-only login & registration checks without storing plaintext passwords)
function getRegisteredAccounts() {
    try {
        const raw = localStorage.getItem('focuspulse_registered_accounts');
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const clean = {};
        let scrubbedLegacy = false;
        Object.keys(parsed).forEach(k => {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
                scrubbedLegacy = true;
                return;
            }
            const rec = parsed[k];
            if (!rec || typeof rec !== 'object' || Array.isArray(rec)) {
                scrubbedLegacy = true;
                return;
            }
            const entry = {
                name: String(rec.name || '').trim(),
                email: String(rec.email || '').trim().toLowerCase(),
                oauthProvider: rec.oauthProvider || (rec.password === 'google_oauth_user' ? 'google' : 'email'),
                pwHash: typeof rec.pwHash === 'string' ? rec.pwHash : '',
                createdAt: rec.createdAt || Date.now()
            };
            // Automatically migrate & scrub any legacy plaintext password from previous versions
            if (typeof rec.password === 'string') {
                scrubbedLegacy = true;
                if (rec.password && rec.password !== 'google_oauth_user' && !entry.pwHash) {
                    entry.pwHash = fpCreateSaltedPasswordHash(rec.password);
                }
            }
            clean[k] = entry;
        });
        if (scrubbedLegacy) {
            try {
                localStorage.setItem('focuspulse_registered_accounts', JSON.stringify(clean));
            } catch (e) {}
        }
        return clean;
    } catch (e) {
        return {};
    }
}
window.getRegisteredAccounts = getRegisteredAccounts;

function saveRegisteredAccount(name, email, passwordOrProvider) {
    if (!email) return;
    const accounts = getRegisteredAccounts();
    const key = normalizeEmailKey(email);
    const existing = accounts[key];
    const isGoogle = passwordOrProvider === 'google_oauth_user';
    const rawPw = (!isGoogle && typeof passwordOrProvider === 'string') ? passwordOrProvider : '';
    const pwHash = isGoogle
        ? (existing?.pwHash || '')
        : (rawPw ? fpCreateSaltedPasswordHash(rawPw) : (existing?.pwHash || ''));
    accounts[key] = {
        name: String(name || existing?.name || '').trim(),
        email: String(email).trim().toLowerCase(),
        oauthProvider: isGoogle ? 'google' : (existing?.oauthProvider || 'email'),
        pwHash,
        createdAt: existing?.createdAt || Date.now()
    };
    try {
        localStorage.setItem('focuspulse_registered_accounts', JSON.stringify(accounts));
    } catch (e) {}
}
window.saveRegisteredAccount = saveRegisteredAccount;

function findRegisteredAccount(email) {
    if (!email) return null;
    const accounts = getRegisteredAccounts();
    const key = normalizeEmailKey(email);
    return accounts[key] || null;
}
window.findRegisteredAccount = findRegisteredAccount;

function normalizeEmailKey(email) {
    return String(email || '').trim().toLowerCase().replace(/[^a-z0-9@._-]/g, '_');
}

// Helper to detect if user is currently on an already used profile or guest workspace with data
window.hasExistingGuestData = function() { return false; };

window.openGuestBackupPromptBeforeLogin = function(onProceedCallback) {
    if (typeof onProceedCallback === 'function') onProceedCallback();
};

window.closeGuestBackupPromptModal = function() {
    const modal = document.getElementById('guest-login-backup-modal');
    if (modal) modal.classList.add('hidden');
};

window.confirmProceedGuestToLogin = function() {
    window.closeGuestBackupPromptModal();
};

function mergeGuestAndCloudState(localState, cloudState) {
    if (!cloudState) return localState;
    const merged = {
        ...localState,
        ...cloudState,
        user: {
            ...(localState.user || {}),
            ...(cloudState.user || {}),
            avatarDataUrl: (cloudState.user && cloudState.user.avatarDataUrl) || (localState.user && localState.user.avatarDataUrl) || ''
        },
        timerSettings: { ...(localState.timerSettings || {}), ...(cloudState.timerSettings || {}) }
    };

    const courseMap = new Map();
    [...(cloudState.courses || []), ...(localState.courses || [])].forEach(c => {
        if (c && c.name) {
            const key = c.name.trim().toLowerCase();
            if (!courseMap.has(key)) courseMap.set(key, c);
        }
    });
    if (courseMap.size > 0) {
        merged.courses = Array.from(courseMap.values());
        merged.user.subjects = merged.courses.map(c => c.name).join(', ');
    }

    const taskMap = new Map();
    [...(cloudState.tasks || []), ...(localState.tasks || [])].forEach(t => {
        if (t && t.title) {
            const key = `${t.title.trim().toLowerCase()}__${t.dueDate || ''}`;
            if (!taskMap.has(key)) taskMap.set(key, t);
        }
    });
    if (taskMap.size > 0) {
        merged.tasks = Array.from(taskMap.values());
    }

    const habitMap = new Map();
    [...(cloudState.habits || []), ...(localState.habits || [])].forEach(h => {
        if (h && h.name) {
            const key = h.name.trim().toLowerCase();
            if (!habitMap.has(key)) habitMap.set(key, h);
        }
    });
    if (habitMap.size > 0) {
        merged.habits = Array.from(habitMap.values());
    }

    return merged;
}

function resetWorkspaceForAccountSwitch(st) {
    if (!st || typeof st !== 'object') return;
    const todayDk = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    st.userType = null;
    st.authUid = null;
    st.authEmail = '';
    st.lastLoginMethod = null;
    st.hasCompletedOnboarding = false;
    st.onboardingStep = 'welcome';
    st.onboardingSummary = {};
    st.user = { name: '', subjects: '', role: 'Personal', isCustomName: false, avatarDataUrl: '' };
    st.recentUploadedAvatars = [];
    st.theme = 'dark';
    st.solidTheme = 'obsidian';
    st.accentColor = '#6366f1';
    st.customBgColor = '#090a0f';
    st.liquidEffect = false;
    st.profileThemePalette = null;
    st._explicitProfileThemeChosen = false;
    st.isStudying = false;
    st.tasks = [];
    st.taskHistory = [];
    st.customReminders = [];
    st.courses = [];
    st.habits = [];
    st.habitHistory = [];
    st.schedules = [];
    st.scheduledRestDays = [];
    st.studyPlanEnabled = false;
    st.dailyNotes = '';
    st.waterIntakeMl = 0;
    st.waterHistoryByDate = {};
    st.waterLogEntries = [];
    st.lastWaterDateKey = todayDk;
    st.dailyWaterGoalMl = 2500;
    st.glassSizeMl = 250;
    st.waterRemindersEnabled = true;
    st.waterReminderIntervalMin = 90;
    st.focusMinutesLogged = 0;
    st.focusLogsByDate = {};
    st.focusSessionsByDate = {};
    st.pomodoroSessionLogs = [];
    st.streakCount = 0;
    st.bestStreak = 0;
    st.previousStreakCount = 0;
    st.lastActiveDate = null;
    st.lastCreditedStreakDate = null;
    st.streakCheckInDates = {};
    st.restoredStreakDates = {};
    st.streakRestoredThisWeek = false;
    st.tombstones = { tasks: {}, habits: {}, reminders: {}, waterLogs: {}, courses: {}, schedules: {} };
    st.prefMeta = {};
    st.syncMeta = {
        deviceId: window.FocusPulseSyncEngine?.getOrCreateDeviceId?.() || 'device',
        serverRev: 0,
        lastServerRev: 0,
        lastSyncedAt: 0
    };
    st.achievementsSnapshot = null;
    st.timer = {
        mode: 'pomodoro',
        secondsLeft: 25 * 60,
        isRunning: false,
        targetEndTimeMs: null,
        lastTickTimestampMs: null,
        sessionCount: 0,
        totalFocusSecs: 0
    };
    st.activeSection = 'home';
    try {
        window._fpPendingWaterDeltaMl = 0;
        window._fpLastSyncedCloudAt = 0;
        window._fpBlockCloudOverwriteUntilSynced = false;
        window._fpVerifiedEmptyCloudAccount = false;
        localStorage.removeItem('focuspulse_theme_boot');
    } catch (_) {}
}

function cacheCurrentAuthenticatedAccount(st) {
    if (!st || st.userType !== 'authenticated') return;
    const prevEmail = (st.authEmail || '').trim().toLowerCase();
    const prevUid = (st.authUid || '').trim();
    try {
        if (prevEmail) fpWriteSealedJson(`focuspulse_account_cache_${prevEmail}`, st);
        if (prevUid) fpWriteSealedJson(`focuspulse_account_uid_${prevUid}`, st);
    } catch (e) {}
}

// Restore cloud state authoritatively when signing into an existing account
function restoreAccountCloudState(localState, cloudState, isSameAccount = false) {
    if (!cloudState) return localState;
    const baseState = isSameAccount
        ? localState
        : {
            ...localState,
            tasks: [],
            taskHistory: [],
            customReminders: [],
            habits: [],
            courses: [],
            schedules: [],
            scheduledRestDays: [],
            streakCheckInDates: {},
            restoredStreakDates: {}
        };
    const restored = {
        ...baseState,
        ...cloudState,
        recentUploadedAvatars: Array.isArray(cloudState.recentUploadedAvatars)
            ? cloudState.recentUploadedAvatars.filter(u => typeof u === 'string' && u.trim()).slice(0, 6)
            : (isSameAccount && Array.isArray(localState.recentUploadedAvatars) ? localState.recentUploadedAvatars.slice(0, 6) : []),
        user: {
            ...(baseState.user || {}),
            ...(cloudState.user || {}),
            avatarDataUrl: (cloudState.user && cloudState.user.avatarDataUrl) || (baseState.user && baseState.user.avatarDataUrl) || ''
        },
        timerSettings: { ...(baseState.timerSettings || {}), ...(cloudState.timerSettings || {}) },
        timer: (isSameAccount && localState.timer && localState.timer.isRunning && localState.timer.targetEndTimeMs > Date.now())
            ? { ...(baseState.timer || {}), ...(cloudState.timer || {}), ...localState.timer, isRunning: true }
            : { ...(baseState.timer || {}), ...(cloudState.timer || {}), isRunning: false },
        streakCheckInDates: isSameAccount
            ? { ...(localState.streakCheckInDates || {}), ...(cloudState.streakCheckInDates || {}) }
            : { ...(cloudState.streakCheckInDates || {}) },
        restoredStreakDates: isSameAccount
            ? { ...(localState.restoredStreakDates || {}), ...(cloudState.restoredStreakDates || {}) }
            : { ...(cloudState.restoredStreakDates || {}) },
        notificationChannels: {
            pomodoro: true,
            tasks: true,
            habits: true,
            hydration: true,
            ...(baseState.notificationChannels || {}),
            ...(cloudState.notificationChannels || {})
        },
        hasCompletedOnboarding: cloudState.hasCompletedOnboarding !== false,
        onboardingStep: cloudState.hasCompletedOnboarding === false ? (cloudState.onboardingStep || 'step_a') : 'done',
        userType: 'authenticated'
    };
    if (cloudState.exeCloseToTrayUserSet !== true && localState.exeCloseToTrayUserSet !== true) {
        restored.exeCloseToTray = true;
    } else if (localState.exeCloseToTrayUserSet === true && cloudState.exeCloseToTrayUserSet !== true) {
        restored.exeCloseToTray = localState.exeCloseToTray;
        restored.exeCloseToTrayUserSet = true;
    }
    if (Array.isArray(cloudState.courses)) {
        restored.courses = cloudState.courses;
        restored.user.subjects = restored.courses.map(c => c.name).join(', ');
    }
    if (Array.isArray(cloudState.tasks)) {
        restored.tasks = cloudState.tasks;
    }
    if (Array.isArray(cloudState.taskHistory)) {
        restored.taskHistory = cloudState.taskHistory;
    }
    if (Array.isArray(cloudState.habits)) {
        restored.habits = cloudState.habits;
    }
    if (Array.isArray(cloudState.schedules)) {
        restored.schedules = cloudState.schedules;
    }
    if (Array.isArray(cloudState.customReminders)) {
        restored.customReminders = cloudState.customReminders;
    } else if (!isSameAccount) {
        restored.customReminders = [];
    }
    if (cloudState.waterHistoryByDate && typeof cloudState.waterHistoryByDate === 'object') {
        restored.waterHistoryByDate = { ...(isSameAccount ? (localState.waterHistoryByDate || {}) : {}), ...cloudState.waterHistoryByDate };
    }
    if (cloudState.focusLogsByDate && typeof cloudState.focusLogsByDate === 'object') {
        restored.focusLogsByDate = { ...(isSameAccount ? (localState.focusLogsByDate || {}) : {}), ...cloudState.focusLogsByDate };
    }
    if (cloudState.focusSessionsByDate && typeof cloudState.focusSessionsByDate === 'object') {
        restored.focusSessionsByDate = { ...(isSameAccount ? (localState.focusSessionsByDate || {}) : {}), ...cloudState.focusSessionsByDate };
    }
    if (Array.isArray(cloudState.pomodoroSessionLogs)) {
        restored.pomodoroSessionLogs = cloudState.pomodoroSessionLogs;
    }
    if (typeof cloudState.lastWaterDateKey === 'string') {
        restored.lastWaterDateKey = cloudState.lastWaterDateKey;
    }
    if (typeof cloudState.waterIntakeMl === 'number') {
        restored.waterIntakeMl = cloudState.waterIntakeMl;
    } else if (!isSameAccount) {
        restored.waterIntakeMl = 0;
    }
    if (typeof cloudState.dailyWaterGoalMl === 'number') {
        restored.dailyWaterGoalMl = cloudState.dailyWaterGoalMl;
    }
    if (typeof cloudState.glassSizeMl === 'number') {
        restored.glassSizeMl = cloudState.glassSizeMl;
    }
    if (typeof cloudState.focusMinutesLogged === 'number') {
        restored.focusMinutesLogged = cloudState.focusMinutesLogged;
    } else if (!isSameAccount) {
        restored.focusMinutesLogged = 0;
    }

    // Never inherit another user's streak; only merge local streak when re-syncing the exact same account
    const cloudStreak = Number(cloudState.streakCount || 0);
    if (isSameAccount) {
        const localStreak = Number(localState.streakCount || 0);
        const todayStr = new Date().toDateString();
        if (localState.lastCreditedStreakDate === todayStr || cloudState.lastCreditedStreakDate === todayStr) {
            restored.streakCount = Math.max(localStreak, cloudStreak);
            restored.lastCreditedStreakDate = todayStr;
            restored.lastActiveDate = todayStr;
        } else {
            restored.streakCount = Math.max(localStreak, cloudStreak);
            if (cloudState.lastActiveDate) restored.lastActiveDate = cloudState.lastActiveDate;
            if (cloudState.lastCreditedStreakDate) restored.lastCreditedStreakDate = cloudState.lastCreditedStreakDate;
        }
        restored.bestStreak = Math.max(Number(localState.bestStreak || 0), Number(cloudState.bestStreak || 0), restored.streakCount);
    } else {
        restored.streakCount = cloudStreak;
        restored.bestStreak = Math.max(Number(cloudState.bestStreak || 0), cloudStreak);
        restored.previousStreakCount = Number(cloudState.previousStreakCount || 0);
        restored.lastActiveDate = cloudState.lastActiveDate || null;
        restored.lastCreditedStreakDate = cloudState.lastCreditedStreakDate || null;
        restored.streakRestoredThisWeek = Boolean(cloudState.streakRestoredThisWeek);
    }
    restored.waterLogEntries = Array.isArray(cloudState.waterLogEntries)
        ? cloudState.waterLogEntries
        : (isSameAccount && Array.isArray(localState.waterLogEntries) ? localState.waterLogEntries : []);
    restored.tombstones = (cloudState.tombstones && typeof cloudState.tombstones === 'object')
        ? cloudState.tombstones
        : (isSameAccount && localState.tombstones ? localState.tombstones : {});
    if (cloudState.syncMeta && typeof cloudState.syncMeta === 'object') {
        restored.syncMeta = { ...(cloudState.syncMeta) };
    }
    if (typeof cloudState.userPrefsUpdatedAt === 'number') {
        restored.userPrefsUpdatedAt = cloudState.userPrefsUpdatedAt;
    }
    if (cloudState.solidTheme === 'profile' || cloudState._explicitProfileThemeChosen) {
        restored._explicitProfileThemeChosen = true;
    }
    const alertTodayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
    if (cloudState.lastUnmarkedHabit7PmDate === alertTodayKey || localState.lastUnmarkedHabit7PmDate === alertTodayKey) {
        restored.lastUnmarkedHabit7PmDate = alertTodayKey;
    } else if (isSameAccount && localState.lastUnmarkedHabit7PmDate) {
        restored.lastUnmarkedHabit7PmDate = localState.lastUnmarkedHabit7PmDate;
    }
    if (cloudState.lastDueTaskMorningAlertDate === alertTodayKey || localState.lastDueTaskMorningAlertDate === alertTodayKey) {
        restored.lastDueTaskMorningAlertDate = alertTodayKey;
    } else if (isSameAccount && localState.lastDueTaskMorningAlertDate) {
        restored.lastDueTaskMorningAlertDate = localState.lastDueTaskMorningAlertDate;
    }
    if (isSameAccount) {
        const localNotifTs = Number(localState.prefMeta?.notificationsUpdatedAt || 0);
        const cloudNotifTs = Number(cloudState.prefMeta?.notificationsUpdatedAt || 0);
        if (localNotifTs > cloudNotifTs) {
            if (typeof localState.notificationsEnabled === 'boolean') restored.notificationsEnabled = localState.notificationsEnabled;
            if (localState.notificationPreference) restored.notificationPreference = localState.notificationPreference;
            if (typeof localState.soundEnabled === 'boolean') restored.soundEnabled = localState.soundEnabled;
            if (typeof localState.inAppPopupsEnabled === 'boolean') restored.inAppPopupsEnabled = localState.inAppPopupsEnabled;
            if (typeof localState.waterRemindersEnabled === 'boolean') restored.waterRemindersEnabled = localState.waterRemindersEnabled;
            if (typeof localState.showStreak === 'boolean') restored.showStreak = localState.showStreak;
            if (localState.notificationChannels && typeof localState.notificationChannels === 'object') {
                restored.notificationChannels = { ...(restored.notificationChannels || {}), ...localState.notificationChannels };
            }
            restored.prefMeta = { ...(restored.prefMeta || {}), notificationsUpdatedAt: localNotifTs };
        }
        restored.lastWaterReminderAt = Math.max(Number(localState.lastWaterReminderAt || 0), Number(cloudState.lastWaterReminderAt || 0)) || Date.now();
    }

    if (window.FocusPulseSyncEngine) {
        const deviceId = window.FocusPulseSyncEngine.getOrCreateDeviceId();
        window.FocusPulseSyncEngine.ensureWorkspaceSyncSchema(restored, deviceId);
        window.FocusPulseSyncEngine.recomputeHydrationTotals(restored);
    }
    return restored;
}

function getCloudDocTimestamp(cloudDoc) {
    if (!cloudDoc || typeof cloudDoc !== 'object') return 0;
    return Math.max(
        Number(cloudDoc.focuspulse_data?.updatedAt || 0),
        Number(cloudDoc.updatedAt || 0)
    );
}

function getCloudDocServerRev(cloudDoc) {
    if (!cloudDoc || typeof cloudDoc !== 'object') return 0;
    return Math.max(
        Number(cloudDoc.serverRev || 0),
        Number(cloudDoc.focuspulse_data?.syncMeta?.serverRev || 0)
    );
}

function isNewerRemoteDoc(candidateDoc, currentBestDoc) {
    if (!candidateDoc) return false;
    if (!currentBestDoc) return true;
    const revA = getCloudDocServerRev(candidateDoc);
    const revB = getCloudDocServerRev(currentBestDoc);
    if (revA !== revB) return revA > revB;
    return getCloudDocTimestamp(candidateDoc) > getCloudDocTimestamp(currentBestDoc);
}

function buildFreshAchievementsSnapshot(state) {
    try {
        if (typeof window.getZenithDashboardSnapshot === 'function') {
            const zSnap = window.getZenithDashboardSnapshot();
            if (zSnap && zSnap.profile) {
                return {
                    highestLevel: zSnap.profile.topMilestone?.level || 1,
                    highestLevelTitle: zSnap.profile.topMilestone?.name || 'Momentless Personal',
                    unlockedLevels: (zSnap.profile.milestones || []).filter(m => m.earned).map(m => m.level),
                    earnedTagIds: (zSnap.profile.behavioralTags || []).filter(t => t.earned).map(t => t.id),
                    monthlyIdentity: zSnap.monthly?.identity?.shortTitle || '',
                    monthlyScore: Number(zSnap.monthly?.score || 0),
                    syncedAt: Date.now()
                };
            }
        }
    } catch (_) {}
    return state?.achievementsSnapshot || null;
}

// Entrypoint for legacy callers & immediate saves: updates local caches and runs record-level transactional sync.
// Never overwrites Firestore blindly with stale local database snapshots.
window.firebaseSyncToCloud = async (state) => {
    if (!state) return false;
    const uid = (window.currentFirebaseUser && window.currentFirebaseUser.uid) || state.authUid;
    const email = (window.currentFirebaseUser && window.currentFirebaseUser.email) || state.authEmail;

    if (!state.updatedAt) {
        state.updatedAt = Date.now();
    }

    try {
        if (email) {
            fpWriteSealedJson(`focuspulse_account_cache_${email.trim().toLowerCase()}`, state);
        }
        if (uid) {
            fpWriteSealedJson(`focuspulse_account_uid_${uid}`, state);
        }
    } catch (e) {}

    if (!db || (!uid && !email)) return false;
    if (window.appState && window.appState.userType === 'authenticated' && typeof window.performSilentSync === 'function') {
        return await window.performSilentSync(false, { reason: 'firebaseSyncToCloud' });
    }
    return false;
};

window.firebaseUpdateProfileName = async (newName, newSubjects) => {
    const clean = (newName || '').trim();
    const isAuthed = Boolean(window.appState && window.appState.userType === 'authenticated');
    if (clean && clean !== 'Guest' && clean !== 'Student Scholar' && clean !== 'Scholar') {
        try {
            if (!isAuthed) {
                localStorage.setItem('focuspulse_guest_name', clean);
                localStorage.setItem('focuspulse_guest_profile_name', clean);
            } else if (window.appState?.authEmail) {
                localStorage.setItem(`focuspulse_custom_name_${normalizeEmailKey(window.appState.authEmail)}`, clean);
            }
            localStorage.setItem('focuspulse_custom_user', JSON.stringify({
                name: clean,
                subjects: newSubjects || '',
                avatarDataUrl: window.appState?.user?.avatarDataUrl || '',
                isCustomName: true
            }));
        } catch (e) {}
    }
    if (window.appState) {
        window.appState.updatedAt = Date.now();
        window.appState.userPrefsUpdatedAt = window.appState.updatedAt;
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('prefs_update', 'profile', null, { user: window.appState.user });
        }
    }
    if (window.currentFirebaseUser && auth) {
        try {
            await updateProfile(window.currentFirebaseUser, { displayName: clean || newName });
        } catch (e) {}
    }
    await window.firebaseSyncToCloud(window.appState);
};

window.firebaseUpdateProfileAvatar = async (avatarDataUrl) => {
    if (window._fpPendingPaletteExtraction) {
        try {
            await Promise.race([
                window._fpPendingPaletteExtraction,
                new Promise(r => setTimeout(r, 350))
            ]);
        } catch (_) {}
    }
    if (window.appState) {
        window.appState.updatedAt = Date.now();
        window.appState.userPrefsUpdatedAt = window.appState.updatedAt;
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('prefs_update', 'profile', null, {
                user: window.appState.user,
                recentUploadedAvatars: Array.isArray(window.appState.recentUploadedAvatars) ? window.appState.recentUploadedAvatars.slice(0, 6) : []
            });
        }
        if (typeof window.fpRecordAppearancePrefsMutation === 'function') {
            window.fpRecordAppearancePrefsMutation();
        }
    }
    await window.firebaseSyncToCloud(window.appState);
};

// Fetch newest live Firestore document across both users/{uid} and users_by_email/{emailKey}
async function fetchBestRemoteCloudDocDetailed(uid, email) {
    if (!db || (!uid && !email)) return { status: 'error', doc: null };
    const readWithRetry = async (ref) => {
        for (let attempt = 0; attempt < 2; attempt++) {
            try {
                const snap = await Promise.race([
                    getDoc(ref),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('firestore_timeout')), 8000))
                ]);
                return { ok: true, doc: (snap && snap.exists()) ? snap.data() : null };
            } catch (e) {
                if (attempt === 0) await new Promise(r => setTimeout(r, 450));
            }
        }
        return { ok: false, doc: null };
    };
    const reads = [];
    if (uid) reads.push(readWithRetry(doc(db, "users", uid)));
    if (email) reads.push(readWithRetry(doc(db, "users_by_email", normalizeEmailKey(email))));
    if (!reads.length) return { status: 'error', doc: null };
    const results = await Promise.all(reads);
    let bestDoc = null;
    let bestTs = -1;
    let anyFailed = false;
    for (const r of results) {
        if (!r.ok) {
            anyFailed = true;
            continue;
        }
        if (r.doc && isNewerRemoteDoc(r.doc, bestDoc)) {
            bestDoc = r.doc;
        }
    }
    if (bestDoc) {
        window._fpLastCloudFetchStatus = 'found';
        return { status: 'found', doc: bestDoc };
    }
    if (anyFailed) {
        window._fpLastCloudFetchStatus = 'error';
        return { status: 'error', doc: null };
    }
    window._fpLastCloudFetchStatus = 'empty';
    return { status: 'empty', doc: null };
}

async function fetchBestRemoteCloudDoc(uid, email) {
    const res = await fetchBestRemoteCloudDocDetailed(uid, email);
    return res.doc;
}

// Fetch cloud or cached account state by UID and Email (distinguishes remote error vs true empty)
async function fetchAccountCloudDataDetailed(uid, email) {
    const remoteRes = await fetchBestRemoteCloudDocDetailed(uid, email);
    let cloudData = remoteRes.doc;
    let status = remoteRes.status;
    if (!cloudData) {
        try {
            if (email) {
                const parsed = fpReadSealedJson(`focuspulse_account_cache_${email.trim().toLowerCase()}`, null);
                if (parsed) {
                    cloudData = {
                        focuspulse_data: parsed,
                        customName: parsed.user?.name || '',
                        avatarDataUrl: parsed.user?.avatarDataUrl || '',
                        hasCompletedOnboarding: parsed.hasCompletedOnboarding !== false,
                        updatedAt: parsed.updatedAt || 0
                    };
                }
            }
            if (!cloudData && uid) {
                const parsed = fpReadSealedJson(`focuspulse_account_uid_${uid}`, null);
                if (parsed) {
                    cloudData = {
                        focuspulse_data: parsed,
                        customName: parsed.user?.name || '',
                        avatarDataUrl: parsed.user?.avatarDataUrl || '',
                        hasCompletedOnboarding: parsed.hasCompletedOnboarding !== false,
                        updatedAt: parsed.updatedAt || 0
                    };
                }
            }
            if (cloudData) {
                status = (remoteRes.status === 'error') ? 'cached_offline' : 'cached';
            }
        } catch (e) {}
    }
    return { status, remoteStatus: remoteRes.status, doc: cloudData };
}

async function fetchAccountCloudData(uid, email) {
    const detailed = await fetchAccountCloudDataDetailed(uid, email);
    return detailed.doc;
}

let activeSessionApplyKey = null;
let activeSessionApplyPromise = null;

window.snapshotLastAccountSummary = function(stateObj = window.appState, methodOverride = null) {
    if (!stateObj) return;
    try {
        const tasks = Array.isArray(stateObj.tasks) ? stateObj.tasks : [];
        const histTasks = Array.isArray(stateObj.taskHistory) ? stateObj.taskHistory : [];
        const taskMap = new Map();
        [...tasks, ...histTasks].forEach(t => { if (t && t.id) taskMap.set(t.id, t); });
        const allTasks = Array.from(taskMap.values());
        const tasksDone = allTasks.filter(t => t.completed).length;
        const habitsCount = Array.isArray(stateObj.habits) ? stateObj.habits.length : 0;
        const streakCount = Number(stateObj.streakCount || 0);
        const bestStreak = Math.max(Number(stateObj.bestStreak || 0), streakCount);
        const focusMins = Number(stateObj.focusMinutesLogged || 0);
        const waterMl = Number(stateObj.waterIntakeMl || 0);

        const userType = stateObj.userType || (stateObj.authEmail ? 'authenticated' : 'guest');
        const loginMethod = methodOverride || stateObj.lastLoginMethod || (userType === 'guest' ? 'guest' : 'email');

        fpWriteSealedJson('focuspulse_last_logged_in_account', {
            email: (stateObj.authEmail || '').trim(),
            name: (stateObj.user?.name || '').trim(),
            avatarDataUrl: stateObj.user?.avatarDataUrl || '',
            userType,
            hasCompletedOnboarding: Boolean(stateObj.hasCompletedOnboarding),
            lastLoginMethod: loginMethod,
            stats: {
                streakCount,
                bestStreak,
                tasksDone,
                totalTasks: allTasks.length,
                habitsCount,
                focusMins,
                waterMl
            },
            updatedAt: Date.now()
        });
    } catch (e) {}
};

// Unified handler when any user (Firebase Auth or Device Google/Email Account) authenticates
async function applyAuthenticatedUserSession(userObj, intentMeta = null) {
    if (!userObj) return;
    const uid = userObj.uid || ('user_' + normalizeEmailKey(userObj.email || 'local'));
    const applyKey = `${uid}__${Boolean(intentMeta && intentMeta.isNewGoogleAccount)}`;
    if (activeSessionApplyPromise && activeSessionApplyKey === uid) {
        return activeSessionApplyPromise;
    }
    if (
        window._lastAppliedSessionKey === applyKey &&
        window._lastAppliedSessionAt &&
        (Date.now() - window._lastAppliedSessionAt) < 4000
    ) {
        return;
    }
    activeSessionApplyKey = uid;
    activeSessionApplyPromise = (async () => {
    const email = (userObj.email || '').trim();
    const isNewSignup = Boolean(intentMeta && intentMeta.mode === 'signup');
    const isNewGoogleAccount = Boolean(intentMeta && intentMeta.isNewGoogleAccount);
    const signupProvidedName = (intentMeta && intentMeta.name) ? intentMeta.name.trim() : '';

    const prevEmail = (window.appState?.authEmail || '').trim().toLowerCase();
    const prevUid = (window.appState?.authUid || '').trim();
    const incomingEmailLower = email.toLowerCase();
    const isSameAccount = Boolean(
        window.appState?.userType === 'authenticated' &&
        ((prevEmail && incomingEmailLower && prevEmail === incomingEmailLower) || (prevUid && prevUid === uid))
    );
    const wasGuestWithData = !isSameAccount && Boolean(intentMeta && intentMeta.preserveGuestWorkspace);

    // Persist any previous authenticated user's state & clear workspace before loading another/new account
    if (!isSameAccount) {
        cacheCurrentAuthenticatedAccount(window.appState);
        if (!wasGuestWithData) {
            resetWorkspaceForAccountSwitch(window.appState);
        }
    }

    window.appState.userType = 'authenticated';
    window.appState.authUid = uid;
    window.appState.authEmail = email;

    const cloudDetailed = await fetchAccountCloudDataDetailed(uid, email);
    const cloudDoc = cloudDetailed.doc;
    const cloudFetchFailed = (cloudDetailed.remoteStatus === 'error');
    const isGoogleAuthUser = Boolean(
        (Array.isArray(userObj.providerData) && userObj.providerData.some(p => p && p.providerId === 'google.com')) ||
        (intentMeta && intentMeta.loginMethod === 'google')
    );
    const legacyPlaceholders = ['Guest', 'Student Scholar', 'Guest Scholar', 'Scholar', 'Google Scholar', 'Friend'];

    // Check whether this device actually has queued offline pendingOps (never promote stale cache solely by clock!)
    const eng = window.FocusPulseSyncEngine;
    const pendingDeviceOps = (eng && typeof eng.readDeviceSyncState === 'function')
        ? (eng.readDeviceSyncState(uid, email).pendingOps || [])
        : [];
    let cachedStateForOfflineOps = null;
    if (pendingDeviceOps.length > 0) {
        try {
            const parsedEmailCache = email ? fpReadSealedJson(`focuspulse_account_cache_${email.trim().toLowerCase()}`, null) : null;
            const parsedUidCache = uid ? fpReadSealedJson(`focuspulse_account_uid_${uid}`, null) : null;
            const parsedCache = parsedEmailCache || parsedUidCache;
            if (parsedCache && typeof parsedCache === 'object') {
                cachedStateForOfflineOps = parsedCache;
            }
        } catch (e) {}
    }

    let shouldRunTransactionalReconcile = false;
    if (cloudDoc && cloudDoc.focuspulse_data) {
        // Returning User Login: restore authoritative remote cloud state first, then merge any true pendingOps safely
        const cloudState = cloudDoc.focuspulse_data;
        if (isNewSignup && wasGuestWithData) {
            window.appState = mergeGuestAndCloudState(window.appState, cloudState);
            if (typeof window.fpEnqueueSyncOp === 'function') {
                window.fpEnqueueSyncOp({ kind: 'full_snapshot_dirty', payload: { snapshot: window.appState } });
            }
            shouldRunTransactionalReconcile = true;
        } else {
            window.appState = restoreAccountCloudState(window.appState, cloudState, isSameAccount);
        }

        if (pendingDeviceOps.length > 0 && cachedStateForOfflineOps && eng) {
            const mergePreview = eng.mergeWorkspaceInTransaction(cloudDoc, cachedStateForOfflineOps, pendingDeviceOps, eng.getOrCreateDeviceId());
            if (mergePreview && mergePreview.mergedState) {
                window.appState = restoreAccountCloudState(window.appState, mergePreview.mergedState, true);
            }
            shouldRunTransactionalReconcile = true;
        }

        // Preserve explicit custom name; strip legacy placeholders; use Google displayName (gname) for Google accounts
        const rawCloudName = (cloudDoc.customName || cloudDoc.focuspulse_data?.user?.name || '').trim();
        const existingCustomName = legacyPlaceholders.includes(rawCloudName) ? '' : rawCloudName;
        const gName = (userObj.displayName || '').trim();
        if (existingCustomName) {
            window.appState.user.name = existingCustomName;
            window.appState.user.isCustomName = Boolean(cloudDoc.focuspulse_data?.user?.isCustomName);
        } else if (isGoogleAuthUser && gName) {
            window.appState.user.name = gName;
            window.appState.user.isCustomName = false;
        } else {
            window.appState.user.name = '';
            window.appState.user.isCustomName = false;
        }

        if (cloudDoc.avatarDataUrl || userObj.photoURL) {
            window.appState.user.avatarDataUrl = cloudDoc.avatarDataUrl || userObj.photoURL || '';
        }
        window._fpBlockCloudOverwriteUntilSynced = false;
        window._fpVerifiedEmptyCloudAccount = false;
    } else if (cloudFetchFailed && cachedStateForOfflineOps) {
        // Cloud temporarily unreachable: restore local cached state safely and retain pendingOps for retry
        window.appState = restoreAccountCloudState(window.appState, cachedStateForOfflineOps, true);
        window.appState.userType = 'authenticated';
        window.appState.authUid = uid;
        window.appState.authEmail = email;
        window._fpBlockCloudOverwriteUntilSynced = true;
        window._fpVerifiedEmptyCloudAccount = false;
        shouldRunTransactionalReconcile = true;
    } else {
        // Empty / New account OR transient remote read failure
        const gName = (userObj.displayName || '').trim();
        if (signupProvidedName) {
            window.appState.user.name = signupProvidedName;
            window.appState.user.isCustomName = true;
        } else if (isGoogleAuthUser && gName) {
            window.appState.user.name = gName;
            window.appState.user.isCustomName = false;
        } else {
            window.appState.user.name = '';
            window.appState.user.isCustomName = false;
        }

        if (userObj.photoURL) {
            window.appState.user.avatarDataUrl = userObj.photoURL;
        }

        if (cloudFetchFailed && !isNewGoogleAccount && !isNewSignup) {
            // Do NOT send returning user back to onboarding or wipe Firestore if network failed
            window._fpBlockCloudOverwriteUntilSynced = true;
            window._fpVerifiedEmptyCloudAccount = false;
            window.appState.hasCompletedOnboarding = true;
            window.appState.onboardingStep = 'done';
        } else {
            window._fpBlockCloudOverwriteUntilSynced = cloudFetchFailed;
            window._fpVerifiedEmptyCloudAccount = (cloudDetailed.remoteStatus === 'empty');
            if (isNewGoogleAccount) {
                window.appState.hasCompletedOnboarding = false;
                window.appState.onboardingStep = 'welcome';
            } else {
                window.appState.hasCompletedOnboarding = true;
                window.appState.onboardingStep = 'done';
            }
        }
    }

    if (window.appState.user?.avatarDataUrl && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        const avSig = typeof window.fpGetAvatarPaletteSig === 'function' ? window.fpGetAvatarPaletteSig(window.appState.user.avatarDataUrl) : '';
        const palMatches = Boolean(window.appState.profileThemePalette && (!avSig || window.appState.profileThemePalette.sourceAvatarSig === avSig));
        if (!palMatches) {
            window.analyzeAvatarPaletteFromUrl(window.appState.user.avatarDataUrl, window.appState.solidTheme === 'profile');
        }
    }

    // Save account to device list
    if (email) {
        saveDeviceGoogleAccountEntry({
            uid,
            email,
            name: window.appState.user.name,
            photoURL: window.appState.user.avatarDataUrl || userObj.photoURL || ''
        });
        localStorage.setItem(`focuspulse_custom_name_${normalizeEmailKey(email)}`, window.appState.user.name);
    }

    // Section 6: Automatic Profile Navigation & Session Persistence
    localStorage.setItem('focuspulse_has_authed_account', 'true');
    localStorage.setItem('focuspulse_auth_uid', uid);
    localStorage.setItem('focuspulse_auth_email', email);
    localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));
    const hasGoogleProvider = Array.isArray(userObj.providerData) && userObj.providerData.some(p => p && p.providerId === 'google.com');
    const hasPasswordProvider = Array.isArray(userObj.providerData) && userObj.providerData.some(p => p && p.providerId === 'password');
    const detectedMethod = hasGoogleProvider
        ? 'google'
        : ((intentMeta && intentMeta.loginMethod)
            ? intentMeta.loginMethod
            : (hasPasswordProvider ? 'email' : (window.appState.lastLoginMethod || 'email')));
    window.appState.lastLoginMethod = detectedMethod;
    window.snapshotLastAccountSummary(window.appState, detectedMethod);

    const authSection = document.getElementById('auth-section-view');
    const profileSection = document.getElementById('profile-section-view');
    if (authSection) authSection.classList.add('hidden');
    if (profileSection) profileSection.classList.remove('hidden');

    if (typeof applyLiquidGlass === 'function') applyLiquidGlass(window.appState.liquidEffect === true, true);
    if (typeof applyThemeVariables === 'function') applyThemeVariables();
    if (window.appState?.user?.avatarDataUrl && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        const avSig = typeof window.fpGetAvatarPaletteSig === 'function' ? window.fpGetAvatarPaletteSig(window.appState.user.avatarDataUrl) : '';
        const palMatches = Boolean(window.appState.profileThemePalette && (!avSig || window.appState.profileThemePalette.sourceAvatarSig === avSig));
        if (!palMatches) {
            window.analyzeAvatarPaletteFromUrl(window.appState.user.avatarDataUrl, window.appState.solidTheme === 'profile');
        }
    }

    const canImmediatePush = !cloudFetchFailed && (!cloudDoc || Boolean(wasGuestWithData) || Boolean(shouldRunTransactionalReconcile));
    const shouldPreserveTs = cloudFetchFailed || Boolean(!shouldRunTransactionalReconcile && cloudDoc && cloudDoc.focuspulse_data && !isNewSignup && !wasGuestWithData);
    saveState(canImmediatePush, shouldPreserveTs);
    if (typeof window.updateSyncStatusIndicator === 'function') {
        window.updateSyncStatusIndicator();
    }
    if (cloudFetchFailed && !cloudDoc) {
        setTimeout(() => {
            if (typeof window.performSilentSync === 'function') {
                window.performSilentSync().catch(() => {});
            }
        }, 1800);
    }
    if (cloudDoc && cloudDoc.focuspulse_data) {
        window._fpLastSyncedCloudAt = Math.max(Number(window._fpLastSyncedCloudAt || 0), getCloudDocTimestamp(cloudDoc));
    }
    setupRealtimeCloudListener(uid, email);

    if (isNewGoogleAccount) {
        if (typeof closeAccountModal === 'function') closeAccountModal();
        if (typeof window.openOnboardingWizard === 'function') {
            window.openOnboardingWizard('step_a', false);
        } else if (typeof openOnboardingAuthScreen === 'function') {
            openOnboardingAuthScreen('welcome');
        }
        if (typeof window.updateUI === 'function') window.updateUI();
        return;
    }

    if (typeof closeOnboardingShell === 'function') closeOnboardingShell();
    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof window.updateUI === 'function') window.updateUI();

    // Automatically redirect directly without bouncing through intermediate views
    if (typeof window.handlePostAuthRouting === 'function') {
        window.handlePostAuthRouting(userObj, isNewSignup && !window.appState.hasCompletedOnboarding);
    } else if (typeof switchAppView === 'function') {
        switchAppView('home', false);
    }

    window._lastAppliedSessionKey = applyKey;
    window._lastAppliedSessionAt = Date.now();
    showNotification(
        `Welcome, ${window.appState.user.name}! 👋`,
        "Signed in successfully. Your profile and cloud workspace are active.",
        "success"
    );
    })().finally(() => {
        activeSessionApplyPromise = null;
    });
    return activeSessionApplyPromise;
}

if (auth) {
    getRedirectResult(auth).then(async (result) => {
        if (result && result.user) {
            await finishGoogleSignInResult(result);
        }
    }).catch(err => {
        console.warn("getRedirectResult warning:", err);
        if (err && err.code && err.code !== 'auth/null-user') {
            showError(err.message || "Could not complete Google redirect sign-in.");
        }
    });

    onAuthStateChanged(auth, async (user) => {
        window.currentFirebaseUser = user;
        const authSection = document.getElementById('auth-section-view');
        const profileSection = document.getElementById('profile-section-view');

        if (user) {
            // Avoid racing explicit Google/Email auth flows or auto-restoring immediately after explicit logout
            let explicitlyLoggedOut = false;
            try { explicitlyLoggedOut = localStorage.getItem('focuspulse_explicitly_logged_out') === 'true'; } catch (e) {}
            if (window._fpGoogleFlowActive || window._fpEmailAuthFlowActive || explicitlyLoggedOut) {
                return;
            }
            const curEmail = (window.appState?.authEmail || '').trim().toLowerCase();
            const userEmail = (user.email || '').trim().toLowerCase();
            if (window.appState?.userType === 'authenticated' && curEmail && curEmail === userEmail) {
                // Already hydrated on boot for this account: now Firebase Auth token is ready, attach live sync & pull latest edits
                setupRealtimeCloudListener(user.uid, user.email);
                if (typeof window.triggerBootCloudSync === 'function') {
                    window.triggerBootCloudSync('auth_ready');
                }
                return;
            }
            const intent = pendingAuthIntent;
            pendingAuthIntent = null;
            await applyAuthenticatedUserSession(user, intent);
        } else if (window.appState && window.appState.userType !== 'authenticated') {
            if (authSection) authSection.classList.remove('hidden');
            if (profileSection) profileSection.classList.add('hidden');
            if (typeof window.updateOnboardingAccountStatusUI === 'function') {
                window.updateOnboardingAccountStatusUI();
            }
        }
    });
}

async function finishGoogleSignInResult(result) {
    if (!result || !result.user) return false;
    const user = result.user;
    try { localStorage.removeItem('focuspulse_explicitly_logged_out'); } catch (e) {}
    const isGuestLinkAttempt = Boolean(window._fpGuestLinkIntent);
    const addInfo = (typeof getAdditionalUserInfo === 'function') ? getAdditionalUserInfo(result) : null;
    let isNewAccount = addInfo ? Boolean(addInfo.isNewUser) : false;
    const existingCloudDetailed = await fetchAccountCloudDataDetailed(user.uid, user.email);
    const existingCloud = existingCloudDetailed.doc;
    const hasExistingData = Boolean(existingCloud && existingCloud.focuspulse_data && Object.keys(existingCloud.focuspulse_data).length > 0);
    if (!hasExistingData && !findRegisteredAccount(user.email) && existingCloudDetailed.remoteStatus === 'empty') {
        isNewAccount = true;
    }

    if (isGuestLinkAttempt && !isNewAccount) {
        try { if (auth) await signOut(auth); } catch (e) {}
        window.currentFirebaseUser = null;
        showError("This email is already linked with another Account.");
        return false;
    }

    if (isNewAccount) {
        window._fpGuestLinkIntent = false;
        saveRegisteredAccount(user.displayName || '', user.email, 'google_oauth_user');
        await applyAuthenticatedUserSession(user, {
            mode: 'signup',
            isNewGoogleAccount: true,
            preserveGuestWorkspace: isGuestLinkAttempt,
            loginMethod: 'google',
            name: user.displayName || ''
        });
        if (typeof showNotification === 'function') showNotification(user.displayName ? `Welcome, ${user.displayName}! 👋` : "Welcome aboard! 👋", "Let's personalize your name, theme, tasks, habits & preferences.", "success");
        return true;
    }

    window._fpGuestLinkIntent = false;
    await applyAuthenticatedUserSession(user, { mode: 'signin', loginMethod: 'google' });
    if (typeof closeOnboardingShell === 'function') closeOnboardingShell();
    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof switchAppView === 'function') switchAppView('home', false);
    const signedName = window.appState?.user?.name || user.displayName || '';
    if (typeof showNotification === 'function') showNotification(`Signed in with Google 👋`, signedName ? `Welcome back, ${signedName}!` : `Welcome back!`, "success");
    return true;
}

let googleAuthInFlight = false;
window.prepareExternalGoogleAuthLink = async () => {
    const invokeFn = window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke;
    const isAndroid = Boolean(window.AndroidBridge?.isAndroidNative?.());
    try {
        // Prefer local loopback OAuth server so external mobile Chrome NEVER hangs on unhosted domain
        if (invokeFn) {
            const started = await invokeFn('start_google_oauth', {
                firebaseConfigJson: JSON.stringify(firebaseConfig),
                openInBrowser: false,
                openInAppWindow: false,
                platform: isAndroid ? 'android' : 'desktop',
                themeJson: typeof window.getFocusPulseOAuthThemeJson === 'function' ? window.getFocusPulseOAuthThemeJson() : null
            });
            if (started?.authUrl) {
                if (isAndroid) {
                    window.__fpOnAndroidAuthDeepLink = async (payload) => {
                        if (!payload) return;
                        if (payload.state && payload.state !== started.state) return;
                        window.__fpOnAndroidAuthDeepLink = null;
                        if (payload.cancelled || payload.deepLinkStatus === 'cancelled') {
                            if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
                            return;
                        }
                        if (payload.idToken || payload.accessToken) {
                            window._fpGoogleFlowActive = true;
                            try {
                                const res = await signInWithCredential(auth, GoogleAuthProvider.credential(payload.idToken || null, payload.accessToken || null));
                                if (typeof window.closeGoogleExternalAuthModal === 'function') window.closeGoogleExternalAuthModal();
                                await finishGoogleSignInResult(res);
                            } finally {
                                window._fpGoogleFlowActive = false;
                            }
                        }
                    };
                }
                invokeFn('wait_google_oauth_result', { state: started.state }).then(async (cb) => {
                    if (cb?.ok && (cb.idToken || cb.accessToken)) {
                        window._fpGoogleFlowActive = true;
                        try {
                            const res = await signInWithCredential(auth, GoogleAuthProvider.credential(cb.idToken || null, cb.accessToken || null));
                            if (typeof window.closeGoogleExternalAuthModal === 'function') window.closeGoogleExternalAuthModal();
                            await finishGoogleSignInResult(res);
                        } finally {
                            window._fpGoogleFlowActive = false;
                        }
                    } else if (cb?.cancelled) {
                        if (typeof showNotification === 'function') showNotification("Google Sign-In", "Google Sign-In was cancelled.", "info");
                    }
                }).catch(() => {});
                return started.authUrl;
            }
        }
    } catch (e) {}
    return '';
};

window.firebaseLoginGoogle = async () => {
    if (googleAuthInFlight) {
        if (typeof showNotification === 'function') showNotification("Google Sign-In", "Authentication already in progress.", "info");
        return false;
    }
    ['ob-auth-error-banner', 'auth-error-msg'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) { el.classList.add('hidden'); el.innerText = ''; el.removeAttribute('data-fp-google-cancel'); }
    });
    if (!auth) { showError("Firebase Authentication is not available. Please check network connection."); return false; }

    googleAuthInFlight = true;
    window._fpGoogleFlowActive = true;
    try {
        if (typeof window.fpRunGoogleAuthFlow === 'function') {
            return await window.fpRunGoogleAuthFlow({ auth, firebaseConfig, googleProvider, GoogleAuthProvider, signInWithPopup, signInWithRedirect, signInWithCredential, finishGoogleSignInResult, showError });
        }
        const provider = googleProvider || new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: 'select_account' });
        return await finishGoogleSignInResult(await signInWithPopup(auth, provider));
    } finally {
        window._fpGoogleFlowActive = false;
        googleAuthInFlight = false;
    }
};

window.firebaseLoginEmail = async (emailArg, passArg, fromOnboarding = false) => {
    const email = (emailArg !== undefined ? emailArg : (document.getElementById('ob-signin-email')?.value || document.getElementById('auth-email-input')?.value || '')).trim();
    const pass = passArg !== undefined ? passArg : (document.getElementById('ob-signin-password')?.value || document.getElementById('auth-password-input')?.value || '');
    if (!email || !pass) {
        showError("Please enter both your email address and password.");
        return false;
    }

    const normEmail = email.toLowerCase();
    let authUserObj = null;

    if (typeof window.setOnboardingAuthLoading === 'function') {
        window.setOnboardingAuthLoading(true, 'Verifying credentials & restoring data...');
    }

    // 1. Check persistent Registered Accounts registry first
    const existingAcc = findRegisteredAccount(normEmail);

    // 2. Try Firebase Auth if configured
    window._fpEmailAuthFlowActive = true;
    try {
        if (auth) {
            try {
                const cred = await signInWithEmailAndPassword(auth, normEmail, pass);
                if (cred && cred.user) {
                    authUserObj = cred.user;
                    window.currentFirebaseUser = cred.user;
                }
            } catch (e) {
                const code = String(e?.code || '').toLowerCase();
                const isExplicitAuthRejection =
                    code.includes('wrong-password') ||
                    code.includes('invalid-credential') ||
                    code.includes('user-not-found') ||
                    code.includes('invalid-email') ||
                    code.includes('user-disabled') ||
                    code.includes('too-many-requests');
                if (isExplicitAuthRejection) {
                    if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
                    if (code.includes('too-many-requests')) {
                        showError("Too many failed login attempts. Please wait a moment and try again.");
                    } else if (code.includes('user-disabled')) {
                        showError("This account has been disabled.");
                    } else {
                        showError("Invalid credential, check your email and password again.");
                    }
                    return false;
                }
                // Offline / network error fallback: verify against local salted SHA-256 hash
                if (!existingAcc) {
                    if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
                    showError("No user found with this email. Please check your email or create an account.");
                    return false;
                } else if (!fpVerifyPasswordHash(pass, existingAcc)) {
                    if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
                    showError("Invalid credential, check your email and password again.");
                    return false;
                }
            }
        } else {
            // Firebase Auth not initialized: strictly check local accounts registry via salted hash
            if (!existingAcc) {
                if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
                showError("No user found with this email. Please check your email or create an account.");
                return false;
            }
            if (!fpVerifyPasswordHash(pass, existingAcc)) {
                if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
                showError("Invalid credential, check your email and password again.");
                return false;
            }
        }
    } finally {
        window._fpEmailAuthFlowActive = false;
    }

    if (!authUserObj && !existingAcc) {
        if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
        showError("No user found with this email. Please check your email or create an account.");
        return false;
    }

    if (!authUserObj && existingAcc && !fpVerifyPasswordHash(pass, existingAcc)) {
        if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
        showError("Invalid credential, check your email and password again.");
        return false;
    }

    // 3. CREDENTIALS ARE 100% CORRECT & VERIFIED!
    const effectiveUid = (authUserObj && authUserObj.uid) ? authUserObj.uid : ('user_' + normalizeEmailKey(normEmail));
    const effectiveName = (authUserObj && authUserObj.displayName) ? authUserObj.displayName : (existingAcc?.name || normEmail.split('@')[0]);

    const prevEmail = (window.appState?.authEmail || '').trim().toLowerCase();
    const isSameAccount = Boolean(window.appState?.userType === 'authenticated' && prevEmail && prevEmail === normEmail);
    if (!isSameAccount) {
        cacheCurrentAuthenticatedAccount(window.appState);
        resetWorkspaceForAccountSwitch(window.appState);
    }

    // Keep registry updated
    saveRegisteredAccount(effectiveName, normEmail, pass);

    // Set authenticated session in appState (preserve onboarding requirement if new / deleted account)
    window.appState.userType = 'authenticated';
    window.appState.authUid = effectiveUid;
    window.appState.authEmail = normEmail;
    window.appState.lastLoginMethod = 'email';
    window.appState.hasCompletedOnboarding = false;
    window.appState.onboardingStep = 'step_a';
    try { localStorage.removeItem('focuspulse_explicitly_logged_out'); } catch (e) {}

    // Set persistent session in localStorage
    localStorage.setItem('focuspulse_has_authed_account', 'true');
    localStorage.setItem('focuspulse_auth_uid', effectiveUid);
    localStorage.setItem('focuspulse_auth_email', normEmail);

    // 4. RESTORE USER'S DATA AUTHORITATIVELY FROM CLOUD & CACHE (newest timestamp wins, isolated per account)
    let hasCompletedWorkspace = false;
    let cachedState = null;
    let cachedUpdatedAt = 0;
    try {
        const parsed = fpReadSealedJson(`focuspulse_account_cache_${normEmail}`, null) || (effectiveUid ? fpReadSealedJson(`focuspulse_account_uid_${effectiveUid}`, null) : null);
        if (parsed && typeof parsed === 'object') {
            cachedState = parsed;
            cachedUpdatedAt = Number(parsed.updatedAt || 0);
        }
    } catch(e) {}

    // Fetch live remote state across both users/{uid} and users_by_email/{emailKey}
    let remoteRes = { status: 'error', doc: null };
    let remoteDoc = null;
    let remoteUpdatedAt = 0;
    try {
        remoteRes = await fetchBestRemoteCloudDocDetailed(effectiveUid, normEmail);
        remoteDoc = remoteRes.doc;
        if (remoteDoc && remoteDoc.focuspulse_data) {
            remoteUpdatedAt = getCloudDocTimestamp(remoteDoc);
        }
    } catch(e) {}

    let shouldPushLocalUp = false;
    if (remoteDoc && remoteDoc.focuspulse_data && (!cachedState || remoteUpdatedAt >= cachedUpdatedAt)) {
        const cd = remoteDoc.focuspulse_data;
        hasCompletedWorkspace = Boolean(
            remoteDoc.hasCompletedOnboarding ||
            cd.hasCompletedOnboarding ||
            (Array.isArray(cd.tasks) && cd.tasks.length > 0) ||
            (Array.isArray(cd.habits) && cd.habits.length > 0) ||
            Number(cd.streakCount || 0) > 0
        );
        window.appState = restoreAccountCloudState(window.appState, cd, false);
        window.appState.updatedAt = remoteUpdatedAt || cd.updatedAt || Date.now();
        window._fpLastSyncedCloudAt = Number(window.appState.updatedAt || 0);
        window._fpBlockCloudOverwriteUntilSynced = false;
        window._fpVerifiedEmptyCloudAccount = false;
    } else if (cachedState) {
        hasCompletedWorkspace = Boolean(
            cachedState.hasCompletedOnboarding ||
            (Array.isArray(cachedState.tasks) && cachedState.tasks.length > 0) ||
            (Array.isArray(cachedState.habits) && cachedState.habits.length > 0) ||
            Number(cachedState.streakCount || 0) > 0
        );
        window.appState = restoreAccountCloudState(window.appState, cachedState, false);
        window.appState.updatedAt = cachedUpdatedAt || window.appState.updatedAt || Date.now();
        window._fpBlockCloudOverwriteUntilSynced = (remoteRes.status === 'error');
        if (remoteRes.status !== 'error' && (!remoteDoc || cachedUpdatedAt > remoteUpdatedAt)) {
            shouldPushLocalUp = true;
        }
    } else if (remoteRes.status === 'error') {
        // Never overwrite Firestore when initial fetch failed on a fresh login without cache
        window._fpBlockCloudOverwriteUntilSynced = true;
        window._fpVerifiedEmptyCloudAccount = false;
        hasCompletedWorkspace = true;
        setTimeout(() => {
            if (typeof window.performSilentSync === 'function') {
                window.performSilentSync().catch(() => {});
            }
        }, 1800);
    } else {
        window._fpBlockCloudOverwriteUntilSynced = false;
        window._fpVerifiedEmptyCloudAccount = (remoteRes.status === 'empty');
    }

    if (!hasCompletedWorkspace) {
        window.appState.hasCompletedOnboarding = false;
        window.appState.onboardingStep = 'step_a';
    } else {
        window.appState.hasCompletedOnboarding = true;
        window.appState.onboardingStep = 'done';
    }

    // Preserve restored custom profile name; only fall back to effectiveName if still empty/placeholder
    const curLoadedName = (window.appState.user?.name || '').trim();
    const isPlaceholderName = !curLoadedName || ['Scholar', 'Student Scholar', 'Guest', 'Guest Scholar', 'Friend'].includes(curLoadedName);
    if (isPlaceholderName && effectiveName) {
        window.appState.user.name = effectiveName;
        window.appState.user.isCustomName = true;
    }
    if (window.appState.user?.name && !['Scholar', 'Student Scholar', 'Guest', 'Guest Scholar'].includes(window.appState.user.name.trim())) {
        localStorage.setItem(`focuspulse_custom_name_${normalizeEmailKey(normEmail)}`, window.appState.user.name.trim());
    }
    localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));

    // Apply restored user theme, glass, greeting & UI without overwriting cloud timestamp
    if (typeof applyLiquidGlass === 'function') applyLiquidGlass(window.appState.liquidEffect === true, true);
    if (typeof applyThemeVariables === 'function') applyThemeVariables();
    if (window.appState?.user?.avatarDataUrl && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        const avSig = typeof window.fpGetAvatarPaletteSig === 'function' ? window.fpGetAvatarPaletteSig(window.appState.user.avatarDataUrl) : '';
        const palMatches = Boolean(window.appState.profileThemePalette && (!avSig || window.appState.profileThemePalette.sourceAvatarSig === avSig));
        if (!palMatches) {
            window.analyzeAvatarPaletteFromUrl(window.appState.user.avatarDataUrl, window.appState.solidTheme === 'profile');
        }
    }

    window.appState.lastLoginMethod = 'email';
    window.snapshotLastAccountSummary(window.appState, 'email');
    saveState(false, true);
    if (shouldPushLocalUp) {
        window.firebaseSyncToCloud(window.appState).catch(() => {});
    }
    setupRealtimeCloudListener(effectiveUid, normEmail);
    if (typeof window.updateReturningUserHomeGreeting === 'function') window.updateReturningUserHomeGreeting();

    if (typeof window.setOnboardingAuthLoading === 'function') {
        window.setOnboardingAuthLoading(false);
    }

    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();

    if (!window.appState.hasCompletedOnboarding) {
        if (typeof window.openOnboardingWizard === 'function') {
            window.openOnboardingWizard('step_a', false);
        }
        showNotification("Welcome to FocusPulse! 🎉", `Let's set up your name, theme, tasks, habits & preferences.`, "success");
        return true;
    }

    // 5. UNLOCK DASHBOARD AND RENDER PERSONALIZED DATA
    if (typeof closeOnboardingShell === 'function') closeOnboardingShell();
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof switchAppView === 'function') switchAppView('home', false);

    showNotification("Welcome Back! 👋", `Signed in as ${window.appState.user.name || normEmail}. All data restored.`, "success");
    return true;
};

window.firebaseSignupEmail = async (nameArg, emailArg, passArg, fromOnboarding = false) => {
    const name = (nameArg !== undefined ? String(nameArg) : '').trim();
    const email = (emailArg !== undefined ? emailArg : (document.getElementById('auth-email-input')?.value || '')).trim();
    const pass = passArg !== undefined ? passArg : (document.getElementById('auth-password-input')?.value || '');

    if (!name) {
        showError("Please enter your name.");
        return false;
    }
    if (!email || !pass) {
        showError("Please enter your email address and a password.");
        return false;
    }
    if (pass.length < 6) {
        showError("Password must be at least 6 characters long.");
        return false;
    }

    const normEmail = email.toLowerCase();
    const isGuestLinkAttempt = Boolean(window._fpGuestLinkIntent || (window.appState && window.appState.userType === 'guest' && !window.appState.authEmail));

    // Immediate button loading feedback on first click
    if (typeof window.setOnboardingAuthLoading === 'function') {
        window.setOnboardingAuthLoading(true, 'Setting up your space...');
    }

    // Strict Account Registry + Cloud check: reject duplicate existing accounts
    const existingAcc = findRegisteredAccount(normEmail);
    let hasExistingCloudAcc = false;
    if (!existingAcc) {
        try {
            const cloudCheck = await fetchAccountCloudData(null, normEmail);
            if (cloudCheck && cloudCheck.focuspulse_data && Object.keys(cloudCheck.focuspulse_data).length > 0) {
                hasExistingCloudAcc = true;
            }
        } catch (e) {}
    }

    if (existingAcc || hasExistingCloudAcc) {
        if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
        if (isGuestLinkAttempt) {
            showError("This email is already linked with another Account.");
        } else {
            showError("An account with this email already exists. Please sign in instead.");
        }
        return false;
    }

    let createdFirebaseUser = null;
    if (auth) {
        window._fpEmailAuthFlowActive = true;
        try {
            const cred = await createUserWithEmailAndPassword(auth, normEmail, pass);
            if (cred && cred.user) {
                createdFirebaseUser = cred.user;
                window.currentFirebaseUser = cred.user;
                if (name) {
                    try { await updateProfile(cred.user, { displayName: name }); } catch (e) {}
                }
            }
        } catch (e) {
            const code = e?.code || '';
            if (code.includes('email-already-in-use')) {
                if (isGuestLinkAttempt) {
                    showError("This email is already linked with another Account.");
                } else {
                    showError("An account with this email already exists. Please sign in instead.");
                }
                return false;
            } else if (code.includes('weak-password')) {
                showError("Password should be at least 6 characters long.");
                return false;
            } else if (code.includes('invalid-email')) {
                showError("Please enter a valid email address.");
                return false;
            } else {
                showError(e?.message || "Could not create account. Please try again.");
                return false;
            }
        } finally {
            window._fpEmailAuthFlowActive = false;
            if (typeof window.setOnboardingAuthLoading === 'function') window.setOnboardingAuthLoading(false);
        }
    }

    window._fpGuestLinkIntent = false;

    // Preserve workspace ONLY when upgrading an explicit Guest profile; reset completely if switching from another authenticated profile
    const wasExplicitGuestLink = Boolean(window.appState && window.appState.userType === 'guest' && !window.appState.authEmail);
    if (!wasExplicitGuestLink) {
        cacheCurrentAuthenticatedAccount(window.appState);
        resetWorkspaceForAccountSwitch(window.appState);
        if (typeof applyThemeVariables === 'function') applyThemeVariables();
    }

    // Save newly created account into persistent registry (keep name empty if none provided)
    saveRegisteredAccount(name, normEmail, pass);

    // Set authenticated session variables
    window.appState.userType = 'authenticated';
    window.appState.authEmail = normEmail;
    window.appState.authUid = (createdFirebaseUser && createdFirebaseUser.uid) ? createdFirebaseUser.uid : ('user_' + normalizeEmailKey(normEmail));
    window.appState.lastLoginMethod = 'email';
    try { localStorage.removeItem('focuspulse_explicitly_logged_out'); } catch (e) {}
    window.appState.user.name = name || '';
    window.appState.user.isCustomName = Boolean(name);
    window.appState.hasCompletedOnboarding = false;
    window.appState.onboardingStep = 'step_a';

    localStorage.setItem('focuspulse_has_authed_account', 'true');
    localStorage.setItem('focuspulse_auth_uid', window.appState.authUid);
    localStorage.setItem('focuspulse_auth_email', normEmail);
    localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));
    saveState(false);
    if (typeof window.snapshotLastAccountSummary === 'function') {
        window.snapshotLastAccountSummary(window.appState, 'email');
    }
    setupRealtimeCloudListener(window.appState.authUid, normEmail);

    if (typeof window.setOnboardingAuthLoading === 'function') {
        window.setOnboardingAuthLoading(false);
    }
    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();

    // Direct transition to Welcome Wizard & Preferences!
    const createdWelcomeName = (window.appState.user.name || '').trim();
    showNotification("Account Created! 🎉", createdWelcomeName ? `Welcome ${createdWelcomeName}! Let's set up your preferences.` : "Welcome aboard! Let's set up your preferences.", "success");
    if (typeof openOnboardingWizard === 'function') {
        openOnboardingWizard('step_a', false);
    }

    return true;
};

window.firebaseResetPassword = async (emailArg) => {
    const email = (emailArg || '').trim();
    if (!email || !email.includes('@')) {
        showError("Please enter the email address associated with your account.");
        return false;
    }
    const normEmail = email.toLowerCase();

    try {
        if (auth) {
            await sendPasswordResetEmail(auth, normEmail);
        }
    } catch (e) {
        console.warn("sendPasswordResetEmail note:", e);
    }

    const errEl = document.getElementById('ob-auth-error-banner');
    if (errEl) {
        errEl.className = "p-4 rounded-2xl text-xs border bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200 space-y-2.5 shadow-sm";
        errEl.innerHTML = `
            <div class="flex items-center gap-2 font-black text-sm text-emerald-700 dark:text-emerald-300">
                <i class="fa-solid fa-circle-check text-base"></i>
                <span>Password Reset Email Sent!</span>
            </div>
            <p class="text-xs font-semibold">We have dispatched a secure password reset link to:</p>
            <div class="p-2.5 rounded-xl bg-white/80 dark:bg-black/50 border border-emerald-500/40 text-center font-mono font-bold text-xs text-emerald-600 dark:text-emerald-300 select-all">
                ${escapeHtml(normEmail)}
            </div>
            <p class="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Check your inbox and spam folder. Follow the link to choose a new password, then return to sign in.
            </p>
            <button type="button" data-fp-click="openOnboardingAuthScreen" data-fp-arg0="signin" class="v-accent-btn w-full py-2.5 rounded-xl font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5">
                <span>Back to Sign In →</span>
            </button>
        `;
        errEl.classList.remove('hidden');
        errEl.style.display = 'block';
    }

    const submitBtn = document.getElementById('ob-auth-submit-btn');
    if (submitBtn) {
        submitBtn.classList.add('hidden');
    }

    showNotification("Reset Link Sent! ✉️", `Password reset instructions sent to ${normEmail}.`, "success");
    return true;
};

window.autoFillAndOpenSignIn = function(email, password) {
    openOnboardingAuthScreen('signin');
    setTimeout(() => {
        const emailInput = document.getElementById('ob-signin-email');
        const passInput = document.getElementById('ob-signin-password');
        if (emailInput) emailInput.value = email;
        if (passInput) passInput.value = password;
    }, 50);
};

window.directLoginLastAccount = async function() {
    let lastAccount = fpReadSealedJson('focuspulse_last_logged_in_account', null);

    if (!lastAccount || lastAccount.lastLoginMethod === 'guest' || lastAccount.userType === 'guest' || !lastAccount.email) {
        if (typeof window.loginListedGuestProfile === 'function') {
            window.loginListedGuestProfile();
        } else if (typeof window.continueAsGuest === 'function') {
            window.continueAsGuest();
        }
        return true;
    }

    const email = String(lastAccount.email || '').trim();
    const normEmail = email.toLowerCase();
    const uid = (lastAccount.uid || ('user_' + normalizeEmailKey(normEmail))).trim();
    const loginMethod = lastAccount.lastLoginMethod === 'google' ? 'google' : 'email';

    // Require explicit re-authentication if user previously logged out (prevents unauthorized session resumption)
    const wasExplicitlyLoggedOut = (() => {
        try { return localStorage.getItem('focuspulse_explicitly_logged_out') === 'true'; } catch (e) { return false; }
    })();
    const activeFirebaseEmail = (window.currentFirebaseUser?.email || auth?.currentUser?.email || '').trim().toLowerCase();
    if (wasExplicitlyLoggedOut && activeFirebaseEmail !== normEmail) {
        if (loginMethod === 'google') {
            if (typeof window.firebaseLoginGoogle === 'function') {
                return await window.firebaseLoginGoogle(false);
            }
        }
        if (typeof window.autoFillAndOpenSignIn === 'function') {
            window.autoFillAndOpenSignIn(email, '');
        } else if (typeof openOnboardingAuthScreen === 'function') {
            openOnboardingAuthScreen('signin');
        }
        if (typeof showNotification === 'function') {
            showNotification("Verification Required 🔒", "Please sign in with your credentials to resume this account.", "info");
        }
        return false;
    }

    try { localStorage.removeItem('focuspulse_explicitly_logged_out'); } catch (e) {}
    resetWorkspaceForAccountSwitch(window.appState);

    window.appState.userType = 'authenticated';
    window.appState.authEmail = email;
    window.appState.authUid = uid;
    window.appState.lastLoginMethod = loginMethod;
    window.appState.hasCompletedOnboarding = true;
    window.appState.onboardingStep = 'done';

    // Restore from per-account local cache first for immediate zero-prompt dashboard entry
    let restoredFromCache = false;
    try {
        const parsed = fpReadSealedJson(`focuspulse_account_cache_${normEmail}`, null) || (uid ? fpReadSealedJson(`focuspulse_account_uid_${uid}`, null) : null);
        if (parsed) {
            window.appState = restoreAccountCloudState(window.appState, parsed, false);
            restoredFromCache = true;
        }
    } catch (e) {}

    if (!restoredFromCache) {
        try {
            const cloudDoc = await Promise.race([
                fetchAccountCloudData(uid, normEmail),
                new Promise(r => setTimeout(() => r(null), 1500))
            ]);
            if (cloudDoc && cloudDoc.focuspulse_data) {
                window.appState = restoreAccountCloudState(window.appState, cloudDoc.focuspulse_data, false);
            }
        } catch (e) {}
    }

    window.appState.hasCompletedOnboarding = true;
    window.appState.onboardingStep = 'done';
    if (!window.appState.user) window.appState.user = {};
    const curDirectName = (window.appState.user.name || '').trim();
    const isDirectPlaceholder = !curDirectName || ['Scholar', 'Student Scholar', 'Guest', 'Guest Scholar', 'Friend'].includes(curDirectName);
    if (isDirectPlaceholder) {
        const savedAcc = findRegisteredAccount(normEmail);
        const perEmailSaved = localStorage.getItem(`focuspulse_custom_name_${normalizeEmailKey(normEmail)}`) || '';
        window.appState.user.name = perEmailSaved || lastAccount.name || savedAcc?.name || normEmail.split('@')[0];
        window.appState.user.isCustomName = true;
    }
    if (!window.appState.user.avatarDataUrl && lastAccount.avatarDataUrl) {
        window.appState.user.avatarDataUrl = lastAccount.avatarDataUrl;
    }
    window.appState.lastLoginMethod = loginMethod;

    localStorage.setItem('focuspulse_has_authed_account', 'true');
    localStorage.setItem('focuspulse_auth_uid', window.appState.authUid || uid);
    localStorage.setItem('focuspulse_auth_email', email);
    localStorage.setItem('focuspulse_custom_user', JSON.stringify(window.appState.user));

    saveState(false, true);
    window.snapshotLastAccountSummary(window.appState, loginMethod);
    setupRealtimeCloudListener(window.appState.authUid || uid, email);

    // Trigger background cloud sync if an active Firebase Auth session already exists (no plaintext password storage)
    if (window.currentFirebaseUser && typeof window.performSilentSync === 'function') {
        window.performSilentSync().catch(() => {});
    }

    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof closeOnboardingShell === 'function') closeOnboardingShell(true);
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof switchAppView === 'function') switchAppView('home', false);

    showNotification("Welcome Back! 👋", `Signed in directly as ${window.appState.user.name || email}.`, "success");
    return true;
};

window.firebaseLogout = async () => {
    try {
        localStorage.setItem('focuspulse_explicitly_logged_out', 'true');
    } catch(e) {}
    if (typeof window.teardownRealtimeCloudListeners === 'function') {
        window.teardownRealtimeCloudListeners();
    }
    window._fpGuestLinkIntent = false;

    // 1. Flush any pending cloud sync timer and await cloud save BEFORE signing out
    if (window.syncTimeout) { clearTimeout(window.syncTimeout); window.syncTimeout = null; }
    if (window.appState) {
        window.appState.updatedAt = Date.now();
        const logoutMethod = window.appState.lastLoginMethod || (window.appState.authEmail ? 'email' : 'guest');
        window.snapshotLastAccountSummary(window.appState, logoutMethod);
            if (window.appState.authEmail) {
            const emailKey = window.appState.authEmail.trim().toLowerCase();
            fpWriteSealedJson(`focuspulse_account_cache_${emailKey}`, window.appState);
            if (window.firebaseSyncToCloud) {
                try {
                    const stateClone = JSON.parse(JSON.stringify(window.appState));
                    await Promise.race([
                        Promise.resolve(window.firebaseSyncToCloud(stateClone)),
                        new Promise(r => setTimeout(r, 3500))
                    ]);
                } catch (e) {}
            }
        } else {
            fpWriteSealedJson('focuspulse_guest_cache_backup', window.appState);
        }
    }

    // 2. Sign out of Firebase Auth cleanly (bounded so offline/slow network never blocks logout)
    const activeFbUser = window.currentFirebaseUser;
    window.currentFirebaseUser = null;
    window._guestLoginWarningAcknowledged = false;
    try {
        if (auth && (activeFbUser || auth.currentUser)) {
            await Promise.race([
                signOut(auth),
                new Promise(r => setTimeout(r, 500))
            ]);
        }
    } catch (e) {}

    // 3. Drain any unconsumed native Android water drink delta so a logged-out tap never leaks to the next account
    try {
        if (window.AndroidBridge?.isAndroidNative?.()) {
            if (typeof window.AndroidBridge.consumePendingWaterDrinkEventsJson === 'function') {
                window.AndroidBridge.consumePendingWaterDrinkEventsJson();
            } else if (typeof window.AndroidBridge.consumePendingWaterDrinkMl === 'function') {
                window.AndroidBridge.consumePendingWaterDrinkMl();
            }
        }
    } catch (_) {}

    // Reset workspace data cleanly using shared helper
    resetWorkspaceForAccountSwitch(window.appState);
    try { window._fpPendingAiReminderState = null; } catch (e) {}
    if (typeof window.syncNativeBackgroundReminders === 'function') {
        try { window.syncNativeBackgroundReminders(); } catch (e) {}
    }

    // 4. Wipe active session tokens from localStorage
    // (Preserve focuspulse_account_cache_* and focuspulse_registered_accounts for next sign in!)
    localStorage.removeItem('focuspulse_has_authed_account');
    localStorage.removeItem('focuspulse_auth_uid');
    localStorage.removeItem('focuspulse_auth_email');
    localStorage.removeItem('focuspulse_custom_user');
    localStorage.removeItem('focuspulse_guest_name');
    localStorage.removeItem('focuspulse_guest_profile_name');
    localStorage.removeItem('focuspulse_guest_avatar');
    localStorage.removeItem('focuspulse_state');
    localStorage.removeItem('focuspulse_launch_state');
    localStorage.removeItem('focuspulse_onboarding_v1');

    saveState(false);

    // 5. Update UI to blank state
    if (typeof closeAccountModal === 'function') closeAccountModal();
    if (typeof closeDeleteAccountModal === 'function') closeDeleteAccountModal();
    if (typeof window.updateOnboardingAccountStatusUI === 'function') window.updateOnboardingAccountStatusUI();
    if (typeof window.updateUI === 'function') window.updateUI();

    // 6. Return strictly to Landing Page ('welcome') showing the last account with stats & sign-in controls
    if (typeof openOnboardingAuthScreen === 'function') {
        openOnboardingAuthScreen('welcome');
    }

    showNotification("Logged Out 👋", "Session ended. Please sign in to access your account.", "info");
};

window.switchToSignUpFromBackupModal = function() {
    window.closeGuestBackupPromptModal();
    if (typeof openOnboardingAuthScreen === 'function') {
        openOnboardingAuthScreen('signup');
    }
};

// =========================================================================
// DELETE ACCOUNT & RESET EMAIL REGISTRATION (Allows fresh re-registration)
// =========================================================================
window.promptDeleteAccountModal = function() {
    const modal = document.getElementById('delete-account-modal');
    const desc = document.getElementById('delete-account-modal-desc');
    const email = (window.appState && window.appState.authEmail) || (auth && auth.currentUser ? auth.currentUser.email : '') || '';
    if (desc && email) {
        desc.innerText = `This will permanently delete your user profile and cloud Firestore records for ${email}. Your email will be completely reset and released so it can be registered afresh as a new account.`;
    }
    if (modal) modal.classList.remove('hidden');
};

window.closeDeleteAccountModal = function() {
    const modal = document.getElementById('delete-account-modal');
    if (modal) modal.classList.add('hidden');
};

window.executeDeleteAccountAction = async function() {
    const btn = document.getElementById('confirm-delete-account-btn');
    if (btn) {
        btn.disabled = true;
        if (!btn.hasAttribute('data-fp-hold')) {
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-1.5"></i><span>Deleting...</span>';
        }
    }
    try {
        const email = (window.appState && window.appState.authEmail) || (auth && auth.currentUser ? auth.currentUser.email : '') || '';
        const uid = (window.appState && window.appState.authUid) || (auth && auth.currentUser ? auth.currentUser.uid : '') || '';
        const emailKey = normalizeEmailKey(email);

        // 1. Delete Firestore cloud docs if db is active
        if (db) {
            try { if (uid) await deleteDoc(doc(db, "users", uid)); } catch (e) { console.warn("Firestore user doc delete:", e); }
            try { if (emailKey) await deleteDoc(doc(db, "users_by_email", emailKey)); } catch (e) { console.warn("Firestore email index delete:", e); }
        }

        // 2. Delete Firebase Authentication user
        if (auth && auth.currentUser) {
            try {
                await deleteUser(auth.currentUser);
            } catch (authDelErr) {
                console.warn("deleteUser auth error (may require recent login):", authDelErr);
                try { await signOut(auth); } catch (soErr) {}
            }
        }

        window.currentFirebaseUser = null;
        window._guestLoginWarningAcknowledged = false;
        window.closeDeleteAccountModal();
        if (typeof handleAccountDeletedReset === 'function') {
            handleAccountDeletedReset(emailKey, uid);
        }
        showNotification(
            "Account Deleted & Reset",
            `Account for ${email || 'user'} has been deleted. Your email is reset and can be registered as new.`,
            "info"
        );
    } catch (err) {
        console.error("Account deletion failed:", err);
        showError("Account deletion note: " + (err.message || err));
    } finally {
        if (btn) {
            btn.disabled = false;
            if (!btn.hasAttribute('data-fp-hold')) {
                btn.innerHTML = '<span>Yes, Delete Account</span>';
            }
        }
    }
};


// Cross-tab / Cross-window account deletion sync
window.addEventListener('storage', (event) => {
    if (event.key === 'focuspulse_account_deleted_broadcast' && event.newValue) {
        try {
            const data = JSON.parse(event.newValue);
            const currentEmail = (window.appState && window.appState.authEmail) ? window.appState.authEmail.toLowerCase() : '';
            if (!currentEmail || currentEmail === (data.email || '').toLowerCase()) {
                window.appState.userType = null;
                window.appState.authEmail = '';
                window.appState.authUid = null;
                window.appState.tasks = [];
                window.appState.courses = [];
                window.appState.habits = [];
                window.appState.waterIntakeMl = 0;
                window.appState.user = { name: '', subjects: '', isCustomName: false, avatarDataUrl: '' };
                localStorage.setItem('focuspulse_explicitly_logged_out', 'true');
                localStorage.removeItem('focuspulse_last_logged_in_account');
                window.appState.hasCompletedOnboarding = false;
                window.appState.onboardingStep = 'welcome';
                saveState(false);
                if (typeof closeAccountModal === 'function') closeAccountModal();
                if (typeof window.updateUI === 'function') window.updateUI();
                if (typeof openOnboardingAuthScreen === 'function') openOnboardingAuthScreen('welcome', 'reset');
                if (typeof showNotification === 'function') {
                    showNotification("Session Expired", "Account was deleted. Please sign in or create an account.", "info");
                }
            }
        } catch(e) {}
    }
});


// =========================================================================
// REALTIME DATA SYNC & MANUAL "SYNC NOW" ENGINE
// =========================================================================
window.syncNowFromProfile = async function() {
    const btn = document.getElementById('profile-sync-now-btn');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-rotate fa-spin mr-1"></i> <span>Syncing...</span>';
    }
    try {
        if (!window.appState || (!window.appState.authEmail && window.appState.userType !== 'authenticated')) {
            if (typeof saveState === 'function') saveState(true);
            return;
        }

        // Pull-first transactional merge: NEVER overwrite newer cloud data before fetching & merging!
        const synced = (typeof window.performSilentSync === 'function')
            ? await window.performSilentSync(false, { manual: true })
            : false;

        try {
            localStorage.setItem('focuspulse_realtime_sync_event', JSON.stringify({
                email: (window.appState.authEmail || '').toLowerCase(),
                timestamp: Date.now()
            }));
        } catch (e) {}

        if (typeof window.updateUI === 'function') window.updateUI();
        if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();

        if (synced) {
            emitSyncUploadedChime(true);
        }
    } catch (err) {
        console.warn("Sync deferred cleanly:", err);
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
        }
    }
};

window.performManualCloudSync = window.syncNowFromProfile;

// Cross-tab / Cross-window realtime data change listener
window.addEventListener('storage', (event) => {
    if (event.key === 'focuspulse_realtime_sync_event' && event.newValue) {
        try {
            const data = JSON.parse(event.newValue);
            const myEmail = (window.appState && window.appState.authEmail) ? window.appState.authEmail.toLowerCase() : '';
            if (myEmail && myEmail === (data.email || '').toLowerCase()) {
                const parsed = fpReadSealedJson(`focuspulse_account_cache_${myEmail}`, null);
                if (parsed && (parsed.updatedAt || 0) > (window.appState.updatedAt || 0)) {
                    window.appState = restoreAccountCloudState(window.appState, parsed);
                    if (typeof window.updateUI === 'function') window.updateUI();
                    if (typeof renderHabitsSection === 'function') renderHabitsSection();
                    if (typeof renderTasksList === 'function') renderTasksList();
                }
            }
        } catch(e) {}
    }
});

// Apply incoming remote cloud snapshot without bumping local mutation timestamps or re-enqueuing ops
function applyRemoteWorkspaceState(remoteState, remoteUpdatedAt, remoteMetaDoc = null) {
    if (!remoteState || !window.appState) return;
    const eng = window.FocusPulseSyncEngine;
    const deviceId = eng ? eng.getOrCreateDeviceId() : 'device';
    window.appState = restoreAccountCloudState(window.appState, remoteState, true);
    window.appState.updatedAt = Number(remoteUpdatedAt || remoteState.updatedAt || Date.now());
    const nextRev = Math.max(
        Number(remoteMetaDoc?.serverRev || 0),
        Number(remoteState?.syncMeta?.serverRev || 0),
        Number(window.appState?.syncMeta?.serverRev || 0)
    );
    window.appState.syncMeta = {
        ...(window.appState.syncMeta || {}),
        serverRev: nextRev,
        deviceId,
        lastMergedAt: Date.now()
    };
    window._fpLastSyncedCloudAt = Math.max(Number(window._fpLastSyncedCloudAt || 0), Number(window.appState.updatedAt || 0));

    try {
        fpWriteSealedJson('focuspulse_custom_user', window.appState.user || {});
        fpWriteSealedJson('focuspulse_launch_state', window.appState);
        if (window.appState.authEmail) {
            const normE = window.appState.authEmail.trim().toLowerCase();
            fpWriteSealedJson(`focuspulse_account_cache_${normE}`, window.appState);
            if (window.appState.user?.name && !['Scholar', 'Student Scholar', 'Guest', 'Guest Scholar'].includes(window.appState.user.name.trim())) {
                localStorage.setItem(`focuspulse_custom_name_${normalizeEmailKey(normE)}`, window.appState.user.name.trim());
            }
        }
        if (window.appState.authUid) {
            fpWriteSealedJson(`focuspulse_account_uid_${window.appState.authUid}`, window.appState);
        }
    } catch (e) {}

    if (typeof saveState === 'function') saveState(false, true);
    if (typeof window.snapshotLastAccountSummary === 'function') {
        window.snapshotLastAccountSummary(window.appState, window.appState.lastLoginMethod || 'email');
    }
    if (typeof applyLiquidGlass === 'function') applyLiquidGlass(window.appState.liquidEffect === true, true);
    if (typeof applyThemeVariables === 'function') applyThemeVariables();
    if (window.appState?.user?.avatarDataUrl && typeof window.analyzeAvatarPaletteFromUrl === 'function') {
        const avSig = typeof window.fpGetAvatarPaletteSig === 'function' ? window.fpGetAvatarPaletteSig(window.appState.user.avatarDataUrl) : '';
        const palMatches = Boolean(window.appState.profileThemePalette && (!avSig || window.appState.profileThemePalette.sourceAvatarSig === avSig));
        if (!palMatches) {
            window.analyzeAvatarPaletteFromUrl(window.appState.user.avatarDataUrl, window.appState.solidTheme === 'profile');
        }
    }
    if (typeof updateReturningUserHomeGreeting === 'function') updateReturningUserHomeGreeting();
    if (typeof updateOnboardingAccountStatusUI === 'function') updateOnboardingAccountStatusUI();
    if (typeof window.updateUI === 'function') window.updateUI();
    if (typeof renderHabitsSection === 'function') renderHabitsSection();
    if (typeof renderTasksList === 'function') renderTasksList();
    if (typeof renderSchedules === 'function') renderSchedules();
    if (typeof renderCoursesPills === 'function') renderCoursesPills();
    if (typeof renderCoursesSettingsManager === 'function') renderCoursesSettingsManager();
    if (typeof renderDashboardNextTaskCard === 'function') renderDashboardNextTaskCard(false);
    if (typeof renderDashboardNextHabitCard === 'function') renderDashboardNextHabitCard(false);
    if (typeof window.updateSyncStatusIndicator === 'function') window.updateSyncStatusIndicator();
}

// =========================================================================
// CROSS-DEVICE REALTIME CLOUD LISTENER & TRANSACTIONAL AUTO-SYNC ENGINE
// =========================================================================
let unsubscribeUserSnapshot = null;
let unsubscribeEmailSnapshot = null;

function setupRealtimeCloudListener(uid, email) {
    if (!db) return;
    if (unsubscribeUserSnapshot) {
        try { unsubscribeUserSnapshot(); } catch(e) {}
        unsubscribeUserSnapshot = null;
    }
    if (unsubscribeEmailSnapshot) {
        try { unsubscribeEmailSnapshot(); } catch(e) {}
        unsubscribeEmailSnapshot = null;
    }

    const handleRemoteDoc = (docSnap) => {
        if (!window.appState || window.appState.userType !== 'authenticated') return;
        if (!window.appState.hasCompletedOnboarding || document.documentElement.classList.contains('fp-onboarding-active')) return;
        try { if (localStorage.getItem('focuspulse_explicitly_logged_out') === 'true') return; } catch(e) {}
        if (!docSnap || !docSnap.exists()) return;
        const data = docSnap.data();
        const remoteState = data?.focuspulse_data;
        if (!remoteState) return;

        const eng = window.FocusPulseSyncEngine;
        const deviceId = eng ? eng.getOrCreateDeviceId() : 'device';
        const pendingOps = (eng && typeof eng.readDeviceSyncState === 'function')
            ? (eng.readDeviceSyncState(uid || window.appState.authUid, email || window.appState.authEmail).pendingOps || [])
            : [];

        // If local device has un-acked pending ops, run full transactional merge rather than overwriting UI blindly!
        if (pendingOps.length > 0) {
            if (!window._fpSilentSyncInFlight && typeof window.performSilentSync === 'function') {
                window.performSilentSync(false, { reason: 'snapshot_with_pending' }).catch(() => {});
            }
            return;
        }

        const remoteRev = getCloudDocServerRev(data);
        const localRev = Number(window.appState?.syncMeta?.serverRev || 0);
        const remoteUpdated = getCloudDocTimestamp(data);
        const localUpdated = Number(window.appState?.updatedAt || 0);
        const fromAnotherDevice = !data.lastWriteDeviceId || data.lastWriteDeviceId !== deviceId;

        if ((remoteRev > 0 && remoteRev > localRev && fromAnotherDevice) || (!remoteRev && remoteUpdated > localUpdated + 150 && fromAnotherDevice)) {
            console.log("[Sync] Newer server revision detected via Firestore onSnapshot (rev", localRev, "->", remoteRev, "). Applying cleanly...");
            applyRemoteWorkspaceState(remoteState, remoteUpdated, data);
        }
    };

    if (uid) {
        try {
            unsubscribeUserSnapshot = onSnapshot(doc(db, "users", uid), handleRemoteDoc, (err) => {
                console.warn("[Sync] Firestore UID snapshot notice:", err);
            });
        } catch(e) {}
    }

    if (email) {
        try {
            const emailKey = normalizeEmailKey(email);
            unsubscribeEmailSnapshot = onSnapshot(doc(db, "users_by_email", emailKey), handleRemoteDoc, (err) => {
                console.warn("[Sync] Firestore Email snapshot notice:", err);
            });
        } catch(e) {}
    }
}
window.setupRealtimeCloudListener = setupRealtimeCloudListener;
window.teardownRealtimeCloudListeners = function() {
    if (unsubscribeUserSnapshot) {
        try { unsubscribeUserSnapshot(); } catch(e) {}
        unsubscribeUserSnapshot = null;
    }
    if (unsubscribeEmailSnapshot) {
        try { unsubscribeEmailSnapshot(); } catch(e) {}
        unsubscribeEmailSnapshot = null;
    }
};

let _lastSyncLoadedChimeAt = 0;
function emitSyncLoadedChime(forceNow = false) {
    const now = Date.now();
    if (!forceNow && (now - _lastSyncLoadedChimeAt) < 2500) return;
    _lastSyncLoadedChimeAt = now;
    if (typeof showNotification === 'function') {
        showNotification('', 'Sync loaded successfully', 'success', false, true);
    }
}
window.emitSyncLoadedChime = emitSyncLoadedChime;

function emitSyncUploadedChime() {
    if (typeof showNotification === 'function') {
        showNotification('', 'Sync uploaded to cloud', 'success', false, true);
    }
}
window.emitSyncUploadedChime = emitSyncUploadedChime;

async function ensureFirebaseAuthReadyForSync(email, waitMs = 1800) {
    if (!auth) return null;
    try {
        if (typeof auth.authStateReady === 'function') {
            await Promise.race([
                auth.authStateReady(),
                new Promise(r => setTimeout(r, waitMs))
            ]);
        }
    } catch (_) {}

    if (auth.currentUser) {
        window.currentFirebaseUser = auth.currentUser;
        return auth.currentUser;
    }

    return auth.currentUser || null;
}

// 9-Step Offline-First Transactional Synchronization Workflow:
// Fetch Cloud -> Inspect Local pendingOps -> Detect & Merge Record-Level Conflicts ->
// Atomic Firestore Transaction (serverRev + serverTimestamp + idempotency + tombstones) ->
// Acknowledge ONLY Committed Ops -> Update Local State & Checkpoint -> Status Update.
async function performSilentSync(forcePushLocal = false, opts = {}) {
    if (!window.appState || window.appState.userType !== 'authenticated') return false;
    if (window.appState.hasCompletedOnboarding === false && !opts.allowDuringOnboarding && !opts.manual) return false;
    try { if (localStorage.getItem('focuspulse_explicitly_logged_out') === 'true') return false; } catch(e) {}
    if (window._fpSilentSyncInFlight) {
        window._fpQueuedFollowupSync = true;
        return false;
    }

    const eng = window.FocusPulseSyncEngine;
    if (!eng || !db) return false;

    const emailHint = (window.currentFirebaseUser && window.currentFirebaseUser.email) || window.appState.authEmail || '';
    const authWaitMs = (opts.reason === 'boot' || opts.forcePull || opts.manual) ? 4500 : 1800;
    const activeAuthUser = await ensureFirebaseAuthReadyForSync(emailHint, authWaitMs);
    const authUidNow = activeAuthUser?.uid || '';
    const authEmailNow = (activeAuthUser?.email || '').trim().toLowerCase();

    let uid = authUidNow || window.currentFirebaseUser?.uid || window.appState.authUid || '';
    const email = authEmailNow || emailHint.trim().toLowerCase();
    if (authUidNow && (!authEmailNow || !email || authEmailNow === email)) {
        uid = authUidNow;
        if (window.appState.authUid !== authUidNow) {
            window.appState.authUid = authUidNow;
            try { localStorage.setItem('focuspulse_auth_uid', authUidNow); } catch (_) {}
        }
    }
    if (!uid && !email) return false;

    const deviceId = eng.getOrCreateDeviceId();

    // Step 1: Convert any native Android Drink+ background delta into an idempotent water_log op BEFORE syncing
    if (typeof window.syncPendingAndroidWaterDrinks === 'function') {
        try { window.syncPendingAndroidWaterDrinks(); } catch (e) {}
    }
    const pendingBgWaterDelta = Number(window._fpPendingWaterDeltaMl || 0);
    if (pendingBgWaterDelta > 0) {
        const todayKey = typeof formatDateKey === 'function' ? formatDateKey(new Date()) : new Date().toISOString().slice(0, 10);
        const bgId = 'water_android_' + todayKey + '_' + Date.now();
        const entry = {
            id: bgId,
            dateKey: todayKey,
            amountMl: pendingBgWaterDelta,
            type: 'add',
            source: 'android_notification',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            lastModifiedDeviceId: deviceId
        };
        if (!Array.isArray(window.appState.waterLogEntries)) window.appState.waterLogEntries = [];
        window.appState.waterLogEntries.push(entry);
        eng.recomputeHydrationTotals(window.appState, todayKey);
        eng.enqueueSyncOp(uid, email, {
            kind: 'water_log',
            recordId: bgId,
            dateKey: todayKey,
            payload: entry,
            updatedAt: entry.updatedAt
        });
        window._fpPendingWaterDeltaMl = 0;
        if (typeof saveState === 'function') saveState(false, true);
    }

    const devSyncBefore = eng.readDeviceSyncState(uid, email);
    const pendingOps = Array.isArray(devSyncBefore.pendingOps) ? devSyncBefore.pendingOps.slice() : [];

    // Also inspect legacy scoped key (e.g. if uid shifted cleanly onto auth.currentUser.uid)
    if (window.appState.authEmail && uid) {
        try {
            const emailScoped = eng.readDeviceSyncState('', email);
            if (Array.isArray(emailScoped.pendingOps) && emailScoped.pendingOps.length > 0) {
                emailScoped.pendingOps.forEach(op => {
                    if (op && !pendingOps.some(p => p.opId === op.opId)) pendingOps.push(op);
                });
                eng.acknowledgePendingSyncOps('', email, emailScoped.pendingOps.map(o => o.opId), emailScoped.lastServerRev || 0);
            }
        } catch (_) {}
    }

    // Check offline state without destroying queued operations
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator('offline');
        }
        return false;
    }

    // Firestore rules require request.auth != null; wait cleanly if session has not yet resolved
    if (auth && !auth.currentUser) {
        return false;
    }

    window._fpSilentSyncInFlight = true;
    if (typeof window.updateSyncStatusIndicator === 'function') {
        window.updateSyncStatusIndicator('syncing');
    }

    try {
        const uidRef = uid ? doc(db, "users", uid) : null;
        const emailRef = email ? doc(db, "users_by_email", normalizeEmailKey(email)) : null;
        const primaryRef = uidRef || emailRef;
        const secondaryRef = (primaryRef === uidRef && emailRef) ? emailRef : null;

        // Pre-fetch secondary email index doc non-blockingly so permission quirks NEVER abort primary transaction
        let secondaryPrefetchDoc = null;
        if (secondaryRef) {
            try {
                const secSnap = await Promise.race([
                    getDoc(secondaryRef),
                    new Promise(r => setTimeout(() => r(null), 2500))
                ]);
                if (secSnap && secSnap.exists()) {
                    secondaryPrefetchDoc = secSnap.data();
                }
            } catch (_) {}
        }

        let txResult = null;
        let selectedRemoteDoc = null;
        let selectedRemoteRev = 0;
        let committedTxPayload = null;

        await Promise.race([
            runTransaction(db, async (transaction) => {
                const primarySnap = primaryRef ? await transaction.get(primaryRef) : null;
                const primaryDoc = (primarySnap && primarySnap.exists()) ? primarySnap.data() : null;

                let bestRemoteDoc = null;
                if (isNewerRemoteDoc(primaryDoc, secondaryPrefetchDoc)) {
                    bestRemoteDoc = primaryDoc;
                } else if (secondaryPrefetchDoc) {
                    bestRemoteDoc = secondaryPrefetchDoc;
                } else if (primaryDoc) {
                    bestRemoteDoc = primaryDoc;
                }
                selectedRemoteDoc = bestRemoteDoc;
                selectedRemoteRev = getCloudDocServerRev(bestRemoteDoc);

                const localSnapshot = JSON.parse(JSON.stringify(window.appState));
                eng.ensureWorkspaceSyncSchema(localSnapshot, deviceId);

                const looksUninitializedEmpty = Boolean(
                    !localSnapshot.hasCompletedOnboarding &&
                    !(Array.isArray(localSnapshot.tasks) && localSnapshot.tasks.length > 0) &&
                    !(Array.isArray(localSnapshot.taskHistory) && localSnapshot.taskHistory.length > 0) &&
                    !(Array.isArray(localSnapshot.habits) && localSnapshot.habits.length > 0) &&
                    !(Array.isArray(localSnapshot.courses) && localSnapshot.courses.length > 0) &&
                    !(Number(localSnapshot.focusMinutesLogged || 0) > 0) &&
                    !(Number(localSnapshot.streakCount || 0) > 0) &&
                    !(Number(localSnapshot.waterIntakeMl || 0) > 0) &&
                    pendingOps.length === 0
                );

                // Protect against creating empty cloud overwrite on uninitialized local shell
                if (!bestRemoteDoc && looksUninitializedEmpty && !forcePushLocal) {
                    txResult = { mutatedCloud: false, mergedState: localSnapshot, nextServerRev: 0, ackedOpIds: [], appliedOpIds: [], deviceCheckpoints: {} };
                    return;
                }

                // If explicit snapshot dirty push wasn't queued and remote has no doc yet on a real user, seed initial creation safely
                let opsForTx = pendingOps;
                if (!bestRemoteDoc && !looksUninitializedEmpty && opsForTx.length === 0) {
                    opsForTx = [{
                        opId: 'init_seed_' + deviceId + '_' + Date.now(),
                        kind: 'full_snapshot_dirty',
                        recordId: 'workspace',
                        payload: { snapshot: localSnapshot },
                        updatedAt: Number(localSnapshot.updatedAt || Date.now()),
                        deviceId
                    }];
                }

                const mergeOut = eng.mergeWorkspaceInTransaction(bestRemoteDoc, localSnapshot, opsForTx, deviceId);
                txResult = mergeOut;

                const needSyncPrimary = Boolean(primaryRef && (!primaryDoc || getCloudDocServerRev(primaryDoc) < mergeOut.nextServerRev));
                if (mergeOut.mutatedCloud || needSyncPrimary) {
                    const merged = mergeOut.mergedState;
                    merged.achievementsSnapshot = buildFreshAchievementsSnapshot(merged);
                    const rawPayload = {
                        uid: auth?.currentUser?.uid || uid || '',
                        focuspulse_data: merged,
                        customName: merged.user?.name || '',
                        avatarDataUrl: merged.user?.avatarDataUrl || '',
                        isCustomName: Boolean(merged.user?.isCustomName),
                        email: email || '',
                        hasCompletedOnboarding: Boolean(merged.hasCompletedOnboarding),
                        onboardingStep: merged.onboardingStep || 'done',
                        serverRev: mergeOut.nextServerRev,
                        serverUpdatedAt: serverTimestamp(),
                        lastWriteDeviceId: deviceId,
                        appliedOpIds: mergeOut.appliedOpIds,
                        deviceCheckpoints: mergeOut.deviceCheckpoints,
                        updatedAt: Number(merged.updatedAt || Date.now())
                    };
                    const sanitized = typeof eng.stripUndefinedDeep === 'function'
                        ? eng.stripUndefinedDeep(rawPayload)
                        : rawPayload;
                    committedTxPayload = sanitized;
                    if (primaryRef) {
                        transaction.set(primaryRef, sanitized);
                    }
                }
            }),
            new Promise((_, reject) => setTimeout(() => reject(new Error('firestore_transaction_timeout')), 12000))
        ]);

        if (!txResult) return false;

        // Best-effort mirror to users_by_email after atomic commit on users/{uid}
        if (secondaryRef && committedTxPayload) {
            setDoc(secondaryRef, committedTxPayload).catch(() => {});
        } else if (secondaryRef && selectedRemoteDoc && (!secondaryPrefetchDoc || getCloudDocServerRev(secondaryPrefetchDoc) < (txResult.nextServerRev || selectedRemoteRev))) {
            const mirrorMerged = txResult.mergedState || selectedRemoteDoc.focuspulse_data;
            if (mirrorMerged) {
                const rawMirror = {
                    uid: auth?.currentUser?.uid || uid || '',
                    focuspulse_data: mirrorMerged,
                    customName: mirrorMerged.user?.name || '',
                    avatarDataUrl: mirrorMerged.user?.avatarDataUrl || '',
                    isCustomName: Boolean(mirrorMerged.user?.isCustomName),
                    email: email || '',
                    hasCompletedOnboarding: Boolean(mirrorMerged.hasCompletedOnboarding),
                    onboardingStep: mirrorMerged.onboardingStep || 'done',
                    serverRev: Number(txResult.nextServerRev || selectedRemoteRev || 1),
                    serverUpdatedAt: serverTimestamp(),
                    lastWriteDeviceId: deviceId,
                    appliedOpIds: txResult.appliedOpIds || [],
                    deviceCheckpoints: txResult.deviceCheckpoints || {},
                    updatedAt: Number(mirrorMerged.updatedAt || Date.now())
                };
                const cleanMirror = typeof eng.stripUndefinedDeep === 'function' ? eng.stripUndefinedDeep(rawMirror) : rawMirror;
                setDoc(secondaryRef, cleanMirror).catch(() => {});
            }
        }

        // Step 7 & 8: Only acknowledge ops that actually committed inside the Firestore transaction!
        const ackedIds = pendingOps.length > 0
            ? (txResult.ackedOpIds || []).filter(id => pendingOps.some(p => p.opId === id))
            : [];
        const postAckDevState = eng.acknowledgePendingSyncOps(uid, email, ackedIds, txResult.nextServerRev || selectedRemoteRev);
        postAckDevState.lastError = '';
        eng.writeDeviceSyncState(uid, email, postAckDevState);

        window._fpBlockCloudOverwriteUntilSynced = false;
        window._fpVerifiedEmptyCloudAccount = (!selectedRemoteDoc && !txResult.mutatedCloud);
        window._fpSyncRetryAttempt = 0;
        if (window._fpSyncRetryTimer) {
            clearTimeout(window._fpSyncRetryTimer);
            window._fpSyncRetryTimer = null;
        }

        // Apply merged cloud state locally ONLY preserving any brand-new ops added mid-flight during the transaction
        const remainingInFlightOps = Array.isArray(postAckDevState.pendingOps) ? postAckDevState.pendingOps : [];
        let stateToApply = txResult.mergedState;
        if (remainingInFlightOps.length > 0 && stateToApply) {
            for (const extraOp of remainingInFlightOps) {
                eng.applySinglePendingOp(stateToApply, extraOp);
            }
            eng.recomputeHydrationTotals(stateToApply);
            window._fpQueuedFollowupSync = true;
        }

        const localRevBefore = Number(window.appState?.syncMeta?.serverRev || 0);
        const localUpdatedBefore = Number(window.appState?.updatedAt || 0);
        const remoteUpdatedAt = Number(stateToApply?.updatedAt || getCloudDocTimestamp(selectedRemoteDoc) || 0);
        const isBootOrForcePull = Boolean(opts.reason === 'boot' || opts.forcePull);
        const cloudAdvancedForLocal = (txResult.nextServerRev > localRevBefore)
            || Boolean(selectedRemoteDoc && selectedRemoteRev > localRevBefore)
            || Boolean(selectedRemoteDoc && remoteUpdatedAt > localUpdatedBefore + 150)
            || Boolean(isBootOrForcePull && selectedRemoteDoc && !txResult.mutatedCloud && !window._fpBootRemoteAppliedOnce);
        if (stateToApply && (cloudAdvancedForLocal || pendingOps.length > 0 || opts.manual)) {
            if (isBootOrForcePull && selectedRemoteDoc) window._fpBootRemoteAppliedOnce = true;
            applyRemoteWorkspaceState(stateToApply, stateToApply.updatedAt, { serverRev: txResult.nextServerRev });
        } else if (window.appState) {
            window.appState.syncMeta = {
                ...(window.appState.syncMeta || {}),
                serverRev: Math.max(localRevBefore, Number(txResult.nextServerRev || 0)),
                deviceId
            };
        }

        // Show bottom-center app chime "Sync loaded successfully" when mobile/app loads or applies cloud sync
        if (opts.showLoadedChime || (cloudAdvancedForLocal && ['boot', 'visibility_visible', 'mobile_open_or_foreground'].includes(opts.reason))) {
            emitSyncLoadedChime();
        }

        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator(remainingInFlightOps.length > 0 ? 'pending' : 'synced');
        }
        return true;
    } catch (err) {
        const errMsg = (err && err.message) ? String(err.message) : 'sync_failed';
        console.warn("[Sync] Transactional sync deferred (pendingOps preserved cleanly):", errMsg);
        try {
            const cur = eng.readDeviceSyncState(uid, email);
            cur.lastError = errMsg;
            eng.writeDeviceSyncState(uid, email, cur);
        } catch (_) {}

        if (typeof window.updateSyncStatusIndicator === 'function') {
            window.updateSyncStatusIndicator(
                (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'failed',
                errMsg
            );
        }

        const attempt = Number(window._fpSyncRetryAttempt || 0);
        if (attempt < 5 && !window._fpSyncRetryTimer) {
            window._fpSyncRetryAttempt = attempt + 1;
            const retryMs = Math.min(30000, 3500 * Math.pow(2, attempt));
            window._fpSyncRetryTimer = setTimeout(() => {
                window._fpSyncRetryTimer = null;
                if (window.appState && window.appState.userType === 'authenticated') {
                    performSilentSync(false, { reason: 'backoff_retry' }).catch(() => {});
                }
            }, retryMs);
        }
        return false;
    } finally {
        window._fpSilentSyncInFlight = false;
        if (window._fpQueuedFollowupSync) {
            window._fpQueuedFollowupSync = false;
            setTimeout(() => {
                if (window.appState && window.appState.userType === 'authenticated') {
                    performSilentSync(false, { reason: 'queued_followup' }).catch(() => {});
                }
            }, 600);
        }
    }
}
window.performSilentSync = performSilentSync;

// 1. Recurring 5-second live multi-device silent sync (habits, tasks, streak, hydration, focus, achievements, profile)
setInterval(async () => {
    if (!window.appState || window.appState.userType !== 'authenticated') return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    try {
        await performSilentSync(false, { reason: 'interval_5s' });
    } catch(e) {}
}, 5 * 1000); // 5,000 ms = 5 seconds

// 2. Sync unsynced edits at app close / minimize, and pull latest edits on return / reconnect
window.addEventListener('beforeunload', () => {
    if (window.appState && window.appState.userType === 'authenticated') {
        const eng = window.FocusPulseSyncEngine;
        const uid = window.appState.authUid;
        const email = window.appState.authEmail;
        const hasPending = eng ? (eng.readDeviceSyncState(uid, email).pendingOps.length > 0) : false;
        if (hasPending) {
            performSilentSync(false, { reason: 'beforeunload' }).catch(() => {});
        }
    }
});

document.addEventListener('visibilitychange', () => {
    if (!window.appState || window.appState.userType !== 'authenticated') return;
    if (document.visibilityState === 'hidden') {
        const eng = window.FocusPulseSyncEngine;
        const uid = window.appState.authUid;
        const email = window.appState.authEmail;
        const hasPending = eng ? (eng.readDeviceSyncState(uid, email).pendingOps.length > 0) : false;
        if (hasPending) {
            performSilentSync(false, { reason: 'visibility_hidden' }).catch(() => {});
        }
    } else if (document.visibilityState === 'visible') {
        performSilentSync(false, { reason: 'visibility_visible', showLoadedChime: false }).catch(() => {});
    }
});

window.addEventListener('online', () => {
    if (typeof window.updateSyncStatusIndicator === 'function') {
        window.updateSyncStatusIndicator('pending');
    }
    if (window.appState && window.appState.userType === 'authenticated') {
        performSilentSync(false, { reason: 'online_reconnect', showLoadedChime: true }).catch(() => {});
    }
});

window.addEventListener('offline', () => {
    if (typeof window.updateSyncStatusIndicator === 'function') {
        window.updateSyncStatusIndicator('offline');
    }
});

// 3. Coordinated Startup & Resume Sync: always pulls latest cloud snapshot on every app load / page show
let _fpBootSyncInFlight = null;
window.triggerBootCloudSync = function(triggerSource = 'boot') {
    if (!window.appState || window.appState.userType !== 'authenticated') return Promise.resolve(false);
    if (_fpBootSyncInFlight) return _fpBootSyncInFlight;
    _fpBootSyncInFlight = performSilentSync(false, {
        reason: 'boot',
        forcePull: true,
        showLoadedChime: true,
        triggerSource
    }).catch(() => false).finally(() => {
        setTimeout(() => { _fpBootSyncInFlight = null; }, 1200);
    });
    return _fpBootSyncInFlight;
};

window.addEventListener('pageshow', (e) => {
    if (e && e.persisted && window.appState && window.appState.userType === 'authenticated') {
        window._fpBootRemoteAppliedOnce = false;
        window.triggerBootCloudSync('pageshow');
    }
});

try {
    const savedUid = localStorage.getItem('focuspulse_auth_uid') || window.appState?.authUid;
    const savedEmail = localStorage.getItem('focuspulse_auth_email') || window.appState?.authEmail;
    if (savedUid || savedEmail) {
        setupRealtimeCloudListener(savedUid, savedEmail);
        setTimeout(() => { window.triggerBootCloudSync('boot_timer'); }, 450);
    }
} catch(e) {}
