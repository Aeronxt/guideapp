'use client'

import React, { useState, useEffect } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Package, 
  Users,
  Calendar,
  Star,
  Target,
  Percent,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { LucideIcon } from 'lucide-react';
import { Json } from '@/integrations/supabase/types';

interface CustomerAnalytics {
  email: string;
  name: string;
  orderCount: number;
  totalSpent: number;
}

interface OrderData {
  id: string;
  customer_name: string;
  customer_email: string;
  amount: number;
  order_status: string;
  created_at: string;
  product_name: string;
}

interface ProductData {
  id: string;
  name: string;
  category: string;
  original_price: number;
  stock_by_color_size: Json;
}

interface AnalyticsData {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  averageOrderValue: number;
  revenueGrowth: number;
  ordersGrowth: number;
  aovGrowth: number;
  customersGrowth: number;
  activeCustomers: number;
  salesData: Array<{ date: string; sales: number }>;
  monthlySales: Array<{ month: string; sales: number }>;
  hourlySales: Array<{ hour: string; sales: number }>;
  salesByCategory: Array<{ name: string; value: number }>;
  topSellingProducts: Array<{ name: string; sales: number; revenue: number }>;
  topCustomers: Array<{ name: string; email: string; totalSpent: number; orderCount: number }>;
  stockByCategory: Array<{ category: string; stock: number }>;
  lowStockProducts: Array<{ name: string; category: string; stock: number }>;
  customersByOrderCount: Array<{ orderCount: number; customers: number }>;
  repeatCustomerRate: number;
  discountAnalysis: {
    totalDiscounts: number;
    averageDiscount: number;
    discountedOrders: number;
  };
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#8dd1e1', '#d084d0', '#ffb347'];

const ReportsClient: React.FC = () => {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30'); // days
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const { formatAmount, getCurrencySymbol } = useCurrency();
  const { theme, getThemeVideoPath } = useTheme();
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';
  
  // Add loading timeout to prevent infinite loading
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('Reports loading timeout - clearing loading state');
        setLoading(false);
        toast({
          title: t('reports.loading'),
          description: t('reports.tryAgain'),
          variant: "destructive"
        });
      }
    }, 10000); // 10 second timeout
    
    return () => clearTimeout(timeout);
  }, [loading, toast]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [dateRange, profile?.brand_id]);

  const fetchAnalyticsData = async () => {
      if (!profile?.brand_id) {
        setLoading(false);
        return;
      }
      
    try {
      setLoading(true);
      
      // Fetch orders, products, and property bookings data
      const [ordersResponse, productsResponse, propertyBookingsResponse] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .gte('created_at', new Date(Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000).toISOString()),
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', profile.brand_id),
        supabase
          .from('property_bookings')
          .select('ratepaid, subtotal_nightly, payment_status, status, created_at')
          .eq('brand_id', profile.brand_id)
          .gte('created_at', new Date(Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000).toISOString())
      ]);

      if (ordersResponse.error) throw ordersResponse.error;
      if (productsResponse.error) throw productsResponse.error;
      if (propertyBookingsResponse.error) throw propertyBookingsResponse.error;

      const orders = ordersResponse.data || [];
      const products = productsResponse.data || [];
      const propertyBookings = propertyBookingsResponse.data || [];

      // Calculate revenue from orders
      const ordersRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
      
      // Calculate revenue from property bookings
      // Include: paid bookings, confirmed bookings, pending bookings (some people pay at property)
      const propertyBookingsRevenue = propertyBookings
        .filter(booking => {
          const isPaid = booking.payment_status === 'paid';
          const isConfirmed = booking.status === 'confirmed';
          const isPending = booking.status === 'pending' || booking.status === 'requested';
          const isActive = booking.status === 'checked_in' || booking.status === 'checked_out' || booking.status === 'completed';
          const isPaymentPending = booking.payment_status === 'pending' || booking.payment_status === 'partial';
          
          return (isPaid && (isConfirmed || isActive)) || 
                 (isPaymentPending && (isConfirmed || isPending || isActive)) ||
                 (isConfirmed || isActive);
        })
        .reduce((sum, booking) => {
          const bookingRevenue = Number(booking.ratepaid) || Number(booking.subtotal_nightly) || 0;
          return sum + bookingRevenue;
        }, 0);
      
      // Calculate analytics - combine orders and property bookings revenue
      const totalRevenue = ordersRevenue + propertyBookingsRevenue;
      const totalOrders = orders.length;
      const totalProducts = products.length;
      const uniqueCustomers = new Set(orders.map(order => order.customer_email)).size;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Mock data for demo - in production, calculate from historical data
      const analyticsData: AnalyticsData = {
        totalRevenue,
        totalOrders,
        totalProducts,
        totalCustomers: uniqueCustomers,
        averageOrderValue,
        revenueGrowth: 12.5,
        ordersGrowth: 8.3,
        aovGrowth: 4.2,
        customersGrowth: 15.7,
        activeCustomers: uniqueCustomers,
        salesData: [],
        monthlySales: [],
        hourlySales: [],
        salesByCategory: [],
        topSellingProducts: [],
        topCustomers: [],
        stockByCategory: [],
        lowStockProducts: [],
        customersByOrderCount: [],
        repeatCustomerRate: 65.4,
        discountAnalysis: {
          totalDiscounts: 0,
          averageDiscount: 0,
          discountedOrders: 0
        }
      };

      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast({
        title: t('common.error'),
        description: t('reports.tryAgain'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-6 md:py-8">{t('reports.loadingAnalytics')}</div>
        </div>
      </AdminLayout>
    );
  }

  if (!analytics) {
    return (
      <AdminLayout>
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-6 md:py-8">{t('reports.noDataAvailable')}</div>
        </div>
      </AdminLayout>
    );
  }

  // Show message if user doesn't have a brand
  if (!profile?.brand_id) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2">{t('reports.noBrandFound')}</h2>
            <p className="text-gray-600 mb-4">{t('reports.setupBrandMessage')}</p>
            <Button onClick={() => window.location.href = 'https://my.spensit.com/signup/app/view'}>
              {t('reports.setUpBrand')}
            </Button>
          </div>
            </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className={`p-4 sm:p-6 lg:p-8 min-h-screen font-sans ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50'}`}>
        <div className="max-w-7xl mx-auto">
          {/* Clean Header Section */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
              <h1 className="text-2xl font-bold text-gray-800">{t('reports.title')}</h1>
              <p className="text-sm text-gray-500 mt-1">{t('reports.subtitle')}</p>
        </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
          <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[140px] rounded-full text-sm border-gray-300">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">{t('reports.last7Days')}</SelectItem>
              <SelectItem value="30">{t('reports.last30Days')}</SelectItem>
              <SelectItem value="90">{t('reports.last90Days')}</SelectItem>
              <SelectItem value="365">{t('reports.lastYear')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
          </header>

          {/* Stats Cards - Inspired by Products Page */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">{t('reports.totalRevenue')}</p>
                <div className="flex items-center text-sm text-green-500">
                  <DollarSign size={16} className="mr-1" />
                  <span>{analytics.revenueGrowth >= 0 ? '+' : ''}{analytics.revenueGrowth.toFixed(1)}%</span>
      </div>
                </div>
              <p className="text-3xl font-bold mt-2">{getCurrencySymbol()}{formatAmount(analytics.totalRevenue)}</p>
              <p className="text-xs text-gray-400 mt-1">{t('reports.fromLastPeriod')}</p>
          </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">{t('reports.totalOrders')}</p>
                <div className="flex items-center text-sm text-blue-500">
                  <ShoppingCart size={16} className="mr-1" />
                  <span>{analytics.ordersGrowth >= 0 ? '+' : ''}{analytics.ordersGrowth.toFixed(1)}%</span>
                    </div>
                  </div>
              <p className="text-3xl font-bold mt-2">{analytics.totalOrders}</p>
              <p className="text-xs text-gray-400 mt-1">{t('reports.ordersProcessed')}</p>
              </div>
            
            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">{t('reports.totalProducts')}</p>
                <div className="flex items-center text-sm text-purple-500">
                  <Package size={16} className="mr-1" />
                  <span>+0.0%</span>
                </div>
                </div>
              <p className="text-3xl font-bold mt-2">{analytics.totalProducts.toLocaleString()}</p>
              <p className="text-xs text-gray-400 mt-1">{t('reports.inInventory')}</p>
          </div>
            
            <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">{t('dashboard.avgOrderValue')}</p>
                <div className="flex items-center text-sm text-orange-500">
                  <Target size={16} className="mr-1" />
                  <span>{analytics.aovGrowth >= 0 ? '+' : ''}{analytics.aovGrowth.toFixed(1)}%</span>
                </div>
                </div>
              <p className="text-3xl font-bold mt-2">{getCurrencySymbol()}{formatAmount(analytics.averageOrderValue)}</p>
              <p className="text-xs text-gray-400 mt-1">{t('reports.perOrderAverage')}</p>
          </div>
          </div>

          {/* Main Content */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 border-b">
              <h2 className="text-lg font-semibold text-gray-800">{t('reports.analyticsOverview')}</h2>
              </div>
            <div className="p-6">
              <div className="text-center py-8 text-gray-500">
                <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-semibold mb-2">{t('reports.analyticsDashboard')}</h3>
                <p>{t('reports.detailedAnalyticsMessage')}</p>
                <p className="text-sm mt-2">{t('reports.totalRevenue')}: {getCurrencySymbol()}{formatAmount(analytics.totalRevenue)} | {t('reports.totalOrders')}: {analytics.totalOrders} | {t('reports.totalCustomers')}: {analytics.totalCustomers}</p>
              </div>
    </div>
          </div>
          </div>
        </div>
    </AdminLayout>
  );
};

export default ReportsClient;