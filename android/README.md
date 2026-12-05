# SIMPATIK for Students — Android Wrapper

This Android app is a native WebView shell around the existing SIMPATIK PWA.

- PWA URL: https://amdstudio27.github.io/Simpatik-for-students-V2/
- Supabase project and web application logic remain unchanged.
- Android status bar: SIMPATIK blue (#19499F).
- Android navigation bar: white with dark system icons.
- JavaScript and DOM Storage are enabled so the existing Supabase session storage can persist in the WebView.
- Image selection is enabled for the existing profile-photo input.
- External HTTP(S) links are opened outside the wrapper.

## Build a test APK

From the repository root, with Android SDK and Gradle 8.11.1 installed:

```bash
gradle -p android :app:assembleDebug
```

The test APK is created at:

`android/app/build/outputs/apk/debug/app-debug.apk`

The debug APK is for testing only. An official distributable release requires a persistent signing key and protected GitHub Actions secrets.
