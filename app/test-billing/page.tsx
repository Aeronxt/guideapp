'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

export default function TestBillingPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [brandId, setBrandId] = useState('493e1fb0-2a83-46ec-a4e0-ab3dedb3d086'); // spensit brand
  const [billingStatus, setBillingStatus] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState('professional');

  const checkBillingStatus = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/billing/status?brandId=${brandId}`);
      const data = await response.json();
      
      if (data.success) {
        setBillingStatus(data);
        toast({
          title: "Status Retrieved",
          description: data.message,
        });
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const createBillingTransaction = async () => {
    await createBillingTransactionWithCurrency('BDT');
  };

  const createBillingTransactionWithCurrency = async (currency: string) => {
    setLoading(true);
    try {
      const planAmounts: { [key: string]: { [key: string]: number } } = {
        'BDT': {
          starter: 399,
          professional: 899
        },
        'USD': {
          starter: 5,
          professional: 12
        }
      };

      const amount = planAmounts[currency]?.[selectedPlan] || 10;

      const response = await fetch('/api/billing/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          brandId,
          planName: selectedPlan,
          amount: amount,
          currency: currency
        })
      });

      const data = await response.json();
      
      if (data.success) {
        toast({
          title: "Transaction Created",
          description: `Created ${currency} billing transaction for ${selectedPlan} plan`,
        });
        
        // Auto-complete the payment for testing
        await completePayment(data.transaction.id);
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const completePayment = async (transactionId: string) => {
    try {
      const response = await fetch('/api/billing/complete-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transactionId,
          paymentIntentId: `test_payment_${Date.now()}`
        })
      });

      const data = await response.json();
      
      if (data.success) {
        toast({
          title: "Payment Completed",
          description: "Payment has been marked as successful",
        });
        
        // Refresh billing status
        setTimeout(() => {
          checkBillingStatus();
        }, 1000);
      } else {
        throw new Error(data.error);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const generatePaymentLink = () => {
    const brandSlug = "spensit";
    const planName = selectedPlan;
    
    const paymentUrl = `https://spenspay.spensit.com/billing/${brandSlug}/${planName}`;
    
    // Copy to clipboard and show toast
    navigator.clipboard.writeText(paymentUrl);
    toast({
      title: "Payment Link Generated",
      description: "Link copied to clipboard",
    });
    
    return paymentUrl;
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Billing System Test</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Test Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Test Controls</CardTitle>
            <CardDescription>Test the new billing system functionality</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium">Brand ID</label>
              <Input 
                value={brandId} 
                onChange={(e) => setBrandId(e.target.value)}
                placeholder="Enter brand ID"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium">Plan</label>
              <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="starter">Starter - ৳399/month</SelectItem>
                  <SelectItem value="professional">Professional - ৳899/month</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Button 
                onClick={checkBillingStatus} 
                disabled={loading}
                className="w-full"
              >
                Check Billing Status
              </Button>
              
              <Button 
                onClick={createBillingTransaction} 
                disabled={loading}
                variant="outline"
                className="w-full"
              >
                Create & Complete Transaction (BDT)
              </Button>
              
              <Button 
                onClick={() => createBillingTransactionWithCurrency('USD')} 
                disabled={loading}
                variant="outline"
                className="w-full"
              >
                Create USD Transaction
              </Button>
              
              <Button 
                onClick={generatePaymentLink} 
                disabled={loading}
                variant="secondary"
                className="w-full"
              >
                Generate Bangladesh Payment Link
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Current Status */}
        <Card>
          <CardHeader>
            <CardTitle>Current Billing Status</CardTitle>
            <CardDescription>Status retrieved from brand_billing_transactions table</CardDescription>
          </CardHeader>
          <CardContent>
            {billingStatus ? (
              <div className="space-y-3">
                <div>
                  <strong>Brand ID:</strong> {billingStatus.brandId}
                </div>
                <div>
                  <strong>Current Plan:</strong> 
                  <span className={`ml-2 px-2 py-1 rounded text-sm ${
                    billingStatus.currentPlan === 'Starter' 
                      ? 'bg-gray-100 text-gray-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {billingStatus.currentPlan}
                  </span>
                </div>
                <div>
                  <strong>Active:</strong> 
                  <span className={`ml-2 px-2 py-1 rounded text-sm ${
                    billingStatus.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {billingStatus.isActive ? 'Yes' : 'No'}
                  </span>
                </div>
                <div>
                  <strong>Message:</strong> {billingStatus.message}
                </div>
                
                {billingStatus.lastTransaction && (
                  <div className="mt-4 p-3 bg-gray-50 rounded">
                    <strong>Last Transaction:</strong>
                    <div className="text-sm mt-1">
                      <div>Status: {billingStatus.lastTransaction.payment_status}</div>
                      <div>Amount: ৳{billingStatus.lastTransaction.amount}</div>
                      <div>Plan: {billingStatus.lastTransaction.billing_plans?.display_name}</div>
                      {billingStatus.lastTransaction.paid_at && (
                        <div>Paid: {new Date(billingStatus.lastTransaction.paid_at).toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500">Click "Check Billing Status" to load current status</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Instructions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How to Test</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm">
            <p><strong>1. Check Status:</strong> Click "Check Billing Status" to see the current plan for the brand</p>
            <p><strong>2. Create BDT Transaction:</strong> Click "Create & Complete Transaction (BDT)" to create a successful BDT payment</p>
            <p><strong>3. Create USD Transaction:</strong> Click "Create USD Transaction" to test with USD currency</p>
            <p><strong>4. Auto-Selection:</strong> After creating a transaction, visit the billing page to see region auto-selection based on currency</p>
            <p><strong>5. Payment Link:</strong> Click to generate Bangladesh payment link format</p>
            <p><strong>6. Currency Mapping:</strong> BDT→Bangladesh, USD→US, AUD→Australia, SGD→Singapore, etc.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}