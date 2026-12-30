package com.focuspulse.app

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class FocusPulseReminderReceiver : BroadcastReceiver() {

    companion object {
        const val PREFS_NAME = "focuspulse_bg_reminders"
        const val KEY_PAYLOAD = "payload_json"
        const val KEY_PENDING_DRINK_ML = "pending_drink_ml"
        const val KEY_PENDING_DRINK_EVENTS = "pending_drink_events_json"
        const val KEY_NATIVE_POMO_FINISHED_MS = "native_pomo_finished_ms"

        const val ACTION_DAILY_TASKS_8AM = "com.focuspulse.app.ACTION_DAILY_TASKS_8AM"
        const val ACTION_DAILY_QUICK_TASKS_2PM = "com.focuspulse.app.ACTION_DAILY_QUICK_TASKS_2PM"
        const val ACTION_DAILY_HABITS_7PM = "com.focuspulse.app.ACTION_DAILY_HABITS_7PM"
        const val ACTION_WATER_REMINDER = "com.focuspulse.app.ACTION_WATER_REMINDER"
        const val ACTION_CUSTOM_REMINDER = "com.focuspulse.app.ACTION_CUSTOM_REMINDER"
        const val ACTION_POMO_STOP = "com.focuspulse.app.ACTION_POMO_STOP"
        const val ACTION_POMO_COMPLETE = "com.focuspulse.app.ACTION_POMO_COMPLETE"
        const val ACTION_DISMISS_POMO_ALARM = "com.focuspulse.app.ACTION_DISMISS_POMO_ALARM"
        const val ACTION_HYDRATION_DRINK = "com.focuspulse.app.ACTION_HYDRATION_DRINK"

        private const val REQ_TASKS_8AM = 4001
        private const val REQ_HABITS_7PM = 4002
        private const val REQ_WATER = 4003
        private const val REQ_QUICK_TASKS_2PM = 4005
        private const val REQ_POMO_COMPLETE = 4010
        private const val REQ_CUSTOM_BASE = 4100

        fun markNativePomodoroCompletedIfUnrecorded(context: Context, finishedEndMs: Long, mode: String): Boolean {
            return OfflineSyncDeltaStore.markNativePomodoroCompleted(context, finishedEndMs)
        }

        fun consumeNativeFinishedPomodoroMs(context: Context): Long {
            return OfflineSyncDeltaStore.consumeNativeFinishedPomodoroMs(context)
        }

        fun schedulePomodoroAlarm(context: Context, targetEndTimeMs: Long, mode: String, modeLabel: String) {
            cancelAlarm(context, REQ_POMO_COMPLETE, ACTION_POMO_COMPLETE)
            if (targetEndTimeMs <= System.currentTimeMillis() + 500L) return
            val intent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
                action = ACTION_POMO_COMPLETE
                putExtra("pomoMode", mode)
                putExtra("pomoLabel", modeLabel)
                putExtra("pomoEndMs", targetEndTimeMs)
            }
            scheduleIntentAt(context, REQ_POMO_COMPLETE, intent, targetEndTimeMs + 600L)

            try {
                val svcIntent = Intent(context, PomodoroTimerService::class.java).apply {
                    action = PomodoroTimerService.ACTION_START
                    putExtra(PomodoroTimerService.EXTRA_TARGET_END_MS, targetEndTimeMs)
                    putExtra(PomodoroTimerService.EXTRA_MODE, mode)
                    putExtra(PomodoroTimerService.EXTRA_MODE_LABEL, modeLabel)
                }
                androidx.core.content.ContextCompat.startForegroundService(context, svcIntent)
            } catch (_: Exception) {}
        }

        fun cancelPomodoroAlarm(context: Context) {
            cancelAlarm(context, REQ_POMO_COMPLETE, ACTION_POMO_COMPLETE)
            try {
                if (PomodoroTimerService.isRunningForeground) {
                    val stopIntent = Intent(context, PomodoroTimerService::class.java).apply {
                        setAction(PomodoroTimerService.ACTION_STOP)
                    }
                    context.startService(stopIntent)
                }
            } catch (_: Exception) {}
        }

        fun dateKeyForMs(ms: Long = System.currentTimeMillis()): String {
            return OfflineSyncDeltaStore.dateKeyForMs(ms)
        }

        @Synchronized
        fun appendPendingDrinkEvent(context: Context, eventObj: JSONObject) {
            OfflineSyncDeltaStore.appendPendingDrinkEvent(context, eventObj)
        }

        @Synchronized
        fun removePendingDrinkEventById(context: Context, eventId: String) {
            OfflineSyncDeltaStore.removePendingDrinkEventById(context, eventId)
        }

        @Synchronized
        fun consumePendingDrinkEventsJson(context: Context): String {
            return OfflineSyncDeltaStore.consumePendingDrinkEventsJson(context)
        }

        fun consumePendingDrinkMl(context: Context): Int {
            return OfflineSyncDeltaStore.consumePendingDrinkMl(context)
        }

        fun savePayloadAndSchedule(context: Context, payloadJson: String) {
            OfflineSyncDeltaStore.savePayloadJson(context, payloadJson)
            try {
                AndroidWidgetDataSync.saveFromReminderPayload(context, JSONObject(payloadJson))
            } catch (_: Exception) {}
            scheduleAll(context, resetWaterTimer = false)
        }

        fun scheduleAll(context: Context, resetWaterTimer: Boolean = false) {
            val raw = OfflineSyncDeltaStore.loadPayloadJson(context) ?: return
            val json = try { JSONObject(raw) } catch (_: Exception) { return }
            val enabled = json.optBoolean("enabled", true)

            cancelAlarm(context, REQ_TASKS_8AM, ACTION_DAILY_TASKS_8AM)
            cancelAlarm(context, REQ_QUICK_TASKS_2PM, ACTION_DAILY_QUICK_TASKS_2PM)
            cancelAlarm(context, REQ_HABITS_7PM, ACTION_DAILY_HABITS_7PM)
            if (!enabled) {
                cancelAlarm(context, REQ_WATER, ACTION_WATER_REMINDER)
                OfflineSyncDeltaStore.setNextWaterScheduledMs(context, 0L)
                for (i in 0 until 12) {
                    cancelAlarm(context, REQ_CUSTOM_BASE + i, ACTION_CUSTOM_REMINDER)
                }
                return
            }

            // 1. 8:00 AM daily due tasks alarm
            if (json.optBoolean("tasksEnabled", true)) {
                val cal8 = nextTriggerAtHourMinute(8, 0)
                scheduleAt(context, REQ_TASKS_8AM, ACTION_DAILY_TASKS_8AM, cal8.timeInMillis)
                val cal14 = nextTriggerAtHourMinute(14, 0)
                scheduleAt(context, REQ_QUICK_TASKS_2PM, ACTION_DAILY_QUICK_TASKS_2PM, cal14.timeInMillis)
            }

            // 2. 7:00 PM daily unmarked habits alarm
            if (json.optBoolean("habitsEnabled", true)) {
                val cal19 = nextTriggerAtHourMinute(19, 0)
                scheduleAt(context, REQ_HABITS_7PM, ACTION_DAILY_HABITS_7PM, cal19.timeInMillis)
            }

            // 3. Hydration drink interval alarm (preserve active future schedule unless interval reset explicitly requested)
            if (json.optBoolean("waterEnabled", true)) {
                val now = System.currentTimeMillis()
                val intervalMs = json.optInt("waterIntervalMin", 90).coerceAtLeast(15) * 60_000L
                val existingNextMs = OfflineSyncDeltaStore.getNextWaterScheduledMs(context)
                val targetMs = if (!resetWaterTimer && existingNextMs > now + 10_000L && existingNextMs <= now + intervalMs + 120_000L) {
                    existingNextMs
                } else {
                    now + intervalMs
                }
                if (resetWaterTimer || existingNextMs != targetMs) {
                    cancelAlarm(context, REQ_WATER, ACTION_WATER_REMINDER)
                    scheduleAt(context, REQ_WATER, ACTION_WATER_REMINDER, targetMs)
                    OfflineSyncDeltaStore.setNextWaterScheduledMs(context, targetMs)
                }
            } else {
                cancelAlarm(context, REQ_WATER, ACTION_WATER_REMINDER)
                OfflineSyncDeltaStore.setNextWaterScheduledMs(context, 0L)
            }

            for (i in 0 until 12) {
                cancelAlarm(context, REQ_CUSTOM_BASE + i, ACTION_CUSTOM_REMINDER)
            }

            // 4. Custom offline AI reminders
            val arr = json.optJSONArray("customReminders")
            if (arr != null) {
                val now = System.currentTimeMillis()
                val limit = minOf(arr.length(), 12)
                for (i in 0 until limit) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val title = obj.optString("title", "FocusPulse Reminder")
                    val triggerAt = obj.optLong("triggerAtMs", 0L)
                    if (triggerAt > now - 2000L) {
                        val extraIntent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
                            action = ACTION_CUSTOM_REMINDER
                            putExtra("remTitle", title)
                        }
                        scheduleIntentAt(context, REQ_CUSTOM_BASE + i, extraIntent, maxOf(now + 2000L, triggerAt))
                    }
                }
            }
        }

        private fun nextTriggerAtHourMinute(hour24: Int, minute: Int): Calendar {
            val now = Calendar.getInstance()
            val target = Calendar.getInstance().apply {
                set(Calendar.HOUR_OF_DAY, hour24)
                set(Calendar.MINUTE, minute)
                set(Calendar.SECOND, 0)
                set(Calendar.MILLISECOND, 0)
                if (timeInMillis <= now.timeInMillis + 15_000L) {
                    add(Calendar.DAY_OF_YEAR, 1)
                }
            }
            return target
        }

        private fun scheduleAt(context: Context, reqCode: Int, actionStr: String, triggerAtMs: Long) {
            val intent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
                action = actionStr
            }
            scheduleIntentAt(context, reqCode, intent, triggerAtMs)
        }

        private fun scheduleIntentAt(context: Context, reqCode: Int, intent: Intent, triggerAtMs: Long) {
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
            val pi = PendingIntent.getBroadcast(context, reqCode, intent, flags)

            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    if (am.canScheduleExactAlarms()) {
                        am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                    } else {
                        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                    }
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                }
            } catch (_: SecurityException) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi)
                }
            } catch (_: Exception) {}
        }

        private fun cancelAlarm(context: Context, reqCode: Int, actionStr: String) {
            val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val intent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
                action = actionStr
            }
            val flags = PendingIntent.FLAG_NO_CREATE or
                (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0)
            val pi = PendingIntent.getBroadcast(context, reqCode, intent, flags)
            if (pi != null) {
                am.cancel(pi)
                pi.cancel()
            }
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        val helper = NotificationHelper(context)

        if (action == ACTION_POMO_STOP) {
            NotificationHelper.stopNativeAlarmChime()
            cancelPomodoroAlarm(context)
            helper.cancelOngoingPomodoroNotification()
            val launch = Intent(context, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                putExtra("pomoControl", "stop")
            }
            context.startActivity(launch)
            return
        }

        if (action == ACTION_POMO_COMPLETE) {
            val finishedMode = intent.getStringExtra("pomoMode") ?: "pomodoro"
            val finishedEndMs = intent.getLongExtra("pomoEndMs", 0L)
            try {
                if (PomodoroTimerService.isRunningForeground) {
                    val stopIntent = Intent(context, PomodoroTimerService::class.java).apply {
                        setAction(PomodoroTimerService.ACTION_STOP)
                    }
                    context.startService(stopIntent)
                }
            } catch (_: Exception) {}
            if (finishedEndMs <= 0L || markNativePomodoroCompletedIfUnrecorded(context, finishedEndMs, finishedMode)) {
                helper.showPomodoroCompleteAlarmNotification(finishedMode)
            }
            return
        }

        if (action == ACTION_DISMISS_POMO_ALARM) {
            NotificationHelper.stopNativeAlarmChime()
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? android.app.NotificationManager
            nm?.cancel(NotificationHelper.POMO_COMPLETE_NOTIF_ID)
            return
        }

        if (action == ACTION_HYDRATION_DRINK) {
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? android.app.NotificationManager
            nm?.cancel(NotificationHelper.HYDRATION_NOTIF_ID)
            val nowMs = System.currentTimeMillis()
            val drinkDateKey = dateKeyForMs(nowMs)
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val raw = prefs.getString(KEY_PAYLOAD, null)
            var glassMl = 250
            var newIntakeMl = 250
            var goalMl = 2500
            if (raw != null) {
                try {
                    val json = JSONObject(raw)
                    glassMl = json.optInt("glassSizeMl", 250).coerceAtLeast(50)
                    goalMl = json.optInt("dailyWaterGoalMl", 2500).coerceAtLeast(250)
                    val payloadDateKey = json.optString("waterDateKey", "")
                    val prevIntake = if (payloadDateKey.isNotBlank() && payloadDateKey != drinkDateKey) {
                        0
                    } else {
                        json.optInt("waterIntakeMl", 0).coerceAtLeast(0)
                    }
                    newIntakeMl = prevIntake + glassMl
                    val rem = (goalMl - newIntakeMl).coerceAtLeast(0)
                    json.put("waterDateKey", drinkDateKey)
                    json.put("waterIntakeMl", newIntakeMl)
                    json.put("waterRemainingMl", rem)
                    prefs.edit().putString(KEY_PAYLOAD, json.toString()).commit()
                } catch (_: Exception) {}
            }
            val eventId = "native_drink_${drinkDateKey}_${nowMs}_${(1000..9999).random()}"
            val eventObj = JSONObject().apply {
                put("id", eventId)
                put("dateKey", drinkDateKey)
                put("amountMl", glassMl)
                put("createdAt", nowMs)
            }
            appendPendingDrinkEvent(context, eventObj)
            scheduleAll(context, resetWaterTimer = true)
            helper.showTransientHydrationConfirmNotification(glassMl, newIntakeMl, goalMl)
            MainActivity.notifyHydrationDrinkInForegroundIfAlive(eventObj.toString())
            return
        }

        if (action == Intent.ACTION_BOOT_COMPLETED) {
            scheduleAll(context, resetWaterTimer = true)
            return
        }

        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PAYLOAD, null) ?: return
        val json = try { JSONObject(raw) } catch (_: Exception) { return }
        if (!json.optBoolean("enabled", true)) return

        val nowMs = System.currentTimeMillis()
        val todayKey = dateKeyForMs(nowMs)

        when (action) {
            ACTION_DAILY_TASKS_8AM -> {
                val dueCnt = json.optInt("dueTodayCount", 0)
                if (dueCnt > 0 && json.optBoolean("tasksEnabled", true) && OfflineSyncDeltaStore.markTasks8AmAlertShownToday(context, todayKey)) {
                    val firstTitle = json.optString("firstDueTaskTitle", "Scheduled task")
                    helper.showNotification(
                        "tasks",
                        "Today's Due Tasks 📋 ($dueCnt)",
                        "Morning reminder: \"$firstTitle\"${if (dueCnt > 1) " and ${dueCnt - 1} more due today." else " is due today."}"
                    )
                }
                scheduleAll(context, resetWaterTimer = false)
            }
            ACTION_DAILY_QUICK_TASKS_2PM -> {
                val quickCnt = json.optInt("quickNoDueCount", 0)
                if (quickCnt > 0 && json.optBoolean("tasksEnabled", true) && OfflineSyncDeltaStore.markQuickTasks2PmAlertShownToday(context, todayKey)) {
                    val firstTitle = json.optString("firstQuickNoDueTitle", "Quick task")
                    helper.showNotification(
                        "tasks",
                        "2:00 PM Task Reminder 📌 ($quickCnt)",
                        "\"$firstTitle\"${if (quickCnt > 1) " and ${quickCnt - 1} more waiting" else " is waiting"} — complete it or set a due date."
                    )
                }
                scheduleAll(context, resetWaterTimer = false)
            }
            ACTION_DAILY_HABITS_7PM -> {
                val unmarked = json.optInt("unmarkedHabitsCount", 0)
                if (unmarked > 0 && json.optBoolean("habitsEnabled", true) && OfflineSyncDeltaStore.markHabits7PmAlertShownToday(context, todayKey)) {
                    val firstHabit = json.optString("firstUnmarkedHabitName", "Daily habit")
                    helper.showNotification(
                        "habits",
                        "7:00 PM Habit Check-In 🔥 ($unmarked Left)",
                        "Complete \"$firstHabit\"${if (unmarked > 1) " and ${unmarked - 1} more" else ""} to protect your habit streak."
                    )
                }
                scheduleAll(context, resetWaterTimer = false)
            }
            ACTION_WATER_REMINDER -> {
                val payloadDateKey = json.optString("waterDateKey", "")
                val goalMl = json.optInt("dailyWaterGoalMl", 2500).coerceAtLeast(250)
                val intervalMin = json.optInt("waterIntervalMin", 90).coerceAtLeast(15)
                val remMl = if (payloadDateKey.isNotBlank() && payloadDateKey != todayKey) {
                    json.put("waterDateKey", todayKey)
                    json.put("waterIntakeMl", 0)
                    json.put("waterRemainingMl", goalMl)
                    prefs.edit().putString(KEY_PAYLOAD, json.toString()).apply()
                    goalMl
                } else {
                    json.optInt("waterRemainingMl", 0)
                }
                val hour = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)
                if (remMl > 0 && json.optBoolean("waterEnabled", true) && hour in 7..22 && OfflineSyncDeltaStore.canFireWaterReminder(context, intervalMin, nowMs)) {
                    OfflineSyncDeltaStore.recordWaterReminderFired(context, nowMs)
                    val glassMl = json.optInt("glassSizeMl", 250)
                    helper.showNotification(
                        "hydration",
                        "Hydration Reminder 💧",
                        "Time for a ${glassMl}ml glass of water! ($remMl ml left today)"
                    )
                }
                scheduleAll(context, resetWaterTimer = true)
            }
            ACTION_CUSTOM_REMINDER -> {
                val title = intent.getStringExtra("remTitle") ?: "FocusPulse Reminder"
                helper.showNotification("pomodoro", "⏰ Reminder: $title", "Scheduled offline FocusPulse alert.")
            }
        }
    }
}
