# Subscription Plan Type Implementation

## Overview
This document explains how plan type display works in the `/subscriptions` page and clarifies the separation between RevenueCat (payment gateway) and Supabase (plan type source of truth).

## Architecture

### 1. **Plan Type Display** (Source of Truth: Supabase)
- **Table**: `newplanstatus`
- **Query**: Fetches `plan_type` where `brand_id` matches and `active = true`
- **Values**: `'Starter'` or `'Professional'`
- **State**: Stored in `dbPlanType` state variable
- **Display**: Shown as the main plan name on line 462 of `/app/subscriptions/page.tsx`

### 2. **RevenueCat Role** (Payment Gateway Only)
- **Purpose**: Payment processing and purchase flows
- **Key Variable**: `hasProAccess` - checks if user has active entitlement
- **NOT Used For**: Determining plan type display text
- **Used For**: 
  - Showing/hiding subscription UI
  - Processing purchases
  - Managing billing through Customer Center

### 3. **Data Flow**

```
User Subscription Status
│
├─ RevenueCat (Payment Gateway)
│  └─ hasProAccess: boolean
│     └─ Determines if user has paid subscription
│
└─ Supabase (Plan Type Source)
   └─ newplanstatus table
      └─ plan_type: 'Starter' | 'Professional'
         └─ Displayed as plan name to user
```

## Implementation Details

### Supabase Query (Lines 150-247)
```typescript
const { data, error } = await (supabase as any)
  .from('newplanstatus')
  .select('plan_type, updated_at, brand_id, active')
  .eq('brand_id', brandId)
  .eq('active', true)
  .order('updated_at', { ascending: false })
  .limit(1)
```

### Plan Type Display (Line 462)
```tsx
{/* ✅ PLAN NAME: Displayed from Supabase newplanstatus table */}
<h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-3">
  {planName}
</h1>
```

Where `planName` is directly set from `dbPlanType` which comes from Supabase.

## Key Variables

| Variable | Source | Purpose |
|----------|--------|---------|
| `dbPlanType` | Supabase `newplanstatus` | Plan type text display |
| `hasProAccess` | RevenueCat entitlements | Payment status check |
| `planName` | `dbPlanType` | Displayed plan name |
| `billingRenewalDate` | Calculated from Supabase `updated_at` | Renewal date display |

## Important Notes

1. **Single Source of Truth**: Plan type text ALWAYS comes from Supabase `newplanstatus` table
2. **RevenueCat Separation**: RevenueCat is used purely as a payment gateway, not for plan status
3. **No Fallbacks**: If `dbPlanType` is null, an error state is shown rather than defaulting to 'Starter'
4. **Loading States**: Proper loading states ensure plan data is fetched before display

## Testing

To verify this implementation:

1. Check that plan name displays correctly from `newplanstatus` table
2. Verify that changing plan type in Supabase updates the display
3. Confirm RevenueCat payment flows work independently of plan type display
4. Test that `hasProAccess` correctly gates subscription features

## Future Routing

As mentioned in the task, RevenueCat SDK and plans will be routed later. This implementation focuses solely on ensuring the plan type text is controlled by Supabase, not RevenueCat.
