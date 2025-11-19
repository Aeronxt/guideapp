"use client";

import React, { useState, useEffect } from 'react';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';

interface PathaoShippingProps {
  onOrderCreated?: (orderId: string) => void;
  onPriceCalculated?: (price: number) => void;
}

export default function PathaoShipping({ onOrderCreated, onPriceCalculated }: PathaoShippingProps) {
  const { toast } = useToast();
  const { profile } = useAuth();
  
  // State for dropdowns
  const [cities, setCities] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  
  // Selected values
  const [selectedCity, setSelectedCity] = useState<number | null>(null);
  const [selectedZone, setSelectedZone] = useState<number | null>(null);
  const [selectedArea, setSelectedArea] = useState<number | null>(null);
  const [selectedStore, setSelectedStore] = useState<number | null>(null);
  
  // Order details
  const [orderDetails, setOrderDetails] = useState({
    merchant_order_id: '',
    sender_name: '',
    sender_phone: '',
    recipient_name: '',
    recipient_phone: '',
    recipient_address: '',
    recipient_landmark: '',
    item_type: 1, // 1 = Parcel
    item_quantity: 1,
    item_weight: 0.5,
    item_description: '',
    item_category: 'General',
    delivery_type: 48, // 48 hours delivery
    price_to_collect: 0,
    special_instruction: ''
  });
  
  // Price calculation
  const [calculatedPrice, setCalculatedPrice] = useState<number | null>(null);
  const [isCalculatingPrice, setIsCalculatingPrice] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  
  // Loading states
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [isLoadingZones, setIsLoadingZones] = useState(false);
  const [isLoadingAreas, setIsLoadingAreas] = useState(false);
  const [isLoadingStores, setIsLoadingStores] = useState(false);

  // Pathao service instance
  const [shippingService, setShippingService] = useState<any>(null);

  // Initialize shipping service with brand ID
  useEffect(() => {
    if (profile?.brand_id) {
      const service = createRouteXpressService(profile.brand_id);
      setShippingService(service);
    }
  }, [profile?.brand_id]);

  // Load cities on component mount
  useEffect(() => {
    if (shippingService) {
      loadCities();
    }
  }, [shippingService]);

  const loadCities = async () => {
    if (!shippingService) return;
    
    setIsLoadingCities(true);
    try {
      const citiesData = await shippingService.getPathaoCities();
      setCities(citiesData);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load cities. Please check your Pathao configuration.",
        variant: "destructive",
      });
    } finally {
      setIsLoadingCities(false);
    }
  };

  const handleCityChange = async (cityId: number) => {
    if (!shippingService) return;
    
    setSelectedCity(cityId);
    setSelectedZone(null);
    setSelectedArea(null);
    setSelectedStore(null);
    setZones([]);
    setAreas([]);
    setStores([]);
    
    setIsLoadingZones(true);
    try {
      const zonesData = await shippingService.getPathaoZones(cityId);
      setZones(zonesData);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load zones",
        variant: "destructive",
      });
    } finally {
      setIsLoadingZones(false);
    }
  };

  const handleZoneChange = async (zoneId: number) => {
    if (!shippingService) return;
    
    setSelectedZone(zoneId);
    setSelectedArea(null);
    setSelectedStore(null);
    setAreas([]);
    setStores([]);
    
    setIsLoadingAreas(true);
    setIsLoadingStores(true);
    
    try {
      const [areasData, storesData] = await Promise.all([
        shippingService.getPathaoAreas(zoneId),
        shippingService.getPathaoStores()
      ]);
      
      setAreas(areasData);
      setStores(storesData);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load areas and stores",
        variant: "destructive",
      });
    } finally {
      setIsLoadingAreas(false);
      setIsLoadingStores(false);
    }
  };

  const calculatePrice = async () => {
    if (!shippingService) {
      toast({
        title: "Error",
        description: "Shipping service not initialized",
        variant: "destructive",
      });
      return;
    }

    if (!selectedCity || !selectedZone || !selectedArea || !orderDetails.recipient_name) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsCalculatingPrice(true);
    
    try {
      const priceData = await shippingService.calculatePathaoPrice({
        store_id: 148430, // Default store ID - should be configurable
        item_type: orderDetails.item_type,
        recipient_city: selectedCity,
        recipient_zone: selectedZone,
        recipient_area: selectedArea,
        delivery_type: orderDetails.delivery_type,
        item_weight: orderDetails.item_weight,
        item_quantity: orderDetails.item_quantity,
        amount_to_collect: orderDetails.price_to_collect
      });

      setCalculatedPrice(priceData.total_charge || priceData.delivery_charge);
      
      if (onPriceCalculated) {
        onPriceCalculated(priceData.total_charge || priceData.delivery_charge);
      }

      toast({
        title: "Success",
        description: `Delivery charge: ৳${priceData.total_charge || priceData.delivery_charge}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to calculate price",
        variant: "destructive",
      });
    } finally {
      setIsCalculatingPrice(false);
    }
  };

  const createOrder = async () => {
    if (!shippingService) {
      toast({
        title: "Error",
        description: "Shipping service not initialized",
        variant: "destructive",
      });
      return;
    }

    if (!selectedStore || !selectedCity || !selectedZone || !selectedArea) {
      toast({
        title: "Error",
        description: "Please select all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsCreatingOrder(true);
    
    try {
      const token = await shippingService.getPathaoToken();
      
      const orderData = await shippingService.createPathaoOrder({
        authToken: token,
        store_id: selectedStore,
        merchant_order_id: orderDetails.merchant_order_id || `ORDER_${Date.now()}`,
        recipient_name: orderDetails.recipient_name,
        recipient_phone: orderDetails.recipient_phone,
        recipient_address: orderDetails.recipient_address,
        recipient_city: selectedCity,
        recipient_zone: selectedZone,
        recipient_area: selectedArea,
        delivery_type: orderDetails.delivery_type,
        item_type: orderDetails.item_type,
        special_instruction: orderDetails.special_instruction,
        item_quantity: orderDetails.item_quantity,
        item_weight: orderDetails.item_weight,
        item_description: orderDetails.item_description,
        amount_to_collect: orderDetails.price_to_collect
      });
      
      if (onOrderCreated) {
        onOrderCreated(orderData.order_id || orderData.consignment_id);
      }

      toast({
        title: "Success",
        description: `Order created successfully! Order ID: ${orderData.order_id || orderData.consignment_id}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create order",
        variant: "destructive",
      });
    } finally {
      setIsCreatingOrder(false);
    }
  };

  // Show configuration message if no brand ID
  if (!profile?.brand_id) {
    return (
      <div className="space-y-6 p-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-gray-800">Pathao Shipping</h2>
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <p className="text-yellow-800">Please log in to use Pathao shipping services.</p>
        </div>
      </div>
    );
  }

  // Show configuration message if shipping service not initialized
  if (!shippingService) {
    return (
      <div className="space-y-6 p-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-gray-800">Pathao Shipping</h2>
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <p className="text-blue-800">Initializing shipping service...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-white rounded-lg shadow-lg">
      <h2 className="text-2xl font-bold text-gray-800">Pathao Shipping</h2>
      
      {/* Location Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
          <select
            value={selectedCity || ''}
            onChange={(e) => handleCityChange(Number(e.target.value))}
            disabled={isLoadingCities}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select City</option>
            {cities.map((city) => (
              <option key={city.city_id || city.id} value={city.city_id || city.id}>
                {city.city_name || city.name}
              </option>
            ))}
          </select>
          {isLoadingCities && <p className="text-sm text-gray-500 mt-1">Loading cities...</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Zone</label>
          <select
            value={selectedZone || ''}
            onChange={(e) => handleZoneChange(Number(e.target.value))}
            disabled={isLoadingZones || !selectedCity}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Zone</option>
            {zones.map((zone) => (
              <option key={zone.zone_id || zone.id} value={zone.zone_id || zone.id}>
                {zone.zone_name || zone.name}
              </option>
            ))}
          </select>
          {isLoadingZones && <p className="text-sm text-gray-500 mt-1">Loading zones...</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Area</label>
          <select
            value={selectedArea || ''}
            onChange={(e) => setSelectedArea(Number(e.target.value))}
            disabled={isLoadingAreas || !selectedZone}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Area</option>
            {areas.map((area) => (
              <option key={area.area_id || area.id} value={area.area_id || area.id}>
                {area.area_name || area.name}
              </option>
            ))}
          </select>
          {isLoadingAreas && <p className="text-sm text-gray-500 mt-1">Loading areas...</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Store</label>
          <select
            value={selectedStore || ''}
            onChange={(e) => setSelectedStore(Number(e.target.value))}
            disabled={isLoadingStores || !selectedZone}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Store</option>
            {stores.map((store) => (
              <option key={store.store_id || store.id} value={store.store_id || store.id}>
                {store.store_name || store.name}
              </option>
            ))}
          </select>
          {isLoadingStores && <p className="text-sm text-gray-500 mt-1">Loading stores...</p>}
        </div>
      </div>

      {/* Order Details */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-800">Order Details</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Merchant Order ID</label>
            <input
              type="text"
              value={orderDetails.merchant_order_id}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, merchant_order_id: e.target.value }))}
              placeholder="Optional - auto-generated if empty"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Item Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={orderDetails.item_weight}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, item_weight: Number(e.target.value) }))}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Item Description</label>
            <input
              type="text"
              value={orderDetails.item_description}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, item_description: e.target.value }))}
              placeholder="Package description"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">COD Amount (৳)</label>
            <input
              type="number"
              value={orderDetails.price_to_collect}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, price_to_collect: Number(e.target.value) }))}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sender Name</label>
            <input
              type="text"
              value={orderDetails.sender_name}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, sender_name: e.target.value }))}
              placeholder="Your store name"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Sender Phone</label>
            <input
              type="tel"
              value={orderDetails.sender_phone}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, sender_phone: e.target.value }))}
              placeholder="01712345678"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Name</label>
            <input
              type="text"
              value={orderDetails.recipient_name}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, recipient_name: e.target.value }))}
              placeholder="Customer name"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Phone</label>
            <input
              type="tel"
              value={orderDetails.recipient_phone}
              onChange={(e) => setOrderDetails(prev => ({ ...prev, recipient_phone: e.target.value }))}
              placeholder="01712345678"
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Address</label>
          <textarea
            value={orderDetails.recipient_address}
            onChange={(e) => setOrderDetails(prev => ({ ...prev, recipient_address: e.target.value }))}
            placeholder="Full delivery address"
            rows={3}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Landmark (Optional)</label>
          <input
            type="text"
            value={orderDetails.recipient_landmark}
            onChange={(e) => setOrderDetails(prev => ({ ...prev, recipient_landmark: e.target.value }))}
            placeholder="Nearby landmark"
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Special Instructions (Optional)</label>
          <textarea
            value={orderDetails.special_instruction}
            onChange={(e) => setOrderDetails(prev => ({ ...prev, special_instruction: e.target.value }))}
            placeholder="Any special delivery instructions"
            rows={2}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Price Calculation */}
      {calculatedPrice && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <h4 className="text-lg font-semibold text-green-800">Calculated Price</h4>
          <p className="text-2xl font-bold text-green-600">৳{calculatedPrice}</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-4">
        <button
          onClick={calculatePrice}
          disabled={isCalculatingPrice || !selectedCity || !selectedZone || !selectedArea}
          className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCalculatingPrice ? 'Calculating...' : 'Calculate Price'}
        </button>

        <button
          onClick={createOrder}
          disabled={isCreatingOrder || !selectedStore || !selectedCity || !selectedZone || !selectedArea}
          className="px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isCreatingOrder ? 'Creating Order...' : 'Create Order'}
        </button>
      </div>
    </div>
  );
}