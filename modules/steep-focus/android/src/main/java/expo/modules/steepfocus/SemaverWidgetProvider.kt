package expo.modules.steepfocus

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.net.Uri
import android.widget.RemoteViews
import java.util.Calendar
import java.util.Locale

/**
 * Home-screen widget. It never reads the app's database: JS pushes a small
 * snapshot through [SteepFocusModule] and the widget renders it.
 */
class SemaverWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    for (id in ids) manager.updateAppWidget(id, render(context))
  }

  companion object {
    private const val PREFS = "semaver_widget"
    private const val BREW_LINK = "semaver://brew?start=25"
    private const val OPEN_LINK = "semaver://"

    fun save(context: Context, s: WidgetSnapshot) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
        .putInt("streak", s.streak)
        .putString("lastBrewDay", s.lastBrewDay)
        .putInt("todayCups", s.todayCups)
        .putInt("todayMinutes", s.todayMinutes)
        .putString("dayKey", s.dayKey)
        .putString("lang", s.lang)
        .apply()
      refreshAll(context)
    }

    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, SemaverWidgetProvider::class.java))
      if (ids.isEmpty()) return
      val views = render(context)
      for (id in ids) manager.updateAppWidget(id, views)
    }

    private fun load(context: Context): WidgetSnapshot {
      val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      return WidgetSnapshot(
        streak = p.getInt("streak", 0),
        lastBrewDay = p.getString("lastBrewDay", "") ?: "",
        todayCups = p.getInt("todayCups", 0),
        todayMinutes = p.getInt("todayMinutes", 0),
        dayKey = p.getString("dayKey", "") ?: "",
        lang = p.getString("lang", "") ?: "",
      )
    }

    /** Resources in the app's chosen language (it can differ from the device's). */
    private fun localized(context: Context, lang: String): Context {
      if (lang.isEmpty()) return context
      val config = Configuration(context.resources.configuration)
      config.setLocale(Locale.forLanguageTag(lang))
      return context.createConfigurationContext(config)
    }

    private fun link(context: Context, uri: String, code: Int): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri))
        .setPackage(context.packageName)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      return PendingIntent.getActivity(
        context,
        code,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
      )
    }

    fun render(context: Context): RemoteViews {
      val snapshot = load(context)
      val now = Calendar.getInstance()
      val v = WidgetModel.view(
        snapshot,
        WidgetModel.gameDayKey(now),
        WidgetModel.previousDayKey(now),
      )
      val res = localized(context, snapshot.lang).resources
      val views = RemoteViews(context.packageName, R.layout.semaver_widget)
      views.setTextViewText(
        R.id.semaver_widget_streak,
        if (v.streak > 0) res.getQuantityString(R.plurals.semaver_widget_streak, v.streak, v.streak)
        else res.getString(R.string.semaver_widget_no_streak),
      )
      views.setTextViewText(
        R.id.semaver_widget_today,
        res.getQuantityString(R.plurals.semaver_widget_cups, v.cups, v.cups, v.minutes),
      )
      views.setTextViewText(R.id.semaver_widget_brew, res.getString(R.string.semaver_widget_brew))
      views.setOnClickPendingIntent(R.id.semaver_widget_root, link(context, OPEN_LINK, 1))
      views.setOnClickPendingIntent(R.id.semaver_widget_brew, link(context, BREW_LINK, 2))
      return views
    }
  }
}
