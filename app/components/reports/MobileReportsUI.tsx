'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import { 
  ChevronDown,
  ChevronRight,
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
import { useBottomNav } from '@/contexts/BottomNavContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Capacitor } from '@capacitor/core';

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
  const { setHideBottomNav } = useBottomNav();
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('30');
  const [metrics, setMetrics] = useState<RealtimeMetrics | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showTabFilter, setShowTabFilter] = useState(false);
  const { toast } = useToast();
  const { formatAmount } = useCurrency();
  const { theme, mode, getThemeVideoPath } = useTheme();
  const isAndroid = Capacitor.getPlatform() === 'android';
  const headerOffsetStyle = isAndroid ? { paddingTop: '20%' } : {};
  const [mounted, setMounted] = useState(false);
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';
  const isDarkMode = mode === 'dark';

  // VAT Manager state
  const [menuOpen, setMenuOpen] = useState(false);
  const [showVatManager, setShowVatManager] = useState(false);
  const [vatOrders, setVatOrders] = useState<any[]>([]);
  const [vatTotal, setVatTotal] = useState<number>(0);
  const [vatResetDate, setVatResetDate] = useState<string | null>(null);
  const [vatLoading, setVatLoading] = useState<boolean>(false);

  // Ensure portal only renders on client
  useEffect(() => {
    setMounted(true);
  }, []);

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
        teamData,
        propertyBookingsData
      ] = await Promise.all([
        supabase.from('orders').select('*').eq('brand_id', profile.brand_id),
        supabase.from('clothes').select('*').eq('brand_id', profile.brand_id),
        supabase.from('clientcustomers').select('*').eq('brand_id', profile.brand_id),
        supabase.from('invoices').select('*').eq('brand_id', profile.brand_id),
        supabase.from('payment_links').select('*').eq('brand_id', profile.brand_id),
        supabase.from('profiles').select('id').eq('brand_id', profile.brand_id),
        supabase.from('property_bookings')
          .select('ratepaid, subtotal_nightly, payment_status, status, created_at, check_in_date, check_out_date')
          .eq('brand_id', profile.brand_id)
      ]);
      
      const orders = ordersData.data || [];
      const products = productsData.data || [];
      const customers = customersData.data || [];
      const invoices = invoicesData.data || [];
      const paymentLinks = paymentLinksData.data || [];
      const team = teamData.data || [];
      const propertyBookings = propertyBookingsData.data || [];
      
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
      
      // Calculate revenue from orders
      const ordersRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.amount || 0), 0);
      const ordersGrossRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.original_amount || order.amount || 0), 0);
      const ordersTotalDiscounts = filteredOrders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
      
      // Calculate revenue from property bookings
      // Include: paid bookings, confirmed bookings, pending bookings (some people pay at property)
      const propertyBookingsRevenue = filteredPropertyBookings
        .filter(booking => {
          const isPaid = booking.payment_status === 'paid';
          const isConfirmed = booking.status === 'confirmed';
          const isPending = booking.status === 'pending' || booking.status === 'requested';
          const isActive = booking.status === 'checked_in' || booking.status === 'checked_out' || booking.status === 'completed';
          const isPaymentPending = booking.payment_status === 'pending' || booking.payment_status === 'partial';
          
          // Include if: paid, or confirmed/pending/active with payment pending (pay at property)
          return (isPaid && (isConfirmed || isActive)) || 
                 (isPaymentPending && (isConfirmed || isPending || isActive)) ||
                 (isConfirmed || isActive);
        })
        .reduce((sum, booking) => {
          // Use ratepaid if available, otherwise fall back to subtotal_nightly
          const bookingRevenue = Number(booking.ratepaid) || Number(booking.subtotal_nightly) || 0;
          return sum + bookingRevenue;
        }, 0);
      
      // Combine orders and property bookings revenue
      const totalRevenue = ordersRevenue + propertyBookingsRevenue;
      const grossRevenue = ordersGrossRevenue + propertyBookingsRevenue; // Property bookings don't have discounts
      const totalDiscounts = ordersTotalDiscounts;
      const netRevenue = grossRevenue - totalDiscounts;
      
      // Calculate previous period revenue (orders + property bookings)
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
        
        // Calculate orders revenue for the day
        const dayOrdersRevenue = orders.filter(order => {
          const orderDate = new Date(order.created_at!).toISOString().split('T')[0];
          return orderDate === dateStr;
        }).reduce((sum, order) => sum + Number(order.amount || 0), 0);
        
        // Calculate property bookings revenue for the day
        const dayPropertyBookingsRevenue = propertyBookings
          .filter(booking => {
            if (!booking.created_at) return false;
            const bookingDate = new Date(booking.created_at).toISOString().split('T')[0];
            return bookingDate === dateStr;
          })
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
        
        // Combine orders and property bookings revenue for the day
        const dayRevenue = dayOrdersRevenue + dayPropertyBookingsRevenue;
        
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
        title: t('common.error'),
        description: t('reports.tryAgain'),
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.brand_id, dateRange, toast, formatAmount]);

  // Hide bottom nav when modals are open
  useEffect(() => {
    if (showDateFilter || showTabFilter || showVatManager) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
    
    return () => {
      setHideBottomNav(false);
    };
  }, [showDateFilter, showTabFilter, showVatManager, setHideBottomNav]);

  useEffect(() => {
    if (profile?.brand_id) {
      calculateMetrics();
    }
  }, [calculateMetrics, profile?.brand_id]);

  const dateRangeOptions = [
    { value: '7', label: t('reports.last7Days') },
    { value: '30', label: t('reports.last30Days') },
    { value: '90', label: t('reports.last90Days') },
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
                className="text-xs text-gray-400 dark:text-gray-500" 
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
                className={`flex-1 rounded-t-lg transition-all max-w-[10px] ${isActive ? 'bg-black dark:bg-white' : 'bg-gray-200 dark:bg-gray-700'}`}
                style={{
                  height: `${height}%`,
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
                className="text-xs text-gray-400 dark:text-gray-500" 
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
            title: t('reports.totalRevenue'),
            subtitle: t('reports.totalRevenueGenerated'),
            value: formatAmount(metrics?.totalRevenue || 0),
            change: metrics?.revenueGrowth,
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#10B981" showDates={true} />
          },
          {
            id: 'orders',
            title: t('reports.totalOrders'),
            subtitle: formatAmount(metrics?.totalRevenue || 0),
            value: `${metrics?.totalOrders || 0}`,
            change: metrics?.ordersGrowth,
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'customers',
            title: t('reports.totalCustomers'),
            subtitle: t('reports.totalRegistered'),
            value: `${metrics?.totalCustomers || 0}`,
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#3B82F6" showDates={true} />
          },
          {
            id: 'vat-collected',
            title: t('reports.vatCollected'),
            subtitle: t('reports.totalVatCollected'),
            value: formatAmount(metrics?.vatCollected || 0),
            change: metrics?.vatCollectedGrowth,
          }
        ];
      
      case 'orders':
        return [
          {
            id: 'total-orders',
            title: t('reports.totalOrders'),
            subtitle: `${metrics?.totalOrders || 0} ${t('orders.title')}`,
            value: formatAmount(metrics?.totalRevenue || 0),
            change: metrics?.ordersGrowth,
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'pending',
            title: t('reports.pendingOrders'),
            subtitle: t('reports.awaitingProcessing'),
            value: `${metrics?.pendingOrders || 0}`,
            icon: <Clock className="w-6 h-6 text-orange-500" />
          },
          {
            id: 'completed',
            title: t('reports.completedOrders'),
            subtitle: t('reports.successfullyDelivered'),
            value: `${metrics?.completedOrders || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          }
        ];

      case 'products':
        return [
          {
            id: 'total-products',
            title: t('reports.totalProducts'),
            subtitle: t('reports.inInventory'),
            value: `${metrics?.totalProducts || 0}`,
            icon: <Package className="w-6 h-6 text-blue-500" />
          },
          {
            id: 'in-stock',
            title: t('reports.inStock'),
            subtitle: t('reports.productsAvailable'),
            value: `${metrics?.inStockProducts || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'low-stock',
            title: t('reports.lowStock'),
            subtitle: t('reports.needsReorder'),
            value: `${metrics?.lowStockProducts || 0}`,
            icon: <AlertTriangle className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'customers':
        return [
          {
            id: 'total-customers',
            title: t('reports.totalCustomers'),
            subtitle: `${metrics?.totalCustomers || 0} ${t('customers.title')}`,
            value: formatAmount(metrics?.totalPaid || 0),
            chart: <MiniLineChart data={metrics?.revenueTrend || []} color="#8B5CF6" showDates={true} />
          },
          {
            id: 'paid',
            title: t('reports.totalPaid'),
            subtitle: t('reports.totalPaidAmount'),
            value: formatAmount(metrics?.totalPaid || 0),
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'due',
            title: t('reports.totalDue'),
            subtitle: t('reports.outstandingBalance'),
            value: formatAmount(metrics?.totalDue || 0),
            icon: <Clock className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'invoices':
        return [
          {
            id: 'total-invoices',
            title: t('reports.totalInvoices'),
            subtitle: `${metrics?.totalInvoices || 0} ${t('invoicing.invoices')}`,
            value: formatAmount(metrics?.invoiceRevenue || 0),
            chart: <MiniBarChart data={(metrics?.revenueTrend || []).map(d => d.value)} showDates={true} dateData={metrics?.revenueTrend} />
          },
          {
            id: 'paid-invoices',
            title: t('reports.totalPaid'),
            subtitle: t('reports.completedInvoices'),
            value: `${metrics?.paidInvoices || 0}`,
            icon: <CheckCircle className="w-6 h-6 text-green-500" />
          },
          {
            id: 'pending-invoices',
            title: t('reports.pendingInvoices'),
            subtitle: t('reports.awaitingPayment'),
            value: `${metrics?.pendingInvoices || 0}`,
            icon: <Clock className="w-6 h-6 text-orange-500" />
          }
        ];

      case 'team':
        return [
          {
            id: 'team-members',
            title: t('reports.totalTeamMembers'),
            subtitle: t('reports.activeMembers'),
            value: `${metrics?.totalTeamMembers || 0}`,
            icon: <Users className="w-6 h-6 text-blue-500" />
          },
          {
            id: 'payment-links',
            title: t('reports.activePaymentLinks'),
            subtitle: t('reports.currentlyActive'),
            value: `${metrics?.activePaymentLinks || 0}`,
            icon: <LinkIcon className="w-6 h-6 text-purple-500" />
          },
          {
            id: 'link-revenue',
            title: t('reports.paymentLinkRevenue'),
            subtitle: t('reports.fromPaymentLinks'),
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
      toast({ title: t('common.error'), description: t('reports.tryAgain'), variant: 'destructive' });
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
      toast({ title: t('common.success'), description: t('reports.tryAgain') });
    } catch (e) {
      console.error(e);
      toast({ title: t('common.error'), description: t('reports.tryAgain'), variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}`}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-20 ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}`} style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className={hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-6 pt-1 pb-6" style={headerOffsetStyle}>
          {/* Header Row with title and menu */}
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('reports.title') || 'Reports'}</h1>
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="p-2 active:scale-95 transition"
                aria-label="More options"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-gray-900 dark:text-white">
                  <circle cx="5" cy="12" r="2" fill="currentColor"/>
                  <circle cx="12" cy="12" r="2" fill="currentColor"/>
                  <circle cx="19" cy="12" r="2" fill="currentColor"/>
                </svg>
              </button>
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
                <span className="text-sm font-medium text-gray-900 dark:text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {tabs.find(t => t.id === activeTab)?.label}
                </span>
                <motion.div
                  animate={{ rotate: showTabFilter ? 180 : 0 }}
                  transition={swiftTransition}
                >
                  <ChevronDown className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                </motion.div>
              </motion.button>

            </div>

            {/* Date Filter */}
            <div className="relative">
              <motion.button
                onClick={() => setShowDateFilter(!showDateFilter)}
                className="text-sm font-medium text-blue-600 dark:text-blue-400"
                style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                whileTap={{ scale: 0.95 }}
                whileHover={{ scale: 1.05 }}
                transition={springConfig}
              >
                {selectedDateLabel}
              </motion.button>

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
                  className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-3xl p-6 border-0"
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
                        className="text-sm text-gray-500 dark:text-gray-400 mb-1" 
                        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...swiftTransition, delay: 0.6 + index * 0.1 }}
                      >
                        {card.title}
                      </motion.p>
                      <motion.h2 
                        className="text-3xl font-bold text-gray-900 dark:text-white" 
                        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ ...swiftTransition, delay: 0.7 + index * 0.1 }}
                      >
                        {card.value}
                      </motion.h2>
                      <motion.p 
                        className="text-xs text-gray-400 dark:text-gray-500 mt-1" 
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
                        className="p-3 bg-gray-100 dark:bg-gray-700 rounded-xl flex-shrink-0"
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
          className="text-xl font-bold text-gray-900 dark:text-white mb-4" 
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ ...swiftTransition, delay: 0.7 }}
        >
          {t('reports.overview')}
        </motion.h2>

        {/* Revenue Trend */}
        <motion.div 
          className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-3xl p-6 border-0 mb-4"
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
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {t('reports.revenueTrend')}
            </p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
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
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...swiftTransition, delay: 1.0 }}
            whileHover={{ scale: 1.02, y: -2 }}
          >
            <motion.p 
              className="text-xs text-gray-500 dark:text-gray-400 mb-2" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...swiftTransition, delay: 1.1 }}
            >
              {t('reports.netRevenue')}
            </motion.p>
            <motion.h4 
              className="text-xl font-bold text-gray-900 dark:text-white" 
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
                {metrics.revenueGrowth >= 0 ? `● ${t('reports.positive')}` : `● ${t('reports.negative')}`}
              </motion.div>
            )}
            {metrics?.revenueGrowth !== undefined && metrics.revenueGrowth >= 0 && (
              <div className="mt-3 h-2 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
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
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...swiftTransition, delay: 1.1 }}
            whileHover={{ scale: 1.02, y: -2 }}
          >
            <motion.p 
              className="text-xs text-gray-500 dark:text-gray-400 mb-2" 
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ ...swiftTransition, delay: 1.2 }}
            >
              {t('reports.grossRevenue')}
            </motion.p>
            <motion.h4 
              className="text-xl font-bold text-gray-900 dark:text-white" 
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

      {/* Menu Modal - Slides up from bottom like Dashboard Menu */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {menuOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setMenuOpen(false)}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
              {/* Drag Handle */}
              <motion.div 
                className="flex justify-center pt-3 pb-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
                <motion.div
                  className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                  whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                />
              </motion.div>

              {/* Title */}
              <div className="px-6 pb-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('reports.menu')}</h1>
              </div>

              {/* Menu Items */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.2,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setMenuOpen(false);
                      openVatManager();
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Receipt className="w-6 h-6 text-gray-900 dark:text-white" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('reports.manageVat')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('reports.viewAndManageVat')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>,
      document.body
      ) : (
        <AnimatePresence mode="wait">
          {menuOpen && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setMenuOpen(false)}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Drag Handle */}
                <motion.div 
                  className="flex justify-center pt-3 pb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                >
                  <motion.div
                    className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                    whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  />
                </motion.div>

                {/* Title */}
                <div className="px-6 pb-6">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Menu</h1>
                </div>

                {/* Menu Items */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.2,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setMenuOpen(false);
                        openVatManager();
                      }}
                      className="w-full flex items-center justify-between px-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Receipt className="w-6 h-6 text-gray-900 dark:text-white" />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Manage VAT</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">View and manage VAT collected</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      )}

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
              className="fixed inset-0 bg-white dark:bg-gray-900 z-50 flex flex-col rounded-t-3xl overflow-hidden pt-safe"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 pt-8 border-b border-gray-100 dark:border-gray-700">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {t('reports.manageVat')}
                </h2>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => { setShowVatManager(false); setMenuOpen(false); }}
                  className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-200"
                >
                  <X className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                </motion.button>
              </div>

              {/* Summary Section */}
              <div className="px-6 py-6 border-b bg-gray-50 dark:bg-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{t('reports.vatToBePaid')}</div>
                    <div className="text-3xl font-bold text-gray-900 dark:text-white">{formatAmount(vatTotal || 0)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">{t('reports.since')}</div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{vatResetDate ? new Date(vatResetDate).toLocaleDateString() : t('reports.beginning')}</div>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleVatPaid}
                  className="w-full h-12 rounded-full bg-black text-white font-medium transition-all duration-200"
                >
                  {t('reports.alreadyPaid')}
                </motion.button>
              </div>

              {/* Modal Content - Scrollable */}
              <div className="flex-1 overflow-y-auto">
                <div className="px-6 py-4">
                  {vatLoading ? (
                    <div className="text-center py-12">
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('reports.loadingVatOrders')}</div>
                    </div>
                  ) : vatOrders.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="text-sm text-gray-500 dark:text-gray-400">{t('reports.noVatOrdersFound')}</div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {vatOrders.map((row, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex items-center justify-between border border-gray-200 dark:border-gray-700 rounded-2xl p-4 bg-white dark:bg-gray-800 shadow-sm"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-lg font-bold text-gray-900 dark:text-white">{formatAmount(row.vatAmount)}</div>
                            <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{row.product?.name || row.order?.product_name}</div>
                            <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{formatAmount(row.productPrice)}</div>
                            <div className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">Order #{row.order?.id?.slice(0, 8)} • {new Date(row.order?.created_at).toLocaleDateString()}</div>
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

      {/* Tab Filter Modal - Slides up from bottom */}
      <AnimatePresence mode="wait">
        {showTabFilter && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black backdrop-blur-sm z-[100]"
              onClick={() => setShowTabFilter(false)}
            />

            {/* Modal */}
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
                mass: 0.8,
              }}
              className="fixed bottom-0 left-0 right-0 z-[101] bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
              style={{
                paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
              }}
            >
              {/* Drag Handle */}
              <motion.div 
                className="flex justify-center pt-3 pb-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
                <motion.div
                  className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                  whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                />
              </motion.div>

              {/* Title */}
              <div className="px-6 pb-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('reports.selectCategory')}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('reports.chooseCategoryToView')}</p>
              </div>

              {/* Menu Items */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="space-y-1">
                  {tabs.map((tab, index) => (
                    <motion.button
                      key={tab.id}
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.2 + (index * 0.05),
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setShowTabFilter(false);
                      }}
                      className={`w-full flex items-center justify-between py-4 px-2 transition-colors rounded-lg ${
                        activeTab === tab.id
                          ? 'bg-gray-100 dark:bg-gray-800'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <span className={`text-sm font-medium ${
                        activeTab === tab.id
                          ? 'text-gray-900 dark:text-white'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}>
                        {tab.label}
                      </span>
                      {activeTab === tab.id && (
                        <CheckCircle className="w-5 h-5 text-gray-700 dark:text-gray-300 flex-shrink-0" />
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Date Filter Modal - Slides up from bottom */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showDateFilter && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowDateFilter(false)}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Drag Handle */}
                <motion.div 
                  className="flex justify-center pt-3 pb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                >
                  <motion.div
                    className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                    whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  />
                </motion.div>

                {/* Title */}
                <div className="px-6 pb-6">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Select Date Range</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose a time period for your reports</p>
                </div>

                {/* Menu Items */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {dateRangeOptions.map((option, index) => (
                      <motion.button
                        key={option.value}
                        initial={{ opacity: 0, x: -30, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        transition={{ 
                          delay: 0.2 + (index * 0.05),
                          type: 'spring',
                          damping: 25,
                          stiffness: 300
                        }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setDateRange(option.value);
                          setShowDateFilter(false);
                        }}
                        className="w-full flex items-center justify-between px-4 py-4 transition-colors"
                      >
                        <span className={`text-base font-semibold ${
                          dateRange === option.value
                            ? 'text-gray-900 dark:text-white'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {option.label}
                        </span>
                        {dateRange === option.value && (
                          <CheckCircle className="w-5 h-5 text-gray-900 dark:text-white flex-shrink-0" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : (
        <AnimatePresence mode="wait">
          {showDateFilter && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowDateFilter(false)}
              />

              {/* Modal */}
              <motion.div
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '100%', opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 400,
                  damping: 30,
                  mass: 0.8,
                }}
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
                style={{
                  zIndex: 10002,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Drag Handle */}
                <motion.div 
                  className="flex justify-center pt-3 pb-4"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.3 }}
                >
                  <motion.div
                    className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                    whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  />
                </motion.div>

                {/* Title */}
                <div className="px-6 pb-6">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('reports.selectDateRange')}</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('reports.chooseTimePeriod')}</p>
                </div>

                {/* Menu Items */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {dateRangeOptions.map((option, index) => (
                      <motion.button
                        key={option.value}
                        initial={{ opacity: 0, x: -30, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        transition={{ 
                          delay: 0.2 + (index * 0.05),
                          type: 'spring',
                          damping: 25,
                          stiffness: 300
                        }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => {
                          setDateRange(option.value);
                          setShowDateFilter(false);
                        }}
                        className="w-full flex items-center justify-between px-4 py-4 transition-colors"
                      >
                        <span className={`text-base font-semibold ${
                          dateRange === option.value
                            ? 'text-gray-900 dark:text-white'
                            : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {option.label}
                        </span>
                        {dateRange === option.value && (
                          <CheckCircle className="w-5 h-5 text-gray-900 dark:text-white flex-shrink-0" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};
