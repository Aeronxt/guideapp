# Restore Purchases Update - Apple Flow Integration

## ✅ Changes Made

### 🎯 Objective
Update the "Restore Purchases" button to use Apple's native restore flow via the Capacitor Subscriptions package, supporting both Starter and Professional plans.

### ❌ Previous Behavior
```
Click "Restore Purchases"
  ↓
Only checked for active subscriptions
  ↓
Always assumed Professional plan
```

### ✅ New Behavior
```
Click "Restore Purchases"
  ↓
Queries Apple StoreKit for active subscriptions
  ↓
Checks for both Starter AND Professional plans
  ↓
Restores the correct plan type to database
```

---

## 🔧 Technical Changes

### 1. **New Method in Capacitor Subscriptions Service**

**File**: `/lib/subscriptions/capacitor-subscriptions-service.ts`

**Added `restorePurchases()` method**:
```typescript
/**
 * Restore purchases
 * Checks for active subscriptions for both Starter and Professional plans
 * Returns the active plan type if found
 */
async restorePurchases(): Promise<{
  success: boolean
  planType: 'Starter' | 'Professional' | null
  message: string
}> {
  if (this.platform === 'web') {
    return {
      success: false,
      planType: null,
      message: 'Restore not available on web',
    }
  }

  try {
    console.log('🔄 [CapSubscriptions] Restoring purchases...')
    
    // Get all active subscriptions from Apple StoreKit
    const activeSubscriptions = await this.getActiveSubscriptions()
    
    if (activeSubscriptions.length === 0) {
      return {
        success: false,
        planType: null,
        message: 'No active subscriptions found',
      }
    }
    
    // Check which product IDs are active
    const proProductId = this.getProductId('Professional')
    const starterProductId = this.getProductId('Starter')
    
    // Check for Professional subscription first (higher priority)
    const hasPro = activeSubscriptions.some(sub => sub.productIdentifier === proProductId)
    if (hasPro) {
      return {
        success: true,
        planType: 'Professional',
        message: 'Professional subscription restored',
      }
    }
    
    // Check for Starter subscription
    const hasStarter = activeSubscriptions.some(sub => sub.productIdentifier === starterProductId)
    if (hasStarter) {
      return {
        success: true,
        planType: 'Starter',
        message: 'Starter subscription restored',
      }
    }
    
    return {
      success: false,
      planType: null,
      message: 'No matching subscriptions found',
    }
  } catch (error: any) {
    return {
      success: false,
      planType: null,
      message: error?.message || 'Failed to restore purchases',
    }
  }
}
```

### 2. **Updated Subscription Page Handler**

**File**: `/app/subscriptions/page.tsx`

**Before**:
```typescript
const handleRestore = useCallback(async () => {
  try {
    // Check for active subscription from StoreKit
    const hasActive = await subscriptionsService.hasActiveSubscription()
    
    if (hasActive && profile?.brand_id) {
      // ❌ Always assumed Professional plan
      await supabase.from('newplanstatus').upsert({
        brand_id: profile.brand_id,
        plan_type: 'Professional', // ❌ Hardcoded
        active: true,
      })
      
      setDbPlanType('Professional')
      alert('Purchases restored successfully!')
    } else {
      alert('No purchases found to restore.')
    }
  } catch (error) {
    alert('Failed to restore purchases.')
  }
}, [profile?.brand_id])
```

**After**:
```typescript
const handleRestore = useCallback(async () => {
  if (!Capacitor.isNativePlatform()) {
    alert('Restore purchases is only available on iOS and Android devices.')
    return
  }

  try {
    console.log('🔄 [SUBSCRIPTIONS] Restoring purchases...')
    
    // ✅ Use Capacitor Subscriptions to restore purchases
    const result = await subscriptionsService.restorePurchases()
    
    console.log('📊 [SUBSCRIPTIONS] Restore result:', result)
    
    if (result.success && result.planType && profile?.brand_id) {
      // ✅ Update database with the ACTUAL restored plan type
      const { error } = await supabase.from('newplanstatus').upsert({
        brand_id: profile.brand_id,
        plan_type: result.planType, // ✅ Dynamic: 'Starter' or 'Professional'
        active: true,
        updated_at: new Date().toISOString(),
      })
      
      if (!error) {
        setDbPlanType(result.planType)
        alert(`${result.planType} subscription restored successfully! 🎉`)
      } else {
        alert('Found subscription but failed to update account.')
      }
    } else {
      alert(result.message || 'No purchases found to restore.')
    }
  } catch (error) {
    alert('Failed to restore purchases. Please try again.')
  }
}, [profile?.brand_id])
```

---

## 🔄 Restore Flow

### Complete Flow
```
1. User clicks "Restore Purchases" button
   ↓
2. Check if native platform (iOS/Android)
   ↓
3. Call subscriptionsService.restorePurchases()
   ↓
4. Service queries Apple StoreKit:
   - Calls getCurrentEntitlements()
   - Gets list of active subscriptions
   ↓
5. Check product identifiers:
   - First check: Spensit_pro (Professional)
   - Second check: starterplan (Starter)
   ↓
6. Return result with plan type
   ↓
7. Update Supabase database:
   - Set plan_type to restored plan ('Starter' or 'Professional')
   - Set active = true
   ↓
8. Update UI:
   - setDbPlanType(result.planType)
   - Show success message with plan name
```

### Priority Order
```
1. Professional plan (Spensit_pro)
   ↓
2. Starter plan (starterplan)
   ↓
3. No active subscriptions found
```

---

## 🎨 User Experience

### Scenario 1: User with Active Professional Subscription
```
User clicks "Restore Purchases"
  ↓
Checking Apple StoreKit...
  ↓
✅ Found: Spensit_pro subscription
  ↓
Database updated: plan_type = 'Professional'
  ↓
Alert: "Professional subscription restored successfully! 🎉"
  ↓
UI updates to show Professional plan
```

### Scenario 2: User with Active Starter Subscription
```
User clicks "Restore Purchases"
  ↓
Checking Apple StoreKit...
  ↓
✅ Found: starterplan subscription
  ↓
Database updated: plan_type = 'Starter'
  ↓
Alert: "Starter subscription restored successfully! 🎉"
  ↓
UI updates to show Starter plan
```

### Scenario 3: User with No Active Subscriptions
```
User clicks "Restore Purchases"
  ↓
Checking Apple StoreKit...
  ↓
❌ No active subscriptions found
  ↓
Alert: "No active subscriptions found"
  ↓
UI remains unchanged
```

### Scenario 4: User on Web Platform
```
User clicks "Restore Purchases"
  ↓
Platform check: Web
  ↓
Alert: "Restore purchases is only available on iOS and Android devices."
  ↓
No action taken
```

---

## 📊 Key Improvements

### Before vs After

| Aspect | Before | After |
|--------|--------|-------|
| **Plan Detection** | ❌ Hardcoded to Professional | ✅ Detects both Starter and Professional |
| **Product IDs** | ❌ Only checked one product | ✅ Checks both product IDs |
| **Database Update** | ❌ Always set to Professional | ✅ Sets to actual restored plan |
| **User Feedback** | ❌ Generic message | ✅ Shows which plan was restored |
| **Priority** | ❌ No priority logic | ✅ Professional has priority |

### Benefits

1. ✅ **Accurate Restoration**: Restores the actual plan user has
2. ✅ **Dual Plan Support**: Works for both Starter and Professional
3. ✅ **Priority Logic**: Professional plan takes precedence if both exist
4. ✅ **Better Feedback**: User knows which plan was restored
5. ✅ **Database Sync**: Database matches Apple subscription state
6. ✅ **Platform Check**: Only runs on native platforms

---

## 🧪 Testing Checklist

### iOS - Professional Subscription
- [ ] User has active Professional subscription in Apple
- [ ] User's database shows no plan or wrong plan
- [ ] Click "Restore Purchases"
- [ ] ✅ Service queries Apple StoreKit
- [ ] ✅ Finds Spensit_pro subscription
- [ ] ✅ Database updates to `plan_type = 'Professional'`
- [ ] ✅ UI shows Professional plan
- [ ] ✅ Alert: "Professional subscription restored successfully! 🎉"

### iOS - Starter Subscription
- [ ] User has active Starter subscription in Apple
- [ ] User's database shows no plan or wrong plan
- [ ] Click "Restore Purchases"
- [ ] ✅ Service queries Apple StoreKit
- [ ] ✅ Finds starterplan subscription
- [ ] ✅ Database updates to `plan_type = 'Starter'`
- [ ] ✅ UI shows Starter plan
- [ ] ✅ Alert: "Starter subscription restored successfully! 🎉"

### iOS - No Subscription
- [ ] User has no active subscriptions in Apple
- [ ] Click "Restore Purchases"
- [ ] ✅ Service queries Apple StoreKit
- [ ] ✅ No subscriptions found
- [ ] ✅ Database unchanged
- [ ] ✅ Alert: "No active subscriptions found"

### iOS - Both Subscriptions (Edge Case)
- [ ] User somehow has both Starter and Professional active
- [ ] Click "Restore Purchases"
- [ ] ✅ Professional takes priority
- [ ] ✅ Database updates to `plan_type = 'Professional'`

### Web Platform
- [ ] Open page in web browser
- [ ] Click "Restore Purchases"
- [ ] ✅ Alert: "Restore purchases is only available on iOS and Android devices."
- [ ] ✅ No API calls made

### Error Handling
- [ ] Simulate StoreKit error
- [ ] ✅ Catch error gracefully
- [ ] ✅ Alert: "Failed to restore purchases. Please try again."
- [ ] ✅ Console logs error details

---

## 🔍 Technical Details

### Product ID Mapping
```typescript
const PRODUCT_IDS = {
  ios: {
    starter: 'starterplan',      // Spensit Starter
    pro: 'Spensit_pro',          // Spensit Pro
  },
  android: {
    starter: 'com.spensitmobile.app.starter',
    pro: 'com.spensitmobile.app.pro',
  },
}
```

### getCurrentEntitlements() Response
```typescript
{
  responseCode: 0,  // 0 = success
  responseMessage: "Success",
  data: [
    {
      productIdentifier: "Spensit_pro" | "starterplan",
      // ... other transaction details
    }
  ]
}
```

### Restore Result Type
```typescript
{
  success: boolean,
  planType: 'Starter' | 'Professional' | null,
  message: string
}
```

---

## 📝 Summary

### What Changed
1. **Service Layer**: Added `restorePurchases()` method to check both Starter and Professional subscriptions
2. **Subscription Page**: Updated `handleRestore()` to use new service method and restore correct plan type
3. **Database Update**: Now sets `plan_type` dynamically based on what Apple returns
4. **User Feedback**: Shows which specific plan was restored

### Key Features
- ✅ Supports both Starter and Professional plans
- ✅ Queries Apple StoreKit for active subscriptions
- ✅ Professional plan has priority if both exist
- ✅ Updates database with correct plan type
- ✅ Shows plan-specific success message
- ✅ Platform-aware (iOS/Android only)

### Use Cases
1. **User reinstalls app**: Restore purchases to get plan back
2. **User switches devices**: Restore purchases on new device
3. **Database out of sync**: Restore to sync with Apple
4. **Wrong plan in database**: Restore to fix plan type

---

**Status**: ✅ Complete - Restore purchases now uses Apple flow and supports both plans
**Date**: December 17, 2025
**Package**: `@squareetlabs/capacitor-subscriptions`
**Methods Used**: `getCurrentEntitlements()`, `getActiveSubscriptions()`
