package com.focuspulse.app

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Thread-safe native offline persistence store for background hydration events,
 * completed Pomodoro sessions, and notification daily deduplication checkpoints.
 */
object OfflineSyncDeltaStore {

    private const val PREFS_NAME = "focuspulse_bg_reminders"
    private const val KEY_PAYLOAD = "payload_json"
    private const val KEY_PENDING_DRINK_ML = "pending_drink_ml"
    private const val KEY_PENDING_DRINK_EVENTS = "pending_drink_events_json"
    private const val KEY_NATIVE_POMO_FINISHED_MS = "native_pomo_finished_ms"
    private const val KEY_LAST_TASKS_8AM_DATE = "last_tasks_8am_alert_date"
    private const val KEY_LAST_QUICK_TASKS_2PM_DATE = "last_quick_tasks_2pm_alert_date"
    private const val KEY_LAST_HABITS_7PM_DATE = "last_habits_7pm_alert_date"
    private const val KEY_LAST_WATER_REMINDER_MS = "last_water_reminder_fired_ms"
    private const val KEY_NEXT_WATER_SCHEDULED_MS = "next_water_alarm_ms"

    fun dateKeyForMs(ms: Long = System.currentTimeMillis()): String {
        return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date(ms))
    }

    private fun prefs(context: Context): SharedPreferences {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }

    @Synchronized
    fun readPendingDrinkEvents(context: Context): JSONArray {
        val p = prefs(context)
        val raw = p.getString(KEY_PENDING_DRINK_EVENTS, null)
        val arr = try {
            if (raw.isNullOrBlank()) JSONArray() else JSONArray(raw)
        } catch (_: Exception) {
            JSONArray()
        }
        val legacyMl = p.getInt(KEY_PENDING_DRINK_ML, 0)
        if (legacyMl > 0) {
            val now = System.currentTimeMillis()
            val dk = dateKeyForMs(now)
            arr.put(JSONObject().apply {
                put("id", "native_drink_legacy_${dk}_$now")
                put("dateKey", dk)
                put("amountMl", legacyMl)
                put("createdAt", now)
            })
            p.edit()
                .putInt(KEY_PENDING_DRINK_ML, 0)
                .putString(KEY_PENDING_DRINK_EVENTS, arr.toString())
                .commit()
        }
        return arr
    }

    @Synchronized
    fun appendPendingDrinkEvent(context: Context, eventObj: JSONObject) {
        val p = prefs(context)
        val arr = readPendingDrinkEvents(context)
        val id = eventObj.optString("id", "")
        if (id.isNotBlank()) {
            for (i in 0 until arr.length()) {
                if (arr.optJSONObject(i)?.optString("id", "") == id) return
            }
        }
        arr.put(eventObj)
        p.edit().putString(KEY_PENDING_DRINK_EVENTS, arr.toString()).commit()
    }

    @Synchronized
    fun removePendingDrinkEventById(context: Context, eventId: String) {
        if (eventId.isBlank()) return
        val p = prefs(context)
        val arr = readPendingDrinkEvents(context)
        if (arr.length() == 0) return
        val next = JSONArray()
        var changed = false
        for (i in 0 until arr.length()) {
            val item = arr.optJSONObject(i) ?: continue
            if (item.optString("id", "") == eventId) {
                changed = true
            } else {
                next.put(item)
            }
        }
        if (changed) {
            p.edit().putString(KEY_PENDING_DRINK_EVENTS, next.toString()).commit()
        }
    }

    @Synchronized
    fun consumePendingDrinkEventsJson(context: Context): String {
        val p = prefs(context)
        val arr = readPendingDrinkEvents(context)
        val out = arr.toString()
        if (arr.length() > 0) {
            p.edit()
                .putString(KEY_PENDING_DRINK_EVENTS, "[]")
                .putInt(KEY_PENDING_DRINK_ML, 0)
                .commit()
        }
        return out
    }

    fun consumePendingDrinkMl(context: Context): Int {
        val p = prefs(context)
        val pending = p.getInt(KEY_PENDING_DRINK_ML, 0)
        if (pending > 0) {
            p.edit().putInt(KEY_PENDING_DRINK_ML, 0).commit()
        }
        return pending
    }

    fun savePayloadJson(context: Context, payloadJson: String) {
        prefs(context).edit().putString(KEY_PAYLOAD, payloadJson).apply()
    }

    fun loadPayloadJson(context: Context): String? {
        return prefs(context).getString(KEY_PAYLOAD, null)
    }

    fun markTasks8AmAlertShownToday(context: Context, todayKey: String): Boolean {
        val p = prefs(context)
        val prev = p.getString(KEY_LAST_TASKS_8AM_DATE, "")
        if (prev == todayKey) return false
        p.edit().putString(KEY_LAST_TASKS_8AM_DATE, todayKey).apply()
        return true
    }

    fun markHabits7PmAlertShownToday(context: Context, todayKey: String): Boolean {
        val p = prefs(context)
        val prev = p.getString(KEY_LAST_HABITS_7PM_DATE, "")
        if (prev == todayKey) return false
        p.edit().putString(KEY_LAST_HABITS_7PM_DATE, todayKey).apply()
        return true
    }

    fun markQuickTasks2PmAlertShownToday(context: Context, todayKey: String): Boolean {
        val p = prefs(context)
        val prev = p.getString(KEY_LAST_QUICK_TASKS_2PM_DATE, "")
        if (prev == todayKey) return false
        p.edit().putString(KEY_LAST_QUICK_TASKS_2PM_DATE, todayKey).apply()
        return true
    }

    fun canFireWaterReminder(context: Context, intervalMin: Int, nowMs: Long = System.currentTimeMillis()): Boolean {
        val p = prefs(context)
        val lastFired = p.getLong(KEY_LAST_WATER_REMINDER_MS, 0L)
        val minIntervalMs = intervalMin.coerceAtLeast(15) * 60_000L
        return lastFired <= 0L || (nowMs - lastFired) >= (minIntervalMs - 30_000L)
    }

    fun recordWaterReminderFired(context: Context, nowMs: Long = System.currentTimeMillis()) {
        prefs(context).edit().putLong(KEY_LAST_WATER_REMINDER_MS, nowMs).apply()
    }

    fun getAlertHistoryJson(context: Context): String {
        val p = prefs(context)
        return JSONObject().apply {
            put("tasks8AmDate", p.getString(KEY_LAST_TASKS_8AM_DATE, "") ?: "")
            put("quickTasks2PmDate", p.getString(KEY_LAST_QUICK_TASKS_2PM_DATE, "") ?: "")
            put("habits7PmDate", p.getString(KEY_LAST_HABITS_7PM_DATE, "") ?: "")
            put("lastWaterMs", p.getLong(KEY_LAST_WATER_REMINDER_MS, 0L))
        }.toString()
    }

    fun getNextWaterScheduledMs(context: Context): Long {
        return prefs(context).getLong(KEY_NEXT_WATER_SCHEDULED_MS, 0L)
    }

    fun setNextWaterScheduledMs(context: Context, triggerAtMs: Long) {
        prefs(context).edit().putLong(KEY_NEXT_WATER_SCHEDULED_MS, triggerAtMs).apply()
    }

    fun markNativePomodoroCompleted(context: Context, finishedEndMs: Long): Boolean {
        val p = prefs(context)
        val prev = p.getLong(KEY_NATIVE_POMO_FINISHED_MS, 0L)
        if (prev == finishedEndMs && finishedEndMs > 0L) return false
        p.edit().putLong(KEY_NATIVE_POMO_FINISHED_MS, finishedEndMs).apply()
        return true
    }

    fun consumeNativeFinishedPomodoroMs(context: Context): Long {
        val p = prefs(context)
        val v = p.getLong(KEY_NATIVE_POMO_FINISHED_MS, 0L)
        if (v > 0L) {
            p.edit().putLong(KEY_NATIVE_POMO_FINISHED_MS, 0L).apply()
        }
        return v
    }
}
