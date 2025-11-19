'use client';

import { useEffect, useState } from 'react';

import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, ArrowLeft, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export default function PaymentFailedPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const token = params.token as string;
  const sessionId = searchParams.get('session_id');
  
  const [paymentData, setPaymentData] = useState<any>(null);
  const [transaction, setTransaction] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPaymentDetails();
  }, [token, sessionId]);

  const fetchPaymentDetails = async () => {
    try {
      setLoading(true);
      
      // Get payment link details
      const { data: paymentLink, error: linkError } = await supabase
        .from('payment_links')
        .select(`
          *,
          brands:brand_id (
            name,
            logo_url
          )
        `)
        .eq('secure_token', token)
        .single();

      if (linkError) {
        throw new Error('Payment link not found');
      }

      setPaymentData(paymentLink);

      // Get transaction details if sessionId is provided
      if (sessionId) {
        const { data: transactionData, error: transactionError } = await supabase
          .from('payment_link_transactions')
          .select('*')
          .eq('id', sessionId)
          .eq('payment_link_id', paymentLink.id)
          .single();

        if (transactionError) {
          console.warn('Transaction not found:', sessionId);
        } else {
          setTransaction(transactionData);
          
          // Update transaction status to failed if not already
          if (transactionData.payment_status !== 'failed') {
            await supabase
              .from('payment_link_transactions')
              .update({
                payment_status: 'failed',
                updated_at: new Date().toISOString()
              })
              .eq('id', sessionId);
          }
        }
      }

    } catch (error: any) {
      console.error('Error fetching payment details:', error);
      setError(error.message || 'Failed to load payment details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <AlertTriangle className="w-12 h-12 text-red-600 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} className="bg-red-600 hover:bg-red-700">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <Card className="border-red-200 shadow-lg">
          <CardHeader className="text-center pb-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Payment Failed
            </CardTitle>
            <p className="text-gray-600 mt-2">
              Your payment could not be processed
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {paymentData && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">{paymentData.title}</h3>
                <div className="space-y-1 text-sm text-gray-600">
                  <p><span className="font-medium">Amount:</span> {paymentData.currency} {paymentData.amount}</p>
                  {transaction && (
                    <>
                      <p><span className="font-medium">Transaction ID:</span> {transaction.id}</p>
                      <p><span className="font-medium">Status:</span> 
                        <span className="ml-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">
                          Failed
                        </span>
                      </p>
                    </>
                  )}
                </div>
              </div>
            )}

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-medium text-yellow-800 mb-2">What happened?</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Payment was cancelled or failed to process</li>
                <li>• No charges were made to your account</li>
                <li>• You can try again with a different payment method</li>
              </ul>
            </div>

            <div className="space-y-3">
              <Button 
                onClick={() => window.location.href = `/pay/${token}`}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Payment Again
              </Button>
              
              <Button 
                variant="outline" 
                asChild
                className="w-full"
              >
                <Link href="/">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Go Back
                </Link>
              </Button>
            </div>

            {paymentData?.brands && (
              <div className="text-center pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  Powered by {paymentData.brands.name}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 