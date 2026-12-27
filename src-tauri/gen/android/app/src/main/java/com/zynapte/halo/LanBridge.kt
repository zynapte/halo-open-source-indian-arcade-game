package com.zynapte.halo

import android.app.Activity
import android.content.pm.PackageManager
import android.os.Build
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat

/**
 * Local network access for nearby play (window.HaloLan). Android 17 blocks every connection to the Wi-Fi or
 * hotspot until the player allows it; older versions need no prompt.
 */
class LanBridge(
  private val activity: Activity,
  private val webView: WebView,
  private val askPermission: () -> Unit,
) {
  @JavascriptInterface
  fun granted(): Boolean =
    Build.VERSION.SDK_INT < 37 ||
      ContextCompat.checkSelfPermission(activity, PERMISSION) == PackageManager.PERMISSION_GRANTED

  /** The answer comes back through `window.__haloLan.permission(bool)`. */
  @JavascriptInterface
  fun requestPermission() {
    if (granted()) return onPermissionResult(true)
    activity.runOnUiThread { askPermission() }
  }

  fun onPermissionResult(granted: Boolean) {
    webView.post {
      webView.evaluateJavascript("window.__haloLan&&window.__haloLan.permission($granted)", null)
    }
  }

  companion object {
    const val PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK"
  }
}
