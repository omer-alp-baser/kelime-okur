package com.kelimeokur.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

// Günün kelimesi ve okuma serisi
class WordWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val data = JSONObject(context.getSharedPreferences("kelime_widget", Context.MODE_PRIVATE).getString("data", "{}") ?: "{}")
    val views = RemoteViews(context.packageName, R.layout.kelime_widget)

    // Seri, son çalışılan gün bugün ya da dünse sürüyordur
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    val today = Calendar.getInstance()
    val yesterday = (today.clone() as Calendar).apply { add(Calendar.DATE, -1) }
    val last = data.optString("date")
    val alive = last == format.format(today.time) || last == format.format(yesterday.time)
    val streak = if (alive) data.optInt("streak") else 0
    views.setTextViewText(R.id.kelime_streak, if (streak > 0) "🔥 $streak gün üst üste" else "Bugün okumaya başla")

    val words = data.optJSONArray("words")
    if (words != null && words.length() > 0) {
      val item = words.getJSONObject(today.get(Calendar.DAY_OF_YEAR) % words.length())
      views.setTextViewText(R.id.kelime_word, item.optString("word"))
      views.setTextViewText(R.id.kelime_meaning, item.optString("meaning"))
    } else {
      views.setTextViewText(R.id.kelime_word, "Kelime Okur")
      views.setTextViewText(R.id.kelime_meaning, "Kaydettiğin kelimeler burada görünür")
    }

    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      views.setOnClickPendingIntent(R.id.kelime_root, PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE))
    }
    ids.forEach { manager.updateAppWidget(it, views) }
  }
}
