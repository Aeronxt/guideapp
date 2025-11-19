import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/UnifiedAuthContext';

type Order = Tables<'orders'>;
type ClothesItem = Tables<'clothes'>;
type CategoryStats = { sales: number; revenue: number; orders: number };

export interface DashboardData {
  // Basic metrics
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  activeCustomers: number;
  
  // Chart data
  monthlyRevenue: Array<{ month: string; revenue: number; orders: number }>;
  monthlySales: Array<{ month: string; sales: number; orders: number }>;
  categoryData: Array<{ category: string; sales: number; revenue: number; percentage: number }>;
  
  // Time-based data
  lastTwelveMonths: Array<{ 
    month: string; 
    revenue: number; 
    sales: number; 
    orders: number; 
    date: Date 
  }>;
  
  // Loading states
  loading: boolean;
  error: string | null;
}

export const useDashboardData = (refreshInterval = 30000) => {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData>({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    activeCustomers: 0,
    monthlyRevenue: [],
    monthlySales: [],
    categoryData: [],
    lastTwelveMonths: [],
    loading: true,
    error: null,
  });

  const calculateProductStock = useCallback((item: ClothesItem): number => {
    if (!item.stock_by_color_size) return 0;
    let total = 0;
    try {
      Object.values(item.stock_by_color_size).forEach((colorStock) => {
        if (typeof colorStock === 'object' && colorStock !== null) {
          Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
            total += Number(stock) || 0;
          });
        }
      });
    } catch (error) {
      console.error('Error calculating stock for', item.name, error);
    }
    return total;
  }, []);

  const fetchDashboardData = useCallback(async () => {
    // CRITICAL FIX: Don't fetch if profile is not loaded yet
    if (!profile?.brand_id) {
      console.log('⏳ useDashboardData: Waiting for profile data before fetching...');
      setData(prev => ({ 
        ...prev, 
        loading: false,
        totalRevenue: 0,
        totalOrders: 0,
        totalProducts: 0,
        activeCustomers: 0,
        monthlyRevenue: [],
        monthlySales: [],
        categoryData: [],
        lastTwelveMonths: [],
      }));
      return;
    }

    try {
      console.log('📊 useDashboardData: Fetching dashboard data for brand:', profile.brand_id);
      setData(prev => ({ ...prev, loading: true, error: null }));

      // Fetch all orders and clothes for this brand in parallel
      const [ordersResponse, clothesResponse] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', profile.brand_id)
      ]);

      if (ordersResponse.error) throw ordersResponse.error;
      if (clothesResponse.error) throw clothesResponse.error;

      const orders = ordersResponse.data || [];
      const clothes = clothesResponse.data || [];

      // Calculate basic metrics
      const totalRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
      const totalOrders = orders.length;
      const totalProducts = clothes.length;
      const activeCustomers = new Set(orders.map(order => order.customer_email)).size;

      // Generate last 12 months data
      const now = new Date();
      const lastTwelveMonths = [];
      
      for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
        
        const monthOrders = orders.filter(order => {
          if (!order.created_at) return false;
          const orderDate = new Date(order.created_at);
          return orderDate >= monthStart && orderDate <= monthEnd;
        });

        const monthRevenue = monthOrders.reduce((sum, order) => sum + (order.amount || 0), 0);
        const monthSales = monthOrders.reduce((sum, order) => sum + (order.quantity || 1), 0);

        lastTwelveMonths.push({
          month: date.toLocaleDateString('en-US', { month: 'short' }),
          revenue: monthRevenue,
          sales: monthSales,
          orders: monthOrders.length,
          date
        });
      }

      // Calculate category breakdown
      const categorySales = orders.reduce<Record<string, CategoryStats>>((acc, order) => {
        const category = order.category || 'Other';
        acc[category] = (acc[category] || { sales: 0, revenue: 0, orders: 0 });
        acc[category].sales += order.quantity || 1;
        acc[category].revenue += order.amount || 0;
        acc[category].orders += 1;
        return acc;
      }, {});

      const totalCategoryRevenue = Object.values(categorySales).reduce(
        (sum, stats) => sum + stats.revenue,
        0
      );

      const categoryEntries = Object.entries(categorySales) as Array<[string, CategoryStats]>;
      const categoryData = categoryEntries
        .map(([category, stats]) => ({
          category,
          sales: stats.sales,
          revenue: stats.revenue,
          orders: stats.orders,
          percentage: totalCategoryRevenue > 0 ? (stats.revenue / totalCategoryRevenue) * 100 : 0
        }))
        .sort((a, b) => b.revenue - a.revenue);

      // Prepare chart-specific data
      const monthlyRevenue = lastTwelveMonths.map(month => ({
        month: month.month,
        revenue: month.revenue,
        orders: month.orders
      }));

      const monthlySales = lastTwelveMonths.map(month => ({
        month: month.month,
        sales: month.sales,
        orders: month.orders
      }));

      setData({
        totalRevenue,
        totalOrders,
        totalProducts,
        activeCustomers,
        monthlyRevenue,
        monthlySales,
        categoryData,
        lastTwelveMonths,
        loading: false,
        error: null,
      });

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setData(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch data'
      }));
    }
  }, [profile?.brand_id]);

  // CRITICAL FIX: Only set up data fetching when profile is available
  useEffect(() => {
    if (profile?.brand_id) {
      fetchDashboardData();

      // Set up automatic refresh only if we have profile data
      const interval = setInterval(fetchDashboardData, refreshInterval);
      
      return () => clearInterval(interval);
    } else {
      console.log('⏳ useDashboardData: Waiting for profile before setting up data fetch...');
    }
  }, [fetchDashboardData, refreshInterval, profile?.brand_id]);

  return {
    ...data,
    refresh: fetchDashboardData
  };
}; 