package com.zynapte.halo

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/**
 * Firebase Cloud Messaging. While the app is in the background Firebase shows notification messages by itself;
 * this shows them when the app is open, and handles data-only messages that carry a title and body.
 */
class HaloMessagingService : FirebaseMessagingService() {
  override fun onMessageReceived(message: RemoteMessage) {
    val title = message.notification?.title ?: message.data["title"] ?: return
    val body = message.notification?.body ?: message.data["body"] ?: return
    Notifier.show(this, PUSH_ID, title, body)
  }

  private companion object {
    const val PUSH_ID = 4242
  }
}
