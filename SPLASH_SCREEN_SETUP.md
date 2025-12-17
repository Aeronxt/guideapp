# Splash Screen Setup - iOS & Android

## ✅ Completed

Your Android app now uses the **same Spensit logo splash screen as iOS**.

---

## iOS Splash Screen (Original)

**Location**: `/ios/App/App/Assets.xcassets/Logo.imageset/spensitlogo.png`

**Configuration**:
- Image: Spensit logo (1563 x 533 px)
- Background: System background (white in light mode, black in dark mode)
- Display: Centered logo
- Duration: 2 seconds
- Auto-hide: Yes

**Implementation**:
- Uses `LaunchScreen.storyboard` with centered logo
- Configured in Capacitor SplashScreen plugin

---

## Android Splash Screen (Updated)

**Location**: `/android/app/src/main/res/drawable*/splash.png`

**Changes Made**:
1. ✅ Copied iOS logo to all Android drawable folders:
   - `drawable/splash.png`
   - `drawable-land-hdpi/splash.png`
   - `drawable-land-mdpi/splash.png`
   - `drawable-land-xhdpi/splash.png`
   - `drawable-land-xxhdpi/splash.png`
   - `drawable-land-xxxhdpi/splash.png`
   - `drawable-port-hdpi/splash.png`
   - `drawable-port-mdpi/splash.png`
   - `drawable-port-xhdpi/splash.png`
   - `drawable-port-xxhdpi/splash.png`
   - `drawable-port-xxxhdpi/splash.png`

2. ✅ Updated `capacitor.config.ts`:
   - Background: `#ffffff` (white, matching iOS)
   - Scale type: `CENTER` (centers logo without cropping)
   - Duration: 2000ms (2 seconds)
   - Auto-hide: Yes

3. ✅ Synced changes with `npx cap sync android`

---

## Configuration Details

### capacitor.config.ts

```typescript
plugins: {
  SplashScreen: {
    launchShowDuration: 2000,        // 2 seconds
    launchAutoHide: true,             // Auto-hide after duration
    backgroundColor: '#ffffff',       // White background
    androidSplashResourceName: 'splash',
    androidScaleType: 'CENTER',       // Center without cropping
    showSpinner: false,               // No loading spinner
    iosSpinnerStyle: 'small',
    spinnerColor: '#999999',
  },
}
```

---

## Splash Screen Behavior

### iOS
- Shows Spensit logo centered on white background
- Adapts to dark mode (uses system background)
- Displays for 2 seconds
- Auto-hides when app is ready

### Android
- Shows **same Spensit logo** centered on white background
- Logo maintains aspect ratio (not cropped)
- Displays for 2 seconds
- Auto-hides when app is ready

---

## Testing

### iOS
1. Build and run in Xcode or simulator
2. Logo should appear centered on launch
3. Should match existing behavior (no changes)

### Android
1. Build and run in Android Studio or emulator
2. **New**: Spensit logo appears (instead of Capacitor default)
3. Logo is centered and properly sized
4. White background matches iOS

---

## Customization Options

If you want to adjust the splash screen:

### Change Duration
```typescript
launchShowDuration: 3000, // 3 seconds
```

### Change Background Color
```typescript
backgroundColor: '#000000', // Black background
```

### Change Scale Type (Android)
```typescript
androidScaleType: 'CENTER',      // Center without scaling
androidScaleType: 'CENTER_CROP', // Fill screen, may crop
androidScaleType: 'CENTER_INSIDE', // Fit inside, may have padding
androidScaleType: 'FIT_CENTER',  // Scale to fit, maintain aspect
```

### Add Loading Spinner
```typescript
showSpinner: true,
spinnerColor: '#0066cc',
```

---

## Image Specifications

### Current Logo
- **File**: `spensitlogo.png`
- **Dimensions**: 1563 x 533 pixels
- **Format**: PNG with transparency
- **Aspect Ratio**: ~3:1 (horizontal)

### Recommended Sizes for Android

For optimal display across all devices, you could create density-specific versions:

- **mdpi**: 320 x 109 px (1x)
- **hdpi**: 480 x 164 px (1.5x)
- **xhdpi**: 640 x 218 px (2x)
- **xxhdpi**: 960 x 327 px (3x)
- **xxxhdpi**: 1280 x 436 px (4x)

Currently, all folders use the same high-res image (1563 x 533), which works fine but could be optimized.

---

## Dark Mode Support

### iOS
- Automatically adapts using `systemBackgroundColor`
- Logo stays the same (works on both light/dark)

### Android
- Currently uses white background
- To add dark mode support, you can:
  1. Create `drawable-night` folders
  2. Add dark background splash screens
  3. Or use a logo that works on both backgrounds

---

## Files Modified

1. ✅ `/capacitor.config.ts` - Updated splash screen config
2. ✅ `/android/app/src/main/res/drawable*/splash.png` - Replaced all 11 splash images
3. ✅ Synced with Capacitor

---

## Next Steps

1. **Build Android app** in Android Studio
2. **Test splash screen** on device or emulator
3. **Optional**: Create density-specific logo versions for optimization
4. **Optional**: Add dark mode support for Android

---

## Comparison

| Feature | iOS | Android (Before) | Android (After) |
|---------|-----|------------------|-----------------|
| Logo | Spensit logo | Capacitor default | ✅ Spensit logo |
| Background | White/Dark | Blue gradient | ✅ White |
| Duration | 2 seconds | 2 seconds | ✅ 2 seconds |
| Positioning | Centered | Centered | ✅ Centered |
| Scale | Aspect fit | Cropped | ✅ Aspect fit |

---

## Result

Your Android app now has a **professional, branded splash screen** that matches your iOS app! 🎉
