package com.kelimeokur.textpos

import android.view.View
import android.widget.TextView
import com.facebook.react.uimanager.RootView
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Parmağın altındaki harfin metindeki sırasını bulur (basılı tutup sürükleyerek çizmek için)
class TextPosModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("KelimeTextPos")

    // x, y: dokunmanın React kök görünümüne göre konumu (dp). Bulunamazsa -1 döner.
    AsyncFunction("offsetAt") { tag: Int, x: Double, y: Double ->
      val view = appContext.findView<View>(tag) as? TextView
      val layout = view?.layout
      if (view == null || layout == null) return@AsyncFunction -1
      var parent = view.parent
      while (parent != null && parent !is RootView) parent = parent.parent
      val origin = IntArray(2)
      (parent as? View)?.getLocationInWindow(origin)
      val own = IntArray(2)
      view.getLocationInWindow(own)
      val density = view.resources.displayMetrics.density
      val localX = (x * density).toFloat() + origin[0] - own[0] - view.totalPaddingLeft
      val localY = (y * density).toFloat() + origin[1] - own[1] - view.totalPaddingTop
      val line = layout.getLineForVertical(localY.toInt())
      layout.getOffsetForHorizontal(line, localX)
    }.runOnQueue(Queues.MAIN)
  }
}
