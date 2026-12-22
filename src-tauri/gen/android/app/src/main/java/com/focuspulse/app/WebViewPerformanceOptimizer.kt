package com.focuspulse.app

import android.app.ActivityManager
import android.content.Context
import android.os.Build
import android.view.Display
import android.view.View
import android.webkit.WebSettings
import android.webkit.WebView
import org.json.JSONObject

/**
 * Configures Android WebView rendering, rasterization, and thermal/refresh pacing
 * so scrolling, chart animations, and timer transitions stay smooth on mobile.
 */
object WebViewPerformanceOptimizer {

    @Suppress("DEPRECATION")
    fun apply(context: Context, webView: WebView, perfModeEnabled: Boolean) {
        val ws = webView.settings
        ws.javaScriptEnabled = true
        ws.domStorageEnabled = true
        ws.databaseEnabled = true
        ws.cacheMode = WebSettings.LOAD_DEFAULT
        ws.useWideViewPort = true
        ws.loadWithOverviewMode = true
        ws.setSupportZoom(false)
        ws.builtInZoomControls = false
        ws.displayZoomControls = false
        ws.textZoom = 100
        ws.allowFileAccess = false
        ws.allowContentAccess = false
        ws.mediaPlaybackRequiresUserGesture = false

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            // Keep adjacent scroll tiles pre-rasterized in normal mode to reduce frame drops;
            // disable when explicit low-memory Performance Mode is enabled.
            ws.offscreenPreRaster = !perfModeEnabled
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            ws.isAlgorithmicDarkeningAllowed = false
        } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            @Suppress("DEPRECATION")
            ws.forceDark = WebSettings.FORCE_DARK_OFF
        }

        // Prevent Android overscroll stretch/glow from competing with CSS animations
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isHorizontalScrollBarEnabled = false
        webView.isVerticalScrollBarEnabled = false
        webView.isScrollbarFadingEnabled = true

        // Always keep hardware compositing enabled for smooth CSS transforms and canvas charts
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(
                WebView.RENDERER_PRIORITY_IMPORTANT,
                false
            )
        }
    }

    fun trimWebViewMemory(webView: WebView?, level: Int) {
        if (webView == null) return
        try {
            if (level >= android.content.ComponentCallbacks2.TRIM_MEMORY_MODERATE) {
                webView.clearCache(false)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && level >= android.content.ComponentCallbacks2.TRIM_MEMORY_RUNNING_LOW) {
                webView.settings.offscreenPreRaster = false
            }
        } catch (_: Exception) {
        }
    }

    fun getDevicePerformanceProfileJson(context: Context, perfModeEnabled: Boolean): String {
        val am = context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        val memInfo = ActivityManager.MemoryInfo()
        val isLowRam = if (am != null) {
            am.getMemoryInfo(memInfo)
            am.isLowRamDevice
        } else {
            false
        }
        val refreshRateHz = try {
            @Suppress("DEPRECATION")
            val display: Display? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                context.display
            } else {
                (context.getSystemService(Context.WINDOW_SERVICE) as? android.view.WindowManager)?.defaultDisplay
            }
            display?.refreshRate ?: 60f
        } catch (_: Exception) {
            60f
        }
        return JSONObject().apply {
            put("sdkInt", Build.VERSION.SDK_INT)
            put("perfModeEnabled", perfModeEnabled)
            put("isLowRamDevice", isLowRam)
            put("totalMemMb", memInfo.totalMem / (1024L * 1024L))
            put("availMemMb", memInfo.availMem / (1024L * 1024L))
            put("refreshRateHz", refreshRateHz.toDouble())
            put("hardwareAccelerated", true)
        }.toString()
    }
}
