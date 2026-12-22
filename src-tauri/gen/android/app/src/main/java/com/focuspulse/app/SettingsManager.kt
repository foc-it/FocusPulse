package com.focuspulse.app

import android.content.Context
import android.content.SharedPreferences

class SettingsManager(context: Context) {

    companion object {
        private const val PREFS_NAME = "focuspulse_native_prefs"
        private const val KEY_PERF_MODE = "perf_mode_enabled"
        private const val KEY_NOTIF_SOUND = "notif_sound_enabled"
        private const val KEY_THEME = "app_theme"
    }

    private val prefs: SharedPreferences =
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun isPerfModeEnabled(): Boolean = prefs.getBoolean(KEY_PERF_MODE, false)

    fun setPerfModeEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_PERF_MODE, enabled).apply()
    }

    fun isNotificationSoundEnabled(): Boolean = prefs.getBoolean(KEY_NOTIF_SOUND, true)

    fun setNotificationSoundEnabled(enabled: Boolean) {
        prefs.edit().putBoolean(KEY_NOTIF_SOUND, enabled).apply()
    }

    fun getAppTheme(): String = prefs.getString(KEY_THEME, "dark") ?: "dark"

    fun setAppTheme(theme: String) {
        prefs.edit().putString(KEY_THEME, theme).apply()
    }
}
