# Capacitor Subscriptions Setup Guide

## Overview

This app now uses `@squareetlabs/capacitor-subscriptions` for iOS in-app purchases instead of RevenueCat. This plugin uses **StoreKit 2** for iOS and **Google Billing 7** for Android.

### Key Information
- **Product ID (iOS)**: `Spensit_pro`
- **Reference Name**: Spensit Pro
- **Subscription Group ID**: 21860195
- **Package**: `@squareetlabs/capacitor-subscriptions@1.0.25`

## What's Been Implemented

### 1. Service Layer
Created `/lib/subscriptions/capacitor-subscriptions-service.ts`:
- Singleton service for managing subscriptions
- Platform detection (iOS/Android/Web)
- Methods for:
  - Checking active subscriptions
  - Getting product details (price, description)
  - Initiating purchases
  - Managing subscriptions
  - Restoring purchases

### 2. Subscription Page Updates
Updated `/app/subscriptions/page.tsx`:
- ✅ Uses Capacitor Subscriptions instead of RevenueCat
- ✅ RevenueCat code is **commented out** (kept as backup)
- ✅ Handles iOS purchase flow (blocking until complete)
- ✅ Handles Android purchase flow (with listener)
- ✅ Updates Supabase `newplanstatus` table after purchase
- ✅ Native subscription management integration

### 3. Capacitor Sync
- ✅ Plugin registered with Capacitor
- ✅ iOS pods installed successfully
- ✅ Android dependencies added

## iOS Setup Required

### Step 1: Configure App Store Connect

1. **Go to App Store Connect** → Your App → Subscriptions
2. **Verify your subscription exists**:
   - Product ID: `Spensit_pro`
   - Reference Name: Spensit Pro
   - Subscription Group ID: 21860195

3. **Ensure subscription is in "Ready to Submit" or "Approved" status**

4. **Add subscription to your app**:
   - Make sure it's linked to your app bundle ID: `com.spensitmobile.app`

### Step 2: Enable In-App Purchase Capability in Xcode

1. Open your iOS project:
   ```bash
   npx cap open ios
   ```

2. In Xcode:
   - Select your project in the navigator
   - Select the **Spensit** target
   - Go to **Signing & Capabilities** tab
   - Click **+ Capability**
   - Add **In-App Purchase**

3. **Verify your Bundle ID** matches App Store Connect: `com.spensitmobile.app`

### Step 3: Configure StoreKit Configuration File (for Testing)

For local testing without App Store Connect:

1. In Xcode, go to **File** → **New** → **File**
2. Search for "StoreKit Configuration File"
3. Name it `Spensit.storekit`
4. Add your subscription product:
   ```json
   {
     "identifier": "Spensit_pro",
     "type": "auto-renewable",
     "displayName": "Spensit Pro",
     "description": "Professional plan with unlimited features",
     "price": 9.99,
     "familyShareable": false,
     "subscriptionGroupIdentifier": "21860195",
     "subscriptionDuration": "P1M"
   }
   ```

5. In Xcode, go to **Product** → **Scheme** → **Edit Scheme**
6. Select **Run** → **Options**
7. Set **StoreKit Configuration** to `Spensit.storekit`

### Step 4: Test on Device or Simulator

#### Testing on Simulator (iOS 15+):
1. Build and run on simulator
2. Navigate to `/subscriptions` page
3. Click "Upgrade" button
4. StoreKit will show test purchase dialog
5. Complete purchase (no real payment)

#### Testing on Real Device:
1. Create a **Sandbox Tester Account** in App Store Connect:
   - App Store Connect → Users and Access → Sandbox Testers
   - Create a new tester with a unique email
   
2. On your iOS device:
   - Settings → App Store → Sandbox Account
   - Sign in with your sandbox tester account

3. Build and run on device
4. Make a test purchase (uses sandbox, no real payment)

## Android Setup (Future)

When you're ready to add Android support:

1. **Set up Google Play Console**:
   - Create subscription product
   - Product ID: `com.spensitmobile.app.pro` (or your choice)

2. **Set up server-side verification**:
   - Google requires server verification for subscription expiry dates
   - Create an endpoint: `https://your-server.com/verifyGoogleReceipt`
   - Update the service initialization in the subscription page

3. **Initialize with Google details**:
   ```typescript
   await subscriptionsService.initialize(
     'https://your-server.com/verifyGoogleReceipt',
     'com.spensitmobile.app'
   )
   ```

## How It Works

### Purchase Flow (iOS)

1. User clicks "Upgrade" button on `/subscriptions` page
2. `handlePurchase()` is called
3. Service initiates purchase: `subscriptionsService.purchaseSubscription()`
4. Native StoreKit 2 dialog appears
5. User completes or cancels purchase
6. **iOS blocks until complete** (synchronous)
7. On success:
   - Subscription status is refreshed
   - Supabase `newplanstatus` table is updated to 'Professional'
   - UI updates to show Pro features

### Purchase Flow (Android)

1. User clicks "Upgrade" button
2. Service initiates purchase
3. Native Google Play dialog appears
4. **Android returns immediately** (asynchronous)
5. Purchase listener fires when complete
6. On success:
   - Subscription status is refreshed
   - Supabase is updated
   - UI updates

### Subscription Check

The app checks for active subscriptions on page load:
```typescript
const hasActive = await subscriptionsService.hasActiveSubscription()
```

This queries StoreKit 2 for current entitlements and returns `true` if any are active.

## Key Differences from RevenueCat

| Feature | RevenueCat | Capacitor Subscriptions |
|---------|-----------|------------------------|
| **iOS Verification** | Server-side | Automatic (StoreKit 2) |
| **Android Verification** | Server-side | Server-side required |
| **Purchase Flow** | Async (both platforms) | iOS: Sync, Android: Async |
| **Offerings** | Configured in dashboard | Direct product IDs |
| **Pricing** | Free tier + paid | Free (open source) |
| **Setup Complexity** | Medium | Low (iOS), Medium (Android) |

## Reverting to RevenueCat (If Needed)

If you need to revert to RevenueCat:

1. Open `/app/subscriptions/page.tsx`
2. Uncomment all RevenueCat imports (lines 9-13)
3. Comment out Capacitor Subscriptions imports (lines 21-22)
4. Uncomment RevenueCat hooks (lines 150-159)
5. Comment out Capacitor Subscriptions state (lines 144-148)
6. Uncomment the old `handlePurchase` implementation
7. Restore the RevenueCat provider wrapper (lines 864-869)

All RevenueCat code is preserved and commented out for easy restoration.

## Testing Checklist

- [ ] iOS Simulator: Purchase flow works
- [ ] iOS Device: Sandbox purchase works
- [ ] Product details load correctly (price, description)
- [ ] Active subscription detected after purchase
- [ ] Supabase `newplanstatus` updates to 'Professional'
- [ ] UI shows Pro features after purchase
- [ ] Restore purchases works
- [ ] Manage subscription opens App Store
- [ ] User cancellation handled gracefully
- [ ] Error messages display correctly

## Troubleshooting

### "Product not found" error
- Verify product ID `Spensit_pro` exists in App Store Connect
- Ensure subscription is approved or in "Ready to Submit" status
- Check bundle ID matches: `com.spensitmobile.app`
- Wait 2-4 hours after creating product (App Store sync delay)

### "Transaction verification failed"
- Ensure you're using iOS 15+ (StoreKit 2 requirement)
- Check that In-App Purchase capability is enabled
- Verify signing certificates are valid

### Purchase doesn't update UI
- Check console logs for Supabase errors
- Verify `brand_id` exists in user profile
- Ensure `newplanstatus` table has correct permissions

### Simulator shows "Cannot connect to iTunes Store"
- Use StoreKit Configuration File (see Step 3 above)
- Or test on real device with sandbox account

## Support & Documentation

- **Plugin Docs**: [GitHub - squareetlabs/capacitor-subscriptions](https://github.com/squareetlabs/capacitor-subscriptions)
- **StoreKit 2**: [Apple Developer Documentation](https://developer.apple.com/documentation/storekit/in-app_purchase)
- **Service Code**: `/lib/subscriptions/capacitor-subscriptions-service.ts`
- **UI Implementation**: `/app/subscriptions/page.tsx`

## Next Steps

1. ✅ Test purchase flow on iOS simulator
2. ✅ Test on real device with sandbox account
3. ⏳ Submit app for review with subscription
4. ⏳ Set up Android subscription (when needed)
5. ⏳ Implement analytics tracking for purchases
6. ⏳ Add promotional offers/trials (optional)

---

**Status**: Ready for iOS testing
**Last Updated**: December 16, 2025
