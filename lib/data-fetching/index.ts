/**
 * Optimized Data Fetching for Supabase - Entry Point
 * 
 * This module provides optimized data fetching utilities following Supabase best practices.
 * 
 * Key Features:
 * - Single authentication at signin, no re-authentication on pages
 * - Automatic brand_id filtering on all queries
 * - Built-in caching with configurable TTL
 * - Parallel query execution for better performance
 * - Automatic cache invalidation on mutations
 * - Full TypeScript support
 * 
 * @see README.md for full documentation
 * @see QUICKSTART.md to get started in 5 minutes
 * @see MIGRATION_EXAMPLES.md for code examples
 */

// Core query utilities
export {
  brandQuery,
  batchBrandQueries,
  fetchDashboardData,
  fetchOrdersData,
  fetchCustomersData,
  fetchInventoryData,
  brandInsert,
  brandUpdate,
  brandDelete,
  clearCache
} from './query-utils';

// React hooks are exported from hooks/use-brand-query.ts
// Import them like this:
// import { useBrandQuery, useDashboardQuery, useBrandMutation } from '@/hooks/use-brand-query';

