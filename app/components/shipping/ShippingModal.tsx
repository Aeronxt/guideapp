'use client'

import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Textarea } from '@/app/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Truck, Package, MapPin, Phone, DollarSign, Clock, CheckCircle, AlertCircle } from 'lucide-react';

interface ShippingModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Tables<'orders'> | null;
  onSuccess: () => void;
}

interface CourierConfig {
  pathao_courier?: boolean | null;
  steadfast?: boolean | null;
  steadfastapi?: boolean | null;
  credentials?: any;
}

export const ShippingModal: React.FC<ShippingModalProps> = ({ isOpen, onClose, order, onSuccess }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [selectedCourier, setSelectedCourier] = useState<'pathao' | 'steadfast' | 'steadfastapi' | ''>('');
  const [courierConfig, setCourierConfig] = useState<CourierConfig | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [itemWeight, setItemWeight] = useState('0.5');
  const [deliveryType, setDeliveryType] = useState('48'); // 48 hours delivery for Pathao
  const [codAmount, setCodAmount] = useState('');

  // Steadfast Courier specific states
  const [steadfastBalance, setSteadfastBalance] = useState<number | null>(null);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [balanceChecked, setBalanceChecked] = useState(false);

  // Location state for Pathao
  const [cities, setCities] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [selectedArea, setSelectedArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  
  // Price calculation state
  const [deliveryPrice, setDeliveryPrice] = useState<number | null>(null);
  const [isCalculatingPrice, setIsCalculatingPrice] = useState(false);
  const [priceCalculated, setPriceCalculated] = useState(false);

  // Pathao token and store management state
  const [authToken, setAuthToken] = useState<string>('');
  const [tokenExpiry, setTokenExpiry] = useState<number | null>(null);
  const [refreshToken, setRefreshToken] = useState<string>('');
  const [isCreatingToken, setIsCreatingToken] = useState(false);
  
  // Manual store ID entry
  const [manualStoreId, setManualStoreId] = useState('');
  const [isValidatingStore, setIsValidatingStore] = useState(false);
  const [validatedStore, setValidatedStore] = useState<any>(null);
  const [showManualStoreEntry, setShowManualStoreEntry] = useState(false);
  
  // Create store form state
  const [showCreateStore, setShowCreateStore] = useState(false);
  
  // Store management state
  const [stores, setStores] = useState<any[]>([]);
  const [selectedStore, setSelectedStore] = useState('');
  const [isLoadingStores, setIsLoadingStores] = useState(false);
  
  const [storeName, setStoreName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [secondaryContact, setSecondaryContact] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storeCityId, setStoreCityId] = useState('');
  const [storeZoneId, setStoreZoneId] = useState('');
  const [storeAreaId, setStoreAreaId] = useState('');
  const [isCreatingStore, setIsCreatingStore] = useState(false);

  // Store creation location data
  const [storeCities, setStoreCities] = useState<any[]>([]);
  const [storeZones, setStoreZones] = useState<any[]>([]);
  const [storeAreas, setStoreAreas] = useState<any[]>([]);
  const [isLoadingStoreCities, setIsLoadingStoreCities] = useState(false);
  const [isLoadingStoreZones, setIsLoadingStoreZones] = useState(false);
  const [isLoadingStoreAreas, setIsLoadingStoreAreas] = useState(false);

  useEffect(() => {
    if (isOpen && order) {
      setCodAmount(order.amount?.toString() || '0');
      setFullAddress(order.address || '');
      fetchCourierConfig();
      // Load cities when modal opens and Pathao is available
      if (selectedCourier === 'pathao') {
        fetchCities();
      }
    }
  }, [isOpen, order, selectedCourier]);

  // Reset dependent dropdowns when parent changes
  useEffect(() => {
    setZones([]);
    setSelectedZone('');
    setSelectedArea('');
    setAreas([]);
    setDeliveryPrice(null);
    setPriceCalculated(false);
    if (selectedCity) {
      fetchZones(selectedCity);
    }
  }, [selectedCity]);

  useEffect(() => {
    setAreas([]);
    setSelectedArea('');
    setDeliveryPrice(null);
    setPriceCalculated(false);
    if (selectedZone) {
      fetchAreas(selectedZone);
    }
  }, [selectedZone]);

  // Store creation location cascading effects
  useEffect(() => {
    if (showCreateStore && authToken && storeCities.length === 0) {
      fetchStoreCities();
    }
  }, [showCreateStore, authToken]);

  useEffect(() => {
    if (storeCityId) {
      fetchStoreZones(storeCityId);
    }
  }, [storeCityId]);

  useEffect(() => {
    if (storeZoneId) {
      fetchStoreAreas(storeZoneId);
    }
  }, [storeZoneId]);

  const fetchCities = async () => {
    try {
      if (!profile?.brand_id) {
        throw new Error('Brand ID is required');
      }

      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);
      
      const citiesData = await shippingService.getPathaoCities();
      setCities(citiesData);
    } catch (error: any) {
      console.error('Error fetching cities:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load cities. Please try again.",
        variant: "destructive"
      });
    }
  };

  const fetchZones = async (cityId: string) => {
    try {
      if (!profile?.brand_id) {
        throw new Error('Brand ID is required');
      }

      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);
      
      const zonesData = await shippingService.getPathaoZones(Number(cityId));
      setZones(zonesData);
    } catch (error: any) {
      console.error('Error fetching zones:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to load zones. Please try again.",
        variant: "destructive"
      });
    }
  };

  const fetchAreas = async (zoneId: string) => {
    try {
      if (!profile?.brand_id) {
        throw new Error('Brand ID is required');
      }

      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);
      
      const areasData = await shippingService.getPathaoAreas(Number(zoneId));
      setAreas(areasData);
    } catch (error: any) {
      console.error('Error fetching areas:', error);
      toast({
        title: "Error", 
        description: error.message || "Failed to load areas. Please try again.",
        variant: "destructive"
      });
    }
  };

  const calculateDeliveryPrice = async () => {
    if (!selectedCity || !selectedZone || !selectedArea) {
      toast({
        title: "Missing Information",
        description: "Please select city, zone, and area to calculate delivery price.",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.brand_id) {
      toast({
        title: "No Brand ID",
        description: "Brand ID is required for price calculation.",
        variant: "destructive"
      });
      return;
    }

    setIsCalculatingPrice(true);
    
    try {
      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);

      const priceData = await shippingService.calculatePathaoPrice({
        store_id: 148430, // Default store ID - should be configurable
        item_type: 2, // General items
        recipient_city: Number(selectedCity),
        recipient_zone: Number(selectedZone),
        recipient_area: Number(selectedArea),
        delivery_type: parseInt(deliveryType),
        item_weight: parseFloat(itemWeight),
        item_quantity: order?.quantity || 1,
        amount_to_collect: parseFloat(codAmount)
      });

      setDeliveryPrice(priceData.total_charge || priceData.delivery_charge);
      setPriceCalculated(true);
      
      toast({
        title: "Price Calculated",
        description: `Delivery charge: ৳${priceData.total_charge || priceData.delivery_charge}`,
      });
    } catch (error: any) {
      console.error('Error calculating price:', error);
      toast({
        title: "Calculation Failed",
        description: error.message || "Failed to calculate delivery price. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCalculatingPrice(false);
    }
  };

  // Token management functions
  const createAuthToken = async () => {
    setIsCreatingToken(true);
    
    try {
      if (!profile?.brand_id) {
        throw new Error('Brand ID is required');
      }

      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);
      
      const token = await shippingService.getPathaoToken();
      
      setAuthToken(token);
      setTokenExpiry(Date.now() + (3600 * 1000)); // 1 hour expiry
      
      toast({
        title: "Token Created",
        description: "Pathao access token created successfully.",
      });

      // Auto-load stores after token creation
      await fetchStores(token);
    } catch (error: any) {
      console.error('Error creating token:', error);
      toast({
        title: "Token Creation Failed",
        description: error.message || "Failed to create Pathao access token. Please check your configuration.",
        variant: "destructive"
      });
    } finally {
      setIsCreatingToken(false);
    }
  };

  // Store management functions
  const fetchStores = async (token?: string) => {
    if (!profile?.brand_id) {
      toast({
        title: "No Brand ID",
        description: "Brand ID is required to fetch stores.",
        variant: "destructive"
      });
      return;
    }

    setIsLoadingStores(true);
    
    try {
      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);

      const storesData = await shippingService.getPathaoStores();
      setStores(storesData);
      
      if (storesData.length === 0) {
        toast({
          title: "No Stores Found",
          description: "You don't have any stores configured. You can create a new store below.",
          variant: "default"
        });
      } else {
        toast({
          title: "Stores Loaded",
          description: `Found ${storesData.length} store(s). Please select one to continue.`,
          variant: "default"
        });
      }
    } catch (error: any) {
      console.error('Error fetching stores:', error);
      toast({
        title: "Failed to Load Stores",
        description: error.message || "Failed to fetch your Pathao stores. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingStores(false);
    }
  };

  const createStore = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "No Brand ID",
        description: "Brand ID is required to create stores.",
        variant: "destructive"
      });
      return;
    }

    // Validate required fields and exclude placeholder values
    const invalidPlaceholderValues = ['loading', 'no-cities', 'no-zones', 'no-areas'];
    
    if (!storeName || !contactName || !contactNumber || !storeAddress || 
        !storeCityId || !storeZoneId || !storeAreaId ||
        invalidPlaceholderValues.includes(storeCityId) ||
        invalidPlaceholderValues.includes(storeZoneId) ||
        invalidPlaceholderValues.includes(storeAreaId)) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required store details and select valid locations.",
        variant: "destructive"
      });
      return;
    }

    setIsCreatingStore(true);
    
    try {
      // Note: Store creation through API is not available in the current Pathao service
      // Users need to create stores through the Pathao dashboard
      toast({
        title: "Store Creation",
        description: "Please create your store through the Pathao dashboard first. Once created, it will appear in the stores list.",
        variant: "default"
      });

      // Reset form
      setStoreName('');
      setContactName('');
      setContactNumber('');
      setSecondaryContact('');
      setStoreAddress('');
      setStoreCityId('');
      setStoreZoneId('');
      setStoreAreaId('');
      setShowCreateStore(false);
      
      // Refresh stores to check if any new ones were added
      await fetchStores();
    } catch (error: any) {
      console.error('Error creating store:', error);
      toast({
        title: "Store Creation Failed",
        description: error.message || "Failed to create Pathao store. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCreatingStore(false);
    }
  };

  // Store creation location functions
  const fetchStoreCities = async () => {
    if (!profile?.brand_id) return;

    setIsLoadingStoreCities(true);
    
    try {
      const { createPathaoService } = await import('@/lib/services/pathao');
      const pathaoService = createPathaoService(profile.brand_id);
      
      const citiesData = await pathaoService.getCities();
      setStoreCities(citiesData);
    } catch (error: any) {
      console.error('Error fetching store cities:', error);
      toast({
        title: "Failed to Load Cities",
        description: error.message || "Failed to fetch Pathao cities for store creation.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingStoreCities(false);
    }
  };

  const fetchStoreZones = async (cityId: string) => {
    if (!profile?.brand_id || !cityId) return;

    setIsLoadingStoreZones(true);
    setStoreZones([]);
    setStoreAreas([]);
    setStoreZoneId('');
    setStoreAreaId('');
    
    try {
      const { createPathaoService } = await import('@/lib/services/pathao');
      const pathaoService = createPathaoService(profile.brand_id);
      
      const zonesData = await pathaoService.getZones(Number(cityId));
      setStoreZones(zonesData);
    } catch (error: any) {
      console.error('Error fetching store zones:', error);
      toast({
        title: "Failed to Load Zones",
        description: error.message || "Failed to fetch zones for the selected city.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingStoreZones(false);
    }
  };

  const fetchStoreAreas = async (zoneId: string) => {
    if (!profile?.brand_id || !zoneId) return;

    setIsLoadingStoreAreas(true);
    setStoreAreas([]);
    setStoreAreaId('');
    
    try {
      const { createPathaoService } = await import('@/lib/services/pathao');
      const pathaoService = createPathaoService(profile.brand_id);
      
      const areasData = await pathaoService.getAreas(Number(zoneId));
      setStoreAreas(areasData);
    } catch (error: any) {
      console.error('Error fetching store areas:', error);
      toast({
        title: "Failed to Load Areas",
        description: error.message || "Failed to fetch areas for the selected zone.",
        variant: "destructive"
      });
    } finally {
      setIsLoadingStoreAreas(false);
    }
  };

  // Manual store ID validation
  const validateStoreId = async () => {
    if (!profile?.brand_id || !manualStoreId.trim()) {
      toast({
        title: "Invalid Input",
        description: "Please enter a store ID to validate.",
        variant: "destructive"
      });
      return;
    }

    setIsValidatingStore(true);
    setValidatedStore(null);
    
    try {
      const { createPathaoService } = await import('@/lib/services/pathao');
      const pathaoService = createPathaoService(profile.brand_id);

      // If we have a selected zone, fetch stores for that zone
      if (selectedZone) {
        const storesData = await pathaoService.getStores(Number(selectedZone));
        const foundStore = storesData.find((store: any) => 
          String(store.store_id) === manualStoreId.trim()
        );

        if (foundStore) {
          setValidatedStore(foundStore);
          setSelectedStore(String(foundStore.store_id));
          toast({
            title: "Store Validated",
            description: `Store "${foundStore.store_name}" is valid.`,
            variant: "default"
          });
        } else {
          throw new Error('Store ID not found in your Pathao account for this zone');
        }
      } else {
        throw new Error('Please select a zone first to validate stores');
      }
    } catch (error: any) {
      console.error('Error validating store ID:', error);
      toast({
        title: "Validation Failed",
        description: error.message || "Failed to validate store ID. Please check the ID and try again.",
        variant: "destructive"
      });
      setValidatedStore(null);
      setSelectedStore('');
    } finally {
      setIsValidatingStore(false);
    }
  };

  const fetchCourierConfig = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching courier config:', error);
        return;
      }

      setCourierConfig(data as CourierConfig);
    } catch (error) {
      console.error('Error fetching courier config:', error);
    }
  };

  const getAvailableCouriers = () => {
    const couriers = [];
    if (courierConfig?.pathao_courier) {
      couriers.push({ value: 'pathao', label: 'Pathao Courier', description: 'Fast delivery service' });
    }
    if (courierConfig?.steadfast) {
      couriers.push({ value: 'steadfast', label: 'Steadfast', description: 'Reliable courier service' });
    }
    if (courierConfig?.steadfastapi) {
      couriers.push({ value: 'steadfastapi', label: 'Steadfast Courier', description: 'Advanced Steadfast integration with balance tracking' });
    }
    return couriers;
  };

  // Function to check Steadfast balance
  const checkSteadfastBalance = async () => {
    if (!profile?.brand_id) return;

    setIsCheckingBalance(true);
    try {
      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile.brand_id);

      const result = await shippingService.getSteadfastBalance();

      if (result && result.current_balance !== undefined) {
        setSteadfastBalance(result.current_balance || 0);
        setBalanceChecked(true);
        toast({
          title: "Balance Retrieved",
          description: `Current balance: ৳${result.current_balance || 0}`,
        });
      } else {
        throw new Error('Invalid balance response');
      }
    } catch (error: any) {
      console.error('Error checking Steadfast balance:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to check balance. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsCheckingBalance(false);
    }
  };

  const handleCreateShipping = async () => {
    if (!order || !selectedCourier) {
      toast({
        title: "Error",
        description: "Please select a courier service.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Prepare shipping data based on selected courier
      let shippingData;
      
      if (selectedCourier === 'pathao') {
        // Validate location selection for Pathao
        if (!selectedCity || !selectedZone || !selectedArea) {
          toast({
            title: "Missing Location",
            description: "Please select city, zone, and area for Pathao delivery.",
            variant: "destructive"
          });
          return;
        }

        shippingData = {
          provider: 'pathao',
          order_details: {
            authToken: authToken,
            store_id: 148430, // Default store ID - should be configurable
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
            amount_to_collect: parseFloat(codAmount)
          }
        } as any;
      } else if (selectedCourier === 'steadfast') {
        shippingData = {
          provider: 'steadfast',
          order_details: {
            invoice: order.id,
            recipient_name: order.customer_name,
            recipient_phone: order.phone_number,
            recipient_address: order.address,
            cod_amount: parseFloat(codAmount),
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
            cod_amount: parseFloat(codAmount),
            special_instruction: specialInstructions,
            item_description: order.product_name,
            item_quantity: order.quantity || 1,
            amount_to_collect: parseFloat(codAmount)
          }
        };
      }

      // Call RouteXpress service to create shipping order
      const { createRouteXpressService } = await import('@/lib/services/routexpress-shipping');
      const shippingService = createRouteXpressService(profile?.brand_id || '');

      let result;
      if (selectedCourier === 'pathao') {
        result = await shippingService.createPathaoOrder(shippingData.order_details);
      } else if (selectedCourier === 'steadfast' || selectedCourier === 'steadfastapi') {
        result = await shippingService.createSteadfastOrder(shippingData.order_details);
      } else {
        throw new Error('Unsupported courier service');
      }

      // Update order with tracking information and shipping provider
      const providerName = selectedCourier === 'pathao' 
        ? 'Pathao Courier' 
        : (selectedCourier === 'steadfastapi' || selectedCourier === 'steadfast') 
        ? 'Steadfast Courier' 
        : 'Unknown Provider';
      
      const trackingId = result.consignment_id || result.order_id || result.tracking_id || result.invoice_id;
      
      const { error: updateError } = await supabase
        .from('orders')
        .update({
          tracking_number: trackingId,
          shipping_provider: providerName,
          order_status: 'shipped',
          updated_at: new Date().toISOString()
        })
        .eq('id', order.id);

      if (updateError) {
        throw updateError;
      }

      toast({
        title: "Success",
        description: `Shipping order created successfully with ${selectedCourier}. Tracking: ${trackingId}`,
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error creating shipping order:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to create shipping order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const availableCouriers = getAvailableCouriers();

  if (!order) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Truck className="w-5 h-5" />
            Create Shipping Order
          </DialogTitle>
          <DialogDescription>
            Create a shipping order with your preferred courier service
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-500">Order Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-gray-400" />
                  <div>
                    <div className="text-sm font-medium">{order.product_name}</div>
                    <div className="text-xs text-gray-500">Qty: {order.quantity}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-gray-400" />
                  <div>
                    <div className="text-sm font-medium">৳{order.amount}</div>
                    <div className="text-xs text-gray-500">Total Amount</div>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-sm font-medium">{order.customer_name}</div>
                  <div className="text-xs text-gray-500">{order.address}</div>
                  <div className="flex items-center gap-1 mt-1">
                    <Phone className="w-3 h-3 text-gray-400" />
                    <span className="text-xs text-gray-500">{order.phone_number}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Courier Selection */}
          {availableCouriers.length > 0 ? (
            <div className="space-y-4">
              <Label className="text-sm font-medium">Select Courier Service</Label>
              <div className="grid gap-3">
                {availableCouriers.map((courier) => (
                  <div
                    key={courier.value}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                      selectedCourier === courier.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => {
                      const newCourier = courier.value as 'pathao' | 'steadfast' | 'steadfastapi';
                      setSelectedCourier(newCourier);
                      
                      // Load cities when Pathao is selected
                      if (newCourier === 'pathao') {
                        fetchCities();
                      }
                      
                      // Reset balance state when switching courier
                      if (newCourier !== 'steadfastapi') {
                        setSteadfastBalance(null);
                        setBalanceChecked(false);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">{courier.label}</div>
                        <div className="text-sm text-gray-500">{courier.description}</div>
                      </div>
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        selectedCourier === courier.value ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                      }`}>
                        {selectedCourier === courier.value && (
                          <div className="w-full h-full rounded-full bg-white scale-50"></div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Card>
              <CardContent className="p-6 text-center">
                <Truck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <h3 className="font-medium text-gray-900 mb-2">No Courier Services Configured</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Please configure Pathao or Steadfast courier services in your settings before creating shipping orders.
                </p>
                <Button variant="outline" onClick={() => window.open('/settings', '_blank')}>
                  Go to Settings
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Pathao Token and Store Management */}
          {selectedCourier === 'pathao' && (
            <div className="space-y-4">
              <Label className="text-sm font-medium">Pathao Setup</Label>
              
              {/* Step 1: Create Access Token */}
              <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-medium text-blue-900">1. Create Access Token</Label>
                    <p className="text-xs text-blue-700 mt-1">
                      {authToken ? 'Token created successfully' : 'Required to access Pathao API'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {authToken && (
                      <div className="flex items-center gap-1 text-green-600">
                        <CheckCircle className="w-4 h-4" />
                        <span className="text-xs">Connected</span>
                      </div>
                    )}
                    <Button
                      onClick={createAuthToken}
                      variant="outline"
                      size="sm"
                      disabled={isCreatingToken}
                    >
                      {isCreatingToken ? (
                        <>
                          <div className="w-4 h-4 border-2 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mr-2" />
                          Creating...
                        </>
                      ) : authToken ? (
                        'Refresh Token'
                      ) : (
                        'Create Token'
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              {/* Step 2: Store Configuration */}
              {authToken && (
                <div className="bg-green-50 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <Label className="text-sm font-medium text-green-900">2. Store Configuration</Label>
                  </div>
                  <p className="text-xs text-green-700">
                    Using your configured Pathao store for shipping operations.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Address and Location Selection for Pathao */}
          {selectedCourier === 'pathao' && authToken && (
            <div className="space-y-4">
              <Label className="text-sm font-medium">Delivery Address & Location</Label>
              
              {/* Delivery Address Input */}
              <div className="space-y-2">
                <Label htmlFor="full-address" className="text-sm">Complete Delivery Address</Label>
                <Textarea
                  id="full-address"
                  placeholder="Enter complete delivery address (House/Flat, Road, Area, City)"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
                <p className="text-xs text-gray-500">
                  This will be used as the delivery address. Location selection below is for price calculation.
                </p>
              </div>

              {/* Location Selection for Price Calculation */}
              <div className="bg-blue-50 rounded-lg p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <Label className="text-sm font-medium text-blue-900">Location for Price Calculation</Label>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-sm">City</Label>
                    <Select value={selectedCity} onValueChange={setSelectedCity}>
                      <SelectTrigger>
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

                  <div className="space-y-2">
                    <Label htmlFor="zone" className="text-sm">Zone</Label>
                    <Select value={selectedZone} onValueChange={setSelectedZone} disabled={!zones.length}>
                      <SelectTrigger>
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

                  <div className="space-y-2">
                    <Label htmlFor="area" className="text-sm">Area</Label>
                    <Select value={selectedArea} onValueChange={setSelectedArea} disabled={!areas.length}>
                      <SelectTrigger>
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

                {/* Price Calculation */}
                <div className="bg-white rounded-lg p-4 space-y-3 border border-blue-200">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Delivery Charge</Label>
                    <Button
                      onClick={calculateDeliveryPrice}
                      variant="outline"
                      size="sm"
                      disabled={!selectedCity || !selectedZone || !selectedArea || !authToken || isCalculatingPrice}
                    >
                      {isCalculatingPrice ? (
                        <>
                          <div className="w-4 h-4 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin mr-2" />
                          Calculating...
                        </>
                      ) : (
                        <>
                          <DollarSign className="w-4 h-4 mr-2" />
                          Calculate Price
                        </>
                      )}
                    </Button>
                  </div>
                  
                  {deliveryPrice !== null && priceCalculated && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-800">
                          Delivery Charge: ৳{deliveryPrice}
                        </span>
                      </div>
                    </div>
                  )}
                  
                  {!selectedCity || !selectedZone || !selectedArea ? (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">
                        Please select city, zone, and area to calculate delivery charge.
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          )}

          {/* Shipping Details */}
          {selectedCourier && (
            <div className="space-y-4">
              <Label className="text-sm font-medium">Shipping Details</Label>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="cod-amount" className="text-sm">COD Amount</Label>
                  <Input
                    id="cod-amount"
                    type="number"
                    placeholder="Enter COD amount"
                    value={codAmount}
                    onChange={(e) => setCodAmount(e.target.value)}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="item-weight" className="text-sm">Item Weight (kg)</Label>
                  <Input
                    id="item-weight"
                    type="number"
                    step="0.1"
                    placeholder="0.5"
                    value={itemWeight}
                    onChange={(e) => setItemWeight(e.target.value)}
                  />
                </div>
              </div>

              {selectedCourier === 'pathao' && (
                <div className="space-y-2">
                  <Label htmlFor="delivery-type" className="text-sm">Delivery Type</Label>
                  <Select value={deliveryType} onValueChange={setDeliveryType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select delivery type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="48">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span>48 Hours</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="24">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span>24 Hours</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="special-instructions" className="text-sm">Special Instructions (Optional)</Label>
                <Textarea
                  id="special-instructions"
                  placeholder="Enter any special delivery instructions"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          {/* Steadfast Courier Balance Check */}
          {selectedCourier === 'steadfastapi' && (
            <div className="space-y-4">
              <Label className="text-sm font-medium">Steadfast Courier Balance</Label>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h4 className="font-medium">Current Balance</h4>
                      <p className="text-sm text-gray-500">Check your available balance before creating orders</p>
                    </div>
                    <div className="text-right">
                      {balanceChecked && steadfastBalance !== null ? (
                        <div className="text-lg font-semibold text-green-600">
                          ৳{steadfastBalance}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-400">Not checked</div>
                      )}
                    </div>
                  </div>
                  
                  <Button
                    onClick={checkSteadfastBalance}
                    disabled={isCheckingBalance}
                    variant="outline"
                    className="w-full"
                  >
                    {isCheckingBalance ? (
                      <>
                        <div className="w-4 h-4 border-2 border-gray-400 border-t-gray-600 rounded-full animate-spin mr-2" />
                        Checking Balance...
                      </>
                    ) : (
                      <>
                        <DollarSign className="w-4 h-4 mr-2" />
                        Check Balance
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              className="flex-1"
              onClick={handleCreateShipping}
              disabled={
                !selectedCourier || 
                isLoading || 
                availableCouriers.length === 0 ||
                (selectedCourier === 'pathao' && (
                  !authToken || 
                  !selectedCity || 
                  !selectedZone || 
                  !selectedArea ||
                  !fullAddress?.trim() ||
                  !itemWeight?.trim() ||
                  !codAmount?.trim()
                ))
              }
            >
              {isLoading ? 'Creating...' : 'Create Shipping Order'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};