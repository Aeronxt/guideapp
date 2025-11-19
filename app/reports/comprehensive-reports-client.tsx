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
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<RealtimeMetrics | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const { toast } = useToast();
  const { formatAmount, getCurrencySymbol } = useCurrency();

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
        productsData,
        customersData,
        invoicesData,
        paymentLinksData,
        teamData
      ] = await Promise.all([
        supabase.from('orders').select('*').eq('brand_id', profile.brand_id),
        supabase.from('clothes').select('*').eq('brand_id', profile.brand_id),
        supabase.from('clientcustomers').select('*').eq('brand_id', profile.brand_id),
        supabase.from('invoices').select('*').eq('brand_id', profile.brand_id),
        supabase.from('payment_links').select('*').eq('brand_id', profile.brand_id),
        supabase.from('profiles').select('id').eq('brand_id', profile.brand_id)
      ]);
      
      const orders = ordersData.data || [];
      const products = productsData.data || [];
      const customers = customersData.data || [];
      const invoices = invoicesData.data || [];
      const paymentLinks = paymentLinksData.data || [];
      const team = teamData.data || [];
      
      // Filter orders by date range
      const filteredOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= startDate && orderDate <= endDate;
      });
      
      // Calculate previous period for growth
      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - days);
      const previousOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= previousStartDate && orderDate < startDate;
      });
      
      // Revenue Calculations
      const totalRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const grossRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.original_amount || order.amount || 0), 0);
      const totalDiscounts = filteredOrders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
      const netRevenue = grossRevenue - totalDiscounts;
      
      const previousRevenue = previousOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
      
      // Order Calculations
      const totalOrders = filteredOrders.length;
      const ordersGrowth = previousOrders.length > 0 ? ((totalOrders - previousOrders.length) / previousOrders.length) * 100 : 0;
      const pendingOrders = filteredOrders.filter(o => o.order_status === 'pending').length;
      const completedOrders = filteredOrders.filter(o => o.order_status === 'completed' || o.order_status === 'delivered').length;
      const cancelledOrders = filteredOrders.filter(o => o.order_status === 'cancelled').length;
      
      // Product Calculations
      const totalProducts = products.length;
      let inStockProducts = 0;
      let lowStockProducts = 0;
      let outOfStockProducts = 0;
      
      products.forEach(product => {
        let totalStock = 0;
        if (product.stock_by_color_size) {
          try {
            const stockData = product.stock_by_color_size as Record<string, any>;
            Object.values(stockData).forEach((colorStock) => {
              if (typeof colorStock === 'object' && colorStock !== null) {
                Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                  totalStock += Number(stock) || 0;
                });
              }
            });
          } catch (error) {
            console.error('Error parsing stock:', error);
          }
        }
        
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
      products.forEach(product => {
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
        title: "Error",
        description: "Failed to calculate metrics",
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
            <h2 className="text-2xl font-semibold mb-2">{t('reports.noData')}</h2>
            <p className="text-gray-600 mb-4">{t('reports.tryAgain')}</p>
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
      <div className="p-4 sm:p-6 lg:p-8 min-h-screen font-sans">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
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
                  <SelectItem value="180">{t('reports.last90Days')}</SelectItem>
                  <SelectItem value="365">{t('reports.lastYear')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </header>

          {/* Tabs */}
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-6 mb-6 bg-white p-1 rounded-full shadow-sm">
              <TabsTrigger value="overview" className="rounded-full text-sm">{t('reports.overview')}</TabsTrigger>
              <TabsTrigger value="orders" className="rounded-full text-sm">{t('orders.title')}</TabsTrigger>
              <TabsTrigger value="products" className="rounded-full text-sm">{t('products.title')}</TabsTrigger>
              <TabsTrigger value="customers" className="rounded-full text-sm">{t('customers.title')}</TabsTrigger>
              <TabsTrigger value="invoices" className="rounded-full text-sm">{t('invoicing.title')}</TabsTrigger>
              <TabsTrigger value="team" className="rounded-full text-sm">{t('team.title')}</TabsTrigger>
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
                  title="VAT Collected"
                  value={formatAmount(metrics?.vatCollected || 0)}
                  change={metrics?.vatCollectedGrowth}
                  icon={Receipt}
                  color="purple"
                  subtitle="Total VAT collected from orders"
                  loading={loading}
                />
              </div>

              {/* Revenue Trend */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-lg font-semibold text-gray-800">{t('reports.revenueTrend')}</h2>
                </div>
                <div className="p-6">
                  {loading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-gray-800">{t('reports.revenueByPaymentMethod')}</h2>
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="h-[250px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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

                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-gray-800">{t('reports.ordersByStatus')}</h2>
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="h-[250px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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
                  title="Total Orders"
                  value={metrics?.totalOrders || 0}
                  change={metrics?.ordersGrowth}
                  icon={ShoppingCart}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Pending Orders"
                  value={metrics?.pendingOrders || 0}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Completed Orders"
                  value={metrics?.completedOrders || 0}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Cancelled Orders"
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
                  title="Total Products"
                  value={metrics?.totalProducts || 0}
                  icon={Package}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="In Stock"
                  value={metrics?.inStockProducts || 0}
                  icon={ChevronUp}
                  color="green"
                  subtitle="Products available"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Low Stock"
                  value={metrics?.lowStockProducts || 0}
                  icon={AlertTriangle}
                  color="orange"
                  subtitle="Needs reorder"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Out of Stock"
                  value={metrics?.outOfStockProducts || 0}
                  icon={ChevronDown}
                  color="red"
                  subtitle="Urgent action"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Customers Tab */}
            <TabsContent value="customers" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title="Total Customers"
                  value={metrics?.totalCustomers || 0}
                  icon={Users}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Total Paid"
                  value={formatAmount(metrics?.totalPaid || 0)}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Total Due"
                  value={formatAmount(metrics?.totalDue || 0)}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Total Pending"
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
                  title="Total Invoices"
                  value={metrics?.totalInvoices || 0}
                  icon={FileText}
                  color="blue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Paid Invoices"
                  value={metrics?.paidInvoices || 0}
                  icon={CheckCircle}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Pending Invoices"
                  value={metrics?.pendingInvoices || 0}
                  icon={Clock}
                  color="orange"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Overdue Invoices"
                  value={metrics?.overdueInvoices || 0}
                  icon={AlertTriangle}
                  color="red"
                  loading={loading}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title="Invoice Revenue"
                  value={formatAmount(metrics?.invoiceRevenue || 0)}
                  icon={DollarSign}
                  color="green"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Active Payment Links"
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
                  title="Total Team Members"
                  value={metrics?.totalTeamMembers || 0}
                  icon={Users}
                  color="blue"
                  subtitle="Active members"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Payment Link Revenue"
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

