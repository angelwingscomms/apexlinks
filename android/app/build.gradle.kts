import java.util.Properties

plugins { id("com.android.application") }

// The key lives outside git. Lose it and phones refuse every later update.
val signing = Properties().apply { file("${System.getProperty("user.home")}/.config/apexlinks/signing.properties").takeIf { it.exists() }?.inputStream()?.use(::load) }

android {
    namespace = "org.apexlinks.app"
    compileSdk = 36
    ndkVersion = "27.2.12479018"

    defaultConfig {
        applicationId = "org.apexlinks.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 4
        versionName = "2.0.1"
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
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "keep.pro")
        }
    }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    androidResources { localeFilters += "en" }
    packaging { jniLibs { useLegacyPackaging = true } } // squeezed: half the download, which people here pay for
    lint { checkReleaseBuilds = false }
}

// The app itself is Rust, in ../core. Cargo builds it here for each kind of phone.
val abis = mapOf("arm64-v8a" to "aarch64-linux-android", "armeabi-v7a" to "armv7-linux-androideabi", "x86_64" to "x86_64-linux-android")
val only = (providers.gradleProperty("abi").orNull ?: "arm64-v8a,armeabi-v7a").split(",") // x86_64 is for the emulator
val rust by tasks.registering(Exec::class) {
    workingDir = file("../core")
    val ndk = "${android.sdkDirectory}/ndk/${android.ndkVersion}/toolchains/llvm/prebuilt/linux-x86_64/bin"
    val kind = providers.gradleProperty("rust").orNull ?: "release" // -Prust=fast while working on it
    val cmd = mutableListOf("cargo", "build", "--profile", kind, "--locked")
    only.forEach {
        val t = abis.getValue(it); val u = t.replace('-', '_')
        val cc = "$ndk/${t.replace("armv7-", "armv7a-")}26-clang"
        environment("CC_$u", cc); environment("AR_$u", "$ndk/llvm-ar"); environment("CARGO_TARGET_${u.uppercase()}_LINKER", cc)
        cmd += listOf("--target", t)
    }
    commandLine(cmd)
    doFirst { delete("src/main/jniLibs") }
    doLast { only.forEach { copy { from("../core/target/${abis[it]}/$kind/libapexlinks.so"); into("src/main/jniLibs/$it") } } }
}
tasks.named("preBuild") { dependsOn(rust) }
