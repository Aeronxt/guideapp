# Optimized Data Fetching for Supabase

This directory contains optimized data fetching utilities following Supabase best practices.

## Overview

The data fetching system implements:

1. ✅ **Single Authentication** - Auth happens once at signin, no re-authentication on pages
2. ✅ **Brand-Scoped Queries** - All queries automatically filter by the logged-in user's `brand_id`
3. ✅ **Built-in Caching** - Intelligent caching layer to minimize database queries
4. ✅ **Batch Queries** - Related data fetched together to reduce roundtrips
5. ✅ **TypeScript Support** - Full type safety with Supabase generated types
6. ✅ **Automatic Cache Invalidation** - Mutations automatically clear relevant caches

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     React Components                         │
│  (Uses hooks like useBrandQuery, useDashboardQuery, etc.)   │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   React Hooks Layer                          │
│         (hooks/use-brand-query.ts)                          │
│  - useBrandQuery: Generic brand-scoped queries              │
│  - useDashboardQuery: Optimized dashboard data              │
│  - useOrdersQuery: Optimized orders page data               │
│  - useCustomersQuery: Optimized customers data              │
│  - useBrandMutation: Insert/Update/Delete with cache clear  │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│               Query Utils Layer                              │
│         (lib/data-fetching/query-utils.ts)                  │
│  - brandQuery: Core query with brand_id filtering           │
│  - batchBrandQueries: Parallel query execution              │
│  - fetchDashboardData: Dashboard-specific batch              │
│  - brandInsert/Update/Delete: Mutations with cache mgmt     │
│  - Cache Management: In-memory cache with TTL               │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                  Supabase Client                             │
│        (integrations/supabase/client.ts)                    │
│  - Single instance shared across the app                    │
│  - Handles auth sessions automatically                      │
└─────────────────────────────────────────────────────────────┘
```

## Usage Guide

### 1. Basic Query Hook

The simplest way to fetch brand-scoped data:

```tsx
import { useBrandQuery } from '@/hooks/use-brand-query';

function OrdersPage() {
  const { data, loading, error, refetch } = useBrandQuery('orders', {
    orderBy: { column: 'created_at', ascending: false },
    limit: 10
  });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      {data?.map(order => (
        <div key={order.id}>{order.customer_name}</div>
      ))}
      <button onClick={() => refetch()}>Refresh</button>
    </div>
  );
}
```

**Key Benefits:**
- ✅ Automatically uses logged-in user's `brand_id`
- ✅ Built-in caching (5 minute default)
- ✅ Loading and error states included
- ✅ Manual refetch capability

### 2. Optimized Page Queries

For common pages, use specialized hooks that batch related data:

```tsx
import { useDashboardQuery } from '@/hooks/use-brand-query';

function Dashboard() {
  const { data, loading, error, refetch } = useDashboardQuery();

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div>Error loading data</div>;

  const { orders, customers, products, clothes, recentOrders } = data;

  return (
    <div>
      <h1>Total Orders: {orders.length}</h1>
      <h1>Total Customers: {customers.length}</h1>
      {/* ... */}
    </div>
  );
}
```

**Available optimized hooks:**
- `useDashboardQuery()` - Dashboard page data
- `useOrdersQuery()` - Orders page data
- `useCustomersQuery()` - Customers page data
- `useInventoryQuery()` - Items/Inventory page data

### 3. Mutations (Insert, Update, Delete)

Use the mutation hook for creating, updating, or deleting records:

```tsx
import { useBrandMutation } from '@/hooks/use-brand-query';

function CreateOrderForm() {
  const { insert, loading, error } = useBrandMutation('orders');

  const handleSubmit = async (formData) => {
    const { data, error } = await insert({
      customer_name: formData.name,
      amount: formData.amount,
      status: 'pending'
      // brand_id is automatically added
    });

    if (error) {
      console.error('Failed to create order:', error);
      return;
    }

    console.log('Order created:', data);
    // Cache is automatically invalidated for 'orders' table
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Order'}
      </button>
    </form>
  );
}
```

### 4. Advanced Filtering and Options

```tsx
const { data, loading, refetch } = useBrandQuery('orders', {
  // Enable/disable automatic fetching
  enabled: true,
  
  // Cache duration (default: 5 minutes)
  cacheDuration: 3 * 60 * 1000, // 3 minutes
  
  // Additional filters
  filters: {
    status: 'pending',
    payment_status: 'paid'
  },
  
  // Ordering
  orderBy: {
    column: 'created_at',
    ascending: false
  },
  
  // Limit results
  limit: 50,
  
  // Select specific columns
  select: 'id, customer_name, amount, status',
  
  // Dependencies to trigger refetch
  dependencies: [someState]
});
```

### 5. Direct Query Utils (Advanced)

For more control, use the query utils directly:

```tsx
import { brandQuery, batchBrandQueries, clearCache } from '@/lib/data-fetching/query-utils';

async function fetchData() {
  // Single query
  const { data, error } = await brandQuery('orders', brandId, {
    filters: { status: 'pending' },
    cache: true
  });

  // Batch queries (parallel execution)
  const [orders, customers] = await batchBrandQueries(brandId, [
    { table: 'orders', options: { limit: 10 } },
    { table: 'clientcustomers', options: {} }
  ]);

  // Clear cache manually
  clearCache('orders', brandId); // Clear specific table
  clearCache(); // Clear all cache
}
```

## Caching Strategy

### Cache Behavior

1. **Default TTL**: 5 minutes
2. **Cache Key**: Generated from `table:brandId:filters`
3. **Automatic Invalidation**: Mutations clear relevant caches
4. **Manual Invalidation**: Use `refetch()` or `clearCache()`

### Cache Configuration by Page

| Page | Table | Cache Duration | Rationale |
|------|-------|----------------|-----------|
| Dashboard | orders | 2 minutes | Frequently updated |
| Dashboard | customers | 5 minutes | Less frequently updated |
| Dashboard | recent orders | 1 minute | Real-time importance |
| Orders | orders | 1 minute | Active page, needs fresh data |
| Customers | customers | 3 minutes | Moderate update frequency |
| Items | clothes/products | 5 minutes | Stable data |

## Best Practices

### ✅ DO

1. **Use the hooks in components:**
   ```tsx
   const { data, loading } = useBrandQuery('orders');
   ```

2. **Let the hooks manage brand_id:**
   ```tsx
   // ✅ Good - brand_id is automatic
   const { data } = useBrandQuery('orders');
   ```

3. **Use optimized page hooks when available:**
   ```tsx
   // ✅ Good - batched queries
   const { data } = useDashboardQuery();
   ```

4. **Invalidate cache after mutations:**
   ```tsx
   const { insert } = useBrandMutation('orders');
   await insert(data); // Cache automatically cleared
   ```

5. **Use dependencies for conditional refetching:**
   ```tsx
   useBrandQuery('orders', {
     dependencies: [statusFilter, dateRange]
   });
   ```

### ❌ DON'T

1. **Don't manually add brand_id to queries:**
   ```tsx
   // ❌ Bad - brand_id handled automatically
   supabase.from('orders').select('*').eq('brand_id', brandId);
   ```

2. **Don't fetch data without checking profile:**
   ```tsx
   // ❌ Bad
   useEffect(() => {
     fetchOrders(brand?.id); // Might be null
   }, []);
   
   // ✅ Good - hook handles this
   const { data } = useBrandQuery('orders');
   ```

3. **Don't create multiple instances for the same data:**
   ```tsx
   // ❌ Bad - multiple hooks for same data
   const orders1 = useBrandQuery('orders');
   const orders2 = useBrandQuery('orders');
   
   // ✅ Good - fetch once, pass down via props
   const { data: orders } = useBrandQuery('orders');
   ```

## Migration Guide

### Before (Old Pattern)

```tsx
const [orders, setOrders] = useState([]);
const [loading, setLoading] = useState(true);
const { brand } = useAuth();

const fetchOrders = async () => {
  if (!brand?.id) return;
  
  try {
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('brand_id', brand.id);
    
    if (error) throw error;
    setOrders(data || []);
  } catch (error) {
    console.error(error);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  if (brand?.id) {
    fetchOrders();
  }
}, [brand?.id]);
```

### After (New Pattern)

```tsx
const { data: orders, loading } = useBrandQuery('orders');
```

**Benefits of migration:**
- ✅ 90% less code
- ✅ Automatic caching
- ✅ Built-in error handling
- ✅ Consistent brand_id filtering
- ✅ Better TypeScript support

## Performance Tips

1. **Use batch queries for related data:**
   ```tsx
   // Instead of multiple hooks
   const { data: orders } = useBrandQuery('orders');
   const { data: customers } = useBrandQuery('customers');
   
   // Use batched query
   const { data } = useDashboardQuery();
   ```

2. **Adjust cache duration based on data volatility:**
   ```tsx
   // Real-time data - short cache
   useBrandQuery('orders', { cacheDuration: 1 * 60 * 1000 });
   
   // Static data - long cache
   useBrandQuery('products', { cacheDuration: 10 * 60 * 1000 });
   ```

3. **Use selective fetching:**
   ```tsx
   // Fetch only needed columns
   useBrandQuery('orders', {
     select: 'id, customer_name, amount, status'
   });
   ```

4. **Disable unnecessary queries:**
   ```tsx
   const [showDetails, setShowDetails] = useState(false);
   
   useBrandQuery('order_details', {
     enabled: showDetails // Only fetch when needed
   });
   ```

## Troubleshooting

### Data not updating after mutation

**Solution:** The cache is automatically cleared. If issues persist:
```tsx
const { refetch } = useBrandQuery('orders');
// After mutation
await insert(data);
refetch(); // Force refetch
```

### "Brand ID is required" error

**Cause:** User not authenticated or profile not loaded

**Solution:** The hooks handle this automatically. Check auth context:
```tsx
const { profile } = useAuth();
console.log('Profile:', profile); // Should have brand_id
```

### Stale data showing

**Cause:** Cache not expiring or manual cache clear needed

**Solution:**
```tsx
import { clearCache } from '@/lib/data-fetching/query-utils';

// Clear specific table
clearCache('orders', brandId);

// Clear all cache
clearCache();
```

## Testing

```tsx
import { renderHook, waitFor } from '@testing-library/react';
import { useBrandQuery } from '@/hooks/use-brand-query';

test('fetches orders for brand', async () => {
  const { result } = renderHook(() => useBrandQuery('orders'));
  
  expect(result.current.loading).toBe(true);
  
  await waitFor(() => {
    expect(result.current.loading).toBe(false);
  });
  
  expect(result.current.data).toBeDefined();
  expect(result.current.error).toBeNull();
});
```

## API Reference

### Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useBrandQuery(table, options)` | Generic brand-scoped query | `{ data, loading, error, refetch }` |
| `useBrandQuerySingle(table, id, options)` | Fetch single record | `{ data, loading, error, refetch }` |
| `useDashboardQuery(options)` | Optimized dashboard data | `{ data, loading, error, refetch }` |
| `useOrdersQuery(options)` | Optimized orders page | `{ data, loading, error, refetch }` |
| `useCustomersQuery(options)` | Optimized customers page | `{ data, loading, error, refetch }` |
| `useInventoryQuery(options)` | Optimized inventory page | `{ data, loading, error, refetch }` |
| `useBrandMutation(table)` | Insert/Update/Delete | `{ insert, update, remove, loading, error }` |

### Query Utils

| Function | Purpose |
|----------|---------|
| `brandQuery(table, brandId, options)` | Core query function |
| `batchBrandQueries(brandId, queries)` | Batch multiple queries |
| `brandInsert(table, brandId, data)` | Insert with brand_id |
| `brandUpdate(table, brandId, id, data)` | Update with cache clear |
| `brandDelete(table, brandId, id)` | Delete with cache clear |
| `clearCache(table?, brandId?)` | Manual cache invalidation |

## Support

For issues or questions:
1. Check this documentation
2. Review the TypeScript types in the code
3. Check console logs for cache hits/misses
4. Use React DevTools to inspect hook state

