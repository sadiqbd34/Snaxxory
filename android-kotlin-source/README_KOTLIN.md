# SNAXXORY Kabab & BBQ POS — Android Kotlin (Jetpack Compose) Project

This folder contains the native Android Kotlin source code structure for building a standalone native Android `.apk` app for SNAXXORY POS using Jetpack Compose and Material 3.

## Project Structure
- `MainActivity.kt`: Main Android Activity containing Jetpack Compose UI (POS Menu, Cart, Orders, Stock, and Bottom Navigation).

## How to Build the APK in Android Studio:
1. Open **Android Studio**.
2. Click **New -> Import Project** or create a new Empty Compose Activity project named `SnaxxoryPOS`.
3. Copy `MainActivity.kt` into your `app/src/main/java/com/snaxxory/pos/` package.
4. Ensure your `build.gradle.kts` (Module: app) includes Jetpack Compose dependencies:
   ```kotlin
   implementation(platform("androidx.compose:compose-bom:2024.02.00"))
   implementation("androidx.compose.ui:ui")
   implementation("androidx.compose.material3:material3")
   implementation("androidx.activity:activity-compose:1.8.2")
   ```
5. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
6. Install the generated `.apk` on any Android smartphone or POS terminal!
