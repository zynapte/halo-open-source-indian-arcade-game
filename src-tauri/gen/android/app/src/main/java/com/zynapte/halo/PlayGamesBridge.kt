package com.zynapte.halo

import android.app.Activity
import android.webkit.JavascriptInterface
import android.webkit.WebView
import com.google.android.gms.games.PlayGames
import com.google.android.gms.games.Player
import org.json.JSONObject

/**
 * Google Play Games services v2 bridge for the web layer (window.HaloPlayGames).
 * Supports zero-click sign-in, player profile retrieval, leaderboards, and achievements.
 */
class PlayGamesBridge(private val activity: Activity, private val webView: WebView) {

  @JavascriptInterface
  fun isAvailable(): Boolean = true

  /** Check if the player is currently authenticated with Play Games. */
  @JavascriptInterface
  fun checkAuthenticated(requestId: String) {
    try {
      PlayGames.getGamesSignInClient(activity)
        .isAuthenticated
        .addOnCompleteListener { task ->
          val authenticated = task.isSuccessful && (task.result?.isAuthenticated == true)
          val json = JSONObject().put("authenticated", authenticated).toString()
          finish(requestId, json)
        }
    } catch (e: Throwable) {
      finish(requestId, errorJson(e.localizedMessage ?: "Failed to check authentication"))
    }
  }

  /** Explicitly trigger sign-in if automatic zero-click sign-in didn't complete. */
  @JavascriptInterface
  fun signIn(requestId: String) {
    activity.runOnUiThread {
      try {
        PlayGames.getGamesSignInClient(activity)
          .signIn()
          .addOnCompleteListener { task ->
            val authenticated = task.isSuccessful && (task.result?.isAuthenticated == true)
            if (authenticated) {
              fetchPlayer(requestId)
            } else {
              val err = task.exception?.localizedMessage ?: "Sign-in was canceled or failed"
              finish(requestId, errorJson(err))
            }
          }
      } catch (e: Throwable) {
        finish(requestId, errorJson(e.localizedMessage ?: "Sign-in exception"))
      }
    }
  }

  /** Retrieve the current authenticated player's info (id, name, avatar). */
  @JavascriptInterface
  fun getCurrentPlayer(requestId: String) {
    fetchPlayer(requestId)
  }

  private fun fetchPlayer(requestId: String) {
    try {
      PlayGames.getPlayersClient(activity)
        .currentPlayer
        .addOnCompleteListener { task ->
          if (task.isSuccessful && task.result != null) {
            val p: Player = task.result
            val json = JSONObject()
              .put("playerId", p.playerId)
              .put("displayName", p.displayName)
              .put("title", p.title ?: "")
              .put("iconImageUri", p.iconImageUri?.toString() ?: "")
              .put("hiResImageUri", p.hiResImageUri?.toString() ?: "")
              .toString()
            finish(requestId, json)
          } else {
            val err = task.exception?.localizedMessage ?: "Player unavailable"
            finish(requestId, errorJson(err))
          }
        }
    } catch (e: Throwable) {
      finish(requestId, errorJson(e.localizedMessage ?: "Error loading player profile"))
    }
  }

  /** Request server auth code to exchange or verify on a game backend or Firebase. */
  @JavascriptInterface
  fun requestServerSideAccess(serverClientId: String, forceRefreshToken: Boolean, requestId: String) {
    activity.runOnUiThread {
      try {
        PlayGames.getGamesSignInClient(activity)
          .requestServerSideAccess(serverClientId, forceRefreshToken)
          .addOnCompleteListener { task ->
            if (task.isSuccessful && task.result != null) {
              val authCode = task.result
              val json = JSONObject().put("serverAuthCode", authCode).toString()
              finish(requestId, json)
            } else {
              val err = task.exception?.localizedMessage ?: "Failed to retrieve server auth code"
              finish(requestId, errorJson(err))
            }
          }
      } catch (e: Throwable) {
        finish(requestId, errorJson(e.localizedMessage ?: "Exception requesting server access"))
      }
    }
  }

  /** Open the standard Google Play Games Leaderboards overlay. */
  @JavascriptInterface
  fun showLeaderboards(leaderboardId: String) {
    activity.runOnUiThread {
      try {
        val client = PlayGames.getLeaderboardsClient(activity)
        val task = if (leaderboardId.isBlank()) {
          client.allLeaderboardsIntent
        } else {
          client.getLeaderboardIntent(leaderboardId)
        }
        task.addOnSuccessListener { intent ->
          @Suppress("DEPRECATION")
          activity.startActivityForResult(intent, RC_LEADERBOARDS)
        }
      } catch (_: Throwable) {}
    }
  }

  /** Submit a score to the specified Play Games leaderboard ID. */
  @JavascriptInterface
  fun submitScore(leaderboardId: String, score: Long) {
    if (leaderboardId.isBlank()) return
    try {
      PlayGames.getLeaderboardsClient(activity).submitScore(leaderboardId, score)
    } catch (_: Throwable) {}
  }

  /** Open the standard Google Play Games Achievements overlay. */
  @JavascriptInterface
  fun showAchievements() {
    activity.runOnUiThread {
      try {
        PlayGames.getAchievementsClient(activity)
          .achievementsIntent
          .addOnSuccessListener { intent ->
            @Suppress("DEPRECATION")
            activity.startActivityForResult(intent, RC_ACHIEVEMENTS)
          }
      } catch (_: Throwable) {}
    }
  }

  /** Unlock an achievement by ID. */
  @JavascriptInterface
  fun unlockAchievement(achievementId: String) {
    if (achievementId.isBlank()) return
    try {
      PlayGames.getAchievementsClient(activity).unlock(achievementId)
    } catch (_: Throwable) {}
  }

  /** Increment an incremental achievement. */
  @JavascriptInterface
  fun incrementAchievement(achievementId: String, steps: Int) {
    if (achievementId.isBlank() || steps <= 0) return
    try {
      PlayGames.getAchievementsClient(activity).increment(achievementId, steps)
    } catch (_: Throwable) {}
  }

  private fun errorJson(reason: String): String = JSONObject().put("error", reason).toString()

  private fun finish(requestId: String, json: String) {
    val js = "window.__haloPlayGames&&window.__haloPlayGames.done(${JSONObject.quote(requestId)},${JSONObject.quote(json)})"
    webView.post { webView.evaluateJavascript(js, null) }
  }

  companion object {
    private const val RC_LEADERBOARDS = 9002
    private const val RC_ACHIEVEMENTS = 9003
  }
}
