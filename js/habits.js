// ==========================================
// FocusPulse - Dedicated Habit Flow Section (habits.js)
// ==========================================

const HABIT_CATEGORIES = ['All', 'Health', 'Fitness', 'Productivity', 'Mindfulness', 'Learning'];
const HABIT_EMOJIS = ['💧', '📚', '💪', '⚡', '🧘', '🥗', '🏃', '🎸', '💻', '💤', '🎨', '🍵'];
const HABIT_COLOR_OPTIONS = [
    { key: 'accent', label: 'Accent' },
    { key: 'emerald', label: 'Green', hex: '#10b981', light: '#34d399', dark: '#059669' },
    { key: 'amber', label: 'Yellow', hex: '#f59e0b', light: '#fbbf24', dark: '#d97706' },
    { key: 'rose', label: 'Red', hex: '#ef4444', light: '#f87171', dark: '#dc2626' },
    { key: 'blue', label: 'Blue', hex: '#3b82f6', light: '#60a5fa', dark: '#2563eb' },
    { key: 'violet', label: 'Violet', hex: '#7c3aed', light: '#a78bfa', dark: '#6366f1' }
];

function normalizeHabitColorKey(key) {
    const k = String(key || '').trim().toLowerCase();
    if (k === 'green') return 'emerald';
    if (k === 'yellow') return 'amber';
    if (k === 'red') return 'rose';
    if (k === 'indigo' || k === 'purple') return 'violet';
    if (k === 'sky' || k === 'cyan') return 'blue';
    if (HABIT_COLOR_OPTIONS.some(o => o.key === k)) return k;
    return '';
}

function getLiveMainAccentHex() {
    try {
        const fromCss = getComputedStyle(document.documentElement).getPropertyValue('--v-accent').trim();
        if (fromCss && /^#[0-9a-fA-F]{3,6}$/.test(fromCss)) return fromCss;
    } catch (_) {}
    return (window.appState && window.appState.accentColor) ? window.appState.accentColor : '#6366f1';
}

function getHabitColorTheme(habitOrKey, fallbackIdx = 0) {
    const rawKey = (habitOrKey && typeof habitOrKey === 'object') ? habitOrKey.color : habitOrKey;
    let norm = normalizeHabitColorKey(rawKey);
    if (!norm) {
        const cycle = ['emerald', 'blue', 'amber', 'rose', 'violet', 'accent'];
        norm = cycle[fallbackIdx % cycle.length];
    }
    if (norm === 'accent') {
        const accentHex = getLiveMainAccentHex();
        const variants = typeof window.getMainAccentVariants === 'function'
            ? window.getMainAccentVariants(4)
            : [accentHex, accentHex, accentHex, accentHex];
        const rgb = typeof hexToRgb === 'function' ? hexToRgb(accentHex) : '95, 91, 246';
        return {
            key: 'accent',
            hex: accentHex,
            rgb,
            light: variants[1] || accentHex,
            dark: variants[2] || accentHex,
            fg: '#ffffff',
            grad: `linear-gradient(90deg, ${variants[1] || accentHex}, ${variants[2] || accentHex})`
        };
    }
    const found = HABIT_COLOR_OPTIONS.find(o => o.key === norm) || HABIT_COLOR_OPTIONS[5];
    const rgb = typeof hexToRgb === 'function' ? hexToRgb(found.hex) : '124, 58, 237';
    return {
        key: found.key,
        hex: found.hex,
        rgb,
        light: found.light,
        dark: found.dark,
        fg: '#ffffff',
        grad: `linear-gradient(90deg, ${found.light}, ${found.dark})`
    };
}
window.getHabitColorTheme = getHabitColorTheme;

function getHabitAccentPalette() {
    const accentHex = getLiveMainAccentHex();
    return [accentHex, '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#7c3aed'];
}

let habitWeekOffset = 0;
let selectedHabitCategory = 'All';
let selectedNewHabitEmoji = '💧';
let selectedNewHabitColor = 'accent';
let habitPendingDeleteId = null;

function getHabitWeekDays() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = formatDateKey(today);
    const startOfCurrentWeek = getStartOfWeek(today);
    const startOfSelectedWeek = addDays(startOfCurrentWeek, habitWeekOffset * 7);

    return Array.from({ length: 7 }, (_, i) => {
        const date = addDays(startOfSelectedWeek, i);
        const key = formatDateKey(date);
        return {
            date,
            key,
            dayName: date.toLocaleDateString('en-US', { weekday: 'short' }),
            dayNumber: date.getDate(),
            monthDay: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            isToday: key === todayKey,
            isFuture: date > today
        };
    });
}

function calcHabitStats(habit) {
    const logs = (habit && habit.logs) ? habit.logs : {};
    const markedDates = Object.keys(logs).filter(k => logs[k] === true).sort();
    const totalCompletedDays = markedDates.length;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = formatDateKey(today);

    // Starting date: earliest of habit.startDate, habit.createdAt, first marked date, or today
    let startDateKey = habit ? (habit.startDate || habit.createdAt) : null;
    if (!startDateKey && markedDates.length > 0) {
        startDateKey = markedDates[0];
    }
    if (!startDateKey) {
        startDateKey = todayKey;
    }
    if (typeof startDateKey === 'number') {
        startDateKey = formatDateKey(new Date(startDateKey));
    }

    if (totalCompletedDays === 0) {
        return {
            totalCompletedDays: 0,
            currentStreak: 0,
            longestStreak: 0,
            missedDays: 0,
            startDate: startDateKey
        };
    }

    // Weekly-target allowed missed days: (7 - targetPerWeek), e.g. target 5 -> 2 allowed misses/week
    const target = Math.max(1, Math.min(7, parseInt(habit ? habit.targetPerWeek : 5, 10) || 5));
    const maxAllowedMisses = Math.max(0, 7 - target);

    const startDFromProp = new Date(startDateKey + 'T00:00:00');
    const firstMarkD = new Date(markedDates[0] + 'T00:00:00');
    const startD = firstMarkD < startDFromProp ? firstMarkD : startDFromProp;

    const computeStreakFromAnchor = (anchorDate, skipUnmarkedAnchor = false) => {
        if (!anchorDate || anchorDate < startD) return 0;
        let streak = 0;
        let d = new Date(anchorDate);
        const weekMissMap = {};
        let trailingMisses = 0;
        let seenMark = false;

        while (d >= startD) {
            const k = formatDateKey(d);
            const wk = formatDateKey(getStartOfWeek(d));
            if (logs[k] === true) {
                streak++;
                seenMark = true;
            } else if (!(skipUnmarkedAnchor && d.getTime() === anchorDate.getTime())) {
                // Only past unmarked days inside active span consume weekly miss budget
                weekMissMap[wk] = (weekMissMap[wk] || 0) + 1;
                if (weekMissMap[wk] > maxAllowedMisses) {
                    break;
                }
                if (!seenMark) {
                    trailingMisses++;
                    if (trailingMisses > maxAllowedMisses) break;
                }
            }
            d = addDays(d, -1);
        }
        return streak;
    };

    const currentStreak = computeStreakFromAnchor(today, true);
    let longestStreak = currentStreak;
    for (let i = 0; i < markedDates.length; i++) {
        const md = new Date(markedDates[i] + 'T00:00:00');
        if (md <= today) {
            const s = computeStreakFromAnchor(md, false);
            if (s > longestStreak) longestStreak = s;
        }
    }

    const totalDaysElapsed = Math.max(0, Math.round((today - startD) / (1000 * 60 * 60 * 24)) + 1);
    const missedDays = Math.max(0, totalDaysElapsed - totalCompletedDays);

    return {
        totalCompletedDays,
        currentStreak,
        longestStreak,
        missedDays,
        startDate: startDateKey
    };
}

function calcHabitCurrentStreak(habitOrLogs, targetPerWeek) {
    if (habitOrLogs && typeof habitOrLogs === 'object' && habitOrLogs.logs) {
        return calcHabitStats(habitOrLogs).currentStreak;
    }
    return calcHabitStats({ logs: habitOrLogs, targetPerWeek }).currentStreak;
}

function calcHabitBestStreak(habitOrLogs, currentStreak = 0) {
    if (habitOrLogs && typeof habitOrLogs === 'object' && habitOrLogs.logs) {
        const stats = calcHabitStats(habitOrLogs);
        return Math.max(stats.longestStreak, currentStreak);
    }
    const stats = calcHabitStats({ logs: habitOrLogs });
    return Math.max(stats.longestStreak, currentStreak);
}

function toggleHabitDayCheck(habitId, dateKey, isFuture) {
    if (isFuture) {
        showNotification("Future Date", "Cannot log habit completion for future dates!", "warning");
        return;
    }
    const habit = (window.appState.habits || []).find(h => h.id === habitId);
    if (!habit) return;
    if (!habit.logs) habit.logs = {};
    if (!habit.logMeta || typeof habit.logMeta !== 'object') habit.logMeta = {};
    const now = Date.now();
    const todayKey = formatDateKey(new Date());
    let nextCompleted = false;
    if (habit.logs[dateKey]) {
        delete habit.logs[dateKey];
        nextCompleted = false;
        if (dateKey === todayKey) {
            habit.completedToday = false;
            habit.completedAt = null;
        }
    } else {
        habit.logs[dateKey] = true;
        nextCompleted = true;
        if (dateKey === todayKey) {
            habit.completedToday = true;
            habit.completedAt = now;
        }
    }
    habit.logMeta[dateKey] = { completed: nextCompleted, updatedAt: now };
    habit.updatedAt = now;
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('habit_check', habitId, dateKey, {
            completed: nextCompleted,
            dateKey,
            updatedAt: now
        });
    }
    // Habits are preserved permanently without auto-sweeping
    if (typeof window.playUiSound === 'function') {
        window.playUiSound(habit.logs[dateKey] ? 'check' : 'tap');
    }
    if (typeof window.fpTriggerMarkingPulse === 'function') {
        window.fpTriggerMarkingPulse('habit', habitId, Boolean(habit.logs[dateKey]), dateKey);
    }
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity(`Habit: ${habit.name}`);
    } else {
        saveState();
    }
    window.updateUI();
    if (typeof showNotification === 'function') {
        const streakAfter = calcHabitCurrentStreak(habit);
        if (habit.logs[dateKey]) {
            const sub = streakAfter > 0 ? `${streakAfter}d streak active` : 'Checked off for ' + dateKey;
            showNotification(`Habit Done: ${habit.name}`, sub, 'habit', false, true);
        } else {
            showNotification('Habit Unchecked', `Unmarked "${habit.name}".`, 'info', false, true);
        }
    }
}

function setHabitCategoryFilter(category) {
    selectedHabitCategory = category;
    renderHabitsSection();
}

function changeHabitWeekOffset(delta) {
    if (delta === 0) {
        habitWeekOffset = 0;
    } else {
        habitWeekOffset = Math.min(0, habitWeekOffset + delta);
    }
    renderHabitsSection();
}

function markAllHabitsToday() {
    const todayKey = formatDateKey(new Date());
    const now = Date.now();
    const habits = window.appState.habits || [];
    const batchSpecs = [];
    let newlyMarkedCount = 0;

    habits.forEach(h => {
        if (!h.logs) h.logs = {};
        if (!h.logMeta || typeof h.logMeta !== 'object') h.logMeta = {};
        const wasDone = Boolean(h.logs[todayKey]);
        h.logs[todayKey] = true;
        h.completedToday = true;
        if (!wasDone) {
            h.completedAt = now;
            h.updatedAt = now;
            h.logMeta[todayKey] = { completed: true, updatedAt: now };
            newlyMarkedCount++;
            batchSpecs.push({
                kind: 'habit_check',
                recordId: h.id,
                dateKey: todayKey,
                payload: {
                    completed: true,
                    dateKey: todayKey,
                    updatedAt: now
                }
            });
        }
    });

    if (typeof window.playUiSound === 'function') {
        window.playUiSound('check');
    }
    // Paint habit checkboxes & KPIs immediately before background persistence/cross-view refresh
    if (typeof renderHabitsSection === 'function') {
        renderHabitsSection();
    }
    if (typeof showNotification === 'function') {
        showNotification(
            "All Habits Completed!",
            newlyMarkedCount > 0 ? "Awesome! Every habit for today is marked complete." : "All habits for today are already complete.",
            "success"
        );
    }

    const finalizeBatch = () => {
        if (batchSpecs.length > 0) {
            if (typeof window.fpRecordBatchMutations === 'function') {
                window.fpRecordBatchMutations(batchSpecs);
            } else if (typeof window.fpRecordMutation === 'function') {
                batchSpecs.forEach(s => window.fpRecordMutation(s.kind, s.recordId, s.dateKey, s.payload));
            }
        }
        if (typeof notifyHabitTaskWaterActivity === 'function') {
            notifyHabitTaskWaterActivity("All Habits Completed");
        } else {
            saveState();
        }
        if (typeof window.updateUI === 'function') {
            window.updateUI();
        }
    };

    if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => setTimeout(finalizeBatch, 0));
    } else {
        setTimeout(finalizeBatch, 0);
    }
}

function resetSampleHabitsData() {
    window.appState.habits = generateSampleHabits();
    habitWeekOffset = 0;
    selectedHabitCategory = 'All';
    saveState();
    window.updateUI();
    showNotification("Sample Habits Restored", "Habit tracker has been reset to sample routines.", "info");
}

let editingHabitId = null;

function openEditHabitModal(habitId) {
    const habit = (window.appState.habits || []).find(h => h.id === habitId);
    if (!habit) return;
    editingHabitId = habitId;
    const modal = document.getElementById('habit-add-modal');
    if (!modal) return;
    const titleEl = modal.querySelector('h3');
    if (titleEl) titleEl.innerHTML = '<i class="fa-solid fa-pen text-indigo-500"></i> Edit Habit';
    document.getElementById('new-habit-name-input').value = habit.name || '';
    const catInput = document.getElementById('new-habit-category-input');
    if (catInput) catInput.value = habit.category || 'Health';
    const targetInput = document.getElementById('new-habit-target-input');
    if (targetInput) targetInput.value = habit.targetPerWeek || 5;
    const targetLbl = document.getElementById('new-habit-target-label');
    if (targetLbl) targetLbl.innerText = `${habit.targetPerWeek || 5} days`;
    selectedNewHabitEmoji = habit.icon || '💧';
    selectedNewHabitColor = normalizeHabitColorKey(habit.color) || 'violet';
    renderHabitModalPickers();
    modal.classList.remove('hidden');
}

function promptRestoreStreakConfirmation() {
    if (typeof evaluateStreakCalendar === 'function') {
        evaluateStreakCalendar();
        renderHabitsSection();
    }
}

function openAddHabitModal() {
    editingHabitId = null;
    const modalTitle = document.querySelector("#habit-add-modal h3");
    if (modalTitle) modalTitle.innerHTML = "<i class='fa-solid fa-plus text-indigo-500'></i> Add New Habit";
    const modal = document.getElementById('habit-add-modal');
    if (!modal) return;
    document.getElementById('new-habit-name-input').value = '';
    document.getElementById('new-habit-target-input').value = 5;
    document.getElementById('new-habit-target-label').innerText = '5 days';
    selectedNewHabitEmoji = '💧';
    selectedNewHabitColor = HABIT_COLOR_OPTIONS[(window.appState.habits || []).length % HABIT_COLOR_OPTIONS.length].key;
    renderHabitModalPickers();
    modal.classList.remove('hidden');
}

function closeAddHabitModal() {
    const modal = document.getElementById('habit-add-modal');
    if (modal) modal.classList.add('hidden');
}

function selectHabitEmoji(emoji) {
    selectedNewHabitEmoji = emoji;
    renderHabitModalPickers();
}

function selectHabitColor(colorKey) {
    selectedNewHabitColor = normalizeHabitColorKey(colorKey) || 'accent';
    renderHabitModalPickers();
}
window.selectHabitColor = selectHabitColor;

function updateHabitTargetLabel(val) {
    const lbl = document.getElementById('new-habit-target-label');
    if (lbl) lbl.innerText = `${val} day${Number(val) > 1 ? 's' : ''}`;
}

function renderHabitModalPickers() {
    const emojiContainer = document.getElementById('habit-emoji-picker');
    if (emojiContainer) {
        emojiContainer.innerHTML = HABIT_EMOJIS.map(emoji => `
            <button type="button" data-fp-click="selectHabitEmoji" data-fp-arg0="${emoji}" class="h-10 rounded-xl text-lg flex items-center justify-center border transition ${
                selectedNewHabitEmoji === emoji
                    ? 'border-indigo-500 bg-indigo-500/25 scale-105 shadow-sm'
                    : 'border-white/50 dark:border-white/10 bg-white/50 dark:bg-white/5 hover:bg-white/80'
            }">${emoji}</button>
        `).join('');
    }
    const colorContainer = document.getElementById('habit-color-picker');
    if (colorContainer) {
        colorContainer.innerHTML = HABIT_COLOR_OPTIONS.map(opt => {
            const isSel = selectedNewHabitColor === opt.key;
            const previewTheme = getHabitColorTheme(opt.key);
            return `
                <button type="button" data-fp-click="selectHabitColor" data-fp-arg0="${opt.key}"
                    class="fp-color-swatch-btn h-9 rounded-xl flex items-center justify-center gap-1 border text-[10px] font-extrabold transition ${
                        isSel ? 'ring-2 ring-offset-2 ring-white dark:ring-offset-[#0c0d14] scale-105 shadow-md' : 'opacity-85 hover:opacity-100'
                    }"
                    style="background:${previewTheme.hex};color:#ffffff;border-color:rgba(255,255,255,0.32);"
                    title="${opt.label}">
                    ${isSel ? '<i class="fa-solid fa-check text-[10px]"></i>' : `<span>${opt.label.slice(0, 3)}</span>`}
                </button>
            `;
        }).join('');
    }
}

function handleAddHabitSubmit(e) {
    e.preventDefault();
    const nameInput = document.getElementById('new-habit-name-input');
    const catInput = document.getElementById('new-habit-category-input');
    const targetInput = document.getElementById('new-habit-target-input');
    const name = (nameInput ? nameInput.value : '').trim();
    if (!name) return;

    if (!Array.isArray(window.appState.habits)) window.appState.habits = [];

    if (editingHabitId) {
        const habit = window.appState.habits.find(h => h.id === editingHabitId);
        if (habit) {
            habit.name = name;
            habit.category = catInput ? catInput.value : 'Health';
            habit.color = selectedNewHabitColor || habit.color || 'violet';
            habit.icon = selectedNewHabitEmoji;
            habit.targetPerWeek = Number(targetInput ? targetInput.value : 5) || 5;
            habit.updatedAt = Date.now();
            if (typeof window.fpRecordMutation === 'function') {
                window.fpRecordMutation('habit_upsert', habit.id, null, JSON.parse(JSON.stringify(habit)));
            }
            showNotification("Habit Updated", `Saved changes to "${habit.name}".`, "success");
        }
        editingHabitId = null;
    } else {
        const todayKey = formatDateKey(new Date());
        const newHabit = {
            id: 'h-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
            name,
            category: catInput ? catInput.value : 'Health',
            color: selectedNewHabitColor || 'accent',
            icon: selectedNewHabitEmoji,
            targetPerWeek: Number(targetInput ? targetInput.value : 5) || 5,
            startDate: todayKey,
            createdAt: todayKey,
            updatedAt: Date.now(),
            logs: {},
            logMeta: {}
        };
        window.appState.habits.unshift(newHabit);
        if (typeof window.fpRecordMutation === 'function') {
            window.fpRecordMutation('habit_upsert', newHabit.id, null, JSON.parse(JSON.stringify(newHabit)));
        }
        showNotification("Habit Created", `Added "${newHabit.name}" to your Habit Flow tracker!`, "success");
    }
    if (typeof notifyHabitTaskWaterActivity === 'function') {
        notifyHabitTaskWaterActivity("Habit created/updated");
    }
    saveState();
    closeAddHabitModal();
    renderHabitsSection();
    if (typeof window.updateUI === 'function') window.updateUI();
}

function promptDeleteHabit(habitId) {
    const habit = (window.appState.habits || []).find(h => h.id === habitId);
    if (!habit) return;
    habitPendingDeleteId = habitId;
    const titleEl = document.getElementById('delete-habit-modal-name');
    if (titleEl) titleEl.innerText = `Delete "${habit.name}"?`;
    const modal = document.getElementById('habit-delete-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeDeleteHabitModal() {
    habitPendingDeleteId = null;
    const modal = document.getElementById('habit-delete-modal');
    if (modal) modal.classList.add('hidden');
}

function confirmDeleteHabitAction() {
    if (!habitPendingDeleteId) return;
    const delId = habitPendingDeleteId;
    const habit = (window.appState.habits || []).find(h => h.id === delId);
    window.appState.habits = (window.appState.habits || []).filter(h => h.id !== delId);
    if (!window.appState.tombstones || typeof window.appState.tombstones !== 'object') window.appState.tombstones = {};
    if (!window.appState.tombstones.habits || typeof window.appState.tombstones.habits !== 'object') window.appState.tombstones.habits = {};
    window.appState.tombstones.habits[String(delId)] = Date.now();
    if (typeof window.fpRecordMutation === 'function') {
        window.fpRecordMutation('habit_delete', delId, null, null, true);
    }
    saveState();
    closeDeleteHabitModal();
    renderHabitsSection();
    if (habit) showNotification("Habit Removed", `Deleted "${habit.name}".`, "info");
}

function renderHabitsSection() {
    const habits = window.appState.habits || [];
    const weekDays = getHabitWeekDays();
    const todayKey = formatDateKey(new Date());

    const enriched = habits.map(h => {
        const logs = h.logs || {};
        const currentStreak = calcHabitCurrentStreak(h);
        const bestStreak = calcHabitBestStreak(h, currentStreak);
        const weeklyCompletions = weekDays.reduce((acc, d) => acc + (logs[d.key] ? 1 : 0), 0);
        const target = h.targetPerWeek || 5;
        const weeklyProgress = Math.min(100, Math.round((weeklyCompletions / target) * 100));
        return { ...h, logs, currentStreak, bestStreak, weeklyCompletions, targetPerWeek: target, weeklyProgress };
    });

    const filtered = selectedHabitCategory === 'All'
        ? enriched
        : enriched.filter(h => h.category === selectedHabitCategory);

    // KPI Calculations
    const totalHabits = enriched.length;
    const completedToday = enriched.filter(h => h.logs[todayKey]).length;
    const todayPercent = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;
    const longestActiveStreak = totalHabits > 0 ? Math.max(0, ...enriched.map(h => h.currentStreak)) : 0;

    const dailyBreakdown = weekDays.map(day => {
        const count = enriched.filter(h => h.logs[day.key]).length;
        const percent = totalHabits > 0 ? Math.round((count / totalHabits) * 100) : 0;
        return { ...day, count, total: totalHabits, percent };
    });

    const totalCheckinsThisWeek = dailyBreakdown.reduce((sum, d) => sum + d.count, 0);
    const totalTargetThisWeek = enriched.reduce((sum, h) => sum + h.targetPerWeek, 0);
    const weeklyRate = totalTargetThisWeek > 0 ? Math.min(100, Math.round((totalCheckinsThisWeek / totalTargetThisWeek) * 100)) : 0;

    // Update KPI DOM with smooth numeric counter + pop transitions
    window._fpHabitKpiPrev = window._fpHabitKpiPrev || {};
    const prevKpi = window._fpHabitKpiPrev;
    const setHabitKpiVal = (el, key, nextNum, suffix = '', popCls = 'fp-val-pop') => {
        if (!el) return;
        const hadPrev = prevKpi[key] !== undefined;
        const prevNum = hadPrev ? prevKpi[key] : nextNum;
        if (hadPrev && prevNum !== nextNum && typeof window.fpAnimateCountText === 'function') {
            window.fpAnimateCountText(el, prevNum, nextNum, suffix);
            if (window.fpCanAnimate && window.fpCanAnimate()) {
                el.classList.remove(popCls);
                void el.offsetWidth;
                el.classList.add(popCls);
            }
        } else {
            el.innerText = `${nextNum}${suffix}`;
        }
        prevKpi[key] = nextNum;
    };

    const elTodayCount = document.getElementById('habit-kpi-today-count');
    const elTodayTotal = document.getElementById('habit-kpi-today-total');
    const elTodayPct = document.getElementById('habit-kpi-today-pct');
    const elTodayBar = document.getElementById('habit-kpi-today-bar');
    setHabitKpiVal(elTodayCount, 'todayCount', completedToday, '');
    if (elTodayTotal) elTodayTotal.innerText = `/ ${totalHabits} completed`;
    setHabitKpiVal(elTodayPct, 'todayPct', todayPercent, '%');
    if (elTodayBar) elTodayBar.style.width = `${todayPercent}%`;

    const elWeeklyRate = document.getElementById('habit-kpi-weekly-rate');
    const elWeeklyBar = document.getElementById('habit-kpi-weekly-bar');
    setHabitKpiVal(elWeeklyRate, 'weeklyRate', weeklyRate, '%');
    if (elWeeklyBar) elWeeklyBar.style.width = `${weeklyRate}%`;

    const elBestStreak = document.getElementById('habit-kpi-best-streak');
    setHabitKpiVal(elBestStreak, 'bestStreak', longestActiveStreak, '');

    const elCheckins = document.getElementById('habit-kpi-checkins');
    const elDateRange = document.getElementById('habit-kpi-date-range');
    const elWeekLabel = document.getElementById('habit-week-range-label');
    const elChartRange = document.getElementById('habit-chart-range-badge');
    const rangeStr = `${weekDays[0].monthDay} – ${weekDays[6].monthDay}`;
    setHabitKpiVal(elCheckins, 'checkins', totalCheckinsThisWeek, '');
    if (elDateRange) elDateRange.innerText = rangeStr;
    if (elWeekLabel) elWeekLabel.innerText = rangeStr;
    if (elChartRange) elChartRange.innerText = rangeStr;

    const elTodayMobPct = document.getElementById('habit-kpi-today-mob-pct');
    const elWeeklyMobPct = document.getElementById('habit-kpi-weekly-mob-pct');
    const elStreakMobVal = document.getElementById('habit-kpi-streak-mob-val');
    const elCheckinsMobVal = document.getElementById('habit-kpi-checkins-mob-val');
    if (elTodayMobPct) elTodayMobPct.innerText = `${todayPercent}% (${completedToday}/${totalHabits})`;
    setHabitKpiVal(elWeeklyMobPct, 'mobWeeklyRate', weeklyRate, '%');
    setHabitKpiVal(elStreakMobVal, 'mobBestStreak', longestActiveStreak, 'd');
    setHabitKpiVal(elCheckinsMobVal, 'mobCheckins', totalCheckinsThisWeek, '');

    const btnJumpToday = document.getElementById('habit-jump-today-btn');
    if (btnJumpToday) {
        if (habitWeekOffset !== 0) btnJumpToday.classList.remove('hidden');
        else btnJumpToday.classList.add('hidden');
    }

    // Category filter pills (Main Accent on active + horizontal slider triangles/fade on overflow)
    const catContainer = document.getElementById('habit-category-pills');
    if (catContainer) {
        catContainer.innerHTML = HABIT_CATEGORIES.map(cat => {
            const active = selectedHabitCategory === cat;
            return `<button data-fp-click="setHabitCategoryFilter" data-fp-arg0="${cat}" class="px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 ${
                active
                    ? 'v-accent-btn shadow-sm'
                    : 'bg-white/50 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-white/80'
            }">${cat}</button>`;
        }).join('');
        requestAnimationFrame(() => {
            if (typeof updateHorizontalSliderControls === 'function') {
                updateHorizontalSliderControls('habit-category-pills', 'habit-cat-slider-prev', 'habit-cat-slider-next');
            }
        });
    }

    // Table Header Days (Today pill follows Main Accent; compact columns for 60% full-view split)
    const theadRow = document.getElementById('habit-table-header-row');
    if (theadRow) {
        theadRow.innerHTML = `
            <th class="py-3 pl-3.5 pr-2 w-44 text-left">Habit & Weekly Target</th>
            ${weekDays.map(day => `
                <th class="py-2 px-1 text-center w-9">
                    <div class="inline-flex flex-col items-center justify-center px-1.5 py-1 rounded-xl ${
                        day.isToday ? 'shadow-md' : ''
                    }" style="${day.isToday ? 'background:var(--v-accent);color:var(--v-accent-fg);' : ''}">
                        <span class="text-[8.5px] font-bold uppercase tracking-wider opacity-80">${day.dayName}</span>
                        <span class="text-[11px] font-extrabold mt-0.5">${day.dayNumber}</span>
                    </div>
                </th>
            `).join('')}
            <th class="py-3 px-2 text-center w-16">Streak</th>
            <th class="py-3 px-2 text-center w-24">Goal</th>
            <th class="py-3 pl-1 pr-3 text-right w-14"></th>
        `;
    }

    // Table Body Rows
    const tbody = document.getElementById('habit-table-body');
    if (tbody) {
        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="11" class="py-10 text-center">
                        <div class="max-w-xs mx-auto space-y-2">
                            <p class="text-sm font-bold text-slate-800 dark:text-white">No habits in this view</p>
                            <p class="text-xs text-slate-600 dark:text-slate-400">Add a daily habit or switch category filters to track your consistency.</p>
                            <button data-fp-click="openAddHabitModal" class="v-accent-btn mt-2 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl transition">
                                <i class="fa-solid fa-plus"></i> Add First Habit
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            window._fpHabitGoalPrevMap = window._fpHabitGoalPrevMap || {};
            const prevGoalMap = window._fpHabitGoalPrevMap;
            const matchHabitPulse = (typeof window.fpMatchRecentMarkPulse === 'function')
                ? window.fpMatchRecentMarkPulse
                : () => null;
            tbody.innerHTML = filtered.map((habit, idx) => {
                const hTheme = getHabitColorTheme(habit, idx);
                const goalMet = habit.weeklyCompletions >= habit.targetPerWeek;
                const habitRowPulse = matchHabitPulse('habit', habit.id);
                const rowSweepCls = (habitRowPulse && habitRowPulse.checked) ? 'fp-row-flow-sweep' : '';
                const startGoalPct = prevGoalMap[habit.id] !== undefined ? prevGoalMap[habit.id] : habit.weeklyProgress;
                return `
                    <tr id="habit-row-${habit.id}" class="group hover:bg-white/40 dark:hover:bg-white/5 transition border-b border-white/30 dark:border-white/10 last:border-b-0 ${rowSweepCls}">
                        <td class="py-2.5 pl-3.5 pr-2">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div class="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0 border" style="background:rgba(${hTheme.rgb},0.14);border-color:rgba(${hTheme.rgb},0.34);">
                                    ${habit.icon || '⚡'}
                                </div>
                                <div class="min-w-0">
                                    <p class="font-bold text-xs text-slate-900 dark:text-white truncate max-w-[140px]">${escapeHtml(habit.name)}</p>
                                    <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                        <span class="text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md bg-white/60 dark:bg-white/10 text-slate-700 dark:text-slate-300">${escapeHtml(habit.category)}</span>
                                        <span class="text-[9.5px] text-slate-600 dark:text-slate-400 font-medium">${habit.targetPerWeek}d/wk</span>
                                    </div>
                                </div>
                            </div>
                        </td>
                        ${weekDays.map(day => {
                            const isCompleted = !!habit.logs[day.key];
                            const dayPulse = matchHabitPulse('habit', habit.id, day.key);
                            const dayAnimCls = dayPulse ? (dayPulse.checked ? 'fp-mark-flow-check' : 'fp-mark-flow-uncheck') : '';
                            return `
                                <td class="py-2 px-1 text-center">
                                    <button data-fp-click="toggleHabitDayCheck" data-fp-arg0="${habit.id}" data-fp-arg1="${day.key}" data-fp-arg2="${day.isFuture}" data-fp-argtypes="str,str,bool"
                                        ${day.isFuture ? 'disabled' : ''}
                                        aria-pressed="${isCompleted ? 'true' : 'false'}"
                                        data-fp-checked="${isCompleted ? 'true' : 'false'}"
                                        title="Mark ${escapeHtml(habit.name)} for ${day.dayName} (${day.key})"
                                        class="w-8 h-8 rounded-xl inline-flex items-center justify-center transition-all duration-200 ${dayAnimCls} ${
                                            day.isFuture
                                                ? 'bg-slate-200/40 dark:bg-white/5 border border-white/20 opacity-30 cursor-not-allowed'
                                                : isCompleted
                                                ? 'fp-habit-checked-btn text-white shadow-md scale-100 hover:opacity-90 active:scale-90'
                                                : 'bg-white/70 dark:bg-white/10 border border-slate-300/70 dark:border-white/15 text-transparent hover:border-indigo-400 active:scale-95'
                                        }"
                                        style="${!day.isFuture && isCompleted ? `--fp-checked-bg:${hTheme.hex};--fp-checked-fg:${hTheme.fg};background:${hTheme.hex};color:${hTheme.fg};border-color:${hTheme.hex};box-shadow:0 4px 12px rgba(${hTheme.rgb},0.34);` : ''}">
                                        <i class="fa-solid fa-check text-[11px] transition-transform ${isCompleted ? 'scale-100' : 'scale-0'}"></i>
                                    </button>
                                </td>
                            `;
                        }).join('')}
                        <td class="py-2.5 px-2 text-center">
                            <div class="inline-flex flex-col items-center">
                                <div class="flex items-center gap-1 font-extrabold text-[11px] ${habit.currentStreak > 0 ? 'text-amber-500' : 'text-slate-400'}">
                                    <i class="fa-solid fa-fire"></i>
                                    <span>${habit.currentStreak}d</span>
                                </div>
                                <span class="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">Best: ${habit.bestStreak}d</span>
                            </div>
                        </td>
                        <td class="py-2.5 px-2">
                            <div class="flex flex-col gap-1">
                                <div class="flex items-center justify-between text-[10.5px]">
                                    <span class="font-bold text-slate-800 dark:text-slate-200">${habit.weeklyCompletions}/${habit.targetPerWeek}</span>
                                    <span class="font-extrabold ${goalMet ? 'text-emerald-500' : 'text-slate-500 dark:text-slate-400'}">${habit.weeklyProgress}%</span>
                                </div>
                                <div class="w-full h-1.5 rounded-full overflow-hidden bg-white/60 dark:bg-white/10">
                                    <div class="h-full rounded-full fp-anim-bar" data-fp-bar-key="${habit.id}" data-fp-bar-target="${habit.weeklyProgress}" style="width: ${startGoalPct}%; background: ${hTheme.grad};"></div>
                                </div>
                            </div>
                        </td>
                        <td class="py-2.5 pl-1 pr-3 text-right whitespace-nowrap">
                            <div class="inline-flex items-center gap-0.5">
                                <button type="button" data-fp-click="openEditHabitModal" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition" title="Edit Habit" aria-label="Edit Habit">
                                    <i class="fa-solid fa-pen text-[11px]"></i>
                                </button>
                                <button type="button" data-fp-click="shareHabitProgress" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition" title="Share Habit Progress" aria-label="Share Habit Progress">
                                    <i class="fa-solid fa-share-nodes text-[11px]"></i>
                                </button>
                                <button data-fp-click="promptDeleteHabit" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition" title="Delete Habit">
                                    <i class="fa-solid fa-trash-can text-[11px]"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
            if (typeof window.fpAnimateBarValues === 'function') {
                window.fpAnimateBarValues(tbody, prevGoalMap, 'width');
            }
        }
    }


    // Mobile Habit Cards View (Full-width 2-row layout, NO horizontal slider)
    const mobileList = document.getElementById('habit-mobile-list');
    if (mobileList) {
        if (filtered.length === 0) {
            mobileList.innerHTML = `
                <div class="p-8 text-center glass-panel rounded-2xl border border-white/40 dark:border-white/10 space-y-2">
                    <p class="text-sm font-bold text-slate-800 dark:text-white">No habits in this view</p>
                    <p class="text-xs text-slate-600 dark:text-slate-400">Add a daily habit or change filter categories.</p>
                    <button data-fp-click="openAddHabitModal" class="mt-2 inline-flex items-center gap-1.5 text-xs font-bold v-accent-btn px-3.5 py-2 rounded-xl">
                        <i class="fa-solid fa-plus"></i> Add First Habit
                    </button>
                </div>
            `;
        } else {
            const matchMobHabitPulse = (typeof window.fpMatchRecentMarkPulse === 'function')
                ? window.fpMatchRecentMarkPulse
                : () => null;
            mobileList.innerHTML = filtered.map((habit, idx) => {
                const hTheme = getHabitColorTheme(habit, idx);
                const goalMet = habit.weeklyCompletions >= habit.targetPerWeek;
                const habitRowPulse = matchMobHabitPulse('habit', habit.id);
                const mobRowSweepCls = (habitRowPulse && habitRowPulse.checked) ? 'fp-row-flow-sweep' : '';
                return `
                    <div id="habit-mobile-card-${escapeHtml(habit.id)}" class="glass-panel p-3.5 rounded-2xl border border-white/50 dark:border-white/10 space-y-3 bg-white/40 dark:bg-white/[0.04] shadow-sm ${mobRowSweepCls}">
                        <!-- Row 1: Habit Info (Icon : Title as habit name, Subtitle as category and target) -->
                        <div class="flex items-center justify-between gap-2.5">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div class="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 border" style="background:rgba(${hTheme.rgb},0.14);border-color:rgba(${hTheme.rgb},0.34);">
                                    ${escapeHtml(habit.icon || '⚡')}
                                </div>
                                <div class="min-w-0">
                                    <h4 class="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white truncate leading-tight">${escapeHtml(habit.name)}</h4>
                                    <p class="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                        <span>${escapeHtml(habit.category)}</span>
                                        <span class="mx-1">•</span>
                                        <span>Target: ${Number(habit.targetPerWeek) || 1}d/wk</span>
                                    </p>
                                </div>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0">
                                <div class="flex items-center gap-1 font-extrabold text-xs ${habit.currentStreak > 0 ? 'text-amber-500' : 'text-slate-400'}">
                                    <i class="fa-solid fa-fire text-[11px]"></i>
                                    <span>${Number(habit.currentStreak) || 0}d</span>
                                </div>
                                <button type="button" data-fp-click="openEditHabitModal" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 text-slate-400 hover:text-indigo-500 transition" title="Edit Habit" aria-label="Edit Habit">
                                    <i class="fa-solid fa-pen text-xs"></i>
                                </button>
                                <button type="button" data-fp-click="shareHabitProgress" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 text-slate-400 hover:text-indigo-500 transition" title="Share Habit" aria-label="Share Habit">
                                    <i class="fa-solid fa-share-nodes text-xs"></i>
                                </button>
                                <button type="button" data-fp-click="promptDeleteHabit" data-fp-arg0="${escapeHtml(habit.id)}" class="p-1.5 text-slate-400 hover:text-rose-500 transition" title="Delete Habit" aria-label="Delete Habit">
                                    <i class="fa-solid fa-trash-can text-xs"></i>
                                </button>
                            </div>
                        </div>

                        <!-- Row 2: Ticking for week in single row (Guaranteed 7-day single row, NO slider, date as half-transparent inside icon) -->
                        <div class="habit-days-row w-full select-none pt-1" style="display: grid !important; grid-template-columns: repeat(7, minmax(0, 1fr)) !important; gap: 4px !important; width: 100% !important;">
                            ${weekDays.map(day => {
                                const isCompleted = !!habit.logs[day.key];
                                const dayPulse = matchMobHabitPulse('habit', habit.id, day.key);
                                const dayAnimCls = dayPulse ? (dayPulse.checked ? 'fp-mark-flow-check' : 'fp-mark-flow-uncheck') : '';
                                return `
                                    <div class="flex flex-col items-center gap-1">
                                        <span class="text-[9px] font-extrabold uppercase tracking-wider ${day.isToday ? 'font-black' : 'text-slate-500 dark:text-slate-400'}" style="${day.isToday ? `color:${hTheme.hex}` : ''}">${day.dayName.slice(0, 3)}</span>
                                        <button type="button"
                                            data-fp-click="toggleHabitDayCheck" data-fp-arg0="${habit.id}" data-fp-arg1="${day.key}" data-fp-arg2="${day.isFuture}" data-fp-argtypes="str,str,bool"
                                            ${day.isFuture ? 'disabled' : ''}
                                            aria-pressed="${isCompleted ? 'true' : 'false'}"
                                            data-fp-checked="${isCompleted ? 'true' : 'false'}"
                                            title="${escapeHtml(habit.name)} - ${day.dayName} (${day.dayNumber})"
                                            class="relative w-full aspect-square max-w-[44px] max-h-[44px] rounded-xl flex items-center justify-center transition-all duration-200 ${dayAnimCls} ${
                                                day.isFuture
                                                    ? 'bg-slate-200/40 dark:bg-white/5 border border-white/20 opacity-30 cursor-not-allowed'
                                                    : isCompleted
                                                    ? 'fp-habit-checked-btn text-white shadow-md active:scale-95'
                                                    : 'bg-white/70 dark:bg-white/10 border border-slate-300/70 dark:border-white/15 active:scale-95'
                                            }"
                                            style="${!day.isFuture && isCompleted ? `--fp-checked-bg:${hTheme.hex};--fp-checked-fg:${hTheme.fg};background:${hTheme.hex};color:${hTheme.fg};border-color:${hTheme.hex};` : ''}${day.isToday ? `box-shadow:0 0 0 2px rgba(${hTheme.rgb},0.50);` : ''}">
                                            
                                            <!-- Date as half transparent inside icon on marked and unmarked -->
                                            <span class="text-xs font-black select-none pointer-events-none transition-opacity ${
                                                isCompleted
                                                    ? 'opacity-50 text-white'
                                                    : 'opacity-50 text-slate-800 dark:text-slate-200'
                                            }">${day.dayNumber}</span>

                                            ${isCompleted ? `
                                                <span class="absolute right-1 top-1 text-[8px] text-white font-extrabold drop-shadow">
                                                    <i class="fa-solid fa-check"></i>
                                                </span>
                                            ` : ''}
                                        </button>
                                    </div>
                                `;
                            }).join('')}
                        </div>

                        <!-- Progress Bar & Target Met Indicator -->
                        <div class="flex items-center justify-between gap-2 pt-1 border-t border-white/30 dark:border-white/10 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                            <span>Weekly Progress: ${habit.weeklyCompletions}/${habit.targetPerWeek} (${habit.weeklyProgress}%)</span>
                            <span class="${goalMet ? 'text-emerald-500 font-extrabold' : ''}">${goalMet ? '✓ Target Met' : `${habit.targetPerWeek - habit.weeklyCompletions} left`}</span>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    // Weekly Bar Chart (Distinct multi-colors + smooth height/percent interpolation)
    const chartContainer = document.getElementById('habit-weekly-bar-chart');
    if (chartContainer) {
        const accentHex = getLiveMainAccentHex();
        const accentVariants = (typeof window.getMainAccentVariants === 'function')
            ? window.getMainAccentVariants(4)
            : [accentHex, accentHex, accentHex];
        window._fpHabitWeekChartPrevMap = window._fpHabitWeekChartPrevMap || {};
        window._fpHabitWeekPctPrevMap = window._fpHabitWeekPctPrevMap || {};
        const prevBarMap = window._fpHabitWeekChartPrevMap;
        const prevPctMap = window._fpHabitWeekPctPrevMap;

        chartContainer.innerHTML = dailyBreakdown.map(day => {
            const isPerfect = day.percent === 100 && day.total > 0;
            const barBg = isPerfect
                ? 'linear-gradient(to top, #059669, #34d399)'
                : day.isToday
                ? `linear-gradient(to top, ${accentVariants[2] || accentHex}, ${accentHex})`
                : day.percent >= 50
                ? 'linear-gradient(to top, #2563eb, #60a5fa)'
                : day.percent >= 25
                ? 'linear-gradient(to top, #6366f1, #a78bfa)'
                : day.percent > 0
                ? 'linear-gradient(to top, #d97706, #fbbf24)'
                : 'linear-gradient(to top, rgba(148,163,184,0.22), rgba(148,163,184,0.34))';
            const labelCol = isPerfect ? '#10b981' : (day.isToday ? 'var(--v-accent)' : 'var(--v-fg2)');
            const targetH = Math.max(day.percent, 8);
            const startH = prevBarMap[day.key] !== undefined ? prevBarMap[day.key] : targetH;
            const startPct = prevPctMap[day.key] !== undefined ? prevPctMap[day.key] : day.percent;
            return `
                <div class="flex flex-col items-center justify-end tabular-nums">
                    <div class="text-[11px] font-extrabold mb-1" data-fp-week-pct-key="${day.key}" data-fp-week-pct-from="${startPct}" data-fp-week-pct-to="${day.percent}" style="color:${labelCol}">${startPct}%</div>
                    <div class="w-full max-w-[40px] fp-habit-bar-track h-28 rounded-2xl p-1 flex items-end bg-white/60 dark:bg-white/10 overflow-hidden shadow-inner">
                        <div class="w-full rounded-xl fp-anim-bar ${isPerfect ? 'shadow-md' : ''}" data-fp-bar-key="${day.key}" data-fp-bar-target="${targetH}" style="height: ${startH}%; background: ${barBg}; opacity: ${isPerfect || day.isToday || day.percent > 0 ? '0.96' : '0.45'};"></div>
                    </div>
                    <div class="mt-1.5 text-center leading-tight">
                        <p class="text-[11px] font-bold" style="${day.isToday ? 'color:var(--v-accent)' : 'color:var(--v-fg)'}">${day.dayName}</p>
                        <p class="text-[9px] text-slate-500 dark:text-slate-400 font-semibold">${day.count}/${day.total}</p>
                    </div>
                </div>
            `;
        }).join('');
        if (typeof window.fpAnimateBarValues === 'function') {
            window.fpAnimateBarValues(chartContainer, prevBarMap, 'height');
        }
        chartContainer.querySelectorAll('[data-fp-week-pct-key]').forEach(pctEl => {
            const key = pctEl.getAttribute('data-fp-week-pct-key');
            const fromV = Number(pctEl.getAttribute('data-fp-week-pct-from')) || 0;
            const toV = Number(pctEl.getAttribute('data-fp-week-pct-to')) || 0;
            if (typeof window.fpAnimateCountText === 'function') {
                window.fpAnimateCountText(pctEl, fromV, toV, '%');
            } else {
                pctEl.textContent = `${toV}%`;
            }
            if (key) prevPctMap[key] = toV;
        });
    }

    // Streak Leaderboard (FLIP animated reorder + smooth bar width transitions)
    const leaderboardEl = document.getElementById('habit-streak-leaderboard');
    if (leaderboardEl) {
        const sorted = [...enriched].sort((a, b) => b.currentStreak - a.currentStreak).slice(0, 5);
        if (sorted.length === 0) {
            leaderboardEl.innerHTML = `<p class="text-xs text-slate-500 text-center py-4">Add habits to see your streak leaderboard.</p>`;
        } else {
            const prevLeaderRects = (typeof window.fpMeasureFlipPositions === 'function')
                ? window.fpMeasureFlipPositions(leaderboardEl, '[data-flip-id]')
                : null;
            window._fpHabitLeaderPrevMap = window._fpHabitLeaderPrevMap || {};
            const prevLeaderMap = window._fpHabitLeaderPrevMap;
            leaderboardEl.innerHTML = sorted.map((habit, idx) => {
                const hTheme = getHabitColorTheme(habit, idx);
                const ratio = habit.bestStreak > 0 ? Math.min(100, Math.round((habit.currentStreak / habit.bestStreak) * 100)) : 0;
                const targetW = Math.max(ratio, 8);
                const startW = prevLeaderMap[habit.id] !== undefined ? prevLeaderMap[habit.id] : targetW;
                return `
                    <div data-flip-id="${habit.id}" class="space-y-1">
                        <div class="flex items-center justify-between text-xs">
                            <span class="font-bold text-slate-900 dark:text-white flex items-center gap-2 truncate pr-2">
                                <span>${habit.icon || '⚡'}</span>
                                <span class="truncate">${escapeHtml(habit.name)}</span>
                            </span>
                            <span class="font-extrabold text-amber-500 shrink-0 flex items-center gap-1">
                                <i class="fa-solid fa-fire"></i> ${habit.currentStreak}d
                            </span>
                        </div>
                        <div class="w-full h-2 rounded-full overflow-hidden bg-white/60 dark:bg-white/10">
                            <div class="h-full rounded-full fp-anim-bar" data-fp-bar-key="${habit.id}" data-fp-bar-target="${targetW}" style="width: ${startW}%; background: ${hTheme.grad};"></div>
                        </div>
                        <div class="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 font-medium">
                            <span>Active chain: ${habit.currentStreak}d</span>
                            <span>Personal record: ${habit.bestStreak}d</span>
                        </div>
                    </div>
                `;
            }).join('');
            if (typeof window.fpAnimateBarValues === 'function') {
                window.fpAnimateBarValues(leaderboardEl, prevLeaderMap, 'width');
            }
            if (prevLeaderRects && typeof window.fpPlayFlipReorder === 'function') {
                window.fpPlayFlipReorder(leaderboardEl, '[data-flip-id]', prevLeaderRects);
            }
        }
    }
}

window.shareHabitProgress = function(habitId) {
    if (typeof window.openShareModal === 'function') {
        window.openShareModal('habit', habitId);
    }
};
