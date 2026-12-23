// =========================================================================
// FocusPulse v1.0.1 - Conflict-Free Record-Level Offline-First Sync Engine
// Pure deterministic merge, tombstones, persistent op-queue, & checkpoints
// Compatible with both Browser (<script>) & Node test runners (module.exports)
// =========================================================================

(function(globalScope) {
    'use strict';

    const DEFAULT_SYNC_KEY_PREFIX = 'focuspulse_sync_meta_v2_';
    const DEFAULT_DEVICE_ID_KEY = 'focuspulse_device_id_v1';
    const MAX_APPLIED_OPS = 300;
    const MAX_TOMBSTONES_PER_BUCKET = 250;
    const PREF_GROUPS = ['appearance', 'timerSettings', 'notifications', 'profile'];

    function deepClone(obj) {
        if (obj === null || typeof obj !== 'object') return obj;
        try {
            return JSON.parse(JSON.stringify(obj));
        } catch (e) {
            return obj;
        }
    }

    function stripUndefinedDeep(value) {
        if (value === undefined) return null;
        if (value === null || typeof value !== 'object') return value;
        if (Array.isArray(value)) {
            return value.filter(v => v !== undefined).map(v => stripUndefinedDeep(v));
        }
        // Preserve Firestore FieldValue sentinels (e.g. serverTimestamp()) without flattening internals,
        // checking actual prototype rather than own `.constructor` property (prevents constructor-key bypass)
        const proto = Object.getPrototypeOf(value);
        if (typeof value._methodName === 'string' || (proto !== Object.prototype && proto !== null && !(value instanceof Date))) {
            return value;
        }
        const out = {};
        Object.keys(value).forEach((k) => {
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
            const v = value[k];
            if (v !== undefined) {
                out[k] = stripUndefinedDeep(v);
            }
        });
        return out;
    }

    function getLocalDateKey(inputDate) {
        const d = inputDate ? new Date(inputDate) : new Date();
        if (isNaN(d.getTime())) {
            const now = new Date();
            return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        }
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function createStorageAdapter(customStorage) {
        if (customStorage) return customStorage;
        if (typeof localStorage !== 'undefined') return localStorage;
        const mem = new Map();
        return {
            getItem: (k) => (mem.has(k) ? mem.get(k) : null),
            setItem: (k, v) => mem.set(k, String(v)),
            removeItem: (k) => mem.delete(k)
        };
    }

    function getPlatformTag() {
        try {
            if (typeof navigator !== 'undefined') {
                const ua = navigator.userAgent || '';
                if (/Android/i.test(ua)) return 'and';
                if (typeof window !== 'undefined' && (window.__TAURI_INTERNALS__ || window.__TAURI__)) return 'win';
            }
        } catch (_) {}
        return 'web';
    }

    function generateUniqueId(prefix = 'fp') {
        const rand = Math.random().toString(36).slice(2, 9);
        return `${prefix}_${Date.now().toString(36)}_${rand}`;
    }

    function getOrCreateDeviceId(storage) {
        const store = createStorageAdapter(storage);
        try {
            const existing = store.getItem(DEFAULT_DEVICE_ID_KEY);
            if (existing && existing.trim()) return existing.trim();
            const created = `dev_${getPlatformTag()}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
            store.setItem(DEFAULT_DEVICE_ID_KEY, created);
            return created;
        } catch (e) {
            return `dev_ephemeral_${Math.random().toString(36).slice(2, 8)}`;
        }
    }

    function normalizeScopeKey(uid, email) {
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanUid = String(uid || '').trim();
        return (cleanUid || cleanEmail || 'local').replace(/[^a-z0-9@._-]/gi, '_');
    }

    function getCoalesceKey(op) {
        if (!op || !op.kind) return '';
        switch (op.kind) {
            case 'habit_check':
            case 'habit_log_set':
                return (op.recordId && op.dateKey) ? `habit_mark:${op.recordId}:${op.dateKey}` : '';
            case 'prefs_update':
                return op.recordId ? `prefs:${op.recordId}` : '';
            case 'full_snapshot_dirty':
                return 'full_snapshot_dirty';
            case 'task_upsert':
            case 'task_delete':
            case 'task_history_upsert':
            case 'task_history_delete':
                return op.recordId ? `task_rec:${op.recordId}` : '';
            case 'habit_upsert':
            case 'habit_delete':
                return op.recordId ? `habit_rec:${op.recordId}` : '';
            case 'reminder_upsert':
            case 'reminder_delete':
                return op.recordId ? `rem_rec:${op.recordId}` : '';
            case 'course_upsert':
            case 'course_delete':
                return op.recordId ? `course_rec:${op.recordId}` : '';
            case 'schedule_upsert':
            case 'schedule_delete':
                return op.recordId ? `sched_rec:${op.recordId}` : '';
            case 'streak_checkin':
                return op.dateKey ? `streak_checkin:${op.dateKey}` : (op.recordId ? `streak_checkin:${op.recordId}` : '');
            case 'focus_log':
                return op.recordId ? `focus_log:${op.recordId}` : '';
            // Never coalesce distinct water_log / water_add entries!
            default:
                return '';
        }
    }

    function compactPendingOps(rawOps) {
        if (!Array.isArray(rawOps) || rawOps.length <= 1) return Array.isArray(rawOps) ? rawOps : [];
        const latestByKey = new Map();
        const result = [];
        rawOps.forEach((op, i) => {
            if (!op || typeof op !== 'object') return;
            const cKey = getCoalesceKey(op);
            if (!cKey) {
                result.push({ op, order: i });
            } else {
                const prev = latestByKey.get(cKey);
                if (!prev || Number(op.updatedAt || 0) >= Number(prev.op.updatedAt || 0)) {
                    latestByKey.set(cKey, { op, order: i });
                }
            }
        });
        latestByKey.forEach((entry) => result.push(entry));
        result.sort((a, b) => a.order - b.order);
        return result.map(item => item.op);
    }

    function readDeviceSyncState(uid, email, storage) {
        const store = createStorageAdapter(storage);
        const key = `${DEFAULT_SYNC_KEY_PREFIX}${normalizeScopeKey(uid, email)}`;
        try {
            const raw = store.getItem(key);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    const ops = compactPendingOps(Array.isArray(parsed.pendingOps) ? parsed.pendingOps : []);
                    return {
                        deviceId: parsed.deviceId || getOrCreateDeviceId(store),
                        lastServerRev: Number(parsed.lastServerRev || 0),
                        lastSyncedAt: Number(parsed.lastSyncedAt || 0),
                        pendingOps: ops,
                        inFlightBatchId: parsed.inFlightBatchId || null,
                        lastError: parsed.lastError || ''
                    };
                }
            }
        } catch (e) {}
        return {
            deviceId: getOrCreateDeviceId(store),
            lastServerRev: 0,
            lastSyncedAt: 0,
            pendingOps: [],
            inFlightBatchId: null,
            lastError: ''
        };
    }

    function writeDeviceSyncState(uid, email, syncData, storage) {
        const store = createStorageAdapter(storage);
        const key = `${DEFAULT_SYNC_KEY_PREFIX}${normalizeScopeKey(uid, email)}`;
        try {
            const payload = {
                deviceId: syncData.deviceId || getOrCreateDeviceId(store),
                lastServerRev: Number(syncData.lastServerRev || 0),
                lastSyncedAt: Number(syncData.lastSyncedAt || 0),
                pendingOps: Array.isArray(syncData.pendingOps) ? syncData.pendingOps : [],
                inFlightBatchId: syncData.inFlightBatchId || null,
                lastError: syncData.lastError || ''
            };
            store.setItem(key, JSON.stringify(payload));
        } catch (e) {}
    }

    function ensureTombstonesShape(tombstones) {
        const src = (tombstones && typeof tombstones === 'object') ? tombstones : {};
        const normalizeBucket = (raw) => {
            const out = {};
            if (!raw || typeof raw !== 'object') return out;
            Object.entries(raw).forEach(([k, v]) => {
                if (typeof v === 'number' && v > 0) {
                    out[k] = { id: k, deletedAt: v, rev: 0 };
                } else if (v && typeof v === 'object') {
                    out[k] = v;
                }
            });
            return out;
        };
        const remindersMerged = {
            ...normalizeBucket(src.customReminders),
            ...normalizeBucket(src.reminders)
        };
        const tasksMerged = {
            ...normalizeBucket(src.taskHistory),
            ...normalizeBucket(src.tasks)
        };
        return {
            tasks: tasksMerged,
            reminders: remindersMerged,
            habits: normalizeBucket(src.habits),
            waterLogs: normalizeBucket(src.waterLogs),
            courses: normalizeBucket(src.courses),
            schedules: normalizeBucket(src.schedules)
        };
    }

    function pruneTombstoneBucket(bucket) {
        if (!bucket || typeof bucket !== 'object') return {};
        const entries = Object.entries(bucket).filter(([, v]) => v && typeof v === 'object');
        if (entries.length <= MAX_TOMBSTONES_PER_BUCKET) {
            return Object.fromEntries(entries);
        }
        entries.sort((a, b) => Number(b[1].deletedAt || 0) - Number(a[1].deletedAt || 0));
        return Object.fromEntries(entries.slice(0, MAX_TOMBSTONES_PER_BUCKET));
    }

    function ensureRecordMeta(rec, fallbackTs, deviceId, userId) {
        if (!rec || typeof rec !== 'object') return rec;
        const ts = Number(rec.updatedAt || rec.completedAt || rec.archivedAt || fallbackTs || Date.now()) || Date.now();
        return {
            ...rec,
            id: String(rec.id || generateUniqueId('rec')),
            userId: rec.userId || userId || '',
            createdAt: Number(rec.createdAt || ts) || ts,
            updatedAt: ts,
            lastModifiedDeviceId: rec.lastModifiedDeviceId || deviceId || '',
            rev: Number(rec.rev || 0),
            deleted: Boolean(rec.deleted)
        };
    }

    function normalizeHabitRecord(habit, fallbackTs, deviceId, userId) {
        const base = ensureRecordMeta(habit, fallbackTs, deviceId, userId);
        const logs = (base.logs && typeof base.logs === 'object') ? { ...base.logs } : {};
        const logMeta = (base.logMeta && typeof base.logMeta === 'object') ? deepClone(base.logMeta) : {};
        const baseMetaTs = Number(base.updatedAt || fallbackTs || Date.now()) || Date.now();

        Object.keys(logs).forEach((dateKey) => {
            if (logs[dateKey] === true && !logMeta[dateKey]) {
                logMeta[dateKey] = {
                    completed: true,
                    updatedAt: baseMetaTs,
                    rev: Number(base.rev || 0),
                    deviceId: base.lastModifiedDeviceId || deviceId || ''
                };
            }
        });
        Object.keys(logMeta).forEach((dateKey) => {
            const m = logMeta[dateKey];
            if (m && m.completed === true) {
                logs[dateKey] = true;
            } else {
                delete logs[dateKey];
            }
        });

        base.logs = logs;
        base.logMeta = logMeta;
        return base;
    }

    function normalizeWaterLogEntry(entry, deviceId, userId) {
        if (!entry || typeof entry !== 'object') return null;
        const ts = Number(entry.updatedAt || entry.createdAt || Date.now()) || Date.now();
        return {
            id: String(entry.id || generateUniqueId('wl')),
            opId: String(entry.opId || entry.id || generateUniqueId('wop')),
            userId: entry.userId || userId || '',
            dateKey: String(entry.dateKey || getLocalDateKey(ts)),
            amountMl: Math.max(0, Number(entry.amountMl || 0)),
            type: entry.type || 'add', // 'add' | 'reset' | 'set'
            createdAt: Number(entry.createdAt || ts) || ts,
            updatedAt: ts,
            lastModifiedDeviceId: entry.lastModifiedDeviceId || deviceId || '',
            rev: Number(entry.rev || 0),
            deleted: Boolean(entry.deleted)
        };
    }

    function ensureWorkspaceSyncSchema(state, deviceId) {
        if (!state || typeof state !== 'object') return state;
        const st = state;
        const uid = st.authUid || '';
        const dev = deviceId || st.syncMeta?.deviceId || getOrCreateDeviceId();
        const fallbackTs = Number(st.updatedAt || Date.now()) || Date.now();

        const revVal = Number(st.syncMeta?.serverRev ?? st.syncMeta?.lastServerRev ?? st.serverRev ?? 0);
        st.syncMeta = {
            deviceId: dev,
            serverRev: revVal,
            lastServerRev: revVal,
            lastSyncedAt: Number(st.syncMeta?.lastSyncedAt || 0)
        };

        st.tombstones = ensureTombstonesShape(st.tombstones);

        st.prefMeta = (st.prefMeta && typeof st.prefMeta === 'object') ? { ...st.prefMeta } : {};
        PREF_GROUPS.forEach((grp) => {
            const key = `${grp}UpdatedAt`;
            if (typeof st.prefMeta[key] !== 'number') {
                st.prefMeta[key] = 0;
            }
        });

        st.tasks = Array.isArray(st.tasks)
            ? st.tasks.filter(t => t && !st.tombstones.tasks[t.id]).map(t => ensureRecordMeta(t, fallbackTs, dev, uid))
            : [];
        st.taskHistory = Array.isArray(st.taskHistory)
            ? st.taskHistory.filter(t => t && !st.tombstones.tasks[t.id]).map(t => ensureRecordMeta(t, fallbackTs, dev, uid))
            : [];
        st.customReminders = Array.isArray(st.customReminders)
            ? st.customReminders.filter(r => r && !st.tombstones.reminders[r.id]).map(r => ensureRecordMeta(r, fallbackTs, dev, uid))
            : [];
        st.habits = Array.isArray(st.habits)
            ? st.habits.filter(h => h && !st.tombstones.habits[h.id]).map(h => normalizeHabitRecord(h, fallbackTs, dev, uid))
            : [];
        st.courses = Array.isArray(st.courses)
            ? st.courses.filter(c => c && !st.tombstones.courses[c.id]).map(c => ensureRecordMeta(c, fallbackTs, dev, uid))
            : [];
        st.schedules = Array.isArray(st.schedules)
            ? st.schedules.filter(s => s && !st.tombstones.schedules[s.id]).map(s => ensureRecordMeta(s, fallbackTs, dev, uid))
            : [];

        if (!st.waterHistoryByDate || typeof st.waterHistoryByDate !== 'object') {
            st.waterHistoryByDate = {};
        }

        // Backwards-compatible hydration migration: convert legacy daily totals into deterministic waterLogEntries
        if (!Array.isArray(st.waterLogEntries)) {
            st.waterLogEntries = [];
        }
        st.waterLogEntries = st.waterLogEntries
            .map(e => normalizeWaterLogEntry(e, dev, uid))
            .filter(e => e && !e.deleted && !st.tombstones.waterLogs[e.id]);

        const todayKey = getLocalDateKey();
        if (st.lastWaterDateKey && st.lastWaterDateKey !== todayKey) {
            const prevDk = String(st.lastWaterDateKey);
            const prevMl = Number(st.waterIntakeMl || 0);
            if (prevMl > 0) {
                st.waterHistoryByDate[prevDk] = Math.max(Number(st.waterHistoryByDate[prevDk] || 0), prevMl);
            }
            st.waterIntakeMl = 0;
            st.lastWaterDateKey = todayKey;
        } else if (!st.lastWaterDateKey && Number(st.waterIntakeMl || 0) > 0) {
            const inferredDk = st.updatedAt ? getLocalDateKey(st.updatedAt) : todayKey;
            if (inferredDk !== todayKey) {
                st.waterHistoryByDate[inferredDk] = Math.max(Number(st.waterHistoryByDate[inferredDk] || 0), Number(st.waterIntakeMl || 0));
                st.waterIntakeMl = 0;
            }
            st.lastWaterDateKey = todayKey;
        } else if (!st.lastWaterDateKey) {
            st.lastWaterDateKey = todayKey;
        }

        const datesWithEntries = new Set(st.waterLogEntries.map(e => e.dateKey));
        Object.entries(st.waterHistoryByDate).forEach(([dk, ml]) => {
            const val = Number(ml || 0);
            if (val > 0 && !datesWithEntries.has(dk)) {
                const legacyId = `wl_legacy_${dk}`;
                if (!st.tombstones.waterLogs[legacyId]) {
                    st.waterLogEntries.push(normalizeWaterLogEntry({
                        id: legacyId,
                        opId: legacyId,
                        dateKey: dk,
                        amountMl: val,
                        type: 'set',
                        createdAt: 1,
                        updatedAt: 1,
                        lastModifiedDeviceId: dev,
                        rev: 0
                    }, dev, uid));
                    datesWithEntries.add(dk);
                }
            }
        });
        if (Number(st.waterIntakeMl || 0) > 0 && !datesWithEntries.has(todayKey) && st.lastWaterDateKey === todayKey) {
            const legacyTodayId = `wl_legacy_${todayKey}`;
            if (!st.tombstones.waterLogs[legacyTodayId]) {
                st.waterLogEntries.push(normalizeWaterLogEntry({
                    id: legacyTodayId,
                    opId: legacyTodayId,
                    dateKey: todayKey,
                    amountMl: Number(st.waterIntakeMl),
                    type: 'set',
                    createdAt: 1,
                    updatedAt: 1,
                    lastModifiedDeviceId: dev,
                    rev: 0
                }, dev, uid));
            }
        }
        return st;
    }

    function recomputeHydrationTotals(state, referenceDateKey) {
        if (!state || typeof state !== 'object') return state;
        const todayKey = referenceDateKey || getLocalDateKey();
        const tombstones = (state.tombstones && state.tombstones.waterLogs) ? state.tombstones.waterLogs : {};
        const byDate = Object.create(null);

        const entries = (Array.isArray(state.waterLogEntries) ? state.waterLogEntries : [])
            .filter(e => e && !e.deleted && !tombstones[e.id]);

        entries.forEach((e) => {
            const dk = e.dateKey || getLocalDateKey(e.createdAt);
            if (!byDate[dk]) byDate[dk] = [];
            byDate[dk].push(e);
        });

        const nextHistory = { ...(state.waterHistoryByDate || {}) };
        Object.keys(byDate).forEach((dk) => {
            const dayEntries = byDate[dk]
                .map((e, origIdx) => ({ e, origIdx }))
                .sort((a, b) => {
                    const ta = Number(a.e.createdAt || a.e.updatedAt || 0);
                    const tb = Number(b.e.createdAt || b.e.updatedAt || 0);
                    if (ta !== tb) return ta - tb;
                    // If same millisecond, ensure reset/set comes before subsequent adds added later in array
                    return a.origIdx - b.origIdx;
                });
            let base = 0;
            let resetAt = -1;
            let resetOrder = -1;
            dayEntries.forEach(({ e }, sortedIdx) => {
                if (e.type === 'reset' || e.type === 'set') {
                    const t = Number(e.updatedAt || e.createdAt || 0);
                    if (t >= resetAt) {
                        resetAt = t;
                        resetOrder = sortedIdx;
                        base = e.type === 'set' ? Math.max(0, Number(e.amountMl || 0)) : 0;
                    }
                }
            });
            const addsSum = dayEntries
                .filter(({ e }, sortedIdx) => {
                    const isAdd = (!e.type || e.type === 'add');
                    if (!isAdd) return false;
                    const t = Number(e.createdAt || e.updatedAt || 0);
                    if (t > resetAt) return true;
                    return t === resetAt && sortedIdx > resetOrder;
                })
                .reduce((sum, { e }) => sum + Math.max(0, Number(e.amountMl || 0)), 0);
            nextHistory[dk] = Math.max(0, Math.round(base + addsSum));
        });

        // If all entries on a date were deleted/tombstoned, ensure reset dates remain 0 rather than orphaned legacy numbers
        Object.values(tombstones).forEach((tomb) => {
            if (tomb && tomb.dateKey && !byDate[tomb.dateKey] && nextHistory[tomb.dateKey] !== undefined) {
                nextHistory[tomb.dateKey] = 0;
            }
        });

        state.waterHistoryByDate = nextHistory;
        state.waterIntakeMl = Number(nextHistory[todayKey] || 0);
        state.lastWaterDateKey = todayKey;
        return state;
    }

    function enqueueSyncOpsBatch(uid, email, opSpecs, storage) {
        if (!Array.isArray(opSpecs) || opSpecs.length === 0) return [];
        const syncState = readDeviceSyncState(uid, email, storage);
        const now = Date.now();
        let queue = syncState.pendingOps.slice();
        const added = [];
        const baseRevDefault = Number(syncState.lastServerRev || 0);
        opSpecs.forEach((opSpec) => {
            if (!opSpec || typeof opSpec !== 'object') return;
            const op = {
                opId: opSpec.opId || generateUniqueId('op'),
                kind: opSpec.kind || 'unknown',
                recordId: opSpec.recordId ? String(opSpec.recordId) : '',
                dateKey: opSpec.dateKey ? String(opSpec.dateKey) : '',
                payload: opSpec.payload !== undefined ? deepClone(opSpec.payload) : null,
                deleted: Boolean(opSpec.deleted),
                updatedAt: Number(opSpec.updatedAt || now) || now,
                revBase: Number(opSpec.revBase !== undefined ? opSpec.revBase : baseRevDefault),
                deviceId: syncState.deviceId
            };
            const cKey = getCoalesceKey(op);
            if (cKey) {
                queue = queue.filter(q => getCoalesceKey(q) !== cKey);
            }
            queue.push(op);
            added.push(op);
        });
        syncState.pendingOps = queue;
        writeDeviceSyncState(uid, email, syncState, storage);
        return added;
    }

    function enqueueSyncOp(uid, email, opSpec, storage) {
        const res = enqueueSyncOpsBatch(uid, email, [opSpec], storage);
        return res[0] || null;
    }

    function acknowledgePendingSyncOps(uid, email, ackedOpIds, newServerRev, storage) {
        const syncState = readDeviceSyncState(uid, email, storage);
        const ackSet = new Set(Array.isArray(ackedOpIds) ? ackedOpIds : []);
        syncState.pendingOps = syncState.pendingOps.filter(op => !ackSet.has(op.opId));
        if (typeof newServerRev === 'number' && newServerRev >= syncState.lastServerRev) {
            syncState.lastServerRev = newServerRev;
        }
        syncState.lastSyncedAt = Date.now();
        syncState.inFlightBatchId = null;
        syncState.lastError = '';
        writeDeviceSyncState(uid, email, syncState, storage);
        return syncState;
    }

    function mergeTombstones(remoteTombs, localTombs) {
        const r = ensureTombstonesShape(remoteTombs);
        const l = ensureTombstonesShape(localTombs);
        const merged = ensureTombstonesShape({});
        ['tasks', 'reminders', 'habits', 'waterLogs', 'courses', 'schedules'].forEach((bucket) => {
            const out = { ...r[bucket] };
            Object.entries(l[bucket]).forEach(([id, entry]) => {
                if (!entry) return;
                const prev = out[id];
                if (!prev || Number(entry.deletedAt || 0) >= Number(prev.deletedAt || 0)) {
                    out[id] = deepClone(entry);
                }
            });
            merged[bucket] = pruneTombstoneBucket(out);
        });
        return merged;
    }

    function mergeRecordListsById(remoteList, localList, tombBucket, revCap, normalizeFn) {
        const map = new Map();
        (Array.isArray(remoteList) ? remoteList : []).forEach((item) => {
            if (!item || !item.id) return;
            map.set(String(item.id), normalizeFn ? normalizeFn(item) : deepClone(item));
        });
        (Array.isArray(localList) ? localList : []).forEach((item) => {
            if (!item || !item.id) return;
            const id = String(item.id);
            const tomb = tombBucket && tombBucket[id];
            const itemTs = Number(item.updatedAt || item.createdAt || 0);
            if (tomb && Number(tomb.deletedAt || 0) >= itemTs) return;

            const existing = map.get(id);
            if (!existing) {
                map.set(id, normalizeFn ? normalizeFn(item) : deepClone(item));
                return;
            }
            const existingTs = Number(existing.updatedAt || existing.createdAt || 0);
            const existingRev = Number(existing.rev || 0);
            const localRev = Number(item.rev || 0);
            if (localRev > existingRev || (localRev === existingRev && itemTs > existingTs)) {
                map.set(id, normalizeFn ? normalizeFn(item) : deepClone(item));
            }
        });
        // Strip anything deleted by newer tombstone
        if (tombBucket) {
            Object.entries(tombBucket).forEach(([id, tomb]) => {
                const cur = map.get(id);
                if (cur && tomb && Number(tomb.deletedAt || 0) >= Number(cur.updatedAt || cur.createdAt || 0)) {
                    map.delete(id);
                }
            });
        }
        return Array.from(map.values());
    }

    function mergeHabitsLists(remoteHabits, localHabits, tombBucket, deviceId, uid) {
        const map = new Map();
        (Array.isArray(remoteHabits) ? remoteHabits : []).forEach((h) => {
            if (!h || !h.id) return;
            map.set(String(h.id), normalizeHabitRecord(h, Date.now(), deviceId, uid));
        });

        (Array.isArray(localHabits) ? localHabits : []).forEach((h) => {
            if (!h || !h.id) return;
            const id = String(h.id);
            const tomb = tombBucket && tombBucket[id];
            const hNorm = normalizeHabitRecord(h, Date.now(), deviceId, uid);
            if (tomb && Number(tomb.deletedAt || 0) >= Number(hNorm.updatedAt || 0)) return;

            const existing = map.get(id);
            if (!existing) {
                map.set(id, hNorm);
                return;
            }
            // Merge metadata by latest updatedAt/rev, AND merge per-date logMeta granularly!
            const keepMetaWinner = Number(hNorm.rev || 0) > Number(existing.rev || 0) ||
                (Number(hNorm.rev || 0) === Number(existing.rev || 0) && Number(hNorm.updatedAt || 0) > Number(existing.updatedAt || 0));
            const mergedMeta = keepMetaWinner ? { ...existing, ...hNorm } : { ...hNorm, ...existing };

            const mergedLogMeta = { ...(existing.logMeta || {}) };
            Object.entries(hNorm.logMeta || {}).forEach(([dk, lm]) => {
                if (!lm) return;
                const cur = mergedLogMeta[dk];
                if (!cur) {
                    mergedLogMeta[dk] = deepClone(lm);
                } else {
                    const lmRev = Number(lm.rev || 0);
                    const curRev = Number(cur.rev || 0);
                    if (lmRev > curRev || (lmRev === curRev && Number(lm.updatedAt || 0) > Number(cur.updatedAt || 0))) {
                        mergedLogMeta[dk] = deepClone(lm);
                    }
                }
            });
            mergedMeta.logMeta = mergedLogMeta;
            mergedMeta.logs = {};
            Object.entries(mergedLogMeta).forEach(([dk, lm]) => {
                if (lm && lm.completed === true) mergedMeta.logs[dk] = true;
            });
            map.set(id, mergedMeta);
        });

        if (tombBucket) {
            Object.entries(tombBucket).forEach(([id, tomb]) => {
                const cur = map.get(id);
                if (cur && tomb && Number(tomb.deletedAt || 0) >= Number(cur.updatedAt || cur.createdAt || 0)) {
                    map.delete(id);
                }
            });
        }
        return Array.from(map.values());
    }

    function applySinglePendingOp(baseState, op, nextRev) {
        if (!baseState || !op) return baseState;
        const ts = Number(op.updatedAt || Date.now());
        const dev = op.deviceId || baseState.syncMeta?.deviceId || '';
        const uid = baseState.authUid || '';

        switch (op.kind) {
            case 'habit_upsert': {
                if (!op.payload || !op.payload.id) break;
                const id = String(op.payload.id);
                const tomb = baseState.tombstones.habits[id];
                if (tomb && Number(tomb.deletedAt || 0) > ts) break;
                if (tomb) delete baseState.tombstones.habits[id];

                const idx = baseState.habits.findIndex(h => String(h.id) === id);
                const incoming = normalizeHabitRecord({ ...op.payload, rev: nextRev, lastModifiedDeviceId: dev, updatedAt: ts }, ts, dev, uid);
                if (idx >= 0) {
                    const cur = baseState.habits[idx];
                    if (Number(cur.updatedAt || 0) <= ts || Number(cur.rev || 0) <= Number(op.revBase || 0)) {
                        // Preserve any newer remote per-day logs added after op.revBase
                        const mergedLogMeta = { ...(cur.logMeta || {}), ...(incoming.logMeta || {}) };
                        Object.entries(cur.logMeta || {}).forEach(([dk, cm]) => {
                            const im = incoming.logMeta && incoming.logMeta[dk];
                            if (cm && im && Number(cm.updatedAt || 0) > Number(im.updatedAt || 0)) {
                                mergedLogMeta[dk] = cm;
                            }
                        });
                        incoming.logMeta = mergedLogMeta;
                        incoming.logs = {};
                        Object.entries(mergedLogMeta).forEach(([dk, m]) => { if (m && m.completed) incoming.logs[dk] = true; });
                        baseState.habits[idx] = incoming;
                    }
                } else {
                    baseState.habits.unshift(incoming);
                }
                break;
            }
            case 'habit_check':
            case 'habit_log_set': {
                const habitId = String(op.recordId || '');
                const dateKey = String(op.dateKey || '');
                if (!habitId || !dateKey) break;
                const tomb = baseState.tombstones.habits[habitId];
                if (tomb && Number(tomb.deletedAt || 0) >= ts) break;
                const h = baseState.habits.find(item => String(item.id) === habitId);
                if (!h) break;
                if (!h.logs) h.logs = {};
                if (!h.logMeta) h.logMeta = {};
                const curMeta = h.logMeta[dateKey];
                const shouldWin = !curMeta ||
                    Number(curMeta.rev || 0) <= Number(op.revBase || 0) ||
                    ts >= Number(curMeta.updatedAt || 0);
                if (shouldWin) {
                    const completed = Boolean(op.payload && op.payload.completed);
                    h.logMeta[dateKey] = { completed, updatedAt: ts, rev: nextRev, deviceId: dev, opId: op.opId };
                    if (completed) h.logs[dateKey] = true;
                    else delete h.logs[dateKey];
                    h.updatedAt = Math.max(Number(h.updatedAt || 0), ts);
                    h.rev = nextRev;
                    h.lastModifiedDeviceId = dev;
                }
                break;
            }
            case 'habit_delete': {
                const habitId = String(op.recordId || '');
                if (!habitId) break;
                const cur = baseState.habits.find(h => String(h.id) === habitId);
                if (!cur || Number(cur.updatedAt || 0) <= ts || Number(cur.rev || 0) <= Number(op.revBase || 0)) {
                    baseState.habits = baseState.habits.filter(h => String(h.id) !== habitId);
                    baseState.tombstones.habits[habitId] = { id: habitId, deletedAt: ts, rev: nextRev, deviceId: dev };
                }
                break;
            }
            case 'task_history_upsert':
            case 'task_upsert': {
                if (!op.payload || !op.payload.id) break;
                const taskId = String(op.payload.id);
                const tomb = baseState.tombstones.tasks[taskId];
                if (tomb && Number(tomb.deletedAt || 0) > ts) break;
                if (tomb) delete baseState.tombstones.tasks[taskId];

                const isHist = Boolean(op.kind === 'task_history_upsert' || (op.payload.archivedAt && op.payload.completed && op.payload._inHistory));
                const cleanTask = ensureRecordMeta({ ...op.payload, rev: nextRev, lastModifiedDeviceId: dev, updatedAt: ts }, ts, dev, uid);
                delete cleanTask._inHistory;

                // Ensure task never exists in both tasks & taskHistory
                const activeIdx = baseState.tasks.findIndex(t => String(t.id) === taskId);
                const histIdx = baseState.taskHistory.findIndex(t => String(t.id) === taskId);
                const existing = activeIdx >= 0 ? baseState.tasks[activeIdx] : (histIdx >= 0 ? baseState.taskHistory[histIdx] : null);
                const canApply = !existing ||
                    Number(existing.rev || 0) <= Number(op.revBase || 0) ||
                    ts >= Number(existing.updatedAt || 0);
                if (!canApply) break;

                if (activeIdx >= 0) baseState.tasks.splice(activeIdx, 1);
                if (histIdx >= 0) baseState.taskHistory.splice(histIdx, 1);
                if (isHist) baseState.taskHistory.unshift(cleanTask);
                else baseState.tasks.unshift(cleanTask);
                break;
            }
            case 'task_history_delete':
            case 'task_delete': {
                const taskId = String(op.recordId || '');
                if (!taskId) break;
                const active = baseState.tasks.find(t => String(t.id) === taskId);
                const hist = baseState.taskHistory.find(t => String(t.id) === taskId);
                const cur = active || hist;
                if (!cur || Number(cur.rev || 0) <= Number(op.revBase || 0) || ts >= Number(cur.updatedAt || 0)) {
                    baseState.tasks = baseState.tasks.filter(t => String(t.id) !== taskId);
                    baseState.taskHistory = baseState.taskHistory.filter(t => String(t.id) !== taskId);
                    baseState.tombstones.tasks[taskId] = { id: taskId, deletedAt: ts, rev: nextRev, deviceId: dev };
                    const remId = (op.payload && op.payload.reminderId) || (cur && cur.reminderId);
                    if (remId) {
                        baseState.customReminders = baseState.customReminders.filter(r => String(r.id) !== String(remId));
                        baseState.tombstones.reminders[String(remId)] = { id: String(remId), deletedAt: ts, rev: nextRev, deviceId: dev };
                    }
                }
                break;
            }
            case 'task_history_clear': {
                const ids = Array.isArray(op.payload?.ids) ? op.payload.ids.map(String) : baseState.taskHistory.map(t => String(t.id));
                ids.forEach((id) => {
                    const hist = baseState.taskHistory.find(t => String(t.id) === id);
                    if (!hist || Number(hist.updatedAt || 0) <= ts || Number(hist.rev || 0) <= Number(op.revBase || 0)) {
                        baseState.taskHistory = baseState.taskHistory.filter(t => String(t.id) !== id);
                        baseState.tombstones.tasks[id] = { id, deletedAt: ts, rev: nextRev, deviceId: dev };
                    }
                });
                break;
            }
            case 'reminder_upsert': {
                if (!op.payload || !op.payload.id) break;
                const remId = String(op.payload.id);
                const tomb = baseState.tombstones.reminders[remId];
                if (tomb && Number(tomb.deletedAt || 0) >= ts) break;
                if (tomb) delete baseState.tombstones.reminders[remId];
                const idx = baseState.customReminders.findIndex(r => String(r.id) === remId);
                const nextRem = ensureRecordMeta({ ...op.payload, rev: nextRev, lastModifiedDeviceId: dev, updatedAt: ts }, ts, dev, uid);
                if (idx >= 0) {
                    const cur = baseState.customReminders[idx];
                    if (Number(cur.rev || 0) <= Number(op.revBase || 0) || ts >= Number(cur.updatedAt || 0)) {
                        baseState.customReminders[idx] = nextRem;
                    }
                } else {
                    baseState.customReminders.unshift(nextRem);
                }
                break;
            }
            case 'reminder_delete': {
                const remId = String(op.recordId || '');
                if (!remId) break;
                const cur = baseState.customReminders.find(r => String(r.id) === remId);
                if (!cur || Number(cur.rev || 0) <= Number(op.revBase || 0) || ts >= Number(cur.updatedAt || 0)) {
                    baseState.customReminders = baseState.customReminders.filter(r => String(r.id) !== remId);
                    baseState.tombstones.reminders[remId] = { id: remId, deletedAt: ts, rev: nextRev, deviceId: dev };
                    baseState.tasks.filter(t => String(t.reminderId) === remId).forEach(t => {
                        baseState.tombstones.tasks[String(t.id)] = { id: String(t.id), deletedAt: ts, rev: nextRev, deviceId: dev };
                    });
                    baseState.tasks = baseState.tasks.filter(t => String(t.reminderId) !== remId);
                    baseState.taskHistory = baseState.taskHistory.filter(t => String(t.reminderId) !== remId);
                }
                break;
            }
            case 'water_log':
            case 'water_add':
            case 'water_reset':
            case 'water_set': {
                if (!op.payload) break;
                const entryId = String(op.payload.id || op.recordId || op.opId);
                const tomb = baseState.tombstones.waterLogs[entryId];
                if (tomb && Number(tomb.deletedAt || 0) >= ts) break;
                if (!baseState.waterLogEntries.some(e => e && (String(e.id) === entryId || String(e.opId) === op.opId))) {
                    const norm = normalizeWaterLogEntry({
                        ...op.payload,
                        id: entryId,
                        opId: op.opId,
                        type: op.kind === 'water_reset' ? 'reset' : (op.kind === 'water_set' ? 'set' : 'add'),
                        rev: nextRev,
                        lastModifiedDeviceId: dev,
                        updatedAt: ts
                    }, dev, uid);
                    if (norm) baseState.waterLogEntries.push(norm);
                }
                break;
            }
            case 'water_delete': {
                const entryId = String(op.recordId || '');
                if (!entryId) break;
                const cur = baseState.waterLogEntries.find(e => String(e.id) === entryId);
                baseState.waterLogEntries = baseState.waterLogEntries.filter(e => String(e.id) !== entryId);
                baseState.tombstones.waterLogs[entryId] = {
                    id: entryId,
                    dateKey: (op.payload && op.payload.dateKey) || (cur && cur.dateKey) || '',
                    deletedAt: ts,
                    rev: nextRev,
                    deviceId: dev
                };
                break;
            }
            case 'course_upsert': {
                if (!op.payload || !op.payload.id) break;
                const cid = String(op.payload.id);
                const tomb = baseState.tombstones.courses[cid];
                if (tomb && Number(tomb.deletedAt || 0) >= ts) break;
                const idx = baseState.courses.findIndex(c => String(c.id) === cid);
                const rec = ensureRecordMeta({ ...op.payload, rev: nextRev, lastModifiedDeviceId: dev, updatedAt: ts }, ts, dev, uid);
                if (idx >= 0) baseState.courses[idx] = rec;
                else baseState.courses.push(rec);
                if (baseState.user) baseState.user.subjects = baseState.courses.map(c => c.name).join(', ');
                break;
            }
            case 'course_delete': {
                const cid = String(op.recordId || '');
                if (!cid) break;
                baseState.courses = baseState.courses.filter(c => String(c.id) !== cid);
                baseState.tombstones.courses[cid] = { id: cid, deletedAt: ts, rev: nextRev, deviceId: dev };
                if (baseState.user) baseState.user.subjects = baseState.courses.map(c => c.name).join(', ');
                break;
            }
            case 'schedule_upsert': {
                if (!op.payload || !op.payload.id) break;
                const sid = String(op.payload.id);
                const tomb = baseState.tombstones.schedules[sid];
                if (tomb && Number(tomb.deletedAt || 0) >= ts) break;
                const idx = baseState.schedules.findIndex(s => String(s.id) === sid);
                const rec = ensureRecordMeta({ ...op.payload, rev: nextRev, lastModifiedDeviceId: dev, updatedAt: ts }, ts, dev, uid);
                if (idx >= 0) baseState.schedules[idx] = rec;
                else baseState.schedules.push(rec);
                break;
            }
            case 'schedule_delete': {
                const sid = String(op.recordId || '');
                if (!sid) break;
                baseState.schedules = baseState.schedules.filter(s => String(s.id) !== sid);
                baseState.tombstones.schedules[sid] = { id: sid, deletedAt: ts, rev: nextRev, deviceId: dev };
                break;
            }
            case 'focus_log': {
                const p = op.payload || {};
                const dk = String(op.dateKey || p.dateKey || getLocalDateKey(ts));
                if (!baseState.focusLogsByDate) baseState.focusLogsByDate = {};
                if (!baseState.focusSessionsByDate) baseState.focusSessionsByDate = {};
                if (!Array.isArray(baseState.pomodoroSessionLogs)) baseState.pomodoroSessionLogs = [];
                const sessionObj = p.session || (p.id ? p : null);
                const addMins = typeof p.addMinutes === 'number' ? p.addMinutes : (typeof p.minutes === 'number' ? p.minutes : 0);
                let isDuplicate = false;
                if (sessionObj && sessionObj.id) {
                    isDuplicate = baseState.pomodoroSessionLogs.some(s => s && s.id === sessionObj.id);
                    if (!isDuplicate) {
                        baseState.pomodoroSessionLogs.push(sessionObj);
                    }
                }
                if (!isDuplicate && addMins > 0) {
                    baseState.focusLogsByDate[dk] = Number(baseState.focusLogsByDate[dk] || 0) + addMins;
                    baseState.focusSessionsByDate[dk] = Number(baseState.focusSessionsByDate[dk] || 0) + (p.addSessions || 1);
                    baseState.focusMinutesLogged = Number(baseState.focusMinutesLogged || 0) + addMins;
                    if (!baseState.timer) baseState.timer = {};
                    baseState.timer.totalFocusSecs = Number(baseState.timer.totalFocusSecs || 0) + (addMins * 60);
                }
                break;
            }
            case 'streak_checkin':
            case 'streak_update': {
                const p = op.payload || {};
                baseState.streakCheckInDates = { ...(baseState.streakCheckInDates || {}), ...(p.streakCheckInDates || {}) };
                baseState.restoredStreakDates = { ...(baseState.restoredStreakDates || {}), ...(p.restoredStreakDates || {}) };
                if (typeof p.streakCount === 'number') {
                    baseState.streakCount = Math.max(Number(baseState.streakCount || 0), p.streakCount);
                }
                baseState.bestStreak = Math.max(Number(baseState.bestStreak || 0), Number(p.bestStreak || 0), Number(baseState.streakCount || 0));
                if (p.lastActiveDate) baseState.lastActiveDate = p.lastActiveDate;
                if (p.lastCreditedStreakDate) baseState.lastCreditedStreakDate = p.lastCreditedStreakDate;
                break;
            }
            case 'prefs_update': {
                const group = String(op.recordId || '');
                const patch = op.payload || {};
                const metaKey = `${group}UpdatedAt`;
                const revKey = `${group}ServerRev`;
                const curTs = Number(baseState.prefMeta?.[metaKey] || 0);
                const curRev = Number(baseState.prefMeta?.[revKey] || 0);
                const opRev = Number(op.revBase || 0);
                if (ts >= curTs || opRev >= curRev) {
                    if (!baseState.prefMeta) baseState.prefMeta = {};
                    baseState.prefMeta[metaKey] = Math.max(ts, curTs + 1);
                    if (typeof nextRev === 'number' && nextRev > 0) {
                        baseState.prefMeta[revKey] = nextRev;
                    }
                    if (group === 'profile') {
                        if (patch.user) baseState.user = { ...(baseState.user || {}), ...patch.user };
                        if (Array.isArray(patch.recentUploadedAvatars)) {
                            const mergedUploads = [];
                            [...patch.recentUploadedAvatars, ...(Array.isArray(baseState.recentUploadedAvatars) ? baseState.recentUploadedAvatars : [])]
                                .forEach(u => {
                                    if (typeof u === 'string' && u.trim() && !mergedUploads.includes(u) && mergedUploads.length < 6) {
                                        mergedUploads.push(u);
                                    }
                                });
                            baseState.recentUploadedAvatars = mergedUploads;
                        }
                        if (typeof patch.isStudying === 'boolean') baseState.isStudying = patch.isStudying;
                    } else if (group === 'timerSettings' && patch.timerSettings) {
                        baseState.timerSettings = { ...(baseState.timerSettings || {}), ...patch.timerSettings };
                    } else {
                        Object.assign(baseState, patch);
                    }
                }
                break;
            }
            default:
                break;
        }
        return baseState;
    }

    // Core atomic merge called inside Firestore runTransaction (and tested directly by the 12-scenario suite)
    function mergeWorkspaceInTransaction(remoteDoc, localState, pendingOps, deviceId) {
        const dev = deviceId || localState?.syncMeta?.deviceId || getOrCreateDeviceId();
        const remoteServerRev = Number(remoteDoc?.serverRev || 0);
        const appliedList = Array.isArray(remoteDoc?.appliedOpIds) ? remoteDoc.appliedOpIds : [];
        const appliedSet = new Set(appliedList);
        const ops = Array.isArray(pendingOps) ? pendingOps : [];
        const freshOps = ops.filter(op => op && op.opId && !appliedSet.has(op.opId));
        const remoteStateRaw = remoteDoc && remoteDoc.focuspulse_data ? deepClone(remoteDoc.focuspulse_data) : null;
        const localClone = ensureWorkspaceSyncSchema(deepClone(localState || {}), dev);

        // Case 1: Empty cloud workspace -> initialize from local cleanly
        if (!remoteStateRaw) {
            const nextRev = Math.max(1, remoteServerRev + 1);
            let initialized = deepClone(localClone);
            freshOps.forEach((op) => { initialized = applySinglePendingOp(initialized, op, nextRev); });
            initialized = ensureWorkspaceSyncSchema(initialized, dev);
            recomputeHydrationTotals(initialized);
            initialized.updatedAt = Math.max(Number(initialized.updatedAt || 0), Date.now());
            initialized.syncMeta = { deviceId: dev, serverRev: nextRev, lastServerRev: nextRev, lastSyncedAt: Date.now() };
            const allAcked = ops.map(o => o.opId);
            const nextApplied = [...appliedList, ...freshOps.map(o => o.opId)].slice(-MAX_APPLIED_OPS);
            const checkpoints = { ...(remoteDoc?.deviceCheckpoints || {}), [dev]: { lastServerRev: nextRev, lastSeenAt: Date.now() } };
            return {
                mutatedCloud: true,
                mergedState: initialized,
                nextServerRev: nextRev,
                ackedOpIds: allAcked,
                appliedOpIds: nextApplied,
                deviceCheckpoints: checkpoints
            };
        }

        const remoteNorm = ensureWorkspaceSyncSchema(remoteStateRaw, dev);

        // Case 2: No pending local ops -> outdated/clean device MUST NEVER overwrite cloud! Adopt remote authoritatively.
        if (freshOps.length === 0) {
            recomputeHydrationTotals(remoteNorm);
            remoteNorm.syncMeta = { deviceId: dev, serverRev: remoteServerRev, lastServerRev: remoteServerRev, lastSyncedAt: Date.now() };
            return {
                mutatedCloud: false,
                mergedState: remoteNorm,
                nextServerRev: remoteServerRev,
                ackedOpIds: ops.map(o => o.opId),
                appliedOpIds: appliedList,
                deviceCheckpoints: { ...(remoteDoc?.deviceCheckpoints || {}), [dev]: { lastServerRev: remoteServerRev, lastSeenAt: Date.now() } }
            };
        }

        // Case 3: Fresh pending ops exist -> merge onto AUTHORITATIVE remoteState inside transaction!
        const nextRev = remoteServerRev + 1;
        let base = deepClone(remoteNorm);
        base.tombstones = mergeTombstones(remoteNorm.tombstones, localClone.tombstones);

        // If full_snapshot_dirty was explicitly requested (e.g. onboarding completion or guest->signup merge),
        // perform conflict-safe record-level merge across all collections instead of wiping newer remote records!
        const hasFullSnapshotOp = freshOps.some(o => o.kind === 'full_snapshot_dirty');
        if (hasFullSnapshotOp) {
            base.habits = mergeHabitsLists(base.habits, localClone.habits, base.tombstones.habits, dev, base.authUid);
            base.tasks = mergeRecordListsById(base.tasks, localClone.tasks, base.tombstones.tasks, nextRev, (x) => ensureRecordMeta(x, Date.now(), dev, base.authUid));
            base.taskHistory = mergeRecordListsById(base.taskHistory, localClone.taskHistory, base.tombstones.tasks, nextRev, (x) => ensureRecordMeta(x, Date.now(), dev, base.authUid));
            base.customReminders = mergeRecordListsById(base.customReminders, localClone.customReminders, base.tombstones.reminders, nextRev, (x) => ensureRecordMeta(x, Date.now(), dev, base.authUid));
            base.waterLogEntries = mergeRecordListsById(base.waterLogEntries, localClone.waterLogEntries, base.tombstones.waterLogs, nextRev, (x) => normalizeWaterLogEntry(x, dev, base.authUid));
            base.courses = mergeRecordListsById(base.courses, localClone.courses, base.tombstones.courses, nextRev, (x) => ensureRecordMeta(x, Date.now(), dev, base.authUid));
            base.schedules = mergeRecordListsById(base.schedules, localClone.schedules, base.tombstones.schedules, nextRev, (x) => ensureRecordMeta(x, Date.now(), dev, base.authUid));
            base.streakCheckInDates = { ...(base.streakCheckInDates || {}), ...(localClone.streakCheckInDates || {}) };
            base.restoredStreakDates = { ...(base.restoredStreakDates || {}), ...(localClone.restoredStreakDates || {}) };
            base.streakCount = Math.max(Number(base.streakCount || 0), Number(localClone.streakCount || 0));
            base.bestStreak = Math.max(Number(base.bestStreak || 0), Number(localClone.bestStreak || 0), base.streakCount);

            // Preserve user appearance, profile & routine preferences from onboarding / full snapshot when local snapshot is newer or completing onboarding
            const snapOp = freshOps.filter(o => o.kind === 'full_snapshot_dirty').sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0))[0];
            const snapSource = (snapOp && snapOp.payload && snapOp.payload.snapshot) ? snapOp.payload.snapshot : localClone;
            const localCompletingOnboarding = Boolean(snapSource.hasCompletedOnboarding) && !base.hasCompletedOnboarding;
            const snapTs = Number(snapSource.updatedAt || snapOp?.updatedAt || 0);
            if (localCompletingOnboarding || snapTs >= Number(base.updatedAt || 0)) {
                [
                    'theme', 'solidTheme', 'accentColor', 'customBgColor', 'liquidEffect',
                    'profileThemePalette', '_explicitProfileThemeChosen', 'performanceMode', 'uiScale', 'logoColorMode',
                    'hasCompletedOnboarding', 'onboardingStep', 'onboardingSummary', 'isStudying',
                    'dailyWaterGoalMl', 'glassSizeMl', 'waterReminderIntervalMin', 'waterRemindersEnabled',
                    'studyPlanEnabled', 'scheduledRestDays', 'soundEnabled', 'inAppPopupsEnabled',
                    'notificationsEnabled', 'notificationPreference', 'showStreak'
                ].forEach((k) => {
                    if (snapSource[k] !== undefined) base[k] = deepClone(snapSource[k]);
                });
                if (snapSource.timerSettings && typeof snapSource.timerSettings === 'object') {
                    base.timerSettings = { ...(base.timerSettings || {}), ...deepClone(snapSource.timerSettings) };
                }
                if (snapSource.notificationChannels && typeof snapSource.notificationChannels === 'object') {
                    base.notificationChannels = { ...(base.notificationChannels || {}), ...deepClone(snapSource.notificationChannels) };
                }
                if (snapSource.user && typeof snapSource.user === 'object') {
                    base.user = { ...(base.user || {}), ...deepClone(snapSource.user) };
                }
                if (Array.isArray(base.courses)) {
                    base.user = base.user || {};
                    base.user.subjects = base.courses.map(c => c.name).filter(Boolean).join(', ');
                }
                if (!base.prefMeta) base.prefMeta = {};
                base.prefMeta.appearanceUpdatedAt = Math.max(Number(base.prefMeta.appearanceUpdatedAt || 0), snapTs || Date.now());
                base.prefMeta.profileUpdatedAt = Math.max(Number(base.prefMeta.profileUpdatedAt || 0), snapTs || Date.now());
            }
        }

        // Apply every queued op chronologically onto base
        const sortedOps = freshOps.slice().sort((a, b) => Number(a.updatedAt || 0) - Number(b.updatedAt || 0));
        sortedOps.forEach((op) => {
            if (op.kind !== 'full_snapshot_dirty') {
                base = applySinglePendingOp(base, op, nextRev);
            }
        });

        base = ensureWorkspaceSyncSchema(base, dev);
        recomputeHydrationTotals(base);

        // Prevent active/history duplicate task IDs
        const histIds = new Set((base.taskHistory || []).map(t => String(t.id)));
        if (histIds.size > 0) {
            base.tasks = (base.tasks || []).filter(t => !histIds.has(String(t.id)));
        }

        base.updatedAt = Math.max(Number(remoteNorm.updatedAt || 0), Number(sortedOps[sortedOps.length - 1]?.updatedAt || 0), Date.now());
        base.syncMeta = { deviceId: dev, serverRev: nextRev, lastServerRev: nextRev, lastSyncedAt: Date.now() };

        const nextApplied = [...appliedList, ...sortedOps.map(o => o.opId)].slice(-MAX_APPLIED_OPS);
        const checkpoints = { ...(remoteDoc?.deviceCheckpoints || {}), [dev]: { lastServerRev: nextRev, lastSeenAt: Date.now() } };

        return {
            mutatedCloud: true,
            mergedState: base,
            nextServerRev: nextRev,
            ackedOpIds: ops.map(o => o.opId),
            appliedOpIds: nextApplied,
            deviceCheckpoints: checkpoints
        };
    }

    const FocusPulseSyncEngine = {
        getLocalDateKey,
        generateUniqueId,
        getOrCreateDeviceId,
        readDeviceSyncState,
        writeDeviceSyncState,
        compactPendingOps,
        stripUndefinedDeep,
        ensureWorkspaceSyncSchema,
        recomputeHydrationTotals,
        enqueueSyncOp,
        enqueueSyncOpsBatch,
        acknowledgePendingSyncOps,
        mergeTombstones,
        mergeHabitsLists,
        mergeRecordListsById,
        applySinglePendingOp,
        mergeWorkspaceInTransaction
    };

    if (globalScope) {
        globalScope.FocusPulseSyncEngine = FocusPulseSyncEngine;
    }
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = FocusPulseSyncEngine;
    }
})(typeof window !== 'undefined' ? window : globalThis);
