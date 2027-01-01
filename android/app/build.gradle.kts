plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val versionNum = (System.getenv("VERSION_CODE") ?: "1").toInt()

android {
    namespace = "app.indomable.widget"
    compileSdk = 35

    defaultConfig {
        applicationId = "app.indomable.widget"
        minSdk = 26
        targetSdk = 35
        versionCode = versionNum
        versionName = "1.0.$versionNum"
        // Valores públicos (los mismos que usa la app web)
        buildConfigField("String", "SUPABASE_URL", "\"https://odteqvdwmcfzwxuvogcw.supabase.co\"")
        buildConfigField("String", "SUPABASE_KEY", "\"sb_publishable_Gxhh5KKl0ZKiHheyzOHpBg_NbxieDnu\"")
        buildConfigField("String", "APP_URL", "\"https://nicoelmaster.github.io/indomable/\"")
        buildConfigField("String", "REPO", "\"NicoElMaster/indomable\"")
    }

    buildFeatures { buildConfig = true }

    signingConfigs {
        create("release") {
            val ks = System.getenv("KEYSTORE_FILE")
            if (ks != null) {
                storeFile = file(ks)
                storeType = "pkcs12"
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS") ?: "widget"
                keyPassword = System.getenv("KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.work:work-runtime-ktx:2.9.1")
}
