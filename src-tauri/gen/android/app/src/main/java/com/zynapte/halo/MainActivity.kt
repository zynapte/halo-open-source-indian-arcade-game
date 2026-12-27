package com.zynapte.halo

import android.content.Context
import android.graphics.Color
import android.net.wifi.WifiManager
import android.os.Bundle
import android.view.View
import android.webkit.WebView
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.google.android.gms.games.PlayGamesSdk

class MainActivity : TauriActivity() {
  // Android drops mDNS multicast packets unless a lock is held; local multiplayer discovery needs them.
  private var multicastLock: WifiManager.MulticastLock? = null
  private var ads: AdBridge? = null
  private var notify: NotifyBridge? = null
  private var lan: LanBridge? = null

  private val localNetworkPermission =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { lan?.onPermissionResult(it) }

  // Android 13+ notification permission prompt; the answer goes back to the page.
  private val notificationPermission =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { notify?.onPermissionResult(it) }

  override fun onCreate(savedInstanceState: Bundle?) {
    // Dark bars with light icons: the app is dark-first, so network/time/battery must be drawn light.
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
    )
    super.onCreate(savedInstanceState)
    PlayGamesSdk.initialize(this)
    keepContentInsideSystemBars()
    acquireMulticastLock()
    enterImmersiveMode()
  }

  /** Hand the web layer a rewarded-ad bridge (window.HaloAds); consent runs first, then the SDK starts. */
  override fun onWebViewCreate(webView: WebView) {
    // Google sign-in for the online leaderboards and coin sync; the page only shows it when this reports a provider.
    webView.addJavascriptInterface(AuthBridge(this, webView), "HaloAuth")
    // Google Play Games services v2 (frictionless sign-in, player profile, leaderboards, achievements).
    webView.addJavascriptInterface(PlayGamesBridge(this, webView), "HaloPlayGames")
    // Usage analytics and crash reports (quiet no-op without google-services.json), and notifications.
    webView.addJavascriptInterface(FirebaseBridge(this, webView), "HaloFirebase")
    val alerts = NotifyBridge(this, webView) {
      notificationPermission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
    }
    notify = alerts
    webView.addJavascriptInterface(alerts, "HaloNotify")
    val network = LanBridge(this, webView) { localNetworkPermission.launch(LanBridge.PERMISSION) }
    lan = network
    webView.addJavascriptInterface(network, "HaloLan")
    // Built without HALO_ADMOB=true: no bridge, no consent form, no SDK start; the page offers no ads.
    if (!BuildConfig.ADMOB_ENABLED) return
    val bridge = AdBridge(this, webView)
    ads = bridge
    webView.addJavascriptInterface(bridge, "HaloAds")
    bridge.start()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) enterImmersiveMode()
  }

  /**
   * Full screen: hide the status and navigation bars (a swipe from the edge shows them briefly).
   * Edge-to-edge and the notch area are set up by enableEdgeToEdge() and the theme. Only the cutout keeps padding, via the insets listener.
   */
  private fun enterImmersiveMode() {
    WindowInsetsControllerCompat(window, window.decorView).apply {
      systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
      hide(WindowInsetsCompat.Type.systemBars())
    }
  }

  override fun onDestroy() {
    multicastLock?.takeIf { it.isHeld }?.release()
    super.onDestroy()
  }

  private fun acquireMulticastLock() {
    val wifi = applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager ?: return
    multicastLock = wifi.createMulticastLock("halo-p2p").apply {
      setReferenceCounted(false)
      acquire()
    }
  }

  /**
   * Android WebView does not reliably report env(safe-area-inset-*), so pad the content root by the
   * real system-bar and cutout insets. The web content then never sits under the status or gesture bars.
   */
  private fun keepContentInsideSystemBars() {
    val content = findViewById<View>(android.R.id.content)
    content.setBackgroundColor(Color.parseColor("#0B0B12"))
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val bars = insets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      )
      view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
      WindowInsetsCompat.CONSUMED
    }
  }
}
