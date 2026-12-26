package com.kelimeokur.widget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class WidgetModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KelimeWidget")

    Function("pin") {
      val context = requireNotNull(appContext.reactContext)
      val manager = AppWidgetManager.getInstance(context)
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager.isRequestPinAppWidgetSupported &&
        manager.requestPinAppWidget(ComponentName(context, WordWidget::class.java), null, null)
    }

    Function("update") { json: String ->
      val context = requireNotNull(appContext.reactContext)
      context.getSharedPreferences("kelime_widget", Context.MODE_PRIVATE).edit().putString("data", json).apply()
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, WordWidget::class.java))
      if (ids.isNotEmpty()) WordWidget().onUpdate(context, manager, ids)
    }
  }
}
