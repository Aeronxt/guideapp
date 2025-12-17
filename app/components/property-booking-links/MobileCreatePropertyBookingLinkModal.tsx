'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, Home, MapPin, CheckCircle, Copy, Send, Share2, Check, CreditCard, Calendar, ChevronRight, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';

interface Property {
  id: string;
  property_name: string;
  city?: string;
  country?: string;
  primary_image?: string;
  images?: string[];
}

interface MobileCreatePropertyBookingLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface PaymentMethod {
  name: string;
  enabled: boolean;
  displayName: string;
}

export function MobileCreatePropertyBookingLinkModal({
  isOpen,
  onClose,
  onSuccess
}: MobileCreatePropertyBookingLinkModalProps) {
  const { profile, brand } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<'select' | 'payment-timing' | 'cancellation' | 'payment-methods' | 'generated'>('select');
  const [properties, setProperties] = useState<Property[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(false);
  const [generatedLink, setGeneratedLink] = useState<string>('');
  const [linkId, setLinkId] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [customerEmail, setCustomerEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  
  // Payment timing, cancellation, and payment methods state
  const [paymentTiming, setPaymentTiming] = useState<string[]>([]);
  const [cancellationPolicyType, setCancellationPolicyType] = useState<'free_cancel' | 'no_refund' | ''>('');
  const [cancellationFreeDays, setCancellationFreeDays] = useState<number>(0);
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<string[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);

  const togglePaymentTiming = (timing: 'pay_upfront_online' | 'pay_at_property') => {
    setPaymentTiming(prev => 
      prev.includes(timing)
        ? prev.filter(t => t !== timing)
        : [...prev, timing]
    );
  };

  useEffect(() => {
    if (isOpen && step === 'select') {
      fetchProperties();
    }
  }, [isOpen, step]);

  useEffect(() => {
    if (isOpen && step === 'payment-methods' && profile?.brand_id) {
      fetchPaymentMethods();
    }
  }, [isOpen, step, profile?.brand_id]);

  const fetchProperties = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('properties' as any)
        .select('id, property_name, city, country, primary_image, images')
        .eq('brand_id', profile.brand_id)
        .order('property_name', { ascending: true });

      if (error) throw error;
      setProperties((data as unknown as Property[]) || []);
    } catch (error: any) {
      console.error('Error fetching properties:', error);
      toast({
        title: 'Error',
        description: 'Failed to load properties',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectProperty = (property: Property) => {
    setSelectedProperty(property);
    setStep('payment-timing');
  };

  const fetchPaymentMethods = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoadingPaymentMethods(true);
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      const methods: PaymentMethod[] = [];
      
      methods.push({ name: 'card', enabled: true, displayName: 'Credit/Debit Card' });
      
      if (data) {
        if (data.stripe) methods.push({ name: 'stripe', enabled: true, displayName: 'Stripe' });
        if (data.ssl_commerce) methods.push({ name: 'ssl_commerce', enabled: true, displayName: 'SSL Commerce' });
        if (data.bkash) methods.push({ name: 'bkash', enabled: true, displayName: 'bKash' });
        if (data.nagad) methods.push({ name: 'nagad', enabled: true, displayName: 'Nagad' });
        if (data.pathaopay) methods.push({ name: 'pathaopay', enabled: true, displayName: 'Pathao Pay' });
        if (data.cash) methods.push({ name: 'cash', enabled: true, displayName: 'Cash' });
        if (data.bank_transfer) methods.push({ name: 'bank_transfer', enabled: true, displayName: 'Bank Transfer' });
        if (data.paypal) methods.push({ name: 'paypal', enabled: true, displayName: 'PayPal' });
        if (data.shopify) methods.push({ name: 'shopify', enabled: true, displayName: 'Shopify' });
        if (data.payid) methods.push({ name: 'payid', enabled: true, displayName: 'PayID' });
      }

      setAvailablePaymentMethods(methods);
      if (selectedPaymentMethods.length === 0 && methods.length > 0) {
        setSelectedPaymentMethods([methods[0].name]);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch payment methods',
        variant: 'destructive'
      });
    } finally {
      setLoadingPaymentMethods(false);
    }
  };

  const togglePaymentMethod = (methodName: string) => {
    setSelectedPaymentMethods(prev => 
      prev.includes(methodName)
        ? prev.filter(m => m !== methodName)
        : [...prev, methodName]
    );
  };

  const handleGenerateLink = async () => {
    if (!selectedProperty || !profile?.brand_id) {
      toast({
        title: 'Error',
        description: 'Please select a property',
        variant: 'destructive'
      });
      return;
    }

    if (paymentTiming.length === 0) {
      toast({
        title: 'Error',
        description: 'Please select at least one payment timing option',
        variant: 'destructive'
      });
      return;
    }

    if (!cancellationPolicyType) {
      toast({
        title: 'Error',
        description: 'Please select cancellation policy',
        variant: 'destructive'
      });
      return;
    }

    if (cancellationPolicyType === 'free_cancel' && cancellationFreeDays <= 0) {
      toast({
        title: 'Error',
        description: 'Please enter number of days for free cancellation',
        variant: 'destructive'
      });
      return;
    }

    if (selectedPaymentMethods.length === 0) {
      toast({
        title: 'Error',
        description: 'Please select at least one payment method',
        variant: 'destructive'
      });
      return;
    }

    try {
      setLoading(true);
      
      const linkUrl = `https://spenspay.spensit.com/stay/${profile.brand_id}`;
      
      const linkData: any = {
        brand_id: profile.brand_id,
        property_id: selectedProperty.id,
        link_url: linkUrl,
        payment_timing: paymentTiming,
        cancellation_policy_type: cancellationPolicyType,
        payment_methods: selectedPaymentMethods
      };

      if (cancellationPolicyType === 'free_cancel') {
        linkData.cancellation_free_days = cancellationFreeDays;
      }
      
      const { data, error } = await supabase
        .from('propertybookinglink' as any)
        .insert([linkData])
        .select()
        .single();

      if (error) throw error;

      const linkRecord = data as unknown as { id: string; link_url?: string };
      const fullLink = `${linkUrl}/${linkRecord.id}`;
      
      await supabase
        .from('propertybookinglink' as any)
        .update({ link_url: fullLink })
        .eq('id', linkRecord.id);

      setGeneratedLink(fullLink);
      setLinkId(linkRecord.id);
      setStep('generated');
      
      toast({
        title: 'Success',
        description: 'Property booking link created successfully',
      });
    } catch (error: any) {
      console.error('Error creating link:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create link',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      toast({
        title: 'Copied!',
        description: 'Link copied to clipboard',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive'
      });
    }
  };

  const sendEmailToCustomer = async () => {
    if (!customerEmail.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a customer email address',
        variant: 'destructive'
      });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerEmail)) {
      toast({
        title: 'Error',
        description: 'Please enter a valid email address',
        variant: 'destructive'
      });
      return;
    }

    if (!generatedLink) {
      toast({
        title: 'Error',
        description: 'Link not available',
        variant: 'destructive'
      });
      return;
    }

    setSendingEmail(true);

    try {
      const response = await fetch('/api/property-booking-links/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerEmail: customerEmail.trim(),
          brandName: brand?.name || 'Your Business',
          brandLogo: brand?.logo_url || undefined,
          propertyName: selectedProperty?.property_name || 'Property',
          bookingLinkUrl: generatedLink,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send email');
      }

      toast({
        title: 'Success',
        description: `Property booking link sent successfully to ${customerEmail}`,
      });
      setEmailSent(true);
    } catch (error: any) {
      console.error('Error sending email:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to send email',
        variant: 'destructive'
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleClose = () => {
    setStep('select');
    setSelectedProperty(null);
    setGeneratedLink('');
    setLinkId('');
    setCustomerEmail('');
    setEmailSent(false);
    setCopied(false);
    setPaymentTiming([]);
    setCancellationPolicyType('');
    setCancellationFreeDays(0);
    setSelectedPaymentMethods([]);
    onClose();
  };

  const handleNext = () => {
    if (step === 'select' && selectedProperty) {
      setStep('payment-timing');
    } else if (step === 'payment-timing' && paymentTiming.length > 0) {
      setStep('cancellation');
    } else if (step === 'cancellation' && cancellationPolicyType) {
      if (cancellationPolicyType === 'free_cancel' && cancellationFreeDays <= 0) {
        toast({
          title: 'Error',
          description: 'Please enter number of days for free cancellation',
          variant: 'destructive'
        });
        return;
      }
      setStep('payment-methods');
    } else if (step === 'payment-methods' && selectedPaymentMethods.length > 0) {
      handleGenerateLink();
    }
  };

  const handleBack = () => {
    if (step === 'payment-timing') {
      setStep('select');
    } else if (step === 'cancellation') {
      setStep('payment-timing');
    } else if (step === 'payment-methods') {
      setStep('cancellation');
    }
  };

  const filteredProperties = properties.filter(property =>
    property.property_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.country?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getPropertyImage = (property: Property) => {
    if (property.primary_image) return property.primary_image;
    if (property.images && Array.isArray(property.images) && property.images.length > 0) {
      return property.images[0];
    }
    return null;
  };

  const getStepTitle = () => {
    switch (step) {
      case 'select': return 'Select property';
      case 'payment-timing': return 'Payment timing';
      case 'cancellation': return 'Cancellation policy';
      case 'payment-methods': return 'Payment methods';
      case 'generated': return 'Link ready';
      default: return '';
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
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
                onClick={step === 'generated' ? handleClose : (step === 'select' ? handleClose : handleBack)} 
                className="p-2 -ml-2"
              >
                {step === 'generated' ? (
                  <X className="w-6 h-6 text-white" />
                ) : step === 'select' ? (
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
                  {step === 'select' && (
                    <div className="space-y-4 py-4">
                      {/* Search */}
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                          type="text"
                          placeholder="Search properties..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/50"
                        />
                      </div>

                      {/* Properties List */}
                      {loading ? (
                        <div className="text-center py-12 text-gray-400">Loading properties...</div>
                      ) : filteredProperties.length === 0 ? (
                        <div className="text-center py-12 text-gray-400">
                          <Home className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                          <p>No properties found</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredProperties.map((property) => (
                            <button
                              key={property.id}
                              onClick={() => handleSelectProperty(property)}
                              className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                                selectedProperty?.id === property.id
                                  ? 'border-white bg-white/20'
                                  : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                              }`}
                            >
                              <div className="flex items-center gap-4">
                                {getPropertyImage(property) ? (
                                  <img
                                    src={getPropertyImage(property)!}
                                    alt={property.property_name}
                                    className="w-16 h-16 rounded-lg object-cover"
                                  />
                                ) : (
                                  <div className="w-16 h-16 rounded-lg bg-white/10 flex items-center justify-center">
                                    <Home className="w-8 h-8 text-white/50" />
                                  </div>
                                )}
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-semibold text-white truncate">
                                    {property.property_name}
                                  </h3>
                                  {(property.city || property.country) && (
                                    <div className="flex items-center gap-1 text-sm text-gray-300 mt-1">
                                      <MapPin className="w-4 h-4" />
                                      <span>
                                        {property.city}
                                        {property.country && `, ${property.country}`}
                                      </span>
                                    </div>
                                  )}
                                </div>
                                {selectedProperty?.id === property.id && (
                                  <CheckCircle className="w-6 h-6 text-white flex-shrink-0" />
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {step === 'payment-timing' && (
                    <div className="space-y-4 py-4">
                      <p className="text-sm text-gray-300 mb-4">Choose when guests should pay (you can select multiple options):</p>
                      <div className="space-y-3">
                        <button
                          onClick={() => togglePaymentTiming('pay_upfront_online')}
                          className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                            paymentTiming.includes('pay_upfront_online')
                              ? 'border-white bg-white/20'
                              : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium">Pay Upfront Online</span>
                            {paymentTiming.includes('pay_upfront_online') && (
                              <CheckCircle className="w-6 h-6 text-white flex-shrink-0" />
                            )}
                          </div>
                        </button>
                        <button
                          onClick={() => togglePaymentTiming('pay_at_property')}
                          className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                            paymentTiming.includes('pay_at_property')
                              ? 'border-white bg-white/20'
                              : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-white font-medium">Pay at Property</span>
                            {paymentTiming.includes('pay_at_property') && (
                              <CheckCircle className="w-6 h-6 text-white flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      </div>
                      {paymentTiming.length > 0 && (
                        <p className="text-xs text-gray-400 mt-2">
                          {paymentTiming.length} option{paymentTiming.length > 1 ? 's' : ''} selected
                        </p>
                      )}
                    </div>
                  )}

                  {step === 'cancellation' && (
                    <div className="space-y-4 py-4">
                      <p className="text-sm text-gray-300 mb-4">Set the cancellation policy for this booking link:</p>
                      <div className="space-y-3">
                        <button
                          onClick={() => setCancellationPolicyType('free_cancel')}
                          className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                            cancellationPolicyType === 'free_cancel'
                              ? 'border-white bg-white/20'
                              : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-white">Free Cancellation</h3>
                              <p className="text-sm text-gray-300 mt-1">Guests can cancel for free up to a certain number of days before check-in</p>
                            </div>
                            {cancellationPolicyType === 'free_cancel' && (
                              <CheckCircle className="w-6 h-6 text-white flex-shrink-0 ml-4" />
                            )}
                          </div>
                        </button>
                        {cancellationPolicyType === 'free_cancel' && (
                          <div className="ml-4 mt-2">
                            <label className="block text-sm font-medium text-white mb-2">
                              Free cancellation up to (days before check-in):
                            </label>
                            <input
                              type="number"
                              min="1"
                              value={cancellationFreeDays || ''}
                              onChange={(e) => setCancellationFreeDays(parseInt(e.target.value) || 0)}
                              className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-white/50 focus:border-white/50"
                              placeholder="e.g., 7"
                            />
                          </div>
                        )}
                        <button
                          onClick={() => setCancellationPolicyType('no_refund')}
                          className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                            cancellationPolicyType === 'no_refund'
                              ? 'border-white bg-white/20'
                              : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h3 className="font-semibold text-white">No Refund</h3>
                              <p className="text-sm text-gray-300 mt-1">No refunds for cancellations</p>
                            </div>
                            {cancellationPolicyType === 'no_refund' && (
                              <CheckCircle className="w-6 h-6 text-white flex-shrink-0 ml-4" />
                            )}
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  {step === 'payment-methods' && (
                    <div className="space-y-4 py-4">
                      <p className="text-sm text-gray-300 mb-4">Select payment methods available for this booking link:</p>
                      {loadingPaymentMethods ? (
                        <div className="text-center py-8 text-gray-400">Loading payment methods...</div>
                      ) : availablePaymentMethods.length === 0 ? (
                        <div className="text-center py-8 text-gray-400">
                          <CreditCard className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                          <p>No payment methods available</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {availablePaymentMethods.map((method) => (
                            <button
                              key={method.name}
                              onClick={() => togglePaymentMethod(method.name)}
                              className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                                selectedPaymentMethods.includes(method.name)
                                  ? 'border-white bg-white/20'
                                  : 'border-white/20 hover:border-white/40 hover:bg-white/10'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-white font-medium">{method.displayName}</span>
                                {selectedPaymentMethods.includes(method.name) && (
                                  <CheckCircle className="w-6 h-6 text-white flex-shrink-0" />
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {step === 'generated' && (
                    <div className="text-center flex flex-col items-center justify-center space-y-6 py-8">
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: { delay: 0.2, type: 'spring' } }}>
                        <CheckCircle size={64} className="text-green-400" />
                      </motion.div>
                      <h3 className="text-2xl font-bold text-white">Your link is ready!</h3>
                      
                      {/* Link Display */}
                      <div className="w-full p-3 bg-white/10 border border-white/20 rounded-full flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Share2 size={20} className="text-gray-300 flex-shrink-0 ml-2" />
                          <span className="font-mono text-white truncate text-sm">{generatedLink}</span>
                        </div>
                        <button 
                          onClick={copyToClipboard} 
                          className="bg-white text-[#0A1F44] px-4 py-2 rounded-full font-semibold hover:bg-gray-100 transition-colors flex-shrink-0 flex items-center gap-2"
                        >
                          {copied ? (
                            <>
                              <Check size={16} />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={16} />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Email Section */}
                      <div className="w-full space-y-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <input
                              type="email"
                              placeholder="Enter customer email to send booking link"
                              value={customerEmail}
                              onChange={(e) => setCustomerEmail(e.target.value)}
                              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-full text-white placeholder-gray-400 focus:ring-2 focus:ring-white/50 focus:border-white/50"
                              disabled={sendingEmail || emailSent}
                            />
                          </div>
                        </div>
                        <button 
                          onClick={sendEmailToCustomer}
                          disabled={sendingEmail || emailSent || !customerEmail.trim()}
                          className={`w-full font-semibold py-3 rounded-full transition-colors flex items-center justify-center gap-2 ${
                            emailSent 
                              ? 'bg-green-500 text-white cursor-not-allowed' 
                              : sendingEmail 
                                  ? 'bg-white/50 text-white cursor-not-allowed' 
                                  : 'bg-white text-[#0A1F44] hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed'
                          }`}
                        >
                          {sendingEmail ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              Sending...
                            </>
                          ) : emailSent ? (
                            <>
                              <CheckCircle size={18}/>
                              Email Sent!
                            </>
                          ) : (
                            <>
                              <Send size={18}/> Send Email
                            </>
                          )}
                        </button>
                      </div>
                      
                      <p className="text-xs text-gray-400">You can send this link directly to your customer via email or copy it to share manually.</p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer */}
            {step !== 'generated' && (
              <div className="absolute bottom-0 left-0 right-0 px-4 py-6">
                <div className="absolute inset-0 bg-[#0A1F44]/80 backdrop-blur-xl"></div>
                <button
                  onClick={handleNext}
                  disabled={
                    (step === 'select' && !selectedProperty) ||
                    (step === 'payment-timing' && paymentTiming.length === 0) ||
                    (step === 'cancellation' && (!cancellationPolicyType || (cancellationPolicyType === 'free_cancel' && cancellationFreeDays <= 0))) ||
                    (step === 'payment-methods' && selectedPaymentMethods.length === 0) ||
                    loading
                  }
                  className="relative z-10 w-full bg-white text-[#0A1F44] py-4 rounded-full font-semibold text-base hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                >
                  {loading ? 'Generating...' : step === 'payment-methods' ? 'Generate Link' : 'Continue'}
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}







