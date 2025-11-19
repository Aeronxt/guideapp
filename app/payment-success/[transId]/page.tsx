'use client'

import React, { useState, useEffect } from 'react';

import { useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, Clock, CreditCard, Calendar, DollarSign } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import Link from 'next/link';
import { toast } from 'sonner';
import { PaymentSuccessAutoRefresh } from '@/app/components/PaymentSuccessAutoRefresh';

interface PaymentDetails {
  transId: string;
  status: 'VALID' | 'VALIDATED' | 'FAILED' | 'PENDING' | 'CANCELLED';
  amount: string;
  currency: string;
  paymentDate: string;
  cardType?: string;
  cardNo?: string;
  bankTransId?: string;
  valId?: string;
  validationSource: 'ssl_commerce' | 'database' | 'unknown' | 'success_page_update';
  errorMessage?: string;
  paymentLinkId?: string;
  brandId?: string;
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'VALID':
    case 'VALIDATED':
      return <CheckCircle className="h-6 w-6 text-green-500" />;
    case 'FAILED':
      return <XCircle className="h-6 w-6 text-red-500" />;
    case 'PENDING':
      return <Clock className="h-6 w-6 text-yellow-500" />;
    default:
      return <XCircle className="h-6 w-6 text-gray-500" />;
  }
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'VALID':
    case 'VALIDATED':
      return <Badge className="bg-green-100 text-green-800 border-green-300">Success</Badge>;
    case 'FAILED':
      return <Badge variant="destructive">Failed</Badge>;
    case 'PENDING':
      return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-300">Pending</Badge>;
    case 'CANCELLED':
      return <Badge variant="outline">Cancelled</Badge>;
    default:
      return <Badge variant="secondary">Unknown</Badge>;
  }
}

function getStatusMessage(status: string, validationSource: string) {
  const sourceText = validationSource === 'ssl_commerce' ? ' and verified with SSL Commerce' : '';
  
  switch (status) {
    case 'VALID':
    case 'VALIDATED':
      return `Your payment has been successfully processed${sourceText}.`;
    case 'FAILED':
      return 'Your payment could not be processed. Please try again.';
    case 'PENDING':
      return 'Your payment is being processed. Please wait for confirmation.';
    case 'CANCELLED':
      return 'Your payment was cancelled.';
    default:
      return 'Payment status unknown.';
  }
}

export default function PaymentSuccessPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [sslStatusResult, setSslStatusResult] = useState<any>(null);
  const [sslStatusLoading, setSslStatusLoading] = useState(false);
  const [hasInitialLoad, setHasInitialLoad] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  const transId = params.transId as string;

  // Hydration-safe initialization - simple approach
  useEffect(() => {
    // Mark as hydrated and start data fetch on client-side only
    setIsHydrated(true);
    
    // Only fetch if we have a valid transId
    if (transId) {
      console.log('🔄 Client-side hydration complete, fetching payment details...');
      fetchPaymentDetails();
    }
  }, [transId]); // Only depend on transId changes

  // Fallback: if data hasn't loaded after hydration and we have transId, try again
  useEffect(() => {
    if (isHydrated && transId && loading && !paymentDetails && !error) {
      const fallbackTimer = setTimeout(() => {
        console.log('🔄 Fallback: Retrying data fetch after hydration...');
        fetchPaymentDetails();
      }, 100); // Very short delay to ensure everything is ready

      return () => clearTimeout(fallbackTimer);
    }
  }, [isHydrated, transId, loading, paymentDetails, error]);

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      
      // Validate transaction ID format
      if (!transId || typeof transId !== 'string' || transId.trim().length === 0) {
        throw new Error('Invalid transaction ID format');
      }

      console.log('🔍 Fetching payment details for:', transId);

      // Extract URL parameters (now hydration-safe)
      const valId = searchParams.get('val_id');
      const status = searchParams.get('status');
      const amount = searchParams.get('amount');
      const bankTransId = searchParams.get('bank_tran_id');

      console.log('🔍 URL parameters:', { valId, status, amount, bankTransId });

      // If we have SSL Commerce parameters, try to update first
      if (valId) {
        console.log('📋 SSL Commerce parameters found, updating payment status...');
        
        try {
          const updateResponse = await fetch('/api/ssl-commerce/update-from-success', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              transaction_id: transId,
              val_id: valId,
              status: status,
              amount: amount,
              bank_tran_id: bankTransId,
              card_type: searchParams.get('card_type'),
              store_amount: searchParams.get('store_amount'),
              currency_type: searchParams.get('currency_type'),
              tran_date: searchParams.get('tran_date')
            })
          });

          if (updateResponse.ok) {
            const updateResult = await updateResponse.json();
            console.log('✅ Payment status update result:', updateResult);
          }
        } catch (updateError) {
          console.error('❌ Error updating payment status:', updateError);
        }
      }

      // Fetch transaction details from database
      const { data: transaction, error: transError } = await supabase
        .from('payment_link_transactions')
        .select(`
          *,
          payment_links:payment_link_id (
            id,
            brand_id,
            secure_token,
            title
          )
        `)
        .eq('id', transId)
        .single();

      if (transError || !transaction) {
        console.error('❌ Transaction not found:', transError);
        throw new Error('Transaction not found');
      }

      console.log('✅ Transaction found:', transaction);

      // Map database status to display format
      let displayStatus: PaymentDetails['status'] = 'PENDING';
      if (transaction.payment_status === 'succeeded') {
        displayStatus = 'VALID';
      } else if (transaction.payment_status === 'failed') {
        displayStatus = 'FAILED';
      } else if (transaction.payment_status === 'cancelled') {
        displayStatus = 'CANCELLED';
      }

      const paymentData: PaymentDetails = {
        transId,
        status: displayStatus,
        amount: transaction.total_amount?.toString() || '0',
        currency: transaction.currency || 'BDT',
        paymentDate: transaction.paid_at || transaction.created_at,
        bankTransId: transaction.payment_intent_id,
        valId: valId || undefined,
        validationSource: valId ? 'ssl_commerce' : 'database',
        paymentLinkId: transaction.payment_links?.id,
        brandId: transaction.payment_links?.brand_id
      };

      setPaymentDetails(paymentData);
      setError(null);
      setHasInitialLoad(true);

    } catch (err: any) {
      console.error('❌ Error fetching payment details:', err);
      setError(err.message || 'Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToSSLPaymentStatus = async () => {
    if (!paymentDetails || isSubmitting || isSubmitted) return;

    try {
      setIsSubmitting(true);
      console.log('🔄 Submitting to SSL payment status database...');

             const payload = {
         payment_status: 'valid',
         payment_link_id: paymentDetails.paymentLinkId || null,
         brand_id: paymentDetails.brandId || null,
         tranid: paymentDetails.transId
       };

      console.log('📦 SSL payment status payload:', payload);

      const { data, error } = await supabase
        .from('sslpaymentstatus')
        .insert([payload])
        .select()
        .single();

      if (error) {
        console.error('❌ Failed to insert SSL payment status:', error);
        toast.error(`Failed to submit to SSL payment status: ${error.message}`);
        return;
      }

             console.log('✅ SSL payment status submitted successfully:', data);
       setIsSubmitted(true);
       toast.success('Payment status successfully recorded in SSL payment status system!');

       // After successful submission, query the POST API to get the status
       await querySSLPaymentStatus();

     } catch (error: any) {
       console.error('❌ Error submitting SSL payment status:', error);
       toast.error('Error submitting to SSL payment status system');
     } finally {
       setIsSubmitting(false);
     }
   };

   const querySSLPaymentStatus = async () => {
     try {
       setSslStatusLoading(true);
       console.log('🔍 Querying SSL payment status via POST API...');

       const response = await fetch('/api/ssl-commerce/submit-payment', {
         method: 'POST',
         headers: {
           'Content-Type': 'application/json',
         },
         body: JSON.stringify({
           tranid: paymentDetails?.transId,
           payment_status: 'valid',
           payment_link_id: paymentDetails?.paymentLinkId,
           brand_id: paymentDetails?.brandId,
           source: 'query_status'
         }),
       });

       const result = await response.json();
       console.log('📋 SSL payment status query result:', result);

       if (response.ok && result.success) {
         setSslStatusResult({
           ...result,
           displayStatus: result.data?.payment_status === 'succeeded' ? 'VALID' : 'FAILED',
           timestamp: new Date().toISOString()
         });
         toast.success('SSL payment status queried successfully!');
       } else {
         console.error('❌ Failed to query SSL payment status:', result);
         toast.error(result.error || 'Failed to query SSL payment status');
       }
     } catch (error: any) {
       console.error('❌ Error querying SSL payment status:', error);
       toast.error('Error querying SSL payment status');
     } finally {
       setSslStatusLoading(false);
     }
   };

  if (loading || !isHydrated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {/* Auto-refresh component for SSL payment returns - only after hydration */}
        {isHydrated && (
          <PaymentSuccessAutoRefresh
            isLoading={loading}
            hasData={!!paymentDetails && hasInitialLoad}
            hasError={!!error}
            onRefreshNeeded={() => fetchPaymentDetails()}
            isHydrated={isHydrated}
          />
        )}
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">
            {!isHydrated ? 'Initializing payment validation...' : 'Loading payment details...'}
          </p>
          {!isHydrated && (
            <p className="text-sm text-gray-500 mt-2">
              Please wait while we prepare your payment information
            </p>
          )}
        </div>
      </div>
    );
  }

  // Validate transaction ID format
  if (!transId || typeof transId !== 'string' || transId.trim().length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <XCircle className="h-12 w-12 text-red-500" />
            </div>
            <CardTitle className="text-red-600">Invalid Transaction ID</CardTitle>
            <CardDescription>The transaction ID format is invalid.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link 
              href="/" 
              className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
            >
              Return Home
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Handle error case
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {/* Auto-refresh component for SSL payment returns - only after hydration */}
        {isHydrated && (
          <PaymentSuccessAutoRefresh
            isLoading={loading}
            hasData={!!paymentDetails && hasInitialLoad}
            hasError={!!error}
            onRefreshNeeded={() => fetchPaymentDetails()}
            isHydrated={isHydrated}
          />
        )}
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <XCircle className="h-12 w-12 text-red-500" />
            </div>
            <CardTitle className="text-red-600">Payment Validation Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm text-gray-600">
              <p><strong>Transaction ID:</strong> {transId}</p>
              {searchParams.get('val_id') && <p><strong>Validation ID:</strong> {searchParams.get('val_id')}</p>}
              {searchParams.get('status') && <p><strong>Status:</strong> {searchParams.get('status')}</p>}
            </div>
            <Link 
              href="/" 
              className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              Return Home
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!paymentDetails) return null;

  const isSuccess = paymentDetails.status === 'VALID' || paymentDetails.status === 'VALIDATED';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      {/* Auto-refresh component for SSL payment returns - only after hydration */}
      {isHydrated && (
        <PaymentSuccessAutoRefresh
          isLoading={loading}
          hasData={!!paymentDetails && hasInitialLoad}
          hasError={!!error}
          onRefreshNeeded={() => fetchPaymentDetails()}
          isHydrated={isHydrated}
        />
      )}
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            {getStatusIcon(paymentDetails.status)}
          </div>
          <CardTitle className="text-2xl font-bold">
            Payment {isSuccess ? 'Successful' : 'Information'}
          </CardTitle>
          <CardDescription className="text-lg">
            {getStatusMessage(paymentDetails.status, paymentDetails.validationSource)}
          </CardDescription>
          <div className="flex justify-center mt-2">
            {getStatusBadge(paymentDetails.status)}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Transaction Details */}
          <div className="bg-white rounded-lg border p-4 space-y-4">
            <h3 className="font-semibold text-lg flex items-center">
              <CreditCard className="h-5 w-5 mr-2" />
              Transaction Details
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Transaction ID</label>
                <div className="flex items-center gap-2">
                  <p className="text-lg font-mono bg-gray-50 p-2 rounded border flex-1">{paymentDetails.transId}</p>
                  {searchParams.get('status') && (
                    <Badge 
                      className={
                        searchParams.get('status') === 'VALID' || searchParams.get('status') === 'VALIDATED'
                          ? 'bg-green-100 text-green-800 border-green-300' 
                          : 'bg-red-100 text-red-800 border-red-300'
                      }
                    >
                      {searchParams.get('status')}
                    </Badge>
                  )}
                </div>
              </div>
              
              {paymentDetails.valId && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Validation ID</label>
                  <p className="text-lg font-mono bg-gray-50 p-2 rounded border">{paymentDetails.valId}</p>
                </div>
              )}
              
              <div>
                <label className="text-sm font-medium text-gray-500 flex items-center">
                  <DollarSign className="h-4 w-4 mr-1" />
                  Amount
                </label>
                <p className="text-lg font-semibold">
                  {paymentDetails.amount} {paymentDetails.currency}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-500 flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  Payment Date
                </label>
                <p className="text-lg">
                  {new Date(paymentDetails.paymentDate).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>
              
              {paymentDetails.bankTransId && (
                <div className="md:col-span-2">
                  <label className="text-sm font-medium text-gray-500">Bank Transaction ID</label>
                  <p className="text-lg font-mono bg-gray-50 p-2 rounded border">{paymentDetails.bankTransId}</p>
                </div>
              )}
              
              {paymentDetails.cardType && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Card Type</label>
                  <p className="text-lg capitalize">{paymentDetails.cardType}</p>
                </div>
              )}
              
              {paymentDetails.cardNo && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Card Number</label>
                  <p className="text-lg font-mono">****-****-****-{paymentDetails.cardNo.slice(-4)}</p>
                </div>
              )}
              
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-500">Verification Method</label>
                <p className="text-sm">
                  {paymentDetails.validationSource === 'ssl_commerce' ? 
                    '✅ Verified with SSL Commerce validation API' : 
                    '📋 Status retrieved from database'
                  }
                </p>
              </div>
            </div>
          </div>

          {/* Success Message */}
          {isSuccess && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                <div>
                  <h4 className="font-medium text-green-800">Payment Confirmed</h4>
                  <p className="text-sm text-green-600">
                    Your payment has been successfully processed
                    {paymentDetails.validationSource === 'ssl_commerce' && ' and confirmed by SSL Commerce'}.
                  </p>
                </div>
              </div>
            </div>
          )}

          

          {/* SSL Payment Status Result */}
          {sslStatusResult && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
              <div className="flex items-center">
                  <CreditCard className="h-5 w-5 text-blue-500 mr-2" />
                <div>
                    <h4 className="font-medium text-blue-800">SSL Payment Status Query Result</h4>
                    <p className="text-sm text-blue-600">
                      Status queried from SSL payment status system
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center">
                    {sslStatusResult.displayStatus === 'VALID' ? (
                      <CheckCircle className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <Badge 
                      className={
                        sslStatusResult.displayStatus === 'VALID' 
                          ? 'bg-green-100 text-green-800 border-green-300' 
                          : 'bg-red-100 text-red-800 border-red-300'
                      }
                    >
                      {sslStatusResult.displayStatus}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(sslStatusResult.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
              
              {/* Status Details */}
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Action:</span>
                  <span className="ml-2 text-gray-600">{sslStatusResult.action || 'Created'}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Entry ID:</span>
                  <span className="ml-2 text-gray-600 font-mono">{sslStatusResult.data?.id || 'N/A'}</span>
                </div>
                {sslStatusResult.data?.payment_status && (
                  <div>
                    <span className="font-medium text-gray-700">Payment Status:</span>
                    <span className="ml-2 text-gray-600">{sslStatusResult.data.payment_status}</span>
                  </div>
                )}
                {sslStatusResult.data?.created_at && (
                  <div>
                    <span className="font-medium text-gray-700">Created:</span>
                    <span className="ml-2 text-gray-600">
                      {new Date(sslStatusResult.data.created_at).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {sslStatusLoading && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center">
                <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full mr-2"></div>
                <p className="text-sm text-gray-600">Querying SSL payment status...</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <Link 
              href="/" 
              className="flex-1 inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              Return Home
            </Link>
            <button
              type="button"
              onClick={handleSubmitToSSLPaymentStatus}
              disabled={isSubmitting || isSubmitted}
              className={`flex-1 inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 ${
                isSubmitted 
                  ? 'bg-green-600 text-white hover:bg-green-700' 
                  : 'border border-input bg-background hover:bg-accent hover:text-accent-foreground'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"></div>
                  Submitting...
                </>
              ) : isSubmitted ? (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Submitted
                </>
              ) : (
                'Submit Button'
              )}
            </button>
            {isSuccess && (
              <button 
                onClick={() => window.print()} 
                className="flex-1 inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
              >
                Print Receipt
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 