'use client'

import React, { useState, useEffect, useRef } from 'react';

import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Badge } from '@/app/components/ui/badge';
import { Loader2, CreditCard, Building, MapPin, User, DollarSign, Clock, Shield, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useCurrency } from '@/contexts/CurrencyContext';

interface PaymentData {
  id: string;
  title: string;
  description: string;
  amount: number;
  currency: string;
  items: any[];
  allow_tips: boolean;
  collect_customer_info: any;
  custom_fields: any[];
  payment_methods: string[];
  expires_at: string | null;
  max_uses: number | null;
  current_uses: number;
  brand_name: string;
  brand_logo_url: string | null;
  brand_website_url: string | null;
}

interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: {
    line1: string;
    line2: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
  };
}

export default function PaymentPage() {
  const params = useParams();
  const token = params.token as string;
  const fetchAttempted = useRef(false);
  const retryCount = useRef(0);
  const maxRetries = 3;
  const { formatAmount, getCurrencySymbol } = useCurrency();
  
  const [paymentData, setPaymentData] = useState<PaymentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    name: '',
    email: '',
    phone: '',
    address: {
      line1: '',
      line2: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'US'
    }
  });
  
  const [tipAmount, setTipAmount] = useState(0);
  const [customFieldValues, setCustomFieldValues] = useState<Record<string, any>>({});
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('card');

  useEffect(() => {
    if (token && !fetchAttempted.current) {
      fetchAttempted.current = true;
      fetchPaymentData();
      
      // Check for payment error in URL params (e.g., from SSL Commerce failure redirect)
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const errorParam = urlParams.get('error');
        if (errorParam) {
          if (errorParam === 'payment_failed') {
            setPaymentError('Payment failed. Please try again or choose a different payment method.');
            toast.error('Payment failed. Please try again.');
          } else if (errorParam === 'payment_cancelled') {
            setPaymentError('Payment was cancelled. You can try again when ready.');
            toast.error('Payment was cancelled.');
          }
        }
      }
    }
  }, [token]);

  const fetchPaymentData = async () => {
    try {
      console.log('🔄 Fetching payment data for token:', token);
      setLoading(true);
      setError(null); // Clear any previous errors
      
      // Add timeout to prevent infinite loading
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
      
      try {
        // Use a simple API endpoint that bypasses all authentication
        const apiUrl = `/api/public-payment/${token}`;
        console.log('📞 Calling API:', apiUrl);
        
        const response = await fetch(apiUrl, {
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        clearTimeout(timeoutId);
        console.log('📄 Response status:', response.status, response.statusText);
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Payment link not found or has expired');
          } else if (response.status >= 500) {
            throw new Error('Server error. Please try again later.');
          } else {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
          }
        }
        
        const data = await response.json();
        console.log('📦 Payment data response:', JSON.stringify(data, null, 2));
        
        if (!data.payment) {
          console.error('❌ No payment data in response:', data);
          throw new Error('Invalid payment data received');
        }
        
        console.log('✅ Payment data loaded successfully:', data.payment.title);
        setPaymentData(data.payment);
        
        // Set default payment method
        if (data.payment.payment_methods && data.payment.payment_methods.length > 0) {
          setSelectedPaymentMethod(data.payment.payment_methods[0]);
        }
        
        // Reset retry count on success
        retryCount.current = 0;
        
      } catch (fetchError: any) {
        clearTimeout(timeoutId);
        
        if (fetchError.name === 'AbortError') {
          throw new Error('Request timed out. Please check your connection and try again.');
        }
        
        throw fetchError;
      }
      
    } catch (error: any) {
      console.error('❌ Error fetching payment data:', error);
      console.error('❌ Error stack:', error.stack);
      
      const errorMessage = error.message || 'Failed to load payment link';
      console.error('❌ Setting error message:', errorMessage);
      
      // Only show retry option if we haven't exceeded max retries
      if (retryCount.current < maxRetries && !error.message.includes('not found')) {
        setError(`${errorMessage} (Attempt ${retryCount.current + 1}/${maxRetries})`);
      } else {
        setError(errorMessage);
      }
      
    } finally {
      console.log('🏁 Fetch completed, setting loading to false');
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (retryCount.current < maxRetries) {
      retryCount.current++;
      fetchAttempted.current = false;
      setError(null);
      fetchPaymentData();
    }
  };

  const calculateTotal = () => {
    if (!paymentData) return 0;
    return paymentData.amount + tipAmount;
  };

  const handleTipChange = (percentage: number) => {
    if (!paymentData) return;
    const tip = (paymentData.amount * percentage) / 100;
    setTipAmount(tip);
  };

  const handleCustomTip = (amount: string) => {
    const tip = parseFloat(amount) || 0;
    setTipAmount(tip);
  };

  const validateForm = () => {
    if (!paymentData) return false;

    // For SSL Commerce, only name and email are required
    if (!customerInfo.name.trim()) {
      toast.error('Name is required');
      return false;
    }
    
    if (!customerInfo.email.trim()) {
      toast.error('Email is required');
      return false;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerInfo.email)) {
      toast.error('Please enter a valid email address');
      return false;
    }

    // Validate custom fields
    const customFields = Array.isArray(paymentData.custom_fields) ? paymentData.custom_fields : [];
    for (const field of customFields) {
      if (field.required && !customFieldValues[field.label]) {
        toast.error(`${field.label} is required`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;
    
    setSubmitting(true);
    
    try {
      // Handle SSL Commerce payments differently
      if (selectedPaymentMethod === 'ssl_commerce') {
        await handleSSLCommercePayment();
        return;
      }

      // Submit payment via simple API for other payment methods
      const response = await fetch(`/api/public-payment/${token}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          customer_phone: customerInfo.phone,
          customer_address: paymentData!.collect_customer_info.address ? customerInfo.address : null,
          amount_paid: paymentData!.amount,
          tip_amount: tipAmount,
          total_amount: calculateTotal(),
          currency: paymentData!.currency,
          payment_method: selectedPaymentMethod,
          custom_form_data: customFieldValues,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Payment failed');
      }

      console.log('Payment successful:', data);
      setSuccess(true);
      toast.success('Payment completed successfully!');

    } catch (error: any) {
      console.error('Error processing payment:', error);
      toast.error(error.message || 'Failed to process payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSSLCommercePayment = async () => {
    console.log('🚀 Starting SSL Commerce Simplified Checkout process...');
    
    try {
      // First create a transaction record
      console.log('📝 Creating transaction record...');
      
      const transactionPayload = {
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone,
        customer_address: paymentData!.collect_customer_info.address ? customerInfo.address : null,
        amount_paid: paymentData!.amount,
        tip_amount: tipAmount,
        total_amount: calculateTotal(),
        currency: paymentData!.currency || 'BDT',
        payment_method: 'ssl_commerce',
        custom_form_data: customFieldValues,
      };
      
      console.log('📦 Transaction payload:', JSON.stringify(transactionPayload, null, 2));
      
      const transactionResponse = await fetch(`/api/public-payment/${token}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionPayload),
      });

      console.log('📄 Transaction response status:', transactionResponse.status);
      const transactionData = await transactionResponse.json();
      console.log('📄 Transaction response data:', JSON.stringify(transactionData, null, 2));

      if (!transactionResponse.ok) {
        console.log('❌ Transaction creation failed:', transactionData);
        throw new Error(transactionData.error || 'Failed to create transaction');
      }

      console.log('✅ Transaction created successfully:', transactionData.transaction?.id);

      // Initialize SSL Commerce Simplified Checkout
      console.log('🔧 Initializing SSL Commerce Simplified Checkout...');
      
      const sslPayload = {
        transactionId: transactionData.transaction.id,
        amount: calculateTotal(),
        currency: paymentData!.currency || 'BDT',
        customerInfo: customerInfo,
        paymentLinkToken: token
      };
      
      console.log('🔧 SSL Commerce Simplified Checkout payload:', JSON.stringify(sslPayload, null, 2));
      
      const sslResponse = await fetch('/api/ssl-commerce/simplified-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sslPayload),
      });

      console.log('📞 SSL Commerce Simplified response status:', sslResponse.status);
      const sslData = await sslResponse.json();
      console.log('📞 SSL Commerce Simplified response data:', JSON.stringify(sslData, null, 2));

      if (!sslResponse.ok) {
        console.error('❌ SSL Commerce Simplified initialization failed:', sslData);
        console.error('❌ Full SSL Commerce error details:', JSON.stringify(sslData, null, 2));
        
        // Show detailed error message
        const errorMessage = sslData.error || sslData.message || 'Failed to initialize SSL Commerce Simplified Checkout';
        const detailedError = sslData.details ? `\n\nDetails:\n${JSON.stringify(sslData.details, null, 2)}` : '';
        
        throw new Error(`${errorMessage}${detailedError}`);
      }

      console.log('✅ SSL Commerce Simplified Checkout initialized successfully');

      // Update transaction with session key
      if (sslData.sessionkey) {
        console.log('🔑 Updating transaction with session key:', sslData.sessionkey);
        
        const updateResponse = await fetch(`/api/public-payment/${token}/submit`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            transaction_id: transactionData.transaction.id,
            payment_intent_id: sslData.sessionkey,
            payment_status: 'processing'
          }),
        });

        if (!updateResponse.ok) {
          console.warn('⚠️ Failed to update transaction with session key');
        }
      }

      // Use direct redirect to SSL Commerce gateway (simplified approach)
      if (sslData.success && sslData.gatewayPageURL) {
        console.log('🌐 Redirecting to SSL Commerce Gateway:', sslData.gatewayPageURL);
        
        // Direct redirect to SSL Commerce gateway - no popup needed
        window.location.href = sslData.gatewayPageURL;
      } else {
        console.log('❌ No gateway URL received from SSL Commerce Simplified Checkout');
        console.log('🔍 Full SSL response for debugging:', sslData);
        throw new Error('Failed to initialize SSL Commerce Simplified Checkout');
      }

    } catch (error: any) {
      console.error('❌ SSL Commerce payment error:', {
        message: error.message,
        stack: error.stack,
        fullError: error
      });
      throw error;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <span className="text-lg text-gray-600">Loading payment form...</span>
          </div>
          <div className="text-sm text-gray-500 space-y-2">
            <p>Please wait while we securely load your payment details...</p>
            {retryCount.current > 0 && (
              <p className="text-amber-600">
                Retrying... (Attempt {retryCount.current + 1}/{maxRetries})
              </p>
            )}
            <div className="mt-4 flex items-center justify-center space-x-2">
              <Shield className="w-4 h-4 text-green-600" />
              <span className="text-xs text-gray-400">Secure payment processing</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-xl font-semibold text-gray-900 mb-2">Payment Link Unavailable</h1>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={handleRetry} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
            <p className="text-gray-600 mb-4">Thank you for your payment. Your transaction has been completed successfully.</p>
            <div className="flex items-center justify-center">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                <CheckCircle className="w-3 h-3 mr-1" />
                Payment Confirmed
              </Badge>
            </div>
            <div className="mt-6 text-sm text-gray-500">
              <p>Amount: {formatAmount(calculateTotal())} {paymentData?.currency}</p>
              <p>Powered by spensit.com</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!paymentData) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          {paymentData.brand_logo_url && (
            <img 
              src={paymentData.brand_logo_url} 
              alt={paymentData.brand_name}
              className="h-12 mx-auto mb-4"
            />
          )}
          <h1 className="text-2xl font-bold text-gray-900 mb-2">{paymentData.title}</h1>
          {paymentData.description && (
            <p className="text-gray-600">{paymentData.description}</p>
          )}
          <div className="flex items-center justify-center space-x-4 mt-4 text-sm text-gray-500">
            <span className="flex items-center space-x-1">
              <Building className="w-4 h-4" />
              <span>{paymentData.brand_name}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Shield className="w-4 h-4" />
              <span>Secure Payment</span>
            </span>
          </div>
        </div>

        {/* Payment Error Notice */}
        {paymentError && (
          <Card className="border-red-200 bg-red-50 mb-6">
            <CardContent className="p-4">
              <div className="flex items-center space-x-2 text-red-800">
                <Shield className="w-4 h-4" />
                <span className="font-medium">Payment Error</span>
              </div>
              <p className="text-sm text-red-700 mt-1">
                {paymentError}
              </p>
              <Button 
                onClick={() => setPaymentError(null)}
                variant="outline"
                size="sm"
                className="mt-2 text-red-700 border-red-300 hover:bg-red-100"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Payment Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <DollarSign className="w-5 h-5" />
                <span>Payment Summary</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(() => {
                const items = Array.isArray(paymentData.items) ? paymentData.items : [];
                return items && items.length > 0 ? (
                  <div className="space-y-3">
                    {items.map((item, index) => (
                      <div key={index} className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">{item.name}</div>
                          {item.description && (
                            <div className="text-sm text-gray-500">{item.description}</div>
                          )}
                          <div className="text-sm text-gray-500">Qty: {item.quantity}</div>
                        </div>
                        <div className="font-medium">
                          {formatAmount(item.price * item.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{paymentData.title}</span>
                    <span className="font-medium">{formatAmount(paymentData.amount)}</span>
                  </div>
                );
              })()}

              {paymentData.allow_tips && (
                <div className="border-t pt-4">
                  <Label className="font-medium mb-3 block">Add a tip (optional)</Label>
                  <div className="grid grid-cols-4 gap-2 mb-3">
                    {[10, 15, 20, 25].map((percentage) => (
                      <Button
                        key={percentage}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleTipChange(percentage)}
                        className={tipAmount === (paymentData.amount * percentage) / 100 ? 'bg-blue-50 border-blue-500' : ''}
                      >
                        {percentage}%
                      </Button>
                    ))}
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm">{getCurrencySymbol()}</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Custom tip"
                      onChange={(e) => handleCustomTip(e.target.value)}
                      className="flex-1"
                    />
                  </div>
                </div>
              )}

              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total</span>
                  <span>{formatAmount(calculateTotal())} {paymentData.currency}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Customer Information - Simplified for SSL Commerce */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <User className="w-5 h-5" />
                <span>Your Information</span>
                <span className="text-sm font-normal text-gray-500">(Required for payment)</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Enter your email address"
                    required
                  />
                </div>
              </div>
              
              <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
                <span className="font-medium">Note:</span> Only name and email are required for SSL Commerce payments. 
                Phone and address information will be handled by SSL Commerce during checkout.
              </div>
            </CardContent>
          </Card>

          {/* Custom Fields */}
          {(() => {
            const customFields = Array.isArray(paymentData.custom_fields) ? paymentData.custom_fields : [];
            return customFields && customFields.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {customFields.map((field, index) => (
                    <div key={index}>
                      <Label htmlFor={`custom-${index}`}>
                        {field.label} {field.required && '*'}
                      </Label>
                      {field.type === 'textarea' ? (
                        <Textarea
                          id={`custom-${index}`}
                          value={customFieldValues[field.label] || ''}
                          onChange={(e) => setCustomFieldValues(prev => ({
                            ...prev,
                            [field.label]: e.target.value
                          }))}
                          required={field.required}
                        />
                      ) : (
                        <Input
                          id={`custom-${index}`}
                          type={field.type}
                          value={customFieldValues[field.label] || ''}
                          onChange={(e) => setCustomFieldValues(prev => ({
                            ...prev,
                            [field.label]: e.target.value
                          }))}
                          required={field.required}
                        />
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })()}

          {/* Payment Method */}
          {paymentData.payment_methods.length > 1 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5" />
                  <span>Payment Method</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 gap-3">
                  {paymentData.payment_methods.map((method) => {
                    const getMethodIcon = (methodType: string) => {
                      switch (methodType) {
                        case 'ssl_commerce':
                          return <Shield className="w-5 h-5 text-green-600" />;
                        case 'paypal':
                          return <CreditCard className="w-5 h-5 text-blue-600" />;
                        default:
                          return <CreditCard className="w-5 h-5" />;
                      }
                    };

                    const getMethodLabel = (methodType: string) => {
                      switch (methodType) {
                        case 'ssl_commerce':
                          return 'SSL Commerce';
                        case 'bank_transfer':
                          return 'Bank Transfer';
                        default:
                          return methodType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase());
                      }
                    };

                    return (
                      <label
                        key={method}
                        className={`flex items-center space-x-3 p-4 border rounded-lg cursor-pointer transition-colors ${
                          selectedPaymentMethod === method
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method}
                          checked={selectedPaymentMethod === method}
                          onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                          className="text-blue-600"
                        />
                        {getMethodIcon(method)}
                        <div className="flex-1">
                          <span className="font-medium">{getMethodLabel(method)}</span>
                          {method === 'ssl_commerce' && (
                            <p className="text-xs text-gray-500 mt-1">Secure payment gateway for Bangladesh</p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Submit Button */}
          <Card>
            <CardContent className="p-6">
              {selectedPaymentMethod === 'ssl_commerce' ? (
                <button
                  id="sslczPayBtn"
                  type="button"
                  disabled={submitting || !validateForm()}
                  className={`w-full h-12 px-4 py-2 text-lg font-medium rounded-md transition-colors ${
                    submitting || !validateForm() 
                      ? 'bg-gray-400 cursor-not-allowed text-white' 
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                  onClick={handleSSLCommercePayment}
                  data-token=""
                  data-postdata=""
                  data-order=""
                  data-endpoint="/api/ssl-commerce/easy-checkout"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2 inline" />
                      Processing SSL Commerce Payment...
                    </>
                  ) : (
                    <>
                      <Shield className="w-5 h-5 mr-2 inline text-white" />
                      Pay with SSL Commerce {formatAmount(calculateTotal())}
                    </>
                  )}
                </button>
              ) : (
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-12 text-lg font-medium"
                  size="lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin mr-2" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-5 h-5 mr-2" />
                      Complete Payment {formatAmount(calculateTotal())}
                    </>
                  )}
                </Button>
              )}
              
              <div className="text-center mt-4 text-sm text-gray-500">
                <div className="flex items-center justify-center space-x-1">
                  <Shield className="w-4 h-4" />
                  <span>Secured by spensit.com</span>
                </div>
                <p className="mt-1">Secure payment processing</p>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* Expiration Notice */}
        {paymentData.expires_at && (
          <div className="mt-6 text-center">
            <Badge variant="outline" className="text-amber-600 border-amber-300">
              <Clock className="w-3 h-3 mr-1" />
              Expires on {new Date(paymentData.expires_at).toLocaleDateString()}
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
} 