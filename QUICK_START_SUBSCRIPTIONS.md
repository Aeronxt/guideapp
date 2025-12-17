# Quick Start: iOS In-App Subscriptions

## 🚀 What's Ready

✅ **Package installed**: `@squareetlabs/capacitor-subscriptions@1.0.25`  
✅ **Service created**: `/lib/subscriptions/capacitor-subscriptions-service.ts`  
✅ **UI updated**: `/app/subscriptions/page.tsx` now uses Capacitor Subscriptions  
✅ **RevenueCat disabled**: All code commented out as backup  
✅ **Capacitor synced**: Plugin registered for iOS and Android  

## 📱 Product Details

- **Product ID**: `Spensit_pro`
- **Reference Name**: Spensit Pro
- **Subscription Group**: 21860195
- **Bundle ID**: `com.spensitmobile.app`

## ⚡ Quick Test (3 Steps)

### 1. Open Xcode
```bash
npx cap open ios
```

### 2. Add In-App Purchase Capability
- Select **Spensit** target
- **Signing & Capabilities** tab
- Click **+ Capability**
- Add **In-App Purchase**

### 3. Run on Simulator
- Build and run (⌘R)
- Navigate to subscriptions page
- Click "Upgrade"
- Complete test purchase

## 🔧 What You Need

### Required in App Store Connect:
1. Subscription product `Spensit_pro` must exist
2. Product must be "Ready to Submit" or "Approved"
3. Linked to bundle ID `com.spensitmobile.app`

### For Real Device Testing:
1. Create sandbox tester in App Store Connect
2. Sign in on device: Settings → App Store → Sandbox Account
3. Test purchase (no real payment)

## 📝 Key Files

| File | Purpose |
|------|---------|
| `/lib/subscriptions/capacitor-subscriptions-service.ts` | Service layer for subscriptions |
| `/app/subscriptions/page.tsx` | UI with purchase flow |
| `CAPACITOR_SUBSCRIPTIONS_SETUP.md` | Full documentation |

## 🐛 Common Issues

**"Product not found"**
- Wait 2-4 hours after creating product in App Store Connect
- Verify product ID is exactly `Spensit_pro`

**"Cannot connect to iTunes Store" (Simulator)**
- Create StoreKit Configuration File in Xcode
- Or test on real device

**Purchase doesn't update UI**
- Check console for Supabase errors
- Verify user has `brand_id` in profile

## 🎯 How It Works

1. User clicks "Upgrade" → Native iOS dialog appears
2. User completes purchase → StoreKit 2 verifies automatically
3. App updates Supabase `newplanstatus` to 'Professional'
4. UI refreshes to show Pro features

## 🔄 Revert to RevenueCat?

All RevenueCat code is preserved in comments. Just uncomment and re-comment Capacitor code in `/app/subscriptions/page.tsx`.

## 📚 Full Documentation

See `CAPACITOR_SUBSCRIPTIONS_SETUP.md` for complete setup guide, troubleshooting, and Android instructions.

---

**Ready to test!** 🎉
