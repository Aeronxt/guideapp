'use client';

import React, { useState, useEffect } from 'react';
import { ShippingCredentialsChecker, BrandShippingStatus } from '@/lib/utils/shipping-credentials-checker';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, AlertCircle, Loader2, RefreshCw } from 'lucide-react';


export default function ShippingCredentialsPage() {
  const { toast } = useToast();
  const [brands, setBrands] = useState<BrandShippingStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingBrand, setTestingBrand] = useState<string | null>(null);
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    fetchBrandShippingConfigs();
  }, []);

  const fetchBrandShippingConfigs = async () => {
    try {
      setLoading(true);
      
      console.log('🔍 Fetching brand shipping configurations...');
      const [brandsData, summaryData] = await Promise.all([
        ShippingCredentialsChecker.getAllBrandShippingStatus(),
        ShippingCredentialsChecker.getShippingSummary()
      ]);
      
      setBrands(brandsData);
      setSummary(summaryData);
      
      console.log('✅ Successfully loaded brand configurations:', brandsData.length);
      toast({
        title: "Success",
        description: `Loaded ${brandsData.length} brand configurations`,
      });
    } catch (error: any) {
      console.error('❌ Error fetching brand configurations:', error);
      toast({
        title: "Error",
        description: "Failed to fetch brand shipping configurations",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const testPathaoForBrand = async (brandId: string) => {
    setTestingBrand(brandId);
    
    try {
      console.log(`🧪 Testing Pathao for brand: ${brandId}`);
      const testResult = await ShippingCredentialsChecker.testPathaoForBrand(brandId);

      // Update the brand config with test result
      setBrands(prev => prev.map(brand => 
        brand.brand_id === brandId 
          ? { ...brand, pathao_test_result: testResult }
          : brand
      ));

      if (testResult?.success) {
        toast({
          title: "Pathao Test Successful",
          description: `Successfully tested Pathao integration for brand ${brandId}`,
        });
      } else {
        toast({
          title: "Pathao Test Failed",
          description: `Failed to test Pathao for brand ${brandId}: ${testResult?.error || 'Unknown error'}`,
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('❌ Error testing Pathao:', error);
      toast({
        title: "Test Error",
        description: `Error testing Pathao for brand ${brandId}: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setTestingBrand(null);
    }
  };

  const testSteadfastForBrand = async (brandId: string) => {
    setTestingBrand(brandId);
    
    try {
      console.log(`🧪 Testing Steadfast for brand: ${brandId}`);
      const testResult = await ShippingCredentialsChecker.testSteadfastForBrand(brandId);

      setBrands(prev => prev.map(brand => 
        brand.brand_id === brandId 
          ? { ...brand, steadfast_test_result: testResult }
          : brand
      ));

      if (testResult?.success) {
        toast({
          title: "Steadfast Test Successful",
          description: `Successfully tested Steadfast integration for brand ${brandId}`,
        });
      } else {
        toast({
          title: "Steadfast Test Failed",
          description: `Failed to test Steadfast for brand ${brandId}: ${testResult?.error || 'Unknown error'}`,
          variant: "destructive"
        });
      }
    } catch (error: any) {
      console.error('❌ Error testing Steadfast:', error);
      toast({
        title: "Test Error",
        description: `Error testing Steadfast for brand ${brandId}: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setTestingBrand(null);
    }
  };

  const getStatusBadge = (enabled: boolean, hasCreds: boolean, credsValid: boolean) => {
    if (!enabled) {
      return <Badge variant="secondary">Disabled</Badge>;
    }
    if (!hasCreds) {
      return <Badge variant="destructive">No Credentials</Badge>;
    }
    if (!credsValid) {
      return <Badge variant="destructive">Invalid Credentials</Badge>;
    }
    return <Badge variant="default" className="bg-green-500">Ready</Badge>;
  };

  const getTestResultBadge = (testResult: any) => {
    if (!testResult) {
      return <Badge variant="outline">Not Tested</Badge>;
    }
    if (testResult.success) {
      return <Badge variant="default" className="bg-green-500">Success</Badge>;
    }
    return <Badge variant="destructive">Failed</Badge>;
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin mr-3" />
          <span>Loading brand shipping configurations...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Shipping Credentials Checker</h1>
        <p className="text-gray-600">
          Check and test shipping credentials for each brand ID in the system using Supabase client queries.
        </p>
        <div className="mt-4 flex gap-4">
          <Button onClick={fetchBrandShippingConfigs} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-blue-600">{summary.total_brands}</div>
              <div className="text-sm text-gray-600">Total Brands</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">{summary.pathao_with_valid_credentials}</div>
              <div className="text-sm text-gray-600">Pathao Ready</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-purple-600">{summary.steadfast_with_valid_credentials}</div>
              <div className="text-sm text-gray-600">Steadfast Ready</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-600">{summary.brands_needing_setup.length}</div>
              <div className="text-sm text-gray-600">Need Setup</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid gap-6">
        {brands.map((brand) => (
          <Card key={brand.brand_id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{brand.brand_name || 'Unnamed Brand'}</CardTitle>
                  <p className="text-sm text-gray-500">Brand ID: {brand.brand_id}</p>
                </div>
                <div className="flex gap-2">
                  {brand.pathao_enabled && brand.has_pathao_credentials && brand.pathao_credentials_valid && (
                    <Button
                      size="sm"
                      onClick={() => testPathaoForBrand(brand.brand_id)}
                      disabled={testingBrand === brand.brand_id}
                    >
                      {testingBrand === brand.brand_id ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      Test Pathao
                    </Button>
                  )}
                  {brand.steadfast_enabled && brand.has_steadfast_credentials && brand.steadfast_credentials_valid && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => testSteadfastForBrand(brand.brand_id)}
                      disabled={testingBrand === brand.brand_id}
                    >
                      {testingBrand === brand.brand_id ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : null}
                      Test Steadfast
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Pathao Configuration */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <span>Pathao Courier</span>
                    {getStatusBadge(brand.pathao_enabled, brand.has_pathao_credentials, brand.pathao_credentials_valid)}
                    {getTestResultBadge(brand.pathao_test_result)}
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      {brand.pathao_enabled ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span>Service Enabled</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {brand.has_pathao_credentials ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span>Credentials Configured</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {brand.pathao_credentials_valid ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span>Credentials Valid</span>
                    </div>
                  </div>

                  {brand.pathao_test_result && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Test Results:</h4>
                      <pre className="text-xs overflow-auto">
                        {JSON.stringify(brand.pathao_test_result, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>

                {/* Steadfast Configuration */}
                <div className="space-y-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <span>Steadfast</span>
                    {getStatusBadge(brand.steadfast_enabled, brand.has_steadfast_credentials, brand.steadfast_credentials_valid)}
                    {getTestResultBadge(brand.steadfast_test_result)}
                  </h3>
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      {brand.steadfast_enabled ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-gray-400" />
                      )}
                      <span>Service Enabled</span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {brand.has_steadfast_credentials ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span>Credentials Configured</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {brand.steadfast_credentials_valid ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <span>Credentials Valid</span>
                    </div>
                  </div>

                  {brand.steadfast_test_result && (
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <h4 className="font-medium text-sm mb-2">Test Results:</h4>
                      <pre className="text-xs overflow-auto">
                        {JSON.stringify(brand.steadfast_test_result, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>

            </CardContent>
          </Card>
        ))}
      </div>

      {brands.length === 0 && (
        <Card>
          <CardContent className="p-6 text-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Brands Found</h3>
            <p className="text-gray-600">
              No brands were found in the system. Please ensure brands are properly configured.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
