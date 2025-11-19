"use client";

import React, { useState } from 'react';
import { createPathaoService } from '@/lib/services/pathao';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';

export default function PathaoTestPage() {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);

  const testPathaoConnection = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Please log in to test Pathao connection",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setTestResults(null);

    try {
      // Create service instance with brand ID
      const pathaoService = createPathaoService(profile.brand_id);

      // Test 1: Get token
      const token = await pathaoService.getToken();
      console.log('✅ Token obtained:', token);

      // Test 2: Get cities
      const cities = await pathaoService.getCities();
      console.log('✅ Cities loaded:', cities.length, 'cities');

      setTestResults({
        token: token ? 'Success' : 'Failed',
        cities: cities.length,
        status: 'All tests passed!',
        brandId: profile.brand_id
      });

      toast({
        title: "Success",
        description: "Pathao API connection successful!",
      });
    } catch (error) {
      console.error('❌ Pathao test failed:', error);
      
      setTestResults({
        token: 'Failed',
        cities: 0,
        status: 'Connection failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        brandId: profile.brand_id
      });

      toast({
        title: "Error",
        description: "Pathao API connection failed. Check your credentials.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-8">Pathao API Test</h1>
          
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-700 mb-4">Brand Information</h2>
            <div className="bg-gray-100 p-4 rounded-md">
              <div className="space-y-2">
                <div className="flex items-center">
                  <span className="w-4 h-4 mr-2">
                    {profile?.brand_id ? '✅' : '❌'}
                  </span>
                  <span>Brand ID: {profile?.brand_id || 'Not available'}</span>
                </div>
                <div className="flex items-center">
                  <span className="w-4 h-4 mr-2">
                    {profile?.email ? '✅' : '❌'}
                  </span>
                  <span>User Email: {profile?.email || 'Not available'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <button
              onClick={testPathaoConnection}
              disabled={isLoading || !profile?.brand_id}
              className="px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Testing...' : 'Test Pathao API Connection'}
            </button>
          </div>

          {testResults && (
            <div className="bg-gray-50 p-6 rounded-md">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Test Results</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Brand ID:</span>
                  <span className="text-gray-600">{testResults.brandId}</span>
                </div>
                <div className="flex justify-between">
                  <span>Token Generation:</span>
                  <span className={testResults.token === 'Success' ? 'text-green-600' : 'text-red-600'}>
                    {testResults.token}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Cities Loaded:</span>
                  <span className={testResults.cities > 0 ? 'text-green-600' : 'text-red-600'}>
                    {testResults.cities}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Overall Status:</span>
                  <span className={testResults.status.includes('passed') ? 'text-green-600' : 'text-red-600'}>
                    {testResults.status}
                  </span>
                </div>
                {testResults.error && (
                  <div className="mt-4 p-3 bg-red-100 border border-red-300 rounded-md">
                    <p className="text-red-700 text-sm">{testResults.error}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h3 className="text-lg font-semibold text-blue-800 mb-2">How It Works</h3>
            <ol className="list-decimal list-inside space-y-1 text-blue-700">
              <li>Service fetches Pathao credentials from Supabase database using your brand ID</li>
              <li>Uses those credentials to authenticate with Pathao API</li>
              <li>Tests token generation and cities loading</li>
              <li>No environment variables needed - everything is stored per brand</li>
            </ol>
            <p className="mt-2 text-sm text-blue-600">
              For detailed setup instructions, see: <code>docs/pathao-integration-guide.md</code>
            </p>
          </div>

          {!profile?.brand_id && (
            <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
              <h3 className="text-lg font-semibold text-yellow-800 mb-2">Setup Required</h3>
              <p className="text-yellow-700">
                Please log in to test Pathao integration. The service requires a brand ID to fetch credentials from the database.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
