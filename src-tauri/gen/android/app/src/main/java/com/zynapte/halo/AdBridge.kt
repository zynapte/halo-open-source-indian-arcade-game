package com.zynapte.halo

import android.app.Activity
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import com.google.firebase.FirebaseApp
import com.google.firebase.analytics.FirebaseAnalytics
import org.json.JSONObject
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Rewarded ads for the web layer. The page calls `window.HaloAds.show(id)` only after the player taps
 * "watch an ad"; the result comes back through `window.__haloAds.done(id, earned, error)`.
 *
 * Order matters for policy: ask for consent (UMP) first, and only start the Mobile Ads SDK once
 * `canRequestAds()` is true.
 */
class AdBridge(private val activity: Activity, private val webView: WebView) {
  private val main = Handler(Looper.getMainLooper())
  private val started = AtomicBoolean(false)
  private var rewarded: RewardedAd? = null
  private var loading = false

  /** Collect consent where required, then initialise the SDK and preload the first ad. */
  fun start() {
    val consent = UserMessagingPlatform.getConsentInformation(activity)
    val params = ConsentRequestParameters.Builder().build()
    consent.requestConsentInfoUpdate(
      activity,
      params,
      {
        UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity) { initIfAllowed(consent) }
      },
      { initIfAllowed(consent) },
    )
    // Consent from an earlier session may already allow ads.
    initIfAllowed(consent)
  }

  private fun initIfAllowed(consent: ConsentInformation) {
    if (!consent.canRequestAds() || !started.compareAndSet(false, true)) return
    MobileAds.initialize(activity) { load() }
  }

  private fun load() {
    if (loading || rewarded != null) return
    loading = true
    val unit = activity.getString(R.string.admob_rewarded_unit_id)
    RewardedAd.load(
      activity,
      unit,
      AdRequest.Builder().build(),
      object : RewardedAdLoadCallback() {
        override fun onAdLoaded(ad: RewardedAd) {
          rewarded = ad
          loading = false
        }

        override fun onAdFailedToLoad(error: LoadAdError) {
          rewarded = null
          loading = false
          logFailure("load_failed")
          main.postDelayed({ load() }, RETRY_MS)
        }
      },
    )
  }

  @JavascriptInterface
  fun isReady(): Boolean = rewarded != null

  @JavascriptInterface
  fun show(requestId: String) {
    activity.runOnUiThread {
      val ad = rewarded
      val reqBundle = Bundle().apply { putString("placement", "bonus_life") }
      logAnalytics("rewarded_ad_requested", reqBundle)

      if (ad == null) {
        finish(requestId, false, "not-ready")
        logFailure("not_ready")
        load()
        return@runOnUiThread
      }
      var earned = false
      ad.fullScreenContentCallback = object : FullScreenContentCallback() {
        override fun onAdDismissedFullScreenContent() {
          rewarded = null
          finish(requestId, earned, null)
          load()
        }

        override fun onAdFailedToShowFullScreenContent(error: AdError) {
          rewarded = null
          logFailure("show_failed")
          finish(requestId, false, error.message)
          load()
        }
      }
      ad.show(activity) {
        earned = true
        val params = Bundle().apply {
          putString("placement", "bonus_life")
          putString("reward_type", "life")
        }
        logAnalytics("rewarded_ad_earned", params)
      }
    }
  }

  private fun logFailure(category: String) {
    val params = Bundle().apply {
      putString("error_category", category)
      putString("placement", "bonus_life")
    }
    logAnalytics("rewarded_ad_failed", params)
  }

  private fun logAnalytics(event: String, params: Bundle) {
    try {
      if (FirebaseApp.getApps(activity).isNotEmpty()) {
        FirebaseAnalytics.getInstance(activity).logEvent(event, params)
      }
    } catch (_: Throwable) {
      // Quiet no-op if Firebase is uninitialized or absent.
    }
  }

  private fun finish(requestId: String, earned: Boolean, error: String?) {
    val js = "window.__haloAds&&window.__haloAds.done(" +
      "${JSONObject.quote(requestId)},$earned,${JSONObject.quote(error ?: "")})"
    webView.post { webView.evaluateJavascript(js, null) }
  }

  private companion object {
    const val RETRY_MS = 30_000L
  }
}
