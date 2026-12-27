# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Uncomment this to preserve the line number information for
# debugging stack traces.
#-keepattributes SourceFile,LineNumberTable

# If you keep the line number information, uncomment this to
# hide the original source file name.
#-renamesourcefileattribute SourceFile
# WorkManager (pulled in by the AdMob SDK) builds its Room database by reflection.
# R8 strips the generated implementation, which crashes the app at startup:
# "Failed to create an instance of androidx.work.impl.WorkDatabase".
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class androidx.work.impl.** { *; }
-dontwarn androidx.work.**

# The web layer calls these by name through window.HaloAds; keep them un-renamed.
-keepclassmembers class com.zynapte.halo.AdBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface

# Same for the sign-in bridge (window.HaloAuth).
-keepclassmembers class com.zynapte.halo.AuthBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Bridges the page calls by name.
-keepclassmembers class com.zynapte.halo.FirebaseBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.zynapte.halo.NotifyBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Firebase finds its components by class name through manifest metadata and calls the no-argument constructor.
# Without these R8 strips the constructors and Crashlytics, Messaging and Installations never start.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
-keep class * implements com.google.firebase.components.ComponentRegistrar
-keep class com.google.firebase.provider.FirebaseInitProvider
-keepnames class com.google.firebase.components.ComponentRegistrar
