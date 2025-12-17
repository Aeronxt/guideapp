'use client'

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ArrowLeft, 
  ArrowRight, 
  Link2, 
  Copy, 
  Check, 
  Send, 
  DollarSign,
  User,
  Mail,
  Phone,
  Package,
  CreditCard,
  Plus,
  Trash2,
  ChevronRight,
  ChevronDown,
  Share
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency, CURRENCY_SYMBOLS, CURRENCY_OPTIONS } from '@/contexts/CurrencyContext';
import { toast } from 'sonner';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import type { Database } from '@/integrations/supabase/types';
import { NotificationHelpers } from '@/lib/services/notification-service';
import { Capacitor } from '@capacitor/core';
import { SuccessModal } from '@/app/components/common/SuccessModal';
import { useLanguage } from '@/contexts/LanguageContext';

interface MobilePaymentLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  title: string;
  linkName: string;
  description: string;
  items: Array<{
    id: number;
    name?: string;
    description: string;
    price: number;
    qty: number;
  }>;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  currency: string;
  amount: string;
  paymentMethods: string[];
}

// Currency options imported from CurrencyContext

const PAYMENT_METHODS_MAP = {
  'card': 'Credit/Debit Card',
  'cash': 'Cash',
  'bank_transfer': 'Bank Transfer', 
  'ssl_commerce': 'SSL Commerce',
  'bkash': 'bKash',
  'nagad': 'Nagad',
  'stripe': 'Stripe',
};

export const MobilePaymentLinkModal: React.FC<MobilePaymentLinkModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess 
}) => {
  const { profile, brand, user } = useAuth();
  const { getCurrencySymbol } = useCurrency();
  const { triggerSuccess } = useHapticFeedback();
  const { t } = useLanguage();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [existingItems, setExistingItems] = useState<any[]>([]);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<string[]>(['card']);
  const [generatedLink, setGeneratedLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const successDataRef = useRef<{ title: string } | null>(null);

  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };

  const [formData, setFormData] = useState<FormData>({
    title: '',
    linkName: '',
    description: '',
    items: [],
    customer: { name: '', email: '', phone: '' },
    currency: brand?.default_currency || 'USD',
    amount: '',
    paymentMethods: ['card'],
  });

  useEffect(() => {
    if (isOpen && profile?.brand_id) {
      fetchExistingItems();
      fetchAvailablePaymentMethods();
    }
  }, [isOpen, profile?.brand_id]);

  const fetchExistingItems = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Fetch from all product tables
      const [clothesResult, productsResult, otherItemsResult] = await Promise.allSettled([
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('products')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('otheritems' as any)
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false })
          .limit(50)
      ]);

      const allItems: any[] = [];
      
      // Transform clothes items
      if (clothesResult.status === 'fulfilled' && clothesResult.value.data) {
        const clothesItems = clothesResult.value.data.map(item => ({
          id: item.id,
          name: item.name,
          description: item.name,
          price: item.original_price || 0,
          qty: 1
        }));
        allItems.push(...clothesItems);
      }
      
      // Transform electronics items
      if (productsResult.status === 'fulfilled' && productsResult.value.data) {
        const electronicsItems = productsResult.value.data.map((item: any) => ({
          id: item.id,
          name: item.product_name || item.name || getTranslation('paymentLink.unnamedProduct', 'Unnamed Product'),
          description: item.product_name || item.name || getTranslation('paymentLink.unnamedProduct', 'Unnamed Product'),
          price: item.base_price || 0,
          qty: 1
        }));
        allItems.push(...electronicsItems);
      }
      
      // Transform other items
      if (otherItemsResult.status === 'fulfilled' && otherItemsResult.value.data) {
        const otherItems = otherItemsResult.value.data.map((item: any) => ({
          id: item.id,
          name: item.name || getTranslation('paymentLink.unnamedProduct', 'Unnamed Product'),
          description: item.name || getTranslation('paymentLink.unnamedProduct', 'Unnamed Product'),
          price: item.base_price || 0,
          qty: 1
        }));
        allItems.push(...otherItems);
      }
      
      setExistingItems(allItems);
    } catch (error) {
      console.error('Error fetching items:', error);
    }
  };

  const fetchAvailablePaymentMethods = async () => {
    try {
      if (!profile?.brand_id) {
        setAvailablePaymentMethods(['card']);
        return;
      }

      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching payment methods:', error);
        setAvailablePaymentMethods(['card']);
        return;
      }

      const enabledMethods = ['card'];
      
      if (data) {
        if (data.cash) enabledMethods.push('cash');
        if (data.bank_transfer) enabledMethods.push('bank_transfer');
        if (data.ssl_commerce) enabledMethods.push('ssl_commerce');
        if (data.bkash) enabledMethods.push('bkash');
        if (data.nagad) enabledMethods.push('nagad');
        if (data.stripe) enabledMethods.push('stripe');
      }
      
      setAvailablePaymentMethods(enabledMethods);
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      setAvailablePaymentMethods(['card']);
    }
  };

  const handleClose = () => {
    setStep(1);
    setFormData({
      title: '',
      linkName: '',
      description: '',
      items: [],
      customer: { name: '', email: '', phone: '' },
      currency: brand?.default_currency || 'USD',
      amount: '',
      paymentMethods: ['card'],
    });
    setGeneratedLink('');
    setCopied(false);
    onClose();
  };

  const handleNext = () => {
    if (step === 1) {
      if (!formData.title.trim()) {
        toast.error(getTranslation('paymentLink.pleaseEnterPaymentLinkTitle', 'Please enter a payment link title'));
        return;
      }
    } else if (step === 2) {
      const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
      const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');
      
      if (isNaN(finalAmount) || finalAmount <= 0) {
        toast.error(getTranslation('paymentLink.pleaseAddItemsOrEnterAmount', 'Please add items or enter an amount'));
        return;
      }
    }
    
    if (step < 4) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!profile?.brand_id) {
      toast.error(getTranslation('paymentLink.brandNotFound', 'Brand not found'));
      return;
    }

    setLoading(true);
    
    try {
      const trimmedTitle = formData.title?.trim();
      const trimmedLinkName = formData.linkName?.trim() || formData.title.toLowerCase().replace(/\s+/g, '-');
      
      const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
      const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');
      
      if (isNaN(finalAmount) || finalAmount <= 0) {
        toast.error(getTranslation('paymentLink.amountMustBeValidPositiveNumber', 'Amount must be a valid positive number'));
        return;
      }

      const generateSecureToken = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
        let result = '';
        for (let i = 0; i < 64; i++) {
          result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
      };

      const secureToken = generateSecureToken();

      const { data: existingLink } = await supabase
        .from('payment_links')
        .select('id')
        .eq('brand_id', profile.brand_id)
        .eq('link_name', trimmedLinkName)
        .single();

      if (existingLink) {
        toast.error(getTranslation('paymentLink.linkNameAlreadyExists', 'Link name already exists'));
        return;
      }

      const insertData: Database['public']['Tables']['payment_links']['Insert'] = {
        brand_id: profile.brand_id,
        title: trimmedTitle,
        description: formData.description?.trim() || null,
        link_name: trimmedLinkName,
        amount: finalAmount,
        currency: formData.currency,
        items: formData.items.length > 0 ? JSON.parse(JSON.stringify(formData.items.map(item => ({
          name: item.name || item.description,
          description: item.description,
          price: item.price,
          quantity: item.qty
        })))) : null,
        payment_methods: formData.paymentMethods,
        allow_tips: false,
        collect_customer_info: JSON.parse(JSON.stringify({
          name: true,
          email: true,
          phone: !!formData.customer.phone,
          address: false
        })),
        custom_fields: null,
        redirect_url: null,
        success_message: getTranslation('paymentLink.thankYouForPayment', 'Thank you for your payment!'),
        expires_at: null,
        max_uses: null,
        secure_token: secureToken,
        created_by: user?.id || null
      };

      const { data: paymentLink, error } = await supabase
        .from('payment_links')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Supabase insert error:', error);
        throw error;
      }

      const brandName = brand?.slug || brand?.name?.toLowerCase().replace(/\s+/g, '-') || 'brand';
      const generatedUrl = `https://spenspay.spensit.com/${brandName}/${paymentLink.id}`;
      setGeneratedLink(generatedUrl);

      // Trigger haptic feedback for success
      await triggerSuccess();

      // Send local notification
      if (Capacitor.isNativePlatform()) {
        await NotificationHelpers.sendNow(
          getTranslation('paymentLink.paymentLinkCreatedNotification', '💳 Payment Link Created!'),
          getTranslation('paymentLink.paymentLinkReadyToShareNotification', `Your payment link "${formData.title}" is ready to share with customers!`, { title: formData.title })
        );
      }

      // Store success data in ref so it persists after modal closes
      successDataRef.current = { title: formData.title };

      // Close the modal first (hide it)
      onClose();
      
      // Show success modal after a small delay to allow modal to close animation
      setTimeout(() => {
        setShowSuccessModal(true);
      }, 300);
    } catch (error: any) {
      console.error('Error creating payment link:', error);
      toast.error(error.message || getTranslation('paymentLink.failedToCreatePaymentLink', 'Failed to create payment link'));
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedLink).then(() => {
      setCopied(true);
      toast.success(getTranslation('paymentLink.linkCopied', 'Link copied!'));
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const addItem = (item: any) => {
    if (!formData.items.find(i => i.id === item.id)) {
      setFormData(prev => ({ ...prev, items: [...prev.items, item] }));
    }
  };

  const removeItem = (id: number) => {
    setFormData(prev => ({ ...prev, items: prev.items.filter(item => item.id !== id) }));
  };

  const togglePaymentMethod = (method: string) => {
    const currentMethods = formData.paymentMethods;
    setFormData(prev => ({
      ...prev,
      paymentMethods: currentMethods.includes(method) 
        ? currentMethods.filter(m => m !== method) 
        : [...currentMethods, method] 
    }));
  };

  const currencySymbol = CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$';
  const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
  const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');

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
        <button onClick={step === 5 ? handleClose : (step === 1 ? handleClose : () => setStep(step - 1))} className="p-2 -ml-2">
          {step === 5 ? <X className="w-6 h-6 text-white" /> : step === 1 ? <X className="w-6 h-6 text-white" /> : <ArrowLeft className="w-6 h-6 text-white" />}
        </button>
        <h1 className="text-lg font-semibold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {step === 5 ? getTranslation('paymentLink.linkReady', 'Link Ready!') : step === 1 ? getTranslation('paymentLink.createLink', 'Create Link') : step === 2 ? getTranslation('paymentLink.setAmount', 'Set Amount') : step === 3 ? getTranslation('paymentLink.customerInfo', 'Customer Info') : getTranslation('paymentLink.paymentMethods', 'Payment Methods')}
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
            {step === 1 && <Step1Basic formData={formData} setFormData={setFormData} t={t} />}
            {step === 2 && <Step2Amount formData={formData} setFormData={setFormData} existingItems={existingItems} addItem={addItem} removeItem={removeItem} currencySymbol={currencySymbol} t={t} />}
            {step === 3 && <Step3Customer formData={formData} setFormData={setFormData} t={t} />}
            {step === 4 && <Step4Payment formData={formData} availablePaymentMethods={availablePaymentMethods} togglePaymentMethod={togglePaymentMethod} t={t} />}
            {step === 5 && <Step5Success generatedLink={generatedLink} copied={copied} copyToClipboard={copyToClipboard} formData={formData} handleClose={handleClose} onSuccess={onSuccess} currencySymbol={currencySymbol} finalAmount={finalAmount} brand={brand} t={t} />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer */}
      {step < 5 && (
        <div className="absolute bottom-0 left-0 right-0 px-4 py-6">
          {/* Blurred background */}
          <div className="absolute inset-0 bg-[#0A1F44]/80 backdrop-blur-xl"></div>
          <button
            onClick={handleNext}
            disabled={loading}
            className="relative z-10 w-full bg-white text-[#0A1F44] py-4 rounded-full font-semibold text-base hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          >
            {loading ? getTranslation('paymentLink.creating', 'Creating...') : step === 4 ? getTranslation('paymentLink.createLinkButton', 'Create Link') : getTranslation('paymentLink.continue', 'Continue')}
          </button>
        </div>
      )}
        </motion.div>
      </>
    </AnimatePresence>
    
    {/* Success Modal */}
    <SuccessModal
      isOpen={showSuccessModal}
      title={getTranslation('paymentLink.linkCreatedSuccessfully', 'Payment Link Created Successfully')}
      description={successDataRef.current ? getTranslation('paymentLink.linkReadyToShare', `Payment link for ${successDataRef.current.title} is ready to share`, { title: successDataRef.current.title }) : getTranslation('paymentLink.linkReadyToShare', 'Payment link is ready to share', { title: '' })}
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

const Step1Basic = ({ formData, setFormData, t }: any) => {
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-3xl font-bold text-white mb-4" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {formData.title || getTranslation('paymentLink.paymentLink', 'Payment Link')}
      </h2>
      <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.whatsThisPaymentFor', "What's this payment for?")}
      </p>
    </div>

    <div>
      <label className="block text-sm font-medium text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.paymentTitle', 'Payment Title')}
      </label>
      <input
        type="text"
        value={formData.title}
        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
        placeholder={getTranslation('paymentLink.eGProductPurchase', 'e.g., Product Purchase')}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>

    <div>
      <label className="block text-sm font-medium text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.linkNameOptional', 'Link Name (Optional)')}
      </label>
      <input
        type="text"
        value={formData.linkName}
        onChange={(e) => setFormData({ ...formData, linkName: e.target.value.replace(/\s+/g, '-').toLowerCase() })}
        placeholder={getTranslation('paymentLink.autoGeneratedFromTitle', 'Auto-generated from title')}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>

    <div>
      <label className="block text-sm font-medium text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.descriptionOptional', 'Description (Optional)')}
      </label>
      <textarea
        value={formData.description}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        placeholder={getTranslation('paymentLink.addDetailsAboutThisPayment', 'Add details about this payment')}
        rows={3}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none resize-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>
  </div>
  );
};

const Step2Amount = ({ formData, setFormData, existingItems, addItem, removeItem, currencySymbol, t }: any) => {
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };
  const [showItems, setShowItems] = useState(false);
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const totalAmount = formData.items.reduce((acc: number, item: any) => acc + (item.price * item.qty), 0);
  const [isFocused, setIsFocused] = useState(false);

  const selectedCurrency = CURRENCY_OPTIONS.find(c => c.value === formData.currency);

  return (
    <div className="space-y-6 pt-8">
      {/* Currency Selector */}
      <div className="flex justify-center mb-6">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full text-white hover:bg-white/15 transition-colors"
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          >
            <span className="text-lg">{selectedCurrency?.symbol}</span>
            <span className="text-sm">{selectedCurrency?.value}</span>
            <ChevronDown className={`w-4 h-4 transition-transform ${showCurrencyDropdown ? 'rotate-180' : ''}`} />
          </button>
          
          {showCurrencyDropdown && (
            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-64 bg-white rounded-2xl shadow-xl max-h-60 overflow-y-auto z-50">
              {CURRENCY_OPTIONS.map(currency => (
                <button
                  key={currency.value}
                  onClick={() => {
                    setFormData({ ...formData, currency: currency.value });
                    setShowCurrencyDropdown(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 hover:bg-gray-100 transition-colors ${
                    currency.value === formData.currency ? 'bg-blue-50' : ''
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{currency.symbol}</span>
                    <div className="text-left">
                      <div className="font-medium text-sm">{currency.value}</div>
                      <div className="text-xs text-gray-500">{currency.label.includes(' - ') ? currency.label.split(' - ')[1] : currency.label}</div>
                    </div>
                  </div>
                  {currency.value === formData.currency && (
                    <Check className="w-4 h-4 text-blue-600" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Amount Input (Combined Display and Input) */}
      <div className="flex flex-col items-center mb-8">
        <p className="text-white/60 text-sm mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('paymentLink.amount', 'Amount')}
        </p>
        {formData.items.length === 0 ? (
          <div className="flex items-center gap-1" style={{ marginLeft: '5.5rem' }}>
            <span className="text-5xl font-bold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {currencySymbol}
            </span>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder="0.00"
              className="bg-transparent text-5xl font-bold text-white placeholder:text-white/40 text-left focus:outline-none w-auto min-w-[120px] max-w-[200px]"
              style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
              step="0.01"
              min="0"
            />
          </div>
        ) : (
          <h2 className="text-5xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {currencySymbol}{totalAmount.toFixed(2)}
          </h2>
        )}
      </div>

      {/* Add Items Section */}
      <div>
        <button
          onClick={() => setShowItems(!showItems)}
          className="w-full flex items-center justify-between p-4 bg-white/10 rounded-2xl hover:bg-white/15 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-white" />
            <span className="font-medium text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
              {formData.items.length > 0 ? getTranslation('paymentLink.itemsCount', `Items (${formData.items.length})`, { count: formData.items.length }) : getTranslation('paymentLink.addItems', 'Add Items')}
            </span>
          </div>
          <ChevronDown className={`w-5 h-5 text-white transition-transform ${showItems ? 'rotate-180' : ''}`} />
        </button>

        {showItems && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="mt-3 space-y-2 max-h-48 overflow-y-auto scrollbar-hide"
          >
            {existingItems.map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3 bg-white/5 rounded-2xl"
              >
                <div className="flex-1">
                  <p className="font-medium text-white text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                    {item.name}
                  </p>
                  <p className="text-xs text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                    {currencySymbol}{item.price.toFixed(2)}
                  </p>
                </div>
                <button
                  onClick={() => addItem(item)}
                  disabled={!!formData.items.find((i: any) => i.id === item.id)}
                  className="px-4 py-2 bg-white text-[#0A1F44] rounded-full text-sm font-medium hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                >
                  {formData.items.find((i: any) => i.id === item.id) ? getTranslation('paymentLink.added', 'Added') : getTranslation('paymentLink.addItem', 'Add Item')}
                </button>
              </div>
            ))}
          </motion.div>
        )}
      </div>

      {/* Selected Items */}
      {formData.items.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-white/60 mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {getTranslation('paymentLink.selectedItems', 'Selected Items')}
          </p>
          {formData.items.map((item: any) => (
            <div key={item.id} className="flex items-center justify-between p-3 bg-white/10 rounded-2xl">
              <div className="flex-1">
                <p className="font-medium text-white text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {item.name || item.description}
                </p>
                <p className="text-xs text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {item.qty} × {currencySymbol}{item.price.toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <p className="font-semibold text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  {currencySymbol}{(item.qty * item.price).toFixed(2)}
                </p>
                <button
                  onClick={() => removeItem(item.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Step3Customer = ({ formData, setFormData, t }: any) => {
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.customerInfo', 'Customer Info')}
      </h2>
      <p className="text-white/60 text-sm" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.optionalCustomersCanFillWhenPaying', 'Optional - customers can fill when paying')}
      </p>
    </div>

    <div>
      <input
        type="text"
        value={formData.customer.name}
        onChange={(e) => setFormData({ ...formData, customer: { ...formData.customer, name: e.target.value } })}
        placeholder={getTranslation('paymentLink.fullName', 'Full Name')}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>

    <div>
      <input
        type="email"
        value={formData.customer.email}
        onChange={(e) => setFormData({ ...formData, customer: { ...formData.customer, email: e.target.value } })}
        placeholder={getTranslation('paymentLink.emailAddress', 'Email Address')}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>

    <div>
      <input
        type="tel"
        value={formData.customer.phone}
        onChange={(e) => setFormData({ ...formData, customer: { ...formData.customer, phone: e.target.value } })}
        placeholder={getTranslation('paymentLink.phoneNumber', 'Phone Number')}
        className="w-full px-4 py-4 bg-white/10 rounded-2xl text-white placeholder:text-white/40 text-base focus:outline-none"
        style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
      />
    </div>
  </div>
  );
};

const Step4Payment = ({ formData, availablePaymentMethods, togglePaymentMethod, t }: any) => {
  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string) => {
    const translated = t(key);
    return translated && translated !== key ? translated : fallback;
  };
  
  return (
  <div className="space-y-6 pt-8">
    <div className="text-center mb-8">
      <h2 className="text-2xl font-bold text-white mb-2" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
        {getTranslation('paymentLink.howToPay', 'How to pay?')}
      </h2>
    </div>

    <div className="space-y-3">
      {availablePaymentMethods.map((method: string) => {
        const isSelected = formData.paymentMethods.includes(method);
        return (
          <button
            key={method}
            onClick={() => togglePaymentMethod(method)}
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
                {(() => {
                  const translated = t(`paymentLink.paymentMethod.${method}`);
                  return translated && translated !== `paymentLink.paymentMethod.${method}` ? translated : (PAYMENT_METHODS_MAP[method as keyof typeof PAYMENT_METHODS_MAP] || method);
                })()}
              </span>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60" />
          </button>
        );
      })}
    </div>
  </div>
  );
};

const Step5Success = ({ generatedLink, copied, copyToClipboard, formData, handleClose, onSuccess, currencySymbol, finalAmount, brand, t }: any) => {
  const [email, setEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Helper function to safely get translations with fallbacks
  const getTranslation = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const translated = params ? t(key, params) : t(key);
    return translated && translated !== key ? translated : fallback;
  };

  const handleSendEmail = async () => {
    if (!email.trim()) {
      toast.error(getTranslation('paymentLink.pleaseEnterEmailAddress', 'Please enter an email address'));
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error(getTranslation('paymentLink.pleaseEnterValidEmailAddress', 'Please enter a valid email address'));
      return;
    }

    if (!generatedLink) {
      toast.error(getTranslation('paymentLink.paymentLinkNotAvailable', 'Payment link not available'));
      return;
    }

    setSendingEmail(true);

    try {
      const response = await fetch('/api/payment-links/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerEmail: email.trim(),
          brandName: brand?.name || getTranslation('paymentLink.yourBusiness', 'Your Business'),
          paymentLinkTitle: formData.title,
          paymentLinkUrl: generatedLink,
          amount: finalAmount,
          currency: 'USD', // You might want to get this from formData
          description: formData.description || undefined
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send email');
      }

      const successMsg = getTranslation('paymentLink.paymentLinkSentSuccessfully', `Payment link sent successfully to ${email}`, { email });
      toast.success(successMsg);
      setEmailSent(true);
    } catch (error: any) {
      console.error('Error sending email:', error);
      toast.error(error.message || getTranslation('paymentLink.failedToSendEmail', 'Failed to send email'));
    } finally {
      setSendingEmail(false);
    }
  };

  const handleShare = async () => {
    if (!generatedLink) {
      toast.error(getTranslation('paymentLink.paymentLinkNotAvailable', 'Payment link not available'));
      return;
    }

    const requestText = getTranslation('paymentLink.paymentRequestFor', `Payment request for ${currencySymbol}${finalAmount.toFixed(2)} - ${formData.title}`, { amount: `${currencySymbol}${finalAmount.toFixed(2)}`, title: formData.title });
    const shareData = {
      title: formData.title,
      text: requestText,
      url: generatedLink
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        toast.success(getTranslation('paymentLink.linkSharedSuccessfully', 'Link shared successfully'));
      } else {
        // Fallback: copy to clipboard
        await navigator.clipboard.writeText(generatedLink);
        toast.success(getTranslation('paymentLink.linkCopiedToClipboard', 'Link copied to clipboard'));
      }
    } catch (error) {
      console.error('Error sharing:', error);
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(generatedLink);
        toast.success(getTranslation('paymentLink.linkCopiedToClipboard', 'Link copied to clipboard'));
      } catch (clipboardError) {
        toast.error(getTranslation('paymentLink.unableToShareOrCopyLink', 'Unable to share or copy link'));
      }
    }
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
          {currencySymbol}{finalAmount.toFixed(2)}
        </h2>
        <p className="text-white/60" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {formData.title}
        </p>
      </div>

      {/* Link Display */}
      <div className="bg-white/10 rounded-2xl p-4">
        <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('paymentLink.paymentLink', 'Payment Link')}
        </p>
        <div className="bg-white/5 rounded-xl p-3 mb-3 break-all">
          <p className="text-sm text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
            {generatedLink}
          </p>
        </div>
        <button
          onClick={copyToClipboard}
          className="w-full bg-white text-[#0A1F44] py-3 rounded-full font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center gap-2"
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
        >
          {copied ? (
            <>
              <Check className="w-5 h-5" />
              {getTranslation('paymentLink.copied', 'Copied!')}
            </>
          ) : (
            <>
              <Copy className="w-5 h-5" />
              {getTranslation('paymentLink.copyLink', 'Copy Link')}
            </>
          )}
        </button>
      </div>

      {/* Email Section */}
      <div className="bg-white/10 rounded-2xl p-4">
        <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('paymentLink.sendViaEmail', 'Send via Email')}
        </p>
        <div className="space-y-3">
          <input
            type="email"
            placeholder={getTranslation('paymentLink.enterEmailAddress', 'Enter email address')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-white/10 rounded-xl text-white placeholder:text-white/40 text-sm focus:outline-none"
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
            disabled={sendingEmail || emailSent}
          />
          <button
            onClick={handleSendEmail}
            disabled={sendingEmail || emailSent || !email.trim()}
            className={`w-full py-3 rounded-xl font-semibold text-sm transition-colors flex items-center justify-center gap-2 ${
              emailSent 
                ? 'bg-green-500 text-white cursor-not-allowed' 
                : sendingEmail 
                  ? 'bg-blue-400 text-white cursor-not-allowed' 
                  : 'bg-white text-[#0A1F44] hover:bg-gray-100'
            }`}
            style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
          >
            {sendingEmail ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                {getTranslation('paymentLink.sending', 'Sending...')}
              </>
            ) : emailSent ? (
              <>
                <Check className="w-4 h-4" />
                {getTranslation('paymentLink.sent', 'Sent!')}
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {getTranslation('paymentLink.send', 'Send')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Share Section */}
      <div className="bg-white/10 rounded-2xl p-4">
        <p className="text-white/60 text-xs mb-3" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
          {getTranslation('paymentLink.sharePaymentLink', 'Share Payment Link')}
        </p>
        <button
          onClick={handleShare}
          className="w-full bg-white/10 text-white py-3 rounded-xl font-semibold hover:bg-white/15 transition-colors flex items-center justify-center gap-2"
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
        >
          <Share className="w-5 h-5" />
          {getTranslation('paymentLink.share', 'Share')}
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
          {getTranslation('common.done', 'Done')}
        </button>
      </div>
    </div>
  );
};