// Sign in with Apple for the web layer, through iOS's own sign-in sheet (the web view cannot do this itself).
// It mirrors the Android AuthBridge. The page calls
//   window.HaloAuth.signIn("apple", "<request id>")
// and gets the answer through window.__haloAuth.done(id, json), where json is
//   {"idToken": "...", "rawNonce": "...", "authorizationCode": "..."}  or  {"error": "..."}.
// Rust calls `halo_install_apple_auth` once the web view exists (src-tauri/src/lib.rs); Firebase turns the Apple ID
// token plus the raw nonce into an account (app/src/cloud/auth.svelte.ts). Setup: scripts/publish/apple-login.example.yml.

import AuthenticationServices
import CryptoKit
import WebKit

final class AppleAuthBridge: NSObject, WKScriptMessageHandler,
  ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding
{
  private weak var webView: WKWebView?
  private var requestId = ""
  private var rawNonce = ""

  /// Kept alive for the life of the app: the web view only holds the message handler weakly enough to drop it.
  private static var shared: AppleAuthBridge?

  init(webView: WKWebView) {
    self.webView = webView
  }

  /// Adds `window.HaloAuth` (for this page and every later one) and listens for its sign-in requests.
  static func install(on webView: WKWebView) {
    guard shared == nil else { return }
    let bridge = AppleAuthBridge(webView: webView)
    shared = bridge
    // Keep the web view's own swipe navigation off: the page reads the edge swipe and runs its own back
    // (app/src/state/edge-back.ts). The native gesture could also go "forward" into a finished game.
    webView.allowsBackForwardNavigationGestures = false
    let script = """
      window.HaloAuth = {
        providers: function () { return '["apple"]'; },
        signIn: function (provider, id) {
          window.webkit.messageHandlers.HaloAuth.postMessage({ provider: provider, id: id });
        }
      };
      """
    let controller = webView.configuration.userContentController
    controller.add(bridge, name: "HaloAuth")
    controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    webView.evaluateJavaScript(script)
  }

  func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
    guard let body = message.body as? [String: Any],
      body["provider"] as? String == "apple",
      let id = body["id"] as? String
    else { return }
    requestId = id
    rawNonce = Self.randomNonce()
    let request = ASAuthorizationAppleIDProvider().createRequest()
    request.requestedScopes = [.fullName, .email]
    request.nonce = Self.sha256(rawNonce)  // Firebase checks the raw nonce against this hash
    let controller = ASAuthorizationController(authorizationRequests: [request])
    controller.delegate = self
    controller.presentationContextProvider = self
    controller.performRequests()
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization auth: ASAuthorization) {
    guard let credential = auth.credential as? ASAuthorizationAppleIDCredential,
      let data = credential.identityToken, let token = String(data: data, encoding: .utf8)
    else { return finish(["error": "no-token"]) }
    // The one-time authorization code lets the app revoke Apple's token when the account is deleted.
    let code = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
    finish(["idToken": token, "rawNonce": rawNonce, "authorizationCode": code])
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
    let code = (error as NSError).code
    finish(["error": code == ASAuthorizationError.canceled.rawValue ? "canceled" : "apple-\(code)"])
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    webView?.window ?? ASPresentationAnchor()
  }

  private func finish(_ payload: [String: String]) {
    guard let json = try? JSONSerialization.data(withJSONObject: payload),
      let text = String(data: json, encoding: .utf8),
      let quoted = try? JSONSerialization.data(withJSONObject: [text]),
      let array = String(data: quoted, encoding: .utf8)
    else { return }
    let arg = String(array.dropFirst().dropLast())  // the JSON string literal
    let js = "window.__haloAuth&&window.__haloAuth.done(\"\(requestId)\",\(arg))"
    DispatchQueue.main.async { self.webView?.evaluateJavaScript(js) }
  }

  private static func randomNonce(length: Int = 32) -> String {
    let chars = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
    return String((0..<length).map { _ in chars.randomElement()! })
  }

  private static func sha256(_ input: String) -> String {
    SHA256.hash(data: Data(input.utf8)).map { String(format: "%02x", $0) }.joined()
  }
}

/// Called from Rust with the WKWebView pointer (`with_webview`), on the main thread.
@_cdecl("halo_install_apple_auth")
public func haloInstallAppleAuth(_ pointer: UnsafeMutableRawPointer) {
  let webView = Unmanaged<WKWebView>.fromOpaque(pointer).takeUnretainedValue()
  AppleAuthBridge.install(on: webView)
}
