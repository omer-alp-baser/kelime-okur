package com.kelimeokur.downloader

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class DownloaderModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext)
  private val manager: DownloadManager
    get() = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager

  private fun file(path: String) = File(context.getExternalFilesDir(null), path)

  override fun definition() = ModuleDefinition {
    Name("KelimeDownloader")

    Function("enqueue") { url: String, path: String, title: String, description: String ->
      file(path).parentFile?.mkdirs()
      file(path).delete()
      val request = DownloadManager.Request(Uri.parse(url))
        .setTitle(title)
        .setDescription(description)
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
        .setDestinationInExternalFilesDir(context, null, path)
      manager.enqueue(request).toDouble()
    }

    // Bildirimden iptal edilen indirmeler listede yer almaz
    Function("query") { ids: List<Double> ->
      val rows = mutableListOf<Map<String, Any>>()
      if (ids.isNotEmpty()) {
        manager.query(DownloadManager.Query().setFilterById(*ids.map { it.toLong() }.toLongArray()))?.use { c ->
          while (c.moveToNext()) {
            val status = when (c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))) {
              DownloadManager.STATUS_SUCCESSFUL -> "ok"
              DownloadManager.STATUS_FAILED -> "failed"
              DownloadManager.STATUS_RUNNING -> "running"
              DownloadManager.STATUS_PAUSED -> "paused"
              else -> "pending"
            }
            val bytes = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
            rows.add(mapOf("status" to status, "bytes" to bytes.toDouble()))
          }
        }
      }
      rows
    }

    Function("remove") { ids: List<Double> ->
      if (ids.isNotEmpty()) manager.remove(*ids.map { it.toLong() }.toLongArray())
    }

    Function("uri") { path: String -> Uri.fromFile(file(path)).toString() }

    Function("deleteDir") { path: String -> file(path).deleteRecursively() }
  }
}
