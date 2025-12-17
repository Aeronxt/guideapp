# Google Play Console Setup Checklist

## ✅ Completed Steps

- ✅ Added `com.android.vending.BILLING` permission to AndroidManifest.xml
- ✅ Added Google Play Billing library dependency (v6.1.0)
- ✅ RevenueCat Android API key configured
- ✅ Capacitor updated and synced
- ✅ Android Studio opened

---

## 📋 Next Steps for Google Play Console

### 1. Create Subscription Products

1. Go to [Google Play Console](https://play.google.com/console)
2. Select your app: **Spensit** (`com.spensitmobile.app`)
3. Navigate to **Monetization** → **Subscriptions**
4. Click **Create subscription**

#### Product 1: Starter Plan
- **Product ID**: `com.spensitmobile.app.starter`
- **Name**: Spensit Starter
- **Description**: Up to 5,000 orders per month, 50 team members
- **Billing period**: Monthly (or your choice)
- **Price**: Set your pricing
- **Free trial**: Optional
- **Grace period**: Recommended (3-7 days)

#### Product 2: Professional Plan
- **Product ID**: `com.spensitmobile.app.pro`
- **Name**: Spensit Professional
- **Description**: Up to 50,000 orders per month, 300 team members, POS access
- **Billing period**: Monthly (or your choice)
- **Price**: Set your pricing
- **Free trial**: Optional
- **Grace period**: Recommended (3-7 days)

### 2. Create Service Account for RevenueCat

#### Step 2.1: Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Select your project (or create one linked to Play Console)
3. Navigate to **IAM & Admin** → **Service Accounts**
4. Click **Create Service Account**
   - Name: `revenuecat-service-account`
   - Description: Service account for RevenueCat subscription verification
5. Click **Create and Continue**
6. Skip role assignment (will be done in Play Console)
7. Click **Done**
8. Click on the created service account
9. Go to **Keys** tab → **Add Key** → **Create new key**
10. Select **JSON** format
11. Download the JSON key file (keep it secure!)

#### Step 2.2: Google Play Console
1. Go to [Google Play Console](https://play.google.com/console)
2. Navigate to **Setup** → **API access**
3. Scroll to **Service accounts**
4. Click **Grant access** on your service account
5. Under **App permissions**, select your app
6. Under **Account permissions**, enable:
   - ✅ **View financial data**
   - ✅ **Manage orders and subscriptions**
7. Click **Invite user**
8. Click **Send invite**

### 3. Configure RevenueCat Dashboard

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Navigate to **Apps** → **+ New App** (or select existing)
3. Select **Google Play**
4. Enter details:
   - **App name**: Spensit
   - **Bundle ID**: `com.spensitmobile.app`
5. Upload the **service account JSON key** from Step 2.1
6. Click **Save**

### 4. Create Products in RevenueCat

1. Go to **Products** tab
2. Click **+ New**
3. Add Product 1:
   - **Identifier**: `com.spensitmobile.app.starter`
   - **Type**: Subscription
   - **Store**: Google Play
4. Click **+ New** again
5. Add Product 2:
   - **Identifier**: `com.spensitmobile.app.pro`
   - **Type**: Subscription
   - **Store**: Google Play

### 5. Create Entitlement in RevenueCat

1. Go to **Entitlements** tab
2. Click **+ New**
3. Create entitlement:
   - **Identifier**: `spensit_pro`
   - **Display name**: Spensit Pro Access
4. Click **Save**
5. Click on the entitlement
6. Under **Products**, attach both:
   - `com.spensitmobile.app.starter`
   - `com.spensitmobile.app.pro`

### 6. Create Offering in RevenueCat

1. Go to **Offerings** tab
2. Click **+ New Offering**
3. Create offering:
   - **Identifier**: `default`
   - **Description**: Default subscription offering
4. Click **Save**
5. Click on the offering
6. Click **+ Add Package**
7. Add Package 1:
   - **Identifier**: `starter_monthly`
   - **Product**: `com.spensitmobile.app.starter`
   - **Package type**: Monthly
8. Click **+ Add Package** again
9. Add Package 2:
   - **Identifier**: `pro_monthly`
   - **Product**: `com.spensitmobile.app.pro`
   - **Package type**: Monthly
10. Click **Make Current** to set as active offering

---

## 🧪 Testing Subscriptions

### Internal Testing Track

1. In Google Play Console, go to **Testing** → **Internal testing**
2. Create a new release
3. Upload your APK/AAB
4. Add test users (email addresses)
5. Test users can install and test subscriptions without being charged

### License Testing

1. Go to **Setup** → **License testing**
2. Add test Google accounts
3. Set test response: **License response: LICENSED**
4. These accounts can make test purchases

### RevenueCat Sandbox Mode

- RevenueCat automatically detects test purchases
- No additional configuration needed
- Check **Customer** tab in RevenueCat to see test transactions

---

## 📱 Build and Upload to Play Console

### Option 1: Build AAB (Recommended)

```bash
cd android
./gradlew bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

### Option 2: Build APK

```bash
cd android
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

### Upload to Play Console

1. Go to **Release** → **Production** (or **Internal testing**)
2. Click **Create new release**
3. Upload the AAB or APK
4. Fill in release notes
5. Review and roll out

---

## ✅ Verification Checklist

Before going live, verify:

- [ ] Both subscription products created in Google Play Console
- [ ] Service account created and permissions granted
- [ ] RevenueCat app configured with service account JSON
- [ ] Products created in RevenueCat
- [ ] Entitlement created and products attached
- [ ] Offering created and set as current
- [ ] App uploaded to Play Console (at least internal testing)
- [ ] Test purchase completed successfully
- [ ] RevenueCat dashboard shows test transaction
- [ ] Supabase `newplanstatus` table updated after purchase

---

## 🔍 Troubleshooting

### "Product not found" error
- Ensure product IDs match exactly in Google Play and RevenueCat
- Products must be **Active** in Google Play Console
- Wait 2-4 hours after creating products for them to propagate

### "Service account authentication failed"
- Verify JSON key is uploaded correctly in RevenueCat
- Check service account has correct permissions in Play Console
- Ensure service account is linked to the correct Google Cloud project

### "No offerings available"
- Verify offering is set as **Current** in RevenueCat
- Check that products are attached to the offering
- Clear app cache and reinstall

### Purchase not updating database
- Check `hybridSubscriptionsService.setupAndroidPurchaseListener` is called
- Verify Supabase connection is working
- Check browser console for errors

---

## 📚 Resources

- [Google Play Billing Documentation](https://developer.android.com/google/play/billing)
- [RevenueCat Android Setup](https://docs.revenuecat.com/docs/android)
- [Service Account Setup](https://docs.revenuecat.com/docs/creating-play-service-credentials)
- [Testing Subscriptions](https://developer.android.com/google/play/billing/test)

---

## 🎯 Current Configuration

**App Details:**
- Bundle ID: `com.spensitmobile.app`
- App Name: Spensit

**Products:**
- Starter: `com.spensitmobile.app.starter`
- Professional: `com.spensitmobile.app.pro`

**RevenueCat:**
- API Key: `goog_WeUeWuvTSZkXhAHbgQRhOsJXajb`
- Entitlement: `spensit_pro`

**Permissions:**
- ✅ `android.permission.INTERNET`
- ✅ `com.android.vending.BILLING`

**Dependencies:**
- ✅ Google Play Billing Library 6.1.0
- ✅ RevenueCat Capacitor Plugin 11.3.0
