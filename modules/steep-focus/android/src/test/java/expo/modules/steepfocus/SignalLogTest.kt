package expo.modules.steepfocus

import org.junit.Assert.assertEquals
import org.junit.Test

class SignalLogTest {
  @Test
  fun dropsOldestWhenFull() {
    val log = SignalLog(capacity = 2)
    log.add(Signal(SignalType.SCREEN_OFF, 1))
    log.add(Signal(SignalType.SCREEN_ON, 2))
    log.add(Signal(SignalType.USER_PRESENT, 3))
    assertEquals(listOf(2L, 3L), log.snapshot().map { it.atMs })
  }

  @Test
  fun serialisesWireNames() {
    val map = Signal(SignalType.APP_BACKGROUND_SCREEN_OFF, 42).toMap()
    assertEquals("app_background_screen_off", map["type"])
    assertEquals(42.0, map["atMs"])
  }
}
