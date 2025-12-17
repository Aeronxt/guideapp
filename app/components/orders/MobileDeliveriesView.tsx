import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Package, Truck, MapPin, Calendar, Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useTheme } from '@/contexts/ThemeContext';

interface Delivery {
  id: string;
  tracking_number: string | null;
  shipping_provider: string | null;
  customer_name: string | null;
  customer_email: string | null;
  phone_number: string | null;
  address: string | null;
  amount: number | null;
  product_name: string | null;
  order_status: string | null;
  created_at: string | null;
}

interface MobileDeliveriesViewProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileDeliveriesView: React.FC<MobileDeliveriesViewProps> = ({ isOpen, onClose }) => {
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();
  const { formatAmount } = useCurrency();
  const { profile } = useAuth();
  const { mode } = useTheme();

  useEffect(() => {
    if (isOpen && profile?.brand_id) {
      fetchDeliveries();
    }
  }, [isOpen, profile?.brand_id]);

  const fetchDeliveries = async () => {
    if (!profile?.brand_id) {
      console.log('⏳ Deliveries: Waiting for brand data...');
      return;
    }

    setLoading(true);
    try {
      console.log('📦 Deliveries: Fetching for brand:', profile.brand_id);
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .not('tracking_number', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('📦 Deliveries: Found', data?.length || 0, 'deliveries');
      
      // Map the data to include shipping_provider field (defaults to null if not present)
      const deliveriesData = (data || []).map(order => ({
        ...order,
        shipping_provider: (order as any).shipping_provider || null
      }));
      setDeliveries(deliveriesData as Delivery[]);
    } catch (error) {
      console.error('Error fetching deliveries:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch deliveries',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: 'Tracking number copied to clipboard',
    });
  };

  const getProviderUrl = (provider: string | null, trackingNumber: string) => {
    if (!provider) return null;
    
    if (provider.toLowerCase().includes('pathao')) {
      return `https://merchant.pathao.com/tracking?consignment_id=${trackingNumber}`;
    } else if (provider.toLowerCase().includes('steadfast')) {
      return `https://steadfast.com.bd/track-order?tracking_code=${trackingNumber}`;
    }
    return null;
  };

  const getStatusConfig = (status: string | null | undefined) => {
    const isDark = mode === 'dark';
    const configs = {
      completed: { 
        color: isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-500/10 text-emerald-700", 
        dot: "bg-emerald-500" 
      },
      delivered: { 
        color: isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-emerald-500/10 text-emerald-700", 
        dot: "bg-emerald-500" 
      },
      processing: { 
        color: isDark ? "bg-blue-500/20 text-blue-300" : "bg-blue-500/10 text-blue-700", 
        dot: "bg-blue-500" 
      },
      shipped: { 
        color: isDark ? "bg-purple-500/20 text-purple-300" : "bg-purple-500/10 text-purple-700", 
        dot: "bg-purple-500" 
      },
      pending: { 
        color: isDark ? "bg-amber-500/20 text-amber-300" : "bg-amber-500/10 text-amber-700", 
        dot: "bg-amber-500" 
      },
      pending_payment: { 
        color: isDark ? "bg-orange-500/20 text-orange-300" : "bg-orange-500/10 text-orange-700", 
        dot: "bg-orange-500" 
      },
      cancelled: { 
        color: isDark ? "bg-red-500/20 text-red-300" : "bg-red-500/10 text-red-700", 
        dot: "bg-red-500" 
      }
    };
    
    return configs[status as keyof typeof configs] || { 
      color: isDark ? "bg-gray-500/20 text-gray-300" : "bg-gray-500/10 text-gray-700", 
      dot: "bg-gray-500" 
    };
  };

  const getProviderLogo = (provider: string | null) => {
    if (!provider) return null;
    
    if (provider.toLowerCase().includes('pathao')) {
      return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png';
    } else if (provider.toLowerCase().includes('steadfast')) {
      return 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png';
    }
    return null;
  };

  const filteredDeliveries = deliveries.filter(delivery =>
    delivery.tracking_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    delivery.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    delivery.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="fixed inset-0 z-50 bg-gradient-to-b from-gray-50 to-white dark:from-black dark:to-black"
        >
          {/* Header */}
          <div
            className="px-6 py-5 flex items-center justify-between"
            style={{ paddingTop: 'calc(47px + env(safe-area-inset-top))' }}
          >
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Deliveries</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {filteredDeliveries.length} shipment{filteredDeliveries.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchDeliveries}
                disabled={loading}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <RefreshCw className={cn("w-5 h-5 text-gray-700 dark:text-white", loading && "animate-spin")} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5 text-gray-700 dark:text-white" />
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="px-6 py-4">
            <div className="relative">
              <Package className="w-4 h-4 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
              <Input
                placeholder="Search deliveries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-11 bg-white dark:bg-gray-800 border-0 rounded-full h-11 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
            </div>
          </div>

          {/* Deliveries List */}
          <div className="px-6 space-y-3 pb-24 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 180px)' }}>
            {loading ? (
              // Loading skeleton
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0 animate-pulse">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-2xl bg-gray-200 dark:bg-gray-700"></div>
                    <div className="flex-1">
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32 mb-2"></div>
                      <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="h-px bg-gray-100 dark:bg-gray-700 mb-3"></div>
                  <div className="space-y-2">
                    <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                    <div className="h-2.5 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                  </div>
                </div>
              ))
            ) : filteredDeliveries.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-4">
                  <Truck className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                </div>
                <p className="text-gray-900 dark:text-white font-medium mb-1">No deliveries yet</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Shipments will appear here</p>
              </div>
            ) : (
              filteredDeliveries.map((delivery, index) => {
                const statusConfig = getStatusConfig(delivery.order_status);
                const providerUrl = getProviderUrl(delivery.shipping_provider, delivery.tracking_number || '');
                const providerLogo = getProviderLogo(delivery.shipping_provider);

                return (
                  <motion.div
                    key={delivery.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl p-4 border-0"
                  >
                    {/* Header */}
                    <div className="flex items-center gap-3 mb-3">
                      {providerLogo ? (
                        <div className="w-10 h-10 rounded-2xl bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 flex items-center justify-center p-1.5 overflow-hidden">
                          <img 
                            src={providerLogo} 
                            alt={delivery.shipping_provider || 'Provider'}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-2xl bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                          <Truck className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">
                            {delivery.tracking_number}
                          </span>
                          <button
                            onClick={() => copyToClipboard(delivery.tracking_number || '')}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          >
                            <Copy className="w-3 h-3 text-gray-500 dark:text-gray-400" />
                          </button>
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {delivery.shipping_provider || 'Unknown Provider'}
                        </div>
                      </div>
                      <div className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
                        statusConfig.color
                      )}>
                        <div className={cn("w-1.5 h-1.5 rounded-full", statusConfig.dot)}></div>
                        {delivery.order_status?.replace('_', ' ') || 'Pending'}
                      </div>
                    </div>

                    {/* Customer Info */}
                    <div className="space-y-2 mb-3">
                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 mt-0.5" />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {delivery.customer_name || 'Unknown Customer'}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                            {delivery.address || 'No address'}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                        <div className="text-xs text-gray-600 dark:text-gray-400 flex-1 truncate">
                          {delivery.product_name || 'No product'}
                        </div>
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
                      <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {delivery.created_at ? new Date(delivery.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        }) : 'N/A'}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm font-bold text-gray-900 dark:text-white">
                          {formatAmount(delivery.amount || 0)}
                        </div>
                        {providerUrl && (
                          <button
                            onClick={() => window.open(providerUrl, '_blank')}
                            className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

