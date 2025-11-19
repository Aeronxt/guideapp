'use client'

import React, { useState } from 'react';

export default function TestSimplePaymentPage() {
  const [token, setToken] = useState('gnEniAGhXrmc6qXT2358xzhUtn3iqzhrnWYzktAmDWA');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testFetchPayment = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      console.log('Testing public payment API for token:', token);
      
      const response = await fetch(`/api/public-payment/${token}`);
      const data = await response.json();
      
      console.log('API Response:', { status: response.status, data });
      
      setResult({
        success: response.ok,
        status: response.status,
        data: data
      });
      
    } catch (error: any) {
      console.error('Test error:', error);
      setResult({
        success: false,
        error: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  const testSubmitPayment = async () => {
    setLoading(true);
    setResult(null);
    
    try {
      console.log('Testing payment submission for token:', token);
      
      const submitData = {
        customer_name: 'Test Customer',
        customer_email: 'test@example.com',
        customer_phone: '123-456-7890',
        amount_paid: 10.00,
        tip_amount: 2.00,
        total_amount: 12.00,
        currency: 'USD',
        payment_method: 'card',
        custom_form_data: {}
      };
      
      const response = await fetch(`/api/public-payment/${token}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData)
      });
      
      const data = await response.json();
      
      console.log('Submit Response:', { status: response.status, data });
      
      setResult({
        success: response.ok,
        status: response.status,
        data: data,
        submitted: submitData
      });
      
    } catch (error: any) {
      console.error('Submit error:', error);
      setResult({
        success: false,
        error: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Simple Payment API Test</h1>
        
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Configuration</h2>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Payment Token:</label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded text-sm font-mono"
            />
          </div>
          
          <div className="flex space-x-4">
            <button
              onClick={testFetchPayment}
              disabled={loading}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Fetch Payment'}
            </button>
            
            <button
              onClick={testSubmitPayment}
              disabled={loading}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Submit Payment'}
            </button>
          </div>
        </div>
        
        {result && (
          <div className={`bg-white p-6 rounded-lg shadow ${
            result.success ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'
          }`}>
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <span className={`w-4 h-4 rounded-full mr-2 ${
                result.success ? 'bg-green-500' : 'bg-red-500'
              }`}></span>
              Test Result
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Status</p>
                <p className={`text-lg font-semibold ${
                  result.success ? 'text-green-600' : 'text-red-600'
                }`}>
                  {result.success ? 'SUCCESS' : 'FAILED'}
                </p>
              </div>
              
              <div>
                <p className="text-sm font-medium text-gray-500">HTTP Status</p>
                <p className="text-lg font-semibold">{result.status}</p>
              </div>
            </div>
            
            {result.error && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500 mb-1">Error</p>
                <p className="text-red-600 bg-red-50 p-2 rounded text-sm">{result.error}</p>
              </div>
            )}
            
            {result.submitted && (
              <div className="mb-4">
                <p className="text-sm font-medium text-gray-500 mb-2">Submitted Data</p>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto">
                  {JSON.stringify(result.submitted, null, 2)}
                </pre>
              </div>
            )}
            
            {result.data && (
              <div>
                <p className="text-sm font-medium text-gray-500 mb-2">Response Data</p>
                <pre className="bg-gray-100 p-3 rounded text-xs overflow-auto">
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
        
        <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">Next Steps:</h3>
          <div className="text-blue-700 text-sm space-y-1">
            <p>1. Test the fetch payment API to see if payment data loads correctly</p>
            <p>2. Test the submit payment API to see if transactions can be created</p>
            <p>3. If both work, try the actual payment page: 
              <code className="bg-blue-100 px-1 rounded">
                /pay/{token}
              </code>
            </p>
            <p>4. Check browser console for detailed logs</p>
          </div>
        </div>
      </div>
    </div>
  );
} 