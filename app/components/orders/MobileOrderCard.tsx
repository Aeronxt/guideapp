import React, { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { ChevronRight, Package, User, CheckCircle, AlertTriangle, Truck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCurrency } from '@/contexts/CurrencyContext';
import { MobileOrderDetails } from './MobileOrderDetails';
import { AnimatePresence, motion } from 'framer-motion';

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
  shipping_method?: string | null;
  custom_variation_data?: any | null;
};

interface MobileOrderCardProps {
  order: Order;
  onStatusUpdate: (orderId: string, newStatus: string) => void;
  onDelete: (orderId: string) => void;
}

export const MobileOrderCard: React.FC<MobileOrderCardProps> = ({
  order,
  onStatusUpdate,
  onDelete
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { formatAmount } = useCurrency();

  const getStatusConfig = (status: string | null | undefined) => {
    const configs = {
      completed: { color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20", dot: "bg-emerald-500" },
      delivered: { color: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20", dot: "bg-emerald-500" },
      processing: { color: "bg-blue-500/10 text-blue-700 border-blue-500/20", dot: "bg-blue-500" },
      shipped: { color: "bg-purple-500/10 text-purple-700 border-purple-500/20", dot: "bg-purple-500" },
      pending: { color: "bg-amber-500/10 text-amber-700 border-amber-500/20", dot: "bg-amber-500" },
      pending_payment: { color: "bg-orange-500/10 text-orange-700 border-orange-500/20", dot: "bg-orange-500" },
      cancelled: { color: "bg-red-500/10 text-red-700 border-red-500/20", dot: "bg-red-500" }
    };
    
    return configs[status as keyof typeof configs] || { color: "bg-gray-500/10 text-gray-700 border-gray-500/20", dot: "bg-gray-500" };
  };

  const statusConfig = getStatusConfig(order.order_status);
  const pillConfig = (order.order_status === 'shipped' || order.order_status === 'delivered' || order.order_status === 'completed')
    ? getStatusConfig('delivered')
    : (order.payment_method === 'cash_on_delivery' ? getStatusConfig('processing') : statusConfig);

  const getPaymentMethodLogo = (method?: string | null) => {
    switch (method) {
      case 'credit_card':
        // Using SSL Commerce icon from Settings tools
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//images.jfif';
      case 'bkash':
        return 'https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//BKash_Logo_icon-700x662%20(1).png';
      case 'nagad':
        return 'https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//nagad.png';
      case 'cash_on_delivery':
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//dollars.png';
      case 'pathaopay':
        return 'https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//pathaopay.png';
      case 'bank_transfer':
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//symbols.png';
      case 'payid':
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//pay-id-logo-png_seeklogo-450734.png';
      default:
        return undefined;
    }
  };

  const getShippingMethodLogo = (method?: string | null) => {
    switch ((method || '').toLowerCase()) {
      case 'pathao':
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png';
      case 'steadfast':
      case 'steadfastapi':
        return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png';
      default:
        return undefined;
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        whileTap={{ scale: 0.98 }}
        className="bg-white rounded-2xl p-4 cursor-pointer shadow-sm hover:shadow-md transition-all border border-gray-100"
        onClick={() => {
          console.log('Mobile order card clicked:', order.id);
          setIsModalOpen(true);
        }}
      >
        {/* Header Row */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-xs font-medium text-gray-900 flex items-center gap-2">
                <span>#{order.id?.slice(-8) || 'N/A'}</span>
                {(order.order_status === 'shipped' || order.order_status === 'delivered' || order.order_status === 'completed') && order.tracking_number && (
                  <span className="text-[10px] text-gray-400 inline-flex items-center gap-1">
                    <Truck className="w-3 h-3" />
                    {order.tracking_number}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500">
                {order.created_at ? new Date(order.created_at).toLocaleDateString('en-US', {
                  day: 'numeric',
                  month: 'short'
                }) : 'No date'}
              </div>
              <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-1">
                {order.payment_method === 'cash_on_delivery' ? (
                  <span className="inline-flex items-center gap-1">
                    <span>Awaiting Cash on Delivery</span>
                    <AlertTriangle className="w-3 h-3 text-amber-500" />
                  </span>
                ) : order.payment_status === 'completed' ? (
                  <>
                    <span>Paid via</span>
                    {getPaymentMethodLogo(order.payment_method) ? (
                      <span className="inline-flex items-center gap-1">
                        <img
                          src={getPaymentMethodLogo(order.payment_method)}
                          alt={order.payment_method || 'payment method'}
                          className="w-4 h-4 object-contain"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                          }}
                        />
                        <CheckCircle className="w-3 h-3 text-emerald-500" />
                      </span>
                    ) : (
                      <span>{(order.payment_method || 'method').replace('_', ' ')}</span>
                    )}
                  </>
                ) : (
                  getPaymentMethodLogo(order.payment_method) && (order.payment_status === 'pending' || order.payment_status === 'pending_payment') ? (
                    <span className="inline-flex items-center gap-1">
                      <span>Payment initiated by</span>
                      <img
                        src={getPaymentMethodLogo(order.payment_method)}
                        alt={order.payment_method || 'payment method'}
                        className="w-4 h-4 object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                    </span>
                  ) : (
                    <span>Payment: {(order.payment_status || 'pending').replace('_', ' ')}</span>
                  )
                )}
              </div>
            </div>
          </div>
          
          {/* Order Status Pill */}
          <div className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border",
            pillConfig.color
          )}>
            <div className={cn("w-1.5 h-1.5 rounded-full", pillConfig.dot)}></div>
            {order.order_status === 'shipped' || order.order_status === 'delivered' || order.order_status === 'completed' ? (
              <span className="inline-flex items-center gap-1">
                <span>Shipped via</span>
                {getShippingMethodLogo(order.shipping_method) && (
                  <img
                    src={getShippingMethodLogo(order.shipping_method)}
                    alt={order.shipping_method || 'shipping method'}
                    className="w-4 h-4 object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                    }}
                  />
                )}
                <Truck className="w-3 h-3 text-purple-500" />
              </span>
            ) : (
              <span>{(order.order_status || 'pending').replace('_', ' ')}</span>
            )}
          </div>
        </div>

        {/* Customer Info */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center">
            <span className="text-xs font-semibold text-indigo-600">
              {(order.customer_name || 'U').charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900">
              {order.customer_name || 'Guest Customer'}
            </div>
            <div className="text-xs text-gray-500 truncate">
              {order.product_name || 'No product'}
            </div>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="flex items-center justify-between pt-3">
          <div className="flex items-center gap-1 text-xs text-gray-500">
            <Package className="w-3 h-3" />
            <span>{order.quantity || 1} {(order.quantity || 1) > 1 ? 'items' : 'item'}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="text-lg font-bold text-gray-900">
              {formatAmount(order.amount || 0)}
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
        </div>
      </motion.div>

      {/* Mobile Order Details Full Screen */}
      <AnimatePresence>
        {isModalOpen && (
          <MobileOrderDetails
            order={order}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onStatusUpdate={onStatusUpdate}
            onDelete={onDelete}
          />
        )}
      </AnimatePresence>
    </>
  );
}; 