package expo.modules.steepfocus

enum class SignalType(val wire: String) {
  APP_BACKGROUND_SCREEN_ON("app_background_screen_on"),
  APP_BACKGROUND_SCREEN_OFF("app_background_screen_off"),
  APP_FOREGROUND("app_foreground"),
  SCREEN_OFF("screen_off"),
  SCREEN_ON("screen_on"),
  USER_PRESENT("user_present"),
}

data class Signal(val type: SignalType, val atMs: Long) {
  fun toMap(): Map<String, Any> = mapOf("type" to type.wire, "atMs" to atMs.toDouble())
}

/** Thread-safe fixed-size ring buffer of signals (oldest dropped first). */
class SignalLog(private val capacity: Int) {
  private val items = ArrayDeque<Signal>(capacity)

  @Synchronized
  fun add(signal: Signal) {
    if (items.size == capacity) items.removeFirst()
    items.addLast(signal)
  }

  @Synchronized
  fun snapshot(): List<Signal> = items.toList()

  @Synchronized
  fun clear() = items.clear()
}
