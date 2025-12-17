'use client';

import React, { useState, useEffect } from 'react';
import { X, Search, Home, MapPin, CheckCircle, Copy, Send, Share2, Check, CreditCard, Calendar, ChevronRight, ChevronLeft } from 'lucide-react';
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

interface CreatePropertyBookingLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface PaymentMethod {
  name: string;
  enabled: boolean;
  displayName: string;
}

export function CreatePropertyBookingLinkModal({
  isOpen,
  onClose,
  onSuccess
}: CreatePropertyBookingLinkModalProps) {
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
  
  // New state for payment timing, cancellation, and payment methods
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

  // Fetch payment methods when reaching payment methods step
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
      
      // Always include card as default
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
      // Auto-select first method if none selected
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
      
      // Generate link URL
      const linkUrl = `https://spenspay.spensit.com/stay/${profile.brand_id}`;
      
      // Prepare data for insert
      const linkData: any = {
        brand_id: profile.brand_id,
        property_id: selectedProperty.id,
        link_url: linkUrl,
        payment_timing: paymentTiming,
        cancellation_policy_type: cancellationPolicyType,
        payment_methods: selectedPaymentMethods
      };

      // Add cancellation_free_days only if free_cancel is selected
      if (cancellationPolicyType === 'free_cancel') {
        linkData.cancellation_free_days = cancellationFreeDays;
      }
      
      // Insert into propertybookinglink table
      const { data, error } = await supabase
        .from('propertybookinglink' as any)
        .insert([linkData])
        .select()
        .single();

      if (error) throw error;

      // Type assertion for the data
      const linkRecord = data as unknown as { id: string; link_url?: string };

      // Generate full link with ID
      const fullLink = `${linkUrl}/${linkRecord.id}`;
      
      // Update the record with the full link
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

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200 flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {step === 'select' ? 'Create Property Booking Link' 
                     : step === 'payment-timing' ? 'Payment Timing'
                     : step === 'cancellation' ? 'Cancellation Policy'
                     : step === 'payment-methods' ? 'Payment Methods'
                     : 'Link Generated!'}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {step === 'select' && 'Select a property to generate a booking link'
                     || step === 'payment-timing' && 'Choose when guests should pay'
                     || step === 'cancellation' && 'Set cancellation policy'
                     || step === 'payment-methods' && 'Select available payment methods'
                     || 'Share this link with your guests'}
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              {/* Step Indicator */}
              {step !== 'generated' && (
                <div className="flex items-center gap-2 mt-4">
                  <div className={`flex-1 h-1 rounded-full ${step === 'select' ? 'bg-rose-500' : 'bg-gray-200'}`} />
                  <div className={`flex-1 h-1 rounded-full ${step === 'payment-timing' ? 'bg-rose-500' : step === 'cancellation' || step === 'payment-methods' ? 'bg-rose-300' : 'bg-gray-200'}`} />
                  <div className={`flex-1 h-1 rounded-full ${step === 'cancellation' ? 'bg-rose-500' : step === 'payment-methods' ? 'bg-rose-300' : 'bg-gray-200'}`} />
                  <div className={`flex-1 h-1 rounded-full ${step === 'payment-methods' ? 'bg-rose-500' : 'bg-gray-200'}`} />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {step === 'select' && (
                <div className="space-y-4">
                  {/* Search */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Search properties..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                  </div>

                  {/* Properties List */}
                  {loading ? (
                    <div className="text-center py-12 text-gray-500">Loading properties...</div>
                  ) : filteredProperties.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <Home className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                      <p>No properties found</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto">
                      {filteredProperties.map((property) => (
                        <button
                          key={property.id}
                          onClick={() => handleSelectProperty(property)}
                          className={`p-4 rounded-xl border-2 transition-all text-left ${
                            selectedProperty?.id === property.id
                              ? 'border-rose-500 bg-rose-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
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
                              <div className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center">
                                <Home className="w-8 h-8 text-gray-400" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 truncate">
                                {property.property_name}
                              </h3>
                              {(property.city || property.country) && (
                                <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                                  <MapPin className="w-4 h-4" />
                                  <span>
                                    {property.city}
                                    {property.country && `, ${property.country}`}
                                  </span>
                                </div>
                              )}
                            </div>
                            {selectedProperty?.id === property.id && (
                              <CheckCircle className="w-6 h-6 text-rose-500 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              )}

              {step === 'payment-timing' && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">Choose when guests should pay for their booking (you can select multiple options):</p>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => togglePaymentTiming('pay_upfront_online')}
                      className={`px-6 py-3 rounded-full border-2 transition-all flex items-center gap-2 ${
                        paymentTiming.includes('pay_upfront_online')
                          ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      {paymentTiming.includes('pay_upfront_online') && (
                        <CheckCircle className="w-5 h-5 text-rose-500" />
                      )}
                      <span>Pay Upfront Online</span>
                    </button>
                    <button
                      onClick={() => togglePaymentTiming('pay_at_property')}
                      className={`px-6 py-3 rounded-full border-2 transition-all flex items-center gap-2 ${
                        paymentTiming.includes('pay_at_property')
                          ? 'border-rose-500 bg-rose-50 text-rose-700 font-semibold'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      {paymentTiming.includes('pay_at_property') && (
                        <CheckCircle className="w-5 h-5 text-rose-500" />
                      )}
                      <span>Pay at Property</span>
                    </button>
                  </div>
                  {paymentTiming.length > 0 && (
                    <p className="text-xs text-gray-500 mt-2">
                      {paymentTiming.length} option{paymentTiming.length > 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>
              )}

              {step === 'cancellation' && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">Set the cancellation policy for this booking link:</p>
                  <div className="space-y-3">
                    <button
                      onClick={() => setCancellationPolicyType('free_cancel')}
                      className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                        cancellationPolicyType === 'free_cancel'
                          ? 'border-rose-500 bg-rose-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">Free Cancellation</h3>
                          <p className="text-sm text-gray-500 mt-1">Guests can cancel for free up to a certain number of days before check-in</p>
                        </div>
                        {cancellationPolicyType === 'free_cancel' && (
                          <CheckCircle className="w-6 h-6 text-rose-500 flex-shrink-0 ml-4" />
                        )}
                      </div>
                    </button>
                    {cancellationPolicyType === 'free_cancel' && (
                      <div className="ml-4 mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Free cancellation up to (days before check-in):
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={cancellationFreeDays || ''}
                          onChange={(e) => setCancellationFreeDays(parseInt(e.target.value) || 0)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                          placeholder="e.g., 7"
                        />
                      </div>
                    )}
                    <button
                      onClick={() => setCancellationPolicyType('no_refund')}
                      className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                        cancellationPolicyType === 'no_refund'
                          ? 'border-rose-500 bg-rose-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">No Refund</h3>
                          <p className="text-sm text-gray-500 mt-1">No refunds for cancellations</p>
                        </div>
                        {cancellationPolicyType === 'no_refund' && (
                          <CheckCircle className="w-6 h-6 text-rose-500 flex-shrink-0 ml-4" />
                        )}
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {step === 'payment-methods' && (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">Select payment methods available for this booking link:</p>
                  {loadingPaymentMethods ? (
                    <div className="text-center py-8 text-gray-500">Loading payment methods...</div>
                  ) : availablePaymentMethods.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-2" />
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
                              ? 'border-rose-500 bg-rose-50'
                              : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <h3 className="font-semibold text-gray-900">{method.displayName}</h3>
                            </div>
                            {selectedPaymentMethods.includes(method.name) && (
                              <CheckCircle className="w-6 h-6 text-rose-500 flex-shrink-0" />
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {step === 'generated' && (
                <div className="text-center flex flex-col items-center justify-center space-y-6">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: { delay: 0.2, type: 'spring' } }}>
                    <CheckCircle size={64} className="text-green-500" />
                  </motion.div>
                  <h3 className="text-2xl font-bold text-gray-800">Your link is ready!</h3>
                  
                  {/* Link Display */}
                  <div className="w-full p-3 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Share2 size={20} className="text-gray-400 flex-shrink-0 ml-2" />
                      <span className="font-mono text-indigo-600 truncate text-sm">{generatedLink}</span>
                    </div>
                    <button 
                      onClick={copyToClipboard} 
                      className="bg-gray-800 text-white px-4 py-2 rounded-full font-semibold hover:bg-gray-900 transition-colors flex-shrink-0 flex items-center gap-2"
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
                          className="w-full px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all"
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
                              ? 'bg-rose-400 text-white cursor-not-allowed' 
                              : 'bg-rose-500 text-white hover:bg-rose-600 disabled:opacity-50 disabled:cursor-not-allowed'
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
                  
                  <p className="text-xs text-gray-500">You can send this link directly to your customer via email or copy it to share manually.</p>
                </div>
              )}
            </div>

            {/* Footer */}
            {step !== 'generated' && (
              <div className="p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                <div className="flex justify-between gap-3">
                  <button 
                    onClick={step === 'select' ? handleClose : handleBack}
                    className="px-6 py-2 rounded-full border border-gray-300 text-gray-700 font-medium hover:bg-gray-100 transition-colors flex items-center gap-2"
                  >
                    {step !== 'select' && <ChevronLeft size={18} />}
                    {step === 'select' ? 'Cancel' : 'Back'}
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={
                      (step === 'select' && !selectedProperty) ||
                      (step === 'payment-timing' && paymentTiming.length === 0) ||
                      (step === 'cancellation' && (!cancellationPolicyType || (cancellationPolicyType === 'free_cancel' && cancellationFreeDays <= 0))) ||
                      (step === 'payment-methods' && selectedPaymentMethods.length === 0) ||
                      loading
                    }
                    className="px-6 py-2 rounded-full bg-rose-600 text-white font-medium hover:bg-rose-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {step === 'payment-methods' ? (loading ? 'Generating...' : 'Generate Link') : 'Next'}
                    {step !== 'payment-methods' && <ChevronRight size={18} />}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

