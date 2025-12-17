# Plan Type Debugging Guide

## Issue: Professional Plan Showing as Starter

This guide helps debug why a brand with `plan_type = 'Professional'` in the `newplanstatus` table might display as "Starter" on the subscription page.

## Critical Fixes Applied

### 1. **Error Handling Bug (FIXED)**
**Problem**: Error handlers were setting `dbPlanType` to `null`, overriding the value from auth context.

**Location**: `/app/subscriptions/page.tsx` lines 190-202, 204-216, 252-262

**Fix**: Now checks if `dbPlanType` is already set before overriding it.

```typescript
// BEFORE (Bug):
if (error) {
  setDbPlanType(null) // ❌ Always overwrites, even if authPlanType was set
  return
}

// AFTER (Fixed):
if (error) {
  if (!dbPlanType) {
    setDbPlanType(null) // ✅ Only set to null if not already set
  } else {
    console.log('✅ Keeping dbPlanType from auth context:', dbPlanType)
  }
  return
}
```

## Data Flow Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    PLAN TYPE DATA FLOW                       │
└─────────────────────────────────────────────────────────────┘

1. User logs in
   │
   ├─► UnifiedAuthContext.fetchUserData()
   │   │
   │   ├─► Query: newplanstatus table
   │   │   WHERE brand_id = profile.brand_id
   │   │   AND active = true
   │   │   ORDER BY updated_at DESC
   │   │   LIMIT 1
   │   │
   │   ├─► Extract: plan_type ('Starter' or 'Professional')
   │   │
   │   └─► Store in:
   │       - authData.planType (context state)
   │       - sessionStorage (cache)
   │
   └─► /subscriptions page loads
       │
       ├─► Gets authPlanType from useAuth()
       │   (Already fetched from newplanstatus)
       │
       ├─► Sets dbPlanType = authPlanType
       │   (Lines 166-169)
       │
       ├─► Queries newplanstatus again for renewal date
       │   (Lines 181-186)
       │
       └─► Displays: {planName} = dbPlanType || authPlanType
           (Line 462)
```

## Debugging Steps

### Step 1: Check Database Value
```sql
-- Run this query in Supabase SQL Editor
SELECT 
  brand_id, 
  plan_type, 
  active, 
  updated_at,
  created_at
FROM newplanstatus
WHERE brand_id = 'YOUR_BRAND_ID'
ORDER BY updated_at DESC;
```

**Expected Result**: 
- `plan_type` should be exactly `'Professional'` (with capital P)
- `active` should be `true`

### Step 2: Check Browser Console Logs

Look for these log patterns in order:

#### Auth Context Logs (on page load):
```
🔍 [AUTH] Fetching plan type from newplanstatus for brand_id: xxx
✅ [AUTH] Plan type fetched from newplanstatus: Professional
✅ Auth data updated and cached (including plan type)
```

#### Subscription Page Logs:
```
✅ [SUBSCRIPTIONS] Using planType from auth context: Professional
🔍 [SUBSCRIPTIONS] Fetching plan type for brand_id: xxx
🔍 [SUBSCRIPTIONS] Auth planType available: Professional
📊 Query result - data: [{"plan_type":"Professional",...}]
✅ [SUPABASE] Plan type retrieved: Professional
🎯 [SUBSCRIPTIONS] FINAL RENDER CHECK:
  - dbPlanType from local state: Professional
  - authPlanType from auth context: Professional
  - finalPlanType (used for display): Professional
  - planName to display: Professional
```

### Step 3: Check for Common Issues

#### Issue A: Cached Stale Data
**Symptom**: Auth context shows wrong plan type
**Solution**: 
```javascript
// Clear session storage cache
sessionStorage.removeItem('auth_plan_type_cache')
sessionStorage.removeItem('auth_profile_cache')
sessionStorage.removeItem('auth_brand_cache')
// Then refresh page
```

#### Issue B: Multiple Active Plans
**Symptom**: Query returns wrong plan
**Solution**: Check if multiple rows have `active = true`:
```sql
SELECT COUNT(*) 
FROM newplanstatus 
WHERE brand_id = 'YOUR_BRAND_ID' 
AND active = true;
```
Should return 1. If > 1, deactivate old plans:
```sql
UPDATE newplanstatus 
SET active = false 
WHERE brand_id = 'YOUR_BRAND_ID' 
AND plan_type = 'Starter';
```

#### Issue C: Case Sensitivity
**Symptom**: Plan type doesn't match
**Check**: Ensure exact match with capital letters:
- ✅ `'Professional'` (correct)
- ❌ `'professional'` (wrong)
- ❌ `'PROFESSIONAL'` (wrong)

#### Issue D: Whitespace in Database
**Symptom**: Comparison fails
**Solution**: Code already trims, but check database:
```sql
SELECT 
  plan_type,
  LENGTH(plan_type) as length,
  plan_type = 'Professional' as exact_match
FROM newplanstatus
WHERE brand_id = 'YOUR_BRAND_ID';
```

### Step 4: Force Refresh Auth Data

If auth context has stale data, force refresh:
```javascript
// In browser console or add button to UI
const { refreshUserData } = useAuth()
await refreshUserData()
```

## Source of Truth Hierarchy

1. **Primary Source**: `newplanstatus` table
   - Field: `plan_type`
   - Values: `'Starter'` or `'Professional'`
   - Filter: `active = true`

2. **Auth Context Cache**: `authPlanType`
   - Fetched on login
   - Stored in sessionStorage
   - Used as initial value

3. **Local State**: `dbPlanType`
   - Set from authPlanType first
   - Updated from direct query
   - Used for display

4. **Display**: `finalPlanType`
   - Fallback chain: `dbPlanType || authPlanType || 'Starter'`

## Tables NOT Used for Plan Type

These tables/fields are **IGNORED** for plan type display:

- ❌ `profiles.subscription_type` - DEPRECATED, not used
- ❌ `profiles.subscription_active` - Only for old system
- ❌ RevenueCat entitlements - Only for payment status
- ❌ `billing_plans` table - Only for plan definitions

## Testing Checklist

- [ ] Database has correct `plan_type` in `newplanstatus`
- [ ] Only one row with `active = true` per brand
- [ ] Auth context logs show correct plan type
- [ ] Subscription page logs show correct plan type
- [ ] No error logs in console
- [ ] Cache cleared if needed
- [ ] Page displays correct plan name

## Quick Fix Commands

```javascript
// 1. Check current auth state
console.log('Auth planType:', useAuth().planType)

// 2. Check database directly
const { data } = await supabase
  .from('newplanstatus')
  .select('*')
  .eq('brand_id', 'YOUR_BRAND_ID')
  .eq('active', true)
console.log('DB plan:', data)

// 3. Clear cache and refresh
sessionStorage.clear()
window.location.reload()
```

## Contact Points for Updates

If plan type needs to be updated:

1. **Update Database**:
   ```sql
   UPDATE newplanstatus 
   SET plan_type = 'Professional', updated_at = NOW()
   WHERE brand_id = 'YOUR_BRAND_ID' AND active = true;
   ```

2. **Clear Cache**: User must log out and log back in, or:
   ```javascript
   await refreshUserData()
   ```

3. **Verify**: Check subscription page displays new plan type
