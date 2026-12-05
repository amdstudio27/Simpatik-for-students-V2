# Android wrapper test checklist

The Android APK workflow builds a debug APK and uploads it as a 14-day GitHub Actions artifact.

Before considering an APK release, verify on a real Android device:

- [ ] SIMPATIK opens at the deployed PWA URL without browser chrome.
- [ ] Status bar remains blue with light system icons.
- [ ] Android navigation bar is white with dark system icons.
- [ ] NISN login succeeds and survives closing/reopening the wrapper.
- [ ] Logout clears the saved session.
- [ ] Profile photo picker can select an image.
- [ ] External links open in an external app/browser.
- [ ] Exam navigation and return paths behave correctly.
- [ ] App handles loss and restoration of network connectivity.

The debug APK is a test build, not an official signed release.
