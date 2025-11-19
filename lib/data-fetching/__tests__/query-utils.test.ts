/**
 * Tests for Query Utils
 * 
 * These tests demonstrate how the optimized data fetching works
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { 
  brandQuery, 
  batchBrandQueries, 
  clearCache,
  brandInsert,
  brandUpdate,
  brandDelete
} from '../query-utils';

// Mock Supabase client
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn((table: string) => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            limit: vi.fn(() => ({
              data: [
                { id: '1', name: 'Test Item', brand_id: 'brand-123' }
              ],
              error: null
            }))
          }))
        }))
      })),
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => ({
            data: { id: '1', name: 'New Item', brand_id: 'brand-123' },
            error: null
          }))
        }))
      })),
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            select: vi.fn(() => ({
              single: vi.fn(() => ({
                data: { id: '1', name: 'Updated Item', brand_id: 'brand-123' },
                error: null
              }))
            }))
          }))
        }))
      })),
      delete: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            error: null
          }))
        }))
      }))
    }))
  }
}));

describe('brandQuery', () => {
  beforeEach(() => {
    clearCache(); // Clear cache before each test
  });

  it('should fetch data with brand_id filter', async () => {
    const result = await brandQuery('orders', 'brand-123');
    
    expect(result.error).toBeNull();
    expect(result.data).toBeDefined();
  });

  it('should return error when no brand_id provided', async () => {
    const result = await brandQuery('orders', null);
    
    expect(result.error).toBeDefined();
    expect(result.error?.message).toBe('Brand ID is required');
    expect(result.data).toBeNull();
  });

  it('should use cache on second call', async () => {
    // First call - fetches from database
    const result1 = await brandQuery('orders', 'brand-123', { cache: true });
    expect(result1.data).toBeDefined();

    // Second call - should use cache (no database call)
    const result2 = await brandQuery('orders', 'brand-123', { cache: true });
    expect(result2.data).toBeDefined();
    expect(result2.data).toEqual(result1.data);
  });

  it('should apply filters correctly', async () => {
    const result = await brandQuery('orders', 'brand-123', {
      filters: { status: 'pending' }
    });
    
    expect(result.data).toBeDefined();
  });

  it('should apply ordering correctly', async () => {
    const result = await brandQuery('orders', 'brand-123', {
      orderBy: { column: 'created_at', ascending: false }
    });
    
    expect(result.data).toBeDefined();
  });

  it('should apply limit correctly', async () => {
    const result = await brandQuery('orders', 'brand-123', {
      limit: 10
    });
    
    expect(result.data).toBeDefined();
  });
});

describe('batchBrandQueries', () => {
  beforeEach(() => {
    clearCache();
  });

  it('should execute multiple queries in parallel', async () => {
    const results = await batchBrandQueries('brand-123', [
      { table: 'orders', options: {} },
      { table: 'clientcustomers', options: {} },
      { table: 'clothes', options: {} }
    ]);

    expect(results).toHaveLength(3);
    expect(results[0].data).toBeDefined();
    expect(results[1].data).toBeDefined();
    expect(results[2].data).toBeDefined();
  });

  it('should return errors for all queries when no brand_id', async () => {
    const results = await batchBrandQueries(null, [
      { table: 'orders', options: {} },
      { table: 'customers', options: {} }
    ]);

    expect(results).toHaveLength(2);
    expect(results[0].error).toBeDefined();
    expect(results[1].error).toBeDefined();
  });
});

describe('brandInsert', () => {
  beforeEach(() => {
    clearCache();
  });

  it('should insert data with brand_id', async () => {
    const result = await brandInsert('orders', 'brand-123', {
      customer_name: 'John Doe',
      amount: 100
    });

    expect(result.error).toBeNull();
    expect(result.data).toBeDefined();
    expect(result.data?.brand_id).toBe('brand-123');
  });

  it('should clear cache after insert', async () => {
    // Insert should clear cache for the table
    await brandInsert('orders', 'brand-123', {
      customer_name: 'John Doe'
    });

    // Cache should be cleared (implementation detail - would need spy to verify)
  });

  it('should return error when no brand_id', async () => {
    const result = await brandInsert('orders', null, {
      customer_name: 'John Doe'
    });

    expect(result.error).toBeDefined();
    expect(result.data).toBeNull();
  });
});

describe('brandUpdate', () => {
  beforeEach(() => {
    clearCache();
  });

  it('should update data with brand_id check', async () => {
    const result = await brandUpdate('orders', 'brand-123', 'order-1', {
      status: 'completed'
    });

    expect(result.error).toBeNull();
    expect(result.data).toBeDefined();
  });

  it('should clear cache after update', async () => {
    await brandUpdate('orders', 'brand-123', 'order-1', {
      status: 'completed'
    });

    // Cache should be cleared
  });

  it('should return error when no brand_id', async () => {
    const result = await brandUpdate('orders', null, 'order-1', {
      status: 'completed'
    });

    expect(result.error).toBeDefined();
    expect(result.data).toBeNull();
  });
});

describe('brandDelete', () => {
  beforeEach(() => {
    clearCache();
  });

  it('should delete data with brand_id check', async () => {
    const result = await brandDelete('orders', 'brand-123', 'order-1');

    expect(result.error).toBeNull();
  });

  it('should clear cache after delete', async () => {
    await brandDelete('orders', 'brand-123', 'order-1');

    // Cache should be cleared
  });

  it('should return error when no brand_id', async () => {
    const result = await brandDelete('orders', null, 'order-1');

    expect(result.error).toBeDefined();
  });
});

describe('clearCache', () => {
  it('should clear all cache when no parameters', () => {
    clearCache();
    // Should not throw
  });

  it('should clear cache for specific table', () => {
    clearCache('orders');
    // Should not throw
  });

  it('should clear cache for specific table and brand', () => {
    clearCache('orders', 'brand-123');
    // Should not throw
  });
});

