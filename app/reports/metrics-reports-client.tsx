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
import { useLanguage } from '@/contexts/LanguageContext';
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
  const { t } = useLanguage();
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
        title: t('common.error'),
        description: t('reports.tryAgain'),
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
            <h2 className="text-2xl font-semibold mb-2">{t('reports.noBrandFound')}</h2>
            <p className="text-gray-600 mb-4">{t('reports.setupBrandForMetrics')}</p>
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
              <h1 className="text-2xl font-bold text-gray-800">{t('reports.performanceMetrics')}</h1>
              <p className="text-sm text-gray-500 mt-1">{t('reports.comprehensiveBusinessAnalytics')}</p>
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

          {/* Tabs for Different Metric Categories */}
          <Tabs defaultValue="revenue" className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-6 bg-white p-1 rounded-full shadow-sm">
              <TabsTrigger value="revenue" className="rounded-full text-sm">{t('reports.totalRevenue')}</TabsTrigger>
              <TabsTrigger value="customers" className="rounded-full text-sm">{t('customers.title')}</TabsTrigger>
              <TabsTrigger value="operations" className="rounded-full text-sm">{t('orders.title')}</TabsTrigger>
              <TabsTrigger value="inventory" className="rounded-full text-sm">{t('products.title')}</TabsTrigger>
              <TabsTrigger value="team" className="rounded-full text-sm">{t('team.title')}</TabsTrigger>
            </TabsList>

            {/* Revenue Metrics Tab */}
            <TabsContent value="revenue" className="space-y-6">
              {/* Revenue KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.mrr')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.mrr || 0)}`}
                  change={metrics?.mrrGrowth}
                  icon={DollarSign}
                  color="green"
                  subtitle={t('reports.recurringSubscriptionRevenue')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.arr')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.arr || 0)}`}
                  icon={TrendingUp}
                  color="blue"
                  subtitle={t('reports.annualizedMRR')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.arpu')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.arpu || 0)}`}
                  icon={Target}
                  color="purple"
                  subtitle={t('reports.unitEconomics')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.ltv')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.ltv || 0)}`}
                  icon={Users}
                  color="orange"
                  subtitle={t('reports.expectedCustomerValue')}
                  loading={loading}
                />
              </div>

              {/* MRR Trend Chart */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-lg font-semibold text-gray-800">{t('reports.mrrTrend')}</h2>
                  <p className="text-sm text-gray-500">{t('reports.monthlyRecurringRevenueOverTime')}</p>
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
                    <h2 className="text-lg font-semibold text-gray-800">{t('reports.newVsChurnedMRR')}</h2>
                    <p className="text-sm text-gray-500">{t('reports.growthVsRetentionAnalysis')}</p>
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
                    <h2 className="text-lg font-semibold text-gray-800">{t('reports.revenueByPaymentMethod')}</h2>
                    <p className="text-sm text-gray-500">{t('reports.splitByGateway')}</p>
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
                  title={t('reports.grossRevenue')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.grossRevenue || 0)}`}
                  icon={DollarSign}
                  color="green"
                  subtitle={t('reports.totalBilledAmount')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.netRevenue')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.netRevenue || 0)}`}
                  icon={DollarSign}
                  color="blue"
                  subtitle={t('reports.afterRefundsDiscounts')}
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Customer Metrics Tab */}
            <TabsContent value="customers" className="space-y-6">
              {/* Customer KPIs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.mau')}
                  value={metrics?.mau || 0}
                  icon={Users}
                  color="blue"
                  subtitle={t('reports.last30Days')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.wau')}
                  value={metrics?.wau || 0}
                  icon={Users}
                  color="purple"
                  subtitle={t('reports.last7Days')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.dau')}
                  value={metrics?.dau || 0}
                  icon={Users}
                  color="orange"
                  subtitle={t('reports.last24Hours')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.customerChurnRate')}
                  value={`${(metrics?.customerChurnRate || 0).toFixed(1)}%`}
                  icon={TrendingDown}
                  color="red"
                  subtitle={t('reports.lostCustomers')}
                  loading={loading}
                />
              </div>

              {/* Customer Trend */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-lg font-semibold text-gray-800">{t('reports.customerGrowthTrend')}</h2>
                  <p className="text-sm text-gray-500">{t('reports.activeCustomersOverTime')}</p>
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
                  title={t('reports.activePaymentLinks')}
                  value={metrics?.activePaymentLinks || 0}
                  icon={Link}
                  color="green"
                  subtitle={t('reports.currentlyActive')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.paymentLinkConversion')}
                  value={`${(metrics?.paymentLinkConversionRate || 0).toFixed(1)}%`}
                  icon={Percent}
                  color="blue"
                  subtitle={t('reports.viewToPaymentRate')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.dso')}
                  value={`${(metrics?.dso || 0).toFixed(0)} days`}
                  icon={Clock}
                  color="orange"
                  subtitle={t('reports.avgCollectionTime')}
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Operations Tab */}
            <TabsContent value="operations" className="space-y-6">
              {/* Invoice Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <AnimatedMetricCard
                  title={t('reports.invoicesCreated')}
                  value={metrics?.invoicesCreated || 0}
                  icon={FileText}
                  color="blue"
                  subtitle={t('reports.inSelectedPeriod')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.invoicesFinalized')}
                  value={metrics?.invoicesFinalized || 0}
                  icon={CheckCircle}
                  color="green"
                  subtitle={t('reports.completedInvoices')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.invoiceFunnelRate')}
                  value={`${(metrics?.invoiceFunnelRate || 0).toFixed(1)}%`}
                  icon={Percent}
                  color="purple"
                  subtitle={t('reports.draftToPaidRate')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.avgTimeToPayment')}
                  value={`${(metrics?.avgTimeToPayment || 0).toFixed(0)} days`}
                  icon={Clock}
                  color="orange"
                  subtitle={t('reports.invoiceToPayment')}
                  loading={loading}
                />
              </div>

              {/* Fulfillment Metrics */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden p-6">
                <h2 className="text-lg font-semibold text-gray-800 mb-4">{t('reports.fulfillmentDelivery')}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <AnimatedMetricCard
                    title={t('reports.avgFulfillmentTime')}
                    value={`${(metrics?.avgFulfillmentTime || 0).toFixed(1)} days`}
                    icon={TruckIcon}
                    color="blue"
                    subtitle={t('reports.orderToShip')}
                    loading={loading}
                  />
                  <AnimatedMetricCard
                    title={t('reports.deliverySuccessRate')}
                    value={`${(metrics?.deliverySuccessRate || 0).toFixed(1)}%`}
                    icon={CheckCircle}
                    color="green"
                    subtitle={t('reports.completedDeliveries')}
                    loading={loading}
                  />
                  <AnimatedMetricCard
                    title={t('reports.returnRate')}
                    value={`${(metrics?.returnRate || 0).toFixed(1)}%`}
                    icon={TrendingDown}
                    color="red"
                    subtitle={t('reports.returnedOrders')}
                    loading={loading}
                  />
                </div>
              </div>
            </TabsContent>

            {/* Inventory Tab */}
            <TabsContent value="inventory" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <AnimatedMetricCard
                  title={t('reports.stockTurnoverRate')}
                  value={(metrics?.stockTurnoverRate || 0).toFixed(2)}
                  icon={Package}
                  color="blue"
                  subtitle={t('reports.inventoryEfficiency')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.daysOfInventory')}
                  value={`${(metrics?.daysOfInventory || 0).toFixed(0)} days`}
                  icon={Calendar}
                  color="purple"
                  subtitle={t('reports.stockWillLast')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.outOfStockIncidents')}
                  value={metrics?.outOfStockIncidents || 0}
                  icon={AlertTriangle}
                  color="red"
                  subtitle={t('reports.productsUnavailable')}
                  loading={loading}
                />
              </div>
            </TabsContent>

            {/* Team & Tax Tab */}
            <TabsContent value="team" className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AnimatedMetricCard
                  title={t('reports.totalTeamMembers')}
                  value={metrics?.activeTeamUsers || 0}
                  icon={Users}
                  color="blue"
                  subtitle={t('reports.teamUsers')}
                  loading={loading}
                />
                <AnimatedMetricCard
                  title={t('reports.taxCollected')}
                  value={`${getCurrencySymbol()}${formatAmount(metrics?.taxCollected || 0)}`}
                  icon={CreditCard}
                  color="green"
                  subtitle={t('reports.periodTaxLiabilities')}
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

