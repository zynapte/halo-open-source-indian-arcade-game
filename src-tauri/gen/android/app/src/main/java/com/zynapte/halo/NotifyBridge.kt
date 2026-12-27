package com.zynapte.halo

import android.Manifest
import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging

/**
 * Notifications for the web layer (window.HaloNotify): ask permission, schedule or cancel the "a life is back"
 * alert, and join or leave the push topic. Local alerts need no Firebase; push needs google-services.json.
 */
class NotifyBridge(
  private val activity: Activity,
  private val webView: WebView,
  private val askPermission: () -> Unit,
) {
  @JavascriptInterface
  fun granted(): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
      ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS) ==
      PackageManager.PERMISSION_GRANTED

  /** Android 13+ asks the player; the answer comes back through `window.__haloNotify.permission(bool)`. */
  @JavascriptInterface
  fun requestPermission() {
    if (granted()) return reply(true)
    activity.runOnUiThread { askPermission() }
  }

  fun onPermissionResult(granted: Boolean) = reply(granted)

  @JavascriptInterface
  fun schedule(id: Int, atMs: Long, title: String, body: String) {
    val alarms = activity.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    // An inexact alarm (a few minutes either way) needs no special permission.
    alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMs, pending(id, title, body))
  }

  @JavascriptInterface
  fun cancel(id: Int) {
    val alarms = activity.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    alarms.cancel(pending(id, "", ""))
  }

  @JavascriptInterface
  fun subscribeTopic(topic: String, on: Boolean) {
    try {
      if (FirebaseApp.getApps(activity).isEmpty()) return
      val messaging = FirebaseMessaging.getInstance()
      if (on) messaging.subscribeToTopic(topic) else messaging.unsubscribeFromTopic(topic)
    } catch (_: Throwable) {
      // Messaging unavailable: ignore, never throw into the web page.
    }
  }

  private fun pending(id: Int, title: String, body: String): PendingIntent {
    val intent = Intent(activity, LifeAlarmReceiver::class.java)
      .putExtra(LifeAlarmReceiver.EXTRA_ID, id)
      .putExtra(LifeAlarmReceiver.EXTRA_TITLE, title)
      .putExtra(LifeAlarmReceiver.EXTRA_BODY, body)
    return PendingIntent.getBroadcast(
      activity, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }

  private fun reply(granted: Boolean) {
    webView.post {
      webView.evaluateJavascript("window.__haloNotify&&window.__haloNotify.permission($granted)", null)
    }
  }
}
