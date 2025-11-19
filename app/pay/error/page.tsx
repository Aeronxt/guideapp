'use client'

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function PaymentErrorPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-red-600">
            <AlertTriangle className="w-5 h-5" />
            <span>Payment URL Error</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600">
            There was an issue with the payment URL. This could be due to:
          </p>
          
          <ul className="text-sm text-gray-500 space-y-1 list-disc list-inside">
            <li>Invalid payment link format</li>
            <li>Expired or malformed payment session</li>
            <li>SSL Commerce redirect issues</li>
            <li>URL encoding problems</li>
          </ul>

          <div className="pt-4 space-y-2">
            <Button asChild className="w-full">
              <Link href="/">
                Return to Home
              </Link>
            </Button>
            
            <p className="text-xs text-gray-400 text-center">
              If this error persists, please contact support.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 