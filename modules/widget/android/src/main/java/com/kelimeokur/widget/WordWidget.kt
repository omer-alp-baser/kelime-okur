package com.kelimeokur.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

private const val SPEAK = "com.kelimeokur.widget.SPEAK"
private const val NEXT = "com.kelimeokur.widget.NEXT"

// Günün kelimesi, okuma serisi ve günlük hedef
class WordWidget : AppWidgetProvider() {
  private fun prefs(context: Context) = context.getSharedPreferences("kelime_widget", Context.MODE_PRIVATE)
  private fun data(context: Context) = JSONObject(prefs(context).getString("data", "{}") ?: "{}")

  // Gösterilen kelime: her gün bir sonraki; ok düğmesiyle ileri gidilir
  private fun current(context: Context, data: JSONObject): JSONObject? {
    val words = data.optJSONArray("words") ?: return null
    if (words.length() == 0) return null
    val day = Calendar.getInstance().get(Calendar.DAY_OF_YEAR)
    return words.getJSONObject((day + prefs(context).getInt("offset", 0)) % words.length())
  }

  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      NEXT -> {
        prefs(context).edit().putInt("offset", (prefs(context).getInt("offset", 0) + 1) % 100000).apply()
        val manager = AppWidgetManager.getInstance(context)
        onUpdate(context, manager, manager.getAppWidgetIds(ComponentName(context, WordWidget::class.java)))
      }
      SPEAK -> speak(context.applicationContext)
      else -> super.onReceive(context, intent)
    }
  }

  private fun speak(context: Context) {
    val item = current(context, data(context)) ?: return
    val pending = goAsync()
    var tts: TextToSpeech? = null
    var done = false
    val finish = Runnable {
      if (!done) {
        done = true
        tts?.shutdown()
        pending.finish()
      }
    }
    val main = Handler(Looper.getMainLooper())
    main.postDelayed(finish, 8000)
    tts = TextToSpeech(context) { status ->
      main.post {
        val engine = tts
        if (status != TextToSpeech.SUCCESS || engine == null) {
          finish.run()
        } else {
          engine.language = Locale(item.optString("lang", "en"))
          engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(id: String?) {}
            override fun onDone(id: String?) { main.post(finish) }
            @Deprecated("eski arayüz")
            override fun onError(id: String?) { main.post(finish) }
          })
          engine.speak(item.optString("say"), TextToSpeech.QUEUE_FLUSH, null, "kelime")
        }
      }
    }
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) {
    onUpdate(context, manager, intArrayOf(id))
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    ids.forEach { manager.updateAppWidget(it, render(context, manager.getAppWidgetOptions(it))) }
  }

  private fun render(context: Context, options: Bundle): RemoteViews {
    val data = data(context)
    val views = RemoteViews(context.packageName, R.layout.kelime_widget)

    // Seri, son çalışılan gün bugün ya da dünse sürüyordur
    val format = SimpleDateFormat("yyyy-MM-dd", Locale.US)
    val today = Calendar.getInstance()
    val yesterday = (today.clone() as Calendar).apply { add(Calendar.DATE, -1) }
    val last = data.optString("date")
    val alive = last == format.format(today.time) || last == format.format(yesterday.time)
    val streak = if (alive) data.optInt("streak") else 0
    views.setTextViewText(R.id.kelime_streak, if (streak > 0) "$streak gün üst üste" else "Bugün okumaya başla")

    // Kısa widget'ta önce örnek cümle, sonra ilerleme çubuğu gizlenir
    val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 200)
    val item = current(context, data)
    val sentence = item?.optString("sentence").orEmpty()
    val badge = item?.optString("badge").orEmpty()
    views.setTextViewText(R.id.kelime_word, item?.optString("word") ?: "Kelime Okur")
    views.setTextViewText(R.id.kelime_meaning, item?.optString("meaning") ?: "Kaydettiğin kelimeler burada görünür")
    views.setTextViewText(R.id.kelime_badge, badge)
    views.setViewVisibility(R.id.kelime_badge, if (badge.isEmpty()) View.GONE else View.VISIBLE)
    views.setTextViewText(R.id.kelime_sentence, sentence)
    views.setViewVisibility(R.id.kelime_sentence, if (sentence.isEmpty() || height < 170) View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.kelime_goal, if (height < 130) View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.kelime_speak, if (item == null) View.GONE else View.VISIBLE)
    views.setViewVisibility(R.id.kelime_next, if (item == null) View.INVISIBLE else View.VISIBLE)

    val goal = data.optInt("goal", 10).coerceAtLeast(1)
    val minutes = if (data.optString("today") == format.format(today.time)) data.optInt("minutes") else 0
    views.setProgressBar(R.id.kelime_progress, goal, minutes.coerceAtMost(goal), false)
    views.setTextViewText(R.id.kelime_minutes, "Bugün $minutes / $goal dk")

    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      views.setOnClickPendingIntent(R.id.kelime_root, PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE))
    }
    views.setOnClickPendingIntent(R.id.kelime_speak, action(context, SPEAK))
    views.setOnClickPendingIntent(R.id.kelime_next, action(context, NEXT))
    return views
  }

  private fun action(context: Context, name: String) = PendingIntent.getBroadcast(
    context, 0, Intent(context, WordWidget::class.java).setAction(name),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )
}
