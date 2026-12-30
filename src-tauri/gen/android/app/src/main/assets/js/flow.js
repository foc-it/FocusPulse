// ==========================================
// FocusPulse v1.0.1 - Flow State & Deep Focus Controller (flow.js)
// ==========================================

let isFlowStateActive = false;
let flowAmbientAudioType = 'off';
let flowAmbientVolume = 0;
let flowAmbientTimerInterval = null;
let isFlowBreathingActive = false;
let flowBreathInterval = null;
let flowBreathStep = 0;

// Ambience engine removed per user requirement
function stopAmbientSound() {}
function setAmbientSound(type) {}
function setAmbientVolume(val) {}
function updateFlowAmbientUI() {}

// ==========================================
// 2. Flow State View & Live Timer Synchronizer
// ==========================================

function renderFlowQuickTaskPills() {
    const pillsWrap = document.getElementById('flow-task-quick-pills');
    if (!pillsWrap) return;
    const pendingTasks = (window.appState?.tasks || []).filter(t => !t.completed).slice(0, 3);
    const activeTitle = (document.getElementById('flow-active-task-name')?.innerText || '').trim();
    const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'));

    let html = pendingTasks.map((t, i) => {
        const isSelected = activeTitle === t.title;
        return `
            <button type="button" data-flow-task-idx="${i}" class="fp-flow-task-pill px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${isSelected ? 'bg-indigo-500/30 border-indigo-400 text-white' : 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-300'} max-w-[170px] truncate" title="${esc(t.title)}">
                ${esc(t.title)}
            </button>
        `;
    }).join('');
    html += `
        <button type="button" data-fp-click="selectFlowTaskTarget" data-fp-arg0="Deep Work Focus" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${activeTitle === 'Deep Work Focus' ? 'bg-indigo-500/30 border-indigo-400 text-white' : 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-300'}">
            ✨ Deep Work Focus
        </button>
    `;
    pillsWrap.innerHTML = html;
    pillsWrap.querySelectorAll('[data-flow-task-idx]').forEach(btn => {
        const idx = parseInt(btn.getAttribute('data-flow-task-idx'), 10);
        if (pendingTasks[idx]) {
            btn.addEventListener('click', () => selectFlowTaskTarget(pendingTasks[idx].title));
        }
    });
}

function selectFlowTaskTarget(title) {
    const taskNameEl = document.getElementById('flow-active-task-name');
    if (taskNameEl && title) {
        taskNameEl.innerText = String(title).trim();
        renderFlowQuickTaskPills();
    }
}

function flowSetQuickDuration(mins) {
    if (!window.appState) return;
    const mode = (window.appState.timer && window.appState.timer.mode) || 'pomodoro';
    if (!window.appState.timerSettings) window.appState.timerSettings = { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };
    window.appState.timerSettings[mode] = mins;
    if (!window.appState.timer) window.appState.timer = {};
    window.appState.timer.isRunning = false;
    window.appState.timer.secondsLeft = mins * 60;
    window.appState.timer.timeLeft = mins * 60;

    const disp = document.getElementById('timer-display');
    if (disp) disp.innerText = `${String(mins).padStart(2, '0')}:00`;
    if (typeof window.syncWakeSliderToMode === 'function') window.syncWakeSliderToMode(mode, false);
    if (typeof saveState === 'function') saveState();
    updateFlowStateDisplay();
    if (typeof showNotification === 'function') {
        showNotification("Flow Length Set", `Focus session updated to ${mins} minutes.`, "info");
    }
}

function flowToggleBreathingGuide() {
    isFlowBreathingActive = !isFlowBreathingActive;
    const pill = document.getElementById('flow-breath-guide-pill');
    const lbl = document.getElementById('flow-breath-btn-lbl');
    const phaseEl = document.getElementById('flow-breath-phase-text');
    if (flowBreathInterval) {
        clearInterval(flowBreathInterval);
        flowBreathInterval = null;
    }

    if (isFlowBreathingActive) {
        if (pill) pill.classList.remove('hidden');
        if (lbl) lbl.innerText = 'Stop Breath';
        flowBreathStep = 0;
        const phases = ['Inhale slowly... 4s', 'Hold gently... 4s', 'Exhale softly... 4s'];
        if (phaseEl) phaseEl.innerText = phases[0];
        flowBreathInterval = setInterval(() => {
            flowBreathStep = (flowBreathStep + 1) % phases.length;
            const el = document.getElementById('flow-breath-phase-text');
            if (el) el.innerText = phases[flowBreathStep];
        }, 4000);
    } else {
        if (pill) pill.classList.add('hidden');
        if (lbl) lbl.innerText = 'Calm Breath';
    }
}

function toggleFlowState(forceState) {
    const overlay = document.getElementById('fp-flow-state-overlay');
    if (!overlay) return;

    if (typeof forceState === 'boolean') {
        isFlowStateActive = forceState;
    } else {
        isFlowStateActive = !isFlowStateActive;
    }

    if (isFlowStateActive) {
        document.documentElement.classList.add('fp-flow-active');
        overlay.classList.remove('hidden');
        document.body.classList.add('overflow-hidden');
        updateFlowStateDisplay();

        // Auto-select pending task if none is chosen
        const taskNameEl = document.getElementById('flow-active-task-name');
        if (taskNameEl && (!taskNameEl.innerText || taskNameEl.innerText === 'Deep Work Session')) {
            const pendingTasks = (window.appState.tasks || []).filter(t => !t.completed);
            if (pendingTasks.length > 0) {
                taskNameEl.innerText = pendingTasks[0].title;
            } else {
                taskNameEl.innerText = 'Deep Work Focus';
            }
        }
        renderFlowQuickTaskPills();

        // Live timer polling
        if (flowAmbientTimerInterval) clearInterval(flowAmbientTimerInterval);
        flowAmbientTimerInterval = setInterval(updateFlowStateDisplay, 300);

        showNotification("Flow State Activated 🌊", "Immersive distraction-free deep work space. Press Esc to exit.", "info");
    } else {
        document.documentElement.classList.remove('fp-flow-active');
        overlay.classList.add('hidden');
        document.body.classList.remove('overflow-hidden');
        if (flowAmbientTimerInterval) {
            clearInterval(flowAmbientTimerInterval);
            flowAmbientTimerInterval = null;
        }
        if (isFlowBreathingActive) flowToggleBreathingGuide();
        stopAmbientSound();
    }
}

function updateFlowStateDisplay() {
    if (!isFlowStateActive) return;
    const timer = (window.appState && window.appState.timer) ? window.appState.timer : {};
    const settings = (window.appState && window.appState.timerSettings) ? window.appState.timerSettings : { pomodoro: 25, short: 5, long: 15, sessionsTotal: 4 };

    // Resolve secondsLeft safely from state
    let secondsLeft = 1500;
    if (typeof timer.secondsLeft === 'number') {
        secondsLeft = timer.secondsLeft;
    } else if (typeof timer.timeLeft === 'number') {
        secondsLeft = timer.timeLeft;
    } else {
        const modeMins = timer.mode === 'short' ? (settings.short || 5) : (timer.mode === 'long' ? (settings.long || 15) : (settings.pomodoro || 25));
        secondsLeft = modeMins * 60;
    }
    secondsLeft = Math.max(0, Math.round(secondsLeft));

    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const timeStr = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    const displayEl = document.getElementById('flow-timer-display');
    if (displayEl) displayEl.innerText = timeStr;

    const mode = timer.mode || 'pomodoro';
    const modeBadge = document.getElementById('flow-mode-badge');
    if (modeBadge) {
        if (mode === 'pomodoro') {
            modeBadge.innerText = 'Deep Focus Session';
            modeBadge.className = 'px-3.5 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-indigo-500/40 bg-indigo-500/20 text-indigo-300';
        } else if (mode === 'short') {
            modeBadge.innerText = 'Short Refresh Break';
            modeBadge.className = 'px-3.5 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-emerald-500/40 bg-emerald-500/20 text-emerald-300';
        } else {
            modeBadge.innerText = 'Long Rest & Recharge';
            modeBadge.className = 'px-3.5 py-1 rounded-full text-xs font-black tracking-wider uppercase border border-cyan-500/40 bg-cyan-500/20 text-cyan-300';
        }
    }

    const sessionEl = document.getElementById('flow-session-label');
    if (sessionEl) {
        const currentSession = (timer.sessionCount !== undefined) ? timer.sessionCount : ((timer.sessionsCompleted || 0) + 1);
        const totalSessions = settings.sessionsTotal || timer.totalSessions || 4;
        sessionEl.innerText = `Session ${currentSession} of ${totalSessions}`;
    }

    const playBtnText = document.getElementById('flow-play-btn-text');
    const playBtnIcon = document.getElementById('flow-play-btn-icon');
    if (playBtnText && playBtnIcon) {
        if (timer.isRunning) {
            playBtnText.innerText = 'Pause Focus';
            playBtnIcon.className = 'fa-solid fa-pause';
        } else {
            playBtnText.innerText = 'Resume Focus';
            playBtnIcon.className = 'fa-solid fa-play';
        }
    }

    // Circular or Bar Progress
    const totalMins = (mode === 'pomodoro' ? (settings.pomodoro || 25) : (mode === 'short' ? (settings.short || 5) : (settings.long || 15)));
    const totalSecs = Math.max(1, totalMins * 60);
    const progressPct = Math.min(100, Math.max(0, ((totalSecs - secondsLeft) / totalSecs) * 100));
    const barEl = document.getElementById('flow-progress-bar');
    if (barEl) barEl.style.width = `${progressPct}%`;
}

function flowToggleTimer() {
    if (typeof toggleTimer === 'function') {
        toggleTimer();
        updateFlowStateDisplay();
    }
}

function flowSkipInterval() {
    if (typeof skipToNextInterval === 'function') {
        skipToNextInterval();
        updateFlowStateDisplay();
    }
}

function toggleFlowFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen().catch(() => {});
        }
    }
}

function editFlowActiveTask() {
    const taskNameEl = document.getElementById('flow-active-task-name');
    const editor = document.getElementById('flow-inline-task-editor');
    const input = document.getElementById('flow-inline-task-input');
    if (editor && input && taskNameEl) {
        input.value = taskNameEl.innerText.trim();
        editor.classList.toggle('hidden');
        if (!editor.classList.contains('hidden')) {
            input.focus();
            input.select();
        }
        return;
    }
    if (!taskNameEl) return;
    if (typeof showNotification === 'function') {
        showNotification('Flow Task', 'Tap the Flow task title inside the focus bar to edit it inline.', 'info');
    }
}

function saveFlowInlineTask() {
    const taskNameEl = document.getElementById('flow-active-task-name');
    const editor = document.getElementById('flow-inline-task-editor');
    const input = document.getElementById('flow-inline-task-input');
    if (input && taskNameEl && input.value.trim()) {
        taskNameEl.innerText = input.value.trim();
        renderFlowQuickTaskPills();
    }
    if (editor) editor.classList.add('hidden');
}

// Global Keyboard Shortcuts (Esc closes, Space pauses/resumes in Flow State)
document.addEventListener('keydown', (e) => {
    if (!isFlowStateActive) return;

    if (e.key === 'Escape') {
        toggleFlowState(false);
    } else if (e.key === ' ' && e.target === document.body) {
        e.preventDefault();
        flowToggleTimer();
    }
});

window.toggleFlowState = toggleFlowState;
window.setAmbientSound = setAmbientSound;
window.setAmbientVolume = setAmbientVolume;
window.flowToggleTimer = flowToggleTimer;
window.flowSkipInterval = flowSkipInterval;
window.toggleFlowFullscreen = toggleFlowFullscreen;
window.editFlowActiveTask = editFlowActiveTask;
window.saveFlowInlineTask = saveFlowInlineTask;
window.flowSetQuickDuration = flowSetQuickDuration;
window.flowToggleBreathingGuide = flowToggleBreathingGuide;
window.selectFlowTaskTarget = selectFlowTaskTarget;
