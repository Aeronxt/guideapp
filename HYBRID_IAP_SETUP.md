# Hybrid IAP Setup Guide

## Overview

Your app now uses a **hybrid in-app purchase system**:
- **iOS**: `@squareetlabs/capacitor-subscriptions` (StoreKit 2)
- **Android**: RevenueCat

This provides the best of both worlds while keeping your existing iOS setup intact.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│         Hybrid Subscriptions Service                     │
│  (lib/subscriptions/hybrid-subscriptions-service.ts)    │
└─────────────────────────────────────────────────────────┘
                          │
                          │
          ┌───────────────┴───────────────┐
          │                               │
          ▼                               ▼
┌──────────────────┐           ┌──────────────────┐
│   iOS Platform   │           │ Android Platform │
│                  │           │                  │
│  Capacitor       │           │   RevenueCat     │
│  Subscriptions   │           │                  │
│  (StoreKit 2)    │           │  (Google Play)   │
└──────────────────┘           └──────────────────┘
```

---

## Setup Instructions

### 1. iOS Setup (Already Complete ✅)

Your iOS setup is already working with:
- Product IDs: `starterplan`, `Spensit_pro`
- Subscription Group: `21860195`
- No additional configuration needed

### 2. Android Setup (Action Required)

#### Step 1: Get RevenueCat Android API Key

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Select your project (or create one)
3. Go to **Project Settings** → **API Keys**
4. Copy your **Android API Key** (starts with `goog_`)

#### Step 2: Update Configuration

Edit `/lib/subscriptions/hybrid-subscriptions-service.ts`:

```typescript
const REVENUECAT_ANDROID_CONFIG = {
  apiKey: 'goog_YOUR_ANDROID_API_KEY_HERE', // Replace this
  entitlementId: 'spensit_pro', // Your entitlement ID
  products: {
    starter: 'com.spensitmobile.app.starter',
    pro: 'com.spensitmobile.app.pro',
  },
}
```

#### Step 3: Configure RevenueCat Dashboard

1. **Add Google Play App**:
   - Go to RevenueCat Dashboard → **Apps**
   - Click **+ New App**
   - Select **Google Play**
   - Enter Bundle ID: `com.spensitmobile.app`
   - Upload your Google Play service account JSON key

2. **Create Products**:
   - Go to **Products** tab
   - Add products with IDs:
     - `com.spensitmobile.app.starter`
     - `com.spensitmobile.app.pro`

3. **Create Entitlement**:
   - Go to **Entitlements** tab
   - Create entitlement: `spensit_pro`
   - Attach both products to this entitlement

4. **Create Offering**:
   - Go to **Offerings** tab
   - Create a new offering (e.g., "Default")
   - Add packages for both products
   - Make it the current offering

#### Step 4: Google Play Console Setup

1. **Create Subscription Products**:
   - Go to [Google Play Console](https://play.google.com/console)
   - Navigate to your app → **Monetization** → **Subscriptions**
   - Create two subscription products:
     - Product ID: `com.spensitmobile.app.starter`
     - Product ID: `com.spensitmobile.app.pro`
   - Set pricing and billing periods

2. **Service Account Setup**:
   - Go to **Google Cloud Console**
   - Create a service account
   - Download JSON key file
   - Grant "Finance" permissions in Google Play Console
   - Upload to RevenueCat (step 3.1 above)

---

## How It Works

### Initialization

```typescript
// Automatically detects platform and initializes appropriate service
await hybridSubscriptionsService.initialize(userId)
```

- **iOS**: Initializes Capacitor Subscriptions (no config needed)
- **Android**: Initializes RevenueCat with API key

### Purchase Flow

```typescript
const result = await hybridSubscriptionsService.purchaseSubscription('Professional')
```

- **iOS**: Opens native StoreKit 2 dialog
- **Android**: Opens Google Play billing via RevenueCat

### Restore Purchases

```typescript
const result = await hybridSubscriptionsService.restorePurchases()
```

- **iOS**: Checks StoreKit for active subscriptions
- **Android**: Checks RevenueCat for active entitlements

---

## Data Flow

1. User clicks "Upgrade" button
2. `hybridSubscriptionsService` detects platform
3. **iOS**: Capacitor Subscriptions handles purchase
4. **Android**: RevenueCat handles purchase
5. On success, update Supabase `newplanstatus` table
6. UI refreshes to show new plan

---

## Testing

### iOS Testing
- Use TestFlight or Xcode simulator
- Use sandbox Apple ID for testing
- Products already configured in App Store Connect

### Android Testing
- Use internal testing track in Google Play Console
- Add test users in Google Play Console
- RevenueCat automatically handles sandbox mode

---

## Benefits of This Approach

### iOS (Capacitor Subscriptions)
✅ Direct StoreKit 2 integration  
✅ No third-party dependencies  
✅ Already working and tested  
✅ Lower latency  

### Android (RevenueCat)
✅ No backend verification needed  
✅ Automatic receipt validation  
✅ Built-in analytics  
✅ Easy subscription management  
✅ Cross-platform consistency  

---

## Migration Notes

- Existing iOS users: **No impact** - continues using StoreKit
- New Android users: Will use RevenueCat
- Database: Both platforms update same `newplanstatus` table
- No data migration needed

---

## Troubleshooting

### iOS Issues
- Check App Store Connect product IDs match
- Verify subscription group is active
- Check sandbox Apple ID is signed in

### Android Issues
- Verify RevenueCat API key is correct
- Check Google Play products are published
- Ensure service account has correct permissions
- Check RevenueCat dashboard for error logs

### Common Issues
- **"No offerings found"**: Check RevenueCat offering is set as current
- **"Product not found"**: Verify product IDs match exactly
- **"Purchase failed"**: Check device has valid payment method

---

## Support

- RevenueCat Docs: https://docs.revenuecat.com
- Capacitor Subscriptions: https://github.com/squareetlabs/capacitor-subscriptions
- Google Play Billing: https://developer.android.com/google/play/billing

---

## Next Steps

1. ✅ Get RevenueCat Android API key
2. ✅ Update `hybrid-subscriptions-service.ts` with API key
3. ✅ Configure RevenueCat dashboard
4. ✅ Set up Google Play Console products
5. ✅ Test on Android device
6. ✅ Deploy to production

---

## File Changes Made

- ✅ Created: `lib/subscriptions/hybrid-subscriptions-service.ts`
- ✅ Updated: `app/subscriptions/page.tsx` (now uses hybrid service)
- ✅ Updated: `lib/subscriptions/capacitor-subscriptions-service.ts` (fixed return types)
- ✅ Kept intact: iOS Capacitor Subscriptions setup
