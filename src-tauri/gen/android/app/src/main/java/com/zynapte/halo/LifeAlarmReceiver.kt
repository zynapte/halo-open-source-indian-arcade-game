package com.zynapte.halo

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Fires at the time the app scheduled (for example when a life is back) and shows its notification. */
class LifeAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val title = intent.getStringExtra(EXTRA_TITLE) ?: return
    val body = intent.getStringExtra(EXTRA_BODY) ?: return
    Notifier.show(context, intent.getIntExtra(EXTRA_ID, 1), title, body)
  }

  companion object {
    const val EXTRA_ID = "id"
    const val EXTRA_TITLE = "title"
    const val EXTRA_BODY = "body"
  }
}
