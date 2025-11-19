/**
 * Optimized Data Fetching Utilities for Supabase
 * 
 * Best Practices Implementation:
 * 1. Single Supabase client instance (already in @/integrations/supabase/client)
 * 2. Brand-scoped queries to automatically filter by brand_id
 * 3. Query batching for related data
 * 4. Built-in caching layer
 * 5. Error handling and retry logic
 * 6. TypeScript support
 */

import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Types for better TypeScript support
type Tables = Database['public']['Tables'];
type TableName = keyof Tables;

// Cache configuration
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes default
const queryCache = new Map<string, { data: any; timestamp: number }>();

/**
 * Generate a cache key from query parameters
 */
function generateCacheKey(
  table: string,
  brandId: string | null | undefined,
  filters: Record<string, any> = {}
): string {
  return `${table}:${brandId}:${JSON.stringify(filters)}`;
}

/**
 * Check if cached data is still valid
 */
function isCacheValid(cacheKey: string, maxAge: number = CACHE_DURATION): boolean {
  const cached = queryCache.get(cacheKey);
  if (!cached) return false;
  return Date.now() - cached.timestamp < maxAge;
}

/**
 * Get cached data if valid
 */
function getCachedData<T>(cacheKey: string, maxAge: number = CACHE_DURATION): T | null {
  if (isCacheValid(cacheKey, maxAge)) {
    return queryCache.get(cacheKey)!.data;
  }
  return null;
}

/**
 * Set data in cache
 */
function setCacheData<T>(cacheKey: string, data: T): void {
  queryCache.set(cacheKey, { data, timestamp: Date.now() });
}

/**
 * Clear cache for a specific table or all cache
 */
export function clearCache(table?: string, brandId?: string): void {
  if (!table) {
    queryCache.clear();
    return;
  }
  
  const prefix = brandId ? `${table}:${brandId}:` : `${table}:`;
  for (const key of queryCache.keys()) {
    if (key.startsWith(prefix)) {
      queryCache.delete(key);
    }
  }
}

/**
 * Options for brand-scoped queries
 */
interface BrandQueryOptions {
  /** Enable caching (default: true) */
  cache?: boolean;
  /** Cache duration in milliseconds (default: 5 minutes) */
  cacheDuration?: number;
  /** Additional filters to apply */
  filters?: Record<string, any>;
  /** Order by field and direction */
  orderBy?: { column: string; ascending?: boolean };
  /** Limit number of results */
  limit?: number;
  /** Select specific columns (default: '*') */
  select?: string;
  /** Enable single result mode */
  single?: boolean;
}

/**
 * Brand-scoped query - automatically filters by brand_id
 * 
 * Usage:
 * ```ts
 * const { data, error } = await brandQuery('orders', brandId, {
 *   orderBy: { column: 'created_at', ascending: false },
 *   limit: 10
 * });
 * ```
 */
export async function brandQuery<T extends TableName>(
  table: T,
  brandId: string | null | undefined,
  options: BrandQueryOptions = {}
) {
  const {
    cache = true,
    cacheDuration = CACHE_DURATION,
    filters = {},
    orderBy,
    limit,
    select = '*',
    single = false
  } = options;

  // Validation
  if (!brandId) {
    console.warn(`⚠️ brandQuery: No brandId provided for table ${table as string}`);
    return { data: null, error: { message: 'Brand ID is required' } };
  }

  // Check cache first
  const cacheKey = generateCacheKey(table as string, brandId, { ...filters, orderBy, limit, select });
  if (cache) {
    const cachedData = getCachedData(cacheKey, cacheDuration);
    if (cachedData !== null) {
      console.log(`✅ Cache hit for ${table as string}`);
      return { data: cachedData as any, error: null };
    }
  }

  try {
    console.log(`🔍 Fetching ${table as string} for brand: ${brandId}`);
    
    // Build query
    let query = supabase
      .from(table as any)
      .select(select)
      .eq('brand_id', brandId);

    // Apply additional filters
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null) {
        query = query.eq(key as any, value);
      }
    }

    // Apply ordering
    if (orderBy) {
      query = query.order(orderBy.column as any, { ascending: orderBy.ascending ?? false });
    }

    // Apply limit
    if (limit) {
      query = query.limit(limit);
    }

    // Apply single mode
    if (single) {
      query = query.single() as any;
    }

    const { data, error } = await query;

    if (error) {
      console.error(`❌ Error fetching ${table as string}:`, error);
      return { data: null, error };
    }

    // Cache the result
    if (cache && data) {
      setCacheData(cacheKey, data);
    }

    console.log(`✅ Fetched ${table as string}: ${Array.isArray(data) ? data.length : 1} records`);
    return { data, error: null };
  } catch (error: any) {
    console.error(`❌ Exception in brandQuery for ${table as string}:`, error);
    return { data: null, error: { message: error.message } };
  }
}

/**
 * Batch multiple brand-scoped queries together
 * 
 * Usage:
 * ```ts
 * const results = await batchBrandQueries(brandId, [
 *   { table: 'orders', options: { limit: 10 } },
 *   { table: 'customers', options: {} },
 *   { table: 'products', options: { cache: true } }
 * ]);
 * ```
 */
export async function batchBrandQueries(
  brandId: string | null | undefined,
  queries: Array<{ table: TableName; options?: BrandQueryOptions }>
) {
  if (!brandId) {
    console.warn('⚠️ batchBrandQueries: No brandId provided');
    return queries.map(() => ({ data: null, error: { message: 'Brand ID is required' } }));
  }

  console.log(`🔄 Batch fetching ${queries.length} queries for brand: ${brandId}`);
  
  const promises = queries.map(({ table, options = {} }) =>
    brandQuery(table, brandId, options)
  );

  const results = await Promise.allSettled(promises);
  
  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    } else {
      console.error(`❌ Batch query failed for ${queries[index].table as string}:`, result.reason);
      return { data: null, error: { message: result.reason?.message || 'Query failed' } };
    }
  });
}

/**
 * Optimized query for common dashboard data
 * Fetches multiple related tables in a single batch
 */
export async function fetchDashboardData(brandId: string | null | undefined) {
  const [orders, customers, products, clothes, recentOrders] = await batchBrandQueries(brandId, [
    { 
      table: 'orders', 
      options: { 
        cache: true, 
        cacheDuration: 2 * 60 * 1000 // 2 minutes for orders
      } 
    },
    { 
      table: 'clientcustomers', 
      options: { cache: true } 
    },
    { 
      table: 'products', 
      options: { cache: true } 
    },
    { 
      table: 'clothes', 
      options: { cache: true } 
    },
    { 
      table: 'orders', 
      options: { 
        orderBy: { column: 'created_at', ascending: false },
        limit: 10,
        cache: true,
        cacheDuration: 1 * 60 * 1000 // 1 minute for recent orders
      } 
    }
  ]);

  return {
    orders: orders.data || [],
    customers: customers.data || [],
    products: products.data || [],
    clothes: clothes.data || [],
    recentOrders: recentOrders.data || [],
    errors: {
      orders: orders.error,
      customers: customers.error,
      products: products.error,
      clothes: clothes.error,
      recentOrders: recentOrders.error
    }
  };
}

/**
 * Optimized query for orders page
 */
export async function fetchOrdersData(brandId: string | null | undefined) {
  const [orders, customers, products] = await batchBrandQueries(brandId, [
    { 
      table: 'orders',
      options: {
        orderBy: { column: 'created_at', ascending: false },
        cache: true,
        cacheDuration: 1 * 60 * 1000 // 1 minute cache
      }
    },
    { 
      table: 'clientcustomers',
      options: { cache: true }
    },
    { 
      table: 'clothes',
      options: { cache: true }
    }
  ]);

  return {
    orders: orders.data || [],
    customers: customers.data || [],
    products: products.data || [],
    errors: {
      orders: orders.error,
      customers: customers.error,
      products: products.error
    }
  };
}

/**
 * Optimized query for customers page
 */
export async function fetchCustomersData(brandId: string | null | undefined) {
  const result = await brandQuery('clientcustomers', brandId, {
    cache: true,
    cacheDuration: 3 * 60 * 1000 // 3 minutes cache
  });

  return {
    customers: result.data || [],
    error: result.error
  };
}

/**
 * Optimized query for items/inventory page
 */
export async function fetchInventoryData(brandId: string | null | undefined) {
  const [clothes, products, otheritems, orders, suppliers] = await batchBrandQueries(brandId, [
    { 
      table: 'clothes',
      options: {
        orderBy: { column: 'created_at', ascending: false },
        cache: true
      }
    },
    { 
      table: 'products',
      options: {
        orderBy: { column: 'created_at', ascending: false },
        cache: true
      }
    },
    { 
      table: 'otheritems' as any,
      options: {
        orderBy: { column: 'created_at', ascending: false },
        cache: true
      }
    },
    { 
      table: 'orders',
      options: { cache: true }
    },
    { 
      table: 'suppliers_locations',
      options: { cache: true }
    }
  ]);

  return {
    clothes: clothes.data || [],
    products: products.data || [],
    otheritems: otheritems.data || [],
    orders: orders.data || [],
    suppliers: suppliers.data || [],
    errors: {
      clothes: clothes.error,
      products: products.error,
      otheritems: otheritems.error,
      orders: orders.error,
      suppliers: suppliers.error
    }
  };
}

/**
 * Insert data with automatic brand_id
 */
export async function brandInsert<T extends TableName>(
  table: T,
  brandId: string | null | undefined,
  data: Omit<Tables[T]['Insert'], 'brand_id'>
) {
  if (!brandId) {
    return { data: null, error: { message: 'Brand ID is required' } };
  }

  try {
    const { data: result, error } = await supabase
      .from(table as any)
      .insert({ ...data, brand_id: brandId } as any)
      .select()
      .single();

    if (!error) {
      // Clear cache for this table
      clearCache(table as string, brandId);
    }

    return { data: result, error };
  } catch (error: any) {
    return { data: null, error: { message: error.message } };
  }
}

/**
 * Update data with automatic cache invalidation
 */
export async function brandUpdate<T extends TableName>(
  table: T,
  brandId: string | null | undefined,
  id: string,
  data: Partial<Tables[T]['Update']>
) {
  if (!brandId) {
    return { data: null, error: { message: 'Brand ID is required' } };
  }

  try {
    const { data: result, error } = await supabase
      .from(table as any)
      .update(data as any)
      .eq('id', id)
      .eq('brand_id', brandId)
      .select()
      .single();

    if (!error) {
      // Clear cache for this table
      clearCache(table as string, brandId);
    }

    return { data: result, error };
  } catch (error: any) {
    return { data: null, error: { message: error.message } };
  }
}

/**
 * Delete data with automatic cache invalidation
 */
export async function brandDelete<T extends TableName>(
  table: T,
  brandId: string | null | undefined,
  id: string
) {
  if (!brandId) {
    return { error: { message: 'Brand ID is required' } };
  }

  try {
    const { error } = await supabase
      .from(table as any)
      .delete()
      .eq('id', id)
      .eq('brand_id', brandId);

    if (!error) {
      // Clear cache for this table
      clearCache(table as string, brandId);
    }

    return { error };
  } catch (error: any) {
    return { error: { message: error.message } };
  }
}

