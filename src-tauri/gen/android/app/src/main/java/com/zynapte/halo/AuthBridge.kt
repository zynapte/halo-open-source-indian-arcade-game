package com.zynapte.halo

import android.app.Activity
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.core.content.ContextCompat
import androidx.credentials.CredentialManager
import androidx.credentials.CredentialManagerCallback
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.GetCredentialResponse
import androidx.credentials.exceptions.GetCredentialException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import org.json.JSONObject

/**
 * Google sign-in for the web layer, through Android's own account picker (the web view cannot do this itself).
 * The page calls `window.HaloAuth.signIn("google", id)` and gets the Google ID token back through
 * `window.__haloAuth.done(id, json)`; Firebase turns that token into an account.
 *
 * Needs `HALO_GOOGLE_WEB_CLIENT_ID` (the Firebase project's *web* OAuth client ID) at build time.
 */
class AuthBridge(private val activity: Activity, private val webView: WebView) {
  private val clientId: String get() = activity.getString(R.string.google_web_client_id)

  @JavascriptInterface
  fun providers(): String = if (clientId.isBlank()) "[]" else "[\"google\"]"

  @JavascriptInterface
  fun signIn(provider: String, requestId: String) {
    activity.runOnUiThread {
      if (provider != "google" || clientId.isBlank()) return@runOnUiThread finish(requestId, error("unavailable"))
      val option = GetGoogleIdOption.Builder()
        .setFilterByAuthorizedAccounts(false)
        .setServerClientId(clientId)
        .build()
      val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
      CredentialManager.create(activity).getCredentialAsync(
        activity,
        request,
        null,
        ContextCompat.getMainExecutor(activity),
        object : CredentialManagerCallback<GetCredentialResponse, GetCredentialException> {
          override fun onResult(result: GetCredentialResponse) = finish(requestId, token(result))
          override fun onError(e: GetCredentialException) = finish(requestId, error(e.type))
        },
      )
    }
  }

  private fun token(result: GetCredentialResponse): String {
    val credential = result.credential
    if (credential !is CustomCredential ||
      credential.type != GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
    ) return error("unsupported")
    val google = GoogleIdTokenCredential.createFrom(credential.data)
    return JSONObject().put("idToken", google.idToken).toString()
  }

  private fun error(reason: String): String = JSONObject().put("error", reason).toString()

  private fun finish(requestId: String, json: String) {
    val js = "window.__haloAuth&&window.__haloAuth.done(${JSONObject.quote(requestId)},${JSONObject.quote(json)})"
    webView.post { webView.evaluateJavascript(js, null) }
  }
}
