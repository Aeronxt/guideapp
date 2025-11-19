'use client';

import React, { useState } from 'react';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function TestRouteXpressPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const testPathaoIntegration = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand ID not found. Please log in.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setResults(null);

    try {
      const shippingService = createRouteXpressService(profile.brand_id);
      
      // Test getting Pathao token
      const token = await shippingService.getPathaoToken();
      
      // Test getting cities
      const cities = await shippingService.getPathaoCities();
      
      // Test getting zones (using first city if available)
      let zones = [];
      if (cities.length > 0) {
        zones = await shippingService.getPathaoZones(cities[0].city_id || cities[0].id);
      }
      
      // Test getting areas (using first zone if available)
      let areas = [];
      if (zones.length > 0) {
        areas = await shippingService.getPathaoAreas(zones[0].zone_id || zones[0].id);
      }
      
      // Test getting stores
      const stores = await shippingService.getPathaoStores();
      
      setResults({
        token: token ? 'Token received successfully' : 'No token',
        cities: cities.length,
        zones: zones.length,
        areas: areas.length,
        stores: stores.length,
        sampleData: {
          firstCity: cities[0] || null,
          firstZone: zones[0] || null,
          firstArea: areas[0] || null,
          firstStore: stores[0] || null
        }
      });

      toast({
        title: "Success",
        description: "RouteXpress integration test completed successfully!",
      });
    } catch (error: any) {
      console.error('Test error:', error);
      setResults({
        error: error.message || 'Unknown error occurred'
      });
      
      toast({
        title: "Test Failed",
        description: error.message || "Failed to test RouteXpress integration.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const testSteadfastIntegration = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand ID not found. Please log in.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setResults(null);

    try {
      const shippingService = createRouteXpressService(profile.brand_id);
      
      // Test getting Steadfast balance
      const balance = await shippingService.getSteadfastBalance();
      
      setResults({
        steadfastBalance: balance,
        message: 'Steadfast integration test completed'
      });

      toast({
        title: "Success",
        description: "Steadfast integration test completed successfully!",
      });
    } catch (error: any) {
      console.error('Steadfast test error:', error);
      setResults({
        error: error.message || 'Unknown error occurred'
      });
      
      toast({
        title: "Steadfast Test Failed",
        description: error.message || "Failed to test Steadfast integration.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">RouteXpress Integration Test</h1>
        <p className="text-gray-600">
          Test the RouteXpress BD package integration with Pathao and Steadfast APIs.
        </p>
        {profile?.brand_id && (
          <p className="text-sm text-green-600 mt-2">
            ✓ Brand ID: {profile.brand_id}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pathao Integration Test</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Test Pathao API integration including token generation, cities, zones, areas, and stores.
            </p>
            <Button 
              onClick={testPathaoIntegration}
              disabled={loading || !profile?.brand_id}
              className="w-full"
            >
              {loading ? 'Testing...' : 'Test Pathao Integration'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Steadfast Integration Test</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 mb-4">
              Test Steadfast API integration including balance checking.
            </p>
            <Button 
              onClick={testSteadfastIntegration}
              disabled={loading || !profile?.brand_id}
              variant="outline"
              className="w-full"
            >
              {loading ? 'Testing...' : 'Test Steadfast Integration'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {results && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Test Results</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="bg-gray-100 p-4 rounded-lg overflow-auto text-sm">
              {JSON.stringify(results, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}

      {!profile?.brand_id && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-600">
              Please log in to test the RouteXpress integration.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

