'use client'

import React, { useState } from 'react';
import CircularQRCode from './CircularQRCode';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';

/**
 * Test component for CircularQRCode
 * This can be used during development to test the QR code generation
 * 
 * To use, import this component in any page and render it
 */
const QRCodeTest: React.FC = () => {
  const [brandId, setBrandId] = useState('test-brand-123');
  const [userId, setUserId] = useState('test-user-456');
  const [size, setSize] = useState(160);
  const [logoSize, setLogoSize] = useState(50);

  const qrData = JSON.stringify({ brandId, userId });

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">QR Code Test Component</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Controls */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Controls</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Brand ID</label>
              <input
                type="text"
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
                placeholder="Enter Brand ID"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">User ID</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
                placeholder="Enter User ID"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                QR Size: {size}px
              </label>
              <input
                type="range"
                min="80"
                max="300"
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Logo Size: {logoSize}px
              </label>
              <input
                type="range"
                min="20"
                max="100"
                value={logoSize}
                onChange={(e) => setLogoSize(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="pt-4 border-t">
              <h3 className="text-sm font-medium mb-2">QR Code Data:</h3>
              <pre className="text-xs bg-gray-100 p-3 rounded overflow-x-auto">
                {qrData}
              </pre>
            </div>

            <div className="pt-2">
              <Button
                onClick={() => {
                  setBrandId('test-brand-123');
                  setUserId('test-user-456');
                  setSize(160);
                  setLogoSize(50);
                }}
                variant="outline"
                className="w-full"
              >
                Reset to Defaults
              </Button>
            </div>
          </div>
        </Card>

        {/* Preview */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Preview</h2>
          
          <div className="flex flex-col items-center justify-center space-y-6">
            {/* White background */}
            <div className="bg-white p-6 rounded-2xl shadow-lg">
              <CircularQRCode
                brandId={brandId}
                userId={userId}
                size={size}
                logoSize={logoSize}
              />
            </div>

            {/* Gradient background (like card back) */}
            <div className="bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 p-6 rounded-2xl shadow-lg">
              <div className="bg-white p-4 rounded-xl">
                <CircularQRCode
                  brandId={brandId}
                  userId={userId}
                  size={Math.min(size, 160)}
                  logoSize={Math.min(logoSize, 50)}
                />
                <p className="text-center text-xs text-gray-600 mt-3 font-medium">
                  Scan to verify membership
                </p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Instructions */}
      <Card className="p-6 mt-8">
        <h2 className="text-xl font-semibold mb-4">Testing Instructions</h2>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Adjust the Brand ID and User ID to test different data</li>
          <li>Use the sliders to test different sizes</li>
          <li>Use a QR code scanner app on your phone to scan the generated QR code</li>
          <li>Verify that the scanned data matches the "QR Code Data" shown above</li>
          <li>Test that the QR code is readable even with the logo overlay</li>
          <li>Test on different backgrounds (white and gradient)</li>
        </ol>
        
        <div className="mt-4 p-4 bg-blue-50 rounded-md">
          <p className="text-sm text-blue-900">
            <strong>Tip:</strong> The QR code uses high error correction (Level H), which means
            it can still be scanned even if up to 30% of the code is obscured by the logo.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default QRCodeTest;

