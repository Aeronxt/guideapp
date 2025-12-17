'use client'

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, Check, Copy, Package, CreditCard, Truck, Search, Plus, ChevronDown, Share, Trash2, DollarSign } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { toast } from 'sonner';
import { CURRENCY_OPTIONS, CURRENCY_SYMBOLS } from '@/contexts/CurrencyContext';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import { useOnboarding } from '@/hooks/use-onboarding';
import { NotificationHelpers } from '@/lib/services/notification-service';
import { Capacitor } from '@capacitor/core';
import { SuccessModal } from '@/app/components/common/SuccessModal';

interface MobileCreateCheckoutLinkModalProps {
  isOpen: boolean;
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
  product_type: 'clothes' | 'electronics';
}

interface PaymentMethod {
  name: string;
  enabled: boolean;
  displayName: string;
}

const PAYMENT_METHODS_MAP: Record<string, string> = {
  'stripe': 'Credit/Debit Card',
  'ssl_commerce': 'SSL Commerce',
  'bkash': 'bKash',
  'nagad': 'Nagad',
  'pathaopay': 'Pathao Pay',
  'cash': 'Cash on Delivery',
  'bank_transfer': 'Bank Transfer',
};

export const MobileCreateCheckoutLinkModal = ({ isOpen, onClose, onSuccess }: MobileCreateCheckoutLinkModalProps) => {
  const { user, profile, brand } = useAuth();
  const { t } = useLanguage();
  const { triggerSuccess } = useHapticFeedback();
  const { updateStep } = useOnboarding();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const successDataRef = useRef<{ productName: string } | null>(null);

  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };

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

  useEffect(() => {
    if (step === 1 && profile?.brand_id && isOpen) {
      fetchProducts();
    }
  }, [step, profile?.brand_id, isOpen]);

  useEffect(() => {
    if (step === 2 && profile?.brand_id && isOpen) {
      fetchPaymentMethods();
    }
  }, [step, profile?.brand_id, isOpen]);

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
            // Use min price across colors/duplicates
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

    if (step === 4 && isOpen) {
      fetchVariantPricing();
    }
  }, [step, isOpen, selectedProduct]);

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

      // Format electronics products
      const electronicsProductsRaw = (productsResult.data || []);

      // Fetch min variant prices for electronics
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
          name: item.product_name || item.name || getTranslation('checkoutLink.unnamedProduct', 'Unnamed Product'),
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
      const otherItemsProducts: Product[] = (otherItemsResult.data || []).map(item => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        price: item.selling_price || item.base_price || 0,
        image_url: item.images?.[0] || null,
        images: item.images,
        category: item.category,
        brand: '',
        product_type: 'other' as const,
      }));

      // Combine all types of products
      setProducts([...clothesProducts, ...electronicsProducts, ...otherItemsProducts]);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error(getTranslation('checkoutLink.failedToFetchProducts', 'Failed to fetch products'));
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
      toast.error(getTranslation('checkoutLink.failedToFetchPaymentMethods', 'Failed to fetch payment methods'));
    }
  };

  const handleCreateCheckoutLink = async () => {
    if (!selectedProduct || !profile?.brand_id || !user?.id) {
      toast.error(getTranslation('checkoutLink.missingRequiredInformation', 'Missing required information'));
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
      
      // Trigger haptic feedback for success
      await triggerSuccess();

      // Send local notification
      if (Capacitor.isNativePlatform()) {
        await NotificationHelpers.sendNow(
          getTranslation('checkoutLink.checkoutLinkCreated', 'Checkout Link Created!'),
          getTranslation('checkoutLink.checkoutLinkReadyToShare', `Checkout link for ${selectedProduct.name} is ready to share`, { productName: selectedProduct.name })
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
      toast.error(getTranslation('checkoutLink.failedToCreateCheckoutLink', 'Failed to create checkout link'));
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(generatedLink);
    setCopied(true);
    toast.success(getTranslation('checkoutLink.linkCopied', 'Link copied!'));
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const shareData = {
      title: selectedProduct?.name || getTranslation('checkoutLink.checkoutLink', 'Checkout Link'),
      text: getTranslation('checkoutLink.checkoutLinkFor', `Checkout link for ${selectedProduct?.name || ''}`, { productName: selectedProduct?.name || '' }),
      url: generatedLink
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast.success(getTranslation('checkoutLink.linkSharedSuccessfully', 'Link shared successfully'));
      } else {
        await navigator.clipboard.writeText(generatedLink);
        toast.success(getTranslation('checkoutLink.linkCopiedToClipboard', 'Link copied to clipboard'));
      }
    } catch (error) {
      try {
        await navigator.clipboard.writeText(generatedLink);
        toast.success(getTranslation('checkoutLink.linkCopiedToClipboard', 'Link copied to clipboard'));
      } catch {
        toast.error(getTranslation('checkoutLink.unableToShareOrCopyLink', 'Unable to share or copy link'));
      }
    }
  };

  const handleNext = () => {
    if (step === 1 && !selectedProduct) {
      toast.error(getTranslation('checkoutLink.pleaseSelectAProduct', 'Please select a product'));
      return;
    }
    if (step === 2 && selectedPaymentMethods.length === 0) {
      toast.error(getTranslation('checkoutLink.pleaseSelectAtLeastOnePaymentMethod', 'Please select at least one payment method'));
      return;
    }
    if (step === 3 && shippingOptions.length === 0) {
      toast.error(getTranslation('checkoutLink.pleaseAddAtLeastOneShippingOption', 'Please add at least one shipping option'));
      return;
    }
    
    if (step < 4) {
      setStep(step + 1);
    } else {
      handleCreateCheckoutLink();
    }
  };

  const handleClose = () => {
    setStep(1);
    setSelectedProduct(null);
    setSelectedPaymentMethods([]);
    setShippingOptions([]);
    setCurrentCity('');
    setCurrentCost('');
    setRemark('');
    setGeneratedLink('');
    setCopied(false);
    setSearchTerm('');
    onClose();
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

  const togglePaymentMethod = (methodName: string) => {
    setSelectedPaymentMethods(prev => 
      prev.includes(methodName)
        ? prev.filter(m => m !== methodName)
        : [...prev, methodName]
    );
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStepTitle = () => {
    switch (step) {
      case 1: return getTranslation('checkoutLink.selectProduct', 'Select Product');
      case 2: return getTranslation('checkoutLink.paymentMethods', 'Payment Methods');
      case 3: return getTranslation('checkoutLink.shippingOptions', 'Shipping Options');
      case 4: return getTranslation('checkoutLink.review', 'Review');
      case 5: return getTranslation('checkoutLink.linkReady', 'Link Ready');
      default: return '';
    }
  };

  if (!isOpen) return null;

  return (
    <>
    <AnimatePresence>
      <>
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50"
          onClick={handleClose}
        />
        
        {/* Modal */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ 
            type: 'spring', 
            damping: 25, 
            stiffness: 300,
            mass: 0.8
          }}
          className="fixed inset-0 bg-[#0A1F44] z-[60] flex flex-col overflow-hidden rounded-t-3xl pt-safe"
        >
    
      {/* Header */}
      <div className="bg-[#0A1F44] px-4 py-6 flex items-center justify-between sticky top-0 z-10">
        <button 
          onClick={step === 5 ? handleClose : (step === 1 ? handleClose : () => setStep(step - 1))} 
          className="p-2 -ml-2"
        >
          {step === 5 ? (
            <X className="w-6 h-6 text-white" />
          ) : step === 1 ? (
            <X className="w-6 h-6 text-white" />
          ) : (
            <ArrowLeft className="w-6 h-6 text-white" />
          )}
        </button>
        <h1 className="text-lg font-semibold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getStepTitle()}
        </h1>
        <div className="w-6"></div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-24 scrollbar-hide">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {step === 1 && (
              <Step1SelectProduct
                products={filteredProducts}
                selectedProduct={selectedProduct}
                setSelectedProduct={setSelectedProduct}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                loadingProducts={loadingProducts}
                currency={currency}
              />
            )}
            {step === 2 && (
              <Step2PaymentMethods
                availablePaymentMethods={availablePaymentMethods}
                selectedPaymentMethods={selectedPaymentMethods}
                togglePaymentMethod={togglePaymentMethod}
              />
            )}
            {step === 3 && (
              <Step3ShippingOptions
                shippingOptions={shippingOptions}
                currentCity={currentCity}
                setCurrentCity={setCurrentCity}
                currentCost={currentCost}
                setCurrentCost={setCurrentCost}
                addShippingOption={addShippingOption}
                removeShippingOption={removeShippingOption}
                remark={remark}
                setRemark={setRemark}
                currency={currency}
                setCurrency={setCurrency}
              />
            )}
            {step === 4 && (
              <Step4Review
                selectedProduct={selectedProduct}
                selectedPaymentMethods={selectedPaymentMethods}
                shippingOptions={shippingOptions}
                availablePaymentMethods={availablePaymentMethods}
                remark={remark}
                currency={currency}
                variantPricing={variantPricing}
                loadingVariantPricing={loadingVariantPricing}
              />
            )}
            {step === 5 && (
              <Step5Success
                generatedLink={generatedLink}
                copied={copied}
                handleCopyLink={handleCopyLink}
                handleShare={handleShare}
                selectedProduct={selectedProduct}
                handleClose={handleClose}
                onSuccess={onSuccess}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      {step < 5 && (
        <div className="absolute bottom-0 left-0 right-0 px-4 py-6">
          <div className="absolute inset-0 bg-[#0A1F44]/80 backdrop-blur-xl"></div>
          <button
            onClick={handleNext}
            disabled={loading}
            className="relative z-10 w-full bg-white text-[#0A1F44] py-4 rounded-full font-semibold text-base hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          >
            {loading ? getTranslation('checkoutLink.creating', 'Creating...') : step === 4 ? getTranslation('checkoutLink.createLink', 'Create Link') : getTranslation('checkoutLink.continue', 'Continue')}
          </button>
        </div>
      )}
        </motion.div>
      </>
    </AnimatePresence>
    
    {/* Success Modal */}
    <SuccessModal
      isOpen={showSuccessModal}
      title={getTranslation('checkoutLink.checkoutLinkCreatedSuccessfully', 'Checkout Link Created Successfully')}
      description={successDataRef.current ? getTranslation('checkoutLink.checkoutLinkReadyToShare', `Checkout link for ${successDataRef.current.productName} is ready to share`, { productName: successDataRef.current.productName }) : getTranslation('checkoutLink.checkoutLinkReadyToShareGeneric', 'Checkout link is ready to share')}
      onClose={() => {
        setShowSuccessModal(false);
        successDataRef.current = null;
        onSuccess();
      }}
    />
    </>
  );
};

// Step Components

const Step1SelectProduct = ({ products, selectedProduct, setSelectedProduct, searchTerm, setSearchTerm, loadingProducts, currency }: any) => {
  const { t } = useLanguage();
  const currencySymbol = CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$';
  
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {selectedProduct ? selectedProduct.name : getTranslation('checkoutLink.chooseAProduct', 'Choose a Product')}
      </h2>
      <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.selectTheProductForCheckout', 'Select the product for checkout')}
      </p>
    </div>

    <div className="relative">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
      <input
        placeholder={getTranslation('checkoutLink.searchProducts', 'Search products...')}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="w-full pl-12 pr-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>

    {loadingProducts ? (
      <div className="flex justify-center py-12">
        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
      </div>
    ) : products.length === 0 ? (
      <div className="text-center py-12">
        <Package className="mx-auto text-white/30 mb-3" size={48} />
        <p className="text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>{getTranslation('checkoutLink.noProductsFound', 'No products found')}</p>
      </div>
    ) : (
      <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-hide">
        {products.map((product: Product) => (
          <button
            key={product.id}
            onClick={() => setSelectedProduct(product)}
            className={`w-full p-4 rounded-2xl transition-all ${
              selectedProduct?.id === product.id
                ? 'bg-white/20'
                : 'bg-white/10 hover:bg-white/15'
            }`}
          >
            <div className="flex gap-3">
              {((product.image_url || product.images?.[0]) || 
                (product.product_type === 'electronics' && product.product_images?.[0])) && (
                <img
                  src={
                    product.image_url || 
                    product.images?.[0] || 
                    (product.product_type === 'electronics' && product.product_images?.[0] 
                      ? (typeof product.product_images[0] === 'string' 
                          ? product.product_images[0] 
                          : product.product_images[0]?.url || product.product_images[0]?.image_url)
                      : '')
                  }
                  alt={product.name}
                  className="w-16 h-16 object-cover rounded-xl flex-shrink-0"
                />
              )}
              <div className="flex-1 text-left">
                <h3 className="font-semibold text-white text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {product.name}
                </h3>
                <p className="text-xs text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {getTranslation('checkoutLink.sku', 'SKU')}: {product.sku}
                </p>
                <p className="text-lg font-bold text-white mt-1" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {currencySymbol}{Number(product.price).toFixed(2)}
                </p>
              </div>
              {selectedProduct?.id === product.id && (
                <Check className="text-white flex-shrink-0" size={24} />
              )}
            </div>
          </button>
        ))}
      </div>
    )}
  </div>
  );
};

const Step2PaymentMethods = ({ availablePaymentMethods, selectedPaymentMethods, togglePaymentMethod }: any) => {
  const { t } = useLanguage();
  
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.howToPay', 'How to pay?')}
      </h2>
      <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.selectPaymentMethodsForCustomers', 'Select payment methods for customers')}
      </p>
    </div>

    {availablePaymentMethods.length === 0 ? (
      <div className="text-center py-12">
        <CreditCard className="mx-auto text-white/30 mb-3" size={48} />
        <p className="text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>{getTranslation('checkoutLink.noPaymentMethodsAvailable', 'No payment methods available')}</p>
      </div>
    ) : (
      <div className="space-y-3">
        {availablePaymentMethods.map((method: PaymentMethod) => {
          const isSelected = selectedPaymentMethods.includes(method.name);
          return (
            <button
              key={method.name}
              onClick={() => togglePaymentMethod(method.name)}
              className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${
                isSelected 
                  ? 'bg-white/20' 
                  : 'bg-white/10 hover:bg-white/15'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-white" />
                </div>
                <span className="font-medium text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {method.displayName}
                </span>
              </div>
              {isSelected && <Check className="w-5 h-5 text-white" />}
            </button>
          );
        })}
      </div>
    )}
  </div>
  );
};

const Step3ShippingOptions = ({ shippingOptions, currentCity, setCurrentCity, currentCost, setCurrentCost, addShippingOption, removeShippingOption, remark, setRemark, currency, setCurrency }: any) => {
  const { t } = useLanguage();
  const [currencyDropdownOpen, setCurrencyDropdownOpen] = useState(false);
  const [currencySearchTerm, setCurrencySearchTerm] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };

  const currencySymbol = CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$';

  const filteredCurrencies = CURRENCY_OPTIONS.filter(c => 
    c.label.toLowerCase().includes(currencySearchTerm.toLowerCase()) || 
    c.value.toLowerCase().includes(currencySearchTerm.toLowerCase())
  );

  const handleCurrencySelect = (currencyCode: string) => {
    setCurrency(currencyCode);
    setCurrencyDropdownOpen(false);
    setCurrencySearchTerm('');
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedCurrency = CURRENCY_OPTIONS.find(c => c.value === currency);

  return (
    <div className="space-y-6 pt-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('checkoutLink.shippingAndCurrency', 'Shipping and Currency')}
        </h2>
        <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('checkoutLink.selectCurrencyAndAddShippingOptions', 'Select currency and add shipping options')}
        </p>
      </div>

      {/* Currency Selection */}
      <div className="bg-white/10 rounded-2xl p-4" ref={dropdownRef}>
        <p className="text-white/60 text-sm mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('checkoutLink.currency', 'Currency')}
        </p>
        <button
          onClick={() => setCurrencyDropdownOpen(!currencyDropdownOpen)}
          className="w-full px-4 py-3 bg-white/10 rounded-xl text-white text-base focus:outline-none flex justify-between items-center"
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
        >
          <span>{selectedCurrency ? `${selectedCurrency.symbol} - ${selectedCurrency.label}` : getTranslation('checkoutLink.selectCurrency', 'Select Currency')}</span>
          <ChevronDown className={`w-5 h-5 transition-transform ${currencyDropdownOpen ? 'rotate-180' : ''}`} />
        </button>

        {currencyDropdownOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 bg-[#0A1F44] rounded-xl border border-white/20 max-h-80 overflow-y-auto"
          >
            <div className="p-2 sticky top-0 bg-[#0A1F44] border-b border-white/10 z-10">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  type="text"
                  placeholder={getTranslation('checkoutLink.searchCurrency', 'Search currency...')}
                  value={currencySearchTerm}
                  onChange={(e) => setCurrencySearchTerm(e.target.value)}
                  className="w-full bg-white/10 rounded-lg py-2 pl-9 pr-3 text-white placeholder:text-white/40 text-sm focus:outline-none"
                  style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                />
              </div>
            </div>
            <div>
              {filteredCurrencies.map(curr => (
                <button
                  key={curr.value}
                  onClick={() => handleCurrencySelect(curr.value)}
                  className={`w-full px-4 py-3 text-left hover:bg-white/10 transition-colors flex justify-between items-center ${
                    curr.value === currency ? 'bg-white/10' : ''
                  }`}
                >
                  <div>
                    <span className="font-bold text-white text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                      {curr.value}
                    </span>
                    <span className="text-white/60 ml-2 text-xs" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                      {curr.label.includes(' - ') ? curr.label.split(' - ')[1] : curr.label}
                    </span>
                  </div>
                  <span className="text-white text-lg">{curr.symbol}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </div>

    {/* Add New Option */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-sm mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.addShippingOption', 'Add Shipping Option')}
      </p>
      <div className="space-y-3">
        <input
          placeholder={getTranslation('checkoutLink.cityRegion', 'City/Region')}
          value={currentCity}
          onChange={(e) => setCurrentCity(e.target.value)}
          className="w-full px-4 py-3 bg-white/10 rounded-xl text-white placeholder:text-white/40 text-base focus:outline-none"
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
        />
        <div className="flex gap-2">
          <input
            type="number"
            placeholder={getTranslation('checkoutLink.cost', 'Cost')}
            value={currentCost}
            onChange={(e) => setCurrentCost(e.target.value)}
            className="flex-1 px-4 py-3 bg-white/10 rounded-xl text-white placeholder:text-white/40 text-base focus:outline-none"
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
            step="0.01"
            min="0"
          />
          <button
            onClick={addShippingOption}
            disabled={!currentCity.trim() || !currentCost.trim()}
            className="px-6 py-3 bg-white text-[#0A1F44] rounded-xl font-semibold hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>
    </div>

    {/* Added Options */}
    {shippingOptions.length > 0 && (
      <div className="space-y-2">
        <p className="text-sm font-medium text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('checkoutLink.addedOptions', `Added Options (${shippingOptions.length})`, { count: shippingOptions.length })}
        </p>
        {shippingOptions.map((option: any, index: number) => (
          <div
            key={index}
            className="flex items-center justify-between p-4 bg-white/10 rounded-2xl"
          >
            <div className="flex items-center gap-3">
              <Truck className="w-5 h-5 text-white" />
              <div>
                <p className="font-medium text-white text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {option.city}
                </p>
                <p className="text-sm text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {currencySymbol}{option.cost}
                </p>
              </div>
            </div>
            <button
              onClick={() => removeShippingOption(index)}
              className="text-red-400 hover:text-red-300"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    )}

    {/* Remark */}
    <div>
      <label className="block text-sm font-medium text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.remarkOptional', 'Remark (Optional)')}
      </label>
      <textarea
        value={remark}
        onChange={(e) => setRemark(e.target.value)}
        placeholder={getTranslation('checkoutLink.specialInstructions', 'Special instructions or notes')}
        rows={3}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none resize-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>
  </div>
  );
};

const Step4Review = ({ selectedProduct, selectedPaymentMethods, shippingOptions, availablePaymentMethods, remark, currency, variantPricing = [], loadingVariantPricing = false }: any) => {
  const { t } = useLanguage();
  
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };

  const currencySymbol = CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$';
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.review', 'Review')}
      </h2>
      <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.verifyDetailsBeforeCreating', 'Verify details before creating')}
      </p>
    </div>

    {/* Product */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.product', 'Product')}
      </p>
      <div className="flex gap-3">
        {(selectedProduct?.image_url || selectedProduct?.images?.[0]) && (
          <img
            src={selectedProduct?.image_url || selectedProduct?.images?.[0]}
            alt={selectedProduct?.name}
            className="w-16 h-16 object-cover rounded-xl"
          />
        )}
        <div>
          <p className="font-semibold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {selectedProduct?.name}
          </p>
          <p className="text-sm text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {getTranslation('checkoutLink.sku', 'SKU')}: {selectedProduct?.sku}
          </p>
          <p className="text-lg font-bold text-white mt-1" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {CURRENCY_SYMBOLS[currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{Number(selectedProduct?.price || 0).toFixed(2)}
          </p>

          {/* Variant pricing breakdown for electronics */}
          {selectedProduct?.product_type === 'electronics' && (
            <div className="mt-3">
              <p className="text-xs text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                {getTranslation('checkoutLink.pricingOptions', 'Pricing Options')}
              </p>
              {loadingVariantPricing ? (
                <p className="text-xs text-white/60">{getTranslation('checkoutLink.loading', 'Loading...')}</p>
              ) : variantPricing.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {variantPricing.map((opt: any) => (
                    <span key={opt.key} className="px-2 py-1 rounded-lg bg-white/10 text-xs text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                      {opt.label} · {currencySymbol}{Number(opt.price).toFixed(2)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-white/60">{getTranslation('checkoutLink.noVariantPricingFound', 'No variant pricing found')}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Payment Methods */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.paymentMethods', 'Payment Methods')}
      </p>
      <div className="space-y-2">
        {selectedPaymentMethods.map((method: string) => {
          const methodInfo = availablePaymentMethods.find((m: any) => m.name === method);
          return (
            <div key={method} className="flex items-center gap-2">
              <Check className="w-4 h-4 text-white" />
              <span className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                {methodInfo?.displayName || method}
              </span>
            </div>
          );
        })}
      </div>
    </div>

    {/* Currency */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.currency', 'Currency')}
      </p>
      <div className="flex items-center gap-2">
        <DollarSign className="w-4 h-4 text-white" />
        <span className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {currencySymbol} - {CURRENCY_OPTIONS.find(c => c.value === currency)?.label}
        </span>
      </div>
    </div>

    {/* Shipping Options */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.shippingOptions', 'Shipping Options')}
      </p>
      <div className="space-y-2">
        {shippingOptions.map((option: any, index: number) => (
          <div key={index} className="flex justify-between items-center">
            <span className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {option.city}
            </span>
            <span className="text-sm font-semibold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {currencySymbol}{option.cost}
            </span>
          </div>
        ))}
      </div>
      {remark && (
        <div className="mt-3 pt-3 border-t border-white/10">
          <p className="text-white/60 text-xs mb-1" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {getTranslation('checkoutLink.remark', 'Remark')}
          </p>
          <p className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {remark}
          </p>
        </div>
      )}
    </div>
  </div>
  );
};

const Step5Success = ({ generatedLink, copied, handleCopyLink, handleShare, selectedProduct, handleClose, onSuccess }: any) => {
  const { t } = useLanguage();
  
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6"
      >
        <Check className="w-10 h-10 text-white" />
      </motion.div>
      <h2 className="text-3xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.linkReady', 'Link Ready')}
      </h2>
      <p className="text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {selectedProduct?.name}
      </p>
    </div>

    {/* Link Display */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.checkoutLink', 'Checkout Link')}
      </p>
      <div className="bg-white/5 rounded-xl p-3 mb-3 break-all">
        <p className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {generatedLink}
        </p>
      </div>
      <button
        onClick={handleCopyLink}
        className="w-full bg-white text-[#0A1F44] py-3 rounded-full font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      >
        {copied ? (
          <>
            <Check className="w-5 h-5" />
            {getTranslation('checkoutLink.copied', 'Copied!')}
          </>
        ) : (
          <>
            <Copy className="w-5 h-5" />
            {getTranslation('checkoutLink.copyLink', 'Copy Link')}
          </>
        )}
      </button>
    </div>

    {/* Share Section */}
    <div className="bg-white/10 rounded-2xl p-4">
      <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('checkoutLink.shareCheckoutLink', 'Share Checkout Link')}
      </p>
      <button
        onClick={handleShare}
        className="w-full bg-white/10 text-white py-3 rounded-xl font-semibold hover:bg-white/15 transition-colors flex items-center justify-center gap-2"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      >
        <Share className="w-5 h-5" />
        {getTranslation('checkoutLink.share', 'Share')}
      </button>
    </div>

    {/* Actions */}
    <div className="space-y-3 pt-4">
      <button
        onClick={() => {
          handleClose();
          onSuccess();
        }}
        className="w-full bg-white/10 text-white py-4 rounded-full font-semibold hover:bg-white/15 transition-colors"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      >
        {getTranslation('checkoutLink.done', 'Done')}
      </button>
    </div>
  </div>
  );
};
