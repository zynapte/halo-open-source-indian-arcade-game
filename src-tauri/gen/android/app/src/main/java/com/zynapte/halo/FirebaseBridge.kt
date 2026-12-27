package com.zynapte.halo

import android.app.Activity
import android.os.Bundle
import android.webkit.WebView
import android.webkit.JavascriptInterface
import com.google.firebase.FirebaseApp
import com.google.firebase.analytics.FirebaseAnalytics
import com.google.firebase.crashlytics.FirebaseCrashlytics
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.FirebaseRemoteConfigSettings
import org.json.JSONObject

/**
 * Usage analytics and crash reports for the web layer (window.HaloFirebase). Everything is a quiet no-op when the
 * build has no google-services.json, so an app without a Firebase project runs exactly as before.
 */
class FirebaseBridge(private val activity: Activity, private val webView: WebView) {
  private val ready: Boolean = try {
    FirebaseApp.getApps(activity).isNotEmpty()
  } catch (_: Exception) {
    false
  }

  @JavascriptInterface
  fun available(): Boolean = ready

  /** Run a Firebase call; never let a failure reach the web page, where it would throw into the app's start-up. */
  private inline fun safely(block: () -> Unit) {
    if (!ready) return
    try {
      block()
    } catch (_: Throwable) {
      // Firebase not fully available (for example a part that failed to start): ignore.
    }
  }

  @JavascriptInterface
  fun logEvent(name: String, paramsJson: String) = safely {
    FirebaseAnalytics.getInstance(activity).logEvent(name, toBundle(paramsJson))
  }

  @JavascriptInterface
  fun setUserId(id: String) = safely {
    val value = id.ifBlank { null }
    FirebaseAnalytics.getInstance(activity).setUserId(value)
    FirebaseCrashlytics.getInstance().setUserId(value ?: "")
  }

  @JavascriptInterface
  fun setUserProperty(name: String, value: String) = safely {
    FirebaseAnalytics.getInstance(activity).setUserProperty(name, value)
  }

  /** The player's "usage data and crash reports" switch. */
  @JavascriptInterface
  fun setCollectionEnabled(on: Boolean) = safely {
    FirebaseAnalytics.getInstance(activity).setAnalyticsCollectionEnabled(on)
    try {
      FirebaseCrashlytics.getInstance().setCrashlyticsCollectionEnabled(on)
    } catch (_: Throwable) {
      // Crashlytics is optional.
    }
  }

  /** A JavaScript error, so web-layer crashes show up in Crashlytics next to native ones. */
  @JavascriptInterface
  fun recordError(message: String, stack: String) = safely {
    val crash = FirebaseCrashlytics.getInstance()
    crash.log(stack.take(MAX_STACK))
    crash.recordException(Exception(message.take(MAX_MESSAGE)))
  }

  private fun toBundle(json: String): Bundle {
    val bundle = Bundle()
    val obj = try {
      JSONObject(json)
    } catch (_: Exception) {
      return bundle
    }
    for (key in obj.keys()) {
      when (val value = obj.get(key)) {
        is Int -> bundle.putLong(key, value.toLong())
        is Long -> bundle.putLong(key, value)
        is Double -> bundle.putDouble(key, value)
        is Boolean -> bundle.putString(key, value.toString())
        else -> bundle.putString(key, value.toString().take(MAX_PARAM))
      }
    }
    return bundle
  }

  /**
   * Remote switches (Firebase Remote Config): `login_enabled` and `leaderboard_enabled`, both on unless the console
   * says otherwise. `flags()` answers at once from what was fetched last time; `refreshFlags` fetches (at most hourly)
   * and then calls `window.__haloFlags.done(json)`.
   */
  @JavascriptInterface
  fun flags(): String = try {
    if (!ready) DEFAULT_FLAGS else flagsJson(remoteConfig())
  } catch (_: Throwable) {
    DEFAULT_FLAGS
  }

  @JavascriptInterface
  fun refreshFlags() = safely {
    val config = remoteConfig()
    config.fetchAndActivate().addOnCompleteListener {
      val json = try { flagsJson(config) } catch (_: Throwable) { DEFAULT_FLAGS }
      webView.post { webView.evaluateJavascript("window.__haloFlags&&window.__haloFlags.done('$json')", null) }
    }
  }

  private fun remoteConfig(): FirebaseRemoteConfig {
    val config = FirebaseRemoteConfig.getInstance()
    config.setConfigSettingsAsync(
      FirebaseRemoteConfigSettings.Builder().setMinimumFetchIntervalInSeconds(FLAGS_REFRESH_SECONDS).build(),
    )
    config.setDefaultsAsync(
      mapOf(
        "login_enabled" to true,
        "leaderboard_enabled" to true,
        "games_order_enabled" to false,
        "games_order" to "",
      ),
    )
    return config
  }

  private fun flagsJson(config: FirebaseRemoteConfig): String =
    JSONObject()
      .put("login_enabled", config.getBoolean("login_enabled"))
      .put("leaderboard_enabled", config.getBoolean("leaderboard_enabled"))
      .put("games_order_enabled", config.getBoolean("games_order_enabled"))
      // Game ids only (letters, digits, hyphens, commas): the value goes into a script string.
      .put("games_order", config.getString("games_order").replace(Regex("[^A-Za-z0-9,-]"), ""))
      .toString()

  private companion object {
    const val DEFAULT_FLAGS =
      """{"login_enabled":true,"leaderboard_enabled":true,"games_order_enabled":false,"games_order":""}"""
    const val FLAGS_REFRESH_SECONDS = 3600L
    const val MAX_PARAM = 100
    const val MAX_MESSAGE = 300
    const val MAX_STACK = 1500
  }
}
