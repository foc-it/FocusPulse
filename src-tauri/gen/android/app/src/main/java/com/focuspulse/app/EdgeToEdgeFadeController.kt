package com.focuspulse.app

import android.app.Activity
import android.graphics.Color
import android.os.Build
import android.view.View
import android.view.Window
import android.webkit.WebView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import org.json.JSONObject
import kotlin.math.roundToInt

/**
 * Manages full edge-to-edge rendering on Android so WebView draws seamlessly behind the status
 * bar and navigation bar with zero blank top/bottom spacers, and synchronizes CSS safe-area insets
 * plus native scroll-fade state directly into the WebView.
 */
object EdgeToEdgeFadeController {

    data class InsetsDp(
        val topDp: Int,
        val bottomDp: Int,
        val leftDp: Int,
        val rightDp: Int
    ) {
        fun toJsonString(): String {
            return JSONObject().apply {
                put("topDp", topDp)
                put("bottomDp", bottomDp)
                put("leftDp", leftDp)
                put("rightDp", rightDp)
                put("isEdgeToEdge", true)
            }.toString()
        }
    }

    @Volatile
    private var lastInsetsDp: InsetsDp = InsetsDp(0, 0, 0, 0)

    fun pxToCssDp(px: Int, density: Float): Int {
        if (px <= 0) return 0
        val safeDensity = if (density > 0f) density else 1f
        return (px / safeDensity).roundToInt().coerceAtLeast(0)
    }

    @Suppress("DEPRECATION")
    fun configureTransparentSystemBars(window: Window) {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isStatusBarContrastEnforced = false
            window.isNavigationBarContrastEnforced = false
        }
    }

    fun attachEdgeToEdgeInsets(activity: Activity, rootContentView: View?, webViewProvider: () -> WebView?) {
        val target = rootContentView ?: return
        configureTransparentSystemBars(activity.window)
        ViewCompat.setOnApplyWindowInsetsListener(target) { view, insets ->
            // Keep zero native view padding so no static blank bar or bottom strip appears
            view.setPadding(0, 0, 0, 0)
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val density = activity.resources.displayMetrics.density
            val computed = InsetsDp(
                topDp = pxToCssDp(bars.top, density),
                bottomDp = pxToCssDp(bars.bottom, density),
                leftDp = pxToCssDp(bars.left, density),
                rightDp = pxToCssDp(bars.right, density)
            )
            lastInsetsDp = computed
            pushInsetsToWebView(webViewProvider(), computed)
            insets
        }
        ViewCompat.requestApplyInsets(target)
    }

    fun bindWebViewEdgeToEdgeAndScrollFade(activity: Activity, webView: WebView) {
        pushInsetsToWebView(webView, lastInsetsDp)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            webView.setOnScrollChangeListener { _, _, scrollY, _, oldScrollY ->
                val isScrolled = scrollY > 4
                val wasScrolled = oldScrollY > 4
                if (isScrolled != wasScrolled) {
                    webView.post {
                        webView.evaluateJavascript(
                            "window.__fpSetTopFadeActive && window.__fpSetTopFadeActive(${if (isScrolled) "true" else "false"});",
                            null
                        )
                    }
                }
            }
        }
        ViewCompat.requestApplyInsets(activity.findViewById(android.R.id.content))
    }

    fun pushInsetsToWebView(webView: WebView?, insets: InsetsDp = lastInsetsDp) {
        val wv = webView ?: return
        val jsonLiteral = JSONObject.quote(insets.toJsonString())
        wv.post {
            wv.evaluateJavascript(
                "window.__fpApplyNativeInsets && window.__fpApplyNativeInsets(JSON.parse($jsonLiteral));",
                null
            )
        }
    }

    fun getCurrentInsetsJson(): String = lastInsetsDp.toJsonString()
}
