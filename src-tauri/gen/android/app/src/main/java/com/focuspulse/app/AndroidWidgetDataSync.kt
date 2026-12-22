package com.focuspulse.app

import android.content.Context
import org.json.JSONObject

/**
 * Persists a lightweight native Kotlin summary snapshot of daily tasks, habits, hydration,
 * and active streak so Android reminders and lifecycle hooks stay responsive without querying WebView.
 */
object AndroidWidgetDataSync {

    private const val PREFS_NAME = "focuspulse_native_summary"
    private const val KEY_SNAPSHOT_JSON = "latest_summary_json"

    data class DailySnapshot(
        val dateKey: String,
        val dueTodayCount: Int,
        val unmarkedHabitsCount: Int,
        val waterIntakeMl: Int,
        val dailyWaterGoalMl: Int,
        val updatedAtMs: Long
    ) {
        fun hydrationPercent(): Int {
            val safeGoal = dailyWaterGoalMl.coerceAtLeast(1)
            return ((waterIntakeMl.coerceAtLeast(0) * 100.0) / safeGoal).toInt().coerceIn(0, 100)
        }

        fun toJsonString(): String {
            return JSONObject().apply {
                put("dateKey", dateKey)
                put("dueTodayCount", dueTodayCount)
                put("unmarkedHabitsCount", unmarkedHabitsCount)
                put("waterIntakeMl", waterIntakeMl)
                put("dailyWaterGoalMl", dailyWaterGoalMl)
                put("hydrationPercent", hydrationPercent())
                put("updatedAtMs", updatedAtMs)
            }.toString()
        }
    }

    fun saveFromReminderPayload(context: Context, json: JSONObject) {
        val snap = DailySnapshot(
            dateKey = json.optString("waterDateKey", OfflineSyncDeltaStore.dateKeyForMs()),
            dueTodayCount = json.optInt("dueTodayCount", 0).coerceAtLeast(0),
            unmarkedHabitsCount = json.optInt("unmarkedHabitsCount", 0).coerceAtLeast(0),
            waterIntakeMl = json.optInt("waterIntakeMl", 0).coerceAtLeast(0),
            dailyWaterGoalMl = json.optInt("dailyWaterGoalMl", 2500).coerceAtLeast(250),
            updatedAtMs = System.currentTimeMillis()
        )
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_SNAPSHOT_JSON, snap.toJsonString())
            .apply()
    }

    fun getSnapshotJson(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getString(KEY_SNAPSHOT_JSON, null) ?: DailySnapshot(
            dateKey = OfflineSyncDeltaStore.dateKeyForMs(),
            dueTodayCount = 0,
            unmarkedHabitsCount = 0,
            waterIntakeMl = 0,
            dailyWaterGoalMl = 2500,
            updatedAtMs = 0L
        ).toJsonString()
    }
}
