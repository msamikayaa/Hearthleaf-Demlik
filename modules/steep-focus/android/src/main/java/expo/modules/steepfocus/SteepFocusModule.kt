package expo.modules.steepfocus

import android.app.KeyguardManager
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import android.os.PowerManager
import android.os.SystemClock
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Native signals for focus sessions (Android).
 *
 * - elapsedRealtime: monotonic, counts deep sleep, unaffected by wall-clock changes.
 * - bootCount: changes on reboot, so a session started before a reboot can't be trusted.
 * - Screen/app-state signals: whether leaving the app was a screen lock or an app switch.
 *
 * Every signal is also kept in a small in-memory ring buffer so JS can read
 * what happened while it was not running callbacks.
 */
class SteepFocusModule : Module() {
  private var receiver: BroadcastReceiver? = null
  private val log = SignalLog(capacity = 200)

  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React context is not available" }

  override fun definition() = ModuleDefinition {
    Name("SteepFocus")

    Events(EVENT_SIGNAL)

    Function("elapsedRealtimeMs") { SystemClock.elapsedRealtime().toDouble() }

    Function("bootCount") {
      Settings.Global.getInt(context.contentResolver, Settings.Global.BOOT_COUNT, -1)
    }

    Function("isInteractive") { powerManager().isInteractive }

    Function("isDeviceLocked") { keyguardManager().isDeviceLocked }

    Function("getSignals") { log.snapshot().map { it.toMap() } }

    Function("clearSignals") { log.clear() }

    Function("updateWidget") {
        streak: Int, lastBrewDay: String, todayCups: Int, todayMinutes: Int, dayKey: String, lang: String ->
      SemaverWidgetProvider.save(
        context,
        WidgetSnapshot(streak, lastBrewDay, todayCups, todayMinutes, dayKey, lang),
      )
    }

    Function("canPinWidget") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        AppWidgetManager.getInstance(context).isRequestPinAppWidgetSupported
    }

    // Asks the launcher to add the widget; the launcher shows its own dialog.
    Function("requestPinWidget") {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@Function false
      val manager = AppWidgetManager.getInstance(context)
      if (!manager.isRequestPinAppWidgetSupported) return@Function false
      manager.requestPinAppWidget(
        ComponentName(context, SemaverWidgetProvider::class.java),
        null,
        null,
      )
    }

    OnCreate { registerScreenReceiver() }

    OnDestroy { unregisterScreenReceiver() }

    OnActivityEntersBackground {
      // isInteractive is already false here when the user pressed the power
      // button; it is still true when they went home or switched apps.
      record(
        if (powerManager().isInteractive) SignalType.APP_BACKGROUND_SCREEN_ON
        else SignalType.APP_BACKGROUND_SCREEN_OFF,
      )
    }

    OnActivityEntersForeground { record(SignalType.APP_FOREGROUND) }
  }

  private fun record(type: SignalType) {
    val signal = Signal(type = type, atMs = SystemClock.elapsedRealtime())
    log.add(signal)
    sendEvent(EVENT_SIGNAL, signal.toMap())
  }

  private fun registerScreenReceiver() {
    if (receiver != null) return
    val r = object : BroadcastReceiver() {
      override fun onReceive(ctx: Context?, intent: Intent?) {
        when (intent?.action) {
          Intent.ACTION_SCREEN_OFF -> record(SignalType.SCREEN_OFF)
          Intent.ACTION_SCREEN_ON -> record(SignalType.SCREEN_ON)
          Intent.ACTION_USER_PRESENT -> record(SignalType.USER_PRESENT)
        }
      }
    }
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_SCREEN_OFF)
      addAction(Intent.ACTION_SCREEN_ON)
      addAction(Intent.ACTION_USER_PRESENT)
    }
    // These are protected system broadcasts; they must be registered at runtime
    // (manifest receivers never get them). The system can deliver to a
    // non-exported receiver.
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      context.registerReceiver(r, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      context.registerReceiver(r, filter)
    }
    receiver = r
  }

  private fun unregisterScreenReceiver() {
    receiver?.let { runCatching { context.unregisterReceiver(it) } }
    receiver = null
  }

  private fun powerManager() = context.getSystemService(Context.POWER_SERVICE) as PowerManager

  private fun keyguardManager() =
    context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager

  companion object {
    const val EVENT_SIGNAL = "onSignal"
  }
}
