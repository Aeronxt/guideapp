'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { motion, useReducedMotion, AnimatePresence } from 'framer-motion';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useRouter } from 'next/navigation';
import { 
  Loader2, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Settings,
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileText,
  Clock,
  AlertTriangle,
  Eye,
  MoreHorizontal,
  ShoppingBag,
  Copy,
  Check,
  Send
} from 'lucide-react';
import { InvoiceForm } from '@/app/components/invoices/InvoiceForm';
import { MobileInvoiceForm } from '@/app/components/invoices/MobileInvoiceForm';
import { EnhancedInvoiceList } from '@/app/components/invoices/EnhancedInvoiceList';
import { PaymentLinkModal } from '@/app/components/payment-links/PaymentLinkModal';
import { MobilePaymentLinkModal } from '@/app/components/payment-links/MobilePaymentLinkModal';
import { EnhancedPaymentLinksTable } from '@/app/components/payment-links/EnhancedPaymentLinksTable';
import { EnhancedTransactionsTable } from '@/app/components/payment-links/EnhancedTransactionsTable';
import { CreateCheckoutLinkModal } from '@/app/components/checkout-links/CreateCheckoutLinkModal';
import { MobileCreateCheckoutLinkModal } from '@/app/components/checkout-links/MobileCreateCheckoutLinkModal';
import { EnhancedCheckoutLinksTable } from '@/app/components/checkout-links/EnhancedCheckoutLinksTable';
import { CheckoutLinkDetailsModal } from '@/app/components/checkout-links/CheckoutLinkDetailsModal';
import { MobileInvoiceDetails } from '@/app/components/invoices/MobileInvoiceDetails';
import { MobilePaymentLinkDetails } from '@/app/components/payment-links/MobilePaymentLinkDetails';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useSupabaseQuery } from '@/hooks/use-data-fetch';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useBottomNav } from '@/contexts/BottomNavContext';
import type { Database } from '@/integrations/supabase/types';
import { Capacitor } from '@capacitor/core';

type Invoice = Database['public']['Tables']['invoices']['Row'];

// Enhanced Animation Components
const FadeInUp = ({ children, delay = 0, className = "" }: { 
  children: React.ReactNode; 
  delay?: number; 
  className?: string;
}) => (
  <div 
    className={`animate-fade-in-up ${className}`} 
    style={{ animationDelay: `${delay}ms` }}
  >
    {children}
  </div>
);

const MetricCard = ({ 
  title, 
  value, 
  change, 
  trend, 
  icon: Icon, 
  color = "blue" 
}: {
  title: string;
  value: string | number;
  change: string;
  trend: "up" | "down" | "neutral";
  icon: any;
  color?: string;
}) => {
  const getTrendColor = () => {
    if (trend === "up") return "text-emerald-600";
    if (trend === "down") return "text-red-600";
    return "text-gray-600";
  };

  const getTrendIcon = () => {
    if (trend === "up") return <TrendingUp size={14} className="text-emerald-600" />;
    if (trend === "down") return <TrendingDown size={14} className="text-red-600" />;
    return null;
  };

  return (
    <Card className="overflow-hidden rounded-2xl">
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <div className={`p-2 rounded-lg bg-${color}-50 text-${color}-600`}>
            <Icon size={20} />
          </div>
          <div className="flex items-center space-x-1">
            {getTrendIcon()}
            <span className={`text-sm font-medium ${getTrendColor()}`}>
              {change}
            </span>
          </div>
        </div>
        <div className="space-y-1">
          <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
          <p className="text-sm text-gray-600">{title}</p>
        </div>
      </CardContent>
    </Card>
  );
};

// Mobile Payment Links View Component
const MobilePaymentLinksView = ({ onRefresh, onSelectLink }: { onRefresh: () => void; onSelectLink: (link: any) => void }) => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const { getCurrencySymbol } = useCurrency();
  const [paymentLinks, setPaymentLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPaymentLinks = async () => {
      if (!profile?.brand_id) return;

      try {
        setLoading(true);
        const { data, error } = await supabase
          .from('payment_links')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setPaymentLinks(data || []);
      } catch (error) {
        console.error('Error fetching payment links:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentLinks();
  }, [profile?.brand_id]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );
  }

  if (paymentLinks.length === 0) {
    return (
      <div className="text-center py-12">
        <DollarSign className="mx-auto mb-3 text-gray-300" size={48} />
        <p className="text-gray-500">{t('invoicing.noPaymentLinksYet')}</p>
      </div>
    );
  }

  // Group payment links by date
  const groupedLinks = paymentLinks.reduce((groups: any, link: any) => {
    const date = new Date(link.created_at || new Date());
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    let period = 'Earlier';
    if (daysDiff === 0) period = 'Today';
    else if (daysDiff <= 7) period = 'This Week';

    if (!groups[period]) groups[period] = [];
    groups[period].push(link);
    return groups;
  }, {});

  return (
    <div className="space-y-4">
      {['Today', 'This Week', 'Earlier'].map((period) => {
        const periodLinks = groupedLinks[period];
        if (!periodLinks || periodLinks.length === 0) return null;

        return (
          <div key={period}>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              {period}
            </h3>
            <div className="space-y-2">
              {periodLinks.map((link: any) => (
                <div
                  key={link.id}
                  onClick={() => onSelectLink(link)}
                  className="py-3 active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-300 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <DollarSign className="text-gray-600 dark:text-gray-300 flex-shrink-0" size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-gray-900 dark:text-white truncate">
                          {link.title || 'Payment Link'}
                        </p>
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {getCurrencySymbol()}{Number(link.amount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(link.created_at).toLocaleDateString()}
                        </p>
                        <Badge
                          variant={link.status === 'active' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {link.status || 'active'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// Mobile Checkout Links View Component
const MobileCheckoutLinksView = ({ onRefresh }: { onRefresh: () => void }) => {
  const { profile, brand } = useAuth();
  const { formatAmount } = useCurrency();
  const [checkoutLinks, setCheckoutLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedLink, setSelectedLink] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Validate and hydrate checkout link products across all product tables
  const fetchProductWithValidation = useCallback(async (link: any) => {
    if (!link?.product_id || !profile?.brand_id) return null;

    const candidateTypes = Array.from(new Set([
      link.product_type,
      'clothes',
      'electronics',
      'otheritems',
      'other'
    ].filter(Boolean)));

    for (const productType of candidateTypes) {
      let tableName: string | null = null;
      let selectFields = '';

      if (productType === 'electronics') {
        tableName = 'products';
        selectFields = 'id, product_name, name, sku, selling_price, base_price, product_images, brand_id';
      } else if (productType === 'other' || productType === 'otheritems') {
        tableName = 'otheritems';
        selectFields = 'id, name, sku, selling_price, base_price, images, brand_id';
      } else if (productType === 'clothes') {
        tableName = 'clothes';
        selectFields = 'id, name, sku, price, selling_price, image_url, images, brand_id';
      }

      if (!tableName) continue;

      const { data, error } = await supabase
        .from(tableName as any)
        .select(selectFields)
        .eq('id', link.product_id)
        .eq('brand_id', profile.brand_id)
        .single();

      if (data) {
        const productData = data as any;

        if (productType === 'electronics') {
          return {
            product_type: productType,
            product: {
              id: productData.id,
              name: productData.product_name || productData.name || 'Unnamed Product',
              sku: productData.sku || '',
              price: productData.selling_price || productData.base_price || 0,
              image_url: productData.product_images && productData.product_images.length > 0
                ? (typeof productData.product_images[0] === 'string'
                    ? productData.product_images[0]
                    : productData.product_images[0]?.url || productData.product_images[0]?.image_url)
                : null
            }
          };
        }

        if (productType === 'other' || productType === 'otheritems') {
          return {
            product_type: productType,
            product: {
              id: productData.id,
              name: productData.name || 'Unnamed Product',
              sku: productData.sku || '',
              price: productData.selling_price || productData.base_price || 0,
              image_url: productData.images && productData.images.length > 0
                ? (typeof productData.images[0] === 'string' ? productData.images[0] : null)
                : null
            }
          };
        }

        // Default (clothes)
        return {
          product_type: productType,
          product: {
            id: productData.id,
            name: productData.name || 'Unnamed Product',
            sku: productData.sku || '',
            price: productData.selling_price || productData.price || 0,
            image_url: productData.image_url || (productData.images?.[0] ?? null)
          }
        };
      }

      if (error && error.code !== 'PGRST116') {
        console.error(`Error fetching product (${productType}) for checkout link ${link.id}:`, error);
      }
    }

    return null;
  }, [profile?.brand_id]);

  useEffect(() => {
    const fetchCheckoutLinks = async () => {
      if (!profile?.brand_id) return;

      try {
        setLoading(true);
        const { data: links, error } = await supabase
          .from('checkoutlink')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false});

        if (error) throw error;

        // Fetch product details for each link
        const linksWithProducts = await Promise.all(
          (links || []).map(async (link) => {
            if (!link.product_id) return link;

            const validated = await fetchProductWithValidation(link);

            if (validated?.product) {
              return { ...link, product: validated.product, product_type: validated.product_type };
            }

            return { ...link, product: null, product_type: link.product_type };
          })
        );

        setCheckoutLinks(linksWithProducts);
      } catch (error) {
        console.error('Error fetching checkout links:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCheckoutLinks();
  }, [profile?.brand_id]);

  const getCheckoutUrl = (link: any) => {
    if (link.checkout_url) {
      return link.checkout_url;
    }
    const typeSegment = link.product_type === 'electronics' ? 'electronics/' : '';
    return `https://spenspay.spensit.com/checkout/${typeSegment}${link.brand_id}/${link.product_id}`;
  };

  const copyToClipboard = async (link: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getCheckoutUrl(link);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(link.id);
      toast({
        title: 'Copied!',
        description: 'Checkout link copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive',
      });
    }
  };

  const handleShareLink = async (link: any, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getCheckoutUrl(link);
    const message = `Dear Customer,\n\nPlease place your order through my Spensit checkout link below:\n\n${url}`;

    try {
      // Use Web Share API if available (mobile browsers, some desktop browsers)
      if (navigator.share) {
        await navigator.share({
          title: 'Spensit Checkout Link',
          text: message,
          url: url
        });
      } else {
        // Fallback: Copy to clipboard
        await navigator.clipboard.writeText(message);
        toast({
          title: 'Copied!',
          description: 'Message copied to clipboard',
        });
      }
    } catch (error) {
      // User cancelled or error occurred
      if (error instanceof Error && error.name !== 'AbortError') {
        toast({
          title: 'Error',
          description: 'Failed to share link',
          variant: 'destructive',
        });
      }
    }
  };

  const handleLinkClick = (link: any) => {
    setSelectedLink(link);
    setShowDetailsModal(true);
  };

  const getPrice = (link: any) => {
    if (link.product) {
      return link.product.price || link.product.selling_price || link.product.base_price || 0;
    }
    return 0;
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-gray-400" size={32} />
      </div>
    );
  }

  if (checkoutLinks.length === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingBag className="mx-auto mb-3 text-gray-300" size={48} />
        <p className="text-gray-500 dark:text-gray-400">No checkout links yet</p>
      </div>
    );
  }

  // Group checkout links by date
  const groupedLinks = checkoutLinks.reduce((groups: any, link: any) => {
    const date = new Date(link.created_at || new Date());
    const today = new Date();
    const daysDiff = Math.floor((today.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    let period = 'Earlier';
    if (daysDiff === 0) period = 'Today';
    else if (daysDiff <= 7) period = 'This Week';

    if (!groups[period]) groups[period] = [];
    groups[period].push(link);
    return groups;
  }, {});

  return (
    <div className="space-y-4">
      {['Today', 'This Week', 'Earlier'].map((period) => {
        const periodLinks = groupedLinks[period];
        if (!periodLinks || periodLinks.length === 0) return null;

        return (
          <div key={period}>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
              {period}
            </h3>
            <div className="space-y-2">
              {periodLinks.map((link: any) => (
                <div
                  key={link.id}
                  onClick={() => handleLinkClick(link)}
                  className="py-3 active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    {link.product?.image_url ? (
                      <img
                        src={link.product.image_url}
                        alt={link.product.name}
                        className="w-12 h-12 rounded-xl object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gray-300 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
                        <ShoppingBag className="text-gray-600 dark:text-gray-300" size={20} />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-900 dark:text-white truncate">
                            {link.product?.name || 'Product Not Found'}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            ID: {link.product_id?.slice(0, 8)}... • {formatAmount(getPrice(link))}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          <button
                            onClick={(e) => copyToClipboard(link, e)}
                            className="p-2 hover:bg-gray-300 dark:hover:bg-gray-700 rounded-full transition-colors"
                          >
                            {copiedId === link.id ? (
                              <Check className="text-green-600" size={16} />
                            ) : (
                              <Copy className="text-gray-600 dark:text-gray-400" size={16} />
                            )}
                          </button>
                          <button
                            onClick={(e) => handleShareLink(link, e)}
                            className="p-2 hover:bg-gray-300 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="Share checkout link"
                          >
                            <Send className="text-gray-600 dark:text-gray-400" size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {new Date(link.created_at).toLocaleDateString()}
                        </p>
                        <Badge
                          variant="default"
                          className="text-xs"
                        >
                          Active
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      
      {/* Details Modal for Mobile */}
      <CheckoutLinkDetailsModal
        isOpen={showDetailsModal}
        onClose={() => {
          setShowDetailsModal(false);
          setSelectedLink(null);
        }}
        checkoutLink={selectedLink}
        onUpdate={() => {
          setShowDetailsModal(false);
          setSelectedLink(null);
          onRefresh();
        }}
      />
    </div>
  );
};

export default function InvoicingPage() {
    const { user, profile, brand } = useAuth();
    const { t } = useLanguage();
    const { getCurrencySymbol } = useCurrency();
    const { setHideBottomNav } = useBottomNav();
    const router = useRouter();
    const prefersReducedMotion = useReducedMotion();
    const { theme, mode, getThemeVideoPath } = useTheme();
    const [showInvoiceForm, setShowInvoiceForm] = useState(false);
    const [showPaymentLinkModal, setShowPaymentLinkModal] = useState(false);
    const [showCheckoutLinkModal, setShowCheckoutLinkModal] = useState(false);
    const [showCheckoutDetailsModal, setShowCheckoutDetailsModal] = useState(false);
    const [selectedCheckoutLink, setSelectedCheckoutLink] = useState<any>(null);
    const [showInvoiceDetailsModal, setShowInvoiceDetailsModal] = useState(false);
    const [selectedInvoiceForDetails, setSelectedInvoiceForDetails] = useState<any>(null);
    const [showPaymentLinkDetailsModal, setShowPaymentLinkDetailsModal] = useState(false);
    const [selectedPaymentLinkForDetails, setSelectedPaymentLinkForDetails] = useState<any>(null);
    const [activeTab, setActiveTab] = useState("invoices");
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [isMobile, setIsMobile] = useState(false);
    const isAndroid = Capacitor.getPlatform() === 'android';
    const [showFilterMenu, setShowFilterMenu] = useState(false);
    
    // Check if theme video is active on mobile
    const videoPath = getThemeVideoPath(theme);
    const hasThemeBackground = isMobile && videoPath && theme !== 'none';
    const isDarkMode = mode === 'dark';

    // Check for mobile viewport
    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        
        checkMobile();
        window.addEventListener('resize', checkMobile);
        
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Hide bottom nav when any modal is open
    useEffect(() => {
        const anyModalOpen = showInvoiceForm || showPaymentLinkModal || showCheckoutLinkModal || 
                           showInvoiceDetailsModal || showPaymentLinkDetailsModal;
        
        if (anyModalOpen && isMobile) {
            setHideBottomNav(true);
        } else {
            setHideBottomNav(false);
        }

        // Cleanup: restore bottom nav when component unmounts
        return () => {
            setHideBottomNav(false);
        };
    }, [showInvoiceForm, showPaymentLinkModal, showCheckoutLinkModal, 
        showInvoiceDetailsModal, showPaymentLinkDetailsModal, isMobile, setHideBottomNav]);

    // Auth and redirect handling is now done by OptimizedRouteProtection

    // Simplified data fetching without complex hooks
    const fetchInvoices = useCallback(async () => {
        if (!profile?.brand_id) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('invoices')
                .select('*')
                .eq('brand_id', profile.brand_id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            setInvoices(data || []);
        } catch (error) {
            console.error('Error fetching invoices:', error);
            toast({
                title: "Error",
                description: `Failed to fetch invoices: ${error instanceof Error ? error.message : 'Unknown error'}`,
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    }, [profile?.brand_id, toast]);

    useEffect(() => {
        fetchInvoices();
    }, [fetchInvoices, refreshTrigger]);

    // Calculate analytics
    const analytics = React.useMemo(() => {
        const total = invoices.reduce((sum, inv) => sum + Number(inv.price), 0);
        const paid = invoices.filter(inv => inv.status === 'Paid');
        const pending = invoices.filter(inv => inv.status === 'Pending' || inv.status === 'Due');
        const overdue = invoices.filter(inv => {
            if (inv.status !== 'Due') return false;
            const dueDate = new Date(inv.due_date || inv.created_at || new Date());
            return dueDate < new Date();
        });

        return {
            totalRevenue: total,
            paidAmount: paid.reduce((sum, inv) => sum + Number(inv.price), 0),
            pendingAmount: pending.reduce((sum, inv) => sum + Number(inv.price), 0),
            overdueCount: overdue.length,
            totalInvoices: invoices.length,
            paidInvoices: paid.length
        };
    }, [invoices]);

    const handleCreateInvoice = () => setShowInvoiceForm(true);
    const handleCreatePaymentLink = () => setShowPaymentLinkModal(true);
    const handleCreateCheckoutLink = () => setShowCheckoutLinkModal(true);
    const handleSuccess = () => setRefreshTrigger(prev => prev + 1);

    // Auth checks are now handled by OptimizedRouteProtection

    // Mobile-specific Revolut-style UI
    if (isMobile) {
        const headerOffsetStyle = isAndroid ? { paddingTop: '20%' } : {};
        // Optimized 120fps animation configuration
        const smoothTransition = {
            type: 'spring' as const,
            stiffness: 300,
            damping: 30,
            mass: 0.5,
        };

        // Animation variants for cards coming from different directions
        const cardVariants = {
            hidden: (direction: 'top' | 'bottom' | 'left' | 'right') => {
                if (prefersReducedMotion) {
                    return { opacity: 0 };
                }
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

        return (
            <AdminLayout>
                <div className={`min-h-screen ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}`}>
                    {hasThemeBackground ? (
                        <motion.div 
                            className="sticky top-0 z-10 mx-4 mt-4 mb-4"
                            initial={{ opacity: 0, y: -20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ ...smoothTransition, delay: 0 }}
                            style={{ willChange: 'transform, opacity', ...headerOffsetStyle }}
                        >
                            {/* Mobile Header */}
                            <div className="px-6 pt-6 pb-2" style={headerOffsetStyle}>
                                <div className="flex items-center justify-between mb-3">
                                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('invoicing.invoices')}</h1>
                                    <Button 
                                        variant="ghost" 
                                        size="sm"
                                        onClick={() => setShowFilterMenu(!showFilterMenu)}
                                        className="rounded-full w-10 h-10 p-0"
                                    >
                                        <Filter size={20} />
                                    </Button>
                                </div>
                                
                                {/* Search Bar */}
                                <motion.div 
                                    className="relative mb-0"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ ...smoothTransition, delay: 0.1 }}
                                    style={{ willChange: 'transform, opacity' }}
                                >
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                    <Input
                                        placeholder={t('invoicing.search')}
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 bg-gray-400 dark:bg-gray-800 border-0 rounded-full h-11"
                                    />
                                </motion.div>

                                {/* Filter Dropdown */}
                                <AnimatePresence mode="wait">
                                    {showFilterMenu && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0, y: -10 }}
                                            animate={{ opacity: 1, height: "auto", y: 0 }}
                                            exit={{ opacity: 0, height: 0, y: -10 }}
                                            transition={{
                                                duration: 0.2,
                                                ease: [0.4, 0, 0.2, 1],
                                                opacity: { duration: 0.15 },
                                                height: { duration: 0.2 }
                                            }}
                                            className="overflow-hidden"
                                        >
                                            <div className="mt-3 p-3 bg-gray-400 dark:bg-gray-800 rounded-xl">
                                                <motion.p
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    transition={{ delay: 0.05, duration: 0.15 }}
                                                    className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2"
                                                >
                                                    {t('invoicing.filterByStatus')}
                                                </motion.p>
                                                <div className="flex flex-wrap gap-2">
                                                    {['all', 'paid', 'pending', 'overdue'].map((filter, index) => (
                                                        <motion.button
                                                            key={filter}
                                                            initial={{ opacity: 0, scale: 0.9 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            transition={{
                                                                delay: 0.1 + (index * 0.03),
                                                                duration: 0.2,
                                                                ease: [0.4, 0, 0.2, 1]
                                                            }}
                                                            onClick={() => {
                                                                setStatusFilter(filter);
                                                                setShowFilterMenu(false);
                                                            }}
                                                            className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                                                                statusFilter === filter
                                                                    ? "bg-gray-800 dark:bg-gray-700 text-white"
                                                                    : "bg-gray-600 dark:bg-gray-700 text-white"
                                                            }`}
                                                            whileTap={{ scale: 0.95 }}
                                                        >
                                                            {t(`invoicing.${filter}`)}
                                                        </motion.button>
                                                    ))}
                                                </div>
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>

                            {/* Action Buttons */}
                            <motion.div 
                                className="px-4 pt-6 pb-4"
                                custom="bottom"
                                variants={cardVariants}
                                initial="hidden"
                                animate="visible"
                                transition={{ ...smoothTransition, delay: 0.2 }}
                                style={{ willChange: 'transform, opacity' }}
                            >
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={handleCreateInvoice}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.newInvoice')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleCreateCheckoutLink}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.checkoutLink')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleCreatePaymentLink}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.paymentLink')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Upload size={18} />
                                        {t('invoicing.import')}
                                    </Button>
                                </div>
                            </motion.div>

                            {/* Toggle Tabs */}
                            <motion.div 
                                className="px-4 pt-2 pb-6"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...smoothTransition, delay: 0.25 }}
                                style={{ willChange: 'transform, opacity' }}
                            >
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setActiveTab("invoices")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "invoices"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.invoices')}
                                    </button>
                                    <button
                                        onClick={() => setActiveTab("payment-links")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "payment-links"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.paymentLinks')}
                                    </button>
                                    <button
                                        onClick={() => setActiveTab("checkout-links")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "checkout-links"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.checkoutLinks')}
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    ) : (
                        <>
                            {/* Mobile Header - Revolut Style */}
                            <motion.div 
                                className="sticky top-0 z-10"
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...smoothTransition, delay: 0 }}
                                style={{ willChange: 'transform, opacity', ...headerOffsetStyle }}
                            >
                                <div className="px-6 pt-1 pb-2" style={headerOffsetStyle}>
                                    <div className="flex items-center justify-between mb-3">
                                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('invoicing.invoices')}</h1>
                                        <Button 
                                            variant="ghost" 
                                            size="sm"
                                            onClick={() => setShowFilterMenu(!showFilterMenu)}
                                            className="rounded-full w-10 h-10 p-0"
                                        >
                                            <Filter size={20} />
                                        </Button>
                                    </div>
                                    
                                    {/* Search Bar */}
                                    <motion.div 
                                        className="relative mb-0"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ ...smoothTransition, delay: 0.1 }}
                                        style={{ willChange: 'transform, opacity' }}
                                    >
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                                        <Input
                                            placeholder={t('invoicing.search')}
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="pl-10 bg-gray-100 border-0 rounded-full h-11"
                                        />
                                    </motion.div>

                                    {/* Filter Dropdown */}
                                    <AnimatePresence mode="wait">
                                        {showFilterMenu && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0, y: -10 }}
                                                animate={{ opacity: 1, height: "auto", y: 0 }}
                                                exit={{ opacity: 0, height: 0, y: -10 }}
                                                transition={{
                                                    duration: 0.2,
                                                    ease: [0.4, 0, 0.2, 1],
                                                    opacity: { duration: 0.15 },
                                                    height: { duration: 0.2 }
                                                }}
                                                className="overflow-hidden"
                                            >
                                                <div className="mt-3 p-3 bg-gray-400 dark:bg-gray-800 rounded-xl">
                                                    <motion.p
                                                        initial={{ opacity: 0 }}
                                                        animate={{ opacity: 1 }}
                                                        transition={{ delay: 0.05, duration: 0.15 }}
                                                        className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2"
                                                    >
                                                        {t('invoicing.filterByStatus')}
                                                    </motion.p>
                                                    <div className="flex flex-wrap gap-2">
                                                        {['all', 'paid', 'pending', 'overdue'].map((filter, index) => (
                                                            <motion.button
                                                                key={filter}
                                                                initial={{ opacity: 0, scale: 0.9 }}
                                                                animate={{ opacity: 1, scale: 1 }}
                                                                transition={{
                                                                    delay: 0.1 + (index * 0.03),
                                                                    duration: 0.2,
                                                                    ease: [0.4, 0, 0.2, 1]
                                                                }}
                                                                onClick={() => {
                                                                    setStatusFilter(filter);
                                                                    setShowFilterMenu(false);
                                                                }}
                                                                className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                                                                    statusFilter === filter
                                                                        ? "bg-gray-900 text-white"
                                                                        : "bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
                                                                }`}
                                                                whileTap={{ scale: 0.95 }}
                                                            >
                                                                {t(`invoicing.${filter}`)}
                                                            </motion.button>
                                                        ))}
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </motion.div>

                            {/* Action Buttons */}
                            <motion.div 
                                className="px-4 pt-6 pb-4"
                                custom="bottom"
                                variants={cardVariants}
                                initial="hidden"
                                animate="visible"
                                transition={{ ...smoothTransition, delay: 0.2 }}
                                style={{ willChange: 'transform, opacity' }}
                            >
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        variant="outline"
                                        onClick={handleCreateInvoice}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.newInvoice')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleCreateCheckoutLink}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.checkoutLink')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={handleCreatePaymentLink}
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Plus size={18} />
                                        {t('invoicing.paymentLink')}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-12 gap-2 rounded-full border-0 bg-gray-700 dark:bg-gray-800 text-white font-medium hover:bg-gray-800 dark:hover:bg-gray-700"
                                    >
                                        <Upload size={18} />
                                        {t('invoicing.import')}
                                    </Button>
                                </div>
                            </motion.div>

                            {/* Toggle Tabs */}
                            <motion.div 
                                className="px-4 pt-2 pb-4"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ ...smoothTransition, delay: 0.25 }}
                                style={{ willChange: 'transform, opacity' }}
                            >
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setActiveTab("invoices")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "invoices"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.invoices')}
                                    </button>
                                    <button
                                        onClick={() => setActiveTab("payment-links")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "payment-links"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.paymentLinks')}
                                    </button>
                                    <button
                                        onClick={() => setActiveTab("checkout-links")}
                                        className={`flex-1 py-2 px-3 rounded-full text-xs font-medium transition-all ${
                                            activeTab === "checkout-links"
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-300 dark:bg-gray-800 text-gray-600 dark:text-gray-400"
                                        }`}
                                    >
                                        {t('invoicing.checkoutLinks')}
                                    </button>
                                </div>
                            </motion.div>
                        </>
                    )}

                    {/* Content Area */}
                    <motion.div 
                        className="px-4 py-4"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ ...smoothTransition, delay: 0.25 }}
                        style={{ willChange: 'opacity' }}
                    >
                        <div className="backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-3xl p-4 border-0">
                        {activeTab === "invoices" ? (
                            <div className="space-y-4">
                                {loading ? (
                                    <div className="flex justify-center py-12">
                                        <Loader2 className="animate-spin text-gray-400" size={32} />
                                    </div>
                                ) : invoices.length === 0 ? (
                                    <div className="text-center py-12">
                                        <FileText className="mx-auto mb-3 text-gray-300" size={48} />
                                        <p className="text-gray-500 dark:text-gray-400">{t('invoicing.noInvoicesYet')}</p>
                                        <Button
                                            onClick={handleCreateInvoice}
                                            className="mt-4 rounded-full"
                                        >
                                            {t('invoicing.createFirstInvoice')}
                                        </Button>
                                    </div>
                                ) : (
                                    <>
                                        {/* Group invoices by status/date */}
                                        {[t('invoicing.today'), t('invoicing.thisWeek'), t('invoicing.earlier')].map((period) => {
                                            const periodInvoices = invoices.filter(invoice => {
                                                // Apply search filter
                                                const matchesSearch = searchTerm === "" || 
                                                    invoice.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                                    invoice.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());
                                                
                                                if (!matchesSearch) return false;

                                                // Apply status filter
                                                if (statusFilter !== "all" && invoice.status?.toLowerCase() !== statusFilter.toLowerCase()) {
                                                    return false;
                                                }

                                                const invoiceDate = new Date(invoice.created_at || new Date());
                                                const today = new Date();
                                                const daysDiff = Math.floor((today.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24));
                                                
                                                if (period === t('invoicing.today')) return daysDiff === 0;
                                                if (period === t('invoicing.thisWeek')) return daysDiff > 0 && daysDiff <= 7;
                                                return daysDiff > 7;
                                            });

                                            if (periodInvoices.length === 0) return null;

                                            return (
                                                <div key={period}>
                                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                                                        {period}
                                                    </h3>
                                                    <div className="space-y-2">
                                                        {periodInvoices.map((invoice, index) => (
                                                            <motion.div
                                                                key={invoice.id}
                                                                onClick={() => {
                                                                    setSelectedInvoiceForDetails(invoice);
                                                                    setShowInvoiceDetailsModal(true);
                                                                }}
                                                                className="py-3 active:scale-[0.98] transition-transform cursor-pointer"
                                                                initial={{ opacity: 0, y: 20 }}
                                                                animate={{ opacity: 1, y: 0 }}
                                                                transition={{ ...smoothTransition, delay: 0.3 + (index * 0.05) }}
                                                                style={{ willChange: 'transform, opacity' }}
                                                            >
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-8 h-8 bg-gray-300 dark:bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                                                                        <FileText className="text-gray-600 dark:text-gray-300 flex-shrink-0" size={20} />
                                                                    </div>
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="flex items-center justify-between">
                                                                            <p className="font-semibold text-gray-900 dark:text-white truncate">
                                                                                {invoice.invoice_number || `INV-${invoice.id?.slice(0, 8)}`}
                                                                            </p>
                                                                            <p className="font-semibold text-gray-900 dark:text-white">
                                                                                {getCurrencySymbol()}{Number(invoice.price).toLocaleString()}
                                                                            </p>
                                                                        </div>
                                                                        <div className="flex items-center justify-between mt-1">
                                                                            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                                                                                {invoice.customer_name || t('invoicing.noCustomerName')}
                                                                            </p>
                                                                            <Badge
                                                                                variant={
                                                                                    invoice.status === 'Paid' ? 'default' :
                                                                                    invoice.status === 'Pending' ? 'secondary' : 'destructive'
                                                                                }
                                                                                className="text-xs"
                                                                            >
                                                                                {invoice.status}
                                                                            </Badge>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        ))}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </>
                                )}
                            </div>
                        ) : activeTab === "payment-links" ? (
                            <MobilePaymentLinksView 
                                onRefresh={handleSuccess} 
                                onSelectLink={(link) => {
                                    setSelectedPaymentLinkForDetails(link);
                                    setShowPaymentLinkDetailsModal(true);
                                }}
                            />
                        ) : (
                            <MobileCheckoutLinksView onRefresh={handleSuccess}                             />
                        )}
                        </div>
                    </motion.div>
                </div>

                {/* Modals */}
                {showInvoiceForm && (
                    <MobileInvoiceForm
                        isOpen={showInvoiceForm}
                        onClose={() => setShowInvoiceForm(false)}
                        onSuccess={handleSuccess}
                    />
                )}

                {showPaymentLinkModal && (
                    <MobilePaymentLinkModal
                        isOpen={showPaymentLinkModal}
                        onClose={() => setShowPaymentLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                )}

                {showCheckoutLinkModal && (
                    <MobileCreateCheckoutLinkModal
                        isOpen={showCheckoutLinkModal}
                        onClose={() => setShowCheckoutLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                )}

                {/* Invoice Details Modal */}
                {selectedInvoiceForDetails && (
                    <MobileInvoiceDetails
                        invoice={selectedInvoiceForDetails}
                        isOpen={showInvoiceDetailsModal}
                        onClose={() => {
                            setShowInvoiceDetailsModal(false);
                            setSelectedInvoiceForDetails(null);
                        }}
                        onUpdate={() => {
                            handleSuccess();
                            setShowInvoiceDetailsModal(false);
                            setSelectedInvoiceForDetails(null);
                        }}
                    />
                )}

                {/* Payment Link Details Modal */}
                {selectedPaymentLinkForDetails && (
                    <MobilePaymentLinkDetails
                        paymentLink={selectedPaymentLinkForDetails}
                        isOpen={showPaymentLinkDetailsModal}
                        onClose={() => {
                            setShowPaymentLinkDetailsModal(false);
                            setSelectedPaymentLinkForDetails(null);
                        }}
                        onUpdate={() => {
                            handleSuccess();
                            setShowPaymentLinkDetailsModal(false);
                            setSelectedPaymentLinkForDetails(null);
                        }}
                    />
                )}
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <style>{`
                @keyframes fade-in-up {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in-up {
                    animation: fade-in-up 0.6s ease-out forwards;
                    opacity: 0;
                }
            `}</style>
            
            <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
                <div className="max-w-screen-2xl mx-auto p-6 space-y-8">
                    
                    {/* Enhanced Page Header */}
                    <FadeInUp className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm">
                        <div className="p-8">
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                                <div className="space-y-2">
                                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
                                        {t('invoicing.title')}
                                    </h1>
                                    <p className="text-gray-600 text-lg">
                                        {t('invoicing.subtitle')}
                                    </p>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-3">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                                        <Input
                                            placeholder={t('invoicing.searchInvoices')}
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            className="pl-10 w-64 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 rounded-full"
                                        />
                                    </div>
                                    
                                    <Button variant="outline" size="default" className="gap-2 rounded-full">
                                        <Upload size={16} />
                                        {t('invoicing.import')}
                                    </Button>
                                    
                                    <Button variant="outline" size="default" className="gap-2 rounded-full">
                                        <Download size={16} />
                                        {t('invoicing.export')}
                                    </Button>
                                    
                                    <Button 
                                        onClick={handleCreateCheckoutLink}
                                        variant="outline" 
                                        className="gap-2 border-emerald-200 text-emerald-600 hover:bg-emerald-50 rounded-full"
                                    >
                                        <Plus size={16} />
                                        {t('invoicing.checkoutLink')}
                                    </Button>
                                    
                                    <Button 
                                        onClick={handleCreatePaymentLink}
                                        variant="outline" 
                                        className="gap-2 border-blue-200 text-blue-600 hover:bg-blue-50 rounded-full"
                                    >
                                        <Plus size={16} />
                                        {t('invoicing.paymentLink')}
                                    </Button>
                                    
                                    <Button 
                                        onClick={handleCreateInvoice}
                                        className="gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-md rounded-full"
                                    >
                                        <Plus size={16} />
                                        {t('invoicing.newInvoice')}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </FadeInUp>

                    {/* Analytics Dashboard */}
                    <FadeInUp delay={100}>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <MetricCard
                                title={t('invoicing.totalRevenue')}
                                value={`${getCurrencySymbol()}${analytics.totalRevenue.toLocaleString()}`}
                                change="+12.5%"
                                trend="up"
                                icon={DollarSign}
                                color="blue"
                            />
                            <MetricCard
                                title={t('invoicing.paidThisMonth')}
                                value={`${getCurrencySymbol()}${analytics.paidAmount.toLocaleString()}`}
                                change="+8.2%"
                                trend="up"
                                icon={TrendingUp}
                                color="emerald"
                            />
                            <MetricCard
                                title={t('invoicing.outstanding')}
                                value={`${getCurrencySymbol()}${analytics.pendingAmount.toLocaleString()}`}
                                change="-3.1%"
                                trend="down"
                                icon={Clock}
                                color="amber"
                            />
                            <MetricCard
                                title={t('invoicing.overdueInvoices')}
                                value={analytics.overdueCount}
                                change={analytics.overdueCount > 5 ? "High" : "Normal"}
                                trend={analytics.overdueCount > 5 ? "down" : "neutral"}
                                icon={AlertTriangle}
                                color="red"
                            />
                        </div>
                    </FadeInUp>

                    {/* Main Content with Tabs */}
                    <FadeInUp delay={200}>
                        <Card className="border-gray-100 dark:border-gray-700 shadow-sm rounded-2xl">
                            <Tabs value={activeTab} onValueChange={setActiveTab}>
                                <CardHeader className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                                    <div className="flex flex-col gap-4">
                                        {/* Tabs - Full width on mobile, scrollable */}
                                        <div className="w-full overflow-x-auto">
                                            <TabsList className="inline-flex w-full md:w-auto min-w-full md:min-w-0">
                                                <TabsTrigger value="invoices" className="gap-1 md:gap-2 flex-1 md:flex-none whitespace-nowrap">
                                                    <FileText size={14} className="md:w-4 md:h-4" />
                                                    <span className="hidden sm:inline">{t('invoicing.invoices')}</span>
                                                    <span className="sm:hidden">{t('invoicing.inv')}</span>
                                                    <Badge variant="secondary" className="ml-1 text-xs">
                                                        {analytics.totalInvoices}
                                                    </Badge>
                                                </TabsTrigger>
                                                <TabsTrigger value="payment-links" className="gap-1 md:gap-2 flex-1 md:flex-none whitespace-nowrap">
                                                    <DollarSign size={14} className="md:w-4 md:h-4" />
                                                    <span className="hidden sm:inline">{t('invoicing.paymentLinks')}</span>
                                                    <span className="sm:hidden">{t('invoicing.pay')}</span>
                                                </TabsTrigger>
                                                <TabsTrigger value="checkout-links" className="gap-1 md:gap-2 flex-1 md:flex-none whitespace-nowrap">
                                                    <ShoppingBag size={14} className="md:w-4 md:h-4" />
                                                    <span className="hidden sm:inline">{t('invoicing.checkoutLinks')}</span>
                                                    <span className="sm:hidden">{t('invoicing.check')}</span>
                                                </TabsTrigger>
                                                <TabsTrigger value="transactions" className="gap-1 md:gap-2 flex-1 md:flex-none whitespace-nowrap">
                                                    <TrendingUp size={14} className="md:w-4 md:h-4" />
                                                    <span className="hidden sm:inline">{t('invoicing.transactions')}</span>
                                                    <span className="sm:hidden">{t('invoicing.trans')}</span>
                                                </TabsTrigger>
                                            </TabsList>
                                        </div>
                                        
                                        {/* Filter Controls - Stack on mobile */}
                                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                                <SelectTrigger className="w-full sm:w-[140px]">
                                                    <SelectValue placeholder={t('invoicing.allStatuses')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">{t('invoicing.allStatuses')}</SelectItem>
                                                    <SelectItem value="paid">{t('invoicing.paid')}</SelectItem>
                                                    <SelectItem value="pending">{t('invoicing.pending')}</SelectItem>
                                                    <SelectItem value="overdue">{t('invoicing.overdue')}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            
                                            <Button variant="outline" size="sm" className="gap-2 w-full sm:w-auto">
                                                <Filter size={14} />
                                                <span>{t('invoicing.filter')}</span>
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="p-0">
                                    <TabsContent value="invoices" className="m-0">
                                        <EnhancedInvoiceList
                                            invoices={invoices}
                                            loading={loading}
                                            searchTerm={searchTerm}
                                            statusFilter={statusFilter}
                                            onRefresh={handleSuccess}
                                        />
                                    </TabsContent>

                                    <TabsContent value="payment-links" className="m-0">
                                        <EnhancedPaymentLinksTable
                                            refresh={refreshTrigger > 0}
                                            onRefresh={handleSuccess}
                                        />
                                    </TabsContent>

                                    <TabsContent value="checkout-links" className="m-0">
                                        <EnhancedCheckoutLinksTable
                                            refresh={refreshTrigger > 0}
                                            onRefresh={handleSuccess}
                                            onViewDetails={(link) => {
                                                setSelectedCheckoutLink(link);
                                                setShowCheckoutDetailsModal(true);
                                            }}
                                        />
                                    </TabsContent>

                                    <TabsContent value="transactions" className="m-0">
                                        <EnhancedTransactionsTable
                                            refresh={refreshTrigger > 0}
                                            onRefresh={handleSuccess}
                                        />
                                    </TabsContent>
                                </CardContent>
                            </Tabs>
                        </Card>
                    </FadeInUp>
                </div>
            </div>

            {/* Modals */}
            {showInvoiceForm && (
                <InvoiceForm
                    onClose={() => setShowInvoiceForm(false)}
                    onSuccess={handleSuccess}
                />
            )}

            {showPaymentLinkModal && (
                isMobile ? (
                    <MobilePaymentLinkModal
                        isOpen={showPaymentLinkModal}
                        onClose={() => setShowPaymentLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                ) : (
                    <PaymentLinkModal
                        onClose={() => setShowPaymentLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                )
            )}

            {showCheckoutLinkModal && (
                isMobile ? (
                    <MobileCreateCheckoutLinkModal
                        isOpen={showCheckoutLinkModal}
                        onClose={() => setShowCheckoutLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                ) : (
                    <CreateCheckoutLinkModal
                        onClose={() => setShowCheckoutLinkModal(false)}
                        onSuccess={handleSuccess}
                    />
                )
            )}

            {/* Checkout Link Details Modal */}
            <CheckoutLinkDetailsModal
                isOpen={showCheckoutDetailsModal}
                onClose={() => {
                    setShowCheckoutDetailsModal(false);
                    setSelectedCheckoutLink(null);
                }}
                checkoutLink={selectedCheckoutLink}
                onUpdate={() => {
                    setShowCheckoutDetailsModal(false);
                    setSelectedCheckoutLink(null);
                    handleSuccess();
                }}
            />
        </AdminLayout>
    );
} 