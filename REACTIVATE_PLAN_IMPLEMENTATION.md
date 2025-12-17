# Reactivate Plan Implementation - Dual Plan Support

## ✅ Implementation Complete

### 🎯 Objective
Implement Apple Capacitor payment for users with no active plan to reactivate their subscription using either **Starter** or **Professional** plan based on their previous plan type or selection.

### 📱 New Product Added
- **Product Name**: Spensit Starter
- **Product ID**: `starterplan`
- **Reference Name**: Spensit Starter
- **Subscription Group ID**: `21860195` (same group as Professional)
- **Platform**: iOS (App Store Connect)

---

## 🔧 Technical Changes

### 1. **Updated Capacitor Subscriptions Service**

#### File: `/lib/subscriptions/capacitor-subscriptions-service.ts`

**Added Starter Plan Support:**
```typescript
const PRODUCT_IDS = {
  ios: {
    starter: 'starterplan',        // NEW: Spensit Starter
    pro: 'Spensit_pro',            // Existing: Spensit Pro
  },
  android: {
    starter: 'com.spensitmobile.app.starter',  // NEW
    pro: 'com.spensitmobile.app.pro',          // Existing
  },
}

// Both products are in Subscription Group ID: 21860195
```

**Updated Methods to Accept Plan Type:**
```typescript
// All methods now accept optional planType parameter
private getProductId(planType: 'Starter' | 'Professional' = 'Professional'): string

async getProductDetails(planType: 'Starter' | 'Professional' = 'Professional'): Promise<Product | null>

async getLatestTransaction(planType: 'Starter' | 'Professional' = 'Professional'): Promise<Transaction | null>

async purchaseSubscription(planType: 'Starter' | 'Professional' = 'Professional'): Promise<{...}>
```

### 2. **Updated Subscription Page**

#### File: `/app/subscriptions/page.tsx`

**Enhanced handlePurchase Function:**
```typescript
const handlePurchase = useCallback(async (planTypeOverride?: 'Starter' | 'Professional') => {
  // Determine which plan to purchase
  // Priority: planTypeOverride > showUpgradeFeatures (Pro) > isDowngradeMode (Starter) > default (Pro)
  let targetPlanType: 'Starter' | 'Professional'
  
  if (planTypeOverride) {
    targetPlanType = planTypeOverride
  } else if (showUpgradeFeatures) {
    targetPlanType = 'Professional'
  } else if (isDowngradeMode) {
    targetPlanType = 'Starter'
  } else {
    targetPlanType = 'Professional'
  }

  // Purchase with correct plan type
  const result = await subscriptionsService.purchaseSubscription(targetPlanType)
  
  // Update database with purchased plan type
  await supabase.from('newplanstatus').upsert({
    brand_id: profile.brand_id,
    plan_type: targetPlanType,  // Dynamic based on purchase
    active: true,
  })
}, [profile?.brand_id, showUpgradeFeatures, isDowngradeMode])
```

**Reactivate Plan Button Logic:**
```typescript
<Button
  onClick={() => {
    // Determine which plan to reactivate
    let reactivatePlanType: 'Starter' | 'Professional'
    
    if (isDowngradeMode && previousPlanType === 'Professional') {
      // User is downgrading from Professional to Starter
      reactivatePlanType = 'Starter'
    } else if (previousPlanType === 'Professional') {
      // Reactivate previous Professional plan
      reactivatePlanType = 'Professional'
    } else if (previousPlanType === 'Starter') {
      // Reactivate previous Starter plan
      reactivatePlanType = 'Starter'
    } else {
      // Default to Starter for new users
      reactivatePlanType = 'Starter'
    }
    
    handlePurchase(reactivatePlanType)
  }}
>
  {isDowngradeMode && previousPlanType === 'Professional' 
    ? 'Subscribe to Starter' 
    : `Reactivate ${previousPlanType || 'Starter'} Plan`}
</Button>
```

---

## 🎨 UI Flow

### Scenario 1: User with No Active Plan (Previous Plan: Professional)
```
┌─────────────────────────────────────────┐
│  ← Back                                 │
├─────────────────────────────────────────┤
│  Previous Plan: Professional            │
│  No Active Plan                         │
│  Monthly                                │
├─────────────────────────────────────────┤
│  [Billing]  [Account]                   │
├─────────────────────────────────────────┤
│  [Reactivate Professional Plan] ←───────┤ Charges for Professional
├─────────────────────────────────────────┤
│  [View Pricing]                         │
└─────────────────────────────────────────┘
```

### Scenario 2: User with No Active Plan (Previous Plan: Starter)
```
┌─────────────────────────────────────────┐
│  ← Back                                 │
├─────────────────────────────────────────┤
│  Previous Plan: Starter                 │
│  No Active Plan                         │
│  Monthly                                │
├─────────────────────────────────────────┤
│  [Billing]  [Account]                   │
├─────────────────────────────────────────┤
│  [Reactivate Starter Plan] ←────────────┤ Charges for Starter
├─────────────────────────────────────────┤
│  [View Pricing]                         │
└─────────────────────────────────────────┘
```

### Scenario 3: Downgrade Mode (Professional → Starter)
```
┌─────────────────────────────────────────┐
│  ← Back                    [Downgrade]  │
├─────────────────────────────────────────┤
│  Previous Plan: Professional            │
│  Starter                                │
│  Monthly                                │
├─────────────────────────────────────────┤
│  [Billing]  [Account]                   │
├─────────────────────────────────────────┤
│  [Subscribe to Starter] ←───────────────┤ Charges for Starter
│  [Change Plan]                          │
│  [View Pricing]                         │
└─────────────────────────────────────────┘
```

---

## 🔄 Purchase Flow

### Reactivate Plan Flow
```
1. User clicks "Reactivate Plan"
   ↓
2. Determine plan type:
   - If previousPlanType === 'Professional' → Reactivate Professional
   - If previousPlanType === 'Starter' → Reactivate Starter
   - If no previous plan → Default to Starter
   ↓
3. Call handlePurchase(reactivatePlanType)
   ↓
4. Capacitor Subscriptions initiates Apple payment
   - Product ID: 'starterplan' OR 'Spensit_pro'
   - Subscription Group: 21860195
   ↓
5. User completes payment in Apple StoreKit
   ↓
6. On success:
   - Update Supabase newplanstatus table
   - Set plan_type to purchased plan ('Starter' or 'Professional')
   - Set active = true
   ↓
7. UI updates to show active plan
```

### Downgrade Flow (Professional → Starter)
```
1. User has Professional plan (expired or active)
   ↓
2. User clicks "Downgrade" button
   ↓
3. isDowngradeMode = true
   ↓
4. UI shows Starter plan features
   ↓
5. User clicks "Subscribe to Starter"
   ↓
6. handlePurchase('Starter') is called
   ↓
7. Apple payment for 'starterplan' product
   ↓
8. Database updated to plan_type = 'Starter'
```

---

## 📊 Plan Type Logic

### Priority Order for Purchase
```typescript
1. planTypeOverride (explicit parameter)
   ↓
2. showUpgradeFeatures (user clicked upgrade from Starter)
   → Purchase: Professional
   ↓
3. isDowngradeMode (user clicked downgrade from Professional)
   → Purchase: Starter
   ↓
4. Default
   → Purchase: Professional
```

### Reactivate Button Logic
```typescript
if (isDowngradeMode && previousPlanType === 'Professional') {
  // Downgrading: Subscribe to Starter
  planType = 'Starter'
  buttonText = 'Subscribe to Starter'
} else if (previousPlanType === 'Professional') {
  // Reactivate Professional
  planType = 'Professional'
  buttonText = 'Reactivate Professional Plan'
} else if (previousPlanType === 'Starter') {
  // Reactivate Starter
  planType = 'Starter'
  buttonText = 'Reactivate Starter Plan'
} else {
  // New user: Default to Starter
  planType = 'Starter'
  buttonText = 'Reactivate Starter Plan'
}
```

---

## 🧪 Testing Checklist

### Starter Plan Purchase
- [ ] User with no plan can purchase Starter
- [ ] User with previous Starter can reactivate Starter
- [ ] Database updates to `plan_type = 'Starter'`
- [ ] Correct product ID used: `starterplan`
- [ ] Starter features displayed after purchase

### Professional Plan Purchase
- [ ] User with no plan can purchase Professional
- [ ] User with previous Professional can reactivate Professional
- [ ] User with Starter can upgrade to Professional
- [ ] Database updates to `plan_type = 'Professional'`
- [ ] Correct product ID used: `Spensit_pro`
- [ ] Professional features displayed after purchase

### Downgrade Flow
- [ ] User with Professional can downgrade to Starter
- [ ] Downgrade button shows "Downgrade" in header
- [ ] Starter features shown in downgrade mode
- [ ] "Subscribe to Starter" button visible
- [ ] "Change Plan" button allows switching back
- [ ] Database updates to `plan_type = 'Starter'` after purchase

### UI States
- [ ] "No Active Plan" shows reactivate button
- [ ] Previous plan type displayed correctly
- [ ] Button text matches plan being purchased
- [ ] Loading states work correctly
- [ ] Success/error alerts show correct plan name

---

## 📝 Database Schema

### newplanstatus Table
```sql
{
  brand_id: string,
  plan_type: 'Starter' | 'Professional',  -- Updated dynamically
  active: boolean,
  updated_at: timestamp
}
```

---

## 🎯 Key Features

1. ✅ **Dual Plan Support**: Both Starter and Professional plans
2. ✅ **Smart Reactivation**: Reactivates user's previous plan type
3. ✅ **Downgrade Support**: Professional users can downgrade to Starter
4. ✅ **Upgrade Support**: Starter users can upgrade to Professional
5. ✅ **Dynamic Pricing**: Correct product ID based on plan type
6. ✅ **Database Sync**: Plan type always matches purchase
7. ✅ **Same Subscription Group**: Both plans in group 21860195

---

## 🚀 Production Checklist

### App Store Connect
- [ ] Verify `starterplan` product is created
- [ ] Verify `Spensit_pro` product exists
- [ ] Both products in Subscription Group ID: `21860195`
- [ ] Pricing configured for both plans
- [ ] Products approved and active

### Code Deployment
- [ ] Service updated with both product IDs
- [ ] Subscription page handles both plan types
- [ ] Database updates correctly for both plans
- [ ] Error handling for both purchase flows

### Testing
- [ ] Test Starter purchase on real device
- [ ] Test Professional purchase on real device
- [ ] Test downgrade flow
- [ ] Test upgrade flow
- [ ] Test reactivate for both plan types
- [ ] Verify database updates correctly

---

**Status**: ✅ Complete - Dual plan support implemented
**Date**: December 17, 2025
**Products**: 
- Starter: `starterplan`
- Professional: `Spensit_pro`
- Group: `21860195`
