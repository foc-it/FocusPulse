package com.focuspulse.app

import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.SystemClock

class PomodoroTimerService : Service() {

    companion object {
        const val ACTION_START = "com.focuspulse.app.POMO_SERVICE_START"
        const val ACTION_STOP = "com.focuspulse.app.POMO_SERVICE_STOP"

        const val EXTRA_TARGET_END_MS = "targetEndTimeMs"
        const val EXTRA_MODE = "pomoMode"
        const val EXTRA_MODE_LABEL = "pomoLabel"

        @Volatile
        var isRunningForeground: Boolean = false
            private set

        @Volatile
        var currentTargetEndMs: Long = 0L
            private set
    }

    private val handler = Handler(Looper.getMainLooper())
    private var wakeLock: PowerManager.WakeLock? = null
    private var helper: NotificationHelper? = null

    private var targetEndTimeMs: Long = 0L
    private var pomoMode: String = "pomodoro"
    private var pomoLabel: String = "Deep Focus"

    private val tickRunnable = object : Runnable {
        override fun run() {
            if (!isRunningForeground || targetEndTimeMs <= 0L) return
            val now = System.currentTimeMillis()
            val remainingMs = targetEndTimeMs - now
            val notifHelper = helper ?: NotificationHelper(applicationContext).also { helper = it }

            if (remainingMs <= 0L) {
                val finishedEndMs = targetEndTimeMs
                val finishedMode = pomoMode
                isRunningForeground = false
                currentTargetEndMs = 0L
                FocusPulseReminderReceiver.cancelPomodoroAlarm(applicationContext)
                FocusPulseReminderReceiver.markNativePomodoroCompletedIfUnrecorded(applicationContext, finishedEndMs, finishedMode)
                notifHelper.showPomodoroCompleteAlarmNotification(finishedMode)
                releaseWakeLock()
                stopSelf()
                return
            }

            val totalSecs = ((remainingMs + 999L) / 1000L).toInt().coerceAtLeast(1)
            val mins = totalSecs / 60
            val secs = totalSecs % 60
            val timeStr = String.format("%02d:%02d", mins, secs)
            notifHelper.showOngoingPomodoroNotification(pomoLabel, timeStr, true, targetEndTimeMs)

            handler.postDelayed(this, 1000L)
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        helper = NotificationHelper(applicationContext)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action ?: ACTION_START
        if (action == ACTION_STOP) {
            stopServiceCleanly()
            return START_NOT_STICKY
        }

        val endMs = intent?.getLongExtra(EXTRA_TARGET_END_MS, 0L) ?: 0L
        if (endMs <= System.currentTimeMillis() + 300L) {
            stopServiceCleanly()
            return START_NOT_STICKY
        }

        targetEndTimeMs = endMs
        pomoMode = intent?.getStringExtra(EXTRA_MODE) ?: "pomodoro"
        pomoLabel = intent?.getStringExtra(EXTRA_MODE_LABEL) ?: "Deep Focus"
        currentTargetEndMs = endMs
        isRunningForeground = true

        val remSecs = ((endMs - System.currentTimeMillis() + 999L) / 1000L).toInt().coerceAtLeast(1)
        val initTimeStr = String.format("%02d:%02d", remSecs / 60, remSecs % 60)
        val notifHelper = helper ?: NotificationHelper(applicationContext).also { helper = it }
        val notif = notifHelper.buildOngoingPomodoroNotification(pomoLabel, initTimeStr, true, targetEndTimeMs)

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(
                    NotificationHelper.ONGOING_POMO_NOTIF_ID,
                    notif,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE
                )
            } else {
                startForeground(NotificationHelper.ONGOING_POMO_NOTIF_ID, notif)
            }
        } catch (_: Exception) {
            notifHelper.showOngoingPomodoroNotification(pomoLabel, initTimeStr, true, targetEndTimeMs)
        }

        acquireWakeLock(endMs - System.currentTimeMillis() + 12_000L)
        handler.removeCallbacks(tickRunnable)
        handler.postDelayed(tickRunnable, 1000L)
        return START_REDELIVER_INTENT
    }

    private fun acquireWakeLock(timeoutMs: Long) {
        releaseWakeLock()
        try {
            val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
            val wl = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "focuspulse:pomodoro_fgs_lock")
            wl.setReferenceCounted(false)
            val clampedMs = timeoutMs.coerceIn(5_000L, 4L * 60L * 60L * 1000L)
            wl.acquire(clampedMs)
            wakeLock = wl
        } catch (_: Exception) {}
    }

    private fun releaseWakeLock() {
        try {
            wakeLock?.let {
                if (it.isHeld) it.release()
            }
        } catch (_: Exception) {}
        wakeLock = null
    }

    private fun stopServiceCleanly() {
        isRunningForeground = false
        currentTargetEndMs = 0L
        targetEndTimeMs = 0L
        handler.removeCallbacks(tickRunnable)
        releaseWakeLock()
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE)
            } else {
                @Suppress("DEPRECATION")
                stopForeground(true)
            }
        } catch (_: Exception) {}
        stopSelf()
    }

    override fun onDestroy() {
        isRunningForeground = false
        currentTargetEndMs = 0L
        handler.removeCallbacks(tickRunnable)
        releaseWakeLock()
        super.onDestroy()
    }
}
