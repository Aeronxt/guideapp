/**
 * React Hooks for Brand-Scoped Queries
 * 
 * These hooks integrate the optimized query utilities with React
 * and the auth context for seamless data fetching.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import {
  brandQuery,
  batchBrandQueries,
  fetchDashboardData,
  fetchOrdersData,
  fetchCustomersData,
  fetchInventoryData,
  clearCache,
  brandInsert,
  brandUpdate,
  brandDelete
} from '@/lib/data-fetching/query-utils';
import type { Database } from '@/integrations/supabase/types';

type Tables = Database['public']['Tables'];
type TableName = keyof Tables;

interface UseBrandQueryOptions {
  /** Enable automatic fetching on mount (default: true) */
  enabled?: boolean;
  /** Cache duration in milliseconds */
  cacheDuration?: number;
  /** Additional filters */
  filters?: Record<string, any>;
  /** Order by configuration */
  orderBy?: { column: string; ascending?: boolean };
  /** Limit results */
  limit?: number;
  /** Select specific columns */
  select?: string;
  /** Dependencies to trigger refetch */
  dependencies?: any[];
}

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: any;
}

/**
 * Hook for brand-scoped queries
 * Automatically uses the logged-in user's brand_id
 * 
 * Usage:
 * ```tsx
 * const { data, loading, error, refetch } = useBrandQuery('orders', {
 *   orderBy: { column: 'created_at', ascending: false },
 *   limit: 10
 * });
 * ```
 */
export function useBrandQuery<T extends TableName>(
  table: T,
  options: UseBrandQueryOptions = {}
) {
  const { profile } = useAuth();
  const {
    enabled = true,
    cacheDuration,
    filters,
    orderBy,
    limit,
    select,
    dependencies = []
  } = options;

  const [state, setState] = useState<QueryState<Tables[T]['Row'][]>>({
    data: null,
    loading: true,
    error: null
  });

  const isFirstRender = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async (silent = false) => {
    // Don't fetch if disabled or no brand_id
    if (!enabled || !profile?.brand_id) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    // Cancel any pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    if (!silent) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const result = await brandQuery(table, profile.brand_id, {
        cache: true,
        cacheDuration,
        filters,
        orderBy,
        limit,
        select
      });

      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      setState({
        data: result.data as any,
        loading: false,
        error: result.error
      });
    } catch (error: any) {
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      setState({
        data: null,
        loading: false,
        error: { message: error.message }
      });
    }
  }, [table, profile?.brand_id, enabled, cacheDuration, JSON.stringify(filters), JSON.stringify(orderBy), limit, select]);

  // Fetch on mount and when dependencies change
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchData(false);
    } else if (dependencies.length > 0) {
      fetchData(false);
    }

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [profile?.brand_id, ...dependencies]);

  // Manual refetch function
  const refetch = useCallback((silent = false) => {
    // Clear cache before refetching
    if (profile?.brand_id) {
      clearCache(table as string, profile.brand_id);
    }
    return fetchData(silent);
  }, [fetchData, table, profile?.brand_id]);

  return {
    ...state,
    refetch,
    isLoading: state.loading
  };
}

/**
 * Hook for fetching a single record
 */
export function useBrandQuerySingle<T extends TableName>(
  table: T,
  id: string | null | undefined,
  options: Omit<UseBrandQueryOptions, 'limit'> = {}
) {
  const result = useBrandQuery(table, {
    ...options,
    filters: { ...options.filters, id },
    limit: 1
  });

  return {
    data: result.data?.[0] || null,
    loading: result.loading,
    error: result.error,
    refetch: result.refetch
  };
}

/**
 * Hook for dashboard data
 * Fetches all dashboard-related data in one optimized batch
 */
export function useDashboardQuery(options: { enabled?: boolean } = {}) {
  const { profile } = useAuth();
  const { enabled = true } = options;
  
  const [state, setState] = useState<QueryState<any>>({
    data: null,
    loading: true,
    error: null
  });

  const fetchData = useCallback(async (silent = false) => {
    if (!enabled || !profile?.brand_id) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    if (!silent) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const result = await fetchDashboardData(profile.brand_id);
      
      setState({
        data: result,
        loading: false,
        error: result.errors.orders || result.errors.customers || null
      });
    } catch (error: any) {
      setState({
        data: null,
        loading: false,
        error: { message: error.message }
      });
    }
  }, [profile?.brand_id, enabled]);

  useEffect(() => {
    fetchData(false);
  }, [profile?.brand_id]);

  const refetch = useCallback((silent = false) => {
    if (profile?.brand_id) {
      clearCache(undefined, profile.brand_id);
    }
    return fetchData(silent);
  }, [fetchData, profile?.brand_id]);

  return {
    ...state,
    refetch,
    isLoading: state.loading
  };
}

/**
 * Hook for orders page data
 */
export function useOrdersQuery(options: { enabled?: boolean } = {}) {
  const { profile } = useAuth();
  const { enabled = true } = options;
  
  const [state, setState] = useState<QueryState<any>>({
    data: null,
    loading: true,
    error: null
  });

  const fetchData = useCallback(async (silent = false) => {
    if (!enabled || !profile?.brand_id) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    if (!silent) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const result = await fetchOrdersData(profile.brand_id);
      
      setState({
        data: result,
        loading: false,
        error: result.errors.orders || result.errors.customers || null
      });
    } catch (error: any) {
      setState({
        data: null,
        loading: false,
        error: { message: error.message }
      });
    }
  }, [profile?.brand_id, enabled]);

  useEffect(() => {
    fetchData(false);
  }, [profile?.brand_id]);

  const refetch = useCallback((silent = false) => {
    if (profile?.brand_id) {
      clearCache('orders', profile.brand_id);
      clearCache('clientcustomers', profile.brand_id);
    }
    return fetchData(silent);
  }, [fetchData, profile?.brand_id]);

  return {
    ...state,
    refetch,
    isLoading: state.loading
  };
}

/**
 * Hook for customers page data
 */
export function useCustomersQuery(options: { enabled?: boolean } = {}) {
  const { profile } = useAuth();
  const { enabled = true } = options;
  
  const [state, setState] = useState<QueryState<any>>({
    data: null,
    loading: true,
    error: null
  });

  const fetchData = useCallback(async (silent = false) => {
    if (!enabled || !profile?.brand_id) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    if (!silent) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const result = await fetchCustomersData(profile.brand_id);
      
      setState({
        data: result,
        loading: false,
        error: result.error
      });
    } catch (error: any) {
      setState({
        data: null,
        loading: false,
        error: { message: error.message }
      });
    }
  }, [profile?.brand_id, enabled]);

  useEffect(() => {
    fetchData(false);
  }, [profile?.brand_id]);

  const refetch = useCallback((silent = false) => {
    if (profile?.brand_id) {
      clearCache('clientcustomers', profile.brand_id);
    }
    return fetchData(silent);
  }, [fetchData, profile?.brand_id]);

  return {
    ...state,
    refetch,
    isLoading: state.loading
  };
}

/**
 * Hook for inventory/items page data
 */
export function useInventoryQuery(options: { enabled?: boolean } = {}) {
  const { profile } = useAuth();
  const { enabled = true } = options;
  
  const [state, setState] = useState<QueryState<any>>({
    data: null,
    loading: true,
    error: null
  });

  const fetchData = useCallback(async (silent = false) => {
    if (!enabled || !profile?.brand_id) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    if (!silent) {
      setState(prev => ({ ...prev, loading: true, error: null }));
    }

    try {
      const result = await fetchInventoryData(profile.brand_id);
      
      setState({
        data: result,
        loading: false,
        error: result.errors.clothes || result.errors.products || null
      });
    } catch (error: any) {
      setState({
        data: null,
        loading: false,
        error: { message: error.message }
      });
    }
  }, [profile?.brand_id, enabled]);

  useEffect(() => {
    fetchData(false);
  }, [profile?.brand_id]);

  const refetch = useCallback((silent = false) => {
    if (profile?.brand_id) {
      clearCache('clothes', profile.brand_id);
      clearCache('products', profile.brand_id);
      clearCache('otheritems', profile.brand_id);
    }
    return fetchData(silent);
  }, [fetchData, profile?.brand_id]);

  return {
    ...state,
    refetch,
    isLoading: state.loading
  };
}

/**
 * Hook for mutations (insert, update, delete)
 * Provides mutation functions that automatically handle brand_id and cache invalidation
 */
export function useBrandMutation<T extends TableName>(table: T) {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);

  const insert = useCallback(async (data: Omit<Tables[T]['Insert'], 'brand_id'>) => {
    setLoading(true);
    setError(null);

    try {
      const result = await brandInsert(table, profile?.brand_id, data);
      setLoading(false);
      if (result.error) {
        setError(result.error);
      }
      return result;
    } catch (err: any) {
      setLoading(false);
      setError({ message: err.message });
      return { data: null, error: { message: err.message } };
    }
  }, [table, profile?.brand_id]);

  const update = useCallback(async (id: string, data: Partial<Tables[T]['Update']>) => {
    setLoading(true);
    setError(null);

    try {
      const result = await brandUpdate(table, profile?.brand_id, id, data);
      setLoading(false);
      if (result.error) {
        setError(result.error);
      }
      return result;
    } catch (err: any) {
      setLoading(false);
      setError({ message: err.message });
      return { data: null, error: { message: err.message } };
    }
  }, [table, profile?.brand_id]);

  const remove = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await brandDelete(table, profile?.brand_id, id);
      setLoading(false);
      if (result.error) {
        setError(result.error);
      }
      return result;
    } catch (err: any) {
      setLoading(false);
      setError({ message: err.message });
      return { error: { message: err.message } };
    }
  }, [table, profile?.brand_id]);

  return {
    insert,
    update,
    remove,
    loading,
    error
  };
}

