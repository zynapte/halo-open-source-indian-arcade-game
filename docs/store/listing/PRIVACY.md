# Nukkad Arcade — Privacy Policy

_Last updated: 2026-11-17_

This policy explains how **Zynapte Technologies Private Limited** ("Zynapte", "we", "us", "our"), the publisher of **Nukkad Arcade** ("Nukkad Arcade", "the app"), handles
information when you use the app. It is written to be read: the summary below is the short version, and the numbered
sections give the detail.

## Summary

- Nukkad Arcade works **offline and without an account**. Games, scores, coins, lives and progress are stored **on your device**.
- Some optional features use **Google services**: rewarded video ads (AdMob), usage analytics and crash reports
  (Firebase Analytics and Crashlytics), push messages (Firebase Cloud Messaging), and, **only if you sign in**, online
  leaderboards and coin backup (Firebase Authentication and Cloud Firestore).
- You can **play as a guest** at any time, **switch off usage data** and **notifications** in Settings, and **ask us to
  delete** your online data.
- We **do not sell** your personal data and we do not use it for advertising profiles of our own.
- Nukkad Arcade is for people **aged 13 and over**.

---

## 1. Who is responsible for your data

Zynapte Technologies Private Limited is the controller of the personal data described here, except where Google or Apple act as independent
controllers of the data their own services collect (see section 7).

Contact: **halo@zynapte.com**. Write to this address for any privacy question or request.

## 2. What the app stores on your device

Stored only on your device, in the app's private storage (a local database and key-value store):

| Data | Why |
|---|---|
| Nickname and avatar (created automatically; you can change them) | Show who you are on your score screens and to friends in nearby play |
| Settings (sound, haptics, language, theme, notification and privacy choices, first-open date) | Remember your choices |
| Scores, game progress, saved games, XP, achievements, mastery levels | Make the games work |
| Coins, shop items, boosts, lives, streaks, reward spins, season progress | Make the rewards and economy work |
| Daily challenge progress | Make daily and seasonal challenges work |

This data is deleted when you uninstall the app, clear its storage, or use **Settings > Reset all data**. We cannot
read it unless you share it with us.

## 3. Guest mode and what leaves your device

If you do not sign in, none of the data in section 2 is sent to us. The only information that leaves your device is the
limited technical data sent to Google by the optional services in sections 4 to 6 (advertising, analytics and crash
reports, push messages), as described there.

## 4. Advertising (Google AdMob)

- **What we show:** only optional **rewarded video ads**, and only after you tap "Watch ad" to earn extra lives. There are
  no banner ads, pop-ups or interstitials.
- **What Google may collect:** your **advertising ID**, IP address, device and operating system information, app
  information and your interactions with the ad (shown, watched, clicked), to deliver and measure ads and to prevent
  fraud. This follows Google's own privacy policy.
- **Consent:** in the European Economic Area, the United Kingdom and similar regions, the app shows Google's consent
  form before requesting ads, and requests ads only where your choice and the rules allow it.
- **Your choices:** you can reset your advertising ID, or limit ad personalisation, in your phone's settings
  (Settings > Google > Ads on Android). You can also simply not watch ads: they are never required to play.

## 5. Usage analytics and crash reports (Google Firebase)

Unless you switch it off in **Settings > Notifications and privacy > "Share usage data and crash reports"**, the app
sends the following to Google Firebase:

| Data | Examples | Purpose |
|---|---|---|
| Usage events | Screens opened; games started and finished with game name, mode, score, run length, personal best; level-ups; reward spins; sign-ins; ad rewards claimed | Find out which games are played most, balance the games and fix problems |
| Device and app information | Phone model, Android version, app version, language, screen size, approximate country (from the IP address, which is not stored by us) | Understand which devices and regions to support |
| Identifiers | A random **app-instance ID** created by Firebase; your account ID if you are signed in | Count unique users and recognise repeat sessions without using your name |
| Crash and error reports | Crash stack traces, the state of the app at the time, errors in the app's code, device model and OS | Find and fix crashes |

Analytics data is not linked to your name or email. Firebase keeps analytics event data for a limited period (between
2 and 14 months, depending on the setting we choose) and crash reports for 90 days under its standard settings.
Switching the setting off stops new data being collected from that moment.

## 6. Notifications

- **"A life is back" alerts** (off until you turn them on) are scheduled **on your device**. Nothing about them is sent to us.
- **News and offers** (off until you turn them on): the app registers a **Firebase Cloud Messaging device token** and
  subscribes it to a message topic. We use the token only to deliver messages you opted in to. Turning the setting off
  unsubscribes your device.
- On Android 13 and later the system asks your permission before the app can show notifications. You can change this
  at any time in your phone's settings.

## 7. Optional account and online features (Google or Apple sign-in, Firestore)

You can sign in with **Google** or **Apple** to appear on online leaderboards and back up your coins. Signing in is
never required.

**What happens when you sign in**

- Google or Apple's own sign-in screen opens on your phone. We never see your Google or Apple password.
- Firebase Authentication receives a sign-in token and creates an **account ID**. It also receives the **display name**
  stored with your Google or Apple account. The token may contain your email address; **we do not read, use or store it**.

**What we store online (Google Cloud Firestore)**

| Data | Why | Who can see it |
|---|---|---|
| Account ID | Identify your account | Only you |
| Generated name and avatar | Show you on leaderboards | **Other signed-in players** |
| Best score per game and mode | Online per-game leaderboards | **Other signed-in players** |
| Total XP and number of runs | Online central leaderboard | **Other signed-in players** |
| Coin totals (earned and spent) | Back up and sync coins across your devices | Only you |

Online leaderboards show a **name generated from your account**, never the nickname you typed or your real name.

**When you first sign in**, your best scores, XP and the coins you earned as a guest are added to your account once.
**Signing out** stops further syncing; data already online stays until it is deleted (section 11).

## 8. Nearby multiplayer

When you play with friends on the same Wi-Fi or hotspot, your device and theirs exchange your nickname, avatar and game
moves **directly**, using local network discovery. This data does not go through our servers and is not kept after
the session. To join a room you can scan the host's QR code with the camera; the picture is read on your phone and is
neither saved nor sent. On Android, scanning uses Google ML Kit, which may send Google diagnostic
and usage information about the scanner. To do this the app uses Android's network, Wi-Fi state, multicast and "nearby Wi-Fi devices" permissions;
the app does not use them to find your location.

## 9. Permissions the app uses

| Permission | Used for |
|---|---|
| Internet, network state | Ads, analytics, crash reports, push messages and online features |
| Wi-Fi state, Wi-Fi multicast, nearby Wi-Fi devices, local network (Android 17+) | Nearby multiplayer |
| Advertising ID | Rewarded ads (see section 4) |
| Notifications (Android 13+) | "A life is back" alerts and push messages, only if you opt in |
| Vibration | Haptic feedback, if you leave it on in Settings |
| Camera | Scanning a friend's QR code to join their room, only when you tap "Scan QR code" |

The app does not ask for your location, contacts, microphone, photos or files.

## 10. Why we use your data, and our legal bases

If you are in the European Economic Area, the United Kingdom or a similar region, we rely on:

- **Contract / our legitimate interests in providing the app:** running the games, rewards, and (if you sign in) the
  leaderboards and coin backup you asked for.
- **Consent:** for personalised advertising and, where the law requires it, for analytics and notifications. You can
  withdraw consent at any time in Settings or your phone's settings; this does not affect earlier use.
- **Legitimate interests:** keeping the app secure and stable (crash reports), preventing abuse of the leaderboards,
  and understanding how the app is used so we can improve it, balanced against your rights.

We do not make decisions about you by automated means that have legal or similarly significant effects.

## 11. Your choices and rights

- **Play as a guest** any time; **sign out** from Settings.
- **Turn off** usage data and crash reports, "A life is back" alerts and push messages in Settings.
- **Reset or limit** your advertising ID in your phone's settings.
- **Delete your online data** (account ID, generated name, avatar, scores, XP and coin totals): email us from the address you
  signed in with, or tell us your account ID, and we will delete it within **30 days** and confirm. Deleting the app
  removes the data on your phone. (Analytics and ad data held by Google follows Google's own retention rules.)
- **Your rights.** Depending on where you live (for example the EEA, the UK, California) you may have the right to
  **access, correct, delete or receive a copy** of your personal data, to **object to or restrict** some processing,
  to **withdraw consent**, and to **complain to your data protection authority**. Contact us to use these rights;
  we will not discriminate against you for doing so.

**California.** We do not sell or share your personal information as those terms are defined in the California
Consumer Privacy Act. The service providers named in this policy process data on our behalf or under their own terms.

## 12. Who receives your data

| Recipient | What | Why | Their policy |
|---|---|---|---|
| Google (AdMob) | Advertising ID, device and ad interaction data | Rewarded ads | <https://policies.google.com/privacy> |
| Google (Firebase Analytics, Crashlytics, Cloud Messaging) | Events, device and app information, crash reports, device token | Analytics, stability, push messages | <https://firebase.google.com/support/privacy> |
| Google (Firebase Authentication, Cloud Firestore) | Account ID, display name, generated name, avatar, scores, XP, coin totals | Sign-in, leaderboards, coin backup | <https://firebase.google.com/support/privacy> |
| Apple (Sign in with Apple), if you use it | Sign-in token | Sign-in | <https://www.apple.com/legal/privacy/> |
| Other signed-in players | Generated name, avatar, scores, total XP | Online leaderboards | (see section 7) |
| Authorities | Only if the law requires | Legal obligations | |

We do not sell personal data. Share features (such as "Share score") hand text or an image to your phone's share sheet;
what happens next depends on the app you pick.

## 13. International transfers

Google may process data in the United States and other countries where it operates. Where required, transfers rely on
Google's standard contractual clauses and the other safeguards described in its terms and privacy information.

## 14. How long we keep data

| Data | Kept |
|---|---|
| On your device | Until you delete it, reset the app or uninstall |
| Online account data (section 7) | While your account is in use, until you ask us to delete it |
| Analytics events | 2 to 14 months at Firebase, depending on our setting |
| Crash reports | 90 days at Firebase |
| Advertising data | Under Google's own retention rules |

## 15. Security

Data is sent over encrypted connections (HTTPS/TLS). Access to the online data is limited by security rules that let
each player change only their own entries. No system is perfectly secure. If a breach affecting your data occurs, we will
tell you and the authorities as the law requires.

## 16. Children

Nukkad Arcade is meant for people aged **13 and over** and is not directed at children under 13. We do not knowingly collect
personal information from children under 13 and do not knowingly show them personalised ads. If you believe a child
has given us information, contact us and we will delete it.

## 17. Changes to this policy

We will post updates on this page with a new date. If a change is material (for example new kinds of data or new
purposes), we will also tell you in the app before it applies.

## 18. Contact

Zynapte Technologies Private Limited — **halo@zynapte.com**

The latest version of this policy is always at <https://www.zynapte.com/legal/privacy>.
