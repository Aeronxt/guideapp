'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  Users, 
  ShoppingCart,
  ArrowUpDown,
  ArrowDownToLine,
  TrendingUpIcon,
  Plus,
  ChevronRight,
  Target,
  Eye,
  FileText,
  CreditCard,
  Settings,
  User,
  Wrench,
  ScanLine,
  Globe
} from 'lucide-react';
import { DynamicChartWithRefresh } from '@/app/components/DynamicComponentWithRefresh';
import { HydrationGuard } from '@/app/components/HydrationGuard';
import { PaymentsModal } from '@/app/components/payments/PaymentsModal';
import { MobileAddItemView } from '@/app/components/items/MobileAddItemView';
import { NotificationTestPanel } from '@/app/components/notifications/NotificationTestPanel';
import Image from 'next/image';
import { Capacitor } from '@capacitor/core';
import { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint, CapacitorBarcodeScannerCameraDirection, CapacitorBarcodeScannerScanOrientation } from '@capacitor/barcode-scanner';

// Dynamic imports for heavy chart components with auto-refresh
const SalesBarChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/SalesBarChart'));
const SalesPieChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/SalesPieChart'));
const RevenueLineChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/RevenueLineChart'));

const DashboardClient = () => {
  const { user, profile, brand } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const { setHideBottomNav } = useBottomNav();
  const {
    totalRevenue,
    totalOrders,
    totalProducts,
    activeCustomers,
    monthlyRevenue,
    monthlySales,
    categoryData,
    loading,
    error,
    refresh
  } = useDashboardData();
  const { formatAmount } = useCurrency();

  // No authentication checks needed - handled by OptimizedRouteProtection

  const [extraStats, setExtraStats] = useState<{
    activeOrders: number;
    mostPopularProduct: { name: string; category: string; image: string | null } | null;
    top3PendingOrders: any[];
    recentOrders: any[];
    recentSoldItems: { name: string; stock: number; image: string | null; soldQuantity: number }[];
  }>({
    activeOrders: 0,
    mostPopularProduct: null,
    top3PendingOrders: [],
    recentOrders: [],
    recentSoldItems: [],
  });
  const [extraLoading, setExtraLoading] = useState(true);
  const [hasFetchedOnce, setHasFetchedOnce] = useState(false);
  const isMobile = useIsMobile();
  const [paymentsModalOpen, setPaymentsModalOpen] = useState(false);
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, right: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  // Persistent ref to track if initial animation has played - survives re-renders
  const hasAnimatedRef = useRef(false);
  
  // Hide bottom nav when modals are open using context
  useEffect(() => {
    if (showAddItemModal) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
    
    return () => {
      setHideBottomNav(false);
    };
  }, [showAddItemModal, setHideBottomNav]);

  // Calculate dropdown position when it opens
  useEffect(() => {
    if (showMenuDropdown && menuRef.current) {
      const rect = menuRef.current.getBoundingClientRect();
      setDropdownPosition({
        top: rect.bottom + 8, // 8px gap (mt-2 equivalent)
        right: window.innerWidth - rect.right,
      });
    }
  }, [showMenuDropdown]);

  const fetchExtraData = useCallback(async () => {
    try {
      setExtraLoading(true);
      
      // Only fetch if user and profile are available
      if (!user || !profile?.brand_id) {
        return;
      }
      
      // Fetch orders data for pending orders and popular products
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });
      
      if (ordersError) {
        console.warn('Error fetching orders:', ordersError);
        return; // Don't throw, just return gracefully
      }

      // Calculate additional statistics not covered by dashboard hook
      const pendingOrders = orders?.filter(order => order.order_status === 'pending') || [];
      const activeOrders = orders?.filter(order => order.order_status !== 'shipped' && order.order_status !== 'completed') || [];
      const top3PendingOrders = pendingOrders.slice(0, 3);
      const recentOrders = orders?.slice(0, 5) || [];

      // Calculate most popular product
      const productSales: { [key: string]: number } = {};
      orders?.forEach(order => {
        const productName = order.product_name;
        const quantity = order.quantity || 1;
        productSales[productName] = (productSales[productName] || 0) + quantity;
      });

      let mostPopularProductName: string | null = null;
      let maxSales = 0;
      for (const productName in productSales) {
        if (productSales[productName] > maxSales) {
          maxSales = productSales[productName];
          mostPopularProductName = productName;
        }
      }

      let mostPopularProductData = null;
      if (mostPopularProductName) {
        const { data: popularProduct, error: popularProductError } = await supabase
          .from('clothes')
          .select('name, category, image_url')
          .eq('name', mostPopularProductName)
          .eq('brand_id', profile.brand_id)
          .single();
        
        if (popularProductError) {
          console.warn('Error fetching popular product:', popularProductError);
          // Continue without popular product data
        } else {
          mostPopularProductData = popularProduct;
        }
      }

      // Fetch recent sold items with stock levels
      const recentSoldItemsMap: { [key: string]: number } = {};
      const recentOrdersForItems = orders?.slice(0, 20) || [];
      
      recentOrdersForItems.forEach(order => {
        const productName = order.product_name;
        const quantity = order.quantity || 1;
        if (!recentSoldItemsMap[productName]) {
          recentSoldItemsMap[productName] = 0;
        }
        recentSoldItemsMap[productName] += quantity;
      });

      // Get top 3 recent sold items
      const sortedRecentItems = Object.entries(recentSoldItemsMap)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);

      // Fetch product details and stock for these items
      const recentSoldItemsData = await Promise.all(
        sortedRecentItems.map(async ([productName, soldQuantity]) => {
          if (!profile?.brand_id) {
            return {
              name: productName,
              stock: 0,
              image: null,
              soldQuantity: soldQuantity
            };
          }
          
          const { data: product } = await supabase
            .from('clothes')
            .select('name, stock_by_color_size, image_url')
            .eq('name', productName)
            .eq('brand_id', profile.brand_id)
            .single();
          
          // Calculate total stock from stock_by_color_size
          let totalStock = 0;
          if (product?.stock_by_color_size) {
            try {
              Object.values(product.stock_by_color_size).forEach((colorStock) => {
                if (typeof colorStock === 'object' && colorStock !== null) {
                  Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                    totalStock += Number(stock) || 0;
                  });
                }
              });
            } catch (error) {
              console.error('Error calculating stock for', productName, error);
            }
          }
          
          return {
            name: product?.name || productName,
            stock: totalStock,
            image: product?.image_url || null,
            soldQuantity: soldQuantity
          };
        })
      );

      setExtraStats({
        activeOrders: activeOrders.length,
        mostPopularProduct: mostPopularProductData ? { 
          name: mostPopularProductData.name, 
          category: mostPopularProductData.category, 
          image: mostPopularProductData.image_url || null
        } : null,
        top3PendingOrders,
        recentOrders,
        recentSoldItems: recentSoldItemsData,
      });
    } catch (error) {
      console.error('Error fetching extra dashboard data:', error);
    } finally {
      setExtraLoading(false);
    }
  }, [profile?.brand_id, user]);

  useEffect(() => {
    // CRITICAL FIX: Only fetch when profile with brand_id is ready
    // This prevents the race condition on first load
    if (profile?.brand_id && !hasFetchedOnce) {
      console.log('📊 Dashboard: Fetching data for brand:', profile.brand_id);
      fetchExtraData();
      setHasFetchedOnce(true);
    }
  }, [profile?.brand_id, hasFetchedOnce, fetchExtraData]);

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isOutsideMenu = menuRef.current && !menuRef.current.contains(target);
      const isOutsideDropdown = dropdownRef.current && !dropdownRef.current.contains(target);
      
      if (isOutsideMenu && isOutsideDropdown) {
        setShowMenuDropdown(false);
      }
    };

    if (showMenuDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenuDropdown]);

  // Mobile E-commerce Admin UI Component matching the image style
  const MobileEcommerceUI = () => {
    const prefersReducedMotion = useReducedMotion();
    
    // Track if this component instance has mounted - prevents re-animation on remount
    const isFirstMountRef = React.useRef(true);
    
    // Check if animations should play - only on first mount when parent hasn't animated
    // Read ref value directly to ensure we get the latest value
    const shouldAnimate = isFirstMountRef.current && !hasAnimatedRef.current;
    
    // Optimized 120fps animation configuration
    const smoothTransition = React.useMemo(() => ({
      type: 'spring' as const,
      stiffness: 300,
      damping: 30,
      mass: 0.5,
    }), []);

    // Animation variants for cards coming from different directions
    // Create variants without closure issues by checking refs inside the function
    const cardVariants = React.useMemo(() => ({
      hidden: (direction: 'top' | 'bottom' | 'left' | 'right') => {
        // Check current state inside variant function to avoid stale closures
        const shouldAnimateNow = isFirstMountRef.current && !hasAnimatedRef.current;
        
        // If user prefers reduced motion or shouldn't animate, show final state immediately
        if (prefersReducedMotion || !shouldAnimateNow) {
          return { opacity: 1, y: 0, x: 0, scale: 1 };
        }
        
        // Animation start positions based on direction
        const offsets = {
          top: { y: -100, x: 0 },
          bottom: { y: 100, x: 0 },
          left: { x: -100, y: 0 },
          right: { x: 100, y: 0 },
        };
        
        return {
          ...offsets[direction],
          opacity: 0,
          scale: 0.8,
        };
      },
      visible: {
        y: 0,
        x: 0,
        opacity: 1,
        scale: 1,
      },
    }), [prefersReducedMotion]);

    // Mark this instance as mounted and parent as animated after animations complete
    React.useEffect(() => {
      // Mark this instance as no longer first mount
      isFirstMountRef.current = false;
      
      // Mark parent as animated after a delay to allow all animations to complete
      // This prevents future remounts from animating
      if (shouldAnimate && !hasAnimatedRef.current) {
        // Delay ensures all staggered animations (up to 0.6s delay) + animation duration complete
        const timer = setTimeout(() => {
          hasAnimatedRef.current = true;
        }, 2000); // Generous timeout to ensure all animations finish
        
        return () => clearTimeout(timer);
      }
    }, [shouldAnimate]);

      return (
    <div className="min-h-screen pb-20">
      {/* Header with greeting */}
      <motion.div 
        className="px-4 pt-12 pb-6"
        initial={shouldAnimate ? { opacity: 0, y: -20 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={shouldAnimate ? { ...smoothTransition, delay: 0 } : { duration: 0 }}
        style={{ willChange: 'transform, opacity' }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Hi {profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}!
            </h1>
            <p className="text-gray-600 text-sm">{t('dashboard.welcomeBack')} {brand?.name || t('dashboard.yourCrm')}</p>
          </div>
          <div className="flex items-center space-x-3">
            {/* Remove this button as requested */}
          </div>
        </div>

        {/* Main Pocket Card with Background Image */}
        <motion.div 
          className="rounded-3xl mb-6 shadow-lg overflow-hidden relative" 
          custom="top"
          variants={cardVariants}
          initial={shouldAnimate ? "hidden" : false}
          animate="visible"
          transition={shouldAnimate ? { ...smoothTransition, delay: 0.1 } : { duration: 0 }}
          style={{
            willChange: 'transform, opacity',
            backgroundImage: `url('https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/theme//Untitled%20design%20(3).png')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          {/* Top Section */}
          <div className="p-6 relative z-[9998]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 shadow-md">
                  {profile?.avatar_url ? (
                    <img 
                      src={profile.avatar_url} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-semibold text-sm">
                      {user?.email?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-white text-sm font-medium">{brand?.name || 'Your Brand'}</p>
                  <p className="text-white/80 text-xs">{user?.email || 'No email'}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {/* Barcode Scan Button */}
                <button 
                  className="text-white hover:text-white/80 transition-colors p-2 rounded-full hover:bg-white/10"
                  onClick={async () => {
                    try {
                      // Check platform
                      const platform = Capacitor.getPlatform();
                      console.log('Current platform:', platform);
                      
                      if (platform !== 'ios') {
                        alert('Barcode scanner is only available on iOS devices.');
                        return;
                      }
                      
                      console.log('Starting barcode scanner...');
                      
                      // Start barcode scanner
                      const result = await CapacitorBarcodeScanner.scanBarcode({
                        hint: CapacitorBarcodeScannerTypeHint.ALL,
                        scanInstructions: 'Align barcode within frame',
                        scanButton: false,
                        scanText: ' ',
                        cameraDirection: CapacitorBarcodeScannerCameraDirection.BACK,
                        scanOrientation: CapacitorBarcodeScannerScanOrientation.PORTRAIT
                      });
                      
                      console.log('Scan result:', result);
                      
                      if (result?.ScanResult) {
                        console.log('Scanned barcode:', result.ScanResult);
                        alert(`Scanned: ${result.ScanResult}`);
                        // TODO: handle scanned data (e.g., navigate or search)
                      } else {
                        console.log('No barcode detected');
                        alert('No barcode detected. Please try again.');
                      }
                    } catch (err: any) {
                      console.error('Barcode scan error:', err);
                      
                      // Show user-friendly error message
                      if (err?.message?.includes('Permission')) {
                        alert('Camera permission is required to scan barcodes. Please enable it in Settings.');
                      } else if (err?.message?.includes('Not implemented')) {
                        alert('Barcode scanner is not available on this platform.');
                      } else {
                        alert('Failed to open barcode scanner. Please try again.');
                      }
                    }
                  }}
                >
                  <ScanLine className="w-6 h-6" />
                </button>
                
                {/* 3-Dot Menu Button */}
                <div className="relative z-[9999]" ref={menuRef}>
                  <button 
                    className="text-white hover:text-white/80 transition-colors p-2 rounded-full hover:bg-white/10"
                    onClick={() => setShowMenuDropdown(!showMenuDropdown)}
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                  </button>
                  
                  {/* Dropdown Menu with Animation - Rendered via Portal */}
                  {showMenuDropdown && typeof window !== 'undefined' && createPortal(
                    <div 
                      ref={dropdownRef}
                      className="fixed w-56 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden z-[9999] animate-in fade-in slide-in-from-top-2 duration-200"
                      style={{
                        top: `${dropdownPosition.top}px`,
                        right: `${dropdownPosition.right}px`,
                      }}
                    >
                      <button
                        onClick={() => {
                          router.push('/team');
                          setShowMenuDropdown(false);
                        }}
                        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
                      >
                        <Users className="w-5 h-5 text-blue-600" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-gray-900">{t('dashboard.team')}</span>
                          <span className="text-xs text-gray-500">Manage team members</span>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          router.push('/settings');
                          setShowMenuDropdown(false);
                        }}
                        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
                      >
                        <Wrench className="w-5 h-5 text-purple-600" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-gray-900">Tools</span>
                          <span className="text-xs text-gray-500">Configure settings</span>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          router.push('/profile');
                          setShowMenuDropdown(false);
                        }}
                        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
                      >
                        <User className="w-5 h-5 text-green-600" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-gray-900">{t('dashboard.profile')}</span>
                          <span className="text-xs text-gray-500">View your profile</span>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          router.push('/admin/template-settings');
                          setShowMenuDropdown(false);
                        }}
                        className="w-full flex items-center gap-3 px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
                      >
                        <Globe className="w-5 h-5 text-indigo-600" />
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-gray-900">Manage Website</span>
                          <span className="text-xs text-gray-500">Configure template settings</span>
                        </div>
                      </button>
                    </div>,
                    document.body
                  )}
                </div>
              </div>
            </div>
            <div>
              <p className="text-white/90 text-sm mb-1">{t('dashboard.revenue')}</p>
              <h2 className="text-white text-3xl font-bold mb-1">
                {loading ? (
                  <div className="animate-pulse bg-white/20 h-10 w-40 rounded"></div>
                ) : (
                  formatAmount(totalRevenue)
                )}
              </h2>
              <p className="text-white/70 text-xs">{t('dashboard.updated')} {new Date().toLocaleDateString()}</p>
            </div>
          </div>

          {/* Bottom Action Buttons Section - Dark Gaussian Blur Background */}
          <div className="p-5 backdrop-blur-md bg-black/30 relative z-10">
            <div className="flex justify-between items-center">
              <button 
                className="flex flex-col items-center gap-2"
                onClick={() => setShowAddItemModal(true)}
              >
                <Image 
                  src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/add-to-cart.png"
                  alt="Add Item"
                  width={36}
                  height={36}
                  className="w-9 h-9 brightness-0 invert object-contain"
                  unoptimized
                />
                <span className="text-white text-sm font-semibold">{t('dashboard.addItem')}</span>
              </button>
              <button 
                className="flex flex-col items-center gap-2"
                onClick={() => router.push('/orders/create')}
              >
                <Image 
                  src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/add-product.png"
                  alt="Create Order"
                  width={36}
                  height={36}
                  className="w-9 h-9 brightness-0 invert object-contain"
                  unoptimized
                />
                <span className="text-white text-sm font-semibold">{t('dashboard.createOrder')}</span>
              </button>
              <button 
                className="flex flex-col items-center gap-2"
                onClick={() => setPaymentsModalOpen(true)}
              >
                <Image 
                  src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/credit-card.png"
                  alt="Payments"
                  width={36}
                  height={36}
                  className="w-9 h-9 brightness-0 invert object-contain"
                  unoptimized
                />
                <span className="text-white text-sm font-semibold">{t('dashboard.payments')}</span>
              </button>
              <button 
                className="flex flex-col items-center gap-2"
                onClick={() => router.push('/items')}
              >
                <Image 
                  src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/delivery.png"
                  alt="View Items"
                  width={36}
                  height={36}
                  className="w-9 h-9 brightness-0 invert object-contain"
                  unoptimized
                />
                <span className="text-white text-sm font-semibold">{t('dashboard.viewItems')}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards - Light Minimal Style */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <motion.div 
            className="bg-white/80 rounded-2xl p-4 shadow-sm border border-gray-100"
            custom="left"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.2 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Package className="w-4 h-4 text-gray-600" />
                  </div>
                  <p className="text-gray-900 text-lg font-semibold">{t('dashboard.totalProducts')}</p>
                </div>
                <p className="text-gray-900 text-2xl font-bold">
                  {loading ? '...' : totalProducts.toLocaleString()}
                </p>
              </div>
              
              {/* Recent Sold Items */}
              {!extraLoading && extraStats.recentSoldItems.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-xs text-gray-500 font-medium mb-2">{t('dashboard.recentSoldItems')}:</p>
                  <div className="space-y-2">
                    {extraStats.recentSoldItems.slice(0, 2).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          {item.image && (
                            <Image
                              src={item.image}
                              alt={item.name}
                              width={24}
                              height={24}
                              className="w-6 h-6 rounded object-cover flex-shrink-0"
                            />
                          )}
                          <span className="text-gray-700 truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <span className={`font-medium ${item.stock > 10 ? 'text-green-600' : item.stock > 0 ? 'text-yellow-600' : 'text-red-600'}`}>
                            {item.stock} {t('dashboard.left')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div 
            className="bg-white/80 rounded-2xl p-4 shadow-sm border border-gray-100"
            custom="right"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.3 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                  <Users className="w-4 h-4 text-gray-600" />
                </div>
                <p className="text-gray-900 text-lg font-semibold mb-1">{t('dashboard.activeCustomers')}</p>
                <p className="text-gray-900 text-2xl font-bold">
                  {loading ? '...' : activeCustomers.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="bg-white/80 rounded-2xl p-4 shadow-sm border border-gray-100"
            custom="left"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.4 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                  <ShoppingCart className="w-4 h-4 text-gray-600" />
                </div>
                <p className="text-gray-900 text-lg font-semibold mb-1">{t('dashboard.totalOrders')}</p>
                <p className="text-gray-900 text-2xl font-bold">
                  {loading ? '...' : totalOrders.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="bg-white/80 rounded-2xl p-4 shadow-sm border border-gray-100"
            custom="right"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.5 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center mb-3">
                  <TrendingUp className="w-4 h-4 text-gray-600" />
                </div>
                <p className="text-gray-900 text-lg font-semibold mb-1">{t('dashboard.activeOrders')}</p>
                <p className="text-gray-900 text-2xl font-bold">
                  {extraLoading ? '...' : extraStats.activeOrders.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Recent Orders Section - White Card Style */}
        <motion.div 
          className="bg-white rounded-2xl p-4 shadow-sm"
          custom="bottom"
          variants={cardVariants}
          initial={shouldAnimate ? "hidden" : false}
          animate="visible"
          transition={shouldAnimate ? { ...smoothTransition, delay: 0.6 } : { duration: 0 }}
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{t('dashboard.recentOrders')}</h3>
            <button 
              className="text-blue-600 text-sm font-medium"
              onClick={() => router.push('/orders')}
            >
              {t('dashboard.seeAll')}
            </button>
          </div>
          {extraLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="animate-pulse bg-gray-200 w-10 h-10 rounded-full"></div>
                    <div>
                      <div className="animate-pulse bg-gray-200 h-4 w-24 rounded mb-1"></div>
                      <div className="animate-pulse bg-gray-200 h-3 w-16 rounded"></div>
                    </div>
                  </div>
                  <div className="animate-pulse bg-gray-200 h-4 w-16 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {extraStats.recentOrders.slice(0, 5).map((order: any) => (
                <div key={order.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-4 h-4 text-gray-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">
                        {order.customer_name || t('dashboard.customer')}
                      </p>
                      <p className="text-gray-500 text-xs">
                        {order.product_name || t('dashboard.product')} • {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 text-sm">
                      {formatAmount(order.amount)}
                    </p>
                    <p className={`text-xs px-2 py-1 rounded-full ${
                      order.order_status === 'completed' ? 'bg-green-100 text-green-700' :
                      order.order_status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                      order.order_status === 'processing' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {order.order_status || 'pending'}
                    </p>
                  </div>
                </div>
              ))}
              {extraStats.recentOrders.length === 0 && (
                <div className="text-center py-8">
                  <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500 text-sm">{t('dashboard.noRecentOrders')}</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>
      

    </div>
    );
  };

  const MetricCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: 'up' | 'down';
    trendValue?: string;
    className?: string;
    isGradient?: boolean;
    icon?: React.ReactNode;
    chart?: React.ReactNode;
    children?: React.ReactNode;
  }> = ({ title, value, subtitle, trend, trendValue, className, isGradient = false, icon, chart, children }) => (
    <Card 
      className={cn(
        "p-6 rounded-3xl border-gray-200",
        isGradient ? "bg-gradient-to-br from-blue-500 to-blue-600 text-white" : "bg-white",
        className
      )}
    >
      <CardContent className="p-0">
        <div className={cn(
          "flex items-center",
          isGradient ? "text-white/80" : "text-gray-600"
        )}>
          {icon && <span className="mr-2">{icon}</span>}
          <h3 className="text-sm font-medium">{title}</h3>
        </div>
        <div className={cn(
          "mt-2",
          isGradient ? "text-white" : "text-gray-900"
        )}>
          <span className="text-3xl font-bold">{value}</span>
          {trend && (
            <Badge 
              className={cn(
                "ml-2 text-xs",
                trend === 'up' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
              )}
            >
              {trend === 'up' ? <TrendingUpIcon className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
              {trendValue}
            </Badge>
          )}
        </div>
        {subtitle && (
          <p className={cn(
            "mt-1 text-sm",
            isGradient ? "text-white/70" : "text-gray-500"
          )}>{subtitle}</p>
        )}
        {chart && <div className="mt-4">{chart}</div>}
        {children}
      </CardContent>
    </Card>
  );

  // Show loading state
  if (loading && extraLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    );
  }

  // Show error state
  if (error) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <p className="text-red-500 mb-4">Error loading dashboard data: {error}</p>
            <Button onClick={refresh}>Retry</Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Show mobile UI on mobile devices
  if (isMobile) {
    return (
      <HydrationGuard fallback={
        <AdminLayout>
          <div className="min-h-screen flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </AdminLayout>
      }>
        <AdminLayout>
          <div suppressHydrationWarning>
            <MobileEcommerceUI />
          </div>
          <PaymentsModal 
            isOpen={paymentsModalOpen} 
            onClose={() => setPaymentsModalOpen(false)}
            onNestedModalOpen={(open) => setHideBottomNav(open)}
          />
          {showAddItemModal && (
            <MobileAddItemView
              onClose={() => setShowAddItemModal(false)}
              onSuccess={() => {
                refresh();
                setShowAddItemModal(false);
              }}
            />
          )}
        </AdminLayout>
      </HydrationGuard>
    );
  }

  // Desktop UI (existing functionality)
  return (
    <HydrationGuard fallback={
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </AdminLayout>
    }>
      <AdminLayout>
      <div className="space-y-6 p-6 min-h-screen">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{t('dashboard.salesOverview')}</h1>
            <p className="text-gray-600">{t('dashboard.performanceDescription')}</p>
          </div>
          <div className="flex items-center space-x-4 mt-4 md:mt-0">
            <Badge variant="outline" className="bg-white">
              📅 {t('dashboard.realTimeData')}
            </Badge>
            <button 
              onClick={refresh} 
              className="text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100"
              title={t('dashboard.refreshData')}
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Top Metrics Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Two stacked cards */}
          <div className="space-y-4">
            <MetricCard
              title={t('dashboard.totalRevenue')}
              value={formatAmount(totalRevenue)}
              subtitle={t('dashboard.dataUpdated')}
              isGradient={true}
              icon={<TrendingUp className="w-4 h-4 text-white" />}
            />
            <MetricCard
              title={t('dashboard.totalCustomers')}
              value={activeCustomers.toLocaleString()}
              subtitle={t('dashboard.activeCustomers')}
              icon={<Users className="w-4 h-4 text-gray-600" />}
            />
          </div>
          
          {/* Middle Column - Orders info */}
          <MetricCard
            title={t('dashboard.totalOrders')}
            value={totalOrders.toLocaleString()}
            subtitle={t('dashboard.allTimeOrders')}
          >
            <div className="mt-4 space-y-2">
              <p className="text-sm font-medium text-gray-800 mb-2">{t('dashboard.recentPendingOrders')}</p>
              {extraStats.top3PendingOrders.length > 0 ? (
                extraStats.top3PendingOrders.map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between text-sm text-gray-700">
                    <span>Order #{order.id.substring(0, 8)}</span>
                    <span className="font-medium">{formatAmount(order.amount)}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">{t('dashboard.noPendingOrders')}</p>
              )}
            </div>
          </MetricCard>

          {/* Right Column - Products info */}
          <MetricCard
            title={t('dashboard.totalProducts')}
            value={totalProducts.toLocaleString()}
            subtitle={t('dashboard.inInventory')}
            icon={<Package className="w-4 h-4 text-gray-600" />}
          >
            {extraStats.mostPopularProduct && (
              <div className="mt-4">
                <p className="text-sm font-medium text-gray-800 mb-2">{t('dashboard.mostPopularProduct')}:</p>
                <div className="flex items-center space-x-3">
                  {extraStats.mostPopularProduct.image && (
                    <Image
                      src={extraStats.mostPopularProduct.image}
                      alt={extraStats.mostPopularProduct.name}
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                  )}
                  <div>
                    <p className="text-sm font-medium text-gray-900">{extraStats.mostPopularProduct.name}</p>
                    <p className="text-xs text-gray-500">{extraStats.mostPopularProduct.category}</p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Recent Sold Items with Stock Levels */}
            {extraStats.recentSoldItems.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-800 mb-3">{t('dashboard.recentSoldItems')}:</p>
                <div className="space-y-2">
                  {extraStats.recentSoldItems.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <div className="flex items-center space-x-2 flex-1">
                        {item.image && (
                          <Image
                            src={item.image}
                            alt={item.name}
                            width={32}
                            height={32}
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                          <p className="text-xs text-gray-500">{t('dashboard.unitsSold')}: {item.soldQuantity}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end ml-2">
                        <span className={`text-sm font-semibold ${item.stock > 10 ? 'text-green-600' : item.stock > 0 ? 'text-yellow-600' : 'text-red-600'}`}>
                          {item.stock}
                        </span>
                        <span className="text-xs text-gray-500">in stock</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </MetricCard>
        </div>

        {/* Advanced Metrics Row - Industry Standard KPIs */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Average Order Value */}
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-600">Avg Order Value</h3>
                <DollarSign className="w-4 h-4 text-green-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {totalOrders > 0 ? formatAmount(totalRevenue / totalOrders) : formatAmount(0)}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Per transaction
              </p>
            </CardContent>
          </Card>

          {/* Revenue Per Product */}
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-600">Revenue/Product</h3>
                <Package className="w-4 h-4 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {totalProducts > 0 ? formatAmount(totalRevenue / totalProducts) : formatAmount(0)}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Average per SKU
              </p>
            </CardContent>
          </Card>

          {/* Customer Lifetime Value */}
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-600">Customer LTV</h3>
                <Users className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {activeCustomers > 0 ? formatAmount(totalRevenue / activeCustomers) : formatAmount(0)}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Avg per customer
              </p>
            </CardContent>
          </Card>

          {/* Monthly Growth Rate */}
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-medium text-gray-600">MoM Growth</h3>
                <TrendingUp className="w-4 h-4 text-orange-600" />
              </div>
              <div className="text-2xl font-bold text-gray-900">
                {(() => {
                  const lastMonth = monthlyRevenue[monthlyRevenue.length - 1]?.revenue || 0;
                  const prevMonth = monthlyRevenue[monthlyRevenue.length - 2]?.revenue || 0;
                  const growth = prevMonth > 0 ? ((lastMonth - prevMonth) / prevMonth * 100) : 0;
                  return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
                })()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                vs previous month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row with Enhanced UI */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">Monthly Revenue Trend</CardTitle>
                <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  12 Months
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">Track your revenue performance over time</p>
            </CardHeader>
            <CardContent>
              <RevenueLineChart />
              {/* Quick Stats Below Chart */}
              <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-gray-100">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Best Month</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {monthlyRevenue.reduce((max, month) => month.revenue > max.revenue ? month : max, monthlyRevenue[0] || { month: 'N/A', revenue: 0 }).month}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Avg Revenue</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {formatAmount(monthlyRevenue.reduce((sum, m) => sum + m.revenue, 0) / (monthlyRevenue.length || 1))}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-1">Total Orders</p>
                  <p className="text-sm font-semibold text-gray-900">
                    {monthlyRevenue.reduce((sum, m) => sum + m.orders, 0).toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold text-gray-900">Sales by Category</CardTitle>
                <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100">
                  {categoryData.length} Categories
                </Badge>
              </div>
              <p className="text-sm text-gray-500 mt-1">Analyze sales distribution across product categories</p>
            </CardHeader>
            <CardContent>
              <SalesPieChart />
              {/* Top Categories List */}
              <div className="mt-6 pt-4 border-t border-gray-100 space-y-3">
                {categoryData.slice(0, 3).map((cat, idx) => (
                  <div key={cat.category} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={cn(
                        "w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white",
                        idx === 0 ? "bg-blue-500" : idx === 1 ? "bg-red-500" : "bg-green-500"
                      )}>
                        #{idx + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{cat.category}</p>
                        <p className="text-xs text-gray-500">{cat.sales} units sold</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">{formatAmount(cat.revenue)}</p>
                      <p className="text-xs text-gray-500">{cat.percentage.toFixed(1)}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Charts - Sales Performance with Metrics */}
        <div className="grid grid-cols-1 gap-6">
          <Card className="p-6 rounded-3xl border-gray-200 hover:shadow-lg transition-shadow duration-300">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-gray-900">Sales Performance</CardTitle>
                  <p className="text-sm text-gray-500 mt-1">Monthly sales volume and trends</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100">
                    Units Sold
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <SalesBarChart />
              {/* Performance Metrics Below Chart */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-4 border-t border-gray-100">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl">
                  <p className="text-xs text-blue-700 font-medium mb-1">Total Units Sold</p>
                  <p className="text-xl font-bold text-blue-900">
                    {monthlyRevenue.reduce((sum, m) => sum + (monthlySales.find(s => s.month === m.month)?.sales || 0), 0).toLocaleString()}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-2xl">
                  <p className="text-xs text-green-700 font-medium mb-1">Best Sales Month</p>
                  <p className="text-xl font-bold text-green-900">
                    {monthlySales.reduce((max, month) => month.sales > max.sales ? month : max, monthlySales[0] || { month: 'N/A', sales: 0 }).month}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-2xl">
                  <p className="text-xs text-orange-700 font-medium mb-1">Avg Monthly Sales</p>
                  <p className="text-xl font-bold text-orange-900">
                    {Math.round(monthlySales.reduce((sum, m) => sum + m.sales, 0) / (monthlySales.length || 1)).toLocaleString()}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-2xl">
                  <p className="text-xs text-purple-700 font-medium mb-1">Sales Growth</p>
                  <p className="text-xl font-bold text-purple-900">
                    {(() => {
                      const lastMonth = monthlySales[monthlySales.length - 1]?.sales || 0;
                      const prevMonth = monthlySales[monthlySales.length - 2]?.sales || 0;
                      const growth = prevMonth > 0 ? ((lastMonth - prevMonth) / prevMonth * 100) : 0;
                      return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
                    })()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Insights Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="p-6 rounded-3xl border-gray-200 bg-gradient-to-br from-indigo-50 to-indigo-100 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-indigo-900">Order Efficiency</h3>
                <Target className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-indigo-700">Orders per Customer</span>
                    <span className="text-sm font-bold text-indigo-900">
                      {activeCustomers > 0 ? (totalOrders / activeCustomers).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="w-full bg-indigo-200 rounded-full h-2">
                    <div 
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min((totalOrders / activeCustomers) * 10, 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-indigo-700">Products per Order</span>
                    <span className="text-sm font-bold text-indigo-900">
                      {totalOrders > 0 ? (totalProducts / totalOrders).toFixed(2) : '0.00'}
                    </span>
                  </div>
                  <div className="w-full bg-indigo-200 rounded-full h-2">
                    <div 
                      className="bg-indigo-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min((totalProducts / totalOrders) * 20, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="p-6 rounded-3xl border-gray-200 bg-gradient-to-br from-emerald-50 to-emerald-100 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-emerald-900">Revenue Distribution</h3>
                <DollarSign className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-emerald-700">Top Category Share</span>
                    <span className="text-sm font-bold text-emerald-900">
                      {categoryData[0]?.percentage.toFixed(1) || '0'}%
                    </span>
                  </div>
                  <div className="w-full bg-emerald-200 rounded-full h-2">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${categoryData[0]?.percentage || 0}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-emerald-700">Category Diversity</span>
                    <span className="text-sm font-bold text-emerald-900">
                      {categoryData.length} Active
                    </span>
                  </div>
                  <div className="w-full bg-emerald-200 rounded-full h-2">
                    <div 
                      className="bg-emerald-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${Math.min(categoryData.length * 10, 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="p-6 rounded-3xl border-gray-200 bg-gradient-to-br from-amber-50 to-amber-100 hover:shadow-lg transition-shadow duration-300">
            <CardContent className="p-0">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-amber-900">Business Health</h3>
                <TrendingUpIcon className="w-5 h-5 text-amber-600" />
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-amber-700">Revenue Consistency</span>
                    <span className="text-sm font-bold text-amber-900">
                      {(() => {
                        const revenues = monthlyRevenue.map(m => m.revenue);
                        const avg = revenues.reduce((a, b) => a + b, 0) / revenues.length;
                        const variance = revenues.reduce((sum, rev) => sum + Math.pow(rev - avg, 2), 0) / revenues.length;
                        const stdDev = Math.sqrt(variance);
                        const consistency = avg > 0 ? Math.max(0, 100 - (stdDev / avg * 100)) : 0;
                        return `${consistency.toFixed(0)}%`;
                      })()}
                    </span>
                  </div>
                  <div className="w-full bg-amber-200 rounded-full h-2">
                    <div 
                      className="bg-amber-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${(() => {
                        const revenues = monthlyRevenue.map(m => m.revenue);
                        const avg = revenues.reduce((a, b) => a + b, 0) / revenues.length;
                        const variance = revenues.reduce((sum, rev) => sum + Math.pow(rev - avg, 2), 0) / revenues.length;
                        const stdDev = Math.sqrt(variance);
                        return avg > 0 ? Math.max(0, 100 - (stdDev / avg * 100)) : 0;
                      })()}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs text-amber-700">Growth Momentum</span>
                    <span className="text-sm font-bold text-amber-900">
                      {(() => {
                        const recentMonths = monthlyRevenue.slice(-3);
                        const growthTrend = recentMonths.filter((m, i) => i > 0 && m.revenue > recentMonths[i - 1].revenue).length;
                        return growthTrend === 2 ? 'Strong' : growthTrend === 1 ? 'Moderate' : 'Building';
                      })()}
                    </span>
                  </div>
                  <div className="w-full bg-amber-200 rounded-full h-2">
                    <div 
                      className="bg-amber-600 h-2 rounded-full transition-all duration-500" 
                      style={{ width: `${(() => {
                        const recentMonths = monthlyRevenue.slice(-3);
                        const growthTrend = recentMonths.filter((m, i) => i > 0 && m.revenue > recentMonths[i - 1].revenue).length;
                        return growthTrend === 2 ? 100 : growthTrend === 1 ? 66 : 33;
                      })()}%` }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Notification Test Panel */}
        <div className="px-4 mb-6">
          <NotificationTestPanel />
        </div>
      </div>
      </AdminLayout>
    </HydrationGuard>
  );
};

export default DashboardClient; 