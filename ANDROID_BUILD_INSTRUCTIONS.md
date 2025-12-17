# Android Build Instructions

## ✅ Completed Steps

- ✅ Splash screen images updated (Spensit logo)
- ✅ Build cache cleared
- ✅ Capacitor synced
- ✅ Android Studio opened

---

## 🔨 Next Steps in Android Studio

### 1. Clean and Rebuild Project

Once Android Studio opens:

1. **Wait for Gradle sync to complete** (bottom status bar)
2. Go to **Build** menu → **Clean Project**
3. Wait for clean to finish
4. Go to **Build** menu → **Rebuild Project**
5. Wait for rebuild to complete

### 2. Invalidate Caches (If Splash Still Not Updated)

If the splash screen still shows the old Capacitor logo:

1. Go to **File** menu → **Invalidate Caches...**
2. Check all options:
   - ✅ Invalidate and Restart
   - ✅ Clear file system cache and Local History
   - ✅ Clear downloaded shared indexes
3. Click **Invalidate and Restart**
4. Wait for Android Studio to restart
5. Rebuild the project

### 3. Run on Device/Emulator

1. Select your device/emulator from the dropdown (top toolbar)
2. Click the **Run** button (green play icon) or press `Shift + F10`
3. App will build and install
4. **Watch for the new splash screen** when app launches

---

## 🎯 What to Look For

### New Splash Screen Should Show:
- ✅ **Spensit logo** (horizontal logo with text)
- ✅ **White background** (not blue gradient)
- ✅ **Centered** (not cropped)
- ✅ **2-second duration**

### Old Splash Screen (What You Don't Want):
- ❌ Capacitor logo (rocket icon)
- ❌ Blue gradient background
- ❌ "Capacitor" text

---

## 🔍 Troubleshooting

### If Splash Screen Still Shows Capacitor Logo:

#### Option 1: Uninstall and Reinstall
1. On your device/emulator, **uninstall the Spensit app**
2. In Android Studio, click **Run** again
3. Fresh install should show new splash screen

#### Option 2: Check Drawable Resources
1. In Android Studio, navigate to:
   ```
   app/src/main/res/drawable/splash.png
   ```
2. **Right-click** on `splash.png`
3. Select **Open Image Viewer**
4. Verify it shows the **Spensit logo** (not Capacitor)
5. If it's still Capacitor logo, the sync didn't work

#### Option 3: Manual Verification
Check these files in Android Studio:
- `app/src/main/res/drawable/splash.png`
- `app/src/main/res/drawable-port-mdpi/splash.png`
- `app/src/main/res/drawable-port-hdpi/splash.png`

All should show **Spensit logo** (1563 x 533 px)

---

## 📱 Build Variants

### Debug Build (Default)
- Faster build
- Includes debugging symbols
- Use for testing

### Release Build
1. Go to **Build** menu → **Select Build Variant**
2. Change from `debug` to `release`
3. Build → **Generate Signed Bundle / APK**
4. Follow signing wizard

---

## 🚀 Generate APK/AAB for Play Store

### For Testing (APK)
1. **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
2. Wait for build to complete
3. Click **locate** in the notification
4. APK location: `app/build/outputs/apk/debug/app-debug.apk`

### For Play Store (AAB - Recommended)
1. **Build** → **Generate Signed Bundle / APK**
2. Select **Android App Bundle**
3. Click **Next**
4. Create or select keystore
5. Fill in keystore details
6. Click **Next**
7. Select **release** build variant
8. Click **Finish**
9. AAB location: `app/build/outputs/bundle/release/app-release.aab`

---

## ✅ Verification Checklist

Before deploying:

- [ ] Clean build completed successfully
- [ ] App runs on emulator/device
- [ ] **New splash screen shows Spensit logo**
- [ ] Splash screen has white background
- [ ] Logo is centered and not cropped
- [ ] Splash screen displays for ~2 seconds
- [ ] App loads correctly after splash
- [ ] No errors in Logcat

---

## 📊 Current Configuration

**Splash Screen Files Updated:**
- All 11 drawable folders contain Spensit logo
- File size: 41KB each
- Dimensions: 1563 x 533 px
- Format: PNG with transparency

**Capacitor Config:**
```typescript
SplashScreen: {
  launchShowDuration: 2000,
  launchAutoHide: true,
  backgroundColor: '#ffffff',
  androidSplashResourceName: 'splash',
  androidScaleType: 'CENTER',
  showSpinner: false,
}
```

**Build Cache:**
- ✅ Cleared: `android/app/build`
- ✅ Cleared: `android/build`
- ✅ Cleared: `android/.gradle`
- ✅ Synced with Capacitor

---

## 🎬 Expected Result

When you run the app, you should see:

1. **App launches**
2. **Spensit logo appears** (centered on white background)
3. **Logo displays for 2 seconds**
4. **App content loads** (splash auto-hides)

This matches your iOS splash screen behavior! 🎉

---

## 📝 Notes

- First build after clean may take longer
- Gradle sync happens automatically
- If Android Studio prompts to update Gradle, you can update
- Keep Android Studio open for faster subsequent builds

---

## 🆘 If Issues Persist

If the splash screen still doesn't update after all steps:

1. Check the actual image files in the project
2. Verify `capacitor.config.json` in `android/app/src/main/assets/`
3. Check Logcat for any splash screen related errors
4. Try a complete uninstall → clean → rebuild → reinstall cycle

Let me know if you need help with any of these steps!
