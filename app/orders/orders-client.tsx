'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileOrderCard } from '@/app/components/orders/MobileOrderCard';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/app/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/app/components/ui/alert-dialog';
import { Checkbox } from '@/app/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Search, Eye, Package, Truck, DollarSign, Trash2, ChevronRight, Calendar, CalendarIcon, Download, MoreHorizontal, Plus, Filter, ArrowUpDown, TrendingUp, TrendingDown, CheckCircle, Clock, XCircle, ShoppingCart, FileText, Upload, ChevronUp, ChevronDown, ArrowRight } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { motion, AnimatePresence } from 'framer-motion';
import { ShippingModal } from '@/app/components/shipping/ShippingModal';
import { BulkUploadModal } from '@/app/components/orders/BulkUploadModal';
import { MobileFulfillmentFlow } from '@/app/components/orders/MobileFulfillmentFlow';
import { MobileDeliveriesView } from '@/app/components/orders/MobileDeliveriesView';
import { MobileCreateOrder } from '@/app/components/orders/MobileCreateOrder';
import { downloadCSVTemplate } from '@/lib/csv-template';
import { downloadProductCSV, ProductExportRow } from '@/lib/product-export';

type Order = Tables<'orders'> & {
  size: string | null;
  color: string | null;
  tracking_number?: string | null;
};

const OrdersClient = () => {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const isAndroid = Capacitor.getPlatform() === 'android';
  const headerOffsetStyle = isAndroid && isMobile ? { paddingTop: '20%' } : {};
  const { theme, mode, getThemeVideoPath } = useTheme();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';
  const isDarkMode = mode === 'dark';
  const [hasFetchedOnce, setHasFetchedOnce] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState('All');
  const [fulfillDialogOpen, setFulfillDialogOpen] = useState(false);
  const [fulfillOrder, setFulfillOrder] = useState<Tables<'orders'> | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [shippingDialogOpen, setShippingDialogOpen] = useState(false);
  const [shippingOrder, setShippingOrder] = useState<Tables<'orders'> | null>(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [sortDialogOpen, setSortDialogOpen] = useState(false);
  
  // Filter states
  const [filters, setFilters] = useState({
    dateRange: { start: '', end: '' },
    orderStatus: '',
    paymentStatus: '',
    amountRange: { min: '', max: '' },
    customer: '',
    product: ''
  });
  
  // Sort states
  const [sortConfig, setSortConfig] = useState({
    field: 'created_at',
    direction: 'desc' as 'asc' | 'desc'
  });
  
  // Tracking modal state
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingData, setTrackingData] = useState<any>(null);
  const [trackingProvider, setTrackingProvider] = useState<string>('');
  
  // Bulk upload modal state
  const [bulkUploadModalOpen, setBulkUploadModalOpen] = useState(false);
  
  // Mobile fulfillment flow state
  const [mobileFulfillmentOpen, setMobileFulfillmentOpen] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  
  // 3-dot menu modal state
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [deliveriesViewOpen, setDeliveriesViewOpen] = useState(false);
  const [mobileCreateOrderOpen, setMobileCreateOrderOpen] = useState(false);
  
  // Analytics state
  const [analytics, setAnalytics] = useState({
    currentWeek: {
      total: 0,
      itemsOverTime: 0,
      returns: 0,
      fulfilled: 0
    },
    previousWeek: {
      total: 0,
      itemsOverTime: 0,
      returns: 0,
      fulfilled: 0
    },
    trends: {
      total: 0,
      itemsOverTime: 0,
      returns: 0,
      fulfilled: 0
    }
  });
  
  const { toast } = useToast();
  const { formatAmount, getCurrencySymbol } = useCurrency();
  const router = useRouter();
  const [productDetails, setProductDetails] = useState<Record<string, any>>({});

  // Fetch product details for selected order to get VAT information
  useEffect(() => {
    const fetchProductForOrder = async () => {
      if (!selectedOrder?.product_sku || !profile?.brand_id) {
        setProductDetails({});
        return;
      }

      try {
        const { data, error } = await supabase
          .from('clothes')
          .select('id, sku, vat, vat_inclusive, original_price, selling_price')
          .eq('brand_id', profile.brand_id)
          .eq('sku', selectedOrder.product_sku)
          .single();
        
        if (!error && data) {
          setProductDetails({ [selectedOrder.product_sku]: data });
        } else {
          setProductDetails({});
        }
      } catch (error) {
        console.error('Error fetching product:', error);
        setProductDetails({});
      }
    };

    if (showOrderDetails && selectedOrder) {
      fetchProductForOrder();
    }
  }, [showOrderDetails, selectedOrder?.product_sku, profile?.brand_id]);

  // Calculate real-time analytics
  const calculateAnalytics = useCallback((orders: Order[]) => {
    const now = new Date();
    const currentWeekStart = new Date(now);
    currentWeekStart.setDate(now.getDate() - now.getDay()); // Start of current week (Sunday)
    currentWeekStart.setHours(0, 0, 0, 0);
    
    const previousWeekStart = new Date(currentWeekStart);
    previousWeekStart.setDate(currentWeekStart.getDate() - 7);
    
    const previousWeekEnd = new Date(currentWeekStart);
    previousWeekEnd.setTime(currentWeekStart.getTime() - 1);
    
    // Filter orders by week
    const currentWeekOrders = orders.filter(order => {
      if (!order.created_at) return false;
      const orderDate = new Date(order.created_at);
      return orderDate >= currentWeekStart;
    });
    
    const previousWeekOrders = orders.filter(order => {
      if (!order.created_at) return false;
      const orderDate = new Date(order.created_at);
      return orderDate >= previousWeekStart && orderDate <= previousWeekEnd;
    });
    
    // Calculate metrics for current week
    const currentWeek = {
      total: currentWeekOrders.length,
      itemsOverTime: currentWeekOrders.reduce((sum, order) => {
        // Sum up total items in all orders
        return sum + (order.quantity || 1);
      }, 0),
      returns: currentWeekOrders.filter(order => 
        order.order_status === 'cancelled' || order.order_status === 'returned'
      ).length,
      fulfilled: currentWeekOrders.filter(order => 
        order.order_status === 'completed' || order.order_status === 'shipped' || order.order_status === 'delivered'
      ).length
    };
    
    // Calculate metrics for previous week
    const previousWeek = {
      total: previousWeekOrders.length,
      itemsOverTime: previousWeekOrders.reduce((sum, order) => {
        return sum + (order.quantity || 1);
      }, 0),
      returns: previousWeekOrders.filter(order => 
        order.order_status === 'cancelled' || order.order_status === 'returned'
      ).length,
      fulfilled: previousWeekOrders.filter(order => 
        order.order_status === 'completed' || order.order_status === 'shipped' || order.order_status === 'delivered'
      ).length
    };
    
    // Calculate percentage trends
    const calculateTrend = (current: number, previous: number): number => {
      if (previous === 0) {
        return current > 0 ? 100 : 0;
      }
      return Math.round(((current - previous) / previous) * 100 * 10) / 10;
    };
    
    const trends = {
      total: calculateTrend(currentWeek.total, previousWeek.total),
      itemsOverTime: calculateTrend(currentWeek.itemsOverTime, previousWeek.itemsOverTime),
      returns: calculateTrend(currentWeek.returns, previousWeek.returns),
      fulfilled: calculateTrend(currentWeek.fulfilled, previousWeek.fulfilled)
    };
    
    setAnalytics({
      currentWeek,
      previousWeek,
      trends
    });
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      
      if (!profile?.brand_id) {
        setOrders([]);
        setLoading(false);
        return;
      }
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      const ordersData = (data || []) as Order[];
      setOrders(ordersData);
      
      // Calculate analytics after fetching orders
      calculateAnalytics(ordersData);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: getTranslation('orders.error', 'Error'),
        description: getTranslation('orders.failedToFetchOrders', 'Failed to fetch orders'),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.brand_id, toast, calculateAnalytics]);

  // CRITICAL FIX: Only fetch when profile with brand_id is ready
  useEffect(() => {
    if (profile?.brand_id && !hasFetchedOnce) {
      console.log('📦 Orders: Fetching data for brand:', profile.brand_id);
      fetchOrders();
      setHasFetchedOnce(true);
    } else if (!profile?.brand_id) {
      console.log('⏳ Orders: Waiting for profile data...');
    }
  }, [profile?.brand_id, hasFetchedOnce, fetchOrders]);

  const handleDownloadCSVTemplate = () => {
    try {
      downloadCSVTemplate();
      toast({
        title: "Success",
        description: "CSV template downloaded successfully",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to download CSV template",
        variant: "destructive",
      });
    }
  };

  const handleExportProducts = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand ID not found",
        variant: "destructive",
      });
      return;
    }

    try {
      toast({
        title: "Exporting...",
        description: "Fetching your products data",
      });

      const { data: products, error } = await supabase
        .from('clothes')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      if (!products || products.length === 0) {
        toast({
          title: getTranslation('orders.noProductsFound', 'No Products Found'),
          description: getTranslation('orders.noProductsFoundForExport', 'No products found for your brand to export'),
          variant: "destructive",
        });
        return;
      }

      // Transform data for export
      const exportData: ProductExportRow[] = products.map(product => ({
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        item_type: product.item_type,
        gender: product.gender,
        description: product.description,
        sku: product.sku,
        original_price: product.original_price,
        price: product.price || product.original_price,
        discount_percentage: product.discount_percentage,
        is_on_sale: product.is_on_sale || false,
        is_new: product.is_new || false,
        is_bestseller: product.is_bestseller || false,
        is_featured: product.is_featured || false,
        trending: product.trending || false,
        trending_type: product.trending_type,
        subcategory: product.subcategory,
        colors: Array.isArray(product.colors) ? product.colors.join(', ') : '',
        materials: Array.isArray(product.materials) ? product.materials.join(', ') : '',
        tags: Array.isArray(product.tags) ? product.tags.join(', ') : '',
        sizes_available: JSON.stringify(product.sizes_available),
        stock_by_size: JSON.stringify(product.stock_by_size),
        stock_by_color_size: JSON.stringify(product.stock_by_color_size),
        images: Array.isArray(product.images) ? product.images.join(', ') : '',
        image_url: product.image_url,
        wholesale_price: product.wholesale_price,
        selling_price: product.selling_price,
        profit_margin: product.profit_margin,
        cost_analysis: JSON.stringify(product.cost_analysis),
        supplier_id: product.supplier_id,
        created_at: product.created_at || '',
        updated_at: product.updated_at || ''
      }));

      downloadProductCSV(exportData, `${profile.brand_id}-products-export-${new Date().toISOString().split('T')[0]}.csv`);

      toast({
        title: "Export Successful",
        description: `Successfully exported ${products.length} products`,
      });

    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: "Failed to export products. Please try again.",
        variant: "destructive",
      });
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    console.log('Updating order status:', { orderId, newStatus });
    
    try {
      const { error, data } = await supabase
        .from('orders')
        .update({ 
          order_status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId)
        .select();

      console.log('Update response:', { error, data });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.id === orderId ? { ...order, order_status: newStatus } : order
        )
      );
      
      toast({
        title: "Success",
        description: "Order status updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating order status:', error);
      toast({
        title: "Error",
        description: `Failed to update order status: ${error.message || 'Unknown error'}`,
        variant: "destructive",
      });
    }
  };

  const openFulfillDialog = (order: Tables<'orders'>) => {
    setFulfillOrder(order);
    setTrackingNumber('');
    setFulfillDialogOpen(true);
  };

  const openShippingDialog = (order: Tables<'orders'>) => {
    setShippingOrder(order);
    setShippingDialogOpen(true);
  };

  const checkTrackingStatus = async (order: Tables<'orders'>) => {
    if (!order.tracking_number) {
      toast({
        title: "Error",
        description: "No tracking number available for this order.",
        variant: "destructive"
      });
      return;
    }

    try {
      // Try to determine the courier provider from the order or use both
      const providers = ['pathao', 'steadfast'];
      
      for (const provider of providers) {
        try {
          const response = await fetch(
            `/api/shipping/status?provider=${provider}&consignment_id=${order.tracking_number}`,
            {
              headers: {
                'x-brand-id': profile?.brand_id || '',
              },
            }
          );

          if (response.ok) {
            const result = await response.json();
            console.log('Tracking result received for provider:', provider);
            
            // Validate that we have a proper response structure
            if (!result || typeof result !== 'object') {
              console.error('Invalid tracking response:', result);
              throw new Error('Invalid response from tracking API');
            }
            
            // Store tracking data and open modal
            setTrackingData(result);
            setTrackingProvider(provider);
            setTrackingModalOpen(true);
            return; // Stop after first successful response
          }
        } catch (providerError) {
          console.log(`Failed to check ${provider}:`, providerError);
          continue;
        }
      }

      // If no provider worked, show generic message
      toast({
        title: "Tracking Status",
        description: `Tracking number: ${order.tracking_number}. Please check directly with the courier service.`,
      });

    } catch (error: any) {
      console.error('Error checking tracking status:', error);
      toast({
        title: "Error",
        description: "Failed to check tracking status. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleFulfillOrder = async () => {
    if (!fulfillOrder || !selectedStatus) {
      console.log('Missing fulfillOrder or selectedStatus', { fulfillOrder: !!fulfillOrder, selectedStatus });
      return;
    }

    console.log('Attempting to update order:', { orderId: fulfillOrder.id, newStatus: selectedStatus, trackingNumber });

    try {
      const { error, data } = await supabase
        .from('orders')
        .update({ 
          order_status: selectedStatus,
          tracking_number: trackingNumber || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', fulfillOrder.id)
        .select();

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Order updated successfully:', data);

      // Update local state
      setOrders(prevOrders => 
        prevOrders.map(order => 
          order.id === fulfillOrder.id ? { ...order, order_status: selectedStatus, tracking_number: trackingNumber || null } : order
        )
      );
      
      toast({
        title: "Success",
        description: `Order status updated to ${selectedStatus} with tracking number ${trackingNumber || 'N/A'}`,
      });
      
      setFulfillDialogOpen(false);
      setFulfillOrder(null);
      setTrackingNumber('');
    } catch (error: any) {
      console.error('Error fulfilling order:', error);
      toast({
        title: "Error",
        description: error?.message || "Failed to update order status. Please try again.",
        variant: "destructive"
      });
    }
  };

  const deleteOrder = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);

      if (error) throw error;
      
      setOrders(orders.filter(order => order.id !== orderId));
      
      toast({
        title: getTranslation('orders.success', 'Success'),
        description: getTranslation('orders.orderDeletedSuccessfully', 'Order deleted successfully'),
      });
    } catch (error) {
      console.error('Error deleting order:', error);
      toast({
        title: getTranslation('orders.error', 'Error'),
        description: getTranslation('orders.failedToDeleteOrder', 'Failed to delete order'),
        variant: "destructive",
      });
    }
  };

  const handleSelectOrder = (orderId: string, checked: boolean) => {
    if (checked) {
      setSelectedOrders([...selectedOrders, orderId]);
    } else {
      setSelectedOrders(selectedOrders.filter(id => id !== orderId));
    }
  };

  const handleMobileFulfillmentOpen = () => {
    if (selectedOrders.length === 0) {
      setIsSelectionMode(true);
      toast({
        title: getTranslation('orders.selectionMode', 'Selection Mode'),
        description: getTranslation('orders.selectOrdersToFulfill', 'Select orders to fulfill'),
      });
    } else {
      setMobileFulfillmentOpen(true);
    }
  };

  const handleMobileFulfillmentClose = () => {
    setMobileFulfillmentOpen(false);
    setIsSelectionMode(false);
    setSelectedOrders([]);
  };

  const handleCancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedOrders([]);
  };

  const handleShipOrder = async () => {
    // Open shipping URL in native SFSafariViewController that slides up within the app
    if (!profile?.brand_id || !user?.id) {
      toast({
        title: "Error",
        description: "Unable to load shipping page. Please try again.",
        variant: "destructive",
      });
      return;
    }

    try {
      const brandId = profile.brand_id;
      const userId = user.id;
      const shippingUrl = `https://my.spensit.com/shipping/app/view/${brandId}/${userId}`;
      
      console.log('Opening shipping URL:', shippingUrl);
      console.log('Brand ID:', brandId);
      console.log('User ID:', userId);
      
      if (Capacitor.isNativePlatform()) {
        // Use Capacitor Browser plugin for native SFSafariViewController experience
        await Browser.open({
          url: shippingUrl,
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        });
      } else {
        // Fallback for web - open in new tab
        if (typeof window !== 'undefined') {
          window.open(shippingUrl, '_blank');
        }
      }
    } catch (error) {
      console.error('Error opening shipping page:', error);
      toast({
        title: "Error",
        description: "Failed to open shipping page",
        variant: "destructive",
      });
      // Fallback if Capacitor Browser fails
      const brandId = profile.brand_id;
      const userId = user.id;
      const shippingUrl = `https://my.spensit.com/shipping/app/view/${brandId}/${userId}`;
      console.log('Fallback shipping URL:', shippingUrl);
      if (typeof window !== 'undefined') {
        window.open(shippingUrl, '_system');
      }
    }
  };

  // Advanced filtering function
  const getFilteredOrders = (orders: Order[]) => {
    const isManualPaymentMethod = (method?: string | null) => {
      if (!method) return false;
      const manual = new Set(['bkash', 'nagad', 'rocket', 'bank_transfer', 'payid', 'pathaopay']);
      return manual.has(method);
    };
    return orders.filter(order => {
      // Search filter
      const matchesSearch = 
        order.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customer_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.product_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.tracking_number && order.tracking_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
        order.id.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Tab filter
      let matchesTab = true;
      switch (activeTab) {
        case 'Paid':
          matchesTab = order.payment_status === 'paid' || order.payment_status === 'completed';
          break;
        case 'Shipped':
          matchesTab = order.order_status === 'shipped' || order.order_status === 'delivered' || order.order_status === 'completed';
          break;
        case 'Ready to Ship':
          matchesTab = (order.payment_method === 'cash_on_delivery' && !['shipped','delivered','completed'].includes(order.order_status || ''))
            || (order.payment_status === 'completed' && (order.order_status === 'processing' || order.order_status === 'paid'));
          break;
        case 'Payment Due':
          matchesTab = order.payment_status === 'pending' && (order.order_status === 'pending' || order.order_status === 'pending_payment');
          break;
        case 'Awaiting Payment Verification':
          matchesTab = (order.payment_status === 'pending' || order.payment_status === 'pending_payment') && isManualPaymentMethod(order.payment_method);
          break;
        case 'All':
        default:
          matchesTab = true;
      }
      
      // Advanced filters
      const matchesOrderStatus = !filters.orderStatus || order.order_status === filters.orderStatus;
      const matchesPaymentStatus = !filters.paymentStatus || order.payment_status === filters.paymentStatus;
      
      // Date range filter
      let matchesDateRange = true;
      if (filters.dateRange.start || filters.dateRange.end) {
        const orderDate = new Date(order.created_at || '');
        const startDate = filters.dateRange.start ? new Date(filters.dateRange.start) : null;
        const endDate = filters.dateRange.end ? new Date(filters.dateRange.end) : null;
        
        if (startDate && orderDate < startDate) matchesDateRange = false;
        if (endDate && orderDate > endDate) matchesDateRange = false;
      }
      
      // Amount range filter
      let matchesAmountRange = true;
      if (filters.amountRange.min || filters.amountRange.max) {
        const amount = order.amount || 0;
        const minAmount = filters.amountRange.min ? parseFloat(filters.amountRange.min) : null;
        const maxAmount = filters.amountRange.max ? parseFloat(filters.amountRange.max) : null;
        
        if (minAmount && amount < minAmount) matchesAmountRange = false;
        if (maxAmount && amount > maxAmount) matchesAmountRange = false;
      }
      
      // Customer filter
      const matchesCustomer = !filters.customer || 
        order.customer_name?.toLowerCase().includes(filters.customer.toLowerCase()) ||
        order.customer_email?.toLowerCase().includes(filters.customer.toLowerCase());
      
      // Product filter
      const matchesProduct = !filters.product || 
        order.product_name?.toLowerCase().includes(filters.product.toLowerCase()) ||
        (order.product_sku && order.product_sku.toLowerCase().includes(filters.product.toLowerCase()));
      
      return matchesSearch && matchesTab && matchesOrderStatus && matchesPaymentStatus && 
             matchesDateRange && matchesAmountRange && matchesCustomer && matchesProduct;
    });
  };

  // Sorting function
  const getSortedOrders = (orders: Order[]) => {
    return [...orders].sort((a, b) => {
      let aValue: string | number = a[sortConfig.field as keyof Order] as string | number;
      let bValue: string | number = b[sortConfig.field as keyof Order] as string | number;
      
      // Handle different data types
      if (sortConfig.field === 'created_at') {
        aValue = new Date(aValue || 0).getTime();
        bValue = new Date(bValue || 0).getTime();
      } else if (sortConfig.field === 'amount') {
        aValue = parseFloat(aValue?.toString() || '0');
        bValue = parseFloat(bValue?.toString() || '0');
      } else if (sortConfig.field === 'quantity') {
        aValue = parseInt(aValue?.toString() || '0');
        bValue = parseInt(bValue?.toString() || '0');
      } else if (sortConfig.field === 'order_status') {
        const statusPriority: { [key: string]: number } = {
          'pending': 1,
          'pending_payment': 2,
          'processing': 3,
          'shipped': 4,
          'delivered': 5,
          'completed': 6,
          'cancelled': 7
        };
        aValue = statusPriority[aValue as string] || 999;
        bValue = statusPriority[bValue as string] || 999;
      } else if (sortConfig.field === 'payment_status') {
        const paymentPriority: { [key: string]: number } = {
          'pending': 1,
          'pending_payment': 2,
          'failed': 3,
          'paid': 4,
          'completed': 5
        };
        aValue = paymentPriority[aValue as string] || 999;
        bValue = paymentPriority[bValue as string] || 999;
      } else {
        aValue = (aValue || '').toString().toLowerCase();
        bValue = (bValue || '').toString().toLowerCase();
      }
      
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      dateRange: { start: '', end: '' },
      orderStatus: '',
      paymentStatus: '',
      amountRange: { min: '', max: '' },
      customer: '',
      product: ''
    });
    setActiveTab('All');
  };

  // Check if any filters are active
  const hasActiveFilters = () => {
    return Object.values(filters).some(value => {
      if (typeof value === 'string') return value !== '';
      if (typeof value === 'object') return Object.values(value).some(v => v !== '');
      return false;
    }) || activeTab !== 'All';
  };

  const filteredOrders = getFilteredOrders(orders);
  const sortedOrders = getSortedOrders(filteredOrders);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'processing': return 'secondary';
      case 'shipped': return 'outline';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  const getPaymentStatusBadge = (status: string | null) => {
    switch (status) {
      case 'paid':
      case 'completed':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-emerald-500"></span>
            Success
          </div>
        );
      case 'pending':
      case 'pending_payment':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-amber-500/10 text-amber-700 border border-amber-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-amber-500"></span>
            Pending
          </div>
        );
      case 'failed':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-red-500/10 text-red-700 border border-red-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-red-500"></span>
            Failed
          </div>
        );
      default:
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-gray-500/10 dark:bg-gray-700/30 text-gray-700 dark:text-gray-300 border border-gray-500/20 dark:border-gray-600/30">
            <span className="w-2 h-2 rounded-full mr-2 bg-gray-500"></span>
            Unknown
          </div>
        );
    }
  };

  const getFulfillmentStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
      case 'delivered':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-emerald-500"></span>
            Fulfilled
          </div>
        );
      case 'shipped':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-purple-500/10 text-purple-700 border border-purple-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-purple-500"></span>
            Shipped
          </div>
        );
      case 'processing':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-blue-500/10 text-blue-700 border border-blue-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-blue-500"></span>
            Processing
          </div>
        );
      case 'cancelled':
      case 'returned':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-red-500/10 text-red-700 border border-red-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-red-500"></span>
            {status === 'cancelled' ? 'Cancelled' : 'Returned'}
          </div>
        );
      case 'pending':
      case 'pending_payment':
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-amber-500/10 text-amber-700 border border-amber-500/20">
            <span className="w-2 h-2 rounded-full mr-2 bg-amber-500"></span>
            Pending
          </div>
        );
      default:
        return (
          <div className="px-3 py-1 rounded-full text-xs font-medium flex items-center justify-center bg-gray-500/10 dark:bg-gray-700/30 text-gray-700 dark:text-gray-300 border border-gray-500/20 dark:border-gray-600/30">
            <span className="w-2 h-2 rounded-full mr-2 bg-gray-500"></span>
            Unfulfilled
          </div>
        );
    }
  };

  // Use real-time analytics data
  const orderStats = {
    total: orders.length,
    itemsOverTime: orders.reduce((sum, order) => sum + (order.quantity || 1), 0),
    returns: orders.filter(o => o.order_status === 'cancelled' || o.order_status === 'returned').length,
    fulfilled: orders.filter(o => o.order_status === 'completed' || o.order_status === 'shipped' || o.order_status === 'delivered').length,
  };

  // Use real-time calculated trends
  const trends = analytics.trends;

  // Helper function to get trend styling
  const getTrendStyling = (trendValue: number) => {
    const isPositive = trendValue >= 0;
    return {
      textColor: isPositive ? 'text-green-600' : 'text-red-600',
      icon: isPositive ? TrendingUp : TrendingDown,
      value: Math.abs(trendValue)
    };
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedOrders(filteredOrders.map(order => order.id));
    } else {
      setSelectedOrders([]);
    }
  };

  // Render main content based on device type
  const renderMainContent = () => {
    if (isMobile) {
      return (
        <AdminLayout>
          <div className={`min-h-screen ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gradient-to-b from-gray-50 to-white')}`}>
            {hasThemeBackground ? (
              <div className="sticky top-0 z-10 mx-4 mt-4 mb-4">
                {/* Mobile Header */}
                <div className="px-6 pt-6 pb-6 flex items-center justify-between" style={headerOffsetStyle}>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('orders.title')}</h1>
                  </div>
                  <div className="flex items-center space-x-2">
                    {isSelectionMode ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleCancelSelection}
                          className="text-sm font-medium"
                        >
                          {t('orders.cancel')}
                        </Button>
                        {selectedOrders.length > 0 && (
                          <Button
                            size="sm"
                            onClick={() => setMobileFulfillmentOpen(true)}
                            className="bg-black text-white hover:bg-gray-800 rounded-full px-4"
                          >
                            {t('orders.next')} ({selectedOrders.length})
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="p-2 rounded-full"
                          onClick={() => setShowMenuModal(true)}
                        >
                          <MoreHorizontal className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeliveriesViewOpen(true)}
                          className="p-2 relative rounded-full"
                        >
                          <Truck className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                          {selectedOrders.length > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-[10px] rounded-full flex items-center justify-center font-semibold">
                              {selectedOrders.length}
                            </span>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setMobileCreateOrderOpen(true)}
                          className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-4 flex items-center gap-2"
                        >
                          <span>{t('orders.createOrder')}</span>
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Status Tabs */}
                <div className="px-6 py-4 overflow-x-auto scrollbar-hide">
                  <div className="flex space-x-2">
                    {[
                      { key: "All", label: t('orders.all') },
                      { key: "Ready to Ship", label: t('orders.readyToShip') },
                      { key: "Shipped", label: t('orders.shipped') },
                      { key: "Payment Due", label: t('orders.paymentDue') },
                      { key: "Awaiting Payment Verification", label: t('orders.awaitingPaymentVerification') },
                      { key: "Paid", label: t('orders.paid') }
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={cn(
                          "py-2.5 px-5 text-sm font-semibold rounded-full transition-all whitespace-nowrap",
                          activeTab === key
                            ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30"
                            : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search & Sort Bar */}
                <div className="px-6 pb-5 flex gap-2">
                  <div className="relative flex-1">
                    <div className="relative">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                      <Input
                        placeholder={t('orders.searchOrders')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-11 pr-4 bg-white dark:bg-gray-800 rounded-2xl h-11 focus:ring-2 focus:ring-indigo-500/20 border-0"
                      />
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortDialogOpen(true)}
                    className="h-11 px-4 rounded-2xl border-0"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </Button>
                </div>

                {/* Ship Order Button */}
                <div className="px-6 pb-6">
                  <Button
                    onClick={handleShipOrder}
                    className="w-full h-12 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700 font-semibold"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    {t('orders.shipOrder')}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Mobile Header */}
                <div className="px-6 pt-1 pb-6 flex items-center justify-between sticky top-0 z-10" style={headerOffsetStyle}>
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('orders.title')}</h1>
                  </div>
                  <div className="flex items-center space-x-2">
                    {isSelectionMode ? (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={handleCancelSelection}
                          className="text-sm font-medium"
                        >
                          {getTranslation('orders.cancel', 'Cancel')}
                        </Button>
                        {selectedOrders.length > 0 && (
                          <Button
                            size="sm"
                            onClick={() => setMobileFulfillmentOpen(true)}
                            className="bg-black text-white hover:bg-gray-800 rounded-full px-4"
                          >
                            {getTranslation('orders.next', 'Next')} ({selectedOrders.length})
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="p-2 rounded-full"
                          onClick={() => setShowMenuModal(true)}
                        >
                          <MoreHorizontal className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeliveriesViewOpen(true)}
                          className="p-2 relative rounded-full"
                        >
                          <Truck className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                          {selectedOrders.length > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-[10px] rounded-full flex items-center justify-center font-semibold">
                              {selectedOrders.length}
                            </span>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => setMobileCreateOrderOpen(true)}
                          className="bg-blue-600 text-white hover:bg-blue-700 rounded-full px-4 flex items-center gap-2"
                        >
                          <span>{getTranslation('orders.createOrder', 'Create Order')}</span>
                          <ArrowRight className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Status Tabs */}
                <div className="px-6 py-4 overflow-x-auto scrollbar-hide">
                  <div className="flex space-x-2">
                    {[
                      { key: "All", label: getTranslation('orders.all', 'All') },
                      { key: "Ready to Ship", label: getTranslation('orders.readyToShip', 'Ready to Ship') },
                      { key: "Shipped", label: getTranslation('orders.shipped', 'Shipped') },
                      { key: "Payment Due", label: getTranslation('orders.paymentDue', 'Payment Due') },
                      { key: "Awaiting Payment Verification", label: getTranslation('orders.awaitingPaymentVerification', 'Awaiting Payment Verification') },
                      { key: "Paid", label: getTranslation('orders.paid', 'Paid') }
                    ].map(({ key, label }) => (
                      <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={cn(
                          "py-2.5 px-5 text-sm font-semibold rounded-full transition-all whitespace-nowrap",
                          activeTab === key
                            ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/30"
                            : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search & Sort Bar */}
                <div className="px-6 pb-5 flex gap-2">
                  <div className="relative flex-1">
                    <div className="relative">
                      <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 z-10" />
                      <Input
                        placeholder={getTranslation('orders.searchOrders', 'Search orders...')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-11 pr-4 bg-white dark:bg-gray-800 rounded-2xl h-11 focus:ring-2 focus:ring-indigo-500/20 border-0"
                      />
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSortDialogOpen(true)}
                    className="h-11 px-4 rounded-2xl border-0"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </Button>
                </div>

                {/* Ship Order Button */}
                <div className="px-6 pb-4">
                  <Button
                    onClick={handleShipOrder}
                    className="w-full h-12 rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700 font-semibold"
                  >
                    <Truck className="w-4 h-4 mr-2" />
                    {getTranslation('orders.shipOrder', 'Ship Order')}
                  </Button>
                </div>
              </>
            )}

            {/* Orders List */}
            <div className="px-6 space-y-3 pb-24">
              {loading ? (
                // Loading skeleton
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0 animate-pulse">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20 mb-1.5"></div>
                        <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                      </div>
                      <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded-full w-20"></div>
                    </div>
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-gray-700"></div>
                      <div className="flex-1">
                        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24 mb-1.5"></div>
                        <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3">
                      <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                    </div>
                  </div>
                ))
              ) : sortedOrders.length === 0 ? (
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center mx-auto mb-4">
                    <Package className="w-8 h-8 text-gray-600 dark:text-gray-300" />
                  </div>
                  <p className="text-gray-900 dark:text-white font-medium mb-1">{getTranslation('orders.noOrdersYet', 'No orders yet')}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{getTranslation('orders.ordersWillAppearHere', 'Orders will appear here')}</p>
                </div>
              ) : isSelectionMode ? (
                sortedOrders.map((order, index) => (
                  <div
                    key={order.id}
                    onClick={() => handleSelectOrder(order.id, !selectedOrders.includes(order.id))}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className={cn(
                      "relative backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl border-0 p-4 transition-all cursor-pointer animate-in fade-in slide-in-from-bottom-2",
                      selectedOrders.includes(order.id)
                        ? "bg-gradient-to-br from-indigo-50/70 to-purple-50/70"
                        : ""
                    )}
                  >
                    <div className="absolute top-4 right-4">
                      <div className={cn(
                        "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                        selectedOrders.includes(order.id)
                          ? "bg-gradient-to-br from-indigo-500 to-purple-600 border-indigo-500 scale-110"
                          : "border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800"
                      )}>
                        {selectedOrders.includes(order.id) && (
                          <CheckCircle className="w-4 h-4 text-white" />
                        )}
                      </div>
                    </div>
                    <div className="pr-10">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                          <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                            {(order.customer_name || 'U').charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="font-semibold text-gray-900 dark:text-white truncate">{order.customer_name}</div>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300 mb-3 truncate">{order.product_name}</div>
                      <div className="flex items-center justify-between pt-3">
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {order.created_at ? new Date(order.created_at).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric'
                          }) : 'N/A'}
                        </div>
                        <div className="font-bold text-gray-900 dark:text-white">{formatAmount(order.amount || 0)}</div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                sortedOrders.map((order, index) => (
                  <div
                    key={order.id}
                    style={{ animationDelay: `${index * 50}ms` }}
                    className="animate-in fade-in slide-in-from-bottom-2"
                  >
                    <MobileOrderCard
                      order={order}
                      onStatusUpdate={updateOrderStatus}
                      onDelete={deleteOrder}
                    />
                  </div>
                ))
              )}
            </div>
          </div>
        </AdminLayout>
      );
    }

    // Desktop UI
    return (
      <AdminLayout>
        <div className={`p-4 sm:p-6 lg:p-8 font-sans min-h-screen ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}`}>
          <div className="max-w-7xl mx-auto">
        
            {/* Header Section */}
            <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">{t('orders.title')}</h1>
              </div>
              <div className="flex items-center space-x-2 mt-4 sm:mt-0 w-full sm:w-auto">
                <div className="relative flex-grow sm:flex-grow-0">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input 
                    type="text" 
                    placeholder={t('orders.quickSearch')} 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-11 pr-4 py-2 w-full sm:w-48 border rounded-full focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                  />
                </div>
                <button 
                  onClick={handleExportProducts}
                  className="flex items-center px-4 py-2 border rounded-full bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <Download size={16} className="mr-2" />
                  {t('orders.generateReport')}
                </button>
                <Button 
                  onClick={() => router.push('/orders/create')}
                  className="flex items-center px-4 py-2 rounded-full bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Plus size={16} className="mr-2" />
                  {t('orders.addNewOrder')}
                </Button>
              </div>
            </header>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('orders.totalOrders')}</p>
                  <div className={`flex items-center text-sm ${getTrendStyling(trends.total).textColor}`}>
                    {React.createElement(getTrendStyling(trends.total).icon, { size: 16, className: "mr-1" })}
                    <span>{getTrendStyling(trends.total).value}%</span>
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{orderStats.total}</p>
                <p className="text-xs text-gray-400 mt-1">{t('orders.allOrdersThisWeek')}</p>
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('orders.orderItems')}</p>
                  <div className={`flex items-center text-sm ${getTrendStyling(trends.itemsOverTime).textColor}`}>
                    {React.createElement(getTrendStyling(trends.itemsOverTime).icon, { size: 16, className: "mr-1" })}
                    <span>{getTrendStyling(trends.itemsOverTime).value}%</span>
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{orderStats.itemsOverTime}</p>
                <p className="text-xs text-gray-400 mt-1">{t('orders.totalItemsOrdered')}</p>
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('orders.returns')}</p>
                  <div className={`flex items-center text-sm ${getTrendStyling(trends.returns).textColor}`}>
                    {React.createElement(getTrendStyling(trends.returns).icon, { size: 16, className: "mr-1" })}
                    <span>{getTrendStyling(trends.returns).value}%</span>
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{orderStats.returns}</p>
                <p className="text-xs text-gray-400 mt-1">{t('orders.cancelledOrReturned')}</p>
              </div>

              <div className="bg-white p-4 rounded-2xl shadow-sm flex-1">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t('orders.fulfilledOrders')}</p>
                  <div className={`flex items-center text-sm ${getTrendStyling(trends.fulfilled).textColor}`}>
                    {React.createElement(getTrendStyling(trends.fulfilled).icon, { size: 16, className: "mr-1" })}
                    <span>{getTrendStyling(trends.fulfilled).value}%</span>
                  </div>
                </div>
                <p className="text-3xl font-bold mt-2">{orderStats.fulfilled}</p>
                <p className="text-xs text-gray-400 mt-1">{t('orders.successfullyCompleted')}</p>
              </div>
            </div>

            {/* Orders List Section */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="p-4 flex justify-between items-center border-b">
                <h2 className="text-lg font-semibold text-gray-800">{t('orders.orderList')}</h2>
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                      type="text" 
                      placeholder={t('orders.search')} 
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-1.5 rounded-full text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" 
                    />
                  </div>
                  <button 
                    onClick={() => setFilterDialogOpen(true)}
                    className="flex items-center px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
                  >
                    <Filter size={14} className="mr-2" />
                    {t('orders.filter')}
                  </button>
                  <button 
                    onClick={() => setSortDialogOpen(true)}
                    className="flex items-center px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
                  >
                    <ArrowUpDown size={14} className="mr-2" />
                    {t('orders.sortBy')}
                  </button>
                </div>
              </div>
          
              {/* Table */}
              <div className="overflow-x-auto">
            {loading ? (
              <div className="text-center py-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-500 dark:text-gray-400">{t('orders.loadingOrders')}</p>
              </div>
            ) : sortedOrders.length === 0 ? (
              <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                {t('orders.noOrdersFound')}
              </div>
            ) : (
              <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                <thead className="bg-gray-50 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-300 uppercase">
                  <tr>
                    <th scope="col" className="p-4">
                      <input 
                        type="checkbox" 
                        className="form-checkbox h-4 w-4 text-blue-600 rounded"
                        checked={selectedOrders.length === sortedOrders.length && sortedOrders.length > 0}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                      />
                    </th>
                    <th scope="col" className="px-6 py-3">{t('orders.orderId')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.date')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.customerInformation')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.product')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.payment')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.totalAmount')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.items')}</th>
                    <th scope="col" className="px-6 py-3">{t('orders.status')}</th>
                    <th scope="col" className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedOrders.map((order) => (
                    <tr key={order.id} className="bg-white border-b hover:bg-gray-50">
                      <td className="p-4">
                        <input 
                          type="checkbox" 
                          className="form-checkbox h-4 w-4 text-blue-600 rounded"
                          checked={selectedOrders.includes(order.id)}
                          onChange={() => handleSelectOrder(order.id, !selectedOrders.includes(order.id))}
                        />
                      </td>
                      <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">
                        #{order.id.substring(0, 8)}
                      </td>
                      <td className="px-6 py-4 text-gray-600 dark:text-gray-400">
                        {order.created_at ? new Date(order.created_at).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric' 
                        }) : 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <div>
                            <div className="text-base font-semibold text-gray-800">{order.customer_name}</div>
                            <div className="font-normal text-gray-500">{order.customer_email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{order.product_name}</div>
                        {order.product_sku && (
                          <div className="text-xs text-gray-500">SKU: {order.product_sku}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {getPaymentStatusBadge(order.payment_status)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-gray-900">
                          {formatAmount(order.amount || 0)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-gray-600">{order.quantity || 1}</span>
                      </td>
                      <td className="px-6 py-4">
                        {getFulfillmentStatusBadge(order.order_status || 'pending')}
                      </td>
                      <td className="px-6 py-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setSelectedOrder(order)}>
                              <Eye className="mr-2 h-4 w-4" />
                              {t('orders.viewDetails')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openFulfillDialog(order)}>
                              <Package className="mr-2 h-4 w-4" />
                              {t('orders.fulfillOrder')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openShippingDialog(order)}>
                              <Truck className="mr-2 h-4 w-4" />
                              {t('orders.shipping')}
                            </DropdownMenuItem>
                            {order.tracking_number && (
                              <DropdownMenuItem onClick={() => checkTrackingStatus(order)}>
                                <Truck className="mr-2 h-4 w-4" />
                                {t('orders.trackOrder')}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem className="text-red-600" onClick={() => deleteOrder(order.id)}>
                              <Trash2 className="mr-2 h-4 w-4" />
                              {t('orders.deleteOrder')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
              </div>
            </div>
          </div>
        </div>
        
        {/* Fulfill Order Dialog */}
        <Dialog open={fulfillDialogOpen} onOpenChange={setFulfillDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">{getTranslation('orders.fulfillOrder', 'Fulfill Order')}</DialogTitle>
              <DialogDescription className="text-gray-600">
                {getTranslation('orders.updateFulfillmentStatus', 'Update the fulfillment status for this order')}
              </DialogDescription>
            </DialogHeader>
            {fulfillOrder && (
              <div className="space-y-6">
                {/* Order Info */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="font-medium text-gray-900">
                        {getTranslation('orders.order', 'Order')} #{fulfillOrder.tracking_number || getTranslation('orders.nA', 'N/A')}
                      </div>
                      <div className="text-sm text-gray-600">
                        {fulfillOrder.customer_name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{formatAmount(fulfillOrder.amount || 0)}</div>
                      <div className="text-sm text-gray-600">{fulfillOrder.quantity || 1} {getTranslation('orders.items', 'items')}</div>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    {fulfillOrder.product_name}
                  </div>
                </div>

                {/* Status Selection */}
                <div className="space-y-4">
                  <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.selectFulfillmentStatus', 'Select fulfillment status')}</Label>
                  <div className="space-y-3">
                    {[
                      { value: 'processing', label: getTranslation('orders.processing', 'Processing'), description: getTranslation('orders.orderBeingPrepared', 'Order is being prepared') },
                      { value: 'shipped', label: getTranslation('orders.shipped', 'Shipped'), description: getTranslation('orders.orderDispatched', 'Order has been dispatched') },
                      { value: 'completed', label: getTranslation('orders.completed', 'Completed'), description: getTranslation('orders.orderDelivered', 'Order has been delivered') },
                      { value: 'cancelled', label: getTranslation('orders.cancelled', 'Cancelled'), description: getTranslation('orders.orderCancelled', 'Order has been cancelled') }
                    ].map((status) => (
                      <div
                        key={status.value}
                        className={cn(
                          "flex items-start space-x-3 p-3 rounded-lg border-2 cursor-pointer transition-colors",
                          selectedStatus === status.value
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:border-gray-300"
                        )}
                        onClick={() => setSelectedStatus(status.value)}
                      >
                        <div className={cn(
                          "w-4 h-4 rounded-full mt-0.5 border-2 transition-colors",
                          selectedStatus === status.value
                            ? "border-blue-500 bg-blue-500"
                            : "border-gray-300"
                        )}>
                          {selectedStatus === status.value && (
                            <div className="w-full h-full rounded-full bg-white scale-50"></div>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-gray-900">{status.label}</div>
                          <div className="text-sm text-gray-600">{status.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tracking Number Input */}
                <div className="space-y-2">
                  <Label htmlFor="tracking-number" className="text-sm font-medium text-gray-900">
                    {getTranslation('orders.trackingNumberOptional', 'Tracking Number (Optional)')}
                  </Label>
                  <Input
                    id="tracking-number"
                    type="text"
                    placeholder={getTranslation('orders.enterTrackingNumber', 'Enter tracking number')}
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => setFulfillDialogOpen(false)}
                  >
                    {getTranslation('orders.cancel', 'Cancel')}
                  </Button>
                  <Button 
                    className="flex-1"
                    onClick={handleFulfillOrder}
                    disabled={!selectedStatus}
                  >
                    {getTranslation('orders.updateStatus', 'Update Status')}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Order Details Dialog */}
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">{getTranslation('orders.orderDetails', 'Order Details')}</DialogTitle>
              <DialogDescription className="text-gray-600">
                {getTranslation('orders.viewAndManageOrderInformation', 'View and manage order information')}
              </DialogDescription>
            </DialogHeader>
            {selectedOrder && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Customer Information */}
                  <Card className="rounded-xl">
                    <CardHeader>
                      <CardTitle className="text-sm text-gray-500">{getTranslation('orders.customerInformation', 'Customer Information')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.name', 'Name')}</Label>
                        <div className="font-medium">{selectedOrder.customer_name}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.email', 'Email')}</Label>
                        <div className="text-sm text-gray-600">{selectedOrder.customer_email}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.phone', 'Phone')}</Label>
                        <div className="text-sm text-gray-600">{selectedOrder.phone_number || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.address', 'Address')}</Label>
                        <div className="text-sm text-gray-600">{selectedOrder.address || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Order Information */}
                  <Card className="rounded-xl">
                    <CardHeader>
                      <CardTitle className="text-sm text-gray-500">{getTranslation('orders.orderInformation', 'Order Information')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.orderId', 'Order ID')}</Label>
                        <div className="font-medium">{selectedOrder.id.slice(0, 8)}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.date', 'Date')}</Label>
                        <div className="text-sm">
                          {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleDateString() : getTranslation('orders.nA', 'N/A')}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.paymentStatus', 'Payment Status')}</Label>
                        <div className="mt-1">
                          {getPaymentStatusBadge(selectedOrder.payment_status)}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.fulfillmentStatus', 'Fulfillment Status')}</Label>
                        <div className="mt-1">
                          {getFulfillmentStatusBadge(selectedOrder.order_status || 'pending')}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Product Details */}
                <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="text-sm text-gray-500">{getTranslation('orders.productDetails', 'Product Details')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <Label className="text-xs text-gray-400">{getTranslation('orders.productName', 'Product Name')}</Label>
                      <div className="font-medium">{selectedOrder.product_name}</div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.sku', 'SKU')}</Label>
                        <div className="text-sm">{selectedOrder.product_sku || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.quantity', 'Quantity')}</Label>
                        <div className="text-sm">{selectedOrder.quantity || 1}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.size', 'Size')}</Label>
                        <div className="text-sm">{selectedOrder.size || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.color', 'Color')}</Label>
                        <div className="text-sm">{selectedOrder.color || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Payment Details */}
                <Card className="rounded-xl">
                  <CardHeader>
                    <CardTitle className="text-sm text-gray-500">{getTranslation('orders.paymentDetails', 'Payment Details')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.totalAmount', 'Total Amount')}</Label>
                        <div className="font-medium text-lg">{formatAmount(selectedOrder.amount || 0)}</div>
                      </div>
                      <div>
                        <Label className="text-xs text-gray-400">{getTranslation('orders.paymentMethod', 'Payment Method')}</Label>
                        <div className="text-sm">{selectedOrder.payment_method || getTranslation('orders.nA', 'N/A')}</div>
                      </div>
                      {selectedOrder.coupon_code && (
                        <div>
                          <Label className="text-xs text-gray-400">{getTranslation('orders.coupon', 'Coupon')}</Label>
                          <div className="text-sm">{selectedOrder.coupon_code}</div>
                        </div>
                      )}
                    </div>

                    {/* VAT Breakdown */}
                    {selectedOrder.product_sku && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <Label className="text-sm font-semibold text-gray-900 mb-3 block">{getTranslation('orders.vatBreakdown', 'VAT Breakdown')}</Label>
                        {(() => {
                          const product = productDetails[selectedOrder.product_sku];
                          if (!product) {
                            return (
                              <div className="bg-gray-50 rounded-lg p-3">
                                <p className="text-sm text-gray-600">{getTranslation('orders.vatNotCollected', 'VAT not collected for order by the merchant')}</p>
                              </div>
                            );
                          }
                          
                          if (product.vat && product.vat_inclusive) {
                            return (
                              <div className="space-y-2 bg-gray-50 rounded-lg p-3">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">{getTranslation('orders.vatPercentage', 'VAT Percentage')}:</span>
                                  <span className="font-medium text-gray-900">{product.vat}%</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                  <span className="text-gray-600">{getTranslation('orders.vatType', 'VAT Type')}:</span>
                                  <span className="font-medium text-gray-900 capitalize">
                                    {product.vat_inclusive === 'yes' ? getTranslation('orders.inclusive', 'Inclusive') : getTranslation('orders.exclusive', 'Exclusive')}
                                  </span>
                                </div>
                                {product.vat_inclusive === 'exclusive' && selectedOrder.amount && (
                                  <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                                    <span className="text-gray-600">{getTranslation('orders.vatAmount', 'VAT Amount')}:</span>
                                    <span className="font-medium text-gray-900">
                                      {getCurrencySymbol()}{((selectedOrder.amount / (1 + product.vat / 100)) * (product.vat / 100)).toFixed(2)}
                                    </span>
                                  </div>
                                )}
                                {product.vat_inclusive === 'inclusive' && selectedOrder.amount && (
                                  <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                                    <span className="text-gray-600">{getTranslation('orders.priceExclVat', 'Price (excl. VAT)')}:</span>
                                    <span className="font-medium text-gray-900">
                                      {getCurrencySymbol()}{((selectedOrder.amount || 0) / (1 + product.vat / 100)).toFixed(2)}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          }
                          
                          return (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <p className="text-sm text-gray-600">{getTranslation('orders.vatNotCollected', 'VAT not collected for order by the merchant')}</p>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
                  <div className="flex-1">
                    <Label className="text-sm text-gray-500 mb-2 block">{getTranslation('orders.updateOrderStatus', 'Update Order Status')}</Label>
                    <Select
                      value={selectedOrder.order_status || 'pending'}
                      onValueChange={(value) => updateOrderStatus(selectedOrder.id, value)}
                    >
                      <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">{getTranslation('orders.pending', 'Pending')}</SelectItem>
                        <SelectItem value="processing">{getTranslation('orders.processing', 'Processing')}</SelectItem>
                        <SelectItem value="shipped">{getTranslation('orders.shipped', 'Shipped')}</SelectItem>
                        <SelectItem value="completed">{getTranslation('orders.completed', 'Completed')}</SelectItem>
                        <SelectItem value="cancelled">{getTranslation('orders.cancelled', 'Cancelled')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button variant="outline">
                      {getTranslation('orders.printLabel', 'Print label')}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive">
                          {getTranslation('orders.deleteOrder', 'Delete order')}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{getTranslation('orders.deleteOrder', 'Delete Order')}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {getTranslation('orders.deleteOrderConfirmation', 'Are you sure you want to delete this order? This action cannot be undone.')}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{getTranslation('orders.cancel', 'Cancel')}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => {
                            deleteOrder(selectedOrder.id);
                            setSelectedOrder(null);
                          }}>{getTranslation('orders.delete', 'Delete')}</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Filter Dialog */}
        <Dialog open={filterDialogOpen} onOpenChange={setFilterDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">{getTranslation('orders.filterOrders', 'Filter Orders')}</DialogTitle>
              <DialogDescription className="text-gray-600">
                {getTranslation('orders.applyFiltersToNarrowResults', 'Apply filters to narrow down your order results')}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Date Range Filter */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.dateRange', 'Date Range')}</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-gray-600">{getTranslation('orders.from', 'From')}</Label>
                    <Input
                      type="date"
                      value={filters.dateRange.start}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, start: e.target.value }
                      }))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-gray-600">{getTranslation('orders.to', 'To')}</Label>
                    <Input
                      type="date"
                      value={filters.dateRange.end}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        dateRange: { ...prev.dateRange, end: e.target.value }
                      }))}
                    />
                  </div>
                </div>
              </div>

              {/* Status Filters */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.orderStatus', 'Order Status')}</Label>
                  <Select
                    value={filters.orderStatus || undefined}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, orderStatus: value || '' }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={getTranslation('orders.allStatuses', 'All statuses')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">{getTranslation('orders.pending', 'Pending')}</SelectItem>
                      <SelectItem value="processing">{getTranslation('orders.processing', 'Processing')}</SelectItem>
                      <SelectItem value="shipped">{getTranslation('orders.shipped', 'Shipped')}</SelectItem>
                      <SelectItem value="completed">{getTranslation('orders.completed', 'Completed')}</SelectItem>
                      <SelectItem value="cancelled">{getTranslation('orders.cancelled', 'Cancelled')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.paymentStatus', 'Payment Status')}</Label>
                  <Select
                    value={filters.paymentStatus || undefined}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, paymentStatus: value || '' }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={getTranslation('orders.allPayments', 'All payments')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">{getTranslation('orders.pending', 'Pending')}</SelectItem>
                      <SelectItem value="paid">{getTranslation('orders.paid', 'Paid')}</SelectItem>
                      <SelectItem value="failed">{getTranslation('orders.failed', 'Failed')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Amount Range Filter */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.orderAmount', 'Order Amount')}</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-gray-600">{getTranslation('orders.minAmount', 'Min Amount')}</Label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={filters.amountRange.min}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        amountRange: { ...prev.amountRange, min: e.target.value }
                      }))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs text-gray-600">{getTranslation('orders.maxAmount', 'Max Amount')}</Label>
                    <Input
                      type="number"
                      placeholder="999.99"
                      value={filters.amountRange.max}
                      onChange={(e) => setFilters(prev => ({
                        ...prev,
                        amountRange: { ...prev.amountRange, max: e.target.value }
                      }))}
                    />
                  </div>
                </div>
              </div>

              {/* Customer & Product Filters */}
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.customer', 'Customer')}</Label>
                  <Input
                    placeholder={getTranslation('orders.searchByNameOrEmail', 'Search by name or email')}
                    value={filters.customer}
                    onChange={(e) => setFilters(prev => ({ ...prev, customer: e.target.value }))}
                  />
                </div>

                <div className="space-y-3">
                  <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.product', 'Product')}</Label>
                  <Input
                    placeholder={getTranslation('orders.searchByNameOrSku', 'Search by name or SKU')}
                    value={filters.product}
                    onChange={(e) => setFilters(prev => ({ ...prev, product: e.target.value }))}
                  />
                </div>
              </div>

              {/* Active Filters Summary */}
              {hasActiveFilters() && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-sm font-medium text-blue-900">{getTranslation('orders.activeFilters', 'Active Filters')}</Label>
                      <div className="text-xs text-blue-700 mt-1">
                        {getTranslation('orders.filtersApplied', `${Object.values(filters).filter(value => {
                          if (typeof value === 'string') return value !== '';
                          if (typeof value === 'object') return Object.values(value).some(v => v !== '');
                          return false;
                        }).length + (activeTab !== 'All' ? 1 : 0)} filter(s) applied`, { count: Object.values(filters).filter(value => {
                          if (typeof value === 'string') return value !== '';
                          if (typeof value === 'object') return Object.values(value).some(v => v !== '');
                          return false;
                        }).length + (activeTab !== 'All' ? 1 : 0) })}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearFilters}
                      className="text-blue-600 border-blue-300 hover:bg-blue-100"
                    >
                      {getTranslation('orders.clearAll', 'Clear All')}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setFilterDialogOpen(false)}
              >
                {getTranslation('orders.cancel', 'Cancel')}
              </Button>
              <Button 
                className="flex-1"
                onClick={() => setFilterDialogOpen(false)}
              >
                {getTranslation('orders.applyFilters', 'Apply Filters')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Sort Dialog */}
        <Dialog open={sortDialogOpen} onOpenChange={setSortDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">{getTranslation('orders.sortOrders', 'Sort Orders')}</DialogTitle>
              <DialogDescription className="text-gray-600">
                {getTranslation('orders.chooseHowToSort', 'Choose how to sort your orders')}
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Sort Field */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.sortBy', 'Sort by')}</Label>
                <div className="space-y-2">
                  {[
                    { value: 'created_at', label: getTranslation('orders.dateCreated', 'Date Created'), description: getTranslation('orders.whenOrderPlaced', 'When the order was placed') },
                    { value: 'amount', label: getTranslation('orders.orderAmount', 'Order Amount'), description: getTranslation('orders.totalOrderValue', 'Total order value') },
                    { value: 'customer_name', label: getTranslation('orders.customerName', 'Customer Name'), description: getTranslation('orders.alphabeticalByCustomer', 'Alphabetical by customer') },
                    { value: 'order_status', label: getTranslation('orders.orderStatus', 'Order Status'), description: getTranslation('orders.fulfillmentStatus', 'Fulfillment status') },
                    { value: 'payment_status', label: getTranslation('orders.paymentStatus', 'Payment Status'), description: getTranslation('orders.paymentCompletion', 'Payment completion') },
                    { value: 'quantity', label: getTranslation('orders.quantity', 'Quantity'), description: getTranslation('orders.numberOfItems', 'Number of items') },
                    { value: 'product_name', label: getTranslation('orders.productName', 'Product Name'), description: getTranslation('orders.alphabeticalByProduct', 'Alphabetical by product') }
                  ].map((field) => (
                    <div
                      key={field.value}
                      className={cn(
                        "flex items-start space-x-3 p-3 rounded-lg border-2 cursor-pointer transition-colors",
                        sortConfig.field === field.value
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      )}
                      onClick={() => setSortConfig(prev => ({ ...prev, field: field.value }))}
                    >
                      <div className={cn(
                        "w-4 h-4 rounded-full mt-0.5 border-2 transition-colors",
                        sortConfig.field === field.value
                          ? "border-blue-500 bg-blue-500"
                          : "border-gray-300"
                      )}>
                        {sortConfig.field === field.value && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-gray-900">{field.label}</div>
                        <div className="text-sm text-gray-600">{field.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sort Direction */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-900">{getTranslation('orders.sortDirection', 'Sort direction')}</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    variant={sortConfig.direction === 'desc' ? 'default' : 'outline'}
                    onClick={() => setSortConfig(prev => ({ ...prev, direction: 'desc' }))}
                    className="justify-start"
                  >
                    <TrendingDown className="w-4 h-4 mr-2" />
                    {getTranslation('orders.descending', 'Descending (Z-A, New-Old)')}
                  </Button>
                  <Button
                    variant={sortConfig.direction === 'asc' ? 'default' : 'outline'}
                    onClick={() => setSortConfig(prev => ({ ...prev, direction: 'asc' }))}
                    className="justify-start"
                  >
                    <TrendingUp className="w-4 h-4 mr-2" />
                    {getTranslation('orders.ascending', 'Ascending (A-Z, Old-New)')}
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setSortDialogOpen(false)}
              >
                {getTranslation('orders.cancel', 'Cancel')}
              </Button>
              <Button 
                className="flex-1"
                onClick={() => setSortDialogOpen(false)}
              >
                {getTranslation('orders.applySort', 'Apply Sort')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Shipping Dialog */}
        <ShippingModal
          isOpen={shippingDialogOpen}
          onClose={() => {
            setShippingDialogOpen(false);
            setShippingOrder(null);
          }}
          order={shippingOrder}
          onSuccess={() => {
            // Refresh orders data
            fetchOrders();
            setShippingDialogOpen(false);
            setShippingOrder(null);
          }}
        />

        {/* Tracking Status Modal */}
        <Dialog open={trackingModalOpen} onOpenChange={setTrackingModalOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold flex items-center gap-2">
                <Truck className="w-5 h-5 text-blue-600" />
                {getTranslation('orders.orderTrackingStatus', 'Order Tracking Status')}
              </DialogTitle>
              <DialogDescription className="text-gray-600">
                {(() => {
                  // Handle different API response structures for description
                  let orderInfo;
                  if (trackingData?.status && trackingData.status.data) {
                    orderInfo = trackingData.status.data;
                  } else if (trackingData?.status) {
                    orderInfo = trackingData.status;
                  } else if (trackingData?.data) {
                    orderInfo = trackingData.data;
                  } else {
                    orderInfo = trackingData;
                  }
                  
                  const consignmentId = orderInfo?.consignment_id;
                  return consignmentId ? 
                    getTranslation('orders.trackingDetailsForConsignment', `Tracking details for consignment: ${consignmentId}`, { consignmentId }) : 
                    getTranslation('orders.orderTrackingInformation', 'Order tracking information');
                })()}
              </DialogDescription>
            </DialogHeader>
            {trackingData ? (
              <div className="space-y-6">
                {(() => {
                  try {
                    // Handle different API response structures
                    let orderInfo;
                    
                    // The API wraps responses differently based on structure
                    if (trackingData.status && trackingData.status.data) {
                      // Pathao response wrapped in status.data
                      orderInfo = trackingData.status.data;
                    } else if (trackingData.status) {
                      // Direct status response
                      orderInfo = trackingData.status;
                    } else if (trackingData.data) {
                      // Direct data response
                      orderInfo = trackingData.data;
                    } else {
                      // Fallback to root level
                      orderInfo = trackingData;
                    }
                    
                    return (
                      <>
                        {/* Status */}
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <Package className="w-5 h-5 text-blue-600" />
                            </div>
                            <div>
                              <Label className="text-sm font-medium text-blue-900">{getTranslation('orders.currentStatus', 'Current Status')}</Label>
                              <div className="text-2xl font-bold text-blue-900 mt-1">
                                {orderInfo?.order_status || orderInfo?.status || getTranslation('orders.unknown', 'Unknown')}
                              </div>
                              {orderInfo?.order_status_slug && orderInfo.order_status_slug !== orderInfo.order_status && (
                                <div className="text-sm text-blue-700 mt-1">
                                  ({orderInfo.order_status_slug})
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Tracking Details */}
                        <div className="bg-gray-50 rounded-xl p-6">
                          <h3 className="text-lg font-semibold text-gray-900 mb-4">{getTranslation('orders.shipmentDetails', 'Shipment Details')}</h3>
                          <div className="space-y-4">
                            <div className="flex justify-between items-start">
                              <Label className="text-sm font-medium text-gray-700">{getTranslation('orders.consignmentId', 'Consignment ID')}</Label>
                              <div className="text-sm font-mono bg-white px-3 py-1 rounded border max-w-xs text-right break-all">
                                {orderInfo?.consignment_id || getTranslation('orders.nA', 'N/A')}
                              </div>
                            </div>

                            <div className="flex justify-between items-start">
                              <Label className="text-sm font-medium text-gray-700">{getTranslation('orders.orderId', 'Order ID')}</Label>
                              <div className="text-sm text-gray-600 max-w-xs text-right break-all">
                                {orderInfo?.merchant_order_id || getTranslation('orders.nA', 'N/A')}
                              </div>
                            </div>

                            <div className="flex justify-between items-center">
                              <Label className="text-sm font-medium text-gray-700">{getTranslation('orders.lastUpdated', 'Last Updated')}</Label>
                              <div className="text-sm text-gray-600">
                                {orderInfo?.updated_at ? 
                                  new Date(orderInfo.updated_at).toLocaleString('en-US', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  }) : getTranslation('orders.nA', 'N/A')}
                              </div>
                            </div>

                            <div className="flex justify-between items-center">
                              <Label className="text-sm font-medium text-gray-700">{getTranslation('orders.courier', 'Courier')}</Label>
                              <div className="text-sm text-gray-600 capitalize font-medium">
                                {trackingProvider}
                              </div>
                            </div>

                            {orderInfo?.invoice_id && (
                              <div className="flex justify-between items-center">
                                <Label className="text-sm font-medium text-gray-700">{getTranslation('orders.invoiceId', 'Invoice ID')}</Label>
                                <div className="text-sm text-gray-600">
                                  {orderInfo.invoice_id}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    );
                  } catch (error) {
                    console.error('Error rendering tracking data:', error);
                    return (
                      <div className="bg-red-50 rounded-xl p-6 border border-red-200">
                        <div className="text-red-800">
                          <p className="font-medium">{getTranslation('orders.unableToDisplayTracking', 'Unable to display tracking information')}</p>
                          <p className="text-sm mt-2">{getTranslation('orders.tryAgainOrContactSupport', 'Please try again or contact support if the issue persists.')}</p>
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>
            ) : (
              <div className="text-gray-500 text-center py-12">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p>{getTranslation('orders.noTrackingDataAvailable', 'No tracking data available')}</p>
              </div>
            )}
            <div className="flex gap-3 pt-6 border-t">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setTrackingModalOpen(false)}
              >
                {getTranslation('orders.close', 'Close')}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

      </AdminLayout>
    );
  };

  // Main return with shared modals
  return (
    <>
      {renderMainContent()}
      
      {/* Shared Modals - Available for both mobile and desktop */}
      {profile?.brand_id && (
        <BulkUploadModal 
          open={bulkUploadModalOpen}
          onOpenChange={setBulkUploadModalOpen}
          onOrdersCreated={fetchOrders}
          brandId={profile.brand_id}
        />
      )}
      
      {/* Mobile Fulfillment Flow */}
      {isMobile && (
        <>
          <MobileFulfillmentFlow
            isOpen={mobileFulfillmentOpen}
            onClose={handleMobileFulfillmentClose}
            selectedOrders={selectedOrders}
            orders={orders}
            onSuccess={() => {
              fetchOrders();
              handleMobileFulfillmentClose();
            }}
          />
          <MobileDeliveriesView
            isOpen={deliveriesViewOpen}
            onClose={() => setDeliveriesViewOpen(false)}
          />
          {mobileCreateOrderOpen && (
            <div className="fixed inset-0 z-[9999]">
              <MobileCreateOrder
                onClose={() => setMobileCreateOrderOpen(false)}
                onSubmit={async (orderData) => {
                  // Handle order creation
                  await fetchOrders();
                  setMobileCreateOrderOpen(false);
                  // Success modal is already handled by MobileCreateOrder component
                }}
              />
            </div>
          )}
        </>
      )}

      {/* 3-Dot Menu Modal - Slides up from bottom */}
      <AnimatePresence mode="wait">
        {showMenuModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black backdrop-blur-sm z-[100]"
              onClick={() => setShowMenuModal(false)}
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
              className="fixed bottom-0 left-0 right-0 z-[101] bg-[#f5f5f5] rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col"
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
                  className="w-12 h-1.5 bg-gray-300 rounded-full"
                  whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                />
              </motion.div>

              {/* Title */}
              <div className="px-6 pb-6">
                <h1 className="text-3xl font-bold text-gray-900">Menu</h1>
              </div>

              {/* Menu Items */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="backdrop-blur-md bg-white/70 rounded-2xl overflow-hidden">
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
                      handleDownloadCSVTemplate();
                      setShowMenuModal(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <FileText className="w-6 h-6 text-gray-900" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900">{t('orders.getCsvTemplate')}</span>
                        <span className="text-sm text-gray-500">Download CSV template file</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.25,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setBulkUploadModalOpen(true);
                      setShowMenuModal(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Upload className="w-6 h-6 text-gray-900" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900">{t('orders.bulkUploadOrders')}</span>
                        <span className="text-sm text-gray-500">Upload multiple orders at once</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default OrdersClient; 