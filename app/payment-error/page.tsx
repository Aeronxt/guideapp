'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function PaymentErrorPage() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error') || 'unknown_error';
  
  const getErrorMessage = (errorType: string) => {
    switch (errorType) {
      case 'missing_transaction_id':
        return 'The transaction ID was not provided by the payment processor.';
      case 'payment_failed':
        return 'Your payment could not be processed. Please try again.';
      case 'payment_cancelled':
        return 'Your payment was cancelled.';
      case 'callback_processing_failed':
        return 'There was an error processing the payment callback.';
      default:
        return 'An unexpected error occurred during payment processing.';
    }
  };

  const getErrorTitle = (errorType: string) => {
    switch (errorType) {
      case 'missing_transaction_id':
        return 'Missing Transaction Information';
      case 'payment_failed':
        return 'Payment Failed';
      case 'payment_cancelled':
        return 'Payment Cancelled';
      case 'callback_processing_failed':
        return 'Processing Error';
      default:
        return 'Payment Error';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <XCircle className="h-12 w-12 text-red-500" />
          </div>
          <CardTitle className="text-red-600">{getErrorTitle(error)}</CardTitle>
          <CardDescription>{getErrorMessage(error)}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error !== 'payment_cancelled' && (
            <div className="text-sm text-gray-600">
              <p>If you continue to experience issues, please contact our support team.</p>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Link 
              href="/" 
              className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
              Return Home
            </Link>
            {(error === 'payment_failed' || error === 'payment_cancelled') && (
              <Link 
                href="/pay" 
                className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2"
              >
                Try Again
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 