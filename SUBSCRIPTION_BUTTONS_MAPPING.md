# Subscription Page - Button Click Handlers

## Overview
All buttons on the subscription page are now correctly wired to their respective functions.

## Button Mappings

### **Active Subscription View** (When user has Pro access)

#### Header Buttons:
1. **Back Arrow** (Top Left)
   - Handler: `router.back()`
   - Action: Navigate back to previous page

2. **Upgrade Button** (Top Right - Blue)
   - Handler: `handlePurchase()`
   - Action: Opens RevenueCat native paywall
   - Allows user to upgrade to different plan (e.g., Premium → Metal)

#### Circle Action Buttons:
3. **Billing Button** (Calendar Icon)
   - Handler: `handleManageSubscription()`
   - Action: Opens iOS Customer Center
   - Allows user to manage subscription, cancel, update payment method

4. **See Plans Button** (Credit Card Icon)
   - Handler: `handlePurchase()`
   - Action: Opens RevenueCat native paywall
   - Shows available plans and upgrade options

#### Billing Details Modal (if needed):
5. **Save $24.88 on annual**
   - Handler: `handlePurchase()`
   - Action: Opens paywall with annual plan highlighted

6. **Change plan**
   - Handler: `handleManageSubscription()`
   - Action: Opens iOS Customer Center

---

### **Upgrade Plan View** (When user doesn't have Pro)

#### Header Buttons:
1. **Back Arrow** (Top Left)
   - Handler: `router.back()`
   - Action: Navigate back to previous page

2. **Upgrade Button** (Top Right - Translucent)
   - Handler: `handlePurchase()`
   - Action: Opens RevenueCat native paywall
   - Shows Premium/Metal subscription options

#### Circle Action Buttons:
3. **Billing Button** (Receipt Icon)
   - Handler: `handleManageSubscription()`
   - Action: Opens iOS Customer Center
   - Note: May show "No active subscription" if user hasn't subscribed yet

4. **View Account Button** (User Icon)
   - Handler: `handleViewAccount()`
   - Action: Opens billing URL in browser
   - URL: `https://my.spensit.com/billing`
   - Uses Capacitor Browser on native, window.open on web

#### Bottom CTA Buttons:
5. **Join Premium/Metal Button**
   - Handler: `handlePurchase()`
   - Action: Opens RevenueCat native paywall

6. **Restore Purchases**
   - Handler: `handleRestore()`
   - Action: Restores previous purchases from App Store

---

## Handler Functions

### `handlePurchase()`
```typescript
const handlePurchase = useCallback(async () => {
  if (!Capacitor.isNativePlatform()) {
    console.warn('Paywall only available on native platforms')
    return
  }

  try {
    const paywallResult = await RevenueCatUI.presentPaywall(
      offerings?.current ? { offering: offerings.current } : undefined
    )
    
    switch (paywallResult.result) {
      case PAYWALL_RESULT.PURCHASED:
        await refreshCustomerInfo()
        break
      case PAYWALL_RESULT.RESTORED:
        await refreshCustomerInfo()
        break
      // ... other cases
    }
  } catch (error) {
    console.error('❌ Paywall error:', error)
  }
}, [offerings, refreshCustomerInfo])
```

**What it does:**
- Opens native RevenueCat paywall UI
- Shows available subscription packages (Premium, Metal, etc.)
- Handles purchase flow
- Refreshes customer info on success
- Works only on iOS/Android (native platforms)

---

### `handleManageSubscription()`
```typescript
const handleManageSubscription = useCallback(async () => {
  if (!Capacitor.isNativePlatform()) {
    console.warn('Customer Center only available on native platforms')
    return
  }

  try {
    await RevenueCatUI.presentCustomerCenter()
    console.log('Customer Center: Presented successfully')
  } catch (error) {
    console.error('Customer Center: Error showing', error)
  }
}, [])
```

**What it does:**
- Opens native iOS Customer Center
- Allows users to:
  - View subscription details
  - Change subscription plan
  - Cancel subscription
  - Update payment method
  - View billing history
- Works only on iOS/Android (native platforms)

---

### `handleViewAccount()`
```typescript
const handleViewAccount = useCallback(async () => {
  const billingUrl = 'https://my.spensit.com/billing'
  
  try {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({
        url: billingUrl,
        presentationStyle: 'popover',
        toolbarColor: '#ffffff',
      })
    } else {
      window.open(billingUrl, '_blank')
    }
  } catch (error) {
    console.error('Error opening billing page:', error)
    window.open(billingUrl, '_blank')
  }
}, [])
```

**What it does:**
- Opens billing page in browser
- On native: Uses Capacitor Browser with popover style
- On web: Opens in new tab
- Fallback to window.open on error

---

### `handleRestore()`
```typescript
const handleRestore = useCallback(async () => {
  const success = await restorePurchases()
  if (success) {
    console.log('✅ Purchases restored successfully')
  }
}, [restorePurchases])
```

**What it does:**
- Restores previous purchases from App Store
- Useful when user reinstalls app or switches devices
- Calls RevenueCat's restore purchases API
- Refreshes customer info on success

---

## Platform Compatibility

### Native (iOS/Android):
✅ `handlePurchase()` - Opens native paywall
✅ `handleManageSubscription()` - Opens iOS Customer Center
✅ `handleViewAccount()` - Opens in Capacitor Browser
✅ `handleRestore()` - Restores from App Store

### Web:
⚠️ `handlePurchase()` - Shows warning (not available)
⚠️ `handleManageSubscription()` - Shows warning (not available)
✅ `handleViewAccount()` - Opens in new tab
⚠️ `handleRestore()` - May not work (no App Store)

---

## Testing Checklist

### Active Subscription View:
- [ ] Back button navigates back
- [ ] Top Upgrade button opens paywall
- [ ] Billing circle button opens iOS Customer Center
- [ ] See plans circle button opens paywall
- [ ] Modal "Save on annual" opens paywall
- [ ] Modal "Change plan" opens Customer Center

### Upgrade Plan View:
- [ ] Back button navigates back
- [ ] Top Upgrade button opens paywall
- [ ] Billing circle button opens Customer Center
- [ ] View account button opens billing URL
- [ ] Join Premium/Metal button opens paywall
- [ ] Restore purchases button restores purchases

### Edge Cases:
- [ ] All buttons work on iOS
- [ ] All buttons work on Android
- [ ] Web shows appropriate warnings
- [ ] Loading states display correctly
- [ ] Error handling works properly
- [ ] Customer Center shows for non-subscribers

---

## Summary

All subscription page buttons are now correctly mapped:

✅ **Upgrade buttons** → Open RevenueCat paywall for plan selection
✅ **Billing buttons** → Open iOS Customer Center for subscription management
✅ **View account** → Opens billing URL in browser
✅ **Restore purchases** → Restores previous App Store purchases

The implementation follows iOS best practices and provides a seamless subscription management experience.
