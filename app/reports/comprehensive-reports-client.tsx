'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Package, 
  Users,
  Target,
  Percent,
  AlertTriangle,
  Clock,
  FileText,
  Link as LinkIcon,
  TruckIcon,
  CreditCard,
  CheckCircle,
  Calendar,
  ChevronUp,
  ChevronDown,
  Receipt
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { AnimatedMetricCard } from '@/app/components/metrics/AnimatedMetricCard';
import { 
  AnimatedLineChart, 
  AnimatedAreaChart, 
  AnimatedBarChart,
  AnimatedPieChart
} from '@/app/components/metrics/AnimatedCharts';
import { MobileReportsUI } from '@/app/components/reports/MobileReportsUI';

interface RealtimeMetrics {
  // Revenue
  totalRevenue: number;
  grossRevenue: number;
  netRevenue: number;
  revenueGrowth: number;
  
  // Orders
  totalOrders: number;
  ordersGrowth: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  
  // Products
  totalProducts: number;
  inStockProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  
  // Customers
  totalCustomers: number;
  totalPending: number;
  totalDue: number;
  totalPaid: number;
  
  // Invoices
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  invoiceRevenue: number;
  
  // Payment Links
  activePaymentLinks: number;
  totalPaymentLinkRevenue: number;
  paymentLinkConversions: number;
  
  // Team
  totalTeamMembers: number;
  
  // VAT
  vatCollected: number;
  vatCollectedGrowth: number;
  
  // Chart Data
  revenueByPaymentMethod: { method: string; amount: number }[];
  ordersByStatus: { status: string; count: number }[];
  revenueTrend: { date: string; value: number }[];
}

const ComprehensiveReportsClient: React.FC = () => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { mode, theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<RealtimeMetrics | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const { toast } = useToast();
  const { formatAmount, getCurrencySymbol } = useCurrency();
  const isDarkMode = mode === 'dark';

  // Detect mobile viewport
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  const calculateMetrics = useCallback(async () => {
    if (!profile?.brand_id) return;
    
    try {
      setLoading(true);
      
      const days = parseInt(dateRange);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // Fetch all data in parallel
      const [
        ordersData,
        clothesData,
        electronicsData,
        otherItemsData,
        customersData,
        invoicesData,
        paymentLinksData,
        teamData,
        propertyBookingsData
      ] = await Promise.all([
        supabase.from('orders').select('*').eq('brand_id', profile.brand_id),
        supabase.from('clothes').select('*').eq('brand_id', profile.brand_id),
        supabase.from('products').select('*').eq('brand_id', profile.brand_id),
        supabase.from('otheritems' as any).select('*').eq('brand_id', profile.brand_id),
        supabase.from('clientcustomers').select('*').eq('brand_id', profile.brand_id),
        supabase.from('invoices').select('*').eq('brand_id', profile.brand_id),
        supabase.from('payment_links').select('*').eq('brand_id', profile.brand_id),
        supabase.from('profiles').select('id').eq('brand_id', profile.brand_id),
        supabase.from('property_bookings')
          .select('ratepaid, subtotal_nightly, payment_status, status, created_at, check_in_date, check_out_date')
          .eq('brand_id', profile.brand_id)
      ]);
      
      const orders = ordersData.data || [];
      const clothes = clothesData.data || [];
      const electronics = electronicsData.data || [];
      const otherItems = otherItemsData.data || [];
      const customers = customersData.data || [];
      const invoices = invoicesData.data || [];
      const paymentLinks = paymentLinksData.data || [];
      const team = teamData.data || [];
      const propertyBookings = propertyBookingsData.data || [];

      // Build stock maps for electronics (product_variants) and other items (product_variations)
      let productVariantStock: Record<string, number> = {};
      if (electronics.length > 0) {
        const productIds = electronics.map((p: any) => p.id);
        const { data: variantsData, error: variantsError } = await supabase
          .from('product_variants' as any)
          .select('product_id, stock_qty')
          .in('product_id', productIds);
        
        if (!variantsError && variantsData) {
          productVariantStock = (variantsData as any[]).reduce<Record<string, number>>((acc, variant: any) => {
            const productId = variant.product_id;
            acc[productId] = (acc[productId] || 0) + (Number(variant.stock_qty) || 0);
            return acc;
          }, {});
        } else if (variantsError) {
          console.warn('Error fetching electronics variant stock:', variantsError);
        }
      }

      let otherItemStock: Record<string, number> = {};
      if (otherItems.length > 0) {
        const otherItemIds = otherItems.map((item: any) => item.id);
        const { data: variationsData, error: variationsError } = await supabase
          .from('product_variations' as any)
          .select('product_id, stock_quantity')
          .eq('product_type', 'otheritems')
          .in('product_id', otherItemIds);
        
        if (!variationsError && variationsData) {
          otherItemStock = (variationsData as any[]).reduce<Record<string, number>>((acc, variation: any) => {
            const productId = variation.product_id;
            acc[productId] = (acc[productId] || 0) + (Number(variation.stock_quantity) || 0);
            return acc;
          }, {});
        } else if (variationsError) {
          console.warn('Error fetching other item stock:', variationsError);
        }
      }
      
      // Filter orders by date range
      const filteredOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= startDate && orderDate <= endDate;
      });
      
      // Filter property bookings by date range (using created_at)
      const filteredPropertyBookings = propertyBookings.filter(booking => {
        if (!booking.created_at) return false;
        const bookingDate = new Date(booking.created_at);
        return bookingDate >= startDate && bookingDate <= endDate;
      });
      
      // Calculate previous period for growth
      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - days);
      const previousOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= previousStartDate && orderDate < startDate;
      });
      
      // Filter previous period property bookings
      const previousPropertyBookings = propertyBookings.filter(booking => {
        if (!booking.created_at) return false;
        const bookingDate = new Date(booking.created_at);
        return bookingDate >= previousStartDate && bookingDate < startDate;
      });
      
      // Revenue Calculations - Orders
      const ordersRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const ordersGrossRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.original_amount || order.amount || 0), 0);
      const totalDiscounts = filteredOrders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
      
      // Revenue Calculations - Property Bookings
      // Include: paid bookings, confirmed bookings, pending bookings (some people pay at property)
      const propertyBookingsRevenue = filteredPropertyBookings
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
      
      // Combine orders and property bookings revenue
      const totalRevenue = ordersRevenue + propertyBookingsRevenue;
      const grossRevenue = ordersGrossRevenue + propertyBookingsRevenue; // Property bookings don't have discounts
      const netRevenue = grossRevenue - totalDiscounts;
      
      // Previous period revenue calculations
      const previousOrdersRevenue = previousOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const previousPropertyBookingsRevenue = previousPropertyBookings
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
      const previousRevenue = previousOrdersRevenue + previousPropertyBookingsRevenue;
      const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
      
      // Order Calculations
      const totalOrders = filteredOrders.length;
      const ordersGrowth = previousOrders.length > 0 ? ((totalOrders - previousOrders.length) / previousOrders.length) * 100 : 0;
      const pendingOrders = filteredOrders.filter(o => o.order_status === 'pending').length;
      const completedOrders = filteredOrders.filter(o => o.order_status === 'completed' || o.order_status === 'delivered').length;
      const cancelledOrders = filteredOrders.filter(o => o.order_status === 'cancelled').length;
      
      // Product Calculations (clothes + electronics products + other items)
      const unifiedProducts: Array<{ type: 'clothes' | 'electronics' | 'other'; item: any }> = [
        ...clothes.map((item: any) => ({ type: 'clothes' as const, item })),
        ...electronics.map((item: any) => ({ type: 'electronics' as const, item })),
        ...otherItems.map((item: any) => ({ type: 'other' as const, item }))
      ];

      const calculateStock = (type: 'clothes' | 'electronics' | 'other', item: any) => {
        if (type === 'clothes') {
          let totalStock = 0;
          if (item.stock_by_color_size) {
            try {
              const stockData = item.stock_by_color_size as Record<string, any>;
              Object.values(stockData).forEach((colorStock) => {
                if (typeof colorStock === 'object' && colorStock !== null) {
                  Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                    totalStock += Number(stock) || 0;
                  });
                }
              });
            } catch (error) {
              console.error('Error parsing stock for clothes:', error);
            }
          }
          return totalStock;
        }

        if (type === 'electronics') {
          return productVariantStock[item.id] || 0;
        }

        return otherItemStock[item.id] || 0;
      };

      const totalProducts = unifiedProducts.length;
      let inStockProducts = 0;
      let lowStockProducts = 0;
      let outOfStockProducts = 0;
      
      unifiedProducts.forEach(({ type, item }) => {
        const totalStock = calculateStock(type, item);
          
        if (totalStock === 0) outOfStockProducts++;
        else if (totalStock <= 10) lowStockProducts++;
        else inStockProducts++;
      });
      
      // Customer Calculations
      const totalCustomers = customers.length;
      const totalPending = customers.reduce((sum, customer) => sum + Number(customer.pending_amount || 0), 0);
      const totalDue = customers.reduce((sum, customer) => sum + Number(customer.due_amount || 0), 0);
      const totalPaid = customers.reduce((sum, customer) => sum + Number(customer.paid_amount || 0), 0);
      
      // Invoice Calculations
      const totalInvoices = invoices.length;
      const paidInvoices = invoices.filter(inv => inv.status === 'Paid').length;
      const pendingInvoices = invoices.filter(inv => inv.status === 'Pending').length;
      const overdueInvoices = invoices.filter(inv => {
        if (inv.status !== 'Paid' && inv.due_date) {
          return new Date(inv.due_date) < new Date();
        }
        return false;
      }).length;
      const invoiceRevenue = invoices.reduce((sum, inv) => sum + Number(inv.price || 0), 0);
      
      // Payment Link Calculations
      const activePaymentLinks = paymentLinks.filter(link => link.is_active).length;
      const totalPaymentLinkRevenue = paymentLinks.reduce((sum, link) => sum + Number(link.total_revenue || 0), 0);
      const paymentLinkConversions = paymentLinks.reduce((sum, link) => sum + Number(link.conversion_count || 0), 0);
      
      // Revenue by Payment Method
      const revenueByMethod: Record<string, number> = {};
      filteredOrders.forEach(order => {
        const method = order.payment_method || 'Unknown';
        revenueByMethod[method] = (revenueByMethod[method] || 0) + Number(order.amount || 0);
      });
      const revenueByPaymentMethod = Object.entries(revenueByMethod).map(([method, amount]) => ({
        method,
        amount
      }));
      
      // Orders by Status
      const ordersByStatusMap: Record<string, number> = {};
      filteredOrders.forEach(order => {
        const status = order.order_status || 'unknown';
        ordersByStatusMap[status] = (ordersByStatusMap[status] || 0) + 1;
      });
      const ordersByStatus = Object.entries(ordersByStatusMap).map(([status, count]) => ({
        status,
        count
      }));
      
      // Revenue Trend (last 30 days)
      const revenueTrend: { date: string; value: number }[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        const dayRevenue = orders.filter(order => {
          const orderDate = new Date(order.created_at!).toISOString().split('T')[0];
          return orderDate === dateStr;
        }).reduce((sum, order) => sum + Number(order.amount || 0), 0);
        
        revenueTrend.push({ date: dateStr, value: dayRevenue });
      }

      // VAT Collected Calculation
      // Create a map of products by SKU for quick lookup
      const productsBySku = new Map<string, any>();
      clothes.forEach(product => {
        if (product.sku) {
          productsBySku.set(product.sku, product);
        }
      });
      electronics.forEach(product => {
        if (product.sku) {
          productsBySku.set(product.sku, product);
        }
      });
      otherItems.forEach(product => {
        if (product.sku) {
          productsBySku.set(product.sku, product);
        }
      });

      // Calculate VAT collected from orders
      let vatCollected = 0;
      filteredOrders.forEach(order => {
        if (order.product_sku) {
          const product = productsBySku.get(order.product_sku);
          if (product && product.vat && product.vat_inclusive) {
            const vatPercentage = Number(product.vat);
            const orderAmount = Number(order.amount || 0);
            
            if (product.vat_inclusive === 'yes') {
              // VAT is included in the price, extract it
              // VAT amount = (orderAmount / (1 + vatPercentage/100)) * (vatPercentage/100)
              const baseAmount = orderAmount / (1 + vatPercentage / 100);
              const vatAmount = baseAmount * (vatPercentage / 100);
              vatCollected += vatAmount;
            } else if (product.vat_inclusive === 'no') {
              // VAT is exclusive - extract VAT from the order amount (which includes base + VAT)
              // For exclusive VAT, order amount = base + VAT
              // VAT = order_amount * (vat_percentage / (1 + vat_percentage))
              const vatAmount = orderAmount * (vatPercentage / (100 + vatPercentage));
              vatCollected += vatAmount;
            }
          }
        }
      });

      // Calculate previous period VAT collected for growth
      let previousVatCollected = 0;
      previousOrders.forEach(order => {
        if (order.product_sku) {
          const product = productsBySku.get(order.product_sku);
          if (product && product.vat && product.vat_inclusive) {
            const vatPercentage = Number(product.vat);
            const orderAmount = Number(order.amount || 0);
            
            if (product.vat_inclusive === 'yes') {
              const baseAmount = orderAmount / (1 + vatPercentage / 100);
              const vatAmount = baseAmount * (vatPercentage / 100);
              previousVatCollected += vatAmount;
            } else if (product.vat_inclusive === 'no') {
              // VAT is exclusive - extract VAT from the order amount
              const vatAmount = orderAmount * (vatPercentage / (100 + vatPercentage));
              previousVatCollected += vatAmount;
            }
          }
        }
      });

      const vatCollectedGrowth = previousVatCollected > 0 
        ? ((vatCollected - previousVatCollected) / previousVatCollected) * 100 
        : 0;
      
      setMetrics({
        totalRevenue,
        grossRevenue,
        netRevenue,
        revenueGrowth,
        totalOrders,
        ordersGrowth,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalProducts,
        inStockProducts,
        lowStockProducts,
        outOfStockProducts,
        totalCustomers,
        totalPending,
        totalDue,
        totalPaid,
        totalInvoices,
        paidInvoices,
        pendingInvoices,
        overdueInvoices,
        invoiceRevenue,
        activePaymentLinks,
        totalPaymentLinkRevenue,
        paymentLinkConversions,
        totalTeamMembers: team.length,
        vatCollected,
        vatCollectedGrowth,
        revenueByPaymentMethod,
        ordersByStatus,
        revenueTrend
      });
      
    } catch (error) {
      console.error('Error calculating metrics:', error);
      toast({
        title: t('common.error'),
        description: t('reports.tryAgain'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.brand_id, dateRange, toast]);

  // CRITICAL FIX: Wait for profile to be loaded before fetching data
  useEffect(() => {
    if (profile?.brand_id) {
      console.log('📊 Comprehensive Reports: Fetching data for brand:', profile.brand_id);
      calculateMetrics();
    } else {
      console.log('⏳ Comprehensive Reports: Waiting for profile data...');
    }
  }, [calculateMetrics, profile?.brand_id]);

  if (!profile?.brand_id) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2 dark:text-white">{t('reports.noData')}</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">{t('reports.tryAgain')}</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Render Mobile UI on mobile devices
  if (isMobile) {
    return (
      <AdminLayout>
        <MobileReportsUI />
      </AdminLayout>
    );
  }

  // Desktop UI
  return (
    <AdminLayout>
      <div className={`p-4 sm:p-6 lg:p-8 min-h-screen font-sans ${isDarkMode && theme === 'none' ? 'bg-black' : ''}`}>
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800 dark:text-white">{t('reports.title')}</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('reports.subtitle')}</p>
            </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[140px] rounded-full text-sm border-gray-300 dark:border-gray-700 dark:bg-gray-800">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-800 dark:border-gray-700">
                  <SelectItem value="7" className="dark:text-white dark:hover:bg-gray-700">{t('reports.last7Days')}</SelectItem>
                  <SelectItem value="30" className="dark:text-white dark:hover:bg-gray-700">{t('reports.last30Days')}</SelectItem>
                  <SelectItem value="90" className="dark:text-white dark:hover:bg-gray-700">{t('reports.last90Days')}</SelectItem>
                  <SelectItem value="180" className="dark:text-white dark:hover:bg-gray-700">{t('reports.last90Days')}</SelectItem>
                  <SelectItem value="365" className="dark:text-white dark:hover:bg-gray-700">{t('reports.lastYear')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </header>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-6 mb-6 bg-white dark:bg-gray-800 p-1 rounded-full shadow-sm">
              <TabsTrigger value="overview" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('reports.overview')}</TabsTrigger>
              <TabsTrigger value="orders" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('orders.title')}</TabsTrigger>
              <TabsTrigger value="products" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('products.title')}</TabsTrigger>
              <TabsTrigger value="customers" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('customers.title')}</TabsTrigger>
              <TabsTrigger value="invoices" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('invoicing.title')}</TabsTrigger>
              <TabsTrigger value="team" className="rounded-full text-sm dark:text-gray-300 dark:data-[state=active]:text-white">{t('team.title')}</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalRevenue')}
                  value={formatAmount(metrics?.totalRevenue || 0)}
                  change={metrics?.revenueGrowth}
                  icon={DollarSign}
                  color="green"
                  subtitle={t('reports.revenueGrowth')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalOrders')}
                  value={metrics?.totalOrders || 0}
                  change={metrics?.ordersGrowth}
                  icon={ShoppingCart}
                  color="blue"
                  subtitle={t('reports.ordersGrowth')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalProducts')}
                  value={metrics?.totalProducts || 0}
                  icon={Package}
                  color="purple"
                  subtitle={t('reports.inStockProducts')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalCustomers')}
                  value={metrics?.totalCustomers || 0}
                  icon={Users}
                  color="orange"
                  subtitle={t('reports.totalCustomers')}
                  loading={loading}
                />
              </div>

              {/* Additional Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.vatCollected')}
                  value={formatAmount(metrics?.vatCollected || 0)}
                  change={metrics?.vatCollectedGrowth}
                  icon={Receipt}
                  color="purple"
                  subtitle={t('reports.totalVatCollected')}
                  loading={loading}
                />
              </div>

              {/* Revenue Trend */}
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                  <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{t('reports.revenueTrend')}</h2>
                </div>
                <div className="p-6">
                  {loading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
                    </div>
                  ) : (
                    <AnimatedAreaChart
                      data={metrics?.revenueTrend || []}
                      color="#10B981"
                      height={300}
                    />
                  )}
                </div>
              </div>

              {/* Revenue & Orders Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{t('reports.revenueByPaymentMethod')}</h2>
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="h-[250px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
                      </div>
                    ) : (
                      <AnimatedPieChart
                        data={metrics?.revenueByPaymentMethod.map(item => ({
                          name: item.method,
                          value: item.amount
                        })) || []}
                        height={250}
                      />
                    )}
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-semibold text-gray-800 dark:text-white">{t('reports.ordersByStatus')}</h2>
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="h-[250px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
                      </div>
                    ) : (
                      <AnimatedBarChart
                        data={metrics?.ordersByStatus.map(item => ({
                          name: item.status,
                          value: item.count
                        })) || []}
                        color="#3B82F6"
                        height={250}
                      />
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Orders Tab */}
            <TabsContent value="orders" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalOrders')}
                  value={metrics?.totalOrders || 0}
                  change={metrics?.ordersGrowth}
                  icon={ShoppingCart}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.pendingOrders')}
                  value={metrics?.pendingOrders || 0}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.completedOrders')}
                  value={metrics?.completedOrders || 0}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.cancelledOrders')}
                  value={metrics?.cancelledOrders || 0}
                  icon={AlertTriangle}
                  color="red"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Products Tab */}
            <TabsContent value="products" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalProducts')}
                  value={metrics?.totalProducts || 0}
                  icon={Package}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.inStock')}
                  value={metrics?.inStockProducts || 0}
                  icon={ChevronUp}
                  color="green"
                  subtitle={t('reports.productsAvailable')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.lowStock')}
                  value={metrics?.lowStockProducts || 0}
                  icon={AlertTriangle}
                  color="orange"
                  subtitle={t('reports.needsReorder')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.outOfStock')}
                  value={metrics?.outOfStockProducts || 0}
                  icon={ChevronDown}
                  color="red"
                  subtitle={t('reports.urgentAction')}
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Customers Tab */}
            <TabsContent value="customers" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalCustomers')}
                  value={metrics?.totalCustomers || 0}
                  icon={Users}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalPaid')}
                  value={formatAmount(metrics?.totalPaid || 0)}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalDue')}
                  value={formatAmount(metrics?.totalDue || 0)}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.totalPending')}
                  value={formatAmount(metrics?.totalPending || 0)}
                  icon={AlertTriangle}
                  color="red"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Invoices Tab */}
            <TabsContent value="invoices" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalInvoices')}
                  value={metrics?.totalInvoices || 0}
                  icon={FileText}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.paidInvoices')}
                  value={metrics?.paidInvoices || 0}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.pendingInvoices')}
                  value={metrics?.pendingInvoices || 0}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.overdueInvoices')}
                  value={metrics?.overdueInvoices || 0}
                  icon={AlertTriangle}
                  color="red"
                  loading={loading}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title={t('reports.invoiceRevenue')}
                  value={formatAmount(metrics?.invoiceRevenue || 0)}
                  icon={DollarSign}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.activePaymentLinks')}
                  value={metrics?.activePaymentLinks || 0}
                  icon={LinkIcon}
                  color="blue"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Team Tab */}
            <TabsContent value="team" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalTeamMembers')}
                  value={metrics?.totalTeamMembers || 0}
                  icon={Users}
                  color="blue"
                  subtitle={t('reports.activeMembers')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.paymentLinkRevenue')}
                  value={formatAmount(metrics?.totalPaymentLinkRevenue || 0)}
                  icon={DollarSign}
                  color="green"
                  loading={loading}
                />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AdminLayout>
  );
};

export default ComprehensiveReportsClient;

