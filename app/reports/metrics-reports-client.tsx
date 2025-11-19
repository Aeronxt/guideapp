'use client'

import React, { useState, useEffect } from 'react';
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
  Link,
  TruckIcon,
  CreditCard,
  BarChart3,
  PieChart as PieChartIcon,
  CheckCircle,
  Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { calculateAllMetrics, MetricsData, MetricsFilters } from '@/lib/metrics-calculator';
import { AnimatedMetricCard } from '@/app/components/metrics/AnimatedMetricCard';
import { 
  AnimatedLineChart, 
  AnimatedAreaChart, 
  AnimatedBarChart,
  AnimatedStackedBarChart,
  AnimatedPieChart,
  WaterfallChart
} from '@/app/components/metrics/AnimatedCharts';

const MetricsReportsClient: React.FC = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const { toast } = useToast();
  const { formatAmount, getCurrencySymbol } = useCurrency();
  
  // CRITICAL FIX: Wait for profile to be loaded before fetching data
  useEffect(() => {
    if (profile?.brand_id) {
      console.log('📊 Metrics Reports: Fetching data for brand:', profile.brand_id);
      fetchMetrics();
    } else {
      console.log('⏳ Metrics Reports: Waiting for profile data...');
    }
  }, [dateRange, profile?.brand_id]);

  const fetchMetrics = async () => {
    if (!profile?.brand_id) return;
    
    try {
      setLoading(true);
      
      const days = parseInt(dateRange);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      // Calculate compare period
      const compareEndDate = new Date(startDate);
      const compareStartDate = new Date(compareEndDate);
      compareStartDate.setDate(compareStartDate.getDate() - days);
      
      const filters: MetricsFilters = {
        brandId: profile.brand_id,
        startDate,
        endDate,
        compareStartDate,
        compareEndDate
      };
      
      const metricsData = await calculateAllMetrics(filters);
      setMetrics(metricsData);
    } catch (error) {
      console.error('Error fetching metrics:', error);
      toast({
        title: "Error",
        description: "Failed to fetch metrics data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!profile?.brand_id) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No Brand Found</h2>
            <p className="text-gray-600 mb-4">You need to set up a brand to view metrics.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 min-h-screen font-sans">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Performance Metrics</h1>
              <p className="text-sm text-gray-500 mt-1">Comprehensive business analytics and KPIs</p>
            </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[140px] rounded-full text-sm border-gray-300">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Last 7 days</SelectItem>
                  <SelectItem value="30">Last 30 days</SelectItem>
                  <SelectItem value="90">Last 3 months</SelectItem>
                  <SelectItem value="180">Last 6 months</SelectItem>
                  <SelectItem value="365">Last year</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </header>

          {/* Tabs for Different Metric Categories */}
          <Tabs defaultValue="revenue" className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-6 bg-white p-1 rounded-full shadow-sm">
              <TabsTrigger value="revenue" className="rounded-full text-sm">Revenue</TabsTrigger>
              <TabsTrigger value="customers" className="rounded-full text-sm">Customers</TabsTrigger>
              <TabsTrigger value="operations" className="rounded-full text-sm">Operations</TabsTrigger>
              <TabsTrigger value="inventory" className="rounded-full text-sm">Inventory</TabsTrigger>
              <TabsTrigger value="team" className="rounded-full text-sm">Team & Tax</TabsTrigger>
            </TabsList>

            {/* Revenue Metrics Tab */}
            <TabsContent value="revenue" className="space-y-6">
              {/* Revenue KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title="MRR (Monthly Recurring Revenue)"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.mrr || 0)}`}
                  change={metrics?.mrrGrowth}
                  icon={DollarSign}
                  color="green"
                  subtitle="Recurring subscription revenue"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="ARR (Annual Recurring Revenue)"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.arr || 0)}`}
                  icon={TrendingUp}
                  color="blue"
                  subtitle="Annualized MRR"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="ARPU (Avg Revenue Per User)"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.arpu || 0)}`}
                  icon={Target}
                  color="purple"
                  subtitle="Unit economics"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="LTV (Customer Lifetime Value)"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.ltv || 0)}`}
                  icon={Users}
                  color="orange"
                  subtitle="Expected customer value"
                  loading={loading}
                />
              </div>

              {/* MRR Trend Chart */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-lg font-semibold text-gray-800">MRR Trend</h2>
                  <p className="text-sm text-gray-500">Monthly recurring revenue over time</p>
                </div>
                <div className="p-6">
                  {loading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                  ) : (
                    <AnimatedAreaChart
                      data={metrics?.mrrTrend || []}
                      color="#10B981"
                      height={300}
                    />
                  )}
                </div>
              </div>

              {/* New MRR vs Churned MRR */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-gray-800">New vs Churned MRR</h2>
                    <p className="text-sm text-gray-500">Growth vs retention analysis</p>
                  </div>
                  <div className="p-6">
                    {loading ? (
                      <div className="h-[250px] flex items-center justify-center">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                      </div>
                    ) : (
                      <WaterfallChart
                        data={[
                          { name: 'New MRR', value: metrics?.newMRR || 0, type: 'positive' },
                          { name: 'Churned MRR', value: -(metrics?.churnedMRR || 0), type: 'negative' },
                          { name: 'Net MRR', value: (metrics?.newMRR || 0) - (metrics?.churnedMRR || 0), type: 'total' }
                        ]}
                        height={250}
                      />
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  <div className="p-4 border-b">
                    <h2 className="text-lg font-semibold text-gray-800">Revenue by Payment Method</h2>
                    <p className="text-sm text-gray-500">Split by gateway</p>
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
              </div>

              {/* Gross vs Net Revenue */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title="Gross Revenue"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.grossRevenue || 0)}`}
                  icon={DollarSign}
                  color="green"
                  subtitle="Total billed amount"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Net Revenue"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.netRevenue || 0)}`}
                  icon={DollarSign}
                  color="blue"
                  subtitle="After refunds & discounts"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Customer Metrics Tab */}
            <TabsContent value="customers" className="space-y-6">
              {/* Customer KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title="MAU (Monthly Active Users)"
                  value={metrics?.mau || 0}
                  icon={Users}
                  color="blue"
                  subtitle="Last 30 days"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="WAU (Weekly Active Users)"
                  value={metrics?.wau || 0}
                  icon={Users}
                  color="purple"
                  subtitle="Last 7 days"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="DAU (Daily Active Users)"
                  value={metrics?.dau || 0}
                  icon={Users}
                  color="orange"
                  subtitle="Last 24 hours"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Customer Churn Rate"
                  value={`${(metrics?.customerChurnRate || 0).toFixed(1)}%`}
                  icon={TrendingDown}
                  color="red"
                  subtitle="Lost customers"
                  loading={loading}
                />
              </div>

              {/* Customer Trend */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-lg font-semibold text-gray-800">Customer Growth Trend</h2>
                  <p className="text-sm text-gray-500">Active customers over time</p>
                </div>
                <div className="p-6">
                  {loading ? (
                    <div className="h-[300px] flex items-center justify-center">
                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                  ) : (
                    <AnimatedLineChart
                      data={metrics?.customerTrend.map(item => ({
                        date: item.date,
                        value: item.active
                      })) || []}
                      color="#3B82F6"
                      height={300}
                    />
                  )}
                </div>
              </div>

              {/* Payment Links & Invoices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <AnimatedMetricCard
                  title="Active Payment Links"
                  value={metrics?.activePaymentLinks || 0}
                  icon={Link}
                  color="green"
                  subtitle="Currently active"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Payment Link Conversion"
                  value={`${(metrics?.paymentLinkConversionRate || 0).toFixed(1)}%`}
                  icon={Percent}
                  color="blue"
                  subtitle="View to payment rate"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="DSO (Days Sales Outstanding)"
                  value={`${(metrics?.dso || 0).toFixed(0)} days`}
                  icon={Clock}
                  color="orange"
                  subtitle="Avg collection time"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Operations Tab */}
            <TabsContent value="operations" className="space-y-6">
              {/* Invoice Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title="Invoices Created"
                  value={metrics?.invoicesCreated || 0}
                  icon={FileText}
                  color="blue"
                  subtitle="In selected period"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Invoices Finalized"
                  value={metrics?.invoicesFinalized || 0}
                  icon={CheckCircle}
                  color="green"
                  subtitle="Completed invoices"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Invoice Funnel Rate"
                  value={`${(metrics?.invoiceFunnelRate || 0).toFixed(1)}%`}
                  icon={Percent}
                  color="purple"
                  subtitle="Draft to paid rate"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Avg Time to Payment"
                  value={`${(metrics?.avgTimeToPayment || 0).toFixed(0)} days`}
                  icon={Clock}
                  color="orange"
                  subtitle="Invoice to payment"
                  loading={loading}
                />
              </div>

              {/* Fulfillment Metrics */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">Fulfillment & Delivery</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <AnimatedMetricCard
                    title="Avg Fulfillment Time"
                    value={`${(metrics?.avgFulfillmentTime || 0).toFixed(1)} days`}
                    icon={TruckIcon}
                    color="blue"
                    subtitle="Order to ship"
                    loading={loading}
                  />
                  <AnimatedMetricCard
                    title="Delivery Success Rate"
                    value={`${(metrics?.deliverySuccessRate || 0).toFixed(1)}%`}
                    icon={CheckCircle}
                    color="green"
                    subtitle="Completed deliveries"
                    loading={loading}
                  />
                  <AnimatedMetricCard
                    title="Return Rate"
                    value={`${(metrics?.returnRate || 0).toFixed(1)}%`}
                    icon={TrendingDown}
                    color="red"
                    subtitle="Returned orders"
                    loading={loading}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Inventory Tab */}
            <TabsContent value="inventory" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <AnimatedMetricCard
                  title="Stock Turnover Rate"
                  value={(metrics?.stockTurnoverRate || 0).toFixed(2)}
                  icon={Package}
                  color="blue"
                  subtitle="Inventory efficiency"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Days of Inventory"
                  value={`${(metrics?.daysOfInventory || 0).toFixed(0)} days`}
                  icon={Calendar}
                  color="purple"
                  subtitle="Stock will last"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Out of Stock Incidents"
                  value={metrics?.outOfStockIncidents || 0}
                  icon={AlertTriangle}
                  color="red"
                  subtitle="Products unavailable"
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Team & Tax Tab */}
            <TabsContent value="team" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title="Active Team Members"
                  value={metrics?.activeTeamUsers || 0}
                  icon={Users}
                  color="blue"
                  subtitle="Team users"
                  loading={loading}
                />
                <AnimatedMetricCard
                  title="Tax Collected"
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.taxCollected || 0)}`}
                  icon={CreditCard}
                  color="green"
                  subtitle="Period tax liabilities"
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

export default MetricsReportsClient;

