package com.kelimeokur.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KelimeWidget")

    Function("update") { json: String ->
      val context = requireNotNull(appContext.reactContext)
      context.getSharedPreferences("kelime_widget", Context.MODE_PRIVATE).edit().putString("data", json).apply()
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, WordWidget::class.java))
      if (ids.isNotEmpty()) WordWidget().onUpdate(context, manager, ids)
    }
  }
}
