'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { 
  X, 
  Truck, 
  Package, 
  MapPin, 
  DollarSign, 
  CheckCircle, 
  AlertCircle,
  ArrowLeft,
  Clock,
  Phone
} from 'lucide-react';

interface MobileFulfillmentFlowProps {
  isOpen: boolean;
  onClose: () => void;
  selectedOrders: string[];
  orders: (Tables<'orders'> & { size: string | null; color: string | null; tracking_number?: string | null })[];
  onSuccess: () => void;
}

type FlowStep = 'select-courier' | 'pathao-setup' | 'steadfast-setup' | 'confirm';

interface CourierConfig {
  pathao_courier?: boolean | null;
  steadfast?: boolean | null;
  steadfastapi?: boolean | null;
  credentials?: any;
}

export const MobileFulfillmentFlow: React.FC<MobileFulfillmentFlowProps> = ({
  isOpen,
  onClose,
  selectedOrders,
  orders,
  onSuccess
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  
  const [step, setStep] = useState<FlowStep>('select-courier');
  const [selectedCourier, setSelectedCourier] = useState<'pathao' | 'steadfast' | 'steadfastapi' | ''>('');
  const [courierConfig, setCourierConfig] = useState<CourierConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingConfig, setIsLoadingConfig] = useState(true);
  
  // Pathao states
  const [authToken, setAuthToken] = useState<string>('');
  const [isCreatingToken, setIsCreatingToken] = useState(false);
  const [cities, setCities] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [deliveryPrice, setDeliveryPrice] = useState<number | null>(null);
  const [isCalculatingPrice, setIsCalculatingPrice] = useState(false);
  const [deliveryType, setDeliveryType] = useState('48');
  const [itemWeight, setItemWeight] = useState('0.5');
  const [fullAddress, setFullAddress] = useState('');
  
  // Steadfast states
  const [steadfastBalance, setSteadfastBalance] = useState<number | null>(null);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  
  // Common states
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showNotActivatedPopup, setShowNotActivatedPopup] = useState(false);

  const selectedOrderDetails = orders.filter(order => selectedOrders.includes(order.id));

  useEffect(() => {
    if (isOpen) {
      // Reset states when opening
      setShowNotActivatedPopup(false);
      setStep('select-courier');
      setSelectedCourier('');
      
      // Set initial address from first order
      if (selectedOrderDetails.length > 0) {
        setFullAddress(selectedOrderDetails[0].address || '');
      }
      
      // Fetch configuration
      fetchCourierConfig();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedCity) {
      fetchZones(selectedCity);
    }
  }, [selectedCity]);

  useEffect(() => {
    if (selectedZone) {
      fetchAreas(selectedZone);
    }
  }, [selectedZone]);

  const fetchCourierConfig = async () => {
    if (!profile?.brand_id) {
      setIsLoadingConfig(false);
      return;
    }

    setIsLoadingConfig(true);
    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching courier config:', error);
        setCourierConfig(null);
        setIsLoadingConfig(false);
        return;
      }

      console.log('Fetched courier config:', data); // Debug log
      setCourierConfig(data as CourierConfig);
    } catch (error) {
      console.error('Error fetching courier config:', error);
      setCourierConfig(null);
    } finally {
      setIsLoadingConfig(false);
    }
  };

  const getAvailableCouriers = () => {
    const couriers = [];
    
    console.log('Checking courier config:', {
      hasConfig: !!courierConfig,
      pathao_courier: courierConfig?.pathao_courier,
      steadfastapi: courierConfig?.steadfastapi,
      steadfast: courierConfig?.steadfast,
      credentials: courierConfig?.credentials ? 'present' : 'missing'
    });
    
    if (courierConfig?.pathao_courier) {
      couriers.push({ 
        value: 'pathao', 
        label: 'Pathao Courier', 
        description: 'Fast delivery with tracking',
        icon: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png'
      });
    }
    if (courierConfig?.steadfastapi) {
      couriers.push({ 
        value: 'steadfastapi', 
        label: 'Steadfast Courier', 
        description: 'Reliable nationwide delivery',
        icon: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png'
      });
    }
    
    console.log('Available couriers:', couriers.map(c => c.value));
    
    return couriers;
  };

  const createAuthToken = async () => {
    setIsCreatingToken(true);
    
    try {
      const response = await fetch('/api/shipping/pathao/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-brand-id': profile?.brand_id || '',
        },
        body: JSON.stringify({
          brand_id: profile?.brand_id,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setAuthToken(result.access_token);
        
        toast({
          title: "Connected",
          description: "Pathao access token created successfully.",
        });

        // Auto-load cities after token creation
        await fetchCities();
      } else {
        throw new Error(result.error || 'Failed to create token');
      }
    } catch (error: any) {
      console.error('Error creating token:', error);
      toast({
        title: "Connection Failed",
        description: "Failed to connect to Pathao. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCreatingToken(false);
    }
  };

  const fetchCities = async () => {
    try {
      const response = await fetch('/api/shipping/pathao/cities', {
        headers: {
          'x-brand-id': profile?.brand_id || '',
        },
      });
      const result = await response.json();
      
      if (result.success && result.cities) {
        setCities(Array.isArray(result.cities) ? result.cities : []);
      }
    } catch (error) {
      console.error('Error fetching cities:', error);
    }
  };

  const fetchZones = async (cityId: string) => {
    try {
      const response = await fetch(`/api/shipping/pathao/zones?city_id=${cityId}`, {
        headers: {
          'x-brand-id': profile?.brand_id || '',
        },
      });
      const result = await response.json();
      
      if (result.success && result.zones) {
        setZones(Array.isArray(result.zones) ? result.zones : []);
      }
    } catch (error) {
      console.error('Error fetching zones:', error);
    }
  };

  const fetchAreas = async (zoneId: string) => {
    try {
      const response = await fetch(`/api/shipping/pathao/areas?zone_id=${zoneId}`, {
        headers: {
          'x-brand-id': profile?.brand_id || '',
        },
      });
      const result = await response.json();
      
      if (result.success && result.areas) {
        setAreas(Array.isArray(result.areas) ? result.areas : []);
      }
    } catch (error) {
      console.error('Error fetching areas:', error);
    }
  };

  const calculateDeliveryPrice = async () => {
    if (!selectedCity || !selectedZone || !selectedArea) {
      toast({
        title: "Missing Information",
        description: "Please select city, zone, and area.",
        variant: "destructive"
      });
      return;
    }

    setIsCalculatingPrice(true);
    
    try {
      const totalAmount = selectedOrderDetails.reduce((sum, order) => sum + (order.amount || 0), 0);
      
      const response = await fetch('/api/shipping/pathao/price', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-brand-id': profile?.brand_id || '',
        },
        body: JSON.stringify({
          recipient_city: selectedCity,
          recipient_zone: selectedZone,
          recipient_area: selectedArea,
          delivery_type: parseInt(deliveryType),
          item_weight: parseFloat(itemWeight),
          item_quantity: selectedOrderDetails.reduce((sum, o) => sum + (o.quantity || 1), 0),
          amount_to_collect: totalAmount,
          brand_id: profile?.brand_id,
        }),
      });

      const result = await response.json();

      if (result.success && result.price_data) {
        const price = result.price_data.price || result.price_data.total_price || result.price_data.delivery_fee || 0;
        setDeliveryPrice(price);
        
        toast({
          title: "Price Calculated",
          description: `Delivery charge: ৳${price}`,
        });
      } else {
        throw new Error(result.error || 'Failed to calculate price');
      }
    } catch (error: any) {
      console.error('Error calculating price:', error);
      toast({
        title: "Calculation Failed",
        description: "Failed to calculate delivery price.",
        variant: "destructive"
      });
    } finally {
      setIsCalculatingPrice(false);
    }
  };

  const checkSteadfastBalance = async () => {
    if (!profile?.brand_id) return;

    setIsCheckingBalance(true);
    try {
      const response = await fetch('/api/shipping/steadfast/balance', {
        method: 'GET',
        headers: {
          'x-brand-id': profile.brand_id,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to check balance');
      }

      if (result.success && result.data) {
        setSteadfastBalance(result.data.current_balance || 0);
        toast({
          title: "Balance Retrieved",
          description: `Current balance: ৳${result.data.current_balance || 0}`,
        });
      }
    } catch (error: any) {
      console.error('Error checking Steadfast balance:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to check balance.",
        variant: "destructive"
      });
    } finally {
      setIsCheckingBalance(false);
    }
  };

  const handleSelectCourier = (courier: 'pathao' | 'steadfastapi') => {
    setSelectedCourier(courier);
    
    if (courier === 'pathao') {
      setStep('pathao-setup');
    } else if (courier === 'steadfastapi') {
      setStep('steadfast-setup');
    }
  };

  const handleCreateShippingOrders = async () => {
    if (!selectedCourier) return;

    setIsLoading(true);

    try {
      const results = [];
      
      for (const order of selectedOrderDetails) {
        let shippingData;
        
        if (selectedCourier === 'pathao') {
          // Validate all required fields
          if (!selectedCity || !selectedZone || !selectedArea) {
            throw new Error('Please complete location selection for Pathao delivery.');
          }
          
          if (!fullAddress?.trim()) {
            throw new Error('Please enter the complete delivery address.');
          }
          
          if (!itemWeight?.trim() || parseFloat(itemWeight) <= 0) {
            throw new Error('Please enter a valid item weight.');
          }

          shippingData = {
            provider: 'pathao',
            order_details: {
              merchant_order_id: order.id,
              recipient_name: order.customer_name,
              recipient_phone: order.phone_number,
              recipient_address: fullAddress || order.address,
              recipient_city: parseInt(selectedCity),
              recipient_zone: parseInt(selectedZone),
              recipient_area: parseInt(selectedArea),
              delivery_type: parseInt(deliveryType),
              item_type: 2, // General items
              special_instruction: specialInstructions,
              item_quantity: order.quantity || 1,
              item_weight: parseFloat(itemWeight),
              item_description: order.product_name,
              amount_to_collect: order.amount || 0,
              authToken: authToken
            }
          };
        } else if (selectedCourier === 'steadfastapi') {
          shippingData = {
            provider: 'steadfastapi',
            order_details: {
              merchant_order_id: order.id,
              invoice: order.id,
              recipient_name: order.customer_name,
              recipient_phone: order.phone_number,
              recipient_address: order.address,
              cod_amount: order.amount || 0,
              special_instruction: specialInstructions,
              item_description: order.product_name,
              item_quantity: order.quantity || 1,
              amount_to_collect: order.amount || 0
            }
          };
        }

        const response = await fetch('/api/shipping/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-brand-id': profile?.brand_id || '',
          },
          body: JSON.stringify({
            ...shippingData,
            brand_id: profile?.brand_id,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Failed to create shipping order');
        }

        // Update order with tracking information and shipping provider
        const providerName = selectedCourier === 'pathao' ? 'Pathao Courier' : 'Steadfast Courier';
        
        const { error: updateError } = await supabase
          .from('orders')
          .update({
            tracking_number: result.consignment_id || result.tracking_id,
            shipping_provider: providerName,
            order_status: 'shipped',
            updated_at: new Date().toISOString()
          })
          .eq('id', order.id);

        if (updateError) {
          throw updateError;
        }

        results.push({
          orderId: order.id,
          trackingNumber: result.consignment_id || result.tracking_id
        });
      }

      toast({
        title: "Success!",
        description: `${results.length} order(s) shipped successfully with ${selectedCourier}`,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error creating shipping orders:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to create shipping orders.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const availableCouriers = getAvailableCouriers();

  // Only show "Not Activated" popup after config has loaded and there are no couriers
  useEffect(() => {
    if (isOpen && !isLoadingConfig && availableCouriers.length === 0 && !showNotActivatedPopup) {
      // Show not activated popup only after config has been fetched
      const timer = setTimeout(() => setShowNotActivatedPopup(true), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen, isLoadingConfig, availableCouriers.length, showNotActivatedPopup]);

  const slideVariants = {
    hidden: { x: '100%' },
    visible: { x: 0 },
    exit: { x: '100%' }
  };

  const fadeVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Loading State */}
          {isLoadingConfig && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[60] flex items-center justify-center p-6"
            >
              <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
                <div className="flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                    <div className="w-8 h-8 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900">Loading...</h3>
                  <p className="text-gray-600">
                    Checking your fulfillment methods
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Not Activated Popup */}
          <AnimatePresence>
            {showNotActivatedPopup && !isLoadingConfig && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="fixed inset-0 z-[60] flex items-center justify-center p-6"
              >
                <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl">
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                      <AlertCircle className="w-8 h-8 text-orange-600" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900">Not Activated</h3>
                    <p className="text-gray-600">
                      You haven't activated any fulfillment methods yet. Please configure Pathao or Steadfast in your settings to start shipping orders.
                    </p>
                    <div className="flex gap-3 w-full pt-4">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => {
                          setShowNotActivatedPopup(false);
                          onClose();
                        }}
                      >
                        Close
                      </Button>
                      <Button
                        className="flex-1 bg-black text-white hover:bg-gray-800"
                        onClick={() => window.location.href = '/settings'}
                      >
                        Go to Settings
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Fullscreen Panel */}
          {!showNotActivatedPopup && !isLoadingConfig && availableCouriers.length > 0 && (
            <motion.div
              variants={slideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed inset-0 z-50 bg-white flex flex-col"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  {step !== 'select-courier' && (
                    <button
                      onClick={() => {
                        if (step === 'pathao-setup') setStep('select-courier');
                        else if (step === 'steadfast-setup') setStep('select-courier');
                        else if (step === 'confirm') {
                          if (selectedCourier === 'pathao') setStep('pathao-setup');
                          else if (selectedCourier === 'steadfastapi') setStep('steadfast-setup');
                        }
                      }}
                      className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">Fulfill Orders</h2>
                    <p className="text-sm text-gray-500">{selectedOrders.length} order(s) selected</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto">
                <AnimatePresence mode="wait">
                  {/* Step 1: Select Courier */}
                  {step === 'select-courier' && (
                    <motion.div
                      key="select-courier"
                      variants={fadeVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="p-6 space-y-6"
                    >
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold text-gray-900">Choose Courier Service</h3>
                        <p className="text-sm text-gray-600">Select your preferred delivery partner</p>
                      </div>

                      <div className="space-y-3">
                        {availableCouriers.map((courier) => (
                          <motion.button
                            key={courier.value}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleSelectCourier(courier.value as 'pathao' | 'steadfastapi')}
                            className="w-full bg-white border-2 border-gray-200 rounded-2xl p-6 text-left hover:border-gray-300 transition-all"
                          >
                            <div className="flex items-center gap-4">
                              <img
                                src={courier.icon}
                                alt={courier.label}
                                className="w-12 h-12 object-contain flex-shrink-0"
                              />
                              <div className="flex-1">
                                <h4 className="font-semibold text-gray-900">{courier.label}</h4>
                                <p className="text-sm text-gray-600 mt-1">{courier.description}</p>
                              </div>
                              <div className="w-6 h-6 border-2 border-gray-300 rounded-full"></div>
                            </div>
                          </motion.button>
                        ))}
                      </div>

                      {/* Selected Orders Preview */}
                      <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                        <h4 className="font-medium text-gray-900">Selected Orders</h4>
                        {selectedOrderDetails.map((order) => (
                          <div key={order.id} className="bg-white rounded-xl p-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Package className="w-4 h-4 text-gray-400" />
                              <div>
                                <div className="font-medium text-sm">{order.customer_name}</div>
                                <div className="text-xs text-gray-500">{order.product_name}</div>
                              </div>
                            </div>
                            <div className="text-sm font-semibold">৳{order.amount}</div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* Step 2a: Pathao Setup */}
                  {step === 'pathao-setup' && (
                    <motion.div
                      key="pathao-setup"
                      variants={fadeVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="p-6 space-y-6"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <img
                            src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png"
                            alt="Pathao Courier"
                            className="w-12 h-12 object-contain flex-shrink-0"
                          />
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">Pathao Setup</h3>
                            <p className="text-sm text-gray-600">Configure delivery details</p>
                          </div>
                        </div>
                      </div>

                      {/* Connection Status */}
                      {!authToken ? (
                        <div className="bg-blue-50 rounded-2xl p-6">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <Truck className="w-6 h-6 text-blue-600" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-blue-900 mb-2">Connect to Pathao</h4>
                              <p className="text-sm text-blue-700 mb-4">
                                Create a secure connection to start processing orders
                              </p>
                              <Button
                                onClick={createAuthToken}
                                disabled={isCreatingToken}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                              >
                                {isCreatingToken ? (
                                  <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                                    Connecting...
                                  </>
                                ) : (
                                  'Connect Now'
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Connected Status */}
                          <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
                            <div className="flex items-center gap-3">
                              <CheckCircle className="w-5 h-5 text-green-600" />
                              <span className="text-sm font-medium text-green-900">Connected to Pathao</span>
                            </div>
                          </div>

                          {/* Delivery Address */}
                          <div className="space-y-4">
                            <Label className="text-sm font-semibold text-gray-900">Delivery Address</Label>
                            
                            <div className="space-y-2">
                              <Label htmlFor="full-address" className="text-xs text-gray-600">Complete Address</Label>
                              <Textarea
                                id="full-address"
                                placeholder="Enter complete delivery address (House/Flat, Road, Area, City)"
                                value={fullAddress}
                                onChange={(e) => setFullAddress(e.target.value)}
                                rows={3}
                                className="rounded-xl resize-none"
                              />
                              <p className="text-xs text-gray-500">
                                This will be used as the delivery address. Location selection below is for price calculation.
                              </p>
                            </div>
                          </div>

                          {/* Location Selection */}
                          <div className="space-y-4">
                            <Label className="text-sm font-semibold text-gray-900">Location for Price Calculation</Label>
                            
                            <div className="space-y-3">
                              <div>
                                <Label htmlFor="city" className="text-xs text-gray-600 mb-2">City</Label>
                                <Select value={selectedCity} onValueChange={setSelectedCity}>
                                  <SelectTrigger className="h-12 rounded-xl">
                                    <SelectValue placeholder="Select city" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {cities.map((city) => (
                                      <SelectItem key={city.city_id || city.id} value={String(city.city_id || city.id)}>
                                        {city.city_name || city.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <Label htmlFor="zone" className="text-xs text-gray-600 mb-2">Zone</Label>
                                <Select value={selectedZone} onValueChange={setSelectedZone} disabled={!zones.length}>
                                  <SelectTrigger className="h-12 rounded-xl">
                                    <SelectValue placeholder={zones.length ? "Select zone" : "Select city first"} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {zones.map((zone) => (
                                      <SelectItem key={zone.zone_id || zone.id} value={String(zone.zone_id || zone.id)}>
                                        {zone.zone_name || zone.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <Label htmlFor="area" className="text-xs text-gray-600 mb-2">Area</Label>
                                <Select value={selectedArea} onValueChange={setSelectedArea} disabled={!areas.length}>
                                  <SelectTrigger className="h-12 rounded-xl">
                                    <SelectValue placeholder={areas.length ? "Select area" : "Select zone first"} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {areas.map((area) => (
                                      <SelectItem key={area.area_id || area.id} value={String(area.area_id || area.id)}>
                                        {area.area_name || area.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>

                          {/* Calculate Price */}
                          {selectedCity && selectedZone && selectedArea && (
                            <div className="bg-gray-50 rounded-2xl p-4">
                              <div className="flex items-center justify-between mb-3">
                                <Label className="text-sm font-semibold text-gray-900">Delivery Charge</Label>
                                <Button
                                  onClick={calculateDeliveryPrice}
                                  disabled={isCalculatingPrice}
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full"
                                >
                                  {isCalculatingPrice ? (
                                    <>
                                      <div className="w-4 h-4 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin mr-2" />
                                      Calculating...
                                    </>
                                  ) : (
                                    <>
                                      <DollarSign className="w-4 h-4 mr-1" />
                                      Calculate
                                    </>
                                  )}
                                </Button>
                              </div>
                              
                              {deliveryPrice !== null && (
                                <div className="bg-white rounded-xl p-4">
                                  <div className="text-2xl font-bold text-green-600">৳{deliveryPrice}</div>
                                  <div className="text-xs text-gray-500 mt-1">Per order delivery charge</div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Additional Details */}
                          <div className="space-y-4">
                            <div>
                              <Label htmlFor="delivery-type" className="text-xs text-gray-600 mb-2">Delivery Speed</Label>
                              <Select value={deliveryType} onValueChange={setDeliveryType}>
                                <SelectTrigger className="h-12 rounded-xl">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="48">
                                    <div className="flex items-center gap-2">
                                      <Clock className="w-4 h-4" />
                                      <span>48 Hours (Standard)</span>
                                    </div>
                                  </SelectItem>
                                  <SelectItem value="24">
                                    <div className="flex items-center gap-2">
                                      <Clock className="w-4 h-4" />
                                      <span>24 Hours (Express)</span>
                                    </div>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            <div>
                              <Label htmlFor="special-instructions" className="text-xs text-gray-600 mb-2">
                                Special Instructions (Optional)
                              </Label>
                              <Textarea
                                id="special-instructions"
                                placeholder="Add delivery instructions..."
                                value={specialInstructions}
                                onChange={(e) => setSpecialInstructions(e.target.value)}
                                rows={3}
                                className="rounded-xl resize-none"
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}

                  {/* Step 2b: Steadfast Setup */}
                  {step === 'steadfast-setup' && (
                    <motion.div
                      key="steadfast-setup"
                      variants={fadeVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className="p-6 space-y-6"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <img
                            src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png"
                            alt="Steadfast Courier"
                            className="w-12 h-12 object-contain flex-shrink-0"
                          />
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">Steadfast Setup</h3>
                            <p className="text-sm text-gray-600">Configure delivery details</p>
                          </div>
                        </div>
                      </div>

                      {/* Balance Check */}
                      <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-2xl p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div>
                            <h4 className="font-semibold text-gray-900">Account Balance</h4>
                            <p className="text-sm text-gray-600 mt-1">Check your available balance</p>
                          </div>
                          {steadfastBalance !== null && (
                            <div className="text-2xl font-bold text-purple-600">
                              ৳{steadfastBalance}
                            </div>
                          )}
                        </div>
                        
                        <Button
                          onClick={checkSteadfastBalance}
                          disabled={isCheckingBalance}
                          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl h-12"
                        >
                          {isCheckingBalance ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                              Checking...
                            </>
                          ) : (
                            <>
                              <DollarSign className="w-4 h-4 mr-2" />
                              Check Balance
                            </>
                          )}
                        </Button>
                      </div>

                      {/* Special Instructions */}
                      <div>
                        <Label htmlFor="special-instructions" className="text-xs text-gray-600 mb-2">
                          Special Instructions (Optional)
                        </Label>
                        <Textarea
                          id="special-instructions"
                          placeholder="Add delivery instructions..."
                          value={specialInstructions}
                          onChange={(e) => setSpecialInstructions(e.target.value)}
                          rows={4}
                          className="rounded-xl resize-none"
                        />
                      </div>

                      {/* Orders Summary */}
                      <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                        <h4 className="font-semibold text-gray-900">Orders to Ship</h4>
                        <div className="space-y-2">
                          {selectedOrderDetails.map((order) => (
                            <div key={order.id} className="bg-white rounded-xl p-4">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex-1">
                                  <div className="font-medium text-sm text-gray-900">{order.customer_name}</div>
                                  <div className="text-xs text-gray-500 mt-1">{order.product_name}</div>
                                </div>
                                <div className="text-sm font-semibold text-gray-900">৳{order.amount}</div>
                              </div>
                              <div className="flex items-start gap-2 text-xs text-gray-600">
                                <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                <span className="line-clamp-2">{order.address}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-gray-600 mt-2">
                                <Phone className="w-3 h-3" />
                                <span>{order.phone_number}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              {step !== 'select-courier' && (
                <div className="p-6 border-t border-gray-100 bg-white">
                  <Button
                    onClick={handleCreateShippingOrders}
                    disabled={
                      isLoading ||
                      (selectedCourier === 'pathao' && (
                        !authToken || 
                        !selectedCity || 
                        !selectedZone || 
                        !selectedArea ||
                        !fullAddress?.trim() ||
                        !itemWeight?.trim()
                      ))
                    }
                    className="w-full h-14 bg-black text-white hover:bg-gray-800 rounded-2xl text-base font-semibold"
                  >
                    {isLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Create {selectedOrders.length} Shipment{selectedOrders.length > 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  );
};

