'use client'

import React, { useState, useEffect, useRef } from 'react';
import { X, ArrowLeft, ArrowRight, Check, Link as LinkIcon, Copy, Package, CreditCard, Truck, FileText, Search, ChevronRight, Plus, ChevronDown, DollarSign } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useOnboarding } from '@/hooks/use-onboarding';
import { toast } from '@/hooks/use-toast';
import { Badge } from '@/app/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import { CURRENCY_OPTIONS, CURRENCY_SYMBOLS } from '@/contexts/CurrencyContext';
import { NotificationHelpers } from '@/lib/services/notification-service';
import { Capacitor } from '@capacitor/core';
import { SuccessModal } from '@/app/components/common/SuccessModal';

interface CreateCheckoutLinkModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number;
  image_url?: string | null;
  images?: string[] | null;
  product_images?: any[] | null;
  category?: string | null;
  brand?: string | null;
  product_type: 'clothes' | 'electronics' | 'other';
}

interface PaymentMethod {
  name: string;
  enabled: boolean;
  displayName: string;
}

export function CreateCheckoutLinkModal({ onClose, onSuccess }: CreateCheckoutLinkModalProps) {
  const { user, profile, brand } = useAuth();
  const { updateStep } = useOnboarding();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const successDataRef = useRef<{ productName: string } | null>(null);

  // Form state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [shippingOptions, setShippingOptions] = useState<Array<{ city: string; cost: string }>>([]);
  const [currentCity, setCurrentCity] = useState('');
  const [currentCost, setCurrentCost] = useState('');
  const [remark, setRemark] = useState('');
  const [currency, setCurrency] = useState(brand?.default_currency || 'USD');

  // Products browsing
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Payment methods
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<PaymentMethod[]>([]);
  // Variant pricing breakdown for electronics
  const [variantPricing, setVariantPricing] = useState<Array<{ key: string; label: string; price: number }>>([]);
  const [loadingVariantPricing, setLoadingVariantPricing] = useState(false);

  // Update currency when brand data loads
  useEffect(() => {
    if (brand?.default_currency) {
      setCurrency(brand.default_currency);
    }
  }, [brand]);

  const steps = [
    { number: 1, title: 'Select Product', icon: Package },
    { number: 2, title: 'Payment Methods', icon: CreditCard },
    { number: 3, title: 'Shipping Details', icon: Truck },
    { number: 4, title: 'Review & Create', icon: FileText },
  ];

  // Fetch products when modal opens
  useEffect(() => {
    if (currentStep === 1 && profile?.brand_id) {
      fetchProducts();
    }
  }, [currentStep, profile?.brand_id]);

  // Fetch payment methods when reaching step 2
  useEffect(() => {
    if (currentStep === 2 && profile?.brand_id) {
      fetchPaymentMethods();
    }
  }, [currentStep, profile?.brand_id]);

  // Fetch variant pricing breakdown when reviewing electronics product
  useEffect(() => {
    const fetchVariantPricing = async () => {
      if (!selectedProduct || selectedProduct.product_type !== 'electronics') {
        setVariantPricing([]);
        return;
      }
      try {
        setLoadingVariantPricing(true);
        const { data: rows, error } = await supabase
          .from('product_variants' as any)
          .select('color, storage_capacity, ram, price')
          .eq('product_id', selectedProduct.id);
        if (error) throw error;

        // Group by non-color axes so colors share the same price
        const map = new Map<string, { label: string; price: number }>();
        (rows || []).forEach((r: any) => {
          const parts: string[] = [];
          if (r.storage_capacity) parts.push(String(r.storage_capacity));
          if (r.ram) parts.push(String(r.ram));
          const key = parts.join('|') || 'Default';
          const existing = map.get(key);
          const priceNum = Number(r.price) || 0;
          if (!existing) {
            map.set(key, { label: parts.join(' · ') || 'Default', price: priceNum });
          } else {
            map.set(key, { label: existing.label, price: Math.min(existing.price, priceNum) });
          }
        });
        const list = Array.from(map.entries()).map(([k, v]) => ({ key: k, label: v.label, price: v.price }));
        setVariantPricing(list);
      } catch (e) {
        setVariantPricing([]);
      } finally {
        setLoadingVariantPricing(false);
      }
    };
    if (currentStep === 4) fetchVariantPricing();
  }, [currentStep, selectedProduct]);

  const fetchProducts = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoadingProducts(true);
      
      // Fetch products from clothes, products (electronics), and otheritems tables
      const [clothesResult, productsResult, otherItemsResult] = await Promise.all([
        supabase
          .from('clothes')
          .select('id, name, sku, selling_price, price, image_url, images, category, brand')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('products')
          .select('id, product_name, name, sku, selling_price, base_price, product_images, product_category, brand')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('otheritems' as any)
          .select('id, name, sku, selling_price, base_price, images, category')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50)
      ]);

      const clothesError = clothesResult.error;
      const productsError = productsResult.error;
      const otherItemsError = otherItemsResult.error;

      if (clothesError) throw clothesError;
      if (productsError) throw productsError;
      if (otherItemsError) throw otherItemsError;

      // Format clothes products
      const clothesProducts: Product[] = (clothesResult.data || []).map(item => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        price: item.selling_price || item.price || 0,
        image_url: item.image_url,
        images: item.images,
        category: item.category,
        brand: item.brand,
        product_type: 'clothes' as const,
      }));

      // Format electronics products with min variant price
      const electronicsProductsRaw = (productsResult.data || []) as any[];
      let minPriceMap: Record<string, number> = {};
      if (electronicsProductsRaw.length > 0) {
        const ids = electronicsProductsRaw.map((p: any) => p.id);
        const { data: variants } = await supabase
          .from('product_variants' as any)
          .select('product_id, price')
          .in('product_id', ids);
        if (variants) {
          (variants as any[]).forEach(v => {
            const pid = v.product_id;
            const price = Number(v.price) || 0;
            if (minPriceMap[pid] === undefined) minPriceMap[pid] = price;
            else minPriceMap[pid] = Math.min(minPriceMap[pid], price);
          });
        }
      }

      const electronicsProducts: Product[] = electronicsProductsRaw.map((item: any) => {
        // Get first image from product_images if available
        const productImages = item.product_images as any[] | null;
        const firstImage = productImages && productImages.length > 0 
          ? (typeof productImages[0] === 'string' ? productImages[0] : productImages[0]?.url || productImages[0]?.image_url)
          : null;

        return {
          id: item.id,
          name: item.product_name || item.name || 'Unnamed Product',
          sku: item.sku || '',
          price: (minPriceMap[item.id] !== undefined ? minPriceMap[item.id] : (item.selling_price || item.base_price || 0)),
          image_url: firstImage,
          images: productImages ? productImages.map((img: any) => typeof img === 'string' ? img : img?.url || img?.image_url) : null,
          product_images: productImages,
          category: item.product_category,
          brand: item.brand || '',
          product_type: 'electronics' as const,
        };
      });

      // Format other items products
      const otherProducts: Product[] = (otherItemsResult.data || []).map((item: any) => {
        // Get first image from images array if available
        const images = item.images as any[] | null;
        const firstImage = images && images.length > 0 
          ? (typeof images[0] === 'string' ? images[0] : images[0]?.url || images[0]?.image_url)
          : null;

        return {
          id: item.id,
          name: item.name || 'Unnamed Product',
          sku: item.sku || '',
          price: item.selling_price || item.base_price || 0,
          image_url: firstImage,
          images: images ? images.map((img: any) => typeof img === 'string' ? img : img?.url || img?.image_url) : null,
          category: item.category,
          brand: '',
          product_type: 'other' as const,
        };
      });

      // Combine all types of products
      setProducts([...clothesProducts, ...electronicsProducts, ...otherProducts]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Error",
        description: "Failed to fetch products",
        variant: "destructive"
      });
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchPaymentMethods = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      const methods: PaymentMethod[] = [];
      
      if (data) {
        if (data.stripe) methods.push({ name: 'stripe', enabled: true, displayName: 'Credit/Debit Card' });
        if (data.ssl_commerce) methods.push({ name: 'ssl_commerce', enabled: true, displayName: 'SSL Commerce' });
        if (data.bkash) methods.push({ name: 'bkash', enabled: true, displayName: 'bKash' });
        if (data.nagad) methods.push({ name: 'nagad', enabled: true, displayName: 'Nagad' });
        if (data.pathaopay) methods.push({ name: 'pathaopay', enabled: true, displayName: 'Pathao Pay' });
        if (data.cash) methods.push({ name: 'cash', enabled: true, displayName: 'Cash on Delivery' });
        if (data.bank_transfer) methods.push({ name: 'bank_transfer', enabled: true, displayName: 'Bank Transfer' });
      }

      setAvailablePaymentMethods(methods);
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      toast({
        title: "Error",
        description: "Failed to fetch payment methods",
        variant: "destructive"
      });
    }
  };

  const handleCreateCheckoutLink = async () => {
    if (!selectedProduct || !profile?.brand_id || !user?.id) {
      toast({
        title: "Error",
        description: "Missing required information",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);

      // Generate the link first
      const link = selectedProduct.product_type === 'electronics'
        ? `https://spenspay.spensit.com/checkout/electronics/${profile.brand_id}/${selectedProduct.id}`
        : `https://spenspay.spensit.com/checkout/${profile.brand_id}/${selectedProduct.id}`;

      const checkoutLinkData = {
        product_id: selectedProduct.id,
        product_type: selectedProduct.product_type,
        brand_id: profile.brand_id,
        order_sku: selectedProduct.sku,
        name: selectedProduct.name,
        phone: '',
        email: '',
        payment_methods: selectedPaymentMethods,
        shipping_options: shippingOptions.map(opt => ({
          city: opt.city,
          cost: parseFloat(opt.cost) || 0
        })),
        currency: currency,
        checkout_url: link
      };

      const { data, error } = await supabase
        .from('checkoutlink')
        .insert([checkoutLinkData])
        .select()
        .single();

      if (error) throw error;

      setGeneratedLink(link);
      
      // Mark onboarding step 4 as complete
      await updateStep(4, true);

      // Send local notification
      if (Capacitor.isNativePlatform()) {
        await NotificationHelpers.sendNow(
          '🎉 Checkout Link Created!',
          `Your checkout link for "${selectedProduct.name}" is ready to share!`
        );
      }

      // Store success data in ref so it persists after modal closes
      successDataRef.current = { productName: selectedProduct.name };

      // Close the modal first (hide it)
      onClose();
      
      // Show success modal after a small delay to allow modal to close animation
      setTimeout(() => {
        setShowSuccessModal(true);
      }, 300);
    } catch (error) {
      console.error('Error creating checkout link:', error);
      toast({
        title: "Error",
        description: `Failed to create checkout link: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedLink);
    toast({
      title: "Copied!",
      description: "Checkout link copied to clipboard",
    });
  };

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return selectedProduct !== null;
      case 2:
        return selectedPaymentMethods.length > 0;
      case 3:
        return shippingOptions.length > 0;
      case 4:
        return true;
      default:
        return false;
    }
  };

  const addShippingOption = () => {
    if (currentCity.trim() && currentCost.trim()) {
      setShippingOptions([...shippingOptions, { city: currentCity, cost: currentCost }]);
      setCurrentCity('');
      setCurrentCost('');
    }
  };

  const removeShippingOption = (index: number) => {
    setShippingOptions(shippingOptions.filter((_, i) => i !== index));
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const togglePaymentMethod = (methodName: string) => {
    setSelectedPaymentMethods(prev => 
      prev.includes(methodName)
        ? prev.filter(m => m !== methodName)
        : [...prev, methodName]
    );
  };

  // Currency Dropdown Component
  const CurrencyDropdown = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);

    const filteredCurrencies = CURRENCY_OPTIONS.filter(c => 
      c.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
      c.value.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSelect = (currencyCode: string) => {
      setCurrency(currencyCode);
      setIsOpen(false);
      setSearchTerm('');
    };

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          setIsOpen(false);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selected = CURRENCY_OPTIONS.find(c => c.value === currency);

    return (
      <div className="relative" ref={dropdownRef}>
        <Label className="text-sm font-medium text-gray-700 mb-2">Currency</Label>
        <button
          type="button" 
          onClick={() => setIsOpen(!isOpen)}
          className="w-full bg-white border-2 border-gray-200 rounded-xl py-3 px-4 text-left flex justify-between items-center hover:border-gray-300 transition-colors"
        >
          <span className="font-medium text-gray-900">
            {selected ? `${selected.symbol} - ${selected.label}` : 'Select Currency'}
          </span>
          <ChevronDown size={20} className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute z-10 mt-2 w-full bg-white shadow-lg rounded-xl border-2 border-gray-200 max-h-96 overflow-y-auto"
            >
              <div className="p-2 sticky top-0 bg-white border-b border-gray-100 z-10">
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search currency..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-gray-50 rounded-lg py-2 pl-10 pr-4 border border-gray-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <ul>
                {filteredCurrencies.map(curr => (
                  <li
                    key={curr.value}
                    onClick={() => handleSelect(curr.value)}
                    className={`px-4 py-3 hover:bg-blue-50 cursor-pointer flex justify-between items-center transition-colors ${
                      curr.value === currency ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div>
                      <span className="font-bold text-gray-900">{curr.value}</span>
                      <span className="text-gray-500 ml-2 text-sm">{curr.label.split(' - ')[1]}</span>
                    </div>
                    <span className="text-lg">{curr.symbol}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-white">Create Checkout Link</h2>
            <button
              onClick={onClose}
              className="text-white/90 hover:text-white transition-colors p-2 rounded-full hover:bg-white/10"
            >
              <X size={24} />
            </button>
          </div>

          {/* Progress Steps */}
          {currentStep < 5 && (
            <div className="flex items-center justify-between">
              {steps.map((step, index) => (
                <React.Fragment key={step.number}>
                  <div className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${
                        currentStep >= step.number
                          ? 'bg-white text-blue-600 scale-110'
                          : 'bg-white/20 text-white/60'
                      }`}
                    >
                      {currentStep > step.number ? (
                        <Check size={20} />
                      ) : (
                        <step.icon size={20} />
                      )}
                    </div>
                    <span className={`text-xs mt-2 font-medium ${
                      currentStep >= step.number ? 'text-white' : 'text-white/60'
                    }`}>
                      {step.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 mb-6 transition-all duration-300 ${
                      currentStep > step.number ? 'bg-white' : 'bg-white/20'
                    }`} />
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-280px)]">
          {/* Step 1: Select Product */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right duration-300">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <Input
                  placeholder="Search products by name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 rounded-xl border-gray-200"
                />
              </div>

              {loadingProducts ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="mx-auto text-gray-300 mb-3" size={48} />
                  <p className="text-gray-500">No products found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => setSelectedProduct(product)}
                      className={`p-4 rounded-xl border-2 transition-all text-left hover:shadow-md ${
                        selectedProduct?.id === product.id
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex gap-3">
                        {(product.image_url || product.images?.[0]) && (
                          <img
                            src={product.image_url || product.images?.[0]}
                            alt={product.name}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 truncate">{product.name}</h3>
                          <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                          <p className="text-lg font-bold text-blue-600 mt-1">
                            {CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{Number(product.price).toFixed(2)}
                          </p>
                        </div>
                        {selectedProduct?.id === product.id && (
                          <Check className="text-blue-600 flex-shrink-0" size={24} />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 2: Payment Methods */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-right duration-300">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select Payment Methods</h3>
                <p className="text-sm text-gray-600">Choose which payment methods customers can use</p>
              </div>

              {availablePaymentMethods.length === 0 ? (
                <div className="text-center py-12">
                  <CreditCard className="mx-auto text-gray-300 mb-3" size={48} />
                  <p className="text-gray-500">No payment methods configured</p>
                  <p className="text-sm text-gray-400 mt-2">Please configure payment methods in settings</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {availablePaymentMethods.map((method) => (
                    <button
                      key={method.name}
                      onClick={() => togglePaymentMethod(method.name)}
                      className={`p-4 rounded-xl border-2 transition-all text-left hover:shadow-md ${
                        selectedPaymentMethods.includes(method.name)
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                            selectedPaymentMethods.includes(method.name)
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            <CreditCard size={20} />
                          </div>
                          <div>
                            <h3 className="font-semibold text-gray-900">{method.displayName}</h3>
                            <p className="text-xs text-gray-500">Available</p>
                          </div>
                        </div>
                        {selectedPaymentMethods.includes(method.name) && (
                          <Check className="text-blue-600" size={24} />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Shipping Details */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Shipping & Currency</h3>
                <p className="text-sm text-gray-600">Select currency and add shipping options</p>
              </div>

              {/* Currency Selection */}
              <CurrencyDropdown />

              {/* Added Shipping Options */}
              {shippingOptions.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Added Shipping Options</Label>
                  <div className="flex flex-wrap gap-2">
                    {shippingOptions.map((option, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-2"
                      >
                        <Truck size={16} className="text-blue-600" />
                        <span className="text-sm font-medium text-gray-900">{option.city}</span>
                        <span className="text-sm text-gray-600">-</span>
                        <span className="text-sm font-semibold text-blue-600">${option.cost}</span>
                        <button
                          onClick={() => removeShippingOption(index)}
                          className="ml-2 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Add New Shipping Option */}
              <div className="space-y-4 bg-gray-50 rounded-xl p-4 border border-gray-200">
                <Label className="text-sm font-medium text-gray-700">Add New Shipping Option</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <Input
                      placeholder="City / Region"
                      value={currentCity}
                      onChange={(e) => setCurrentCity(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addShippingOption();
                        }
                      }}
                      className="h-12 rounded-xl border-gray-200"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      placeholder="Cost ($)"
                      value={currentCost}
                      onChange={(e) => setCurrentCost(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addShippingOption();
                        }
                      }}
                      className="h-12 rounded-xl border-gray-200"
                      step="0.01"
                      min="0"
                    />
                    <Button
                      type="button"
                      onClick={addShippingOption}
                      disabled={!currentCity.trim() || !currentCost.trim()}
                      className="h-12 px-6 bg-blue-600 hover:bg-blue-700 rounded-xl flex-shrink-0"
                    >
                      <Plus size={18} />
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Press Enter or click + to add the shipping option
                </p>
              </div>

              <div>
                <Label htmlFor="remark" className="text-sm font-medium text-gray-700 mb-2">
                  Remark (Optional)
                </Label>
                <Textarea
                  id="remark"
                  placeholder="Add any special instructions or notes..."
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  className="rounded-xl border-gray-200 min-h-[100px]"
                />
              </div>
            </div>
          )}

          {/* Step 4: Review & Create */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right duration-300">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Review Your Checkout Link</h3>
                <p className="text-sm text-gray-600">Please verify all details before creating</p>
              </div>

              <div className="space-y-4">
                {/* Product Summary */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Package size={18} className="text-blue-600" />
                    <h4 className="font-semibold text-gray-900">Product</h4>
                  </div>
                  <div className="flex gap-3">
                    {(selectedProduct?.image_url || selectedProduct?.images?.[0]) && (
                      <img
                        src={selectedProduct?.image_url || selectedProduct?.images?.[0]}
                        alt={selectedProduct?.name}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-gray-900">{selectedProduct?.name}</p>
                      <p className="text-sm text-gray-500">SKU: {selectedProduct?.sku}</p>
                      <p className="text-lg font-bold text-blue-600 mt-1">
                        {CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{Number(selectedProduct?.price || 0).toFixed(2)}
                      </p>
                      {/* Variant pricing breakdown for electronics */}
                      {selectedProduct?.product_type === 'electronics' && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500 mb-1">Pricing options</p>
                          {loadingVariantPricing ? (
                            <p className="text-xs text-gray-500">Loading...</p>
                          ) : variantPricing.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {variantPricing.map((opt: any) => (
                                <span key={opt.key} className="px-2 py-1 rounded-lg bg-gray-100 text-xs text-gray-800">
                                  {opt.label} · {(CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$')}{Number(opt.price).toFixed(2)}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-gray-500">No variant pricing found</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Payment Methods Summary */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard size={18} className="text-blue-600" />
                    <h4 className="font-semibold text-gray-900">Payment Methods</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedPaymentMethods.map((method) => {
                      const methodInfo = availablePaymentMethods.find(m => m.name === method);
                      return (
                        <Badge key={method} variant="secondary" className="text-sm">
                          {methodInfo?.displayName || method}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                {/* Currency Summary */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <DollarSign size={18} className="text-blue-600" />
                    <h4 className="font-semibold text-gray-900">Currency</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS]} - {CURRENCY_OPTIONS.find(c => c.value === currency)?.label}
                  </div>
                </div>

                {/* Shipping Summary */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Truck size={18} className="text-blue-600" />
                    <h4 className="font-semibold text-gray-900">Shipping Options</h4>
                  </div>
                  <div className="space-y-2">
                    {shippingOptions.map((option, index) => (
                      <div key={index} className="flex justify-between items-center py-2 border-b border-gray-200 last:border-0">
                        <span className="text-gray-900 font-medium">{option.city}</span>
                        <span className="font-semibold text-blue-600">{CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS]}{option.cost}</span>
                      </div>
                    ))}
                    {remark && (
                      <div className="pt-2 border-t border-gray-200">
                        <span className="text-gray-600 text-sm">Remark:</span>
                        <p className="text-gray-900 text-sm mt-1">{remark}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Success - Show Link */}
          {currentStep === 5 && (
            <div className="space-y-6 animate-in fade-in zoom-in duration-500">
              <div className="text-center py-8">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Check className="text-green-600" size={40} />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Checkout Link Created!</h3>
                <p className="text-gray-600">Share this link with your customers</p>
              </div>

              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6">
                <Label className="text-sm font-medium text-gray-700 mb-2">Your Checkout Link</Label>
                <div className="flex gap-2 mt-2">
                  <Input
                    value={generatedLink}
                    readOnly
                    className="font-mono text-sm bg-white border-gray-200"
                  />
                  <Button
                    onClick={handleCopyLink}
                    className="flex-shrink-0 bg-blue-600 hover:bg-blue-700"
                  >
                    <Copy size={18} className="mr-2" />
                    Copy
                  </Button>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Tip:</strong> You can share this link via email, SMS, or social media. 
                  Customers can complete their purchase directly through this link.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {currentStep < 5 && (
          <div className="border-t border-gray-200 p-6 bg-gray-50">
            <div className="flex justify-between">
              {currentStep > 1 ? (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(prev => prev - 1)}
                  className="gap-2 rounded-xl"
                >
                  <ArrowLeft size={18} />
                  Back
                </Button>
              ) : (
                <div />
              )}

              {currentStep < 4 ? (
                <Button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={!canProceedToNextStep()}
                  className="gap-2 bg-blue-600 hover:bg-blue-700 rounded-xl"
                >
                  Continue
                  <ArrowRight size={18} />
                </Button>
              ) : (
                <Button
                  onClick={handleCreateCheckoutLink}
                  disabled={loading}
                  className="gap-2 bg-green-600 hover:bg-green-700 rounded-xl"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      Creating...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      Create Link
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="border-t border-gray-200 p-6 bg-gray-50">
            <Button
              onClick={onClose}
              className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl h-12"
            >
              Done
            </Button>
          </div>
        )}
      </div>
      
      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        title="Checkout link created successfully"
        description={successDataRef.current ? `Your checkout link for "${successDataRef.current.productName}" is ready to share!` : 'Your checkout link is ready to share!'}
        onClose={() => {
          setShowSuccessModal(false);
          successDataRef.current = null;
          onSuccess();
        }}
      />
    </div>
  );
}

