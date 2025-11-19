'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { createPathaoTokenDebugger } from '@/lib/utils/pathao-token-debugger';
import { createRouteXpressService } from '@/lib/services/routexpress-shipping';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle, XCircle, AlertCircle, Loader2, Bug, RefreshCw } from 'lucide-react';

export default function PathaoTokenDebugPage() {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [debugResults, setDebugResults] = useState<any[]>([]);
  const [isDebugging, setIsDebugging] = useState(false);
  const [errorReport, setErrorReport] = useState<string>('');
  const [testResults, setTestResults] = useState<any>(null);

  const runDebug = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "No brand ID found. Please log in.",
        variant: "destructive"
      });
      return;
    }

    setIsDebugging(true);
    setDebugResults([]);
    setErrorReport('');

    try {
      console.log('🔍 Starting Pathao token debugging...');
      const pathaoDebugger = createPathaoTokenDebugger(profile.brand_id);
      
      const results = await pathaoDebugger.debugTokenGeneration();
      setDebugResults(results);
      
      const report = await pathaoDebugger.getErrorReport();
      setErrorReport(report);
      
      console.log('📊 Debug results:', results);
      
      const hasErrors = results.some(r => !r.success);
      if (hasErrors) {
        toast({
          title: "Debug Complete",
          description: "Found issues with Pathao token generation. Check the results below.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Debug Complete",
          description: "All checks passed! Pathao token generation should work.",
        });
      }
    } catch (error: any) {
      console.error('❌ Debug failed:', error);
      toast({
        title: "Debug Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsDebugging(false);
    }
  };

  const testTokenGeneration = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "No brand ID found. Please log in.",
        variant: "destructive"
      });
      return;
    }

    try {
      console.log('🧪 Testing Pathao token generation...');
      const shippingService = createRouteXpressService(profile.brand_id);
      
      const token = await shippingService.getPathaoToken();
      
      setTestResults({
        success: true,
        token: token,
        tokenLength: token.length,
        tokenPreview: token.substring(0, 20) + '...',
        timestamp: new Date().toISOString()
      });
      
      toast({
        title: "Token Test Successful",
        description: "Pathao token generated successfully!",
      });
    } catch (error: any) {
      console.error('❌ Token test failed:', error);
      setTestResults({
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      });
      
      toast({
        title: "Token Test Failed",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const getStatusIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="w-5 h-5 text-green-500" />
    ) : (
      <XCircle className="w-5 h-5 text-red-500" />
    );
  };

  const getStatusBadge = (success: boolean) => {
    return success ? (
      <Badge variant="default" className="bg-green-500">SUCCESS</Badge>
    ) : (
      <Badge variant="destructive">FAILED</Badge>
    );
  };

  if (!profile?.brand_id) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <Card>
          <CardContent className="p-6 text-center">
            <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Login Required</h3>
            <p className="text-gray-600">
              Please log in to debug Pathao token generation for your brand.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center gap-3">
          <Bug className="w-8 h-8 text-blue-600" />
          Pathao Token Debugger
        </h1>
        <p className="text-gray-600">
          Debug Pathao token generation issues for brand: <strong>{profile.brand_id}</strong>
        </p>
        <div className="mt-4 flex gap-4">
          <Button onClick={runDebug} disabled={isDebugging}>
            {isDebugging ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <Bug className="w-4 h-4 mr-2" />
            )}
            Run Debug Analysis
          </Button>
          <Button onClick={testTokenGeneration} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Test Token Generation
          </Button>
        </div>
      </div>

      {/* Debug Results */}
      {debugResults.length > 0 && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Debug Results</h2>
          <div className="grid gap-4">
            {debugResults.map((result, index) => (
              <Card key={index}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      {getStatusIcon(result.success)}
                      Step {index + 1}: {result.step.replace(/_/g, ' ').toUpperCase()}
                    </CardTitle>
                    {getStatusBadge(result.success)}
                  </div>
                </CardHeader>
                <CardContent>
                  {result.error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <h4 className="font-medium text-red-800 mb-2">Error:</h4>
                      <p className="text-red-700">{result.error}</p>
                    </div>
                  )}
                  
                  {result.details && (
                    <div className="mb-4">
                      <h4 className="font-medium text-gray-800 mb-2">Details:</h4>
                      <pre className="bg-gray-50 p-3 rounded-lg text-sm overflow-auto">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {result.credentials && (
                    <div className="mb-4">
                      <h4 className="font-medium text-gray-800 mb-2">Credentials Validation:</h4>
                      <pre className="bg-gray-50 p-3 rounded-lg text-sm overflow-auto">
                        {JSON.stringify(result.credentials, null, 2)}
                      </pre>
                    </div>
                  )}
                  
                  {result.response && (
                    <div>
                      <h4 className="font-medium text-gray-800 mb-2">API Response:</h4>
                      <pre className="bg-gray-50 p-3 rounded-lg text-sm overflow-auto">
                        {JSON.stringify(result.response, null, 2)}
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Test Results */}
      {testResults && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Token Generation Test</h2>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  {getStatusIcon(testResults.success)}
                  Token Generation Test
                </h3>
                {getStatusBadge(testResults.success)}
              </div>
              
              {testResults.success ? (
                <div className="space-y-3">
                  <div>
                    <h4 className="font-medium text-gray-800 mb-2">Token Details:</h4>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-sm text-gray-700">
                        <strong>Length:</strong> {testResults.tokenLength} characters
                      </p>
                      <p className="text-sm text-gray-700">
                        <strong>Preview:</strong> {testResults.tokenPreview}
                      </p>
                      <p className="text-sm text-gray-700">
                        <strong>Generated:</strong> {new Date(testResults.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-red-50 p-3 rounded-lg">
                  <h4 className="font-medium text-red-800 mb-2">Error:</h4>
                  <p className="text-red-700">{testResults.error}</p>
                  <p className="text-sm text-gray-600 mt-2">
                    <strong>Time:</strong> {new Date(testResults.timestamp).toLocaleString()}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Error Report */}
      {errorReport && (
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">Detailed Error Report</h2>
          <Card>
            <CardContent className="p-6">
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg overflow-auto max-h-96">
                {errorReport}
              </pre>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How to Use This Debugger</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">1. Run Debug Analysis</h4>
              <p className="text-gray-600">
                This will check all aspects of your Pathao configuration step by step:
              </p>
              <ul className="list-disc list-inside text-gray-600 mt-2 space-y-1">
                <li>Brand existence in database</li>
                <li>Shipping configuration presence</li>
                <li>Credentials format validation</li>
                <li>RouteXpress initialization</li>
                <li>Token generation attempt</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">2. Test Token Generation</h4>
              <p className="text-gray-600">
                This will attempt to generate a Pathao token using your current configuration.
              </p>
            </div>
            
            <div>
              <h4 className="font-semibold text-gray-800 mb-2">3. Review Results</h4>
              <p className="text-gray-600">
                Check the debug results and error report to identify the specific issue preventing token generation.
              </p>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <h4 className="font-semibold text-blue-800 mb-2">Common Issues:</h4>
              <ul className="list-disc list-inside text-blue-700 space-y-1">
                <li>Missing or incomplete Pathao credentials</li>
                <li>Incorrect API key, secret, username, or password</li>
                <li>Pathao account not activated for API access</li>
                <li>Network connectivity issues</li>
                <li>RouteXpress package configuration problems</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
