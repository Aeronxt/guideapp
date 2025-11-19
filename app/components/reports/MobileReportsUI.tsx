'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import { 
  ChevronDown,
  TrendingUp, 
  TrendingDown, 
  Package, 
  Users,
  FileText,
  Link as LinkIcon,
  CheckCircle,
  Clock,
  AlertTriangle,
  Receipt,
  X,
} from 'lucide-react';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface RealtimeMetrics {
  totalRevenue: number;
  grossRevenue: number;
  netRevenue: number;
  revenueGrowth: number;
  totalOrders: number;
  ordersGrowth: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  totalProducts: number;
  inStockProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalCustomers: number;
  totalPending: number;
  totalDue: number;
  totalPaid: number;
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  vatCollected: number;
  vatCollectedGrowth: number;
  overdueInvoices: number;
  invoiceRevenue: number;
  activePaymentLinks: number;
  totalPaymentLinkRevenue: number;
  paymentLinkConversions: number;
  totalTeamMembers: number;
  revenueByPaymentMethod: { method: string; amount: number }[];
  ordersByStatus: { status: string; count: number }[];
  revenueTrend: { date: string; value: number }[];
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const MobileReportsUI: React.FC = () => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<RealtimeMetrics | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showTabFilter, setShowTabFilter] = useState(false);
  const { toast } = useToast();
  const { formatAmount } = useCurrency();

  // VAT Manager state
  const [menuOpen, setMenuOpen] = useState(false);
  const [showVatManager, setShowVatManager] = useState(false);
  const [vatOrders, setVatOrders] = useState<any[]>([]);
  const [vatTotal, setVatTotal] = useState<number>(0);
  const [vatResetDate, setVatResetDate] = useState<string | null>(null);
  const [vatLoading, setVatLoading] = useState<boolean>(false);

  // Revolut-style spring animations
  const springConfig = {
    type: "spring" as const,
    stiffness: 300,
    damping: 30,
    mass: 0.8
  };

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
    transition: swiftTransition
  };

  const scaleIn = {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.95 },
    transition: swiftTransition
  };

  const slideInFromRight = {
    initial: { opacity: 0, x: 50 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -50 },
    transition: swiftTransition
  };

  const calculateMetrics = useCallback(async () => {
    if (!profile?.brand_id) return;
    
    try {
      setLoading(true);
      
      const days = parseInt(dateRange);
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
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
      
      const filteredOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= startDate && orderDate <= endDate;
      });
      
      const previousStartDate = new Date(startDate);
      previousStartDate.setDate(previousStartDate.getDate() - days);
      const previousOrders = orders.filter(order => {
        const orderDate = new Date(order.created_at!);
        return orderDate >= previousStartDate && orderDate < startDate;
      });
      
      const totalRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const grossRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.original_amount || order.amount || 0), 0);
      const totalDiscounts = filteredOrders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
      const netRevenue = grossRevenue - totalDiscounts;
      
      const previousRevenue = previousOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const revenueGrowth = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;
      
      const totalOrders = filteredOrders.length;
      const ordersGrowth = previousOrders.length > 0 ? ((totalOrders - previousOrders.length) / previousOrders.length) * 100 : 0;
      const pendingOrders = filteredOrders.filter(o => o.order_status === 'pending').length;
      const completedOrders = filteredOrders.filter(o => o.order_status === 'completed' || o.order_status === 'delivered').length;
      const cancelledOrders = filteredOrders.filter(o => o.order_status === 'cancelled').length;
      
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
      
      const totalCustomers = customers.length;
      const totalPending = customers.reduce((sum, customer) => sum + Number(customer.pending_amount || 0), 0);
      const totalDue = customers.reduce((sum, customer) => sum + Number(customer.due_amount || 0), 0);
      const totalPaid = customers.reduce((sum, customer) => sum + Number(customer.paid_amount || 0), 0);
      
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
      
      const activePaymentLinks = paymentLinks.filter(link => link.is_active).length;
      const totalPaymentLinkRevenue = paymentLinks.reduce((sum, link) => sum + Number(link.total_revenue || 0), 0);
      const paymentLinkConversions = paymentLinks.reduce((sum, link) => sum + Number(link.conversion_count || 0), 0);
      
      const revenueByMethod: Record<string, number> = {};
      filteredOrders.forEach(order => {
        const method = order.payment_method || 'Unknown';
        revenueByMethod[method] = (revenueByMethod[method] || 0) + Number(order.amount || 0);
      });
      const revenueByPaymentMethod = Object.entries(revenueByMethod).map(([method, amount]) => ({
        method,
        amount
      }));
      
      const ordersByStatusMap: Record<string, number> = {};
      filteredOrders.forEach(order => {
        const status = order.order_status || 'unknown';
        ordersByStatusMap[status] = (ordersByStatusMap[status] || 0) + 1;
      });
      const ordersByStatus = Object.entries(ordersByStatusMap).map(([status, count]) => ({
        status,
        count
      }));
      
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
      const productsBySku = new Map<string, any>();
      products.forEach(product => {
        if (product.sku) {
          productsBySku.set(product.sku, product);
        }
      });

      let vatCollected = 0;
      filteredOrders.forEach(order => {
        if (order.product_sku) {
          const product = productsBySku.get(order.product_sku);
          if (product && product.vat && product.vat_inclusive) {
            const vatPercentage = Number(product.vat);
            const orderAmount = Number(order.amount || 0);
            
            if (product.vat_inclusive === 'yes') {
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
  }, [profile?.brand_id, dateRange, toast, formatAmount]);

  useEffect(() => {
    if (profile?.brand_id) {
      calculateMetrics();
    }
  }, [calculateMetrics, profile?.brand_id]);

  const dateRangeOptions = [
    { value: '7', label: t('reports.last7Days') },
    { value: '30', label: t('reports.last30Days') },
    { value: '90', label: t('reports.last90Days') },
    { value: '180', label: t('reports.last90Days') },
    { value: '365', label: t('reports.lastYear') }
  ];

  const tabs = [
    { id: 'overview', label: t('reports.overview') },
    { id: 'orders', label: t('orders.title') },
    { id: 'products', label: t('products.title') },
    { id: 'customers', label: t('customers.title') },
    { id: 'invoices', label: t('invoicing.title') },
    { id: 'team', label: t('team.title') }
  ];

  const selectedDateLabel = dateRangeOptions.find(d => d.value === dateRange)?.label || 'This month';

  // Improved mini line chart component with better sizing and date labels
  function MiniLineChart({ data, color = '#10B981', showDates = false }: { data: { date: string; value: number }[], color?: string, showDates?: boolean }) {
    if (!data || data.length === 0) return null;

    const max = Math.max(...data.map(d => d.value), 1);
    const min = Math.min(...data.map(d => d.value), 0);
    const range = max - min || 1;

    const points = data.map((d, i) => {
      const x = (i / (data.length - 1)) * 100;
      const y = 80 - ((d.value - min) / range) * 60; // Constrained to 20-80% of viewBox
      return `${x},${y}`;
    }).join(' ');

    // Generate date labels
    const getDateLabels = () => {
      if (data.length <= 5) {
        // Show all dates for small datasets
        return data.map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
      } else {
        // Show every nth date for larger datasets
        const step = Math.ceil(data.length / 5);
        return data.filter((_, i) => i % step === 0 || i === data.length - 1).map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
      }
    };

    return (
      <motion.div 
        className="w-full px-2 mt-3"
        initial={{ opacity: 0, scaleY: 0 }}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{ ...swiftTransition, delay: 0.1 }}
      >
        <motion.svg 
          viewBox="0 0 100 100" 
          className="w-full h-20" 
          preserveAspectRatio="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ ...swiftTransition, delay: 0.2 }}
        >
          <motion.polyline
            points={points}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ ...swiftTransition, delay: 0.3, duration: 0.8 }}
          />
        </motion.svg>
        {showDates && (
          <motion.div 
            className="flex justify-between mt-1 px-1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...swiftTransition, delay: 0.4 }}
          >
            {getDateLabels().map((label, i) => (
              <motion.span 
                key={i} 
                className="text-xs text-gray-400" 
                style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...swiftTransition, delay: 0.5 + i * 0.05 }}
              >
                {label}
              </motion.span>
            ))}
          </motion.div>
        )}
      </motion.div>
    );
  }

  // Improved mini bar chart with better sizing and date labels
  function MiniBarChart({ data, maxBars = 12, showDates = false, dateData }: { data: number[], maxBars?: number, showDates?: boolean, dateData?: { date: string; value: number }[] }) {
    if (!data || data.length === 0) return null;

    const displayData = data.slice(-maxBars);
    const max = Math.max(...displayData, 1);

    // Generate date labels for bar chart
    const getBarDateLabels = () => {
      if (!dateData || dateData.length === 0) return [];
      
      const displayDates = dateData.slice(-maxBars);
      if (displayDates.length <= 5) {
        return displayDates.map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
      } else {
        const step = Math.ceil(displayDates.length / 5);
        return displayDates.filter((_, i) => i % step === 0 || i === displayDates.length - 1).map(d => {
          const date = new Date(d.date);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        });
      }
    };

    return (
      <motion.div 
        className="w-full px-4 mt-3"
        initial={{ opacity: 0, scaleY: 0 }}
        animate={{ opacity: 1, scaleY: 1 }}
        transition={{ ...swiftTransition, delay: 0.1 }}
      >
        <div className="flex items-end justify-between gap-1.5 h-20">
          {displayData.map((value, i) => {
            const height = Math.max((value / max) * 100, 4);
            const isActive = i === displayData.length - 1;
            return (
              <motion.div
                key={i}
                className="flex-1 rounded-t-lg transition-all max-w-[10px]"
                style={{
                  height: `${height}%`,
                  backgroundColor: isActive ? '#000' : '#E5E7EB',
                }}
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{ 
                  ...swiftTransition, 
                  delay: 0.2 + i * 0.05,
                  duration: 0.6 
                }}
              />
            );
          })}
        </div>
        {showDates && (
          <motion.div 
            className="flex justify-between mt-1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...swiftTransition, delay: 0.4 }}
          >
            {getBarDateLabels().map((label, i) => (
              <motion.span 
                key={i} 
                className="text-xs text-gray-400" 
                style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...swiftTransition, delay: 0.5 + i * 0.05 }}
              >
                {label}
              </motion.span>
            ))}
          </motion.div>
        )}
      </motion.div>
    );
  }

  // Get cards data based on active tab
  const getCardsForTab = (): Array<{
    id: string;
    title: string;
    subtitle: string;
    value: string;
    change?: number;
    chart?: React.ReactNode;
    icon?: React.ReactNode;
  }> => {
    switch (activeTab) {
      case 'overview':
        return [
          {
            id: 'revenue',
            title: 'Revenue',
            subtitle: 'Total revenue generated',
            value: formatAmount(metrics?.totalRevenue || 0),
            change: metrics?.revenueGrowth,
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#10B981" showDates={true} />
          },
          {
            id: 'orders',
            title: 'Orders',
            subtitle: formatAmount(metrics?.totalRevenue || 0),
            value: `${metrics?.totalOrders || 0}`,
            change: metrics?.ordersGrowth,
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'customers',
            title: 'Customers',
            subtitle: 'Total registered',
            value: `${metrics?.totalCustomers || 0}`,
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#3B82F6" showDates={true} />
          },
          {
            id: 'vat-collected',
            title: 'VAT Collected',
            subtitle: 'Total VAT from orders',
            value: formatAmount(metrics?.vatCollected || 0),
            change: metrics?.vatCollectedGrowth,
          }
        ];
      
      case 'orders':
        return [
          {
            id: 'total-orders',
            title: 'Total Orders',
            subtitle: `${metrics?.totalOrders || 0} orders`,
            value: formatAmount(metrics?.totalRevenue || 0),
            change: metrics?.ordersGrowth,
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'pending',
            title: 'Pending',
            subtitle: 'Awaiting processing',
            value: `${metrics?.pendingOrders || 0}`,
            icon: <Clock className="w-6 h-6 text-orange-500" />
          },
          {
            id: 'completed',
            title: 'Completed',
            subtitle: 'Successfully delivered',
            value: `${metrics?.completedOrders || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          }
        ];

      case 'products':
        return [
          {
            id: 'total-products',
            title: 'Total Products',
            subtitle: 'In inventory',
            value: `${metrics?.totalProducts || 0}`,
            icon: <Package className="w-6 h-6 text-blue-500" />
          },
          {
            id: 'in-stock',
            title: 'In Stock',
            subtitle: 'Available products',
            value: `${metrics?.inStockProducts || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'low-stock',
            title: 'Low Stock',
            subtitle: 'Needs reorder',
            value: `${metrics?.lowStockProducts || 0}`,
            icon: <AlertTriangle className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'customers':
        return [
          {
            id: 'total-customers',
            title: 'Total Customers',
            subtitle: `${metrics?.totalCustomers || 0} customers`,
            value: formatAmount(metrics?.totalPaid || 0),
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#8B5CF6" showDates={true} />
          },
          {
            id: 'paid',
            title: 'Paid',
            subtitle: 'Total paid amount',
            value: formatAmount(metrics?.totalPaid || 0),
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'due',
            title: 'Due',
            subtitle: 'Outstanding balance',
            value: formatAmount(metrics?.totalDue || 0),
            icon: <Clock className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'invoices':
        return [
          {
            id: 'total-invoices',
            title: 'Total Invoices',
            subtitle: `${metrics?.totalInvoices || 0} invoices`,
            value: formatAmount(metrics?.invoiceRevenue || 0),
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'paid-invoices',
            title: 'Paid',
            subtitle: 'Completed invoices',
            value: `${metrics?.paidInvoices || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'pending-invoices',
            title: 'Pending',
            subtitle: 'Awaiting payment',
            value: `${metrics?.pendingInvoices || 0}`,
            icon: <Clock className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'team':
        return [
          {
            id: 'team-members',
            title: 'Team Members',
            subtitle: 'Active members',
            value: `${metrics?.totalTeamMembers || 0}`,
            icon: <Users className="w-6 h-6 text-blue-500" />
          },
          {
            id: 'payment-links',
            title: 'Payment Links',
            subtitle: 'Active links',
            value: `${metrics?.activePaymentLinks || 0}`,
            icon: <LinkIcon className="w-6 h-6 text-purple-500" />
          },
          {
            id: 'link-revenue',
            title: 'Link Revenue',
            subtitle: 'From payment links',
            value: formatAmount(metrics?.totalPaymentLinkRevenue || 0),
            icon: <FileText className="w-6 h-6 text-green-500" />
          }
        ];

      default:
        return [];
    }
  };

  const cards = getCardsForTab();

  const openVatManager = async () => {
    if (!profile?.brand_id) return;
    setMenuOpen(false);
    setShowVatManager(true);
    setVatLoading(true);
    try {
      // Fetch reset date
      const { data: brandRow } = await supabase
        .from('brands')
        .select('vat_reset_date')
        .eq('id', profile.brand_id)
        .single();
      const resetDate: string | null = brandRow?.vat_reset_date || null;
      setVatResetDate(resetDate);

      // Fetch orders and products
      const [{ data: orders }, { data: products }] = await Promise.all([
        supabase.from('orders').select('*').eq('brand_id', profile.brand_id).order('created_at', { ascending: false }),
        supabase.from('clothes').select('sku, vat, vat_inclusive, name, original_price, selling_price, image_url').eq('brand_id', profile.brand_id)
      ]);

      const productsBySku = new Map<string, any>();
      (products || []).forEach((p) => {
        if (p.sku) productsBySku.set(p.sku, p);
      });

      const sinceReset = (o: any) => {
        if (!resetDate) return true;
        if (!o.created_at) return false;
        return new Date(o.created_at) >= new Date(resetDate);
      };

      let totalVat = 0;
      const rows: any[] = [];
      (orders || []).forEach((o) => {
        if (!sinceReset(o)) return;
        if (!o.product_sku) return;
        const prod = productsBySku.get(o.product_sku);
        if (!prod || !prod.vat || !prod.vat_inclusive) return;
        const vatPct = Number(prod.vat);
        const orderAmount = Number(o.amount || 0);
        let vatAmount = 0;
        if (prod.vat_inclusive === 'yes') {
          const base = orderAmount / (1 + vatPct / 100);
          vatAmount = base * (vatPct / 100);
        } else {
          // exclusive: extract VAT portion from total paid
          vatAmount = orderAmount * (vatPct / (100 + vatPct));
        }
        if (vatAmount > 0) {
          totalVat += vatAmount;
          rows.push({
            order: o,
            product: prod,
            vatAmount,
            productPrice: prod.selling_price || prod.original_price || 0
          });
        }
      });

      setVatTotal(totalVat);
      setVatOrders(rows);
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Failed to load VAT data', variant: 'destructive' });
    } finally {
      setVatLoading(false);
    }
  };

  const handleVatPaid = async () => {
    if (!profile?.brand_id) return;
    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('brands')
        .update({ vat_reset_date: now })
        .eq('id', profile.brand_id);
      if (error) throw error;
      setVatResetDate(now);
      // Refresh list after setting reset date
      await openVatManager();
      toast({ title: 'Success', description: 'VAT reset date set to now.' });
    } catch (e) {
      console.error(e);
      toast({ title: 'Error', description: 'Failed to set VAT reset date', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-gray-50"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-4 pt-6 pb-4">
          {/* Header Row with title and menu */}
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-semibold text-gray-900">{t('reports.title') || 'Reports'}</h1>
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="p-2 active:scale-95 transition"
                aria-label="More options"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="5" cy="12" r="2" fill="#111"/>
                  <circle cx="12" cy="12" r="2" fill="#111"/>
                  <circle cx="19" cy="12" r="2" fill="#111"/>
                </svg>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={swiftTransition}
                    className="absolute right-0 mt-2 w-44 bg-white border border-gray-200 rounded-2xl shadow-lg overflow-hidden z-30"
                  >
                    <button
                      onClick={openVatManager}
                      className="w-full text-left px-4 py-3 text-sm hover:bg-gray-50"
                    >
                      Manage VAT
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
          
          {/* Filters Row */}
          <motion.div 
            className="flex items-center justify-between"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...swiftTransition, delay: 0.2 }}
          >
            {/* Tab Filter */}
            <div className="relative">
              <motion.button
                onClick={() => setShowTabFilter(!showTabFilter)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg"
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.02 }}
                transition={springConfig}
              >
                <span className="text-sm font-medium text-gray-900" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {tabs.find(t => t.id === activeTab)?.label}
                </span>
                <motion.div
                  animate={{ rotate: showTabFilter ? 180 : 0 }}
                  transition={swiftTransition}
                >
                  <ChevronDown className="w-4 h-4 text-gray-600" />
                </motion.div>
              </motion.button>

              <AnimatePresence>
                {showTabFilter && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 bg-black/20 z-40"
                      onClick={() => setShowTabFilter(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={swiftTransition}
                      className="absolute top-full mt-2 left-0 w-48 bg-white rounded-xl shadow-lg z-50 overflow-hidden"
                    >
                      {tabs.map((tab, index) => (
                        <motion.button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setShowTabFilter(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                            activeTab === tab.id
                              ? 'bg-gray-100 text-gray-900 font-medium'
                              : 'text-gray-600 hover:bg-gray-50'
                          }`}
                          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ ...swiftTransition, delay: index * 0.05 }}
                          whileHover={{ backgroundColor: 'rgba(249, 250, 251, 0.8)' }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {tab.label}
                        </motion.button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Date Filter */}
            <div className="relative">
              <motion.button
                onClick={() => setShowDateFilter(!showDateFilter)}
                className="text-sm font-medium text-blue-600"
                style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.05 }}
                transition={springConfig}
              >
                {selectedDateLabel}
              </motion.button>

              <AnimatePresence>
                {showDateFilter && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="fixed inset-0 bg-black/20 z-40"
                      onClick={() => setShowDateFilter(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute top-full mt-2 right-0 w-40 bg-white rounded-xl shadow-lg z-50 overflow-hidden"
                    >
                      {dateRangeOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => {
                            setDateRange(option.value);
                            setShowDateFilter(false);
                          }}
                          className={`w-full text-left px-4 py-3 text-sm transition-colors ${
                            dateRange === option.value
                              ? 'bg-gray-100 text-gray-900 font-medium'
                              : 'text-gray-600 hover:bg-gray-50'
                          }`}
                          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        >
                          {option.label}
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Cards */}
      <motion.div 
        className="px-4 pt-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...swiftTransition, delay: 0.3 }}
      >
        <div 
          className="space-y-4"
        >
          {cards.map((card, index) => (
              <motion.div
                key={card.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...swiftTransition, delay: 0.4 + index * 0.1 }}
              >
                <motion.div 
                  className="bg-white rounded-3xl p-6 shadow-sm"
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={springConfig}
                >
                  {/* Card Header */}
                  <motion.div 
                    className="flex items-start justify-between mb-2"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...swiftTransition, delay: 0.5 + index * 0.1 }}
                  >
                    <div className="flex-1">
                      <motion.p 
                        className="text-sm text-gray-500 mb-1" 
                        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...swiftTransition, delay: 0.6 + index * 0.1 }}
                      >
                        {card.title}
                      </motion.p>
                      <motion.h2 
                        className="text-3xl font-bold text-gray-900" 
                        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ ...swiftTransition, delay: 0.7 + index * 0.1 }}
                      >
                        {card.value}
                      </motion.h2>
                      <motion.p 
                        className="text-xs text-gray-400 mt-1" 
                        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...swiftTransition, delay: 0.8 + index * 0.1 }}
                      >
                        {card.subtitle}
                      </motion.p>
                    </div>
                    {card.icon && (
                      <motion.div 
                        className="p-3 bg-gray-50 rounded-xl flex-shrink-0"
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ ...swiftTransition, delay: 0.9 + index * 0.1 }}
                        whileHover={{ scale: 1.1, rotate: 5 }}
                      >
                        {card.icon}
                      </motion.div>
                    )}
                  </motion.div>

                  {/* Change Indicator */}
                  {card.change !== undefined && (
                    <motion.div 
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium mb-2 ${
                        card.change >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                      }`} 
                      style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                      initial={{ opacity: 0, scale: 0 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...swiftTransition, delay: 1.0 + index * 0.1 }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <motion.div
                        initial={{ rotate: -180 }}
                        animate={{ rotate: 0 }}
                        transition={{ ...swiftTransition, delay: 1.1 + index * 0.1 }}
                      >
                        {card.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      </motion.div>
                      {Math.abs(card.change).toFixed(1)}%
                    </motion.div>
                  )}

                  {/* Chart */}
                  {card.chart && (
                    <div className="mt-2 -mx-2">
                      {card.chart}
                    </div>
                  )}
                </motion.div>
              </motion.div>
            ))}
        </div>
      </motion.div>

      {/* Overview Section */}
      <motion.div 
        className="px-4 pt-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...swiftTransition, delay: 0.6 }}
      >
        <motion.h2 
          className="text-xl font-bold text-gray-900 mb-4" 
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...swiftTransition, delay: 0.7 }}
        >
          Overview
        </motion.h2>

        {/* Revenue Trend */}
        <motion.div 
          className="bg-white rounded-3xl p-6 shadow-sm mb-4"
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...swiftTransition, delay: 0.8 }}
          whileHover={{ scale: 1.01, y: -2 }}
        >
          <motion.div 
            className="mb-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...swiftTransition, delay: 0.9 }}
          >
            <p className="text-sm text-gray-500 mb-1" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              Revenue trend
            </p>
            <h3 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {formatAmount(metrics?.totalRevenue || 0)}
            </h3>
          </motion.div>

          {/* Line Chart */}
          <div className="mt-4 -mx-2">
            <MiniLineChart data={metrics?.revenueTrend || []} color="#10B981" showDates={true} />
          </div>
        </motion.div>

        {/* Additional Metrics Cards */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...swiftTransition, delay: 1.0 }}
            whileHover={{ scale: 1.02, y: -2 }}
          >
            <motion.p 
              className="text-xs text-gray-500 mb-2" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...swiftTransition, delay: 1.1 }}
            >
              Net Revenue
            </motion.p>
            <motion.h4 
              className="text-xl font-bold text-gray-900" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...swiftTransition, delay: 1.2 }}
            >
              {formatAmount(metrics?.netRevenue || 0)}
            </motion.h4>
            {metrics?.revenueGrowth !== undefined && (
              <motion.div 
                className={`flex items-center gap-1 mt-2 text-xs font-medium ${
                  metrics.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'
                }`} 
                style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...swiftTransition, delay: 1.3 }}
              >
                {metrics.revenueGrowth >= 0 ? '● Positive' : '● Negative'}
              </motion.div>
            )}
            {metrics?.revenueGrowth !== undefined && metrics.revenueGrowth >= 0 && (
              <div className="mt-3 h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-green-500 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(metrics.revenueGrowth, 100)}%` }}
                  transition={{ ...swiftTransition, delay: 1.4, duration: 0.8 }}
                />
              </div>
            )}
          </motion.div>

          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...swiftTransition, delay: 1.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
          >
            <motion.p 
              className="text-xs text-gray-500 mb-2" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...swiftTransition, delay: 1.2 }}
            >
              Gross Revenue
            </motion.p>
            <motion.h4 
              className="text-xl font-bold text-gray-900" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...swiftTransition, delay: 1.3 }}
            >
              {formatAmount(metrics?.grossRevenue || 0)}
            </motion.h4>
            <motion.div 
              className="flex items-center gap-1 mt-2 text-xs font-medium text-blue-600" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...swiftTransition, delay: 1.4 }}
            >
              {formatAmount(metrics?.grossRevenue || 0)}
            </motion.div>
          </motion.div>
        </div>
      </motion.div>

      {/* VAT Manager Fullscreen Modal - SpensPoints Style */}
      <AnimatePresence>
        {showVatManager && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
              onClick={() => { setShowVatManager(false); setMenuOpen(false); }}
            />
            
            {/* Modal */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ 
                type: 'spring', 
                damping: 25, 
                stiffness: 300,
                mass: 0.8
              }}
              className="fixed inset-0 bg-white z-50 flex flex-col rounded-t-3xl overflow-hidden pt-safe"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 pt-8 border-b border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900">
                  Manage VAT
                </h2>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => { setShowVatManager(false); setMenuOpen(false); }}
                  className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-all duration-200"
                >
                  <X className="w-6 h-6 text-gray-700" />
                </motion.button>
              </div>

              {/* Summary Section */}
              <div className="px-6 py-6 border-b bg-gray-50">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">VAT to be paid</div>
                    <div className="text-3xl font-bold text-gray-900">{formatAmount(vatTotal || 0)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-500 mb-1">Since</div>
                    <div className="text-sm font-medium text-gray-900">{vatResetDate ? new Date(vatResetDate).toLocaleDateString() : 'Beginning'}</div>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleVatPaid}
                  className="w-full h-12 rounded-full bg-black text-white font-medium transition-all duration-200"
                >
                  Already paid
                </motion.button>
              </div>

              {/* Modal Content - Scrollable */}
              <div className="flex-1 overflow-y-auto">
                <div className="px-6 py-4">
                  {vatLoading ? (
                    <div className="text-center py-12">
                      <div className="text-sm text-gray-500">Loading VAT orders...</div>
                    </div>
                  ) : vatOrders.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="text-sm text-gray-500">No VAT-applicable orders found.</div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {vatOrders.map((row, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex items-center justify-between border border-gray-200 rounded-2xl p-4 bg-white shadow-sm"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-lg font-bold text-gray-900">{formatAmount(row.vatAmount)}</div>
                            <div className="text-sm text-gray-500 mt-1">{row.product?.name || row.order?.product_name}</div>
                            <div className="text-xs text-gray-400 mt-0.5">{formatAmount(row.productPrice)}</div>
                            <div className="text-[10px] text-gray-400 mt-1">Order #{row.order?.id?.slice(0, 8)} • {new Date(row.order?.created_at).toLocaleDateString()}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
