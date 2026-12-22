package com.focuspulse.app

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import androidx.core.app.NotificationCompat

class NotificationHelper(private val context: Context) {

    companion object {
        const val CHANNEL_POMODORO = "focuspulse_pomodoro"
        const val CHANNEL_POMO_ALARM = "focuspulse_pomo_alarm_v2"
        const val CHANNEL_POMO_ONGOING = "focuspulse_pomo_ongoing"
        const val CHANNEL_HABITS = "focuspulse_habits"
        const val CHANNEL_TASKS = "focuspulse_tasks"
        const val CHANNEL_HYDRATION = "focuspulse_hydration"

        const val ONGOING_POMO_NOTIF_ID = 3001
        const val POMO_COMPLETE_NOTIF_ID = 3004
        const val HYDRATION_NOTIF_ID = 3005
        const val HYDRATION_CONFIRM_NOTIF_ID = 3006
        private const val NOTIFICATION_ID_BASE = 2000

        @Volatile
        private var activeAlarmPlayer: MediaPlayer? = null

        fun stopNativeAlarmChime() {
            try {
                activeAlarmPlayer?.let { mp ->
                    if (mp.isPlaying) mp.stop()
                    mp.release()
                }
            } catch (_: Exception) {}
            activeAlarmPlayer = null
        }

        fun playNativeAlarmChime(ctx: Context) {
            stopNativeAlarmChime()
            try {
                val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                    ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                if (alarmUri != null) {
                    val mp = MediaPlayer().apply {
                        setDataSource(ctx.applicationContext, alarmUri)
                        setAudioAttributes(
                            AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_ALARM)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build()
                        )
                        isLooping = false
                        prepare()
                        start()
                    }
                    activeAlarmPlayer = mp
                    mp.setOnCompletionListener {
                        stopNativeAlarmChime()
                    }
                    Handler(Looper.getMainLooper()).postDelayed({
                        stopNativeAlarmChime()
                    }, 3800L)
                }
            } catch (_: Exception) {
                try {
                    val uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                    if (uri != null) {
                        RingtoneManager.getRingtone(ctx.applicationContext, uri)?.play()
                    }
                } catch (_: Exception) {}
            }

            try {
                val pattern = longArrayOf(0, 450, 180, 450, 180, 650)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val vm = ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
                    vm?.defaultVibrator?.vibrate(VibrationEffect.createWaveform(pattern, -1))
                } else {
                    @Suppress("DEPRECATION")
                    val vib = ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vib?.vibrate(VibrationEffect.createWaveform(pattern, -1))
                    } else {
                        @Suppress("DEPRECATION")
                        vib?.vibrate(pattern, -1)
                    }
                }
            } catch (_: Exception) {}
        }
    }

    private val notificationManager: NotificationManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    init {
        createNotificationChannels()
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val pomodoroChannel = NotificationChannel(
                CHANNEL_POMODORO,
                "Pomodoro & Study Timers",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Focus session alerts and break notifications"
                enableLights(true)
                lightColor = Color.parseColor("#5f5bf6")
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 450, 180, 450, 180, 650)
            }

            val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
            val pomoAlarmChannel = NotificationChannel(
                CHANNEL_POMO_ALARM,
                "Pomodoro Completion Alarm",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Sound alerts when a focus session or break finishes"
                enableLights(true)
                lightColor = Color.parseColor("#5f5bf6")
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 450, 180, 450, 180, 650)
                setSound(
                    alarmUri,
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
            }

            val habitsChannel = NotificationChannel(
                CHANNEL_HABITS,
                "Habit Flow Reminders",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Daily routine check-ins and streak alerts"
                enableLights(true)
                lightColor = Color.parseColor("#10b981")
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 250, 100, 250)
            }

            val tasksChannel = NotificationChannel(
                CHANNEL_TASKS,
                "Smart Task Tracker",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Due date reminders and assignment deadlines"
                enableLights(true)
                lightColor = Color.parseColor("#f59e0b")
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 200, 100, 200)
            }

            val hydrationChannel = NotificationChannel(
                CHANNEL_HYDRATION,
                "Hydration Tracker",
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = "Water intake reminders with quick Drink+ action"
                enableLights(true)
                lightColor = Color.parseColor("#38bdf8")
                enableVibration(true)
                vibrationPattern = longArrayOf(0, 180, 80, 180)
            }

            val ongoingPomoChannel = NotificationChannel(
                CHANNEL_POMO_ONGOING,
                "Active Pomodoro Timer",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Persistent Pomodoro notification panel controls"
                enableLights(false)
                enableVibration(false)
                setSound(null, null)
            }

            notificationManager.createNotificationChannels(
                listOf(pomodoroChannel, pomoAlarmChannel, ongoingPomoChannel, habitsChannel, tasksChannel, hydrationChannel)
            )
        }
    }

    fun showNotification(channelKey: String, title: String, message: String) {
        val immFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        val lowerKey = channelKey.lowercase()
        val isHydration = (lowerKey == "hydration" || lowerKey == "water")
        val targetChannelId = when (lowerKey) {
            "pomodoro", "timer" -> CHANNEL_POMODORO
            "habits", "habit" -> CHANNEL_HABITS
            "tasks", "task" -> CHANNEL_TASKS
            "hydration", "water" -> CHANNEL_HYDRATION
            else -> CHANNEL_POMODORO
        }

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            context,
            if (isHydration) HYDRATION_NOTIF_ID else 0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val smallIconRes = context.applicationInfo.icon
        val builder = NotificationCompat.Builder(context, targetChannelId)
            .setSmallIcon(smallIconRes)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(
                if (targetChannelId == CHANNEL_POMODORO) NotificationCompat.PRIORITY_HIGH
                else NotificationCompat.PRIORITY_DEFAULT
            )
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)

        if (isHydration) {
            // Automatically clear any older hydration notification before showing the fresh one
            notificationManager.cancel(HYDRATION_NOTIF_ID)
            val drinkIntent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
                action = FocusPulseReminderReceiver.ACTION_HYDRATION_DRINK
            }
            val drinkPi = PendingIntent.getBroadcast(
                context,
                HYDRATION_NOTIF_ID + 1,
                drinkIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or immFlag
            )
            builder.setOnlyAlertOnce(false)
            builder.addAction(0, "Drink+", drinkPi)
            notificationManager.notify(HYDRATION_NOTIF_ID, builder.build())
            return
        }

        val notificationId = NOTIFICATION_ID_BASE + (System.currentTimeMillis() % 1000).toInt()
        notificationManager.notify(notificationId, builder.build())
    }

    fun showTransientHydrationConfirmNotification(addedMl: Int, currentMl: Int, goalMl: Int) {
        notificationManager.cancel(HYDRATION_CONFIRM_NOTIF_ID)
        val msg = "Added +${addedMl}ml ($currentMl/$goalMl ml)"
        val builder = NotificationCompat.Builder(context, CHANNEL_HYDRATION)
            .setSmallIcon(context.applicationInfo.icon)
            .setContentTitle("Hydration Logged 💧")
            .setContentText(msg)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setSilent(true)
            .setOnlyAlertOnce(true)
            .setTimeoutAfter(5000L)
            .setAutoCancel(true)
        notificationManager.notify(HYDRATION_CONFIRM_NOTIF_ID, builder.build())
    }

    fun showPomodoroCompleteAlarmNotification(finishedMode: String) {
        notificationManager.cancel(ONGOING_POMO_NOTIF_ID)
        playNativeAlarmChime(context)

        val immFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        val isFocus = finishedMode == "pomodoro"
        val title = if (isFocus) "Pomodoro Time's Up! 🎉" else "Break Finished! ⚡"
        val body = if (isFocus) {
            "Great deep focus session! Take a quick recharge & drink water."
        } else {
            "Break time is up! Ready for your next Deep Focus block?"
        }

        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val contentPi = PendingIntent.getActivity(
            context,
            POMO_COMPLETE_NOTIF_ID,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val startNextIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("pomoControl", "startNext")
        }
        val startNextPi = PendingIntent.getActivity(
            context,
            POMO_COMPLETE_NOTIF_ID + 1,
            startNextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val dismissIntent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
            action = FocusPulseReminderReceiver.ACTION_DISMISS_POMO_ALARM
        }
        val dismissPi = PendingIntent.getBroadcast(
            context,
            POMO_COMPLETE_NOTIF_ID + 2,
            dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val builder = NotificationCompat.Builder(context, CHANNEL_POMO_ALARM)
            .setSmallIcon(context.applicationInfo.icon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setContentIntent(contentPi)
            .setAutoCancel(true)
            .addAction(0, "Start Next", startNextPi)
            .addAction(0, "Dismiss", dismissPi)

        notificationManager.notify(POMO_COMPLETE_NOTIF_ID, builder.build())
    }

    fun buildOngoingPomodoroNotification(modeLabel: String, timeRemaining: String, isRunning: Boolean, targetEndTimeMs: Long = 0L): android.app.Notification {
        val immFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        val launchIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val contentIntent = PendingIntent.getActivity(
            context,
            3000,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val toggleIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("pomoControl", "toggle")
        }
        val togglePi = PendingIntent.getActivity(
            context,
            3002,
            toggleIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val skipIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("pomoControl", "skip")
        }
        val skipPi = PendingIntent.getActivity(
            context,
            3004,
            skipIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val stopIntent = Intent(context, FocusPulseReminderReceiver::class.java).apply {
            action = FocusPulseReminderReceiver.ACTION_POMO_STOP
        }
        val stopPi = PendingIntent.getBroadcast(
            context,
            3003,
            stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or immFlag
        )

        val statusWord = if (isRunning) "Running • Screen-off active" else "Paused"
        val toggleLabel = if (isRunning) "Pause" else "Resume"

        val builder = NotificationCompat.Builder(context, CHANNEL_POMO_ONGOING)
            .setSmallIcon(context.applicationInfo.icon)
            .setContentTitle("$modeLabel — $timeRemaining")
            .setContentText("FocusPulse Timer $statusWord")
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setContentIntent(contentIntent)
            .addAction(0, toggleLabel, togglePi)
            .addAction(0, "Next", skipPi)
            .addAction(0, "Stop", stopPi)

        if (isRunning && targetEndTimeMs > System.currentTimeMillis()) {
            builder.setWhen(targetEndTimeMs)
                .setShowWhen(true)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setUsesChronometer(true)
                    .setChronometerCountDown(true)
            }
        } else {
            builder.setUsesChronometer(false)
        }

        return builder.build()
    }

    fun showOngoingPomodoroNotification(modeLabel: String, timeRemaining: String, isRunning: Boolean, targetEndTimeMs: Long = 0L) {
        notificationManager.notify(
            ONGOING_POMO_NOTIF_ID,
            buildOngoingPomodoroNotification(modeLabel, timeRemaining, isRunning, targetEndTimeMs)
        )
    }

    fun cancelOngoingPomodoroNotification() {
        notificationManager.cancel(ONGOING_POMO_NOTIF_ID)
    }
}
