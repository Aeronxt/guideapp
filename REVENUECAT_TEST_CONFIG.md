# RevenueCat Test Configuration

## 🔑 **Current Configuration**

### **API Key (Test Mode)**
```
test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd
```

### **Offering ID**
```
rng4efa752f81
```

### **Entitlement ID**
```
Spensit Pro
```

### **Product IDs**
- Monthly: `monthly`
- Yearly: `yearly`
- Lifetime: `lifetime`

---

## 📋 **RevenueCat Dashboard Setup**

### **1. Create Offering**

In your RevenueCat dashboard:

1. Go to **Offerings** section
2. Create or edit offering with ID: `rng4efa752f81`
3. Set as **Current Offering** (or keep your existing current offering)

### **2. Add Packages to Offering**

For offering `rng4efa752f81`, add these packages:

| Package Type | Product ID | App Store Product ID |
|-------------|-----------|---------------------|
| Monthly | `monthly` | `com.spensit.monthly` (or your actual ID) |
| Yearly | `yearly` | `com.spensit.yearly` (or your actual ID) |
| Lifetime | `lifetime` | `com.spensit.lifetime` (or your actual ID) |

### **3. Create Entitlement**

1. Go to **Entitlements** section
2. Create entitlement: `Spensit Pro`
3. Link all products (monthly, yearly, lifetime) to this entitlement

---

## 🍎 **App Store Connect Setup**

### **Create In-App Purchase Products**

For each product, create in App Store Connect:

#### **Monthly Subscription**
- **Product ID**: `com.spensit.monthly` (or your bundle ID prefix)
- **Type**: Auto-Renewable Subscription
- **Subscription Group**: Create one if needed
- **Duration**: 1 Month
- **Price**: Set your price tier

#### **Yearly Subscription**
- **Product ID**: `com.spensit.yearly`
- **Type**: Auto-Renewable Subscription
- **Subscription Group**: Same as monthly
- **Duration**: 1 Year
- **Price**: Set your price tier

#### **Lifetime Purchase**
- **Product ID**: `com.spensit.lifetime`
- **Type**: Non-Consumable (or Auto-Renewable with very long duration)
- **Price**: Set your price tier

---

## 🔧 **How It Works**

### **Initialization**
```typescript
// lib/revenuecat/config.ts
await Purchases.configure({
  apiKey: 'test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd',
  appUserID: userId,
})
```

### **Fetching Offerings**
```typescript
// The SDK will fetch all offerings from RevenueCat
const offerings = await Purchases.getOfferings()

// Access specific offering by ID
const specificOffering = offerings.all['rng4efa752f81']

// Or use current offering
const currentOffering = offerings.current
```

### **Presenting Paywall**
```typescript
// PaywallComponent.tsx
// Uses current offering by default
const paywallResult = await RevenueCatUI.presentPaywall(
  offerings?.current ? { offering: offerings.current } : undefined
)

// Or present specific offering
const paywallResult = await RevenueCatUI.presentPaywall({
  offering: offerings.all['rng4efa752f81']
})
```

---

## 🧪 **Testing with Test API Key**

### **Benefits of Test API Key**
- ✅ No real charges
- ✅ Can test without App Store approval
- ✅ Faster iteration
- ✅ Sandbox environment

### **Testing Flow**

1. **Build and run app** on device/simulator
2. **Sign in with sandbox account** (Settings → App Store → Sandbox Account)
3. **Navigate to** `/appleinapp` page
4. **Tap** "View Subscription Options"
5. **Paywall appears** with your configured products
6. **Select a plan** and complete purchase
7. **Use sandbox credentials** when prompted
8. **Verify** entitlement is granted

### **Sandbox Test Account**
Create in App Store Connect:
- Go to **Users and Access** → **Sandbox Testers**
- Create test account with email/password
- Use this account to test purchases

---

## 🔄 **Switching to Production**

When ready to go live:

### **1. Update API Key**
```typescript
// lib/revenuecat/config.ts
export const REVENUECAT_CONFIG = {
  apiKey: 'appl_YOUR_PRODUCTION_KEY', // Replace test key
  entitlementId: 'Spensit Pro',
  offeringId: 'rng4efa752f81',
  // ...
}
```

### **2. Verify Products**
- Ensure all products are approved in App Store Connect
- Products must be "Ready to Submit" or "Approved"
- Pricing must be set for all regions

### **3. Submit for Review**
- Include in-app purchase in App Review submission
- Provide test account credentials
- Explain subscription functionality

### **4. Go Live**
- After approval, production API key will work
- Real users can purchase subscriptions
- RevenueCat will track all transactions

---

## 📊 **Monitoring**

### **RevenueCat Dashboard**
- View active subscriptions
- Track revenue
- Monitor churn
- See customer details

### **App Logs**
```typescript
// Check customer info
const customerInfo = await Purchases.getCustomerInfo()
console.log('Active entitlements:', customerInfo.entitlements.active)
console.log('Has Pro:', customerInfo.entitlements.active['Spensit Pro'])
```

---

## 🐛 **Troubleshooting**

### **Offering Not Found**
**Issue**: `offerings.all['rng4efa752f81']` is undefined

**Solutions**:
1. Verify offering ID is correct in RevenueCat dashboard
2. Check offering has packages attached
3. Ensure products are linked to entitlement
4. Wait a few minutes for RevenueCat to sync

### **No Products Shown**
**Issue**: Paywall shows but no products

**Solutions**:
1. Verify products exist in App Store Connect
2. Check products are "Ready to Submit" or approved
3. Ensure product IDs match between App Store and RevenueCat
4. Wait for App Store to sync (can take 15-30 minutes)

### **Purchase Fails**
**Issue**: Payment sheet appears but purchase fails

**Solutions**:
1. Check sandbox account is signed in
2. Verify In-App Purchase capability is enabled in Xcode
3. Ensure test API key is correct
4. Check network connection
5. Review Xcode console for error messages

### **Entitlement Not Granted**
**Issue**: Purchase succeeds but no Pro access

**Solutions**:
1. Verify entitlement ID matches: `Spensit Pro`
2. Check products are linked to entitlement in RevenueCat
3. Call `refreshCustomerInfo()` after purchase
4. Wait a few seconds for server sync
5. Check RevenueCat dashboard for customer status

---

## 📝 **Quick Reference**

### **Configuration File**
`/Users/arhaamrahaman/spensitvite/lib/revenuecat/config.ts`

### **Key Values**
- **Test API Key**: `test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd`
- **Offering ID**: `rng4efa752f81`
- **Entitlement**: `Spensit Pro`

### **Important Files**
- Config: `/lib/revenuecat/config.ts`
- Context: `/contexts/RevenueCatContext.tsx`
- Paywall: `/app/components/revenuecat/PaywallComponent.tsx`
- Test Page: `/app/appleinapp/page.tsx`

### **Commands**
```bash
# Build and sync
npm run build
npx cap sync ios
npx cap open ios

# Clean and rebuild
rm -rf dist-spa node_modules/.vite
npm run build
cd ios/App && pod install
npx cap open ios
```

---

## ✅ **Configuration Complete**

Your RevenueCat is now configured with:
- ✅ Test API key for safe testing
- ✅ Offering ID `rng4efa752f81`
- ✅ Entitlement `Spensit Pro`
- ✅ Three product tiers (monthly, yearly, lifetime)

**Ready to test subscriptions!** 🚀
