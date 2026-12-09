# LUXE TOOLS Mobile

The LUXE TOOLS editor, live preview and presets, wrapped for Android and iOS with Capacitor.

**Important:** Discord Rich Presence is sent through the Discord *desktop* app's local connection. Phones don't have it, so Start/Update on mobile show a clear message instead of failing silently. Use the phone app to design activities and keep presets; use the Windows app to send them.

## Get the Android APK (no Android Studio needed)
1. Push this folder to a GitHub repository.
2. Open **Actions → Mobile builds → Run workflow**.
3. Download **LUXE-TOOLS-android-apk** from the finished run, unzip it, and copy `app-debug.apk` to your phone.
4. Open it and allow "Install unknown apps" for your file manager or browser when asked.

## Build locally
```
npm install
npm run build
npx cap add android   # or: npx cap add ios (macOS + Xcode only)
npx cap sync
npx cap open android  # or: npx cap open ios
```

## iOS
- The workflow produces an unsigned Simulator build only.
- To install on a real iPhone you need Xcode on a Mac and an Apple ID (free signing lasts 7 days) or an Apple Developer account ($99/yr) for TestFlight and the App Store.
- Open the project with `npx cap open ios`, choose your team under Signing & Capabilities, and run on your device.

## Checks
`npm run typecheck`, `npm test`, `npm run build`
