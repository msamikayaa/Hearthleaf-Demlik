package expo.modules.steepfocus

import java.util.Calendar
import java.util.Locale

/** What the app last told the widget (written by JS after every brew). */
data class WidgetSnapshot(
  val streak: Int,
  val lastBrewDay: String,
  val todayCups: Int,
  val todayMinutes: Int,
  val dayKey: String,
  val lang: String,
)

data class WidgetView(val streak: Int, val cups: Int, val minutes: Int)

/** Pure widget logic, kept free of Android types so it can be unit tested. */
object WidgetModel {
  /** Same rule as the app: the game day rolls over at 04:00 local time. */
  const val ROLLOVER_HOUR = 4

  fun gameDayKey(cal: Calendar): String {
    val c = cal.clone() as Calendar
    c.add(Calendar.HOUR_OF_DAY, -ROLLOVER_HOUR)
    return String.format(
      Locale.US,
      "%04d-%02d-%02d",
      c.get(Calendar.YEAR),
      c.get(Calendar.MONTH) + 1,
      c.get(Calendar.DAY_OF_MONTH),
    )
  }

  fun previousDayKey(cal: Calendar): String {
    val c = cal.clone() as Calendar
    c.add(Calendar.DAY_OF_MONTH, -1)
    return gameDayKey(c)
  }

  /**
   * Today's numbers reset when the game day changes; the streak survives
   * only while its last brew day is today or yesterday (as in the app).
   */
  fun view(s: WidgetSnapshot, today: String, yesterday: String): WidgetView {
    val sameDay = s.dayKey == today
    val alive = s.lastBrewDay == today || s.lastBrewDay == yesterday
    return WidgetView(
      streak = if (alive) s.streak else 0,
      cups = if (sameDay) s.todayCups else 0,
      minutes = if (sameDay) s.todayMinutes else 0,
    )
  }
}
