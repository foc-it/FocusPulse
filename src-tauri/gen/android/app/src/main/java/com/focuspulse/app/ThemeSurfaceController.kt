package com.focuspulse.app

import android.content.Context
import android.graphics.Color
import android.view.View
import android.view.Window
import android.webkit.WebView
import androidx.core.view.WindowInsetsControllerCompat

/**
 * Manages native Android edge-to-edge status bar, notch, navigation bar, and WebView surface
 * appearance so theme transitions stay flicker-free and persist across cold starts.
 */
object ThemeSurfaceController {

    private const val PREFS_NAME = "focuspulse_theme_native"
    private const val KEY_BG_HEX = "surface_bg_hex"
    private const val KEY_IS_LIGHT = "surface_is_light"

    data class SurfaceState(val bgHex: String, val isLightSurface: Boolean)

    fun normalizeHexColor(rawHex: String?, isLightSurface: Boolean): String {
        val cleaned = rawHex?.trim().orEmpty()
        val fallback = if (isLightSurface) "#F4F4F6" else "#090A0F"
        if (cleaned.isEmpty()) return fallback
        val prefixed = if (cleaned.startsWith("#")) cleaned else "#$cleaned"
        if (Regex("^#[0-9a-fA-F]{3}$").matches(prefixed)) {
            val r = prefixed[1]
            val g = prefixed[2]
            val b = prefixed[3]
            return "#$r$r$g$g$b$b".uppercase()
        }
        return if (Regex("^#[0-9a-fA-F]{6}$").matches(prefixed)) prefixed.uppercase() else fallback
    }

    fun isLightColorInt(colorInt: Int): Boolean {
        val r = Color.red(colorInt) / 255.0
        val g = Color.green(colorInt) / 255.0
        val b = Color.blue(colorInt) / 255.0
        val luminance = (0.299 * r) + (0.587 * g) + (0.114 * b)
        return luminance > 0.65
    }

    fun loadSavedSurfaceState(context: Context): SurfaceState {
        return try {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val savedLight = prefs.getBoolean(KEY_IS_LIGHT, false)
            val savedHex = normalizeHexColor(prefs.getString(KEY_BG_HEX, null), savedLight)
            SurfaceState(savedHex, savedLight)
        } catch (_: Exception) {
            SurfaceState("#090A0F", false)
        }
    }

    @Suppress("DEPRECATION")
    fun applySystemBarAppearance(
        context: Context,
        window: Window,
        contentView: View?,
        webView: WebView?,
        bgHex: String,
        isLightSurface: Boolean
    ) {
        try {
            val cleanHex = normalizeHexColor(bgHex, isLightSurface)
            val colorInt = Color.parseColor(cleanHex)
            EdgeToEdgeFadeController.configureTransparentSystemBars(window)
            window.decorView.setBackgroundColor(colorInt)
            contentView?.setBackgroundColor(colorInt)
            webView?.setBackgroundColor(colorInt)
            val controller = WindowInsetsControllerCompat(window, window.decorView)
            controller.isAppearanceLightStatusBars = isLightSurface
            controller.isAppearanceLightNavigationBars = isLightSurface
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_BG_HEX, cleanHex)
                .putBoolean(KEY_IS_LIGHT, isLightSurface)
                .apply()
        } catch (_: Exception) {
        }
    }
}
