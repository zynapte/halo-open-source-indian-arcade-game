import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("rust")
}

// Firebase Analytics, Crashlytics and Messaging switch on when the Firebase project's google-services.json is here.
val hasFirebase = file("google-services.json").exists()
if (hasFirebase) {
    apply(plugin = "com.google.gms.google-services")
    apply(plugin = "com.google.firebase.crashlytics")
}

val tauriProperties = Properties().apply {
    val propFile = file("tauri.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

// Online sign-in: the Firebase project's *web* OAuth client ID. Empty hides the Google button.
val googleWebClientId = (System.getenv("HALO_GOOGLE_WEB_CLIENT_ID") ?: "").trim()

// Ads switch: HALO_ADMOB=true (env) or -PhaloAdmob=true turns AdMob on for this build. Off by default.
val admobEnabled = (System.getenv("HALO_ADMOB") ?: (findProperty("haloAdmob") as String?) ?: "false")
    .trim().lowercase() !in listOf("0", "false", "off", "no")

android {
    compileSdk = 37
    namespace = "com.zynapte.halo"
    defaultConfig {
        manifestPlaceholders["usesCleartextTraffic"] = "false"
        applicationId = "com.zynapte.halo"
        minSdk = 26
        targetSdk = 37
        versionCode = tauriProperties.getProperty("tauri.android.versionCode", "1").toInt()
        versionName = tauriProperties.getProperty("tauri.android.versionName", "1.0")
        buildConfigField("boolean", "ADMOB_ENABLED", admobEnabled.toString())
        resValue("string", "google_web_client_id", googleWebClientId)
    }
    signingConfigs {
        create("release") {
            // Play upload key: scripts/publish/android/halo-keystore.properties (git-ignored; its storeFile is
            // relative to that folder), the older gen/android/keystore.properties, or HALO_* env vars (CI).
            val propsFile = listOf(
                System.getenv("HALO_KEYSTORE_PROPERTIES")?.let { File(it) },
                rootProject.file("../../../scripts/publish/android/halo-keystore.properties"),
                rootProject.file("keystore.properties"),
            ).firstOrNull { it != null && it.exists() }
            val keystoreProps = Properties().apply {
                propsFile?.inputStream()?.use { load(it) }
            }
            fun cred(prop: String, env: String): String? =
                keystoreProps.getProperty(prop) ?: System.getenv(env)
            val uploadStore = cred("storeFile", "HALO_KEYSTORE_FILE")
            val localKeystore = file("release.keystore")
            if (uploadStore != null) {
                storeFile = File(uploadStore).let { if (it.isAbsolute) it else File(propsFile?.parentFile ?: rootProject.projectDir, uploadStore) }
                storePassword = cred("storePassword", "HALO_KEYSTORE_PASSWORD")
                keyAlias = cred("keyAlias", "HALO_KEY_ALIAS")
                keyPassword = cred("keyPassword", "HALO_KEY_PASSWORD")
            } else if (localKeystore.exists()) {
                // Local sideload builds only; Play will not accept this key as the upload key.
                storeFile = localKeystore
                storePassword = tauriProperties.getProperty("tauri.android.storePassword", "halopassword")
                keyAlias = tauriProperties.getProperty("tauri.android.keyAlias", "halo")
                keyPassword = tauriProperties.getProperty("tauri.android.keyPassword", "halopassword")
            }
        }
    }
    buildTypes {
        getByName("debug") {
            // Google's sample rewarded unit: always fills, and tapping it never risks the live account.
            resValue("string", "admob_rewarded_unit_id", "ca-app-pub-3940256099942544/5224354917")
            manifestPlaceholders["usesCleartextTraffic"] = "true"
            isDebuggable = true
            isJniDebuggable = true
            isMinifyEnabled = false
            packaging {
                jniLibs.keepDebugSymbols.add("*/arm64-v8a/*.so")
                jniLibs.keepDebugSymbols.add("*/armeabi-v7a/*.so")
                jniLibs.keepDebugSymbols.add("*/x86/*.so")
                jniLibs.keepDebugSymbols.add("*/x86_64/*.so")
            }
        }
        getByName("release") {
            // Native debug symbols go inside the bundle so Play can symbolicate crashes and ANRs.
            ndk {
                debugSymbolLevel = "SYMBOL_TABLE"
            }
            resValue("string", "admob_rewarded_unit_id", "ca-app-pub-2482047375211238/2107460914")
            signingConfig = signingConfigs.getByName("release")
            optimization {
               enable = true
            }
            proguardFiles(
                *fileTree(".") {
                  include("**/*.pro")
                  exclude("build/**")
                }.files.toTypedArray()
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_1_8
        targetCompatibility = JavaVersion.VERSION_1_8
    }
    buildFeatures {
        buildConfig = true
        // The AdMob ad-unit id is a generated string resource (resValue in the build types below).
        resValues = true
    }
}

kotlin {
    compilerOptions {
        jvmTarget = JvmTarget.JVM_1_8
    }
}

rust {
    rootDirRel = "../../../"
}

dependencies {
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.lifecycle:lifecycle-process:2.10.0")
    // Rewarded ads (AdMob) and the consent form (User Messaging Platform).
    implementation("com.google.android.gms:play-services-ads:24.2.0")
    implementation("com.google.android.ump:user-messaging-platform:3.2.0")
    // Google Play Games Services v2 (frictionless sign-in, leaderboards, achievements)
    implementation("com.google.android.gms:play-services-games-v2:20.1.2")
    // Google sign-in through the system account picker (Credential Manager).
    // Firebase (the bridges do nothing without google-services.json).
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-analytics")
    implementation("com.google.firebase:firebase-crashlytics")
    implementation("com.google.firebase:firebase-crashlytics-ndk")
    implementation("com.google.firebase:firebase-messaging")
    implementation("com.google.firebase:firebase-config")
    implementation("androidx.credentials:credentials:1.3.0")
    implementation("androidx.credentials:credentials-play-services-auth:1.3.0")
    implementation("com.google.android.libraries.identity.googleid:googleid:1.1.1")
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test.ext:junit:1.1.4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.5.0")
}

apply(from = file("tauri.build.gradle.kts"))
