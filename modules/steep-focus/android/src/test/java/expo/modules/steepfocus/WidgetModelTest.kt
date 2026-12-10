package expo.modules.steepfocus

import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

class WidgetModelTest {
  private fun at(y: Int, m: Int, d: Int, h: Int): Calendar =
    Calendar.getInstance().apply { clear(); set(y, m - 1, d, h, 30) }

  private val snap = WidgetSnapshot(
    streak = 5, lastBrewDay = "2026-12-10", todayCups = 2, todayMinutes = 50,
    dayKey = "2026-12-10", lang = "tr",
  )

  @Test
  fun gameDayRollsAtFour() {
    assertEquals("2026-12-09", WidgetModel.gameDayKey(at(2026, 12, 10, 3)))
    assertEquals("2026-12-10", WidgetModel.gameDayKey(at(2026, 12, 10, 4)))
    assertEquals("2026-12-31", WidgetModel.gameDayKey(at(2027, 1, 1, 1)))
    assertEquals("2026-12-09", WidgetModel.previousDayKey(at(2026, 12, 10, 12)))
  }

  @Test
  fun sameDayShowsEverything() {
    assertEquals(WidgetView(5, 2, 50), WidgetModel.view(snap, "2026-12-10", "2026-12-09"))
  }

  @Test
  fun nextDayKeepsStreakButResetsCups() {
    assertEquals(WidgetView(5, 0, 0), WidgetModel.view(snap, "2026-12-11", "2026-12-10"))
  }

  @Test
  fun missedDayBreaksStreak() {
    assertEquals(WidgetView(0, 0, 0), WidgetModel.view(snap, "2026-12-12", "2026-12-11"))
  }
}
