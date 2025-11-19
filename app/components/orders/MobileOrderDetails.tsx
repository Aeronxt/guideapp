'use client'

import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { 
  ArrowLeft, 
  Package, 
  User, 
  MapPin, 
  Phone, 
  Mail,
  Calendar,
  DollarSign,
  CreditCard,
  Truck,
  FileText,
  Check,
  Clock,
  XCircle,
  AlertTriangle,
  Tag,
  Hash,
  Palette,
  Ruler,
  ShoppingBag
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/contexts/CurrencyContext';
import { supabase } from '@/integrations/supabase/client';
import { MobileFulfillmentFlow } from '@/app/components/orders/MobileFulfillmentFlow';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

type Order = {
  id: string;
  customer_name?: string | null;
  customer_email?: string | null;
  phone_number?: string | null;
  address?: string | null;
  product_name?: string | null;
  product_sku?: string | null;
  quantity?: number | null;
  size?: string | null;
  color?: string | null;
  amount?: number | null;
  payment_method?: string | null;
  payment_status?: string | null;
  order_status?: string | null;
  coupon_code?: string | null;
  created_at?: string | null;
  tracking_number?: string | null;
  transaction_id?: string | null;
  shipping_method?: string | null;
  custom_variation_data?: any | null;
};

interface MobileOrderDetailsProps {
  order: Order;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdate: (orderId: string, newStatus: string) => void;
  onDelete: (orderId: string) => void;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const MobileOrderDetails: React.FC<MobileOrderDetailsProps> = ({
  order,
  isOpen,
  onClose,
  onStatusUpdate,
  onDelete
}) => {
  const { formatAmount, getCurrencySymbol } = useCurrency();
  const [verifying, setVerifying] = useState(false);
  const [localPaymentStatus, setLocalPaymentStatus] = useState(order.payment_status);
  const [localOrderStatus, setLocalOrderStatus] = useState(order.order_status);
  const [openFulfillment, setOpenFulfillment] = useState(false);
  const { profile, user } = useAuth();
  const [product, setProduct] = useState<any>(null);
  const [loadingProduct, setLoadingProduct] = useState(false);
  const [isElectronics, setIsElectronics] = useState(false);
  const [variantDetails, setVariantDetails] = useState<any>(null);

  const openShippingLink = async () => {
    if (!profile?.brand_id || !user?.id) {
      return;
    }
    const brandId = profile.brand_id;
    const userId = user.id;
    const shippingUrl = `https://my.spensit.com/shipping/app/view/${brandId}/${userId}`;
    try {
      if (Capacitor.isNativePlatform()) {
        await Browser.open({ url: shippingUrl, presentationStyle: 'popover', toolbarColor: '#ffffff' });
      } else if (typeof window !== 'undefined') {
        window.open(shippingUrl, '_blank');
      }
    } catch (e) {
      if (typeof window !== 'undefined') {
        window.open(shippingUrl, '_system');
      }
    }
  };
  const x = useMotionValue(0);
  const opacity = useTransform(x, [0, 200], [1, 0.5]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 150) {
      onClose();
    }
  };

  const getStatusColor = (status: string | null | undefined) => {
    const colors = {
      completed: "bg-green-500",
      delivered: "bg-green-500",
      processing: "bg-blue-500",
      shipped: "bg-blue-500",
      pending: "bg-yellow-500",
      pending_payment: "bg-yellow-500",
      cancelled: "bg-red-500"
    };
    return colors[status as keyof typeof colors] || "bg-gray-500";
  };

  const getStatusIcon = (status: string | null | undefined) => {
    const icons = {
      completed: Check,
      delivered: Check,
      processing: Clock,
      shipped: Truck,
      pending: Clock,
      pending_payment: Clock,
      cancelled: XCircle
    };
    const Icon = icons[status as keyof typeof icons] || Clock;
    return Icon;
  };

  // Fetch product data to get VAT information and determine product type
  useEffect(() => {
    const fetchProduct = async () => {
      if (!order.product_sku || !profile?.brand_id) return;
      
      setLoadingProduct(true);
      try {
        // First try to fetch from clothes table
        const { data: clothesData, error: clothesError } = await supabase
          .from('clothes')
          .select('id, sku, vat, vat_inclusive, original_price, selling_price')
          .eq('brand_id', profile.brand_id)
          .eq('sku', order.product_sku)
          .single();
        
        if (!clothesError && clothesData) {
          setProduct(clothesData);
          setIsElectronics(false);
          setVariantDetails(null);
          return;
        }

        // If not found in clothes, try products table (electronics)
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('id, sku, vat, vat_inclusive, base_price, selling_price')
          .eq('brand_id', profile.brand_id)
          .eq('sku', order.product_sku)
          .single();
        
        if (!productsError && productsData) {
          setProduct(productsData);
          setIsElectronics(true);
          
          // Fetch variant details if it's an electronic item
          // Check if custom_variation_data exists in order first
          if (order.custom_variation_data) {
            setVariantDetails(order.custom_variation_data);
          } else {
            // Try to fetch variant based on SKU variant or product_id
            // If the order has a variant SKU, try to match it exactly
            let variantData = null;
            
            // Ensure productsData has id before using it
            const productId = (productsData as any).id;
            if (productId) {
              // Try to find variant by matching SKU pattern or product_id
              const { data: variants } = await supabase
                .from('product_variants' as any)
                .select('color, storage_capacity, ram, price, sku_variant, product_id')
                .eq('product_id', productId)
                .limit(10);
              
              if (variants && variants.length > 0) {
                // If we have multiple variants, try to match by size/color from order if available
                // Otherwise, use the first variant as fallback
                if (order.size || order.color) {
                  variantData = variants.find((v: any) => 
                    (order.size && v.storage_capacity === order.size) ||
                    (order.color && v.color === order.color)
                  ) || variants[0];
                } else {
                  variantData = variants[0];
                }
              }
            }
            
            if (variantData) {
              setVariantDetails(variantData);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching product:', error);
      } finally {
        setLoadingProduct(false);
      }
    };

    if (isOpen && order.product_sku) {
      fetchProduct();
    }
  }, [isOpen, order.product_sku, order.custom_variation_data, profile?.brand_id]);

  const getPaymentStatusColor = (status: string | null | undefined) => {
    const colors = {
      completed: "text-green-600 bg-green-50",
      paid: "text-green-600 bg-green-50",
      pending: "text-yellow-600 bg-yellow-50",
      pending_payment: "text-yellow-600 bg-yellow-50",
      failed: "text-red-600 bg-red-50"
    };
    return colors[status as keyof typeof colors] || "text-gray-600 bg-gray-50";
  };

  if (!isOpen) return null;

  const StatusIcon = getStatusIcon(localOrderStatus);

  const isManualPaymentMethod = (method?: string | null) => {
    if (!method) return false;
    const manual = new Set(['bkash', 'nagad', 'rocket', 'bank_transfer', 'payid', 'pathaopay']);
    return manual.has(method);
  };

  const handleVerifyPayment = async () => {
    try {
      setVerifying(true);
      const { error } = await supabase
        .from('orders')
        .update({ payment_status: 'completed' })
        .eq('id', order.id);
      if (error) throw error;
      setLocalPaymentStatus('completed');

      // If order status not yet advanced, move to processing so card shows Ready to Ship
      if (!localOrderStatus || localOrderStatus === 'pending' || localOrderStatus === 'pending_payment') {
        const { error: statusErr } = await supabase
          .from('orders')
          .update({ order_status: 'processing' })
          .eq('id', order.id);
        if (!statusErr) {
          setLocalOrderStatus('processing');
          onStatusUpdate(order.id, 'processing');
        }
      }
    } catch (e) {
      console.error('Verify payment failed', e);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 top-0 left-0 right-0 bottom-0 bg-gray-50 z-[9999] flex flex-col"
      style={{ 
        fontFamily: 'Aeonik Pro, sans-serif',
        width: '100vw',
        height: '100vh',
        margin: 0,
        padding: 0,
        x,
        opacity
      }}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={swiftTransition}
      drag="x"
      dragConstraints={{ left: 0, right: 300 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
    >
      {/* Header */}
      <motion.div 
        className="bg-transparent"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-4 pt-6 pb-4">
          {/* Swipe indicator */}
          <div className="flex justify-center mb-3">
            <div className="w-10 h-1 bg-gray-300 rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <motion.button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-lg font-bold text-gray-900">Order Details</h1>
            <div className="w-10" /> {/* Spacer */}
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
        
        {/* Verify Payment Banner (manual methods pending) */}
        {isManualPaymentMethod(order.payment_method) && (localPaymentStatus === 'pending' || localPaymentStatus === 'pending_payment') && (
          <motion.div
            className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={swiftTransition}
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-800">Payment requires manual verification</p>
              <p className="text-xs text-amber-700 mt-1">Transaction ID: {order.transaction_id || 'N/A'}</p>
            </div>
            <Button
              size="sm"
              className="rounded-full"
              onClick={handleVerifyPayment}
              disabled={verifying}
            >
              {verifying ? 'Verifying…' : 'Verify Payment'}
            </Button>
          </motion.div>
        )}

        {/* Order Status Card */}
        <motion.div
          className="bg-white rounded-3xl p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.1 }}
        >
          <div className="flex items-center gap-4">
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", getStatusColor(localOrderStatus))}>
              <StatusIcon className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-500">Order Status</p>
              <h2 className="text-xl font-bold text-gray-900 capitalize">
                {(localOrderStatus === 'shipped' || localOrderStatus === 'delivered' || localOrderStatus === 'completed')
                  ? `Shipped${order.shipping_method ? ` via ${order.shipping_method}` : ''}`
                  : (localPaymentStatus === 'completed' || order.payment_method === 'cash_on_delivery' || localOrderStatus === 'processing')
                    ? 'Ready to Ship'
                    : (localOrderStatus || 'N/A')}
              </h2>
            </div>
          </div>
          
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-500 mb-1">Order Number</p>
              <p className="font-semibold text-gray-900">#{order.tracking_number || order.id?.slice(-8)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Date</p>
              <p className="font-semibold text-gray-900">
                {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
              </p>
            </div>
          </div>

          {(localOrderStatus === 'shipped' || localOrderStatus === 'delivered' || localOrderStatus === 'completed') && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">Tracking Number</p>
                <p className="font-semibold text-gray-900 break-all">{order.tracking_number || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Shipping Method</p>
                <p className="font-semibold text-gray-900 capitalize">{order.shipping_method || 'N/A'}</p>
              </div>
            </div>
          )}

          {(localPaymentStatus === 'completed' || order.payment_method === 'cash_on_delivery' || localOrderStatus === 'processing') &&
           !(localOrderStatus === 'shipped' || localOrderStatus === 'delivered' || localOrderStatus === 'completed') && (
            <div className="mt-4">
              <Button
                className="w-full h-12 rounded-xl bg-black text-white hover:bg-gray-800"
                onClick={openShippingLink}
              >
                Ship Order
              </Button>
            </div>
          )}
        </motion.div>

        {/* Product Details */}
        <motion.div
          className="bg-white rounded-3xl p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.2 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <ShoppingBag className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-bold text-gray-900">Product Details</h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Package className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Product</p>
                <p className="font-medium text-gray-900">{order.product_name || 'N/A'}</p>
              </div>
            </div>

            {order.product_sku && (
              <div className="flex items-start gap-3">
                <Hash className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-gray-500">SKU</p>
                  <p className="font-medium text-gray-900">{order.product_sku}</p>
                </div>
              </div>
            )}

            {/* Quantity - always shown */}
            <div className="flex items-start gap-3">
              <Tag className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Quantity</p>
                <p className="font-medium text-gray-900">{order.quantity || 1}</p>
              </div>
            </div>

            {/* Variant Information - Different display for electronics vs clothes */}
            {isElectronics && variantDetails && Object.keys(variantDetails).length > 0 ? (
              <div className="space-y-2 pt-2 border-t border-gray-100">
                <p className="text-xs text-gray-500 mb-2">Variant Details</p>
                <div className="space-y-2">
                  {/* Display known variant fields */}
                  {variantDetails.storage_capacity && (
                    <div className="flex items-start gap-3">
                      <FileText className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">Storage</p>
                        <p className="font-medium text-gray-900">{variantDetails.storage_capacity}</p>
                      </div>
                    </div>
                  )}
                  {variantDetails.ram && (
                    <div className="flex items-start gap-3">
                      <FileText className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">RAM</p>
                        <p className="font-medium text-gray-900">{variantDetails.ram}</p>
                      </div>
                    </div>
                  )}
                  {variantDetails.color && (
                    <div className="flex items-start gap-3">
                      <Palette className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">Color</p>
                        <p className="font-medium text-gray-900 truncate">{variantDetails.color}</p>
                      </div>
                    </div>
                  )}
                  {/* Handle any additional custom variant fields */}
                  {typeof variantDetails === 'object' && !Array.isArray(variantDetails) && (
                    Object.entries(variantDetails).map(([key, value]) => {
                      // Skip internal fields and already displayed fields
                      const skipFields = ['id', 'price', 'sku_variant', 'storage_capacity', 'ram', 'color', 'product_id', 'stock_qty', 'warehouse_location', 'reorder_level', 'weight', 'dimensions', 'status'];
                      if (skipFields.includes(key)) return null;
                      if (!value || value === '') return null;
                      // Skip if already displayed above
                      if (key === 'storage_capacity' || key === 'ram' || key === 'color') return null;
                      return (
                        <div key={key} className="flex items-start gap-3">
                          <FileText className="w-4 h-4 text-gray-400 mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500 capitalize">{key.replace(/_/g, ' ')}</p>
                            <p className="font-medium text-gray-900">{String(value)}</p>
                          </div>
                        </div>
                      );
                    }).filter(Boolean)
                  )}
                </div>
              </div>
            ) : (
              // Traditional size/color display for clothes
              (order.size || order.color) && (
                <div className="grid grid-cols-3 gap-3 pt-2 border-t border-gray-100">
                  {order.size && (
                    <div className="flex items-start gap-2">
                      <Ruler className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">Size</p>
                        <p className="font-medium text-gray-900">{order.size}</p>
                      </div>
                    </div>
                  )}

                  {order.color && (
                    <div className="flex items-start gap-2">
                      <Palette className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-gray-500">Color</p>
                        <p className="font-medium text-gray-900 truncate">{order.color}</p>
                      </div>
                    </div>
                  )}
                </div>
              )
            )}
          </div>
        </motion.div>

        {/* Customer Details */}
        <motion.div
          className="bg-white rounded-3xl p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.3 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <User className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-bold text-gray-900">Customer Details</h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <User className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Name</p>
                <p className="font-medium text-gray-900">{order.customer_name || 'N/A'}</p>
              </div>
            </div>

            {order.phone_number && (
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900">{order.phone_number}</p>
                </div>
              </div>
            )}

            {order.customer_email && (
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 break-all">{order.customer_email}</p>
                </div>
              </div>
            )}

            {order.address && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-gray-500">Address</p>
                  <p className="font-medium text-gray-900">{order.address}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Payment Details */}
        <motion.div
          className="bg-white rounded-3xl p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.4 }}
        >
          <div className="flex items-center gap-3 mb-4">
            <DollarSign className="w-5 h-5 text-gray-600" />
            <h3 className="text-lg font-bold text-gray-900">Payment Details</h3>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between py-3 border-b border-gray-100">
              <span className="text-gray-600">Amount</span>
              <span className="text-2xl font-bold text-gray-900">
                {formatAmount(order.amount || 0)}
              </span>
            </div>

            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Payment Method</p>
                <p className="font-medium text-gray-900 capitalize">{order.payment_method || 'N/A'}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-gray-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs text-gray-500">Payment Status</p>
                <div className="mt-1">
                  <Badge className={cn("capitalize", getPaymentStatusColor(localPaymentStatus))}>
                    {localPaymentStatus || 'N/A'}
                  </Badge>
                </div>
              </div>
            </div>

            {order.coupon_code && (
              <div className="flex items-start gap-3">
                <Tag className="w-5 h-5 text-gray-400 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs text-gray-500">Coupon Code</p>
                  <p className="font-medium text-gray-900">{order.coupon_code}</p>
                </div>
              </div>
            )}

            {/* VAT Breakdown */}
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">VAT Breakdown</h4>
              {loadingProduct ? (
                <p className="text-xs text-gray-500">Loading VAT information...</p>
              ) : product && product.vat && product.vat_inclusive ? (
                <div className="space-y-2 bg-gray-50 rounded-lg p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">VAT Percentage:</span>
                    <span className="font-medium text-gray-900">{product.vat}%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">VAT Type:</span>
                    <span className="font-medium text-gray-900 capitalize">
                      {product.vat_inclusive === 'yes' ? 'Inclusive' : 'Exclusive'}
                    </span>
                  </div>
                  {product.vat_inclusive === 'exclusive' && order.amount && (
                    <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                      <span className="text-gray-600">VAT Amount:</span>
                      <span className="font-medium text-gray-900">
                        {getCurrencySymbol()}{((order.amount / (1 + product.vat / 100)) * (product.vat / 100)).toFixed(2)}
                      </span>
                    </div>
                  )}
                  {product.vat_inclusive === 'inclusive' && (
                    <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                      <span className="text-gray-600">Price (excl. VAT):</span>
                      <span className="font-medium text-gray-900">
                        {getCurrencySymbol()}{((order.amount || 0) / (1 + product.vat / 100)).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-600">VAT not collected for order by the merchant</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Update Status Section */}
        <motion.div
          className="bg-white rounded-3xl p-6 shadow-sm"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.5 }}
        >
          <h3 className="text-lg font-bold text-gray-900 mb-4">Update Order Status</h3>
          
          <Select
            value={order.order_status || ''}
            onValueChange={(value) => onStatusUpdate(order.id, value)}
          >
            <SelectTrigger className="w-full h-12 rounded-2xl">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent className="z-[99999]">
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </motion.div>

        {/* Delete Order */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.6 }}
        >
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                variant="destructive" 
                className="w-full h-12 rounded-full font-medium"
              >
                Delete Order
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-3xl z-[99999]">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Order</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this order? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                <AlertDialogAction 
                  className="rounded-full bg-red-600 hover:bg-red-700"
                  onClick={() => {
                    onDelete(order.id);
                    onClose();
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </motion.div>

        <div className="h-6" /> {/* Bottom spacing */}
      </div>
      {/* Fulfillment Flow Modal */}
      <MobileFulfillmentFlow
        isOpen={openFulfillment}
        onClose={() => setOpenFulfillment(false)}
        selectedOrders={[order.id]}
        orders={[{
          id: order.id,
          customer_name: order.customer_name || '',
          product_name: order.product_name || '',
          address: order.address || '',
          phone_number: order.phone_number || '',
          amount: order.amount || 0,
          quantity: order.quantity || 1,
          size: (order as any).size || null,
          color: (order as any).color || null,
          tracking_number: order.tracking_number || null,
        }] as any}
        onSuccess={() => {
          setOpenFulfillment(false);
          onClose();
        }}
      />
    </motion.div>
  );
};

