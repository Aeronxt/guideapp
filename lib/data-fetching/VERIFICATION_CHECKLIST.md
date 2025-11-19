# Verification Checklist

Use this checklist to verify the implementation is working correctly.

## ✅ Phase 1: Setup Verification

### 1.1 Files Created
- [ ] `lib/data-fetching/query-utils.ts` exists
- [ ] `hooks/use-brand-query.ts` exists
- [ ] `lib/data-fetching/README.md` exists
- [ ] `lib/data-fetching/MIGRATION_EXAMPLES.md` exists
- [ ] `IMPLEMENTATION_SUMMARY.md` exists
- [ ] `lib/data-fetching/QUICKSTART.md` exists

### 1.2 No Linting Errors
Run:
```bash
npm run lint
# or
npx eslint lib/data-fetching hooks/use-brand-query.ts
```

Expected: ✅ No errors

## ✅ Phase 2: Authentication Verification

### 2.1 Check Auth Context
```tsx
// In any component
import { useAuth } from '@/contexts/UnifiedAuthContext';

const { user, profile, brand } = useAuth();
console.log({
  userId: user?.id,
  brandId: profile?.brand_id,
  brandName: brand?.name
});
```

Expected Output:
```
{
  userId: "abc-123-...",
  brandId: "brand-xyz-...",
  brandName: "Your Brand Name"
}
```

✅ Pass if:
- user.id exists
- profile.brand_id exists
- Data persists across page navigation

### 2.2 Verify No Re-Authentication

1. Sign in at `/auth/signin`
2. Navigate to `/dashboard`
3. Navigate to `/customers`
4. Navigate to `/orders`

Expected: ✅ No sign-in prompts between pages

Check console:
```
✅ Should see: "Using cached auth data"
❌ Should NOT see: "Signed in" or "Auth initialized" on each page
```

## ✅ Phase 3: Data Fetching Verification

### 3.1 Test Basic Query

Create test component:
```tsx
'use client'

import { useBrandQuery } from '@/hooks/use-brand-query';

export default function TestPage() {
  const { data, loading, error } = useBrandQuery('clientcustomers');

  return (
    <div className="p-8">
      <h1>Test Query</h1>
      <pre>{JSON.stringify({ 
        loading, 
        error: error?.message, 
        count: data?.length 
      }, null, 2)}</pre>
    </div>
  );
}
```

Expected in Console:
```
🔍 Fetching clientcustomers for brand: brand-xyz-...
✅ Fetched clientcustomers: 10 records
```

✅ Pass if:
- loading shows true then false
- data contains array of records
- No errors

### 3.2 Test Caching

1. Load page with test component
2. Navigate away
3. Navigate back

Expected in Console (2nd load):
```
✅ Cache hit for clientcustomers
```

✅ Pass if:
- Data loads instantly on 2nd visit
- No database query logged
- "Cache hit" message appears

### 3.3 Test Automatic brand_id Filtering

Check network tab or Supabase logs:

Expected Query:
```sql
SELECT * FROM clientcustomers 
WHERE brand_id = 'brand-xyz-...'
```

✅ Pass if:
- Query includes WHERE brand_id = ...
- Returns only current user's brand data
- No data from other brands visible

## ✅ Phase 4: Mutation Verification

### 4.1 Test Insert

```tsx
import { useBrandMutation } from '@/hooks/use-brand-query';

const { insert, loading, error } = useBrandMutation('clientcustomers');

const handleTest = async () => {
  const result = await insert({
    customer_name: 'Test Customer',
    email_address: 'test@example.com'
  });
  console.log('Insert result:', result);
};
```

Expected:
```
✅ Record created with brand_id automatically added
✅ Cache cleared for clientcustomers
```

✅ Pass if:
- Record created successfully
- brand_id matches current user's brand
- Subsequent query shows new record

### 4.2 Test Cache Invalidation

1. Query customers: `useBrandQuery('clientcustomers')`
2. Insert new customer: `insert({ ... })`
3. Query customers again

Expected:
```
1st query: Cache miss → Database query
Insert: Cache cleared
2nd query: Cache miss (cleared) → Fresh database query
```

✅ Pass if:
- New record appears in list
- Cache was cleared after insert
- Fresh data fetched

## ✅ Phase 5: Performance Verification

### 5.1 Test Parallel Queries

```tsx
import { useDashboardQuery } from '@/hooks/use-brand-query';

const { data, loading } = useDashboardQuery();
```

Check console timing:
```
🔄 Batch fetching 5 queries for brand: brand-xyz-...
✅ Fetched orders: 50 records
✅ Fetched clientcustomers: 10 records
✅ Fetched products: 5 records
✅ Fetched clothes: 20 records
✅ Fetched orders: 10 records
```

✅ Pass if:
- All queries logged nearly simultaneously
- Total time < 1 second
- No sequential delays

### 5.2 Test Cache Performance

1. Load dashboard (first time)
2. Note load time: ____ ms
3. Navigate away and back
4. Note load time: ____ ms

Expected:
```
First load: 500-1000ms
Second load: < 50ms (from cache)
```

✅ Pass if:
- 2nd load is 10x+ faster
- "Cache hit" messages in console

## ✅ Phase 6: Integration Verification

### 6.1 Test with Existing Components

Pick one existing component (e.g., customers page) and refactor:

**Before code size:** ___ lines  
**After code size:** ___ lines  
**Reduction:** ____%

Expected: 70-90% reduction

### 6.2 Test Filters and Options

```tsx
const [status, setStatus] = useState('pending');

const { data } = useBrandQuery('orders', {
  filters: { status },
  orderBy: { column: 'created_at', ascending: false },
  limit: 20,
  dependencies: [status]
});
```

Change status dropdown → data should update

✅ Pass if:
- Filtered results shown
- Refetch triggered on status change
- Correct order applied

## ✅ Phase 7: Error Handling Verification

### 7.1 Test No Brand ID

Log out and try to query:

Expected:
```
⚠️ brandQuery: No brandId provided for table orders
```

✅ Pass if:
- No errors thrown
- loading becomes false
- data remains null
- error message provided

### 7.2 Test Network Error

Simulate offline or database error:

Expected:
- Error state set
- User-friendly error message
- No app crash

## ✅ Phase 8: Type Safety Verification

### 8.1 TypeScript Checks

```bash
npm run type-check
# or
npx tsc --noEmit
```

Expected: ✅ No type errors

### 8.2 IDE Autocomplete

Type this in your editor:
```tsx
const { data } = useBrandQuery('orders');
data?.[0].
```

Expected: ✅ Autocomplete shows order fields (customer_name, amount, etc.)

## 📊 Final Scorecard

| Check | Status | Notes |
|-------|--------|-------|
| Files created | ☐ | |
| No linting errors | ☐ | |
| Auth works | ☐ | |
| No re-auth on pages | ☐ | |
| Basic query works | ☐ | |
| Caching works | ☐ | |
| brand_id auto-filter | ☐ | |
| Insert works | ☐ | |
| Cache invalidation | ☐ | |
| Parallel queries | ☐ | |
| Performance improved | ☐ | |
| Filters work | ☐ | |
| Error handling | ☐ | |
| Type safety | ☐ | |

## 🎯 Success Criteria

**Minimum (MVP):**
- ✅ At least 10/14 checks pass
- ✅ Core query and mutation work
- ✅ No authentication issues

**Recommended:**
- ✅ 12/14 checks pass
- ✅ Caching verified
- ✅ Performance improvements measurable

**Excellent:**
- ✅ 14/14 checks pass
- ✅ All features working
- ✅ Ready for production

## 🐛 Common Issues & Fixes

### Issue: "Brand ID is required"
**Fix:** Ensure user is logged in and profile loaded:
```tsx
const { profile } = useAuth();
if (!profile?.brand_id) {
  return <div>Loading profile...</div>;
}
```

### Issue: Cache not working
**Fix:** Check cache duration and browser console:
```tsx
useBrandQuery('orders', {
  cacheDuration: 5 * 60 * 1000 // Explicit duration
});
```

### Issue: Type errors
**Fix:** Ensure you've run `npm run generate:types` or similar to generate Supabase types

### Issue: Data not updating
**Fix:** Use refetch or check mutations are clearing cache:
```tsx
const { refetch } = useBrandQuery('orders');
refetch(); // Force fresh data
```

## ✅ Verification Complete

Date: ________________  
Verified by: ________________  
Status: ☐ Pass ☐ Fail ☐ Partial

Notes:
_______________________________________
_______________________________________
_______________________________________

---

**Next Steps:**
- [ ] Document any issues found
- [ ] Create tickets for fixes needed
- [ ] Begin migration of components
- [ ] Monitor production performance

