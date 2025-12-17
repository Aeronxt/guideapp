'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import styled from 'styled-components';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { useTheme, THEME_OPTIONS, ThemeOption } from '@/contexts/ThemeContext';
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
  ChevronDown,
  Target,
  Eye,
  FileText,
  CreditCard,
  Settings,
  User,
  Home,
  Wrench,
  ScanLine,
  Globe,
  QrCode,
  Languages,
  Loader2,
  Check,
  Palette,
  Smartphone,
  Lightbulb,
  ArrowLeft,
  Moon,
  Undo2,
  Monitor,
  Sun,
  HelpCircle,
  Search,
  MessageCircle,
  Send,
  Paperclip
} from 'lucide-react';
import { DynamicChartWithRefresh } from '@/app/components/DynamicComponentWithRefresh';
import { HydrationGuard } from '@/app/components/HydrationGuard';
import { PaymentsModal } from '@/app/components/payments/PaymentsModal';
import { MobileAddItemView } from '@/app/components/items/MobileAddItemView';
import { ProductAddedSuccessModal } from '@/app/components/items/ProductAddedSuccessModal';
import { NotificationTestPanel } from '@/app/components/notifications/NotificationTestPanel';
import Image from 'next/image';
import { Capacitor } from '@capacitor/core';
import CircularQRCode from '@/app/components/spenspoints/CircularQRCode';
import { CapacitorBarcodeScanner, CapacitorBarcodeScannerTypeHint, CapacitorBarcodeScannerCameraDirection, CapacitorBarcodeScannerScanOrientation } from '@capacitor/barcode-scanner';

// Hamburger Menu Component
const HamburgerMenu = styled.div`
  .hamburger {
    cursor: pointer;
    display: inline-block;
  }

  .hamburger input {
    display: none !important;
  }

  .hamburger svg {
    /* The size of the SVG defines the overall size */
    height: 1.5rem !important;
    width: 1.5rem !important;
    display: block !important;
    /* Define the transition for transforming the SVG */
    transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1) !important;
    transform-origin: center !important;
  }

  .line {
    fill: none !important;
    stroke: white !important;
    stroke-linecap: round !important;
    stroke-linejoin: round !important;
    stroke-width: 3 !important;
    /* Define the transition for transforming the Stroke */
    transition: stroke-dasharray 600ms cubic-bezier(0.4, 0, 0.2, 1) !important,
                stroke-dashoffset 600ms cubic-bezier(0.4, 0, 0.2, 1) !important;
  }

  .line-top-bottom {
    stroke-dasharray: 12 63 !important;
    stroke-dashoffset: 0 !important;
  }

  .hamburger input:checked + svg {
    transform: rotate(-45deg) !important;
  }

  .hamburger input:checked + svg .line-top-bottom {
    stroke-dasharray: 20 300 !important;
    stroke-dashoffset: -32.42 !important;
  }
`;

// Video Background Component for theme videos
const VideoBackground: React.FC<{ videoPath: string; theme: string }> = ({ videoPath, theme }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    if (!videoRef.current) return;
    
    const video = videoRef.current;
    
    // Force play and prevent pausing
    const handlePause = () => {
      if (video.paused) {
        video.play().catch(() => {
          // Ignore play errors
        });
      }
    };
    
    const handleEnded = () => {
      video.currentTime = 0;
      video.play().catch(() => {});
    };
    
    // Ensure video is playing
    video.play().catch(() => {});
    
    // Add event listeners
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('loadedmetadata', () => {
      video.loop = true;
      video.play().catch(() => {});
    });
    
    // Periodically check and resume if paused
    const checkInterval = setInterval(() => {
      if (video.paused) {
        video.play().catch(() => {});
      }
    }, 1000);
    
    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      clearInterval(checkInterval);
    };
  }, [theme]);

  return (
    <video
      ref={videoRef}
      key={theme}
      autoPlay
      loop
      muted
      playsInline
      controls={false}
      data-background-theme
      disablePictureInPicture
      disableRemotePlayback
      className="fixed inset-0 w-full h-full object-cover z-0"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        objectFit: 'cover',
        zIndex: 0,
        pointerEvents: 'none',
        transform: isMobile ? 'scale(1.1)' : 'scale(1)',
        transformOrigin: 'center center',
      }}
      onPause={(e) => {
        e.preventDefault();
        const video = e.currentTarget;
        if (video.paused) {
          video.play().catch(() => {});
        }
      }}
      onEnded={(e) => {
        const video = e.currentTarget;
        video.currentTime = 0;
        video.play().catch(() => {});
      }}
    >
      <source src={videoPath} type="video/mp4" />
    </video>
  );
};

interface SpensPointsData {
  id: string;
  brand_id: string;
  user_id: string;
  brand_name: string;
  user_name: string;
  total_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  tier_level: 'Blue' | 'Silver' | 'Gold' | 'Diamond';
  points_available: number;
  created_at: string;
  updated_at: string;
}

// Dynamic imports for heavy chart components with auto-refresh
const SalesBarChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/SalesBarChart'));
const SalesPieChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/SalesPieChart'));
const RevenueLineChart = DynamicChartWithRefresh(() => import('@/app/components/dashboard/RevenueLineChart'));

// Memoized FAQ Item Component to prevent unnecessary rerenders
interface FAQItemProps {
  id: string;
  question: string;
  description: string;
  answer: React.ReactNode;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  delay: number;
}

const FAQItem = React.memo(({ id, question, description, answer, isExpanded, onToggle, delay }: FAQItemProps) => {
  const handleClick = React.useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onToggle(id);
  }, [id, onToggle]);
  
  return (
    <div className="border-b border-gray-100 dark:border-gray-700 last:border-b-0">
      <button 
        onClick={handleClick}
        className="w-full flex items-center justify-between px-4 py-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
      >
        <div className="flex flex-col text-left flex-1">
          <span className="text-base font-semibold text-gray-900 dark:text-white">{question}</span>
          <span className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</span>
        </div>
        <motion.div
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ duration: 0.15 }}
        >
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0 ml-4" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0 ml-4" />
          )}
        </motion.div>
      </button>
      {isExpanded && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="overflow-hidden"
        >
          <div className="px-4 pb-4 text-sm text-gray-600 dark:text-gray-300 space-y-2">
            {answer}
          </div>
        </motion.div>
      )}
    </div>
  );
});

FAQItem.displayName = 'FAQItem';

const DashboardClient = () => {
  const { user, profile, brand, updateProfile, refreshUserData, planType: authPlanType } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { setHideBottomNav } = useBottomNav();
  const { toast } = useToast();
  const { theme, mode, setTheme, setMode, getThemeVideoPath } = useTheme();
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
  } = useDashboardData(0); // Disable auto-refresh (0 = no interval)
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
  const isAndroid = Capacitor.getPlatform() === 'android';
  const headerOffsetStyle = isAndroid && isMobile ? { paddingTop: '20%' } : {};
  const [paymentsModalOpen, setPaymentsModalOpen] = useState(false);
  const [showMenuDropdown, setShowMenuDropdown] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showProductAddedSuccess, setShowProductAddedSuccess] = useState(false);
  const [addedProductName, setAddedProductName] = useState<string>('');
  const [spensPointsData, setSpensPointsData] = useState<SpensPointsData | null>(null);
  const [showCardModal, setShowCardModal] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [loadingSpensPoints, setLoadingSpensPoints] = useState(true);
  const [showLanguageSelection, setShowLanguageSelection] = useState(false);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showThemePreview, setShowThemePreview] = useState(false);
  const [showThemeSelection, setShowThemeSelection] = useState(false);
  const [showInterfaceSelection, setShowInterfaceSelection] = useState(false);
  const [showHelpSupport, setShowHelpSupport] = useState(false);
  const [helpSearchQuery, setHelpSearchQuery] = useState('');
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(null);
  const [showChatHelp, setShowChatHelp] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{id: string; text: string; sender: 'user' | 'support' | 'system'; timestamp: Date}>>([]);
  const [hasAssistantReplied, setHasAssistantReplied] = useState(false);
  type RevenueViewType = 'total' | 'today' | 'thisWeek' | 'thisMonth' | 'lastQuarter' | 'last6Months' | 'lastYear';
  const revenueViewTypes: RevenueViewType[] = ['today', 'total', 'thisWeek', 'thisMonth', 'lastQuarter', 'last6Months', 'lastYear'];
  
  const [revenueViewType, setRevenueViewType] = useState<RevenueViewType>('today');
  const [filteredRevenue, setFilteredRevenue] = useState<number>(0);
  const [loadingFilteredRevenue, setLoadingFilteredRevenue] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Calculate date range for each view type
  const getDateRange = useCallback((viewType: RevenueViewType): { start: Date; end: Date } | null => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    
    const start = new Date(now);
    
    switch (viewType) {
      case 'total':
        return null; // No date filter for total
      case 'today':
        start.setHours(0, 0, 0, 0);
        return { start, end };
      case 'thisWeek':
        // Start of week (Monday)
        const dayOfWeek = start.getDay();
        const diff = start.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        start.setDate(diff);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      case 'thisMonth':
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      case 'lastQuarter':
        // Calculate previous quarter
        const currentMonth = start.getMonth();
        const currentQuarter = Math.floor(currentMonth / 3);
        // Previous quarter: if current is Q1 (0), previous is Q4 of last year
        let prevQuarterMonth: number;
        let prevQuarterYear = start.getFullYear();
        
        if (currentQuarter === 0) {
          // Previous quarter is Q4 of last year
          prevQuarterMonth = 9; // October (Q4 starts in October, index 9)
          prevQuarterYear = start.getFullYear() - 1;
        } else {
          // Previous quarter is in the same year
          prevQuarterMonth = (currentQuarter - 1) * 3; // Q1=0, Q2=3, Q3=6, Q4=9
        }
        
        start.setFullYear(prevQuarterYear);
        start.setMonth(prevQuarterMonth);
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
        
        // End of previous quarter
        const quarterEnd = new Date(start);
        quarterEnd.setMonth(quarterEnd.getMonth() + 3);
        quarterEnd.setDate(0); // Last day of the quarter
        quarterEnd.setHours(23, 59, 59, 999);
        return { start, end: quarterEnd };
      case 'last6Months':
        // Last 6 months from now (rolling)
        start.setMonth(start.getMonth() - 6);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      case 'lastYear':
        // Last 12 months from now (rolling)
        start.setFullYear(start.getFullYear() - 1);
        start.setHours(0, 0, 0, 0);
        return { start, end };
      default:
        return null;
    }
  }, []);

  // Fetch revenue for a specific time period
  const fetchFilteredRevenue = useCallback(async (viewType: RevenueViewType) => {
    if (!profile?.brand_id) return;
    
    // For total, use the existing totalRevenue
    if (viewType === 'total') {
      setFilteredRevenue(totalRevenue);
      return;
    }
    
    try {
      setLoadingFilteredRevenue(true);
      const dateRange = getDateRange(viewType);
      
      if (!dateRange) {
        setFilteredRevenue(0);
        return;
      }

      // Fetch orders and property bookings in parallel
      const [ordersResponse, propertyBookingsResponse] = await Promise.all([
        supabase
          .from('orders')
          .select('amount')
          .eq('brand_id', profile.brand_id)
          .gte('created_at', dateRange.start.toISOString())
          .lte('created_at', dateRange.end.toISOString()),
        supabase
          .from('property_bookings')
          .select('ratepaid, subtotal_nightly, payment_status, status, created_at')
          .eq('brand_id', profile.brand_id)
          .gte('created_at', dateRange.start.toISOString())
          .lte('created_at', dateRange.end.toISOString())
      ]);

      if (ordersResponse.error) throw ordersResponse.error;
      if (propertyBookingsResponse.error) throw propertyBookingsResponse.error;

      // Calculate revenue from orders
      const ordersRevenue = ordersResponse.data?.reduce((sum, order) => sum + (order.amount || 0), 0) || 0;
      
      // Calculate revenue from property bookings
      // Include: paid bookings, confirmed bookings, pending bookings (some people pay at property)
      const propertyBookingsRevenue = propertyBookingsResponse.data
        ?.filter(booking => {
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
        }, 0) || 0;

      // Combine orders and property bookings revenue
      const totalFilteredRevenue = ordersRevenue + propertyBookingsRevenue;
      setFilteredRevenue(totalFilteredRevenue);
    } catch (error) {
      console.error(`Error fetching revenue for ${viewType}:`, error);
      setFilteredRevenue(0);
    } finally {
      setLoadingFilteredRevenue(false);
    }
  }, [profile?.brand_id, getDateRange, totalRevenue]);

  // Fetch revenue when view type changes
  useEffect(() => {
    fetchFilteredRevenue(revenueViewType);
  }, [revenueViewType, fetchFilteredRevenue]);

  // Swipe gesture handlers
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    // Don't start swipe detection if touch starts on the button
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('[aria-label="Switch revenue period"]')) {
      return;
    }
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    // Don't track swipe if touch started on button
    if (!touchStart) return;
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = (e?: React.TouchEvent) => {
    // Don't process swipe if touch ended on button
    if (e) {
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('[aria-label="Switch revenue period"]')) {
        setTouchStart(null);
        setTouchEnd(null);
        return;
      }
    }
    
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe || isRightSwipe) {
      const currentIndex = revenueViewTypes.indexOf(revenueViewType);
      let nextIndex: number;
      
      if (isLeftSwipe) {
        // Swipe left: move to next period
        nextIndex = (currentIndex + 1) % revenueViewTypes.length;
      } else {
        // Swipe right: move to previous period
        nextIndex = (currentIndex - 1 + revenueViewTypes.length) % revenueViewTypes.length;
      }
      
      setRevenueViewType(revenueViewTypes[nextIndex]);
    }
    
    // Reset touch state
    setTouchStart(null);
    setTouchEnd(null);
  };

  const toggleRevenueView = (e?: React.MouseEvent | React.TouchEvent) => {
    // Prevent event from bubbling to touch handlers
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const currentIndex = revenueViewTypes.indexOf(revenueViewType);
    const nextIndex = (currentIndex + 1) % revenueViewTypes.length;
    setRevenueViewType(revenueViewTypes[nextIndex]);
  };

  // Get display label for current view type
  const getRevenueLabel = (viewType: RevenueViewType): string => {
    const labels: Record<RevenueViewType, string> = {
      total: t('dashboard.revenue') || 'Revenue',
      today: t('dashboard.revenueToday') || 'Revenue Today',
      thisWeek: t('dashboard.revenueThisWeek') || 'Revenue This Week',
      thisMonth: t('dashboard.revenueThisMonth') || 'Revenue This Month',
      lastQuarter: t('dashboard.revenueLastQuarter') || 'Revenue Last Quarter',
      last6Months: t('dashboard.revenueLast6Months') || 'Revenue Last 6 Months',
      lastYear: t('dashboard.revenueLastYear') || 'Revenue Last Year',
    };
    return labels[viewType];
  };

  // Get current revenue value
  const getCurrentRevenue = (): number => {
    if (revenueViewType === 'total') {
      return totalRevenue;
    }
    // For 'today' and other filtered views, use filteredRevenue
    return filteredRevenue;
  };


  // Load previous chat messages when chat is opened
  useEffect(() => {
    const loadPreviousMessages = async () => {
      if (!showChatHelp || !user || !profile?.brand_id) {
        return;
      }

      try {
        // Calculate 48 hours ago timestamp
        const fortyEightHoursAgo = new Date();
        fortyEightHoursAgo.setHours(fortyEightHoursAgo.getHours() - 48);

        console.log('📥 [Help Support Chat] Loading previous messages from database...');
        console.log('📥 [Help Support Chat] SQL Query: SELECT * FROM realtime_messaging WHERE brand_id = $1 AND user_id = $2 AND created_at >= $3 ORDER BY created_at ASC');
        console.log('📥 [Help Support Chat] Query Parameters:', {
          brand_id: String(profile.brand_id),
          user_id: String(user.id),
          created_at: fortyEightHoursAgo.toISOString()
        });

        const { data: previousMessages, error } = await supabase
          .from('realtime_messaging')
          .select('*')
          .eq('brand_id', String(profile.brand_id))
          .eq('user_id', String(user.id))
          .gte('created_at', fortyEightHoursAgo.toISOString())
          .order('created_at', { ascending: true });

        if (error) {
          console.error('❌ [Help Support Chat] Error loading previous messages:', error);
          // Still show empty chat if there's an error
          setChatMessages([]);
          setHasAssistantReplied(false);
          setChatInput('');
          return;
        }

        if (previousMessages && previousMessages.length > 0) {
          console.log(`✅ [Help Support Chat] Loaded ${previousMessages.length} previous messages`);
          
          // Convert database messages to chat message format
          const loadedMessages: Array<{id: string; text: string; sender: 'user' | 'support' | 'system'; timestamp: Date}> = [];
          
          previousMessages.forEach((msg) => {
            // Add user message if it exists
            if (msg.message_text_from_user) {
              loadedMessages.push({
                id: msg.id + '_user',
                text: msg.message_text_from_user,
                sender: 'user',
                timestamp: new Date(msg.created_at)
              });
            }

            // Add agent message if it exists
            if (msg.message_text_from_agent) {
              loadedMessages.push({
                id: msg.id + '_agent',
                text: msg.message_text_from_agent,
                sender: 'support',
                timestamp: new Date(msg.updated_at || msg.created_at)
              });
            }
          });

          // Sort messages by timestamp to ensure chronological order
          loadedMessages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

          setChatMessages(loadedMessages);
          
          // Set hasAssistantReplied to true if there are any agent messages
          const hasAgentMessages = previousMessages.some(msg => msg.message_text_from_agent);
          setHasAssistantReplied(hasAgentMessages);
          
          console.log(`✅ [Help Support Chat] Loaded ${loadedMessages.length} chat messages into UI`);
        } else {
          console.log('ℹ️ [Help Support Chat] No previous messages found within 48 hours');
          setChatMessages([]);
          setHasAssistantReplied(false);
        }
        
        setChatInput('');
      } catch (error) {
        console.error('❌ [Help Support Chat] Exception loading previous messages:', error);
        // Show empty chat on error
        setChatMessages([]);
        setHasAssistantReplied(false);
        setChatInput('');
      }
    };

    if (showChatHelp) {
      loadPreviousMessages();
    }
  }, [showChatHelp, user, profile?.brand_id]);
  const [chatInput, setChatInput] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  // Persistent ref to track if initial animation has played - survives re-renders
  const hasAnimatedRef = useRef(false);
  // Track if card modal was just opened (to prevent initial animation replay on flip)
  const cardModalJustOpenedRef = useRef(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const [portalMounted, setPortalMounted] = useState(false);
  
  // Mount portal on client side
  useEffect(() => {
    setPortalMounted(true);
  }, []);

  // Apply dark mode class to HTML element
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const htmlElement = document.documentElement;
      if (mode === 'dark') {
        htmlElement.classList.add('dark');
      } else {
        htmlElement.classList.remove('dark');
      }
    }
  }, [mode]);

  // Check for help query parameter and open help modal
  useEffect(() => {
    if (searchParams?.get('help') === 'true') {
      setShowHelpSupport(true);
      // Remove the query parameter from URL
      router.replace('/dashboard', { scroll: false });
    }
  }, [searchParams, router]);
  
  // Hide bottom nav when modals are open using context
  useEffect(() => {
    if (showAddItemModal || showCardModal || showMenuDropdown || showLanguageSelection || showAppearanceModal || showThemePreview || showThemeSelection || showInterfaceSelection || showHelpSupport || showChatHelp || showProductAddedSuccess) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
  }, [showAddItemModal, showCardModal, showMenuDropdown, showLanguageSelection, showAppearanceModal, showThemePreview, showThemeSelection, showInterfaceSelection, showHelpSupport, showChatHelp, showProductAddedSuccess, setHideBottomNav]);

  // Prevent body scroll when chat modal is open
  useEffect(() => {
    if (showChatHelp) {
      // Save the current overflow style
      const originalOverflow = document.body.style.overflow;
      const originalPosition = document.body.style.position;
      const originalTop = document.body.style.top;
      const originalWidth = document.body.style.width;
      
      // Get current scroll position
      const scrollY = window.scrollY;
      
      // Disable scrolling
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      
      return () => {
        // Restore original styles
        document.body.style.overflow = originalOverflow;
        document.body.style.position = originalPosition;
        document.body.style.top = originalTop;
        document.body.style.width = originalWidth;
        
        // Restore scroll position
        window.scrollTo(0, scrollY);
      };
    }
  }, [showChatHelp]);

  // Handle language change - ported from profile page
  const handleLanguageChange = async (language: string) => {
    setSavingLanguage(true);
    try {
      const { error } = await updateProfile({
        language: language,
      });

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: t('common.success'),
          description: t('profile.languageChanged', { language: language === 'english' ? 'English' : 'বাংলা' }),
        });
        setShowLanguageSelection(false);
        // Refresh user data to get updated profile
        await refreshUserData();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update language",
        variant: "destructive",
      });
    } finally {
      setSavingLanguage(false);
    }
  };

  // Handle chat input change
  const handleChatInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setChatInput(value);
  }, []);

  // Handle sending chat message
  const handleSendMessage = useCallback(async () => {
    if (!chatInput.trim()) return;

    // Ensure we have user and brand from auth context
    if (!user || !profile?.brand_id) {
      console.error('User or brand not available. User:', user, 'Profile:', profile, 'Brand ID:', profile?.brand_id);
      toast({
        title: "Error",
        description: "Unable to send message. Please refresh the page and try again.",
        variant: "destructive",
      });
      return;
    }

    // Play send sound
    const audio = new Audio('/happy-pop-1-185286.mp3');
    audio.play().catch((error) => {
      // Handle audio play errors silently (e.g., user hasn't interacted with page yet)
      console.log('Audio play failed:', error);
    });

    // Add user message to local state
    const userMessage = {
      id: Date.now().toString(),
      text: chatInput.trim(),
      sender: 'user' as const,
      timestamp: new Date(),
    };

    setChatMessages((prev) => [...prev, userMessage]);
    const messageText = chatInput.trim();
    setChatInput('');

    // Insert user message into database
    let insertedRowId: string | null = null;
    try {
      const messageData = {
        brand_id: String(profile.brand_id),
        user_id: String(user.id),
        message_text_from_user: messageText,
        message_text_from_agent: null
      };

      console.log('📤 [Help Support Chat] Inserting message to database with data:', messageData);
      console.log('📤 [Help Support Chat] SQL Query: INSERT INTO realtime_messaging (brand_id, user_id, message_text_from_user, message_text_from_agent) VALUES ($1, $2, $3, $4)');
      console.log('📤 [Help Support Chat] Query Parameters:', {
        brand_id: messageData.brand_id,
        user_id: messageData.user_id,
        message_text_from_user: messageData.message_text_from_user,
        message_text_from_agent: messageData.message_text_from_agent
      });

      const { data: insertedData, error: insertError } = await supabase
        .from('realtime_messaging')
        .insert([messageData])
        .select('id')
        .single();

      if (insertError) {
        console.error('❌ [Help Support Chat] Error inserting user message:', insertError);
        console.error('❌ [Help Support Chat] Error details:', {
          code: insertError.code,
          message: insertError.message,
          details: insertError.details,
          hint: insertError.hint
        });
        console.error('❌ [Help Support Chat] Insert data attempted:', messageData);
        toast({
          title: "Error",
          description: "Failed to save message. Please try again.",
          variant: "destructive",
        });
      } else {
        insertedRowId = insertedData?.id || null;
        console.log('✅ [Help Support Chat] User message saved to database. Row ID:', insertedRowId);
      }
    } catch (error) {
      console.error('❌ [Help Support Chat] Exception saving user message to database:', error);
      if (error instanceof Error) {
        console.error('❌ [Help Support Chat] Error message:', error.message);
        console.error('❌ [Help Support Chat] Error stack:', error.stack);
      }
      toast({
        title: "Error",
        description: "Failed to save message. Please try again.",
        variant: "destructive",
      });
    }

    // Only reply if this is the first message - subsequent messages get no reply
    if (!hasAssistantReplied) {
      setHasAssistantReplied(true);
      
      // Simulate support response after a short delay
      setTimeout(async () => {
        const supportMessageText = "Thank you for your message! Our support team will get back to you shortly. How can we assist you today?";
        const supportMessage = {
          id: (Date.now() + 1).toString(),
          text: supportMessageText,
          sender: 'support' as const,
          timestamp: new Date(),
        };
        setChatMessages((prev) => [...prev, supportMessage]);
        
        // Update database with agent response using the row id
        if (insertedRowId) {
          try {
            console.log('📤 [Help Support Chat] Updating database with agent response. Row ID:', insertedRowId);
            console.log('📤 [Help Support Chat] SQL Query: UPDATE realtime_messaging SET message_text_from_agent = $1, updated_at = $2 WHERE id = $3');
            console.log('📤 [Help Support Chat] Query Parameters:', {
              message_text_from_agent: supportMessageText,
              id: insertedRowId
            });

            const { error: updateError } = await supabase
              .from('realtime_messaging')
              .update({
                message_text_from_agent: supportMessageText
              })
              .eq('id', insertedRowId);

            if (updateError) {
              console.error('❌ [Help Support Chat] Error updating agent message:', updateError);
            } else {
              console.log('✅ [Help Support Chat] Agent message saved to database. Row ID:', insertedRowId);
            }
          } catch (error) {
            console.error('❌ [Help Support Chat] Error saving agent message to database:', error);
          }
        } else {
          console.warn('⚠️ [Help Support Chat] No row ID available to update agent message');
        }
        
        // Play receive sound for assistant message
        const receiveAudio = new Audio('/happy-message-ping-351298.mp3');
        receiveAudio.play().catch((error) => {
          console.log('Receive audio play failed:', error);
        });
        
        // Show "Connecting to a Spensit Agent" message after assistant reply
        setTimeout(() => {
          const connectingMessage = {
            id: (Date.now() + 2).toString(),
            text: "Connecting to a Spensit Agent",
            sender: 'system' as const,
            timestamp: new Date(),
          };
          setChatMessages((prev) => [...prev, connectingMessage]);
          
          // Show high volume message after a few seconds
          setTimeout(() => {
            const volumeMessage = {
              id: (Date.now() + 3).toString(),
              text: "We are currently experiencing a high volume of messages. We thank you for your patience.",
              sender: 'system' as const,
              timestamp: new Date(),
            };
            setChatMessages((prev) => [...prev, volumeMessage]);
          }, 3000);
        }, 500);
      }, 1000);
    }
    // If hasAssistantReplied is true, no reply is sent - user messages are added but no assistant/system messages
  }, [chatInput, hasAssistantReplied, user, profile?.brand_id, toast]);

  // Auto-scroll to bottom when new messages are added (only when not typing)
  useEffect(() => {
    // Only scroll if user is not actively typing (input is not focused)
    const isInputFocused = document.activeElement === chatInputRef.current;
    
    if (chatMessagesEndRef.current && !isInputFocused) {
      // Use a small delay to ensure DOM is updated and avoid interfering with typing
      const timeoutId = setTimeout(() => {
        if (chatMessagesEndRef.current && document.activeElement !== chatInputRef.current) {
          chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [chatMessages]);

  // Fetch SpensPoints data
  useEffect(() => {
    const fetchSpensPoints = async () => {
      if (!user?.id || !brand?.id) {
        setLoadingSpensPoints(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('spenspoints')
          .select('*')
          .eq('user_id', user.id)
          .eq('brand_id', brand.id)
          .single();

        if (error) {
          if (error.code === 'PGRST116') {
            // No record found - user hasn't joined yet
            setSpensPointsData(null);
          } else {
            console.error('Error fetching SpensPoints:', error);
          }
        } else if (data) {
          setSpensPointsData(data as SpensPointsData);
        }
      } catch (error) {
        console.error('Error fetching SpensPoints:', error);
      } finally {
        setLoadingSpensPoints(false);
      }
    };

    fetchSpensPoints();
  }, [user?.id, brand?.id]);


  const fetchExtraData = useCallback(async () => {
    try {
      setExtraLoading(true);
      
      // Only fetch if user and profile are available
      if (!user || !profile?.brand_id) {
        return;
      }
      
      // Fetch orders plus all inventory tables in parallel so we can resolve products across clothes, electronics, and other items
      const [
        { data: orders, error: ordersError },
        { data: clothesData, error: clothesError },
        { data: productsData, error: productsError },
        { data: otherItemsData, error: otherItemsError }
      ] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', profile.brand_id),
        supabase
          .from('products')
          .select('*')
          .eq('brand_id', profile.brand_id),
        supabase
          .from('otheritems' as any)
          .select('*')
          .eq('brand_id', profile.brand_id)
      ]);

      if (ordersError) {
        console.warn('Error fetching orders:', ordersError);
        return; // Don't throw, just return gracefully
      }
      if (clothesError) console.warn('Error fetching clothes for dashboard extras:', clothesError);
      if (productsError) console.warn('Error fetching products for dashboard extras:', productsError);
      if (otherItemsError) console.warn('Error fetching other items for dashboard extras:', otherItemsError);

      const clothes = clothesData || [];
      const products = productsData || [];
      const otherItems = otherItemsData || [];

      // Helper to calculate stock for clothes based on color/size map
      const calculateClothingStock = (stockByColorSize: any) => {
        if (!stockByColorSize) return 0;
        let total = 0;
        try {
          Object.values(stockByColorSize).forEach((colorStock) => {
            if (typeof colorStock === 'object' && colorStock !== null) {
              Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                total += Number(stock) || 0;
              });
            }
          });
        } catch (error) {
          console.error('Error calculating stock for clothes item', error);
        }
        return total;
      };

      // Fetch variant stock for electronics products
      let productVariantStock: Record<string, number> = {};
      if (products.length > 0) {
        const productIds = products.map((p: any) => p.id);
        const { data: variantsData, error: variantsError } = await supabase
          .from('product_variants' as any)
          .select('product_id, stock_qty')
          .in('product_id', productIds);

        if (variantsError) {
          console.warn('Error fetching product variant stock:', variantsError);
        } else if (variantsData) {
          productVariantStock = (variantsData as any[]).reduce<Record<string, number>>((acc, variant: any) => {
            const productId = variant.product_id;
            acc[productId] = (acc[productId] || 0) + (Number(variant.stock_qty) || 0);
            return acc;
          }, {});
        }
      }

      // Fetch variant stock for other items
      let otherItemStock: Record<string, number> = {};
      if (otherItems.length > 0) {
        const otherItemIds = otherItems.map((item: any) => item.id);
        const { data: variationsData, error: variationsError } = await supabase
          .from('product_variations' as any)
          .select('product_id, stock_quantity')
          .eq('product_type', 'otheritems')
          .in('product_id', otherItemIds);

        if (variationsError) {
          console.warn('Error fetching other item stock:', variationsError);
        } else if (variationsData) {
          otherItemStock = (variationsData as any[]).reduce<Record<string, number>>((acc, variation: any) => {
            const productId = variation.product_id;
            acc[productId] = (acc[productId] || 0) + (Number(variation.stock_quantity) || 0);
            return acc;
          }, {});
        }
      }

      // Build unified product lookup so recent orders and popular products can resolve across all tables
      type UnifiedProductInfo = {
        id: string;
        type: 'clothes' | 'electronics' | 'other';
        name: string;
        category: string | null;
        image: string | null;
        sku: string | null;
        stock: number;
      };

      const productLookupBySku = new Map<string, UnifiedProductInfo>();
      const productLookupByName = new Map<string, UnifiedProductInfo>();

      const registerProduct = (info: UnifiedProductInfo) => {
        if (info.sku) {
          productLookupBySku.set(info.sku, info);
        }
        if (info.name) {
          productLookupByName.set(info.name.toLowerCase(), info);
        }
      };

      clothes.forEach((item: any) => {
        const stock = calculateClothingStock(item.stock_by_color_size);
        registerProduct({
          id: item.id,
          type: 'clothes',
          name: item.name,
          category: item.category || null,
          image: item.image_url || null,
          sku: item.sku || null,
          stock
        });
      });

      products.forEach((item: any) => {
        const productImages = item.product_images;
        const image =
          Array.isArray(productImages) && productImages.length > 0
            ? productImages[0]
            : (productImages as any)?.[0] || null;

        registerProduct({
          id: item.id,
          type: 'electronics',
          name: item.product_name || item.name,
          category: item.product_category || item.electronics_type || null,
          image,
          sku: item.sku || null,
          stock: productVariantStock[item.id] || 0
        });
      });

      otherItems.forEach((item: any) => {
        const images = item.images;
        const image = Array.isArray(images) && images.length > 0 ? images[0] : null;

        registerProduct({
          id: item.id,
          type: 'other',
          name: item.name,
          category: item.category || null,
          image,
          sku: item.sku || null,
          stock: otherItemStock[item.id] || 0
        });
      });

      const findProduct = (sku?: string | null, name?: string | null): UnifiedProductInfo | null => {
        if (sku && productLookupBySku.has(sku)) {
          return productLookupBySku.get(sku) || null;
        }
        if (name) {
          return productLookupByName.get(name.toLowerCase()) || null;
        }
        return null;
      };

      // Calculate additional statistics not covered by dashboard hook
      const pendingOrders = orders?.filter(order => order.order_status === 'pending') || [];
      const activeOrders = orders?.filter(order => order.order_status !== 'shipped' && order.order_status !== 'completed') || [];
      const top3PendingOrders = pendingOrders.slice(0, 3);
      const recentOrders = orders?.slice(0, 5) || [];

      // Calculate most popular product
      const productSales: { [key: string]: { quantity: number; sku: string | null } } = {};
      orders?.forEach(order => {
        const productName = order.product_name;
        const productSku = order.product_sku || null;
        const key = productSku || productName;
        if (!key) return;
        const quantity = order.quantity || 1;
        if (!productSales[key]) {
          productSales[key] = { quantity: 0, sku: productSku };
        }
        productSales[key].quantity += quantity;
      });

      let mostPopularProductKey: string | null = null;
      let maxSales = 0;
      for (const key in productSales) {
        if (productSales[key].quantity > maxSales) {
          maxSales = productSales[key].quantity;
          mostPopularProductKey = key;
        }
      }

      let mostPopularProductData = null;
      if (mostPopularProductKey) {
        const salesMeta = productSales[mostPopularProductKey];
        const productInfo = findProduct(salesMeta.sku, mostPopularProductKey);
        if (productInfo) {
          mostPopularProductData = {
            name: productInfo.name,
            category: productInfo.category,
            image_url: productInfo.image
          };
        }
      }

      // Fetch recent sold items - get unique products from most recent orders
      // Orders are already sorted by created_at DESC, so we preserve that order
      const recentOrdersForItems = orders?.slice(0, 20) || [];
      const seenProducts = new Set<string>();
      const recentSoldItemsWithOrderDate: Array<{ productName: string; productSku: string | null; orderDate: string; quantity: number }> = [];
      
      // Extract unique products in order of most recent order date
      recentOrdersForItems.forEach(order => {
        const productName = order.product_name;
        const productSku = order.product_sku || null;
        const uniqueKey = productSku || productName;
        if (productName && uniqueKey && !seenProducts.has(uniqueKey)) {
          seenProducts.add(uniqueKey);
          recentSoldItemsWithOrderDate.push({
            productName,
            productSku,
            orderDate: order.created_at || new Date().toISOString(),
            quantity: order.quantity || 1
          });
        }
      });

      // Get top 3 most recently ordered items (already in order by date)
      const topRecentItems = recentSoldItemsWithOrderDate.slice(0, 3);

      // Fetch product details and stock for these items using live data
      const recentSoldItemsData = topRecentItems.map(({ productName, productSku, quantity }) => {
        const productInfo = findProduct(productSku, productName);
        return {
          name: productInfo?.name || productName,
          stock: productInfo?.stock ?? 0,
          image: productInfo?.image || null,
          soldQuantity: quantity
        };
      });

      setExtraStats({
        activeOrders: activeOrders.length,
        mostPopularProduct: mostPopularProductData ? { 
          name: mostPopularProductData.name, 
          category: mostPopularProductData.category || '', 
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

  // Check for active plan type and redirect to subscriptions if no plan
  // This must be declared before any conditional returns to avoid hooks order issues
  const [planCheckLoading, setPlanCheckLoading] = useState(true);
  useEffect(() => {
    const checkPlanStatus = async () => {
      if (!profile?.brand_id) {
        setPlanCheckLoading(false);
        return;
      }

      try {
        // First check auth context planType
        if (authPlanType === 'Starter' || authPlanType === 'Professional') {
          setPlanCheckLoading(false);
          return; // User has a plan, no redirect needed
        }

        // If no plan in auth context, check database directly
        const { data, error: queryError } = await (supabase as any)
          .from('newplanstatus')
          .select('plan_type, active')
          .eq('brand_id', profile.brand_id)
          .eq('active', true)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (queryError && queryError.code !== 'PGRST116') {
          console.error('Error checking plan status:', queryError);
          setPlanCheckLoading(false);
          return;
        }

        // If no active plan found, redirect to subscriptions
        if (!data || !data.plan_type) {
          console.log('No active plan found, redirecting to /subscriptions');
          router.push('/subscriptions');
          return;
        }

        setPlanCheckLoading(false);
      } catch (err) {
        console.error('Error checking plan status:', err);
        setPlanCheckLoading(false);
      }
    };

    checkPlanStatus();
  }, [profile?.brand_id, authPlanType, router]);

  useEffect(() => {
    // CRITICAL FIX: Only fetch when profile with brand_id is ready
    // This prevents the race condition on first load
    if (profile?.brand_id && !hasFetchedOnce) {
      console.log('📊 Dashboard: Fetching data for brand:', profile.brand_id);
      fetchExtraData();
      setHasFetchedOnce(true);
    }
  }, [profile?.brand_id, hasFetchedOnce, fetchExtraData]);

  // Note: Modal backdrop handles closing, no need for click outside handler

  // Mobile E-commerce Admin UI Component matching the image style
  const MobileEcommerceUI = React.memo(() => {
    const prefersReducedMotion = useReducedMotion();
    const [mounted, setMounted] = React.useState(false);
    const hasMountedRef = React.useRef(false);
    
    React.useEffect(() => {
      setMounted(true);
      hasMountedRef.current = true;
    }, []);
    
    // Track if this component instance has mounted - prevents re-animation on remount
    const isFirstMountRef = React.useRef(true);
    const hasAnimatedOnceRef = React.useRef(false);
    
    // Check if animations should play - only on first mount when parent hasn't animated
    // Use a stable value that doesn't change on re-renders
    const shouldAnimateRef = React.useRef(isFirstMountRef.current && !hasAnimatedRef.current);
    
    // Mark animations as completed immediately if they shouldn't animate
    React.useEffect(() => {
      if (!shouldAnimateRef.current) {
        isFirstMountRef.current = false;
        hasAnimatedOnceRef.current = true;
        return;
      }
      
      // Mark this instance as no longer first mount
      isFirstMountRef.current = false;
      
      // Mark parent as animated after a delay to allow all animations to complete
      // This prevents future remounts from animating
      if (!hasAnimatedRef.current) {
        // Delay ensures all staggered animations (up to 0.6s delay) + animation duration complete
        const timer = setTimeout(() => {
          hasAnimatedRef.current = true;
          hasAnimatedOnceRef.current = true;
        }, 2000); // Generous timeout to ensure all animations finish
        
        return () => clearTimeout(timer);
      }
    }, []); // Empty deps - only run once on mount
    
    // Use the stable ref value - once animated, never animate again
    const shouldAnimate = hasAnimatedOnceRef.current ? false : shouldAnimateRef.current;
    
    // Track if revenue card has animated - separate from other cards
    const revenueCardAnimatedRef = React.useRef(false);
    
    // Optimized 120fps animation configuration
    const smoothTransition = React.useMemo(() => ({
      type: 'spring' as const,
      stiffness: 300,
      damping: 30,
      mass: 0.5,
    }), []);

    // Animation variants for cards coming from different directions
    // Use stable values that don't change on re-renders
    const cardVariants = React.useMemo(() => {
      // Capture the animation state at creation time
      const shouldAnimateNow = shouldAnimate;
      
      return {
        hidden: (direction: 'top' | 'bottom' | 'left' | 'right') => {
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
      };
    }, [prefersReducedMotion, shouldAnimate]);

      return (
    <div className="min-h-screen pb-20">
      {/* Header with greeting */}
      <motion.div 
        className="px-6 pt-1 pb-6"
        initial={shouldAnimate ? { opacity: 0, y: -20 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={shouldAnimate ? { ...smoothTransition, delay: 0 } : { duration: 0 }}
        style={{ willChange: 'transform, opacity', ...headerOffsetStyle }}
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Hi {profile?.full_name?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}!
            </h1>
            <p className="text-gray-600 dark:text-white text-sm">{t('dashboard.welcomeBack')} {brand?.name || t('dashboard.yourCrm')}</p>
          </div>
          <div className="flex items-center space-x-3">
            {/* Language Icon */}
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowLanguageSelection(true)}
              className="p-2 rounded-full backdrop-blur-md bg-white/20 hover:bg-white/30 transition-colors"
              aria-label="Change Language"
            >
              <Languages className="w-5 h-5 text-black dark:text-white" />
            </motion.button>
            {/* Card Button - Only show if user has SpensPoints membership */}
            {!loadingSpensPoints && spensPointsData && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  cardModalJustOpenedRef.current = true;
                  setShowCardModal(true);
                }}
                className="px-4 py-2 rounded-full bg-gradient-to-br from-blue-700 to-blue-900 hover:from-blue-800 hover:to-blue-950 transition-colors flex items-center gap-1.5 shadow-md"
                aria-label="View Card"
              >
                <Image 
                  src="/fonts/Black and Green Typographical Green Energy Logo (1)-2.png"
                  alt="View Card"
                  width={22}
                  height={22}
                  className="w-[22px] h-[22px] object-contain -ml-0.5"
                  unoptimized
                />
                <span className="text-sm font-medium text-white">Card</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Main Pocket Card with Background Image */}
        <motion.div 
          key="revenue-card"
          className="rounded-3xl mb-6 overflow-hidden relative" 
          custom="top"
          variants={cardVariants}
          initial={revenueCardAnimatedRef.current ? false : (shouldAnimate ? "hidden" : false)}
          animate="visible"
          transition={revenueCardAnimatedRef.current ? { duration: 0 } : (shouldAnimate ? { ...smoothTransition, delay: 0.1 } : { duration: 0 })}
          onAnimationStart={() => {
            // Mark as animated immediately when animation starts to prevent re-triggering
            if (!revenueCardAnimatedRef.current && shouldAnimate) {
              revenueCardAnimatedRef.current = true;
            }
          }}
        >
          {/* Background Image Layer - Can be darkened independently */}
          <div 
            className="absolute inset-0"
            style={{
              backgroundImage: `url('https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/theme//Untitled%20design%20(3).png')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              filter: mode === 'dark' ? 'brightness(0.6)' : 'none',
            }}
          />
          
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
                
                {/* Hamburger Menu Button */}
                <div className="relative z-[9999]" ref={menuRef}>
                  <HamburgerMenu>
                    <label className="hamburger">
                      <input 
                        type="checkbox" 
                        checked={showMenuDropdown}
                        onChange={(e) => setShowMenuDropdown(e.target.checked)}
                      />
                      <svg viewBox="0 0 32 32">
                        <path className="line line-top-bottom" d="M27 10 13 10C10.8 10 9 8.2 9 6 9 3.5 10.8 2 13 2 15.2 2 17 3.8 17 6L17 26C17 28.2 18.8 30 21 30 23.2 30 25 28.2 25 26 25 23.8 23.2 22 21 22L7 22" />
                        <path className="line" d="M7 16 27 16" />
                      </svg>
                    </label>
                  </HamburgerMenu>
                </div>
              </div>
            </div>
            <div
              className="relative"
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={(e) => onTouchEnd(e)}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <AnimatePresence mode="wait">
                    <motion.p 
                      className="text-white/90 text-sm mb-1"
                      key={`label-${revenueViewType}`}
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 5 }}
                      transition={{ duration: 0.15 }}
                    >
                      {getRevenueLabel(revenueViewType)}
                    </motion.p>
                  </AnimatePresence>
                  <AnimatePresence mode="wait">
                    <motion.h2 
                      className="text-white text-3xl font-bold mb-1"
                      key={`value-${revenueViewType}-${getCurrentRevenue()}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.2 }}
                    >
                      {loading || (revenueViewType !== 'total' && loadingFilteredRevenue) ? (
                        <div className="animate-pulse bg-white/20 h-10 w-40 rounded"></div>
                      ) : (
                        formatAmount(getCurrentRevenue())
                      )}
                    </motion.h2>
                  </AnimatePresence>
                  <p className="text-white/70 text-xs">{t('dashboard.updated')} {new Date().toLocaleDateString()}</p>
                </div>
                <motion.button
                  onClick={(e) => toggleRevenueView(e)}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    toggleRevenueView(e);
                  }}
                  onTouchEnd={(e) => {
                    e.stopPropagation();
                  }}
                  className="ml-4 p-2 rounded-full bg-white/10 hover:bg-white/20 active:bg-white/30 transition-colors flex-shrink-0 touch-manipulation"
                  whileTap={{ scale: 0.9 }}
                  whileHover={{ scale: 1.1 }}
                  aria-label="Switch revenue period"
                  style={{ WebkitTapHighlightColor: 'transparent' }}
                >
                  <ChevronRight 
                    className="w-5 h-5 text-white transition-transform duration-300 pointer-events-none"
                  />
                </motion.button>
              </div>
            </div>
          </div>

          {/* Bottom Action Buttons Section - Dark Gaussian Blur Background */}
          <div className="p-5 backdrop-blur-md bg-black/30 relative z-10">
            <div className="flex justify-between items-center">
              <motion.button 
                className="flex flex-col items-center gap-2"
                onClick={() => {
                  // Hide bottom nav immediately before opening modal
                  setHideBottomNav(true);
                  setShowAddItemModal(true);
                }}
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', damping: 15, stiffness: 400 }}
              >
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <Image 
                    src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/add-to-cart.png"
                    alt="Add Item"
                    width={36}
                    height={36}
                    className="w-9 h-9 brightness-0 invert object-contain"
                    unoptimized
                  />
                </motion.div>
                <span className="text-white text-sm font-semibold">{t('dashboard.addItem')}</span>
              </motion.button>
              <motion.button 
                className="flex flex-col items-center gap-2"
                onClick={() => router.push('/orders/create')}
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', damping: 15, stiffness: 400 }}
              >
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <Image 
                    src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/add-product.png"
                    alt="Create Order"
                    width={36}
                    height={36}
                    className="w-9 h-9 brightness-0 invert object-contain"
                    unoptimized
                  />
                </motion.div>
                <span className="text-white text-sm font-semibold">{t('dashboard.createOrder')}</span>
              </motion.button>
              <motion.button 
                className="flex flex-col items-center gap-2"
                onClick={() => setPaymentsModalOpen(true)}
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', damping: 15, stiffness: 400 }}
              >
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <Image 
                    src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/credit-card.png"
                    alt="Payments"
                    width={36}
                    height={36}
                    className="w-9 h-9 brightness-0 invert object-contain"
                    unoptimized
                  />
                </motion.div>
                <span className="text-white text-sm font-semibold">{t('dashboard.payments')}</span>
              </motion.button>
              <motion.button 
                className="flex flex-col items-center gap-2"
                onClick={() => router.push('/items')}
                whileTap={{ scale: 0.92 }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: 'spring', damping: 15, stiffness: 400 }}
              >
                <motion.div
                  whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                  transition={{ duration: 0.5 }}
                >
                  <Image 
                    src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/iconpack/delivery.png"
                    alt="View Items"
                    width={36}
                    height={36}
                    className="w-9 h-9 brightness-0 invert object-contain"
                    unoptimized
                  />
                </motion.div>
                <span className="text-white text-sm font-semibold">{t('dashboard.viewItems')}</span>
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Stats Cards - Light Minimal Style */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <motion.div 
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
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
                  <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <Package className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                  </div>
                  <p className="text-gray-900 dark:text-white text-lg font-semibold">{t('dashboard.totalProducts')}</p>
                </div>
                <p className="text-gray-900 dark:text-white text-2xl font-bold">
                  {loading ? '...' : totalProducts.toLocaleString()}
                </p>
              </div>
              
              {/* Recent Sold Items */}
              {!extraLoading && extraStats.recentSoldItems.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-2">{t('dashboard.recentSoldItems')}:</p>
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
                          <span className="text-gray-700 dark:text-gray-300 truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center space-x-2 flex-shrink-0">
                          <span className={`font-medium ${item.stock > 10 ? 'text-green-600 dark:text-green-400' : item.stock > 0 ? 'text-yellow-600 dark:text-yellow-400' : 'text-red-600 dark:text-red-400'}`}>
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
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
            custom="right"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.3 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3">
                  <Users className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                </div>
                <p className="text-gray-900 dark:text-white text-lg font-semibold mb-1">{t('dashboard.activeCustomers')}</p>
                <p className="text-gray-900 dark:text-white text-2xl font-bold">
                  {loading ? '...' : activeCustomers.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
            custom="left"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.4 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3">
                  <ShoppingCart className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                </div>
                <p className="text-gray-900 dark:text-white text-lg font-semibold mb-1">{t('dashboard.totalOrders')}</p>
                <p className="text-gray-900 dark:text-white text-2xl font-bold">
                  {loading ? '...' : totalOrders.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div 
            className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
            custom="right"
            variants={cardVariants}
            initial={shouldAnimate ? "hidden" : false}
            animate="visible"
            transition={shouldAnimate ? { ...smoothTransition, delay: 0.5 } : { duration: 0 }}
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3">
                  <TrendingUp className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                </div>
                <p className="text-gray-900 dark:text-white text-lg font-semibold mb-1">{t('dashboard.activeOrders')}</p>
                <p className="text-gray-900 dark:text-white text-2xl font-bold">
                  {extraLoading ? '...' : extraStats.activeOrders.toLocaleString()}
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Recent Orders Section - White Card Style */}
        <motion.div 
          className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
          custom="bottom"
          variants={cardVariants}
          initial={shouldAnimate ? "hidden" : false}
          animate="visible"
          transition={shouldAnimate ? { ...smoothTransition, delay: 0.6 } : { duration: 0 }}
          style={{ willChange: 'transform, opacity' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t('dashboard.recentOrders')}</h3>
            <button 
              className="text-blue-600 dark:text-blue-400 text-sm font-medium"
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
                <div key={order.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">
                        {order.customer_name || t('dashboard.customer')}
                      </p>
                      <p className="text-gray-500 dark:text-gray-400 text-xs">
                        {order.product_name || t('dashboard.product')} • {new Date(order.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">
                      {formatAmount(order.amount)}
                    </p>
                    <p className={`text-xs px-2 py-1 rounded-full ${
                      order.order_status === 'completed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                      order.order_status === 'pending' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' :
                      order.order_status === 'processing' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' :
                      'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}>
                      {order.order_status || 'pending'}
                    </p>
                  </div>
                </div>
              ))}
              {extraStats.recentOrders.length === 0 && (
                <div className="text-center py-8">
                  <ShoppingCart className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                  <p className="text-gray-500 dark:text-gray-400 text-sm">{t('dashboard.noRecentOrders')}</p>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </motion.div>

      {/* Card Modal */}
      <AnimatePresence mode="wait">
        {showCardModal && spensPointsData && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black/70 backdrop-blur-md z-[10001]"
              style={{ zIndex: 10001 }}
              onClick={() => {
                setShowCardModal(false);
                setIsCardFlipped(false);
                cardModalJustOpenedRef.current = false;
              }}
            />
            
            {/* Card Modal */}
            <motion.div
              initial={{ y: '-100%', opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: '-100%', opacity: 0, scale: 0.95 }}
              transition={{ 
                type: 'spring', 
                damping: 35, 
                stiffness: 350,
                mass: 0.9
              }}
              className={`fixed bg-black/30 backdrop-blur-md z-[10002] overflow-hidden ${
                spensPointsData.tier_level === 'Blue' 
                  ? 'inset-0' 
                  : 'inset-x-0 top-0 rounded-b-3xl'
              }`}
              style={spensPointsData.tier_level === 'Blue' 
                ? { 
                    zIndex: 10002,
                    boxShadow: '0 -20px 60px -15px rgba(0, 0, 0, 0.8), 0 20px 80px -10px rgba(0, 0, 0, 0.9)',
                    transformOrigin: 'top center'
                  }
                : { 
                    zIndex: 10002,
                    maxHeight: '85vh',
                    boxShadow: '0 -20px 60px -15px rgba(0, 0, 0, 0.8), 0 20px 80px -10px rgba(0, 0, 0, 0.9)',
                    transformOrigin: 'top center'
                  }
              }
            >
              {/* Card Display with Flip Animation */}
              <div className={`flex flex-col items-center ${
                spensPointsData.tier_level === 'Blue' ? 'justify-start pt-[180px] px-8 pb-[42px] flex-1' : 'justify-start pt-[100px] px-6 pb-[31px] min-h-[450px]'
              }`}>
                {/* Tier card images mapping */}
                {(() => {
                  const TIER_CARD_IMAGES = {
                    Blue: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spointsvertical.png',
                    Silver: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointsilver.png',
                    Gold: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/Capture.PNG.png',
                    Diamond: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointdiamond.png',
                  };

                  const tierInfo = {
                    Blue: { gradient: 'from-indigo-600 via-purple-600 to-blue-700' },
                    Silver: { gradient: 'from-gray-500 via-gray-600 to-gray-700' },
                    Gold: { gradient: 'from-amber-500 via-yellow-600 to-amber-700' },
                    Diamond: { gradient: 'from-gray-600 via-gray-700 to-gray-800' }
                  };

                  const currentTierInfo = tierInfo[spensPointsData.tier_level] || tierInfo.Blue;

                  return (
                    <>
                      {/* Blue Tier - Vertical Card */}
                      {spensPointsData.tier_level === 'Blue' ? (
                        <div 
                          className="w-[300px] h-[480px]"
                          style={{ perspective: '1000px' }}
                        >
                          <motion.div
                            initial={cardModalJustOpenedRef.current ? { scale: 0.8, opacity: 0 } : false}
                            animate={{ 
                              scale: 1, 
                              opacity: 1,
                              rotateY: isCardFlipped ? 180 : 0
                            }}
                            transition={{ 
                              scale: cardModalJustOpenedRef.current ? { delay: 0.2, type: 'spring', damping: 20, stiffness: 300 } : { duration: 0 },
                              opacity: cardModalJustOpenedRef.current ? { delay: 0.2 } : { duration: 0 },
                              rotateY: { duration: 0.6, ease: 'easeInOut' }
                            }}
                            onAnimationComplete={() => {
                              // Reset the flag after initial animation completes
                              if (cardModalJustOpenedRef.current) {
                                cardModalJustOpenedRef.current = false;
                              }
                            }}
                            style={{ 
                              transformStyle: 'preserve-3d',
                              position: 'relative',
                              width: '100%',
                              height: '100%'
                            }}
                          >
                            {/* Card Front */}
                            <div 
                              className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden"
                              style={{ 
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden'
                              }}
                            >
                              <img 
                                src={TIER_CARD_IMAGES[spensPointsData.tier_level]}
                                alt={`SpensPoints ${spensPointsData.tier_level} Card`}
                                className="w-full h-full object-cover"
                              />
                              
                              {/* Card Text Overlay - Credit Card Style */}
                              <div className="absolute inset-0 p-6 flex flex-col justify-end">
                                {/* Cardholder Name */}
                                <div className="mb-1">
                                  <p className="text-[10px] text-white/70 uppercase tracking-wider font-light mb-1">
                                    Cardholder
                                  </p>
                                  <p className="text-sm font-semibold text-white uppercase tracking-wide">
                                    {spensPointsData.user_name}
                                  </p>
                                </div>
                                
                                {/* Brand Name */}
                                <div>
                                  <p className="text-[10px] text-white/70 uppercase tracking-wider font-light mb-1">
                                    Brand
                                  </p>
                                  <p className="text-sm font-semibold text-white uppercase tracking-wide">
                                    {spensPointsData.brand_name}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Card Back - QR Code */}
                            <div 
                              className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700"
                              style={{ 
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                                transform: 'rotateY(180deg)'
                              }}
                            >
                              <div className="w-full h-full flex items-center justify-center p-8">
                                {/* QR Code Frame */}
                                <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-xl">
                                  <div className="flex items-center justify-center">
                                    <CircularQRCode 
                                      brandId={spensPointsData.brand_id}
                                      userId={spensPointsData.user_id}
                                      size={160}
                                      logoSize={50}
                                    />
                                  </div>
                                  <p className="text-center text-xs text-gray-600 dark:text-gray-300 mt-4 font-medium">
                                    Scan to verify membership
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </div>
                      ) : (
                        /* Horizontal Cards - Silver, Gold, Diamond */
                        <div 
                          className="w-[370px] h-[240px]"
                          style={{ perspective: '1000px' }}
                        >
                          <motion.div
                            initial={cardModalJustOpenedRef.current ? { scale: 0.8, opacity: 0 } : false}
                            animate={{ 
                              scale: 1, 
                              opacity: 1,
                              rotateY: isCardFlipped ? 180 : 0
                            }}
                            transition={{ 
                              scale: cardModalJustOpenedRef.current ? { delay: 0.2, type: 'spring', damping: 20, stiffness: 300 } : { duration: 0 },
                              opacity: cardModalJustOpenedRef.current ? { delay: 0.2 } : { duration: 0 },
                              rotateY: { duration: 0.6, ease: 'easeInOut' }
                            }}
                            onAnimationComplete={() => {
                              // Reset the flag after initial animation completes
                              if (cardModalJustOpenedRef.current) {
                                cardModalJustOpenedRef.current = false;
                              }
                            }}
                            style={{ 
                              transformStyle: 'preserve-3d',
                              position: 'relative',
                              width: '100%',
                              height: '100%'
                            }}
                          >
                            {/* Card Front */}
                            <div 
                              className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden"
                              style={{ 
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden'
                              }}
                            >
                              <img 
                                src={TIER_CARD_IMAGES[spensPointsData.tier_level]}
                                alt={`SpensPoints ${spensPointsData.tier_level} Card`}
                                className="w-full h-full object-cover"
                              />
                              
                              {/* Card Text Overlay - Credit Card Style */}
                              <div className="absolute inset-0 p-5 flex flex-col justify-end">
                                {/* Cardholder Name */}
                                <div className="mb-0.5">
                                  <p className="text-[9px] text-white/70 uppercase tracking-wider font-light mb-0.5">
                                    Cardholder
                                  </p>
                                  <p className="text-xs font-semibold text-white uppercase tracking-wide">
                                    {spensPointsData.user_name}
                                  </p>
                                </div>
                                
                                {/* Brand Name */}
                                <div>
                                  <p className="text-[9px] text-white/70 uppercase tracking-wider font-light mb-0.5">
                                    Brand
                                  </p>
                                  <p className="text-xs font-semibold text-white uppercase tracking-wide">
                                    {spensPointsData.brand_name}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Card Back - QR Code */}
                            <div 
                              className={`absolute inset-0 rounded-2xl shadow-2xl overflow-hidden bg-gradient-to-br ${currentTierInfo.gradient}`}
                              style={{ 
                                backfaceVisibility: 'hidden',
                                WebkitBackfaceVisibility: 'hidden',
                                transform: 'rotateY(180deg)'
                              }}
                            >
                              <div className="w-full h-full flex items-center justify-center p-6">
                                {/* QR Code Frame */}
                                <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-xl">
                                  <div className="flex items-center justify-center">
                                    <CircularQRCode 
                                      brandId={spensPointsData.brand_id}
                                      userId={spensPointsData.user_id}
                                      size={144}
                                      logoSize={44}
                                    />
                                  </div>
                                  <p className="text-center text-[10px] text-gray-600 dark:text-gray-300 mt-3 font-medium">
                                    Scan to verify membership
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        </div>
                      )}

                      {/* View QR Code Button - Below Card */}
                      <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setIsCardFlipped(!isCardFlipped)}
                        className={`${
                          spensPointsData.tier_level === 'Blue' ? 'mt-[38px]' : 'mt-[29px]'
                        } px-6 py-2.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-all flex items-center gap-2`}
                      >
                        <QrCode className="w-4 h-4" />
                        {isCardFlipped ? 'View Card' : 'View QR Code'}
                      </motion.button>

                      {/* Back Button - Below View QR Code Button */}
                      <motion.button
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setShowCardModal(false);
                          setIsCardFlipped(false);
                          cardModalJustOpenedRef.current = false;
                        }}
                        className={`${
                          spensPointsData.tier_level === 'Blue' ? 'mt-5' : 'mt-4'
                        } px-6 py-2.5 rounded-full bg-black dark:bg-gray-800 text-white dark:text-gray-100 text-sm font-medium hover:bg-gray-800 dark:hover:bg-gray-700 transition-all flex items-center gap-2`}
                      >
                        <ChevronRight className="w-4 h-4 rotate-180" />
                        Back
                      </motion.button>
                    </>
                  );
                })()}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Language Selection Modal - Slides up from bottom */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showLanguageSelection && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowLanguageSelection(false)}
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('profile.language')}</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('profile.chooseLanguage')}</p>
              </div>

              {/* Language Options */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                  {/* English Option */}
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
                    onClick={() => handleLanguageChange('english')}
                    disabled={savingLanguage}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        {profile?.language === 'english' && (
                          <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                        )}
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">English</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('profile.defaultLanguage')}</span>
                      </div>
                    </div>
                    {savingLanguage && profile?.language === 'english' && (
                      <Loader2 className="w-5 h-5 text-blue-500 dark:text-blue-400 animate-spin" />
                    )}
                  </motion.button>

                  {/* Bengali Option */}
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
                    onClick={() => handleLanguageChange('bengali')}
                    disabled={savingLanguage}
                    className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        {profile?.language === 'bengali' && (
                          <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                        )}
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">বাংলা</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('profile.bengaliLanguage')}</span>
                      </div>
                    </div>
                    {savingLanguage && profile?.language === 'bengali' && (
                      <Loader2 className="w-5 h-5 text-blue-500 dark:text-blue-400 animate-spin" />
                    )}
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
          {showLanguageSelection && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowLanguageSelection(false)}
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
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('profile.language')}</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('profile.chooseLanguage')}</p>
                </div>

                {/* Language Options */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {/* English Option */}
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
                      onClick={() => handleLanguageChange('english')}
                      disabled={savingLanguage}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {profile?.language === 'english' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">English</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('profile.defaultLanguage')}</span>
                        </div>
                      </div>
                      {savingLanguage && profile?.language === 'english' && (
                        <Loader2 className="w-5 h-5 text-blue-500 dark:text-blue-400 animate-spin" />
                      )}
                    </motion.button>

                    {/* Bengali Option */}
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
                      onClick={() => handleLanguageChange('bengali')}
                      disabled={savingLanguage}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {profile?.language === 'bengali' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">বাংলা</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('profile.bengaliLanguage')}</span>
                        </div>
                      </div>
                      {savingLanguage && profile?.language === 'bengali' && (
                        <Loader2 className="w-5 h-5 text-blue-500 dark:text-blue-400 animate-spin" />
                      )}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      )}

      {/* Hamburger Menu Modal - Slides up from bottom like OnboardingModal */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showMenuDropdown && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowMenuDropdown(false)}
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
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('dashboard.menu')}</h1>
              </div>

              {/* Menu Items */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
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
                      router.push('/team');
                      setShowMenuDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/group.png"
                          alt="Team"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.team')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.manageTeamMembers')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                <motion.button
                  initial={{ opacity: 0, x: -30, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ 
                    delay: 0.23,
                    type: 'spring',
                    damping: 25,
                    stiffness: 300
                  }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    router.push('/clientcustomers');
                    setShowMenuDropdown(false);
                  }}
                  className="w-full flex items-center justify-between px-4 py-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 flex items-center justify-center">
                      <Image 
                        src="/icon/customer-review.png"
                        alt="My Customers"
                        width={24}
                        height={24}
                        className="w-6 h-6 dark:invert"
                        unoptimized
                      />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.myCustomers')}</span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.viewAndManageCustomers')}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                </motion.button>

                  
                  <Link href="/my-listings" onClick={() => setShowMenuDropdown(false)}>
                    <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.32,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/bad.png"
                          alt="My Properties"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.myProperties')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.viewYourListings')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>
                  </Link>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.35,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      router.push('/admin/template-settings');
                      setShowMenuDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/graphic-design.png"
                          alt="Manage Website"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.manageWebsite')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.configureTemplateSettings')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.38,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setHideBottomNav(true);
                      router.push('/profile');
                      setShowMenuDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/user.png"
                          alt="Profile"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.profile')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.viewYourProfile')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.4,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      router.push('/settings');
                      setShowMenuDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/wrench.png"
                          alt="Tools"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.tools')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.configureSettings')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.42,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setShowMenuDropdown(false);
                      setShowAppearanceModal(true);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/theme.png"
                          alt="Appearance"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.appearance')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.customizeYourExperience')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.45,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setShowMenuDropdown(false);
                      setShowHelpSupport(true);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/help-web-button.png"
                          alt="Help and Support"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.helpAndSupport')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.getHelpAndAnswers')}</span>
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
          {showMenuDropdown && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10001 }}
                onClick={() => setShowMenuDropdown(false)}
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
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('dashboard.menu')}</h1>
                </div>

                {/* Menu Items */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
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
                        router.push('/team');
                        setShowMenuDropdown(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/icon/group.png"
                            alt="Team"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.team')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.manageTeamMembers')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>

                    <Link href="/my-listings" onClick={() => setShowMenuDropdown(false)}>
                      <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.32,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/icon/bad.png"
                            alt="My Properties"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.myProperties')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.viewYourListings')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>
                    </Link>

                    <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.35,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        router.push('/admin/template-settings');
                        setShowMenuDropdown(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/icon/graphic-design.png"
                            alt="Manage Website"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.manageWebsite')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.configureTemplateSettings')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>

                    <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.38,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setHideBottomNav(true);
                        router.push('/profile');
                        setShowMenuDropdown(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/user.png"
                            alt="Profile"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.profile')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.viewYourProfile')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>

                    <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.4,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        router.push('/settings');
                        setShowMenuDropdown(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/icon/wrench.png"
                            alt="Tools"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.tools')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.configureSettings')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>

                    <motion.button
                      initial={{ opacity: 0, x: -30, scale: 0.95 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      transition={{ 
                        delay: 0.42,
                        type: 'spring',
                        damping: 25,
                        stiffness: 300
                      }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setShowMenuDropdown(false);
                        setShowAppearanceModal(true);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Image 
                            src="/icon/theme.png"
                            alt="Appearance"
                            width={24}
                            height={24}
                            className="w-6 h-6 dark:invert"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.appearance')}</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.customizeYourExperience')}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                    </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.42,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      router.push('/appleinapp');
                      setShowMenuDropdown(false);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/wrench.png"
                          alt="Apple In-App"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.appleInAppIos')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.testAppleSubscriptionFlow')}</span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 flex-shrink-0" />
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.45,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setShowMenuDropdown(false);
                      setShowHelpSupport(true);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Image 
                          src="/icon/help-web-button.png"
                          alt="Help and Support"
                          width={24}
                          height={24}
                          className="w-6 h-6 dark:invert"
                          unoptimized
                        />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('dashboard.helpAndSupport')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('dashboard.getHelpAndAnswers')}</span>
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

      {/* Appearance Modal - Main Page */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showAppearanceModal && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10003 }}
                onClick={() => setShowAppearanceModal(false)}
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
                  zIndex: 10004,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Header with back button */}
                <div className="flex items-center px-4 pt-6 pb-4">
                  <button
                    onClick={() => setShowAppearanceModal(false)}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-sm"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
                  </button>
                </div>

                {/* Title */}
                <div className="px-6 pb-6">
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Appearance</h1>
                </div>

                {/* Menu Items */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {/* App icon */}
                    <button
                      onClick={() => {}}
                      className="w-full flex items-center justify-between px-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg overflow-hidden flex items-center justify-center">
                          <Image
                            src="/Black and Green Typographical Green Energy Logo (1).png"
                            alt="App icon"
                            width={40}
                            height={40}
                            className="w-full h-full object-contain"
                            unoptimized
                          />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">App icon</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Default</span>
                        </div>
                      </div>
                    </button>

                    {/* Theme */}
                    <button
                      onClick={() => {
                        setShowAppearanceModal(false);
                        setShowThemeSelection(true);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Palette className="w-6 h-6 text-gray-900 dark:text-white" />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Background Theme</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {THEME_OPTIONS.find(opt => opt.value === theme)?.label || 'None'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </button>

                    {/* Interface */}
                    <button
                      onClick={() => {
                        setShowAppearanceModal(false);
                        setShowInterfaceSelection(true);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          <Monitor className="w-6 h-6 text-gray-900" />
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Interface</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {mode === 'light' ? 'Light Mode' : 'Dark Mode'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : null}

      {/* Theme Preview Modal */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showThemePreview && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10003 }}
                onClick={() => setShowThemePreview(false)}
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
                  zIndex: 10004,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Header with back button */}
                <div className="flex items-center justify-between px-4 pt-6 pb-4">
                  <button
                    onClick={() => {
                      setShowThemePreview(false);
                      setShowAppearanceModal(true);
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-sm"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
                  </button>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white absolute left-1/2 transform -translate-x-1/2">Theme preview</h2>
                  <div className="w-10"></div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  {/* Card Preview Carousel */}
                  <div className="flex gap-4 overflow-x-auto pb-8 pt-4 -mx-6 px-6 scrollbar-hide">
                    {/* Card 1 */}
                    <div className="flex-shrink-0 w-[280px]">
                      <div className="bg-gradient-to-br from-gray-200 via-gray-300 to-gray-400 rounded-3xl h-[420px] p-6 shadow-lg relative overflow-hidden">
                        {/* Placeholder for image background */}
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-100/20 via-stone-200/30 to-gray-300/40"></div>
                        
                        {/* Card content */}
                        <div className="relative h-full flex flex-col">
                          <div className="flex-1"></div>
                          <div className="text-center mb-8">
                            <p className="text-white font-semibold text-lg mb-2">Personal · AUD</p>
                            <div className="w-12 h-12 bg-white/30 backdrop-blur-sm rounded-xl mx-auto flex items-center justify-center">
                              <div className="w-6 h-6 bg-white/50 rounded"></div>
                            </div>
                          </div>
                          <div className="bg-white/90 backdrop-blur-md rounded-2xl h-32"></div>
                        </div>
                        
                        {/* Decorative circles */}
                        <div className="absolute top-8 left-8 w-16 h-16 bg-white/20 rounded-full"></div>
                        <div className="absolute top-12 right-12 w-24 h-24 bg-white/10 rounded-full"></div>
                        <div className="absolute bottom-32 left-12 w-12 h-12 bg-white/15 rounded-full"></div>
                        <div className="absolute bottom-36 right-16 w-20 h-20 bg-white/10 rounded-full"></div>
                      </div>
                    </div>

                    {/* Card 2 (partial) */}
                    <div className="flex-shrink-0 w-[280px]">
                      <div className="bg-gradient-to-br from-gray-200 via-gray-300 to-gray-400 rounded-3xl h-[420px] p-6 shadow-lg relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-br from-amber-100/20 via-stone-200/30 to-gray-300/40"></div>
                        <div className="relative h-full flex flex-col">
                          <div className="flex-1"></div>
                          <div className="text-center mb-8">
                            <p className="text-white font-semibold text-lg mb-2">Personal · AUD</p>
                            <div className="w-12 h-12 bg-white/30 backdrop-blur-sm rounded-xl mx-auto flex items-center justify-center">
                              <div className="w-6 h-6 bg-white/50 rounded"></div>
                            </div>
                          </div>
                          <div className="bg-white/90 backdrop-blur-md rounded-2xl h-32"></div>
                        </div>
                        <div className="absolute top-8 left-8 w-16 h-16 bg-white/20 rounded-full"></div>
                        <div className="absolute top-12 right-12 w-24 h-24 bg-white/10 rounded-full"></div>
                        <div className="absolute bottom-32 left-12 w-12 h-12 bg-white/15 rounded-full"></div>
                        <div className="absolute bottom-36 right-16 w-20 h-20 bg-white/10 rounded-full"></div>
                      </div>
                    </div>
                  </div>

                  {/* Toggle Buttons */}
                  <div className="flex gap-6 justify-center mt-8">
                    {/* Mode Button */}
                    <button className="flex flex-col items-center gap-2">
                      <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-md">
                        <Moon className="w-7 h-7 text-gray-900 dark:text-white" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Mode</span>
                    </button>

                    {/* Theme Button */}
                    <button
                      onClick={() => {
                        setShowThemePreview(false);
                        setShowThemeSelection(true);
                      }}
                      className="flex flex-col items-center gap-2"
                    >
                      <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-md">
                        <Palette className="w-7 h-7 text-gray-900 dark:text-white" />
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">Theme</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : null}

      {/* Theme Selection Modal */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showThemeSelection && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10003 }}
                onClick={() => setShowThemeSelection(false)}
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
                  zIndex: 10004,
                  paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
                }}
              >
                {/* Header with back button */}
                <div className="flex items-center justify-between px-4 pt-6 pb-4">
                  <button
                    onClick={() => {
                      setShowThemeSelection(false);
                      setShowAppearanceModal(true);
                    }}
                    className="w-10 h-10 flex items-center justify-center rounded-full bg-white dark:bg-gray-800 shadow-sm"
                  >
                    <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
                  </button>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white absolute left-1/2 transform -translate-x-1/2">Choose Theme</h2>
                  <div className="w-10"></div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  {/* Theme Options Grid */}
                  <div className="space-y-4">
                    {THEME_OPTIONS.map((themeOption) => {
                      const videoPath = getThemeVideoPath(themeOption.value);
                      const isSelected = theme === themeOption.value;
                      
                      return (
                        <motion.button
                          key={themeOption.value}
                          onClick={async () => {
                            await setTheme(themeOption.value).catch(err => {
                              console.error('Error setting theme:', err);
                            });
                            toast({
                              title: "Theme Updated",
                              description: `${themeOption.label} theme has been applied`,
                            });
                            setTimeout(() => {
                              setShowThemeSelection(false);
                              setShowAppearanceModal(false);
                            }, 500);
                          }}
                          className={cn(
                            "w-full relative rounded-2xl overflow-hidden shadow-lg",
                            isSelected ? "ring-2 ring-black ring-offset-2" : ""
                          )}
                          whileTap={{ scale: 0.98 }}
                        >
                          {/* Video Preview */}
                          <div className="relative w-full h-48 bg-gray-900">
                            {videoPath ? (
                              <video
                                autoPlay
                                loop
                                muted
                                playsInline
                                controls={false}
                                className="w-full h-full object-cover"
                              >
                                <source src={videoPath} type="video/mp4" />
                              </video>
                            ) : (
                              <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                <span className="text-gray-400 text-sm font-medium">No Background</span>
                              </div>
                            )}
                            
                            {/* Overlay for better text visibility */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                            
                            {/* Selected Indicator */}
                            {isSelected && (
                              <div className="absolute top-3 right-3 w-6 h-6 bg-black rounded-full flex items-center justify-center">
                                <Check className="w-4 h-4 text-white" />
                              </div>
                            )}
                            
                            {/* Theme Info */}
                            <div className="absolute bottom-0 left-0 right-0 p-4 text-left">
                              <h3 className="text-white font-semibold text-base mb-1">
                                {themeOption.label}
                              </h3>
                              <p className="text-white/80 text-xs">
                                {themeOption.description}
                              </p>
                            </div>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      ) : null}

      {/* Interface Selection Modal - Slides up from bottom */}
      {mounted && typeof window !== 'undefined' ? createPortal(
        <AnimatePresence mode="wait">
          {showInterfaceSelection && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10003 }}
                onClick={() => setShowInterfaceSelection(false)}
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
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col border border-gray-200 dark:border-gray-800"
                style={{
                  zIndex: 10004,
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
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Interface</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose your preferred interface mode</p>
                </div>

                {/* Interface Options */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {/* Light Mode Option */}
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
                      onClick={async () => {
                        await setMode('light');
                        toast({
                          title: "Interface Updated",
                          description: "Light mode has been applied",
                        });
                        setTimeout(() => {
                          setShowInterfaceSelection(false);
                          setShowAppearanceModal(false);
                        }, 500);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {mode === 'light' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Light Mode</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Bright and clean interface</span>
                        </div>
                      </div>
                    </motion.button>

                    {/* Dark Mode Option */}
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
                      onClick={async () => {
                        await setMode('dark');
                        toast({
                          title: "Interface Updated",
                          description: "Dark mode has been applied",
                        });
                        setTimeout(() => {
                          setShowInterfaceSelection(false);
                          setShowAppearanceModal(false);
                        }, 500);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {mode === 'dark' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Dark Mode</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Easy on the eyes</span>
                        </div>
                      </div>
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
          {showInterfaceSelection && (
            <>
              {/* Backdrop */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="fixed inset-0 bg-black backdrop-blur-sm"
                style={{ zIndex: 10003 }}
                onClick={() => setShowInterfaceSelection(false)}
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
                className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col border border-gray-200 dark:border-gray-800"
                style={{
                  zIndex: 10004,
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
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Interface</h1>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose your preferred interface mode</p>
                </div>

                {/* Interface Options */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    {/* Light Mode Option */}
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
                      onClick={async () => {
                        await setMode('light');
                        toast({
                          title: "Interface Updated",
                          description: "Light mode has been applied",
                        });
                        setTimeout(() => {
                          setShowInterfaceSelection(false);
                          setShowAppearanceModal(false);
                        }, 500);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {mode === 'light' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Light Mode</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Bright and clean interface</span>
                        </div>
                      </div>
                    </motion.button>

                    {/* Dark Mode Option */}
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
                      onClick={async () => {
                        await setMode('dark');
                        toast({
                          title: "Interface Updated",
                          description: "Dark mode has been applied",
                        });
                        setTimeout(() => {
                          setShowInterfaceSelection(false);
                          setShowAppearanceModal(false);
                        }, 500);
                      }}
                      className="w-full flex items-center justify-between px-4 py-4 dark:hover:bg-gray-700/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 flex items-center justify-center">
                          {mode === 'dark' && (
                            <Check className="w-6 h-6 text-black dark:text-white font-bold" strokeWidth={3} />
                          )}
                        </div>
                        <div className="flex flex-col text-left">
                          <span className="text-base font-semibold text-gray-900 dark:text-white">Dark Mode</span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">Easy on the eyes</span>
                        </div>
                      </div>
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      )}

      {/* Help and Support Modal */}
      {mounted && typeof window !== 'undefined' && showHelpSupport ? createPortal(
        <>
          {/* Backdrop */}
          <motion.div
            key="help-support-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
            className="fixed inset-0 bg-black backdrop-blur-sm"
            style={{ zIndex: 10001 }}
            onClick={() => setShowHelpSupport(false)}
          />

          {/* Modal */}
          <motion.div
            key="help-support-modal"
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
            onClick={(e) => e.stopPropagation()}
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
                <div className="px-6 pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('helpSupport.title')}</h1>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        setShowHelpSupport(false);
                        setShowChatHelp(true);
                      }}
                      className="w-12 h-12 rounded-full backdrop-blur-md bg-white/80 dark:bg-gray-800/80 hover:bg-white/90 dark:hover:bg-gray-800/90 flex items-center justify-center shadow-lg transition-colors"
                      aria-label={t('helpSupport.openChatHelp')}
                    >
                      <MessageCircle className="w-6 h-6 text-black dark:text-white" />
                    </motion.button>
                  </div>
                </div>

                {/* Search Bar */}
                <div className="px-6 pb-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
                    <input
                      type="text"
                      placeholder={t('helpSupport.searchForHelp')}
                      value={helpSearchQuery}
                      onChange={(e) => setHelpSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 rounded-full text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* FAQ Questions */}
                <div className="flex-1 overflow-y-auto px-6 pb-6">
                  <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                    <FAQItem
                      id="faq1"
                      question={t('helpSupport.howDoICreateANewOrder')}
                      description={t('helpSupport.learnHowToCreateAndManageOrders')}
                      answer={
                        <>
                          <p>{t('helpSupport.toCreateANewOrder')}</p>
                          <ol className="list-decimal list-inside space-y-1 ml-2">
                            <li>{t('helpSupport.navigateToOrdersSection')}</li>
                            <li>{t('helpSupport.clickCreateOrderButton')}</li>
                            <li>{t('helpSupport.selectCustomerForOrder')}</li>
                            <li>{t('helpSupport.addProductsAndQuantities')}</li>
                            <li>{t('helpSupport.reviewOrderDetailsAndConfirm')}</li>
                          </ol>
                          <p className="pt-2">{t('helpSupport.youCanAlsoManageExistingOrders')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq1'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />

                    <FAQItem
                      id="faq2"
                      question={t('helpSupport.howDoIManageMyTeamMembers')}
                      description={t('helpSupport.addRemoveAndManageTeamMemberPermissions')}
                      answer={
                        <>
                          <p>{t('helpSupport.teamManagementAllowsYouToCollaborate')}</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>{t('helpSupport.goToTeamSection')}</li>
                            <li>{t('helpSupport.clickInviteTeamMember')}</li>
                            <li>{t('helpSupport.setRolesAndPermissions')}</li>
                            <li>{t('helpSupport.removeTeamMembers')}</li>
                          </ul>
                          <p className="pt-2">{t('helpSupport.teamMembersCanAccess')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq2'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />

                    <FAQItem
                      id="faq3"
                      question={t('helpSupport.howDoISetUpPaymentMethods')}
                      description={t('helpSupport.configurePaymentOptionsForYourCustomers')}
                      answer={
                        <>
                          <p>{t('helpSupport.settingUpPaymentMethodsIsEasy')}</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>{t('helpSupport.navigateToSettingsBillingPayments')}</li>
                            <li>{t('helpSupport.clickOnPaymentMethods')}</li>
                            <li>{t('helpSupport.chooseFromAvailablePaymentGateways')}</li>
                            <li>{t('helpSupport.enterYourPaymentCredentials')}</li>
                            <li>{t('helpSupport.testTheConnection')}</li>
                          </ul>
                          <p className="pt-2">{t('helpSupport.onceConfiguredCustomersCanPay')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq3'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />

                    <FAQItem
                      id="faq4"
                      question={t('helpSupport.howDoICustomizeMyWebsite')}
                      description={t('helpSupport.personalizeYourWebsiteAppearanceAndSettings')}
                      answer={
                        <>
                          <p>{t('helpSupport.customizeYourWebsiteToMatchYourBrand')}</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>{t('helpSupport.goToSettingsAppearanceOrTheme')}</li>
                            <li>{t('helpSupport.uploadYourBrandLogo')}</li>
                            <li>{t('helpSupport.chooseYourColorScheme')}</li>
                            <li>{t('helpSupport.customizeFontsAndTypography')}</li>
                            <li>{t('helpSupport.setUpYourBusinessInformation')}</li>
                          </ul>
                          <p className="pt-2">{t('helpSupport.changesAreSavedAutomatically')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq4'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />

                    <FAQItem
                      id="faq5"
                      question={t('helpSupport.howDoIViewMyReportsAndAnalytics')}
                      description={t('helpSupport.accessDetailedReportsAboutYourBusinessPerformance')}
                      answer={
                        <>
                          <p>{t('helpSupport.accessComprehensiveReportsAndAnalytics')}</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li>{t('helpSupport.goToReportsSection')}</li>
                            <li>{t('helpSupport.viewRevenueReports')}</li>
                            <li>{t('helpSupport.filterReportsByDateRange')}</li>
                            <li>{t('helpSupport.exportReportsAsPdfOrCsv')}</li>
                            <li>{t('helpSupport.viewRealTimeMetrics')}</li>
                          </ul>
                          <p className="pt-2">{t('helpSupport.useTheseInsights')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq5'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />

                    <FAQItem
                      id="faq6"
                      question={t('helpSupport.howDoIContactSupport')}
                      description={t('helpSupport.getInTouchWithOurSupportTeam')}
                      answer={
                        <>
                          <p>{t('helpSupport.wereHereToHelp')}</p>
                          <ul className="list-disc list-inside space-y-1 ml-2">
                            <li><strong>{t('helpSupport.liveChat')}</strong></li>
                            <li><strong>{t('helpSupport.email')}</strong></li>
                            <li><strong>{t('helpSupport.website')}</strong></li>
                            <li><strong>{t('helpSupport.responseTime')}</strong></li>
                          </ul>
                          <p className="pt-2">{t('helpSupport.forUrgentIssues')}</p>
                        </>
                      }
                      isExpanded={expandedFaqId === 'faq6'}
                      onToggle={(id) => setExpandedFaqId(expandedFaqId === id ? null : id)}
                      delay={0}
                    />
                  </div>
                </div>
          </motion.div>
        </>,
        document.body
      ) : null}

      {/* Chat modal moved to parent DashboardClient component */}

    </div>
    );
  });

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

  // Show loading state while checking plan
  if (planCheckLoading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <p className="text-gray-600 dark:text-gray-400 ml-4">Loading...</p>
        </div>
      </AdminLayout>
    );
  }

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
          {/* Chat Help Modal - Full Screen - Moved outside MobileEcommerceUI */}
          {portalMounted && typeof window !== 'undefined' && createPortal(
            <AnimatePresence>
              {showChatHelp && (() => {
                const videoPath = getThemeVideoPath(theme);
                const hasThemeBackground = videoPath && theme !== 'none';
                const backgroundClass = hasThemeBackground 
                  ? 'bg-transparent' 
                  : (mode === 'dark' ? 'bg-black' : 'bg-white');
                
                return (
                  <motion.div
                    key="chat-help-modal"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`fixed inset-0 ${backgroundClass} flex flex-col overscroll-none`}
                    style={{ zIndex: 10005 }}
                    onTouchMove={(e) => {
                      e.stopPropagation();
                    }}
                    onWheel={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    {/* Theme Video Background */}
                    {hasThemeBackground && (
                      <VideoBackground 
                        videoPath={videoPath} 
                        theme={theme}
                      />
                    )}
                    
                    {/* Header */}
                    <div className={`flex items-center justify-between px-4 pb-4 pt-safe pt-6 ${mode === 'dark' ? 'bg-black' : backgroundClass} relative z-10`}>
                    <button
                      onClick={() => {
                        setShowChatHelp(false);
                        setShowHelpSupport(true);
                      }}
                      className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                    >
                      <ArrowLeft className="w-5 h-5 text-black dark:text-white" />
                    </button>
                    <div className="flex-1 flex flex-col items-center">
                      <h1 className="text-xl font-bold text-black dark:text-white">{t('helpSupport.premiumSupport')}</h1>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{t('helpSupport.helpingYou247')}</p>
                    </div>
                    <div className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                      <Image 
                        src="/Black and Green Typographical Green Energy Logo (1).png" 
                        alt="Logo" 
                        width={40} 
                        height={40} 
                        className="object-contain"
                      />
                    </div>
                  </div>

                  {/* Messages Container */}
                  <div 
                    className={`flex-1 overflow-y-auto ${backgroundClass} overscroll-contain relative z-10`}
                    style={{ 
                      WebkitOverflowScrolling: 'touch',
                      overscrollBehavior: 'contain'
                    }}
                    onTouchMove={(e) => {
                      e.stopPropagation();
                    }}
                    onWheel={(e) => {
                      e.stopPropagation();
                    }}
                  >
                    {chatMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center px-4">
                        <div className="w-20 h-20 flex items-center justify-center rounded-full bg-gray-100 mb-6 overflow-hidden">
                          <Image 
                            src="/Black and Green Typographical Green Energy Logo (1).png" 
                            alt="Logo" 
                            width={80} 
                            height={80} 
                            className="object-contain"
                          />
                        </div>
                        <h3 className="text-lg font-bold text-black mb-2">{t('helpSupport.premiumSupport')}</h3>
                        <p className="text-sm text-gray-500 max-w-sm">
                          {t('helpSupport.haveAQuestion')}
                        </p>
                      </div>
                    ) : (
                      <div className="px-4 py-4">
                        {/* Date Separator */}
                        <div className="flex justify-center mb-4">
                          <span className="text-xs text-gray-400">{t('helpSupport.today')}</span>
                        </div>
                        
                        {/* Messages */}
                        <div className="space-y-3">
                          {chatMessages.map((message) => (
                            <div
                              key={message.id}
                              className={`flex ${message.sender === 'user' ? 'justify-end' : message.sender === 'system' ? 'justify-center' : 'justify-start'}`}
                            >
                              {message.sender === 'system' ? (
                                // System/Progress Message - Centered, light gray
                                <div className="text-center">
                                  <p className="text-xs text-gray-400">{message.text}</p>
                                </div>
                              ) : message.sender === 'user' ? (
                                // User Message - Blue bubble on right with tail
                                <div className="max-w-[80%] relative">
                                  <div className="bg-blue-600 text-white rounded-2xl px-4 py-2.5 shadow-sm relative">
                                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>
                                    <p className="text-xs mt-1.5 text-blue-100">
                                      {message.timestamp.toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </p>
                                    {/* Tail pointing right - positioned at bottom right corner */}
                                    <div 
                                      className="absolute -right-1 bottom-2"
                                      style={{
                                        width: 0,
                                        height: 0,
                                        borderLeft: '8px solid rgb(37 99 235)',
                                        borderTop: '6px solid transparent',
                                        borderBottom: '6px solid transparent',
                                      }}
                                    ></div>
                                  </div>
                                </div>
                              ) : (
                                // Assistant Message - White bubble on left with tail
                                <div className="max-w-[80%] relative">
                                  <div className={`${hasThemeBackground ? 'bg-white/90 backdrop-blur-sm' : 'bg-white'} text-gray-900 rounded-2xl px-4 py-2.5 shadow-sm relative`}>
                                    <p className="text-xs font-medium text-blue-600 mb-1">{t('helpSupport.chatAssistant')}</p>
                                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>
                                    <p className="text-xs mt-1.5 text-gray-400">
                                      {message.timestamp.toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </p>
                                    {/* Tail pointing left - positioned at bottom left corner */}
                                    <div 
                                      className="absolute -left-1 bottom-2"
                                      style={{
                                        width: 0,
                                        height: 0,
                                        borderRight: `8px solid ${hasThemeBackground ? 'rgba(255, 255, 255, 0.9)' : 'white'}`,
                                        borderTop: '6px solid transparent',
                                        borderBottom: '6px solid transparent',
                                      }}
                                    ></div>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div ref={chatMessagesEndRef} />
                      </div>
                    )}
                  </div>

                  {/* Input Area */}
                  <div className={`px-4 py-4 ${backgroundClass} relative z-10`}>
                    <div className="flex items-center">
                      <div className="flex-1 relative">
                        <input
                          ref={chatInputRef}
                          type="text"
                          value={chatInput}
                          onChange={handleChatInputChange}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleSendMessage();
                              setTimeout(() => {
                                chatInputRef.current?.focus();
                              }, 0);
                            }
                          }}
                          placeholder="Type a message..."
                          className="w-full px-4 py-3 pr-14 bg-gray-100 rounded-full text-gray-900 placeholder-gray-400 focus:outline-none"
                          style={{ minHeight: '48px' }}
                        />
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            if (chatInput.trim()) {
                              handleSendMessage();
                              setTimeout(() => {
                                chatInputRef.current?.focus();
                              }, 0);
                            }
                          }}
                          disabled={!chatInput.trim()}
                          className="absolute right-4 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center disabled:opacity-50"
                          aria-label="Send message"
                        >
                          <Image 
                            src="/message.png" 
                            alt="Send message" 
                            width={20} 
                            height={20} 
                            className="object-contain"
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
                );
              })()}
            </AnimatePresence>,
            document.body
          )}
          {showAddItemModal && (
            <MobileAddItemView
              onClose={() => {
                setShowAddItemModal(false);
                setHideBottomNav(false);
              }}
              onSuccess={(productName) => {
                refresh();
                if (productName) {
                  // Set product name and show success modal state IMMEDIATELY
                  // This ensures dashboard's useEffect sees a modal is still open
                  setAddedProductName(productName);
                  setShowProductAddedSuccess(true);
                  // Close add item modal - bottom nav will stay hidden because success modal is open
                  setShowAddItemModal(false);
                } else {
                  // Close add item modal and restore bottom nav
                  setShowAddItemModal(false);
                  setHideBottomNav(false);
                }
              }}
            />
          )}
          <ProductAddedSuccessModal
            isOpen={showProductAddedSuccess}
            productName={addedProductName}
            onClose={() => {
              setShowProductAddedSuccess(false);
              setHideBottomNav(false);
            }}
          />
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