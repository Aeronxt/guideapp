'use client'

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface FetchOptions {
  retryAttempts?: number;
  retryDelay?: number;
  timeout?: number;
  enableRefresh?: boolean;
  refreshInterval?: number;
}

interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  retryCount: number;
  lastFetch: Date | null;
}

export function useDataFetch<T = any>(
  fetchFunction: () => Promise<T>,
  dependencies: any[] = [],
  options: FetchOptions = {}
) {
  const {
    retryAttempts = 3,
    retryDelay = 1000,
    timeout = 10000,
    enableRefresh = false,
    refreshInterval = 30000
  } = options;

  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: false,
    error: null,
    retryCount: 0,
    lastFetch: null
  });

  const timeoutRef = useRef<NodeJS.Timeout>();
  const retryTimeoutRef = useRef<NodeJS.Timeout>();
  const refreshIntervalRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();

  const cleanup = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (retryTimeoutRef.current) clearTimeout(retryTimeoutRef.current);
    if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    if (abortControllerRef.current) abortControllerRef.current.abort();
  }, []);

  const fetchData = useCallback(async (isRetry = false) => {
    cleanup();

    // Don't start a new fetch if already loading (unless it's a retry)
    if (state.loading && !isRetry) return;

    setState(prev => ({
      ...prev,
      loading: true,
      error: isRetry ? prev.error : null
    }));

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController();

    try {
      // Set up timeout
      timeoutRef.current = setTimeout(() => {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
      }, timeout);

      const result = await fetchFunction();

      // Clear timeout on success
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      setState(prev => ({
        ...prev,
        data: result,
        loading: false,
        error: null,
        retryCount: 0,
        lastFetch: new Date()
      }));

      // Set up refresh interval if enabled
      if (enableRefresh) {
        refreshIntervalRef.current = setInterval(() => {
          fetchData(false);
        }, refreshInterval);
      }

    } catch (error: any) {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      // Don't handle aborted requests
      if (error.name === 'AbortError') return;

      console.error('Data fetch error:', error);

      const errorMessage = error.message || 'Failed to fetch data';
      
      setState(prev => {
        const newRetryCount = prev.retryCount + 1;
        
        // Try to retry if we haven't exceeded max attempts
        if (newRetryCount <= retryAttempts && !error.message?.includes('not found')) {
          retryTimeoutRef.current = setTimeout(() => {
            fetchData(true);
          }, retryDelay * newRetryCount); // Exponential backoff

          return {
            ...prev,
            loading: false,
            error: `${errorMessage} (Retrying... ${newRetryCount}/${retryAttempts})`,
            retryCount: newRetryCount
          };
        }

        // Max retries reached
        return {
          ...prev,
          loading: false,
          error: errorMessage,
          retryCount: newRetryCount
        };
      });
    }
  }, [fetchFunction, retryAttempts, retryDelay, timeout, enableRefresh, refreshInterval, state.loading]);

  // Manual retry function
  const retry = useCallback(() => {
    setState(prev => ({ ...prev, retryCount: 0 }));
    fetchData(true);
  }, [fetchData]);

  // Manual refresh function
  const refresh = useCallback(() => {
    setState(prev => ({ ...prev, retryCount: 0, error: null }));
    fetchData(false);
  }, [fetchData]);

  // Effect to trigger fetch on dependency changes
  useEffect(() => {
    fetchData(false);
    return cleanup;
  }, dependencies);

  // Cleanup on unmount
  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    ...state,
    retry,
    refresh,
    isStale: state.lastFetch ? (Date.now() - state.lastFetch.getTime()) > refreshInterval : false
  };
}

// Specific hook for Supabase queries
export function useSupabaseQuery<T = any>(
  tableName: string,
  query: (table: any) => any,
  dependencies: any[] = [],
  options: FetchOptions = {}
) {
  const fetchFunction = useCallback(async (): Promise<T> => {
    const { data, error } = await query(supabase.from(tableName as any));
    
    if (error) {
      throw new Error(`Database error: ${error.message}`);
    }
    
    return data;
  }, [tableName, query]);

  return useDataFetch<T>(fetchFunction, dependencies, options);
}

// Hook for authenticated API calls
export function useAuthenticatedFetch<T = any>(
  endpoint: string,
  options: RequestInit = {},
  dependencies: any[] = [],
  fetchOptions: FetchOptions = {}
) {
  const fetchFunction = useCallback(async (): Promise<T> => {
    const response = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }, [endpoint, options]);

  return useDataFetch<T>(fetchFunction, dependencies, fetchOptions);
}

// Hook with built-in pagination support
export function usePaginatedFetch<T = any>(
  fetchFunction: (page: number, limit: number) => Promise<{ data: T[]; total: number }>,
  initialPage = 1,
  limit = 10,
  options: FetchOptions = {}
) {
  const [page, setPage] = useState(initialPage);
  const [allData, setAllData] = useState<T[]>([]);
  const [total, setTotal] = useState(0);

  const paginatedFetch = useCallback(async () => {
    const result = await fetchFunction(page, limit);
    return result;
  }, [fetchFunction, page, limit]);

  const { data, loading, error, retry, refresh } = useDataFetch(
    paginatedFetch,
    [page, limit],
    options
  );

  useEffect(() => {
    if (data) {
      if (page === 1) {
        setAllData(data.data);
      } else {
        setAllData(prev => [...prev, ...data.data]);
      }
      setTotal(data.total);
    }
  }, [data, page]);

  const loadMore = useCallback(() => {
    if (!loading && allData.length < total) {
      setPage(prev => prev + 1);
    }
  }, [loading, allData.length, total]);

  const reset = useCallback(() => {
    setPage(1);
    setAllData([]);
    setTotal(0);
    refresh();
  }, [refresh]);

  return {
    data: allData,
    loading,
    error,
    total,
    hasMore: allData.length < total,
    loadMore,
    retry,
    refresh,
    reset,
    currentPage: page
  };
}