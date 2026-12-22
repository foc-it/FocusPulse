// =========================================================================
// Zenith Student Performance Identity Engine, Tags, & My Performance Flow
// =========================================================================

(function() {
    const ZENITH_TITLES = [
        {
            level: 1,
            tier: 'Beginner',
            minScore: 0,
            maxScore: 39.999,
            title: 'The Awakening Personal',
            shortTitle: 'Awakening Personal',
            quote: 'Your journey starts with one small step.',
            badgeIcon: '🌱',
            color: '#64748b'
        },
        {
            level: 2,
            tier: 'Beginner',
            minScore: 40,
            maxScore: 49.999,
            title: 'The Momentum Builder',
            shortTitle: 'Momentum Builder',
            quote: 'Keep moving. Your rhythm is forming.',
            badgeIcon: '⚡',
            color: '#0ea5e9'
        },
        {
            level: 3,
            tier: 'Intermediate',
            minScore: 50,
            maxScore: 59.999,
            title: 'The Focus Seeker',
            shortTitle: 'Focus Seeker',
            quote: 'Focus is becoming your strength.',
            badgeIcon: '🎯',
            color: '#06b6d4'
        },
        {
            level: 4,
            tier: 'Intermediate',
            minScore: 60,
            maxScore: 69.999,
            title: 'The Discipline Architect',
            shortTitle: 'Discipline Architect',
            quote: 'You are building a system that works.',
            badgeIcon: '🏛️',
            color: '#8b5cf6'
        },
        {
            level: 5,
            tier: 'Advanced',
            minScore: 74,
            maxScore: 84.999,
            title: 'The Streak Guardian',
            shortTitle: 'Streak Guardian',
            quote: 'Protect your progress. Own your routine.',
            badgeIcon: '🛡️',
            color: '#f59e0b'
        },
        {
            level: 6,
            tier: 'Advanced',
            minScore: 85,
            maxScore: 92.999,
            title: 'The Zenith Performer',
            shortTitle: 'Zenith Performer',
            quote: 'Consistency has become your advantage.',
            badgeIcon: '🌟',
            color: '#ec4899'
        },
        {
            level: 7,
            tier: 'Elite',
            minScore: 93,
            maxScore: 100.001,
            title: 'The Zenith Legend',
            shortTitle: 'Zenith Legend',
            quote: 'Excellence is no longer an occasional achievement.',
            badgeIcon: '👑',
            color: '#10b981'
        }
    ];

    const METRIC_WEIGHTS = {
        habits: 20,
        tasks: 20,
        onTime: 20,
        hydration: 20,
        streak: 10,
        focus: 10
    };

    const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTH_FULL_NAMES = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const DAY_NAME_TO_IDX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

    let _cachedEvalKey = '';
    let _cachedEvalResult = null;
    window.invalidateZenithIdentityCache = function() {
        _cachedEvalKey = '';
        _cachedEvalResult = null;
    };

    function toLocalDateKey(d) {
        if (typeof formatDateKey === 'function') return formatDateKey(d);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function parseLocalDateKey(keyStr) {
        if (!keyStr || typeof keyStr !== 'string') return null;
        const m = keyStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) {
            const parsed = new Date(keyStr);
            return isNaN(parsed.getTime()) ? null : parsed;
        }
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0);
    }

    function getMergedTasks(st) {
        const active = Array.isArray(st.tasks) ? st.tasks : [];
        const hist = Array.isArray(st.taskHistory) ? st.taskHistory : [];
        const map = new Map();
        [...active, ...hist].forEach((t, idx) => {
            if (!t || typeof t !== 'object') return;
            const k = t.id ? String(t.id) : `row_${idx}_${t.title || ''}`;
            map.set(k, t);
        });
        return Array.from(map.values());
    }

    function getScheduledRestWeekdaySet(st) {
        const restSet = new Set();
        if (Array.isArray(st.scheduledRestDays) && st.scheduledRestDays.length > 0) {
            st.scheduledRestDays.forEach(d => {
                if (typeof d === 'number' && d >= 0 && d <= 6) restSet.add(d);
                else if (typeof d === 'string') {
                    const idx = DAY_NAME_TO_IDX[d.trim().toLowerCase().slice(0, 3)];
                    if (idx !== undefined) restSet.add(idx);
                }
            });
            return restSet;
        }
        return restSet;
    }

    function getActiveCheckInDateSet(st, startKey, endKey) {
        const active = new Set();
        const addKeyIfInRange = (k) => {
            if (!k || k < startKey || k > endKey) return;
            active.add(k);
        };
        if (st.streakCheckInDates && typeof st.streakCheckInDates === 'object') {
            Object.keys(st.streakCheckInDates).forEach(k => {
                if (st.streakCheckInDates[k]) addKeyIfInRange(k);
            });
        }
        if (st.restoredStreakDates && typeof st.restoredStreakDates === 'object') {
            Object.keys(st.restoredStreakDates).forEach(k => {
                if (st.restoredStreakDates[k]) addKeyIfInRange(k);
            });
        }
        if (Array.isArray(st.habits)) {
            st.habits.forEach(h => {
                if (h && h.logs && typeof h.logs === 'object') {
                    Object.keys(h.logs).forEach(k => {
                        if (h.logs[k]) addKeyIfInRange(k);
                    });
                }
            });
        }
        if (st.lastActiveDate) {
            const d = new Date(st.lastActiveDate);
            if (!isNaN(d.getTime())) addKeyIfInRange(toLocalDateKey(d));
        }
        return active;
    }

    function computeLongestStreakInSet(dateSet, startDate, endDate, restWeekdaySet) {
        let best = 0;
        let run = 0;
        const cur = new Date(startDate.getTime());
        while (cur <= endDate) {
            const k = toLocalDateKey(cur);
            if (dateSet.has(k)) {
                run++;
                if (run > best) best = run;
            } else if (!restWeekdaySet.has(cur.getDay())) {
                run = 0;
            }
            cur.setDate(cur.getDate() + 1);
        }
        return best;
    }

    function resolveZenithTitleByScore(score, hasBaseline, activeDays = 0, availableCount = 0) {
        if (!hasBaseline || score === null || isNaN(score)) {
            return {
                level: 0,
                tier: 'Beginner',
                title: 'Building Your Baseline',
                shortTitle: 'Baseline',
                quote: 'Complete habits, tasks, hydration, or focus sessions to reveal your personal identity.',
                badgeIcon: '🧭',
                color: '#64748b',
                isBaseline: true
            };
        }
        const clamped = Math.max(0, Math.min(100, Number(score)));
        let matched = ZENITH_TITLES[ZENITH_TITLES.length - 1];
        for (const t of ZENITH_TITLES) {
            if (clamped >= t.minScore && clamped <= t.maxScore) {
                matched = t;
                break;
            }
        }
        // Prevent unlocking Advanced / Elite student levels in short days:
        // cap maximum reachable tier based on real active check-in days & tracked settings dimensions
        let maxLevelByConsistency = 7;
        if (activeDays < 7 || availableCount < 3) {
            maxLevelByConsistency = 2;
        } else if (activeDays < 14) {
            maxLevelByConsistency = 4;
        } else if (activeDays < 21 || availableCount < 4) {
            maxLevelByConsistency = 5;
        }
        if (matched.level > maxLevelByConsistency) {
            const capped = ZENITH_TITLES.find(t => t.level === maxLevelByConsistency) || ZENITH_TITLES[0];
            return { ...capped, isBaseline: false, cappedByConsistency: true };
        }
        return { ...matched, isBaseline: false, cappedByConsistency: false };
    }

    // Core 6-dimension period evaluator for a closed OR in-progress date window [startDate, evalEndDate]
    function evaluatePeriodMetrics(st, startDate, periodEndDate, isCurrentPeriod) {
        const now = new Date();
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const effectiveEnd = isCurrentPeriod && todayMidnight < periodEndDate ? todayMidnight : periodEndDate;
        if (effectiveEnd < startDate) {
            return {
                hasBaseline: false,
                score: null,
                identity: resolveZenithTitleByScore(null, false),
                isProvisional: isCurrentPeriod,
                metrics: {},
                longestStreak: 0,
                totalFocusHours: 0,
                completedTasksCount: 0
            };
        }

        const startKey = toLocalDateKey(startDate);
        const endKey = toLocalDateKey(effectiveEnd);
        const startMs = startDate.getTime();
        const endMs = new Date(effectiveEnd.getFullYear(), effectiveEnd.getMonth(), effectiveEnd.getDate(), 23, 59, 59, 999).getTime();

        const dayCount = Math.max(1, Math.round((effectiveEnd.getTime() - startDate.getTime()) / 86400000) + 1);
        const restWeekdays = getScheduledRestWeekdaySet(st);
        let plannedStudyDays = 0;
        const cDay = new Date(startDate.getTime());
        while (cDay <= effectiveEnd) {
            if (!restWeekdays.has(cDay.getDay())) plannedStudyDays++;
            cDay.setDate(cDay.getDate() + 1);
        }
        plannedStudyDays = Math.max(1, plannedStudyDays);

        // 1. Habits Completion Rate (20%)
        const habits = Array.isArray(st.habits) ? st.habits : [];
        let habitChecks = 0;
        let habitPlanned = 0;
        habits.forEach(h => {
            if (!h) return;
            const createdDate = h.createdAt ? new Date(h.createdAt) : startDate;
            const habitStart = createdDate > startDate
                ? new Date(createdDate.getFullYear(), createdDate.getMonth(), createdDate.getDate())
                : startDate;
            const activeDaysForHabit = habitStart <= effectiveEnd
                ? Math.max(1, Math.round((effectiveEnd.getTime() - habitStart.getTime()) / 86400000) + 1)
                : 0;
            const targetPerWk = Math.max(1, Math.min(7, Number(h.targetPerWeek || 7)));
            habitPlanned += (targetPerWk / 7) * activeDaysForHabit;
            if (h.logs && typeof h.logs === 'object') {
                Object.keys(h.logs).forEach(k => {
                    if (h.logs[k] && k >= startKey && k <= endKey) habitChecks++;
                });
            }
        });
        const habitsAvailable = habits.length > 0 && habitPlanned > 0 && (habitChecks > 0 || habits.some(h => h.logs && Object.keys(h.logs).length > 0));
        const habitsPct = habitsAvailable ? Math.min(100, (habitChecks / habitPlanned) * 100) : null;

        // 2 & 3. Tasks & On-Time Task Completion (20% + 20%)
        // Rules: exclude cancelled & future not-yet-due tasks; count archived completed tasks in completion period.
        const mergedTasks = getMergedTasks(st);
        const eligibleTasks = [];
        const completedInPeriodTasks = [];
        let onTimeEligibleCount = 0;
        let onTimeHitCount = 0;

        mergedTasks.forEach(t => {
            if (!t || t.cancelled || t.status === 'cancelled') return;
            const compMs = t.completedAt ? Number(t.completedAt) : (t.archivedAt ? Number(t.archivedAt) : 0);
            const compKey = compMs ? toLocalDateKey(new Date(compMs)) : '';
            const dueKey = t.dueDate ? String(t.dueDate).slice(0, 10) : '';
            const createdMs = t.createdAt ? Number(t.createdAt) : 0;
            const createdKey = createdMs ? toLocalDateKey(new Date(createdMs)) : '';

            // Exclude future tasks not yet due during this reporting window unless completed inside it
            if (dueKey && dueKey > endKey && !(t.completed && compKey >= startKey && compKey <= endKey)) {
                return;
            }

            const completedDuringWindow = Boolean(t.completed && (
                (compKey && compKey >= startKey && compKey <= endKey) ||
                (!compKey && dueKey && dueKey >= startKey && dueKey <= endKey)
            ));
            const dueDuringWindow = Boolean(dueKey && dueKey >= startKey && dueKey <= endKey);
            const openCreatedInWindow = Boolean(!t.completed && !dueKey && createdKey >= startKey && createdKey <= endKey);

            if (dueDuringWindow || completedDuringWindow || openCreatedInWindow) {
                eligibleTasks.push(t);
                if (completedDuringWindow) {
                    completedInPeriodTasks.push(t);
                    if (dueKey) {
                        onTimeEligibleCount++;
                        const dueParsed = parseLocalDateKey(dueKey);
                        const dueDeadlineMs = dueParsed
                            ? new Date(dueParsed.getFullYear(), dueParsed.getMonth(), dueParsed.getDate(), 23, 59, 59, 999).getTime()
                            : 0;
                        const effectiveCompMs = compMs || dueDeadlineMs;
                        if (dueDeadlineMs && effectiveCompMs <= dueDeadlineMs) {
                            onTimeHitCount++;
                        }
                    }
                }
            }
        });

        const tasksAvailable = eligibleTasks.length > 0;
        const tasksPct = tasksAvailable ? Math.min(100, (completedInPeriodTasks.length / eligibleTasks.length) * 100) : null;
        const onTimeAvailable = onTimeEligibleCount > 0;
        const onTimePct = onTimeAvailable ? Math.min(100, (onTimeHitCount / onTimeEligibleCount) * 100) : null;

        // 4. Hydration Consistency (20%) — use each day's water percentage directly and count today's percentage too
        const waterGoal = Math.max(250, Number(st.dailyWaterGoalMl || 2500));
        const waterMap = { ...(st.waterHistoryByDate || {}) };
        const todayKey = toLocalDateKey(now);
        const todayWaterMl = Math.max(0, Number(st.waterIntakeMl || 0));
        const todayHydrationPct = Number(Math.min(100, (todayWaterMl / waterGoal) * 100).toFixed(1));
        if (todayKey >= startKey && todayKey <= endKey && todayWaterMl > 0) {
            waterMap[todayKey] = Math.max(Number(waterMap[todayKey] || 0), todayWaterMl);
        }
        let waterTrackedDays = 0;
        let waterDailyPctSum = 0;
        Object.keys(waterMap).forEach(k => {
            const val = Number(waterMap[k] || 0);
            if (k >= startKey && k <= endKey && val > 0) {
                waterTrackedDays++;
                waterDailyPctSum += Math.min(100, (val / waterGoal) * 100);
            }
        });
        // Include today's 0% hydration percentage in current-period calculation when other tracked days exist
        if (isCurrentPeriod && todayKey >= startKey && todayKey <= endKey && !(Number(waterMap[todayKey] || 0) > 0) && waterTrackedDays > 0) {
            waterTrackedDays++;
        }
        const hydrationAvailable = waterTrackedDays > 0;
        const hydrationPct = hydrationAvailable ? Math.min(100, waterDailyPctSum / waterTrackedDays) : null;

        // 5. Study Streak Consistency (10%) — active days / planned study days (excluding rest days)
        const activeDates = getActiveCheckInDateSet(st, startKey, endKey);
        const longestStreak = computeLongestStreakInSet(activeDates, startDate, effectiveEnd, restWeekdays);
        const streakAvailable = activeDates.size > 0;
        const streakPct = streakAvailable ? Math.min(100, (activeDates.size / plannedStudyDays) * 100) : null;

        // 6. Focus Sessions (10%) — days with >= 1 completed Pomodoro session count 100% (not requiring 4)
        const sessionsByDate = { ...(st.focusSessionsByDate || {}) };
        const focusMap = { ...(st.focusLogsByDate || {}) };
        const sessLogsArr = Array.isArray(st.pomodoroSessionLogs) ? st.pomodoroSessionLogs : [];
        sessLogsArr.forEach(s => {
            if (s && s.dateKey) {
                sessionsByDate[s.dateKey] = Math.max(Number(sessionsByDate[s.dateKey] || 0), 1);
            }
        });
        let periodFocusMins = 0;
        let totalFocusSessions = 0;
        const focusDaySet = new Set();
        Object.keys(focusMap).forEach(k => {
            const m = Number(focusMap[k] || 0);
            if (k >= startKey && k <= endKey && m > 0) {
                periodFocusMins += m;
                focusDaySet.add(k);
            }
        });
        Object.keys(sessionsByDate).forEach(k => {
            const sc = Number(sessionsByDate[k] || 0);
            if (k >= startKey && k <= endKey && sc > 0) {
                totalFocusSessions += sc;
                focusDaySet.add(k);
            }
        });
        if (focusDaySet.size === 0 && isCurrentPeriod && Number(st.focusMinutesLogged || 0) > 0) {
            periodFocusMins = Number(st.focusMinutesLogged || 0);
            focusDaySet.add(todayKey);
            totalFocusSessions = Math.max(1, Math.round(periodFocusMins / 25));
        } else if (totalFocusSessions === 0 && focusDaySet.size > 0) {
            totalFocusSessions = focusDaySet.size;
        }
        const totalFocusHours = Number((periodFocusMins / 60).toFixed(2));
        let focusDenominatorDays = plannedStudyDays;
        if (focusDaySet.size > 0) {
            const sortedF = Array.from(focusDaySet).sort();
            const firstFD = parseLocalDateKey(sortedF[0]);
            if (firstFD && firstFD > startDate && firstFD <= effectiveEnd) {
                let activeSpanStudyDays = 0;
                const dIter = new Date(firstFD.getTime());
                while (dIter <= effectiveEnd) {
                    if (!restWeekdays.has(dIter.getDay())) activeSpanStudyDays++;
                    dIter.setDate(dIter.getDate() + 1);
                }
                focusDenominatorDays = Math.max(1, activeSpanStudyDays);
            }
        }
        // If no data for focus, count focus sessions as 0% (and include its weight rather than hiding/excluding)
        const focusAvailable = true;
        const focusPct = (focusDaySet.size > 0 || periodFocusMins > 0)
            ? Math.min(100, (focusDaySet.size / Math.max(1, focusDenominatorDays)) * 100)
            : 0;

        // Weighted score with proportional adjustment for missing metrics
        const rawMetrics = {
            habits: { label: 'Habit completion', pct: habitsPct, weight: METRIC_WEIGHTS.habits, available: habitsAvailable },
            tasks: { label: 'Task completion', pct: tasksPct, weight: METRIC_WEIGHTS.tasks, available: tasksAvailable },
            onTime: { label: 'On-time completion', pct: onTimePct, weight: METRIC_WEIGHTS.onTime, available: onTimeAvailable },
            hydration: { label: 'Hydration consistency', pct: hydrationPct, weight: METRIC_WEIGHTS.hydration, available: hydrationAvailable },
            streak: { label: 'Streak consistency', pct: streakPct, weight: METRIC_WEIGHTS.streak, available: streakAvailable },
            focus: { label: 'Focus sessions', pct: focusPct, weight: METRIC_WEIGHTS.focus, available: focusAvailable }
        };

        let availableWeightSum = 0;
        let availableCount = 0;
        Object.entries(rawMetrics).forEach(([k, m]) => {
            if (m.available && m.pct !== null) {
                availableWeightSum += m.weight;
                if (k !== 'focus' || focusDaySet.size > 0 || periodFocusMins > 0) {
                    availableCount++;
                }
            }
        });

        let weightedScore = null;
        if (availableWeightSum > 0 && availableCount > 0) {
            let sum = 0;
            Object.values(rawMetrics).forEach(m => {
                if (m.available && m.pct !== null) {
                    const adjWeight = (m.weight / availableWeightSum) * 100;
                    m.adjustedWeight = Number(adjWeight.toFixed(1));
                    sum += (m.pct * (adjWeight / 100));
                } else {
                    m.adjustedWeight = 0;
                }
            });
            weightedScore = Number(Math.min(100, Math.max(0, sum)).toFixed(2));
        } else {
            Object.values(rawMetrics).forEach(m => { m.adjustedWeight = 0; });
        }

        const totalSignals = habitChecks + completedInPeriodTasks.length + waterTrackedDays + activeDates.size + (periodFocusMins > 0 ? 1 : 0);
        const hasBaseline = availableCount >= 2 && totalSignals >= 2;
        const identity = resolveZenithTitleByScore(weightedScore, hasBaseline, activeDates.size, availableCount);

        // Identify strongest and weakest available dimension
        const rankedAvailable = Object.entries(rawMetrics)
            .filter(([, m]) => m.available && m.pct !== null)
            .sort((a, b) => b[1].pct - a[1].pct);
        const strongestArea = rankedAvailable.length ? rankedAvailable[0][1].label : 'Keep building daily habits';
        const improvementArea = rankedAvailable.length > 1
            ? rankedAvailable[rankedAvailable.length - 1][1].label
            : 'Track hydration & task deadlines';

        return {
            hasBaseline,
            score: weightedScore,
            identity,
            isProvisional: isCurrentPeriod,
            metrics: rawMetrics,
            todayWaterMl,
            waterGoalMl: waterGoal,
            todayHydrationPct,
            waterTrackedDays,
            onTimePct: onTimeAvailable ? Math.round(onTimePct) : null,
            longestStreak,
            totalFocusHours,
            totalFocusSessions,
            focusSessionDays: focusDaySet.size,
            activeDays: activeDates.size,
            completedTasksCount: completedInPeriodTasks.length
        };
    }

    function buildZenithAiFeedback(evalObj, isYearly = false) {
        if (!evalObj || !evalObj.hasBaseline) {
            return 'Start checking off habits, completing dated tasks, logging water, and finishing Pomodoro focus blocks so Zenith can build your personalized performance identity.';
        }
        const lvl = evalObj.identity.level;
        const scopeWord = isYearly ? 'year' : 'month';
        if (lvl >= 6) {
            return `You demonstrated remarkable balance this ${scopeWord}. Protecting consistency during busy weeks turns strong routines into lasting academic excellence.`;
        }
        if (lvl >= 4) {
            return `You have built a strong learning rhythm this ${scopeWord}. Tightening punctuality and daily hydration will propel you into Zenith Performer status.`;
        }
        return `Your foundation is taking shape this ${scopeWord}. Small daily wins across one habit and one focus block each day will rapidly lift your score.`;
    }

    function evaluateMonthlyPerformance(st, year, monthIndex) {
        const now = new Date();
        const startDate = new Date(year, monthIndex, 1, 0, 0, 0, 0);
        const periodEndDate = new Date(year, monthIndex + 1, 0, 0, 0, 0, 0);
        const isCurrentMonth = (year === now.getFullYear() && monthIndex === now.getMonth());
        const res = evaluatePeriodMetrics(st, startDate, periodEndDate, isCurrentMonth);
        return {
            ...res,
            year,
            monthIndex,
            monthLabel: `${MONTH_FULL_NAMES[monthIndex]} ${year}`,
            shortMonth: MONTH_SHORT_NAMES[monthIndex],
            aiMessage: buildZenithAiFeedback(res, false)
        };
    }

    function evaluateYearlyPerformance(st, year) {
        const now = new Date();
        const startDate = new Date(year, 0, 1, 0, 0, 0, 0);
        const periodEndDate = new Date(year, 11, 31, 0, 0, 0, 0);
        const isCurrentYear = (year === now.getFullYear());
        const res = evaluatePeriodMetrics(st, startDate, periodEndDate, isCurrentYear);

        const monthlySeries = MONTH_SHORT_NAMES.map((name, idx) => {
            const isFuture = (year > now.getFullYear()) || (year === now.getFullYear() && idx > now.getMonth());
            if (isFuture) {
                return { monthIndex: idx, shortMonth: name, monthLabel: `${MONTH_FULL_NAMES[idx]} ${year}`, score: null, hasBaseline: false };
            }
            const mEval = evaluateMonthlyPerformance(st, year, idx);
            return {
                monthIndex: idx,
                shortMonth: name,
                monthLabel: mEval.monthLabel,
                score: mEval.score,
                hasBaseline: mEval.hasBaseline
            };
        });

        const validMonths = monthlySeries.filter(m => m.score !== null && m.hasBaseline);
        const sortedMonths = [...validMonths].sort((a, b) => b.score - a.score);
        const bestMonth = sortedMonths.length ? sortedMonths[0] : null;
        const weakestMonth = sortedMonths.length > 1 ? sortedMonths[sortedMonths.length - 1] : null;

        // Most consistent habit in that year
        const habits = Array.isArray(st.habits) ? st.habits : [];
        let topHabit = null;
        let topHabitLogs = -1;
        const yPrefix = `${year}-`;
        habits.forEach(h => {
            if (!h || !h.logs) return;
            const c = Object.keys(h.logs).filter(k => h.logs[k] && k.startsWith(yPrefix)).length;
            if (c > topHabitLogs) {
                topHabitLogs = c;
                topHabit = { name: h.name, icon: h.icon || '🔥', count: c };
            }
        });

        // Growth compared with previous year
        const prevEval = evaluatePeriodMetrics(
            st,
            new Date(year - 1, 0, 1, 0, 0, 0, 0),
            new Date(year - 1, 11, 31, 0, 0, 0, 0),
            false
        );
        const growthVsPrevYear = (res.score !== null && prevEval.hasBaseline && prevEval.score !== null)
            ? Number((res.score - prevEval.score).toFixed(2))
            : null;

        const startingMonthScore = validMonths.length ? validMonths[0].score : null;
        const currentMonthScore = validMonths.length ? validMonths[validMonths.length - 1].score : null;
        const yearProgressDelta = (startingMonthScore !== null && currentMonthScore !== null && validMonths.length > 1)
            ? Number((currentMonthScore - startingMonthScore).toFixed(2))
            : null;

        return {
            ...res,
            year,
            monthlySeries,
            bestMonth,
            weakestMonth,
            mostConsistentHabit: topHabit && topHabit.count > 0 ? topHabit : null,
            growthVsPrevYear,
            startingMonthScore,
            currentMonthScore,
            yearProgressDelta,
            aiMessage: buildZenithAiFeedback(res, true)
        };
    }

    // Evaluate Milestone Badges + Multiple Behavioral Student Tags
    function evaluateProfileBadgesAndTags(st) {
        const mergedTasks = getMergedTasks(st);
        const completedTasks = mergedTasks.filter(t => t && t.completed && !t.cancelled);
        const habits = Array.isArray(st.habits) ? st.habits : [];
        const curStreak = Number(st.streakCount || 0);
        const bestStreak = Math.max(Number(st.bestStreak || 0), curStreak);
        const totalFocusLogsMins = Object.values(st.focusLogsByDate || {}).reduce((a, b) => a + (Number(b) || 0), 0);
        const focusMins = Math.max(Number(st.focusMinutesLogged || 0), totalFocusLogsMins);

        const allCheckDaysSet = getActiveCheckInDateSet(st, '1970-01-01', '2999-12-31');
        const totalActiveDays = allCheckDaysSet.size;
        const focusDaysCount = Math.max(
            Object.keys(st.focusLogsByDate || {}).filter(k => (st.focusLogsByDate[k] || 0) > 0).length,
            Math.floor(focusMins / 25) >= 3 ? 3 : (focusMins > 0 ? 1 : 0)
        );

        // Comeback check: any gap >= 3 days followed by newer active date
        const sortedDays = Array.from(allCheckDaysSet).sort();
        let hasComeback = false;
        for (let i = 1; i < sortedDays.length; i++) {
            const dPrev = parseLocalDateKey(sortedDays[i - 1]);
            const dNext = parseLocalDateKey(sortedDays[i]);
            if (dPrev && dNext) {
                const gap = Math.round((dNext.getTime() - dPrev.getTime()) / 86400000);
                if (gap >= 3) {
                    hasComeback = true;
                    break;
                }
            }
        }

        // Session time-of-day analysis (Night Owl vs Early Bird)
        const sessLogs = Array.isArray(st.pomodoroSessionLogs) ? st.pomodoroSessionLogs : [];
        const eveningCount = sessLogs.filter(s => s && (s.hour >= 18 || s.hour < 4)).length;
        const morningCount = sessLogs.filter(s => s && (s.hour >= 5 && s.hour < 12)).length;

        // Deadline Defender: >= 3 dated tasks & >= 80% on-time
        let datedDone = 0;
        let datedOnTime = 0;
        completedTasks.forEach(t => {
            if (!t.dueDate) return;
            datedDone++;
            const dueD = parseLocalDateKey(String(t.dueDate).slice(0, 10));
            const dueMs = dueD ? new Date(dueD.getFullYear(), dueD.getMonth(), dueD.getDate(), 23, 59, 59, 999).getTime() : 0;
            const cMs = Number(t.completedAt || t.archivedAt || dueMs);
            if (dueMs && cMs <= dueMs) datedOnTime++;
        });
        const onTimeRatio = datedDone > 0 ? Math.round((datedOnTime / datedDone) * 100) : 0;

        // Hydration Goal Warrior check
        const waterGoal = Math.max(250, Number(st.dailyWaterGoalMl || 2500));
        const waterMap = { ...(st.waterHistoryByDate || {}) };
        const todayKey = toLocalDateKey(new Date());
        if (Number(st.waterIntakeMl || 0) >= waterGoal) waterMap[todayKey] = Number(st.waterIntakeMl);
        const waterGoalDays = Object.values(waterMap).filter(v => Number(v) >= waterGoal).length;

        // Strict Settings-Matched Sequential Milestone Level Rules (Lv 1 -> Lv 5):
        // Prevents completing higher levels in short days and enforces Pomodoro, Hydration Goal & Weekly Habit Targets.
        const focusBlockSetting = Math.max(15, Number(st.timerSettings?.pomodoro || 25));
        const cycleSessionsSetting = Math.max(2, Number(st.timerSettings?.sessionsTotal || 4));
        const focusSessionsTotal = Object.values(st.focusSessionsByDate || {}).reduce((a, b) => a + (Number(b) || 0), 0)
            || sessLogs.length
            || Math.floor(focusMins / focusBlockSetting);

        let maxHabitProgressDays = 0;
        let maxHabitStreakRun = 0;
        habits.forEach(h => {
            if (!h) return;
            const markedKeys = Object.keys(h.logs || {}).filter(k => h.logs[k] === true).sort();
            const markedCnt = markedKeys.length;
            let bestHabitRun = markedCnt;
            let bestStreakOnly = 0;
            if (typeof calcHabitStats === 'function') {
                const hs = calcHabitStats(h);
                bestStreakOnly = Math.max(hs.longestStreak || 0, hs.currentStreak || 0);
                bestHabitRun = Math.max(markedCnt, bestStreakOnly);
            } else if (markedKeys.length > 0) {
                let run = 1;
                bestStreakOnly = 1;
                for (let idx = 1; idx < markedKeys.length; idx++) {
                    const p = parseLocalDateKey(markedKeys[idx - 1]);
                    const c = parseLocalDateKey(markedKeys[idx]);
                    const gap = (p && c) ? Math.round((c.getTime() - p.getTime()) / 86400000) : 99;
                    run = gap <= 1 ? (run + 1) : 1;
                    if (run > bestStreakOnly) bestStreakOnly = run;
                }
                bestHabitRun = Math.max(markedCnt, bestStreakOnly);
            }
            if (bestHabitRun > maxHabitProgressDays) maxHabitProgressDays = bestHabitRun;
            if (bestStreakOnly > maxHabitStreakRun) maxHabitStreakRun = bestStreakOnly;
        });

        const hasUsedStreakRestore = Boolean(
            st.streakRestoredThisWeek ||
            st.restoredShieldDateKey ||
            (st.restoredStreakDates && Object.keys(st.restoredStreakDates).length > 0)
        );
        const earliestCheckDay = sortedDays.length ? parseLocalDateKey(sortedDays[0]) : null;
        const createdDt = st.createdAt ? new Date(Number(st.createdAt)) : null;
        const spanOriginMs = Math.min(
            earliestCheckDay ? earliestCheckDay.getTime() : Date.now(),
            (createdDt && !isNaN(createdDt.getTime())) ? createdDt.getTime() : Date.now()
        );
        const accountSpanDays = Math.max(totalActiveDays, Math.floor((Date.now() - spanOriginMs) / 86400000) + (totalActiveDays > 0 ? 1 : 0));

        const lv3TargetDays = hasUsedStreakRestore ? 28 : 14;
        const lv3RequiredSessions = Math.max(12, cycleSessionsSetting * 3);
        const lv4RequiredSessions = Math.max(30, cycleSessionsSetting * 7);
        const lv5RequiredSessions = Math.max(60, cycleSessionsSetting * 15);

        const condLv1 = Boolean(
            (st.userType === 'authenticated' || st.hasCompletedOnboarding) &&
            (st.createdAt || totalActiveDays > 0 || completedTasks.length > 0)
        );
        const condLv2 = (
            completedTasks.length >= 10 &&
            maxHabitProgressDays >= 7 &&
            waterGoalDays >= 3 &&
            totalActiveDays >= 7 &&
            accountSpanDays >= 7
        );
        const condLv3 = (
            bestStreak >= lv3TargetDays &&
            totalActiveDays >= lv3TargetDays &&
            focusSessionsTotal >= lv3RequiredSessions &&
            focusMins >= (lv3RequiredSessions * focusBlockSetting * 0.6) &&
            waterGoalDays >= 10
        );
        const condLv4 = (
            bestStreak >= 45 &&
            accountSpanDays >= 45 &&
            completedTasks.length >= 25 &&
            (datedDone < 3 || onTimeRatio >= 70) &&
            focusSessionsTotal >= lv4RequiredSessions &&
            waterGoalDays >= 25 &&
            maxHabitStreakRun >= 14
        );
        const condLv5 = (
            bestStreak >= 100 &&
            accountSpanDays >= 100 &&
            completedTasks.length >= 50 &&
            focusSessionsTotal >= lv5RequiredSessions &&
            focusMins >= (lv5RequiredSessions * focusBlockSetting * 0.7) &&
            waterGoalDays >= 50 &&
            maxHabitStreakRun >= 30
        );

        const lv1Earned = condLv1;
        const lv2Earned = lv1Earned && condLv2;
        const lv3Earned = lv2Earned && condLv3;
        const lv4Earned = lv3Earned && condLv4;
        const lv5Earned = lv1Earned && lv2Earned && lv3Earned && lv4Earned && condLv5;

        const milestones = [
            {
                id: 'lvl-momentless',
                level: 1,
                title: 'Momentless Personal',
                requirement: 'FocusPulse account created & personal setup completed',
                earned: lv1Earned,
                progress: lv1Earned ? 'Active workspace initialized' : 'Sign in & complete onboarding'
            },
            {
                id: 'lvl-task-habit-starter',
                level: 2,
                title: 'Habit & Task Builder',
                requirement: `10+ tasks done, 7+ habit days, 3+ days hitting ${waterGoal}ml water goal, across 7+ days`,
                earned: lv2Earned,
                progress: !lv1Earned
                    ? 'Unlock Level 1 first'
                    : `${Math.min(10, completedTasks.length)}/10 tasks • ${Math.min(7, maxHabitProgressDays)}/7 habit d • ${Math.min(3, waterGoalDays)}/3 water d • ${Math.min(7, totalActiveDays)}/7 active d`
            },
            {
                id: 'lvl-focus-seeker',
                level: 3,
                title: 'Focus Seeker',
                requirement: `${lv3TargetDays}d active streak${hasUsedStreakRestore ? ' (with Streak Restore)' : ''}, ${lv3RequiredSessions}+ Focus sessions (${focusBlockSetting}m setting), & 10+ days hitting ${waterGoal}ml goal`,
                earned: lv3Earned,
                progress: !lv2Earned
                    ? 'Unlock Level 2 first'
                    : `${Math.min(lv3TargetDays, bestStreak)}/${lv3TargetDays}d streak • ${Math.min(lv3RequiredSessions, focusSessionsTotal)}/${lv3RequiredSessions} sessions • ${Math.min(10, waterGoalDays)}/10 water d`
            },
            {
                id: 'lvl-45-achiever',
                level: 4,
                title: '45-Day Discipline Achiever',
                requirement: `45d streak (45+ days elapsed), 25+ tasks (70%+ on-time), ${lv4RequiredSessions}+ Focus sessions, 25+ water goal days (${waterGoal}ml), & 14d habit streak`,
                earned: lv4Earned,
                progress: !lv3Earned
                    ? 'Unlock Level 3 first'
                    : `${Math.min(45, bestStreak)}/45d streak • ${Math.min(25, completedTasks.length)}/25 tasks • ${Math.min(lv4RequiredSessions, focusSessionsTotal)}/${lv4RequiredSessions} sess • ${Math.min(25, waterGoalDays)}/25 water d`
            },
            {
                id: 'lvl-zenith-achiever',
                level: 5,
                title: 'Zenith Achiever',
                requirement: `Complete Levels 1–4 + 100d streak (100+ days elapsed), 50+ tasks, ${lv5RequiredSessions}+ Focus sessions, 50+ water goal days (${waterGoal}ml), & 30d habit streak`,
                earned: lv5Earned,
                progress: !lv4Earned
                    ? 'Unlock Level 4 first'
                    : `${Math.min(100, bestStreak)}/100d streak • ${Math.min(50, completedTasks.length)}/50 tasks • ${Math.min(lv5RequiredSessions, focusSessionsTotal)}/${lv5RequiredSessions} sess • ${Math.min(50, waterGoalDays)}/50 water d`
            }
        ];

        const topMilestone = [...milestones].reverse().find(m => m.earned) || milestones[0];
        const monthlyCur = evaluateMonthlyPerformance(st, new Date().getFullYear(), new Date().getMonth());
        const monthlyHabitPct = (monthlyCur?.metrics?.habits?.available && monthlyCur?.metrics?.habits?.pct !== null)
            ? Number(monthlyCur.metrics.habits.pct)
            : 0;
        const activeSchedCount = Array.isArray(st.schedules) ? st.schedules.length : 0;
        const activeMonthSignals = [
            completedTasks.length > 0,
            habits.some(h => h && h.logs && Object.values(h.logs).some(Boolean)),
            Number(st.waterIntakeMl || 0) > 0 || waterGoalDays > 0,
            focusMins > 0 || focusSessionsTotal > 0
        ].filter(Boolean).length;

        // 14 Multiple Behavioral Tags (Shown in Profile & Flow Arc; tapping shows reason)
        const behavioralTags = [
            {
                id: 'comeback',
                icon: '🌱',
                name: 'The Comeback Personal',
                earned: hasComeback,
                reason: 'Awarded when you restart your FocusPulse routine after 3 or more inactive days.',
                statusText: hasComeback
                    ? 'You bounced back cleanly after a multi-day break and kept going.'
                    : 'Unlocked automatically if you return after a 3+ day pause.'
            },
            {
                id: 'night-owl',
                icon: '🌙',
                name: 'The Night Owl',
                earned: eveningCount >= 2,
                reason: 'Awarded for completing frequent evening Pomodoro sessions (6:00 PM – 4:00 AM).',
                statusText: `${eveningCount}/2 evening deep-focus sessions completed.`
            },
            {
                id: 'early-bird',
                icon: '☀️',
                name: 'The Early Bird',
                earned: morningCount >= 2,
                reason: 'Awarded for maintaining morning study sessions (5:00 AM – 12:00 PM).',
                statusText: `${morningCount}/2 morning deep-focus sessions completed.`
            },
            {
                id: 'deadline-defender',
                icon: '🎯',
                name: 'The Deadline Defender',
                earned: datedDone >= 3 && onTimeRatio >= 80,
                reason: 'Awarded when 80%+ of at least 3 dated tasks are finished on or before deadline.',
                statusText: `${datedDone} dated tasks completed (${onTimeRatio}% on time).`
            },
            {
                id: 'knowledge-seeker',
                icon: '📚',
                name: 'The Knowledge Seeker',
                earned: Array.isArray(st.courses) && st.courses.length >= 1,
                reason: 'Awarded for maintaining active courses or study plans in your workspace.',
                statusText: `${Array.isArray(st.courses) ? st.courses.length : 0} active courses tracked.`
            },
            {
                id: 'wellness-warrior',
                icon: '💧',
                name: 'The Wellness Warrior',
                earned: waterGoalDays >= 3 || (Number(st.waterIntakeMl || 0) >= waterGoal && totalActiveDays >= 1),
                reason: 'Awarded for consistently meeting your personal daily hydration target.',
                statusText: `${waterGoalDays} day(s) meeting ${waterGoal} ml goal (Today: ${Number(st.waterIntakeMl || 0)} ml).`
            },
            {
                id: 'unstoppable-learner',
                icon: '🔥',
                name: 'The Unstoppable Learner',
                earned: bestStreak >= 14 || totalActiveDays >= 21,
                reason: 'Awarded for long-term consistency (14-day best streak or 21 total active days).',
                statusText: `Best streak: ${bestStreak}d • Total active days: ${totalActiveDays}d.`
            },
            {
                id: 'streak-protector',
                icon: '🛡️',
                name: 'The Streak Protector',
                earned: curStreak >= 7 || bestStreak >= 7,
                reason: 'Awarded for protecting a 7-day or longer App Login streak.',
                statusText: `Current: ${curStreak}d • Best: ${bestStreak}/7 days.`
            },
            {
                id: 'plan-strategist',
                icon: '🗓️',
                name: 'The Plan Strategist',
                earned: activeSchedCount >= 1,
                reason: 'Awarded for configuring an active Weekly Study Plan schedule.',
                statusText: `${activeSchedCount} active study plan${activeSchedCount === 1 ? '' : 's'} configured.`
            },
            {
                id: 'focus-sprinter',
                icon: '⚡',
                name: 'The Deep Focus Sprinter',
                earned: focusSessionsTotal >= 5,
                reason: 'Awarded after completing 5 or more deep-focus Pomodoro sessions.',
                statusText: `${focusSessionsTotal}/5 focus sessions completed.`
            },
            {
                id: 'focus-marathoner',
                icon: '🌟',
                name: 'The Focus Marathoner',
                earned: focusMins >= 300,
                reason: 'Awarded for logging 5 hours (300+ minutes) of focused study time.',
                statusText: `${focusMins}/300 focus minutes logged.`
            },
            {
                id: 'habit-collector',
                icon: '🏃',
                name: 'The Habit Collector',
                earned: habits.length >= 4,
                reason: 'Awarded for building and maintaining at least 4 daily habits in Habit Flow.',
                statusText: `${habits.length}/4 active habits tracked.`
            },
            {
                id: 'consistency-champion',
                icon: '🏆',
                name: 'The Consistency Champion',
                earned: monthlyHabitPct >= 75 && habits.length >= 1,
                reason: 'Awarded when monthly habit completion reaches 75% or higher.',
                statusText: `Current monthly habit consistency: ${Math.round(monthlyHabitPct)}%.`
            },
            {
                id: 'balanced-scholar',
                icon: '⚖️',
                name: 'The Balanced Scholar',
                earned: activeMonthSignals >= 4,
                reason: 'Awarded for engaging across all 4 pillars: Tasks, Habits, Hydration, and Focus Sessions.',
                statusText: `${activeMonthSignals}/4 productivity pillars active.`
            },
            {
                id: 'task-finisher',
                icon: '🏅',
                name: 'The Task Finisher',
                earned: completedTasks.length >= 15,
                reason: 'Awarded after completing 15 or more tasks across your FocusPulse workspace.',
                statusText: `${completedTasks.length}/15 tasks completed.`
            }
        ];

        return { milestones, topMilestone, behavioralTags };
    }

    window.getZenithDashboardSnapshot = function() {
        const st = window.appState || {};
        const key = `${Number(st.updatedAt || 0)}_${st.streakCount || 0}_${st.bestStreak || 0}_${st.waterIntakeMl || 0}_${(st.tasks || []).length}_${(st.taskHistory || []).length}_${(st.habits || []).length}_${st.focusMinutesLogged || 0}_${Object.keys(st.focusSessionsByDate || {}).length}_${st.streakRestoredThisWeek ? 1 : 0}`;
        if (_cachedEvalKey === key && _cachedEvalResult) return _cachedEvalResult;

        const now = new Date();
        const monthly = evaluateMonthlyPerformance(st, now.getFullYear(), now.getMonth());
        const yearly = evaluateYearlyPerformance(st, now.getFullYear());
        const profile = evaluateProfileBadgesAndTags(st);
        _cachedEvalKey = key;
        _cachedEvalResult = { monthly, yearly, profile };
        return _cachedEvalResult;
    };

    window.evaluateMonthlyPerformance = evaluateMonthlyPerformance;
    window.evaluateYearlyPerformance = evaluateYearlyPerformance;
    window.evaluateProfileBadgesAndTags = evaluateProfileBadgesAndTags;

    // =====================================================================
    // UI RENDERERS: Dashboard Strip + Profile Achievements/Tags + Flow Arc
    // =====================================================================
    window.renderZenithDashboardAndProfile = function() {
        const snap = window.getZenithDashboardSnapshot();
        const { monthly, profile } = snap;
        const curStreak = Number(window.appState?.streakCount || 0);

        // 1. Update Dashboard 4 Core Identity Indicators
        const dashIdentity = document.getElementById('dash-zenith-identity-tag');
        const dashLevel = document.getElementById('dash-zenith-student-level');
        const dashStreak = document.getElementById('dash-zenith-current-streak');
        const dashBadge = document.getElementById('dash-zenith-achievement-badge');

        if (dashIdentity) {
            dashIdentity.innerText = monthly.identity.isBaseline
                ? 'Baseline'
                : `${monthly.identity.badgeIcon} ${monthly.identity.shortTitle}`;
        }
        if (dashLevel) {
            dashLevel.innerText = `${monthly.identity.tier} · Lv ${monthly.identity.level || 1}`;
        }
        if (dashStreak) {
            dashStreak.innerText = `${curStreak}d`;
        }
        if (dashBadge) {
            dashBadge.innerText = profile.topMilestone.title;
        }

        // 2. Render Profile Achievements & Behavioral Tags Section (ONLY in Profile View)
        const host = document.getElementById('profile-achievements-tags-body');
        if (!host) return;

        const earnedTags = profile.behavioralTags.filter(t => t.earned);
        const lockedTags = profile.behavioralTags.filter(t => !t.earned);
        const orderedTags = [...earnedTags, ...lockedTags];

        host.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <!-- Left: Active Zenith Identity + Milestone Level Ladder -->
                <div class="lg:col-span-5 space-y-3">
                    <div class="p-3.5 rounded-2xl border flex items-center justify-between gap-3" style="border-color:var(--v-bdr2);background:var(--v-bg0);">
                        <div class="min-w-0">
                            <p class="text-[10px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">Current Monthly Identity ${monthly.isProvisional ? '(Provisional)' : ''}</p>
                            <h4 class="text-sm sm:text-base font-black truncate mt-0.5" style="color:var(--v-fg)">
                                ${monthly.identity.badgeIcon} ${escapeHtml(monthly.identity.title)}
                            </h4>
                            <p class="text-[11px] font-semibold mt-0.5" style="color:var(--v-fg2)">
                                ${monthly.identity.tier} • Score: ${monthly.score !== null ? `${monthly.score} / 100` : 'Insufficient data'}
                            </p>
                        </div>
                        <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 shrink-0">
                            <button type="button" data-fp-click="openFlowArcModal" class="v-accent-btn px-3 py-1.5 rounded-xl text-[11px] font-extrabold shrink-0 shadow-sm whitespace-nowrap">
                                Flow Arc →
                            </button>
                            <button type="button" data-fp-click="openDetailedAchievementsScreen" class="px-3 py-1.5 rounded-xl text-[11px] font-extrabold border shrink-0 transition hover:opacity-90 whitespace-nowrap" style="border-color:rgba(var(--v-accent-rgb),0.4);color:var(--v-accent);background:rgba(var(--v-accent-rgb),0.10);">
                                Detailed View →
                            </button>
                        </div>
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                        ${profile.milestones.map(m => `
                            <button type="button" data-fp-click="openTagReasonModal" data-fp-arg0="${m.id}"
                                class="px-2.5 py-1 rounded-full text-[10px] font-bold border transition flex items-center gap-1.5 ${
                                    m.earned
                                        ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200 hover:opacity-85'
                                        : 'border-slate-300/40 dark:border-white/10 bg-black/5 dark:bg-white/5 opacity-60 hover:opacity-90'
                                }">
                                <span class="font-black">Lv${m.level}</span>
                                <span>${escapeHtml(m.title)}</span>
                                ${m.earned ? '<i class="fa-solid fa-check text-[9px] text-emerald-500"></i>' : ''}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <!-- Right: Behavioral Multi-Tags (Tap any tag to inspect reason in Profile) -->
                <div class="lg:col-span-7 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-extrabold uppercase tracking-wider" style="color:var(--v-fg3)">
                            Earned Behavioral Tags (${earnedTags.length}/${profile.behavioralTags.length})
                        </span>
                        <span class="text-[10px] font-semibold" style="color:var(--v-fg3)">Tap any tag to see why you received it</span>
                    </div>
                    <div class="flex flex-wrap gap-2">
                        ${orderedTags.map(t => `
                            <button type="button" data-fp-click="openTagReasonModal" data-fp-arg0="${t.id}"
                                class="px-3 py-1.5 rounded-2xl text-[11px] font-extrabold border transition flex items-center gap-1.5 shadow-xs ${
                                    t.earned
                                        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                                        : 'border-white/40 dark:border-white/10 bg-white/40 dark:bg-white/5 text-slate-600 dark:text-slate-400 opacity-65 hover:opacity-95'
                                }">
                                <span>${t.icon}</span>
                                <span>${escapeHtml(t.name)}</span>
                                <i class="fa-solid ${t.earned ? 'fa-circle-info text-emerald-500/80' : 'fa-lock text-[9px] opacity-60'} text-[10px]"></i>
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    };

    window.openTagReasonModal = function(tagOrMilestoneId) {
        const snap = window.getZenithDashboardSnapshot();
        const item = snap.profile.behavioralTags.find(t => t.id === tagOrMilestoneId)
            || snap.profile.milestones.find(m => m.id === tagOrMilestoneId);
        if (!item) return;

        const isTag = Boolean(item.reason);
        const title = isTag ? `${item.icon} ${item.name}` : `🏅 Level ${item.level} • ${item.title}`;
        const body = isTag
            ? `${item.reason}\n\nYour Status: ${item.statusText} (${item.earned ? 'Earned' : 'Locked'})`
            : `Requirement: ${item.requirement}\n\nYour Progress: ${item.progress} (${item.earned ? 'Unlocked' : 'In Progress'})`;

        if (typeof window.fpConfirmDialog === 'function') {
            window.fpConfirmDialog({
                title,
                message: body,
                confirmLabel: 'Got It',
                hideCancel: true,
                tone: item.earned ? 'info' : 'warning',
                onConfirm: () => {}
            });
        } else if (typeof showNotification === 'function') {
            showNotification(title, body, 'info');
        }
    };

    // =====================================================================
    // MY PERFORMANCE FLOW MODAL (Ordered 6-Step Animated Recaps + Direct Share)
    // =====================================================================
    let _flowArcTab = 'monthly'; // Always opens at 'monthly' on first open
    let _flowArcPrevTab = 'monthly';
    let _flowArcPageIdx = 0;     // 0: Score, 1: Highlights, 2: Pillars, 3: Habits & Water, 4: Achievements, 5: Journey (Very Last)
    let _flowArcDetailedMode = false;
    const FLOW_ARC_PAGE_COUNT = 6;

    window.setFlowArcReportTab = function(tab) {
        const nextTab = tab === 'yearly' ? 'yearly' : 'monthly';
        _flowArcPrevTab = _flowArcTab;
        _flowArcTab = nextTab;
        renderMyPerformanceFlowModal();
    };

    window.setFlowArcSectionPage = function(pageIdx) {
        _flowArcDetailedMode = false;
        _flowArcPageIdx = ((pageIdx % FLOW_ARC_PAGE_COUNT) + FLOW_ARC_PAGE_COUNT) % FLOW_ARC_PAGE_COUNT;
        renderMyPerformanceFlowModal();
    };

    window.stepFlowArcSectionPage = function(delta) {
        _flowArcDetailedMode = false;
        _flowArcPageIdx = (_flowArcPageIdx + delta + FLOW_ARC_PAGE_COUNT) % FLOW_ARC_PAGE_COUNT;
        renderMyPerformanceFlowModal();
    };

    window.openFlowArcDetailedReport = function() {
        _flowArcDetailedMode = true;
        renderMyPerformanceFlowModal();
    };

    window.closeFlowArcDetailedReport = function() {
        _flowArcDetailedMode = false;
        renderMyPerformanceFlowModal();
    };

    window.openFlowArcModal = function(tabOverride, pageOverride = 0) {
        const modal = document.getElementById('fp-flowarc-modal');
        if (!modal) return;
        _flowArcDetailedMode = false;
        if (tabOverride === 'yearly' || tabOverride === 'monthly') {
            _flowArcTab = tabOverride;
        } else {
            _flowArcTab = 'monthly';
        }
        _flowArcPrevTab = _flowArcTab;
        _flowArcPageIdx = (typeof pageOverride === 'number' && !isNaN(pageOverride))
            ? ((pageOverride % FLOW_ARC_PAGE_COUNT) + FLOW_ARC_PAGE_COUNT) % FLOW_ARC_PAGE_COUNT
            : 0;
        modal.classList.remove('hidden');
        renderMyPerformanceFlowModal();
    };

    window.closeFlowArcModal = function() {
        _flowArcDetailedMode = false;
        const modal = document.getElementById('fp-flowarc-modal');
        if (modal) modal.classList.add('hidden');
    };

    function render12MonthChartHtml(yearlyEval) {
        const series = yearlyEval.monthlySeries || [];
        return `
            <div class="fp-flowarc-tile p-4 rounded-2xl space-y-3 text-left">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                        <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-muted">Your Productivity Journey (${yearlyEval.year})</p>
                        <h4 class="text-xs sm:text-sm font-black">12-Month Performance Score Progression</h4>
                    </div>
                    <div class="flex items-center gap-3 text-[10px] font-bold">
                        <span>Start: <strong>${yearlyEval.startingMonthScore !== null ? yearlyEval.startingMonthScore : '—'}</strong></span>
                        <span>Current: <strong class="fp-flowarc-accent-text">${yearlyEval.currentMonthScore !== null ? yearlyEval.currentMonthScore : '—'}</strong></span>
                        <span>Change: <strong class="${(yearlyEval.yearProgressDelta || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}">${yearlyEval.yearProgressDelta !== null ? ((yearlyEval.yearProgressDelta >= 0 ? '+' : '') + yearlyEval.yearProgressDelta) : '—'}</strong></span>
                    </div>
                </div>
                <div class="grid grid-cols-12 gap-1 items-end h-28 pt-2">
                    ${series.map(pt => {
                        const pct = pt.score !== null ? Math.max(6, Math.round(pt.score)) : 6;
                        const label = pt.score !== null ? `${Math.round(pt.score)}` : '—';
                        return `
                            <div class="flex flex-col items-center justify-end h-full gap-1 min-w-0" title="${pt.monthLabel}: ${pt.score !== null ? pt.score + '/100' : 'No data'}">
                                <span class="text-[8px] font-bold fp-flowarc-muted">${label}</span>
                                <div class="w-full max-w-[16px] rounded-t-md transition-all duration-500"
                                     style="height:${pct}%;background:${pt.score !== null ? 'var(--v-accent, #5f5bf6)' : 'rgba(148,163,184,0.2)'};"></div>
                                <span class="text-[8px] font-extrabold uppercase fp-flowarc-muted">${pt.shortMonth}</span>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    function renderMyPerformanceFlowModal() {
        const box = document.getElementById('fp-flowarc-modal-body');
        if (!box) return;
        const st = window.appState || {};
        const now = new Date();
        const monthly = evaluateMonthlyPerformance(st, now.getFullYear(), now.getMonth());
        const yearly = evaluateYearlyPerformance(st, now.getFullYear());
        const profile = evaluateProfileBadgesAndTags(st);
        const active = _flowArcTab === 'yearly' ? yearly : monthly;

        const metricKeys = ['habits', 'tasks', 'onTime', 'hydration', 'streak', 'focus'];
        const scoreStr = active.score !== null ? active.score.toFixed(2) : '—';
        const arcOffset = active.score !== null ? Math.round(126 - (126 * (Math.min(100, active.score) / 100))) : 126;

        const availableMetrics = metricKeys.map(k => ({ key: k, ...monthly.metrics[k] })).filter(m => m.available && m.pct !== null);
        const keptMetrics = availableMetrics.filter(m => m.pct >= 70).sort((a, b) => b.pct - a.pct);
        const keptDisplay = keptMetrics.length > 0 ? keptMetrics : [...availableMetrics].sort((a, b) => b.pct - a.pct).slice(0, 2);
        const improveMetrics = [...availableMetrics].filter(m => m.pct < 75).sort((a, b) => a.pct - b.pct);
        const improveDisplay = improveMetrics.length > 0 ? improveMetrics : [...availableMetrics].sort((a, b) => a.pct - b.pct).slice(0, 2);

        const strongestArea = _flowArcTab === 'yearly'
            ? (yearly.bestMonth ? `${yearly.bestMonth.monthLabel} (${yearly.bestMonth.score})` : 'Insufficient data')
            : (keptDisplay[0] ? `${keptDisplay[0].label} (${Math.round(keptDisplay[0].pct)}%)` : 'Building Baseline');
        const weakArea = _flowArcTab === 'yearly'
            ? (yearly.weakestMonth ? `${yearly.weakestMonth.monthLabel} (${yearly.weakestMonth.score})` : 'N/A')
            : (improveDisplay[0] ? `${improveDisplay[0].label} (${Math.round(improveDisplay[0].pct)}%)` : 'Keep logging activity');

        const pageLabels = ['Score', 'Highlights', 'Pillars', 'Habits & Water', 'Achievements', 'Journey'];
        const earnedTags = profile.behavioralTags.filter(t => t.earned);
        const page = _flowArcPageIdx;
        const todayWaterMl = Math.max(0, Number(monthly.todayWaterMl || st.waterIntakeMl || 0));
        const waterGoalMl = Math.max(250, Number(monthly.waterGoalMl || st.dailyWaterGoalMl || 2500));
        const todayHydrationPct = Math.min(100, Math.round((todayWaterMl / waterGoalMl) * 100));
        const habitRatePct = (monthly.metrics.habits?.available && monthly.metrics.habits?.pct !== null) ? Math.round(monthly.metrics.habits.pct) : null;
        const onTimeRatePct = monthly.onTimePct !== null && monthly.onTimePct !== undefined ? Math.round(monthly.onTimePct) : null;

        let sectionHtml = '';
        if (page === 0) {
            // Section 1: Score Arc Gauge + Core Live Metrics (Sequential Reveal)
            sectionHtml = `
                <div class="fp-arc-stagger-1 fp-flowarc-tile p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div class="flex items-center gap-4">
                        <svg width="116" height="68" viewBox="0 0 120 68" class="shrink-0">
                            <path d="M 20 58 A 40 40 0 0 1 100 58" fill="none" class="fp-flowarc-arc-track" stroke-width="8" stroke-linecap="round"/>
                            <path d="M 20 58 A 40 40 0 0 1 100 58" fill="none" stroke="var(--v-accent, #5f5bf6)" stroke-width="8" stroke-linecap="round" class="fp-arc-gauge-path" style="--arc-offset:${arcOffset};stroke-dashoffset:${arcOffset};"/>
                            <text x="60" y="52" text-anchor="middle" fill="currentColor" font-size="14" font-weight="900">${scoreStr}</text>
                        </svg>
                        <div>
                            <p class="text-[10px] uppercase font-bold fp-flowarc-muted">${_flowArcTab === 'monthly' ? 'Overall Monthly Score' : 'Overall Yearly Score'}</p>
                            <h3 class="text-base sm:text-lg font-black">${active.identity.badgeIcon} ${escapeHtml(active.identity.title)}</h3>
                            <p class="text-[11px] font-bold fp-flowarc-muted">Level ${active.identity.level || 1} • ${escapeHtml(active.identity.tier)}${!active.hasBaseline ? ' • Building baseline' : ''}</p>
                        </div>
                    </div>
                    <div class="grid grid-cols-3 gap-2 shrink-0 text-center">
                        <div class="p-2 rounded-xl bg-black/15 border border-white/10">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Streak</p>
                            <p class="text-xs sm:text-sm font-black text-amber-400">${active.longestStreak}d</p>
                        </div>
                        <div class="p-2 rounded-xl bg-black/15 border border-white/10">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Sessions</p>
                            <p class="text-xs sm:text-sm font-black fp-flowarc-accent-text">${active.totalFocusSessions || 0}</p>
                        </div>
                        <div class="p-2 rounded-xl bg-black/15 border border-white/10">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Water Today</p>
                            <p class="text-xs sm:text-sm font-black text-sky-400">${todayHydrationPct}%</p>
                        </div>
                    </div>
                </div>
                <div class="fp-arc-stagger-2 fp-flowarc-tile p-4 rounded-2xl space-y-2">
                    <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">Identity Snapshot</p>
                    <p class="text-xs font-bold leading-relaxed">"${escapeHtml(active.identity.quote)}"</p>
                    <p class="text-[11px] fp-flowarc-muted"><strong class="text-slate-200">Zenith AI:</strong> ${escapeHtml(active.aiMessage)}</p>
                </div>
                <div class="fp-arc-stagger-3 grid grid-cols-3 gap-2 text-center">
                    <div class="fp-flowarc-tile p-2.5 rounded-2xl">
                        <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Focus Time</p>
                        <p class="text-sm font-black fp-flowarc-accent-text mt-0.5">${active.totalFocusHours}h</p>
                    </div>
                    <div class="fp-flowarc-tile p-2.5 rounded-2xl">
                        <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Tasks Done</p>
                        <p class="text-sm font-black text-emerald-400 mt-0.5">${active.completedTasksCount || 0}</p>
                    </div>
                    <div class="fp-flowarc-tile p-2.5 rounded-2xl">
                        <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Active Days</p>
                        <p class="text-sm font-black text-amber-400 mt-0.5">${active.activeDays || 0}</p>
                    </div>
                </div>
            `;
        } else if (page === 1) {
            // Section 2: Highlights — Where Kept Performance vs Where to Improve
            sectionHtml = `
                <div class="fp-arc-stagger-1 p-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 space-y-2">
                    <p class="text-[10px] font-black uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                        <i class="fa-solid fa-circle-check"></i> Where You Kept Performance
                    </p>
                    ${_flowArcTab === 'monthly'
                        ? (keptDisplay.length > 0
                            ? keptDisplay.map((m, idx) => `<div class="fp-arc-stagger-${Math.min(4, idx + 1)} flex items-center justify-between text-xs font-bold py-1 border-b border-emerald-500/15 last:border-0"><span>${escapeHtml(m.label)}</span><span class="text-emerald-400">${Math.round(m.pct)}%</span></div>`).join('')
                            : '<p class="text-[11px] fp-flowarc-muted">Log activity across your dimensions to surface strengths.</p>')
                        : `<p class="text-xs font-bold">Best Month: <span class="text-emerald-400">${yearly.bestMonth ? `${escapeHtml(yearly.bestMonth.monthLabel)} (${yearly.bestMonth.score})` : 'Building Baseline'}</span></p>
                           <p class="text-[11px] fp-flowarc-muted">Completed Tasks: ${yearly.completedTasksCount} • Sessions: ${yearly.totalFocusSessions || 0}</p>`}
                </div>
                <div class="fp-arc-stagger-2 p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 space-y-2">
                    <p class="text-[10px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                        <i class="fa-solid fa-bullseye"></i> Where to Improve Next
                    </p>
                    ${_flowArcTab === 'monthly'
                        ? (improveDisplay.length > 0
                            ? improveDisplay.map((m, idx) => `<div class="fp-arc-stagger-${Math.min(4, idx + 1)} flex items-center justify-between text-xs font-bold py-1 border-b border-amber-500/15 last:border-0"><span>${escapeHtml(m.label)}</span><span class="text-amber-400">${Math.round(m.pct)}%</span></div>`).join('')
                            : '<p class="text-[11px] fp-flowarc-muted">Keep hitting deadlines & daily hydration targets.</p>')
                        : `<p class="text-xs font-bold">Weakest Month: <span class="text-amber-400">${yearly.weakestMonth ? `${escapeHtml(yearly.weakestMonth.monthLabel)} (${yearly.weakestMonth.score})` : 'N/A'}</span></p>
                           <p class="text-[11px] fp-flowarc-muted">Protect study streak & complete 1+ session on planned days.</p>`}
                </div>
                <div class="fp-arc-stagger-3 fp-flowarc-tile p-3.5 rounded-2xl flex items-center justify-between gap-3">
                    <div>
                        <p class="text-[10px] font-black uppercase tracking-wider fp-flowarc-accent-text">Top Focus Lever</p>
                        <p class="text-xs font-semibold mt-0.5">${escapeHtml(strongestArea)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-[10px] font-black uppercase tracking-wider text-amber-400">Priority Lift</p>
                        <p class="text-xs font-semibold mt-0.5">${escapeHtml(weakArea)}</p>
                    </div>
                </div>
            `;
        } else if (page === 2) {
            // Section 3: Ordered 6-Pillar Breakdown (One by One Reveal + Animated Bars)
            sectionHtml = _flowArcTab === 'monthly' ? `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${metricKeys.map((k, idx) => {
                        const m = monthly.metrics[k];
                        const valStr = (m && m.available && m.pct !== null) ? `${Math.round(m.pct)}%` : 'No data yet';
                        const barPct = (m && m.available && m.pct !== null) ? Math.round(m.pct) : 0;
                        const extraNote = k === 'hydration' ? ` • Today: ${todayHydrationPct}%` : '';
                        return `
                            <div class="fp-flowarc-tile fp-arc-stagger-${Math.min(4, (idx % 4) + 1)} p-3 rounded-2xl space-y-1.5" style="animation-delay:${idx * 65}ms;">
                                <div class="flex items-center justify-between text-xs font-extrabold">
                                    <span>${idx + 1}. ${escapeHtml(m.label)}</span>
                                    <span class="${m.available ? 'fp-flowarc-accent-text' : 'fp-flowarc-muted'}">${valStr}</span>
                                </div>
                                <div class="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
                                    <div class="h-full rounded-full fp-flowarc-bar-fill-anim" style="width:${barPct}%;background:var(--v-accent, #5f5bf6);"></div>
                                </div>
                                <p class="text-[10px] font-semibold fp-flowarc-muted">Weight: ${m.weight} pts${m.available && m.adjustedWeight !== m.weight ? ` → ${m.adjustedWeight} pts` : ''}${extraNote}</p>
                            </div>
                        `;
                    }).join('')}
                </div>
            ` : `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div class="fp-flowarc-tile fp-arc-stagger-1 p-3.5 rounded-2xl">
                        <p class="text-[10px] font-bold uppercase fp-flowarc-muted">Overall Yearly Score</p>
                        <p class="text-lg font-black fp-flowarc-accent-text mt-0.5">${scoreStr} / 100</p>
                    </div>
                    <div class="fp-flowarc-tile fp-arc-stagger-2 p-3.5 rounded-2xl">
                        <p class="text-[10px] font-bold uppercase fp-flowarc-muted">Most Consistent Habit</p>
                        <p class="text-sm font-black mt-0.5">${yearly.mostConsistentHabit ? `${yearly.mostConsistentHabit.icon} ${escapeHtml(yearly.mostConsistentHabit.name)} (${yearly.mostConsistentHabit.count})` : 'No logs yet'}</p>
                    </div>
                    <div class="fp-flowarc-tile fp-arc-stagger-3 p-3.5 rounded-2xl">
                        <p class="text-[10px] font-bold uppercase fp-flowarc-muted">Tasks Completed</p>
                        <p class="text-sm font-black text-emerald-400 mt-0.5">${yearly.completedTasksCount} tasks</p>
                    </div>
                    <div class="fp-flowarc-tile fp-arc-stagger-4 p-3.5 rounded-2xl">
                        <p class="text-[10px] font-bold uppercase fp-flowarc-muted">Growth vs ${yearly.year - 1}</p>
                        <p class="text-sm font-black mt-0.5">${yearly.growthVsPrevYear !== null ? `${yearly.growthVsPrevYear >= 0 ? '+' : ''}${yearly.growthVsPrevYear} pts` : `First tracked year (${yearly.year})`}</p>
                    </div>
                </div>
            `;
        } else if (page === 3) {
            // Section 4: Deep Habits, Hydration & Task Rhythm (Includes Today's Hydration %)
            const hydrationPeriodPct = (active.metrics.hydration?.available && active.metrics.hydration?.pct !== null)
                ? Math.round(active.metrics.hydration.pct)
                : todayHydrationPct;
            const courses = Array.isArray(st.courses) ? st.courses : [];
            const habitsList = Array.isArray(st.habits) ? st.habits : [];
            sectionHtml = `
                <div class="fp-arc-stagger-1 fp-flowarc-tile p-4 rounded-2xl space-y-2.5 border" style="border-color:rgba(56,189,248,0.35);">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-black uppercase tracking-widest text-sky-400 flex items-center gap-1.5">
                            <i class="fa-solid fa-droplet"></i> Live Hydration Breakdown
                        </span>
                        <span class="text-xs font-black text-sky-400">Today: ${todayHydrationPct}%</span>
                    </div>
                    <div class="grid grid-cols-2 gap-2.5">
                        <div class="p-2.5 rounded-xl bg-black/15 border border-white/10">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Today's Intake</p>
                            <p class="text-sm font-black text-sky-400 mt-0.5">${todayWaterMl} / ${waterGoalMl} ml</p>
                        </div>
                        <div class="p-2.5 rounded-xl bg-black/15 border border-white/10">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">${_flowArcTab === 'monthly' ? 'Monthly' : 'Yearly'} Hydration</p>
                            <p class="text-sm font-black fp-flowarc-accent-text mt-0.5">${hydrationPeriodPct}% (${active.waterTrackedDays || (todayWaterMl > 0 ? 1 : 0)}d)</p>
                        </div>
                    </div>
                    <div class="w-full h-2 rounded-full bg-black/25 overflow-hidden">
                        <div class="h-full rounded-full fp-flowarc-bar-fill-anim bg-sky-400" style="width:${todayHydrationPct}%;"></div>
                    </div>
                </div>
                <div class="fp-arc-stagger-2 grid grid-cols-2 gap-2.5">
                    <div class="fp-flowarc-tile p-3.5 rounded-2xl space-y-1">
                        <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habit Completion</p>
                        <p class="text-base font-black text-emerald-400">${habitRatePct !== null ? `${habitRatePct}%` : '—'}</p>
                        <p class="text-[10px] fp-flowarc-muted">${habitsList.length} active habit${habitsList.length === 1 ? '' : 's'}</p>
                    </div>
                    <div class="fp-flowarc-tile p-3.5 rounded-2xl space-y-1">
                        <p class="text-[9px] uppercase font-bold fp-flowarc-muted">On-Time Tasks</p>
                        <p class="text-base font-black text-amber-400">${onTimeRatePct !== null ? `${onTimeRatePct}%` : '—'}</p>
                        <p class="text-[10px] fp-flowarc-muted">${active.completedTasksCount || 0} completed in period</p>
                    </div>
                </div>
                <div class="fp-arc-stagger-3 fp-flowarc-tile p-3.5 rounded-2xl space-y-2">
                    <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">Active Courses (${courses.length})</p>
                    <div class="flex flex-wrap gap-1.5">
                        ${courses.length > 0
                            ? courses.slice(0, 8).map(c => `<span class="px-2.5 py-1 rounded-full text-[10px] font-bold border border-white/15 bg-black/15 flex items-center gap-1.5"><span class="w-2 h-2 rounded-full shrink-0" style="background:${c.color || '#5f5bf6'};"></span>${escapeHtml(c.name)}</span>`).join('')
                            : '<span class="text-[11px] fp-flowarc-muted">No courses added yet.</span>'}
                    </div>
                </div>
            `;
        } else if (page === 4) {
            // Section 5: Sequential Achievements & Earned Behavioral Tags (placed BEFORE very last page)
            sectionHtml = `
                <div class="fp-arc-stagger-1 fp-flowarc-tile p-4 rounded-2xl space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">Sequential Level Milestones</p>
                        <span class="text-[10px] font-bold fp-flowarc-muted">Unlocks strictly in order</span>
                    </div>
                    <div class="space-y-1.5">
                        ${profile.milestones.map((m, idx) => `
                            <div class="fp-arc-stagger-${Math.min(4, (idx % 4) + 1)} p-2.5 rounded-xl border flex items-center justify-between gap-2 ${m.earned ? 'border-emerald-500/35 bg-emerald-500/10' : 'border-white/10 bg-black/15 opacity-70'}" style="animation-delay:${idx * 55}ms;">
                                <div class="min-w-0">
                                    <p class="text-xs font-extrabold truncate">Lv${m.level} • ${escapeHtml(m.title)}</p>
                                    <p class="text-[10px] fp-flowarc-muted truncate">${escapeHtml(m.requirement)}</p>
                                </div>
                                <span class="text-[10px] font-black shrink-0 ${m.earned ? 'text-emerald-400' : 'fp-flowarc-muted'}">
                                    ${m.earned ? '✓ Unlocked' : escapeHtml(m.progress)}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                <div class="fp-arc-stagger-2 fp-flowarc-tile p-4 rounded-2xl space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">Earned Behavioral Tags (${earnedTags.length}/${profile.behavioralTags.length})</p>
                        <span class="text-[10px] fp-flowarc-muted">Real milestones</span>
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                        ${profile.behavioralTags.map(t => `
                            <span title="${escapeHtml(t.reason)}" class="px-2.5 py-1 rounded-full text-[11px] font-bold border ${t.earned ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' : 'border-white/10 bg-black/15 opacity-55'}">
                                ${t.icon} ${escapeHtml(t.name)} ${t.earned ? '' : '🔒'}
                            </span>
                        `).join('')}
                    </div>
                    <p class="text-[9.5px] italic fp-flowarc-muted pt-1">★ This is your earned progress — keep logging real consistency rather than ticking undone items.</p>
                </div>
            `;
        } else {
            // Section 6 (Very Last Page): Your Productivity Journey + Final Student Identity Reveal
            sectionHtml = `
                <div class="fp-arc-stagger-1">${render12MonthChartHtml(yearly)}</div>
                <div class="fp-arc-stagger-2 p-4 rounded-2xl border space-y-2.5" style="border-color:rgba(var(--v-accent-rgb,95,91,246),0.45);background:linear-gradient(135deg, rgba(var(--v-accent-rgb,95,91,246),0.18), rgba(236,72,153,0.12));">
                    <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">
                        ${_flowArcTab === 'monthly' ? `MONTHLY IDENTITY • ${escapeHtml(monthly.monthLabel.toUpperCase())}` : `YOUR YEARLY PERSONAL IDENTITY • ${yearly.year}`}
                    </p>
                    <div class="flex items-baseline justify-between gap-2 flex-wrap">
                        <h3 class="text-xl font-black">${active.identity.badgeIcon} ${escapeHtml(active.identity.title)}</h3>
                        <span class="text-lg font-black fp-flowarc-accent-text">${scoreStr} / 100</span>
                    </div>
                    <p class="text-xs font-semibold">${escapeHtml(active.identity.quote)}</p>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                        <div><span class="fp-flowarc-muted">${_flowArcTab === 'monthly' ? 'Strongest area:' : 'Strongest month:'}</span> <strong>${escapeHtml(strongestArea)}</strong></div>
                        <div><span class="fp-flowarc-muted">${_flowArcTab === 'monthly' ? 'Improve next:' : 'Weakest month:'}</span> <strong>${escapeHtml(weakArea)}</strong></div>
                        <div><span class="fp-flowarc-muted">Overall tier:</span> <strong>Level ${active.identity.level || 1} (${escapeHtml(active.identity.tier)})</strong></div>
                    </div>
                    <div class="pt-2 border-t border-white/15 text-xs italic fp-flowarc-muted">
                        <strong class="not-italic">Zenith AI:</strong> "${escapeHtml(active.aiMessage)}"
                    </div>
                    <div class="pt-2.5 mt-1 border-t border-white/15 flex justify-center">
                        <button type="button" data-fp-click="openFlowArcDetailedReport" class="v-accent-btn px-5 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-2 shadow-md transition hover:opacity-95">
                            <i class="fa-solid fa-file-lines"></i>
                            <span>Detailed Report</span>
                        </button>
                    </div>
                </div>
            `;
        }

        if (_flowArcDetailedMode) {
            const courses = Array.isArray(st.courses) ? st.courses : [];
            const habitsList = Array.isArray(st.habits) ? st.habits : [];
            const hydrationPeriodPct = (active.metrics.hydration?.available && active.metrics.hydration?.pct !== null)
                ? Math.round(active.metrics.hydration.pct)
                : todayHydrationPct;
            const periodLabel = _flowArcTab === 'yearly' ? `Year ${yearly.year}` : monthly.monthLabel;
            const unlockedCount = profile.milestones.filter(m => m.earned).length;
            box.innerHTML = `
                <div class="space-y-3.5 max-h-[85vh] overflow-y-auto pr-1 text-left">
                    <!-- Detailed Report Header -->
                    <div class="flex items-center justify-between gap-2 flex-wrap sticky top-0 z-10 pb-2 border-b border-white/15" style="background:inherit;">
                        <div class="flex items-center gap-2 min-w-0">
                            <button type="button" data-fp-click="closeFlowArcDetailedReport" class="fp-flowarc-ctrl-btn px-3 py-1.5 rounded-xl text-xs font-bold shrink-0">← Back</button>
                            <div class="min-w-0">
                                <p class="text-[9.5px] font-black uppercase tracking-widest fp-flowarc-accent-text truncate">Overall Detailed Report</p>
                                <h2 class="text-sm sm:text-base font-black truncate">${escapeHtml(periodLabel)} • Full Summary</h2>
                            </div>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                            <div id="fp-flowarc-detail-tab-track" class="fp-spring-track relative p-1 rounded-full bg-black/20 border border-white/15 inline-flex items-center text-[11px] font-extrabold isolate">
                                <span id="fp-flowarc-detail-tab-pill" aria-hidden="true" class="fp-spring-thumb rounded-full shadow-sm" style="background:var(--v-accent);"></span>
                                <button type="button" id="fp-flowarc-detail-btn-monthly" data-fp-click="setFlowArcReportTab" data-fp-arg0="monthly" class="relative z-10 px-3 py-1 rounded-full transition-colors duration-200 ${_flowArcTab === 'monthly' ? '' : 'opacity-70 hover:opacity-100'}" style="${_flowArcTab === 'monthly' ? 'color:var(--v-accent-fg);' : ''}">Monthly</button>
                                <button type="button" id="fp-flowarc-detail-btn-yearly" data-fp-click="setFlowArcReportTab" data-fp-arg0="yearly" class="relative z-10 px-3 py-1 rounded-full transition-colors duration-200 ${_flowArcTab === 'yearly' ? '' : 'opacity-70 hover:opacity-100'}" style="${_flowArcTab === 'yearly' ? 'color:var(--v-accent-fg);' : ''}">Yearly</button>
                            </div>
                            <button type="button" data-fp-click="closeFlowArcModal" class="fp-flowarc-ctrl-btn w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0" aria-label="Close Detailed Report">
                                <i class="fa-solid fa-xmark"></i>
                            </button>
                        </div>
                    </div>

                    <!-- 1. Identity & Overall Score -->
                    <div class="fp-flowarc-tile p-4 rounded-2xl border space-y-2.5" style="border-color:rgba(var(--v-accent-rgb,95,91,246),0.45);background:linear-gradient(135deg, rgba(var(--v-accent-rgb,95,91,246),0.18), rgba(var(--v-secondary-rgb,34,211,238),0.10));">
                        <div class="flex items-center justify-between gap-3 flex-wrap">
                            <div>
                                <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">${_flowArcTab === 'monthly' ? 'MONTHLY PERFORMANCE IDENTITY' : 'YEARLY PERFORMANCE IDENTITY'}</p>
                                <h3 class="text-lg sm:text-xl font-black mt-0.5">${active.identity.badgeIcon} ${escapeHtml(active.identity.title)}</h3>
                                <p class="text-[11px] font-bold fp-flowarc-muted">Level ${active.identity.level || 1} • ${escapeHtml(active.identity.tier)} • Milestone Lv${profile.level}/5</p>
                            </div>
                            <div class="px-3.5 py-2 rounded-2xl bg-black/20 border border-white/15 text-center shrink-0">
                                <p class="text-[9px] font-bold uppercase fp-flowarc-muted">Overall Score</p>
                                <p class="text-xl font-black fp-flowarc-accent-text">${scoreStr} <span class="text-xs font-bold fp-flowarc-muted">/100</span></p>
                            </div>
                        </div>
                        <p class="text-xs font-semibold">"${escapeHtml(active.identity.quote)}"</p>
                        <div class="pt-2 border-t border-white/15 text-xs italic fp-flowarc-muted">
                            <strong class="not-italic">Zenith AI Coach:</strong> "${escapeHtml(active.aiMessage)}"
                        </div>
                    </div>

                    <!-- 2. Core Executive Numbers -->
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Focus Time</p>
                            <p class="text-base font-black fp-flowarc-accent-text">${active.totalFocusHours}h <span class="text-[11px] font-bold fp-flowarc-muted">(${active.totalFocusSessions || 0} sess)</span></p>
                        </div>
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Longest Streak</p>
                            <p class="text-base font-black text-amber-400">${active.longestStreak} days</p>
                        </div>
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Tasks Completed</p>
                            <p class="text-base font-black text-emerald-400">${active.completedTasksCount || 0} tasks</p>
                        </div>
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Habit Rate</p>
                            <p class="text-base font-black text-emerald-400">${habitRatePct !== null ? `${habitRatePct}%` : '—'} <span class="text-[11px] font-bold fp-flowarc-muted">(${habitsList.length} active)</span></p>
                        </div>
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">On-Time Rate</p>
                            <p class="text-base font-black text-amber-400">${onTimeRatePct !== null ? `${onTimeRatePct}%` : '—'}</p>
                        </div>
                        <div class="fp-flowarc-tile p-3 rounded-2xl">
                            <p class="text-[9px] uppercase font-bold fp-flowarc-muted">Hydration</p>
                            <p class="text-base font-black text-sky-400">${hydrationPeriodPct}% <span class="text-[11px] font-bold fp-flowarc-muted">(Today ${todayHydrationPct}%)</span></p>
                        </div>
                    </div>

                    <!-- 3. 6-Pillar Detailed Breakdown -->
                    <div class="fp-flowarc-tile p-4 rounded-2xl space-y-2.5">
                        <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">6-Pillar Weighted Breakdown</p>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            ${metricKeys.map((k, idx) => {
                                const m = active.metrics[k] || monthly.metrics[k];
                                const valStr = (m && m.available && m.pct !== null) ? `${Math.round(m.pct)}%` : 'No data yet';
                                const barPct = (m && m.available && m.pct !== null) ? Math.round(m.pct) : 0;
                                return `
                                    <div class="p-2.5 rounded-xl bg-black/15 border border-white/10 space-y-1">
                                        <div class="flex items-center justify-between text-xs font-extrabold">
                                            <span>${idx + 1}. ${escapeHtml(m.label)}</span>
                                            <span class="${m.available ? 'fp-flowarc-accent-text' : 'fp-flowarc-muted'}">${valStr}</span>
                                        </div>
                                        <div class="w-full h-1.5 rounded-full bg-black/25 overflow-hidden">
                                            <div class="h-full rounded-full" style="width:${barPct}%;background:var(--v-accent,#5f5bf6);"></div>
                                        </div>
                                        <p class="text-[9.5px] font-semibold fp-flowarc-muted">Weight: ${m.weight} pts${m.available && m.adjustedWeight !== m.weight ? ` → ${m.adjustedWeight} pts` : ''}</p>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <!-- 4. Strengths, Growth Priority & Badges -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div class="p-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 space-y-1">
                            <p class="text-[10px] font-black uppercase tracking-wider text-emerald-400">Where You Kept Performance</p>
                            <p class="text-xs font-bold">${escapeHtml(strongestArea)}</p>
                            <p class="text-[11px] fp-flowarc-muted">Active Days: ${active.activeDays || 0} • Most Consistent Habit: ${yearly.mostConsistentHabit ? `${yearly.mostConsistentHabit.icon} ${escapeHtml(yearly.mostConsistentHabit.name)}` : 'Keep logging'}</p>
                        </div>
                        <div class="p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 space-y-1">
                            <p class="text-[10px] font-black uppercase tracking-wider text-amber-400">Where to Improve Next</p>
                            <p class="text-xs font-bold">${escapeHtml(weakArea)}</p>
                            <p class="text-[11px] fp-flowarc-muted">Milestones Unlocked: ${unlockedCount}/${profile.milestones.length} • Behavioral Tags: ${earnedTags.length}/${profile.behavioralTags.length} • Courses: ${courses.length}</p>
                        </div>
                    </div>

                    <!-- 5. 12-Month Progression Chart -->
                    ${render12MonthChartHtml(yearly)}

                    <!-- 6. Centered Share Every Options Dock -->
                    <div id="fp-flowarc-detailed-share-bar" class="fp-flowarc-tile p-4 rounded-2xl space-y-2.5 text-center border" style="border-color:rgba(var(--v-accent-rgb,95,91,246),0.35);">
                        <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">Share Complete Report — Every Option</p>
                        <div class="flex flex-wrap items-center justify-center gap-2">
                            <button type="button" data-fp-click="openFlowArcDetailedShare" data-fp-arg0="image" class="v-accent-btn px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm">
                                <i class="fa-solid fa-image"></i> <span>Share Image</span>
                            </button>
                            <button type="button" data-fp-click="openFlowArcDetailedShare" data-fp-arg0="save" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
                                <i class="fa-solid fa-download"></i> <span>Save PNG</span>
                            </button>
                            <button type="button" data-fp-click="openFlowArcDetailedShare" data-fp-arg0="text" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
                                <i class="fa-solid fa-share-nodes"></i> <span>Share Text</span>
                            </button>
                            <button type="button" data-fp-click="copyFlowArcDetailedReportText" data-fp-arg0="$el" data-fp-argtypes="$el" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
                                <i class="fa-solid fa-copy"></i> <span class="fp-copy-report-lbl">Copy Full Report</span>
                            </button>
                            <button type="button" data-fp-click="openShareModal" data-fp-arg0="detailed-report" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
                                <i class="fa-solid fa-wand-magic-sparkles"></i> <span>Share Studio</span>
                            </button>
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        box.innerHTML = `
            <div class="space-y-3.5 max-h-[84vh] overflow-y-auto pr-1 text-left">
                <!-- Segment Progress Bar -->
                <div class="flex items-center justify-between gap-2">
                    <div class="grid grid-cols-6 gap-1 flex-1">
                        ${pageLabels.map((lbl, idx) => `
                            <button type="button" data-fp-click="setFlowArcSectionPage" data-fp-arg0="${idx}" data-fp-argtypes="num" class="text-left space-y-1 group">
                                <div class="h-1.5 rounded-full overflow-hidden bg-white/15">
                                    <div class="h-full rounded-full transition-all duration-300" style="width:${idx <= page ? '100%' : '0%'};background:var(--v-accent,#5f5bf6);"></div>
                                </div>
                                <span class="block text-[8.5px] font-extrabold truncate ${idx === page ? 'fp-flowarc-accent-text' : 'fp-flowarc-muted opacity-70'}">${idx + 1}. ${lbl}</span>
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" data-fp-click="closeFlowArcModal" class="fp-flowarc-ctrl-btn w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0" aria-label="Close Flow Arc">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <!-- Capture Surface for Direct In-Place Sharing -->
                <div id="fp-flowarc-capture-surface" class="fp-flowarc-step-enter space-y-3 rounded-2xl p-1">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                            <p class="text-[10px] font-black uppercase tracking-widest fp-flowarc-accent-text">My Performance Flow • ${escapeHtml(pageLabels[page])}</p>
                            <h2 class="text-base sm:text-lg font-black tracking-tight">${_flowArcTab === 'monthly' ? escapeHtml(monthly.monthLabel) : `Year ${yearly.year}`} Report</h2>
                        </div>
                        <div id="fp-flowarc-tab-track" class="fp-spring-track relative p-1 rounded-full bg-black/20 border border-white/15 inline-flex items-center text-xs font-extrabold isolate">
                            <span id="fp-flowarc-tab-pill" aria-hidden="true" class="fp-spring-thumb rounded-full shadow-sm" style="background:var(--v-accent);"></span>
                            <button type="button" id="fp-flowarc-btn-monthly" data-fp-click="setFlowArcReportTab" data-fp-arg0="monthly" class="relative z-10 px-3.5 py-1 rounded-full transition-colors duration-200 ${_flowArcTab === 'monthly' ? '' : 'opacity-70 hover:opacity-100'}" style="${_flowArcTab === 'monthly' ? 'color:var(--v-accent-fg);' : ''}">Monthly</button>
                            <button type="button" id="fp-flowarc-btn-yearly" data-fp-click="setFlowArcReportTab" data-fp-arg0="yearly" class="relative z-10 px-3.5 py-1 rounded-full transition-colors duration-200 ${_flowArcTab === 'yearly' ? '' : 'opacity-70 hover:opacity-100'}" style="${_flowArcTab === 'yearly' ? 'color:var(--v-accent-fg);' : ''}">Yearly</button>
                        </div>
                    </div>

                    ${sectionHtml}
                </div>

                <!-- Section Stepper Footer + Direct Share Current Page -->
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-white/15 flex-wrap">
                    <button type="button" data-fp-click="stepFlowArcSectionPage" data-fp-arg0="-1" data-fp-argtypes="num" class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold shrink-0">← Prev</button>
                    <button type="button" data-fp-click="openShareModal" data-fp-arg0="flowarc" data-fp-arg1="${page}" data-fp-argtypes="str,num" class="v-accent-btn px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-md shrink-0">
                        <i class="fa-solid fa-share-nodes"></i> <span>Share Page ${page + 1}/${FLOW_ARC_PAGE_COUNT}</span>
                    </button>
                    <button type="button" data-fp-click="${page === FLOW_ARC_PAGE_COUNT - 1 ? 'closeFlowArcModal' : 'stepFlowArcSectionPage'}" ${page === FLOW_ARC_PAGE_COUNT - 1 ? '' : 'data-fp-arg0="1" data-fp-argtypes="num"'} class="fp-flowarc-ctrl-btn px-3.5 py-2 rounded-xl text-xs font-bold shrink-0">
                        ${page === FLOW_ARC_PAGE_COUNT - 1 ? 'Done ✓' : 'Next →'}
                    </button>
                </div>
            </div>
        `;
        if (typeof window.fpAnimateRebuiltSpringTrack === 'function') {
            window.fpAnimateRebuiltSpringTrack(
                _flowArcDetailedMode ? 'fp-flowarc-detail-tab-track' : 'fp-flowarc-tab-track',
                _flowArcDetailedMode ? 'fp-flowarc-detail-tab-pill' : 'fp-flowarc-tab-pill',
                _flowArcDetailedMode ? `fp-flowarc-detail-btn-${_flowArcPrevTab}` : `fp-flowarc-btn-${_flowArcPrevTab}`,
                _flowArcDetailedMode ? `fp-flowarc-detail-btn-${_flowArcTab}` : `fp-flowarc-btn-${_flowArcTab}`
            );
            _flowArcPrevTab = _flowArcTab;
        }
    }
    window.getZenithFlowArcSharePagePayload = function(pageIdx = _flowArcPageIdx) {
        const st = window.appState || {};
        const now = new Date();
        const monthly = evaluateMonthlyPerformance(st, now.getFullYear(), now.getMonth());
        const yearly = evaluateYearlyPerformance(st, now.getFullYear());
        const profile = evaluateProfileBadgesAndTags(st);
        const active = _flowArcTab === 'yearly' ? yearly : monthly;
        const pageLabels = ['Score', 'Highlights', 'Pillars', 'Habits & Water', 'Achievements', 'Journey'];
        const page = Math.max(0, Math.min(pageLabels.length - 1, Number(pageIdx) || 0));
        const scoreStr = active.score !== null ? active.score.toFixed(1) : '—';
        const periodLabel = _flowArcTab === 'yearly' ? `Year ${yearly.year}` : monthly.monthLabel;
        const todayWaterMl = Math.max(0, Number(monthly.todayWaterMl || st.waterIntakeMl || 0));
        const waterGoalMl = Math.max(250, Number(monthly.waterGoalMl || st.dailyWaterGoalMl || 2500));
        const todayHydrationPct = Math.min(100, Math.round((todayWaterMl / waterGoalMl) * 100));
        const earnedTags = profile.behavioralTags.filter(t => t.earned);
        const appLink = 'https://github.com/foc-it/FocusPulse';
        const userName = (st.user && st.user.name && st.user.name !== 'Guest' && st.user.name !== 'Student Scholar') ? st.user.name : 'FocusPulse Member';

        if (page === 0) {
            return {
                title: `Performance Flow • ${periodLabel}`,
                badge: `Flow Arc • ${periodLabel}`,
                headline: `${active.identity.badgeIcon} ${active.identity.title} (${scoreStr}/100)`,
                body: `Level ${active.identity.level || 1} • ${active.identity.tier}. "${active.identity.quote}"`,
                metrics: [
                    { label: 'Focus Time', value: `${active.totalFocusHours}h` },
                    { label: 'Longest Streak', value: `${active.longestStreak}d` },
                    { label: 'Tasks Done', value: `${active.completedTasksCount || 0}` },
                    { label: 'Water Today', value: `${todayHydrationPct}%` }
                ],
                text: `🌊 FocusPulse ${periodLabel}: ${active.identity.title} (${scoreStr}/100) • Focus ${active.totalFocusHours}h • Streak ${active.longestStreak}d • Water ${todayHydrationPct}%\n${appLink}`,
                url: appLink
            };
        }
        if (page === 1) {
            const metricKeys = ['habits', 'tasks', 'onTime', 'hydration', 'streak', 'focus'];
            const avail = metricKeys.map(k => monthly.metrics[k]).filter(m => m && m.available && m.pct !== null).sort((a, b) => b.pct - a.pct);
            const bestArea = avail[0] ? `${avail[0].label} (${Math.round(avail[0].pct)}%)` : 'Building Baseline';
            const nextArea = avail.length > 1 ? `${avail[avail.length - 1].label} (${Math.round(avail[avail.length - 1].pct)}%)` : 'Daily Consistency';
            return {
                title: `Performance Flow • Highlights`,
                badge: '02 • Kept vs Improve',
                headline: `${userName}'s ${periodLabel} Highlights`,
                body: `Strongest dimension: ${bestArea}. Priority growth area: ${nextArea}.`,
                metrics: avail.slice(0, 4).map(m => ({ label: m.label, value: `${Math.round(m.pct)}%` })),
                text: `🎯 FocusPulse Highlights (${periodLabel}): Strongest ${bestArea} | Improve ${nextArea}\n${appLink}`,
                url: appLink
            };
        }
        if (page === 2) {
            const metricKeys = ['habits', 'tasks', 'onTime', 'hydration', 'streak', 'focus'];
            return {
                title: `Performance Flow • 6 Pillars`,
                badge: `03 • Pillars (${periodLabel})`,
                headline: `6-Pillar Breakdown • ${scoreStr} Score`,
                body: `Weighted mastery across Habits, Tasks, Punctuality, Hydration, Streaks & Focus.`,
                metrics: metricKeys.map(k => {
                    const m = monthly.metrics[k];
                    return { label: m.label, value: (m && m.available && m.pct !== null) ? `${Math.round(m.pct)}%` : 'No data' };
                }),
                text: `📊 FocusPulse 6 Pillars (${periodLabel}): Overall ${scoreStr}/100\n${appLink}`,
                url: appLink
            };
        }
        if (page === 3) {
            const habitRatePct = (monthly.metrics.habits?.available && monthly.metrics.habits?.pct !== null) ? Math.round(monthly.metrics.habits.pct) : 0;
            const onTimeRatePct = monthly.onTimePct !== null && monthly.onTimePct !== undefined ? Math.round(monthly.onTimePct) : 0;
            return {
                title: `Performance Flow • Habits & Hydration`,
                badge: '04 • Habits & Hydration',
                headline: `💧 ${todayWaterMl}ml Water • ${habitRatePct}% Habits`,
                body: `Today hydration at ${todayHydrationPct}% of ${waterGoalMl}ml target alongside ${onTimeRatePct}% on-time tasks.`,
                metrics: [
                    { label: 'Water Today', value: `${todayWaterMl}ml (${todayHydrationPct}%)` },
                    { label: 'Habit Consistency', value: `${habitRatePct}%` },
                    { label: 'On-Time Tasks', value: `${onTimeRatePct}%` },
                    { label: 'Active Courses', value: `${(st.courses || []).length}` }
                ],
                text: `💧 FocusPulse Habits & Hydration: Water ${todayHydrationPct}% • Habits ${habitRatePct}% • On-Time ${onTimeRatePct}%\n${appLink}`,
                url: appLink
            };
        }
        if (page === 4) {
            const unlockedCount = profile.milestones.filter(m => m.earned).length;
            const tagPreview = earnedTags.slice(0, 3).map(t => `${t.icon} ${t.name}`).join(' • ') || 'Building first badge';
            return {
                title: `Performance Flow • Achievements`,
                badge: '05 • Levels & Tags',
                headline: `Lv${profile.level} Unlocked • ${earnedTags.length} Tags`,
                body: tagPreview,
                metrics: [
                    { label: 'Current Level', value: `Level ${profile.level} / 5` },
                    { label: 'Milestones Done', value: `${unlockedCount} / ${profile.milestones.length}` },
                    { label: 'Behavioral Tags', value: `${earnedTags.length} / ${profile.behavioralTags.length}` },
                    { label: 'Longest Streak', value: `${active.longestStreak}d` }
                ],
                text: `🏅 FocusPulse Achievements: Level ${profile.level} & ${earnedTags.length} Behavioral Tags earned!\n${appLink}`,
                url: appLink
            };
        }
        return {
            title: `Performance Flow • ${periodLabel} Journey`,
            badge: `06 • ${periodLabel} Journey`,
            headline: `${active.identity.badgeIcon} ${active.identity.title}`,
            body: active.aiMessage || active.identity.quote,
            metrics: [
                { label: 'Overall Score', value: `${scoreStr} / 100` },
                { label: 'Level & Tier', value: `Lv${active.identity.level || 1} • ${active.identity.tier}` },
                { label: 'Focus Logged', value: `${active.totalFocusHours}h` },
                { label: 'Tasks Completed', value: `${active.completedTasksCount || 0}` }
            ],
            text: `🚀 FocusPulse Journey (${periodLabel}): ${active.identity.title} (${scoreStr}/100) • ${active.totalFocusHours}h focus • ${active.completedTasksCount || 0} tasks done\n${appLink}`,
            url: appLink
        };
    };

    window.getZenithDetailedReportPayload = function() {
        const st = window.appState || {};
        const now = new Date();
        const monthly = evaluateMonthlyPerformance(st, now.getFullYear(), now.getMonth());
        const yearly = evaluateYearlyPerformance(st, now.getFullYear());
        const profile = evaluateProfileBadgesAndTags(st);
        const active = _flowArcTab === 'yearly' ? yearly : monthly;
        const metricKeys = ['habits', 'tasks', 'onTime', 'hydration', 'streak', 'focus'];
        const scoreStr = active.score !== null ? active.score.toFixed(1) : '—';
        const periodLabel = _flowArcTab === 'yearly' ? `Year ${yearly.year}` : monthly.monthLabel;
        const todayWaterMl = Math.max(0, Number(monthly.todayWaterMl || st.waterIntakeMl || 0));
        const waterGoalMl = Math.max(250, Number(monthly.waterGoalMl || st.dailyWaterGoalMl || 2500));
        const todayHydrationPct = Math.min(100, Math.round((todayWaterMl / waterGoalMl) * 100));
        const earnedTags = profile.behavioralTags.filter(t => t.earned);
        const unlockedCount = profile.milestones.filter(m => m.earned).length;
        const appLink = 'https://github.com/foc-it/FocusPulse';
        const userName = (st.user && st.user.name && st.user.name !== 'Guest' && st.user.name !== 'Student Scholar') ? st.user.name : 'FocusPulse Member';

        const pillarLines = metricKeys.map((k, idx) => {
            const m = active.metrics[k] || monthly.metrics[k];
            const val = (m && m.available && m.pct !== null) ? `${Math.round(m.pct)}%` : 'No data yet';
            return `${idx + 1}. ${m.label}: ${val} (Weight ${m.weight} pts)`;
        }).join('\n');

        const fullText = [
            `📊 FocusPulse Overall Detailed Report (${periodLabel}) — ${userName}`,
            `Identity: ${active.identity.badgeIcon} ${active.identity.title} (Level ${active.identity.level || 1} • ${active.identity.tier})`,
            `Overall Score: ${scoreStr} / 100`,
            ``,
            `— 6-Pillar Breakdown —`,
            pillarLines,
            ``,
            `— Summary Highlights —`,
            `Focus Time: ${active.totalFocusHours}h (${active.totalFocusSessions || 0} sessions)`,
            `Tasks Completed: ${active.completedTasksCount || 0} • Longest Streak: ${active.longestStreak}d`,
            `Active Days: ${active.activeDays || 0} • Water Today: ${todayWaterMl}/${waterGoalMl}ml (${todayHydrationPct}%)`,
            `Milestones: ${unlockedCount}/${profile.milestones.length} • Behavioral Tags: ${earnedTags.length}/${profile.behavioralTags.length}`,
            ``,
            `Zenith AI: "${active.aiMessage}"`,
            appLink
        ].join('\n');

        return {
            title: `Detailed Performance Report • ${periodLabel}`,
            badge: `Detailed Report • ${periodLabel}`,
            headline: `${active.identity.badgeIcon} ${active.identity.title} (${scoreStr}/100)`,
            body: `Level ${active.identity.level || 1} • ${active.identity.tier} — ${active.aiMessage}`,
            metrics: [
                { label: 'Habits Rate', value: (active.metrics.habits?.available && active.metrics.habits?.pct !== null) ? `${Math.round(active.metrics.habits.pct)}%` : 'No data' },
                { label: 'Tasks Rate', value: (active.metrics.tasks?.available && active.metrics.tasks?.pct !== null) ? `${Math.round(active.metrics.tasks.pct)}%` : 'No data' },
                { label: 'On-Time Rate', value: (active.metrics.onTime?.available && active.metrics.onTime?.pct !== null) ? `${Math.round(active.metrics.onTime.pct)}%` : 'No data' },
                { label: 'Hydration', value: (active.metrics.hydration?.available && active.metrics.hydration?.pct !== null) ? `${Math.round(active.metrics.hydration.pct)}%` : `${todayHydrationPct}% today` },
                { label: 'Longest Streak', value: `${active.longestStreak}d` },
                { label: 'Focus Time', value: `${active.totalFocusHours}h (${active.totalFocusSessions || 0})` },
                { label: 'Milestones', value: `${unlockedCount} / ${profile.milestones.length}` },
                { label: 'Earned Tags', value: `${earnedTags.length} / ${profile.behavioralTags.length}` }
            ],
            text: fullText,
            url: appLink
        };
    };

    window.copyFlowArcDetailedReportText = function(btn) {
        const payload = window.getZenithDetailedReportPayload();
        const done = () => {
            const lbl = btn ? btn.querySelector('.fp-copy-report-lbl') : null;
            if (lbl) {
                lbl.innerText = 'Copied ✓';
                setTimeout(() => { lbl.innerText = 'Copy Full Report'; }, 1800);
            }
            if (typeof showNotification === 'function') {
                showNotification('Full Report Copied', 'Complete monthly/yearly detailed report copied to clipboard.', 'success');
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(payload.text).then(done).catch(() => {});
        } else {
            const ta = document.createElement('textarea');
            ta.value = payload.text;
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); done(); } catch (_) {}
            document.body.removeChild(ta);
        }
    };

    window.openFlowArcDetailedShare = function(actionType) {
        if (typeof window.openShareModal !== 'function') return;
        window.openShareModal('detailed-report');
        if (actionType === 'image' && typeof window.triggerDirectImageShare === 'function') {
            setTimeout(() => window.triggerDirectImageShare(), 60);
        } else if (actionType === 'save' && typeof window.downloadShareCardImage === 'function') {
            setTimeout(() => window.downloadShareCardImage(), 60);
        } else if (actionType === 'text' && typeof window.triggerNativeOrSystemShare === 'function') {
            setTimeout(() => window.triggerNativeOrSystemShare(), 60);
        }
    };
    window.renderMyPerformanceFlowModal = renderMyPerformanceFlowModal;
})();
