package com.focuspulse.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FocusPulseCoreTests {

    @Test
    fun normalizeHexColorExpandsShorthandAndFallsBackCleanly() {
        assertEquals("#6366F1", ThemeSurfaceController.normalizeHexColor("#6366f1", false))
        assertEquals("#AABBCC", ThemeSurfaceController.normalizeHexColor("abc", false))
        assertEquals("#F4F4F6", ThemeSurfaceController.normalizeHexColor("", true))
        assertEquals("#090A0F", ThemeSurfaceController.normalizeHexColor("not-a-color", false))
    }

    @Test
    fun lightColorLuminanceThresholdSeparatesSurfaces() {
        val white = android.graphics.Color.parseColor("#FFFFFF")
        val obsidian = android.graphics.Color.parseColor("#090A0F")
        assertTrue(ThemeSurfaceController.isLightColorInt(white))
        assertFalse(ThemeSurfaceController.isLightColorInt(obsidian))
    }

    @Test
    fun dateKeyFormatterProducesIsoDate() {
        val key = OfflineSyncDeltaStore.dateKeyForMs(1797930000000L)
        assertTrue(Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(key))
    }

    @Test
    fun pxToCssDpScalesCleanlyAcrossDensities() {
        assertEquals(24, EdgeToEdgeFadeController.pxToCssDp(72, 3.0f))
        assertEquals(0, EdgeToEdgeFadeController.pxToCssDp(0, 2.5f))
        assertEquals(16, EdgeToEdgeFadeController.pxToCssDp(32, 2.0f))
    }

    @Test
    fun widgetSnapshotComputesClampedHydrationPercent() {
        val snap = AndroidWidgetDataSync.DailySnapshot(
            dateKey = "2026-12-22",
            dueTodayCount = 3,
            unmarkedHabitsCount = 2,
            waterIntakeMl = 1250,
            dailyWaterGoalMl = 2500,
            updatedAtMs = 1000L
        )
        assertEquals(50, snap.hydrationPercent())
        val capped = snap.copy(waterIntakeMl = 4000)
        assertEquals(100, capped.hydrationPercent())
    }
}
