import java.util.Properties

plugins { id("com.android.application") }

// The key lives outside git. Lose it and phones refuse every later update.
val signing = Properties().apply { file("${System.getProperty("user.home")}/.config/apexlinks/signing.properties").takeIf { it.exists() }?.inputStream()?.use(::load) }

android {
    namespace = "org.apexlinks.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.apexlinks.app"
        minSdk = 23
        targetSdk = 35
        versionCode = 2
        versionName = "1.1"
    }
    signingConfigs {
        if (!signing.isEmpty) create("release") {
            storeFile = file(signing.getProperty("file")); storePassword = signing.getProperty("password")
            keyAlias = signing.getProperty("alias"); keyPassword = signing.getProperty("password")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.findByName("release")
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    androidResources { localeFilters += "en" }
    lint { checkReleaseBuilds = false }
}

dependencies { implementation("com.google.androidbrowserhelper:androidbrowserhelper:2.6.2") }
