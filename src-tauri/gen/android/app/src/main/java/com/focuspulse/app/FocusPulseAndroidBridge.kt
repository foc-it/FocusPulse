package com.focuspulse.app

import android.content.Context
import android.os.Build
import android.webkit.JavascriptInterface

class FocusPulseAndroidBridge(
    private val activity: MainActivity,
    private val notificationHelper: NotificationHelper,
    private val hapticHelper: HapticFeedbackHelper,
    private val settingsManager: SettingsManager
) {

    @JavascriptInterface
    fun isAndroidNative(): Boolean {
        return true
    }

    @JavascriptInterface
    fun setStatusBarColor(bgHex: String, isLightSurface: Boolean) {
        activity.updateSystemBarAppearance(bgHex, isLightSurface)
    }

    @JavascriptInterface
    fun getWindowInsetsJson(): String {
        return EdgeToEdgeFadeController.getCurrentInsetsJson()
    }

    @JavascriptInterface
    fun getNativeSummarySnapshotJson(): String {
        return AndroidWidgetDataSync.getSnapshotJson(activity.applicationContext)
    }

    @JavascriptInterface
    fun getAppVersion(): String {
        return try {
            val pInfo = activity.packageManager.getPackageInfo(activity.packageName, 0)
            pInfo.versionName ?: "1.1.0"
        } catch (e: Exception) {
            "1.1.0"
        }
    }

    @JavascriptInterface
    fun checkNotificationPermission(): Boolean {
        return activity.checkNotificationPermission()
    }

    @JavascriptInterface
    fun requestNotificationPermission() {
        activity.runOnUiThread {
            activity.requestNotificationPermission()
        }
    }

    @JavascriptInterface
    fun openNotificationSettings() {
        activity.runOnUiThread {
            activity.openAppNotificationSettings()
        }
    }

    @JavascriptInterface
    fun triggerNotification(channel: String, title: String, message: String) {
        activity.runOnUiThread {
            notificationHelper.showNotification(channel, title, message)
        }
    }

    @JavascriptInterface
    fun updatePomodoroNotification(modeLabel: String, timeRemaining: String, isRunning: Boolean, targetEndTimeMs: Long = 0L) {
        activity.runOnUiThread {
            notificationHelper.showOngoingPomodoroNotification(modeLabel, timeRemaining, isRunning, targetEndTimeMs)
        }
    }

    @JavascriptInterface
    fun cancelPomodoroNotification() {
        activity.runOnUiThread {
            NotificationHelper.stopNativeAlarmChime()
            notificationHelper.cancelOngoingPomodoroNotification()
        }
    }

    @JavascriptInterface
    fun schedulePomodoroAlarm(targetEndTimeMs: Long, mode: String, modeLabel: String) {
        FocusPulseReminderReceiver.schedulePomodoroAlarm(activity.applicationContext, targetEndTimeMs, mode, modeLabel)
    }

    @JavascriptInterface
    fun cancelPomodoroAlarm() {
        NotificationHelper.stopNativeAlarmChime()
        FocusPulseReminderReceiver.cancelPomodoroAlarm(activity.applicationContext)
    }

    @JavascriptInterface
    fun consumeNativeFinishedPomodoroMs(): Long {
        return FocusPulseReminderReceiver.consumeNativeFinishedPomodoroMs(activity.applicationContext)
    }

    @JavascriptInterface
    fun consumePendingWaterDrinkMl(): Int {
        return FocusPulseReminderReceiver.consumePendingDrinkMl(activity.applicationContext)
    }

    @JavascriptInterface
    fun consumePendingWaterDrinkEventsJson(): String {
        return FocusPulseReminderReceiver.consumePendingDrinkEventsJson(activity.applicationContext)
    }

    @JavascriptInterface
    fun syncBackgroundReminders(payloadJson: String) {
        FocusPulseReminderReceiver.savePayloadAndSchedule(activity.applicationContext, payloadJson)
    }

    @JavascriptInterface
    fun getNativeAlertHistoryJson(): String {
        return OfflineSyncDeltaStore.getAlertHistoryJson(activity.applicationContext)
    }

    @JavascriptInterface
    fun getSigningSha1(): String {
        return activity.getAppSigningSha1()
    }

    @JavascriptInterface
    fun vibrate(patternName: String) {
        hapticHelper.vibrateByPatternName(patternName)
    }

    @JavascriptInterface
    fun getDeviceModel(): String {
        return "${Build.MANUFACTURER} ${Build.MODEL} (Android ${Build.VERSION.RELEASE})"
    }

    @JavascriptInterface
    fun isPerfModeEnabled(): Boolean {
        return settingsManager.isPerfModeEnabled()
    }

    @JavascriptInterface
    fun setPerfModeEnabled(enabled: Boolean) {
        settingsManager.setPerfModeEnabled(enabled)
        activity.applyWebViewPerformanceTuning(enabled)
    }

    @JavascriptInterface
    fun getDevicePerformanceProfileJson(): String {
        return WebViewPerformanceOptimizer.getDevicePerformanceProfileJson(
            activity.applicationContext,
            settingsManager.isPerfModeEnabled()
        )
    }

    @JavascriptInterface
    fun startNativeGoogleSignIn(webClientId: String) {
        activity.runOnUiThread {
            activity.startNativeGoogleSignIn(webClientId)
        }
    }

    @JavascriptInterface
    fun openCustomTabAuth(authUrl: String) {
        activity.runOnUiThread {
            activity.openCustomTabAuth(authUrl)
        }
    }

    @JavascriptInterface
    fun openExternalBrowserUrl(authUrl: String) {
        activity.runOnUiThread {
            activity.openExternalBrowserUrl(authUrl)
        }
    }

    @JavascriptInterface
    fun shareText(title: String, text: String) {
        activity.runOnUiThread {
            try {
                val sendIntent = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(android.content.Intent.EXTRA_SUBJECT, title)
                    putExtra(android.content.Intent.EXTRA_TEXT, text)
                }
                val chooser = android.content.Intent.createChooser(sendIntent, title.ifBlank { "Share via" })
                activity.startActivity(chooser)
            } catch (_: Exception) {}
        }
    }

    @JavascriptInterface
    fun shareImageBase64(title: String, base64DataUrl: String, fileName: String, captionText: String): Boolean {
        return try {
            val rawB64 = base64DataUrl.substringAfter(",", base64DataUrl)
            val bytes = android.util.Base64.decode(rawB64, android.util.Base64.DEFAULT)
            val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "focuspulse-share.png" }
            val shareDir = java.io.File(activity.cacheDir, "shares").apply { mkdirs() }
            val outFile = java.io.File(shareDir, safeName)
            outFile.writeBytes(bytes)
            val uri = androidx.core.content.FileProvider.getUriForFile(
                activity,
                "${activity.packageName}.fileprovider",
                outFile
            )
            activity.runOnUiThread {
                val shareIntent = android.content.Intent(android.content.Intent.ACTION_SEND).apply {
                    type = "image/png"
                    putExtra(android.content.Intent.EXTRA_STREAM, uri)
                    if (captionText.isNotBlank()) {
                        putExtra(android.content.Intent.EXTRA_TEXT, captionText)
                    }
                    putExtra(android.content.Intent.EXTRA_SUBJECT, title)
                    addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
                val chooser = android.content.Intent.createChooser(shareIntent, title.ifBlank { "Share FocusPulse Card" })
                chooser.addFlags(android.content.Intent.FLAG_GRANT_READ_URI_PERMISSION)
                activity.startActivity(chooser)
            }
            true
        } catch (_: Exception) {
            false
        }
    }

    @JavascriptInterface
    fun saveImageBase64(base64DataUrl: String, fileName: String): String {
        return try {
            val rawB64 = base64DataUrl.substringAfter(",", base64DataUrl)
            val bytes = android.util.Base64.decode(rawB64, android.util.Base64.DEFAULT)
            val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "focuspulse-card.png" }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = android.content.ContentValues().apply {
                    put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, safeName)
                    put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/png")
                    put(android.provider.MediaStore.Images.Media.RELATIVE_PATH, "${android.os.Environment.DIRECTORY_PICTURES}/FocusPulse")
                    put(android.provider.MediaStore.Images.Media.IS_PENDING, 1)
                }
                val resolver = activity.contentResolver
                val uri = resolver.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                    ?: return "error:MediaStore insert failed"
                resolver.openOutputStream(uri)?.use { it.write(bytes) }
                values.clear()
                values.put(android.provider.MediaStore.Images.Media.IS_PENDING, 0)
                resolver.update(uri, values, null, null)
                "ok:Pictures/FocusPulse/$safeName"
            } else {
                @Suppress("DEPRECATION")
                val picDir = java.io.File(
                    android.os.Environment.getExternalStoragePublicDirectory(android.os.Environment.DIRECTORY_PICTURES),
                    "FocusPulse"
                ).apply { mkdirs() }
                val outFile = java.io.File(picDir, safeName)
                outFile.writeBytes(bytes)
                android.media.MediaScannerConnection.scanFile(activity, arrayOf(outFile.absolutePath), arrayOf("image/png"), null)
                "ok:${outFile.absolutePath}"
            }
        } catch (e: Exception) {
            "error:${e.message ?: "Save failed"}"
        }
    }
}
