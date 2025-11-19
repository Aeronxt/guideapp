'use client'

import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export default function TestPaymentPage() {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    runTests();
  }, []);

  const runTests = async () => {
    const results: any[] = [];
    
    try {
      console.log('Starting Supabase connection tests...');
      
      // Test 1: Basic connection
      console.log('Test 1: Basic connection test');
      try {
        const { data, error } = await supabase
          .from('payment_links')
          .select('id, title')
          .limit(1);
        
        results.push({
          test: 'Basic Connection',
          success: !error,
          data: data,
          error: error?.message
        });
        console.log('Test 1 result:', { data, error });
      } catch (err: any) {
        results.push({
          test: 'Basic Connection',
          success: false,
          error: err.message
        });
        console.error('Test 1 error:', err);
      }

      // Test 2: Query specific payment link
      console.log('Test 2: Query specific payment link');
      try {
        const { data, error } = await supabase
          .from('payment_links')
          .select('*')
          .eq('secure_token', 'gnEniAGhXrmc6qXT2358xzhUtn3iqzhrnWYzktAmDWA')
          .eq('is_active', true)
          .single();
        
        results.push({
          test: 'Specific Payment Link Query',
          success: !error,
          data: data,
          error: error?.message
        });
        console.log('Test 2 result:', { data, error });
      } catch (err: any) {
        results.push({
          test: 'Specific Payment Link Query',
          success: false,
          error: err.message
        });
        console.error('Test 2 error:', err);
      }

      // Test 3: Query with brand join
      console.log('Test 3: Query with brand join');
      try {
        const { data, error } = await supabase
          .from('payment_links')
          .select(`
            *,
            brands!brand_id (
              name,
              logo_url,
              website_url
            )
          `)
          .eq('secure_token', 'gnEniAGhXrmc6qXT2358xzhUtn3iqzhrnWYzktAmDWA')
          .eq('is_active', true)
          .single();
        
        results.push({
          test: 'Payment Link with Brand Join',
          success: !error,
          data: data,
          error: error?.message
        });
        console.log('Test 3 result:', { data, error });
      } catch (err: any) {
        results.push({
          test: 'Payment Link with Brand Join',
          success: false,
          error: err.message
        });
        console.error('Test 3 error:', err);
      }

      // Test 4: Check auth status
      console.log('Test 4: Check auth status');
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        results.push({
          test: 'Auth Status',
          success: !error,
          data: { 
            hasSession: !!session,
            userId: session?.user?.id || null
          },
          error: error?.message
        });
        console.log('Test 4 result:', { session, error });
      } catch (err: any) {
        results.push({
          test: 'Auth Status',
          success: false,
          error: err.message
        });
        console.error('Test 4 error:', err);
      }

      // Test 5: Check brands table access
      console.log('Test 5: Check brands table access');
      try {
        const { data, error } = await supabase
          .from('brands')
          .select('name, logo_url')
          .limit(1);
        
        results.push({
          test: 'Brands Table Access',
          success: !error,
          data: data,
          error: error?.message
        });
        console.log('Test 5 result:', { data, error });
      } catch (err: any) {
        results.push({
          test: 'Brands Table Access',
          success: false,
          error: err.message
        });
        console.error('Test 5 error:', err);
      }

    } catch (globalError: any) {
      console.error('Global test error:', globalError);
      results.push({
        test: 'Global Error',
        success: false,
        error: globalError.message
      });
    }

    setTestResults(results);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Supabase Connection Test</h1>
        
        {loading ? (
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
            <p>Running tests...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {testResults.map((result, index) => (
              <div 
                key={index}
                className={`p-6 rounded-lg border ${
                  result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-center mb-4">
                  <div className={`w-4 h-4 rounded-full mr-3 ${
                    result.success ? 'bg-green-500' : 'bg-red-500'
                  }`}></div>
                  <h3 className="text-lg font-semibold">{result.test}</h3>
                  <span className={`ml-auto px-3 py-1 rounded text-sm ${
                    result.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {result.success ? 'PASS' : 'FAIL'}
                  </span>
                </div>
                
                {result.error && (
                  <div className="mb-4">
                    <p className="text-red-700 font-medium">Error:</p>
                    <p className="text-red-600 text-sm font-mono bg-red-100 p-2 rounded mt-1">
                      {result.error}
                    </p>
                  </div>
                )}
                
                {result.data && (
                  <div>
                    <p className="text-gray-700 font-medium mb-2">Data:</p>
                    <pre className="bg-gray-100 p-3 rounded text-sm overflow-auto">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}
            
            <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-blue-800">
                <strong>Next steps:</strong> Check the browser console for detailed logs and visit{' '}
                <code className="bg-blue-100 px-2 py-1 rounded">
                  /pay/gnEniAGhXrmc6qXT2358xzhUtn3iqzhrnWYzktAmDWA
                </code>{' '}
                to test the actual payment page.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 