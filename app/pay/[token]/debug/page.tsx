'use client'

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';

export default function PaymentDebugPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const token = params.token as string;
  
  const [urlInfo, setUrlInfo] = useState<any>(null);

  useEffect(() => {
    // Capture all URL information
    const allParams = Object.fromEntries(searchParams.entries());
    const currentUrl = window.location.href;
    const urlObj = new URL(currentUrl);

    const debugInfo = {
      token,
      current_url: currentUrl,
      pathname: urlObj.pathname,
      search: urlObj.search,
      all_params: allParams,
      ssl_commerce_params: {
        session_id: searchParams.get('session_id'),
        status: searchParams.get('status'),
        tran_id: searchParams.get('tran_id'),
        val_id: searchParams.get('val_id'),
        amount: searchParams.get('amount'),
        currency: searchParams.get('currency'),
        bank_tran_id: searchParams.get('bank_tran_id'),
        store_amount: searchParams.get('store_amount'),
        card_type: searchParams.get('card_type'),
        card_no: searchParams.get('card_no'),
        verify_sign: searchParams.get('verify_sign'),
        risk_level: searchParams.get('risk_level'),
      },
      timestamp: new Date().toISOString()
    };

    setUrlInfo(debugInfo);
    console.log('🔍 Payment Debug Info:', debugInfo);
  }, [searchParams, token]);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Payment Debug Information</h1>
        
        {urlInfo && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div><strong>Token:</strong> {urlInfo.token}</div>
                  <div><strong>Current URL:</strong> {urlInfo.current_url}</div>
                  <div><strong>Pathname:</strong> {urlInfo.pathname}</div>
                  <div><strong>Search:</strong> {urlInfo.search}</div>
                  <div><strong>Captured At:</strong> {urlInfo.timestamp}</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>All URL Parameters</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto">
                  {JSON.stringify(urlInfo.all_params, null, 2)}
                </pre>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>SSL Commerce Specific Parameters</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-100 p-4 rounded text-xs overflow-auto">
                  {JSON.stringify(urlInfo.ssl_commerce_params, null, 2)}
                </pre>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex space-x-4">
                  <a 
                    href={`/pay/${token}/success${window.location.search}`}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                  >
                    Go to Success Page
                  </a>
                  <a 
                    href={`/pay/${token}`}
                    className="bg-gray-600 text-white px-4 py-2 rounded hover:bg-gray-700"
                  >
                    Back to Payment
                  </a>
                </div>
                
                <div className="text-sm text-gray-600">
                  <p><strong>Note:</strong> This debug page captures URL parameters sent by SSL Commerce.</p>
                  <p>Use this information to troubleshoot payment return issues.</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
} 