'use client'

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Separator } from '@/app/components/ui/separator';
import { Badge } from '@/app/components/ui/badge';
import { Loader2, Edit, Save, X, User, Mail, Phone, MapPin, Calendar, CreditCard } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useCurrency } from '@/contexts/CurrencyContext';

interface Customer {
  id: string;
  customer_name: string | null;
  account_number: string | null;
  email_address: string | null;
  phone_number: string | null;
  additional_contact_name: string | null;
  additional_contact_email: string | null;
  additional_contact_phone_number: string | null;
  billing_address: string | null;
  delivery_address: string | null;
  currency: string | null;
  brand_id: string | null;
  invoice_id: string | null;
  payment_links_id: string | null;
  payment_links_transaction_id: string | null;
  website: string | null;
  business_identification_number_1: string | null;
  business_identification_number_2: string | null;
  business_identification_number_3: string | null;
  credit_limit: number | null;
  due_amount: number | null;
  paid_amount: number | null;
  pending_amount: number | null;
  total_purchases: number | null;
  tracking_numbers: any | null;
  created_at: string | null;
}

interface CustomerViewEditModalProps {
  customer: Customer | null;
  isOpen: boolean;
  onClose: () => void;
  onCustomerUpdated: () => void;
}

interface CustomerFormData {
  customer_name: string;
  account_number: string;
  email_address: string;
  phone_number: string;
  additional_contact_name: string;
  additional_contact_email: string;
  additional_contact_phone_number: string;
  billing_address: string;
  delivery_address: string;
  currency: string;
  website: string;
  business_identification_number_1: string;
  business_identification_number_2: string;
  business_identification_number_3: string;
  credit_limit: string;
  due_amount: string;
  paid_amount: string;
  pending_amount: string;
  total_purchases: string;
}

const currencies = [
  { value: 'USD', label: 'US Dollar (USD)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'GBP', label: 'British Pound (GBP)' },
  { value: 'JPY', label: 'Japanese Yen (JPY)' },
  { value: 'CAD', label: 'Canadian Dollar (CAD)' },
  { value: 'AUD', label: 'Australian Dollar (AUD)' },
];

export const CustomerViewEditModal: React.FC<CustomerViewEditModalProps> = ({
  customer,
  isOpen,
  onClose,
  onCustomerUpdated
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const { formatAmount } = useCurrency();
  const [formData, setFormData] = useState<CustomerFormData>({
    customer_name: '',
    account_number: '',
    email_address: '',
    phone_number: '',
    additional_contact_name: '',
    additional_contact_email: '',
    additional_contact_phone_number: '',
    billing_address: '',
    delivery_address: '',
    currency: 'USD',
    website: '',
    business_identification_number_1: '',
    business_identification_number_2: '',
    business_identification_number_3: '',
    credit_limit: '0',
    due_amount: '0',
    paid_amount: '0',
    pending_amount: '0',
    total_purchases: '0',
  });

  // Load customer data into form when customer changes
  useEffect(() => {
    if (customer) {
      setFormData({
        customer_name: customer.customer_name || '',
        account_number: customer.account_number || '',
        email_address: customer.email_address || '',
        phone_number: customer.phone_number || '',
        additional_contact_name: customer.additional_contact_name || '',
        additional_contact_email: customer.additional_contact_email || '',
        additional_contact_phone_number: customer.additional_contact_phone_number || '',
        billing_address: customer.billing_address || '',
        delivery_address: customer.delivery_address || '',
        currency: customer.currency || 'USD',
        website: customer.website || '',
        business_identification_number_1: customer.business_identification_number_1 || '',
        business_identification_number_2: customer.business_identification_number_2 || '',
        business_identification_number_3: customer.business_identification_number_3 || '',
        credit_limit: customer.credit_limit?.toString() || '0',
        due_amount: customer.due_amount?.toString() || '0',
        paid_amount: customer.paid_amount?.toString() || '0',
        pending_amount: customer.pending_amount?.toString() || '0',
        total_purchases: customer.total_purchases?.toString() || '0',
      });
    }
  }, [customer]);

  const handleInputChange = (field: keyof CustomerFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!customer) return;

    // Basic validation
    if (!formData.customer_name.trim() || !formData.email_address.trim()) {
      toast.error('Customer name and email are required.');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email_address)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);

      // Convert string numbers to actual numbers for database
      const customerData = {
        customer_name: formData.customer_name || null,
        account_number: formData.account_number || null,
        email_address: formData.email_address || null,
        phone_number: formData.phone_number || null,
        additional_contact_name: formData.additional_contact_name || null,
        additional_contact_email: formData.additional_contact_email || null,
        additional_contact_phone_number: formData.additional_contact_phone_number || null,
        billing_address: formData.billing_address || null,
        delivery_address: formData.delivery_address || null,
        currency: formData.currency || null,
        website: formData.website || null,
        business_identification_number_1: formData.business_identification_number_1 || null,
        business_identification_number_2: formData.business_identification_number_2 || null,
        business_identification_number_3: formData.business_identification_number_3 || null,
        credit_limit: formData.credit_limit ? parseFloat(formData.credit_limit) : null,
        due_amount: formData.due_amount ? parseFloat(formData.due_amount) : null,
        paid_amount: formData.paid_amount ? parseFloat(formData.paid_amount) : null,
        pending_amount: formData.pending_amount ? parseFloat(formData.pending_amount) : null,
        total_purchases: formData.total_purchases ? parseFloat(formData.total_purchases) : null,
      };

      const { error } = await supabase
        .from('clientcustomers')
        .update(customerData)
        .eq('id', customer.id);

      if (error) {
        console.error('Error updating customer:', error);
        toast.error('Failed to update customer. Please try again.');
        return;
      }

      toast.success('Customer updated successfully!');
      setIsEditing(false);
      onCustomerUpdated();

    } catch (error) {
      console.error('Error updating customer:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    // Reset form data to original customer data
    if (customer) {
      setFormData({
        customer_name: customer.customer_name || '',
        account_number: customer.account_number || '',
        email_address: customer.email_address || '',
        phone_number: customer.phone_number || '',
        additional_contact_name: customer.additional_contact_name || '',
        additional_contact_email: customer.additional_contact_email || '',
        additional_contact_phone_number: customer.additional_contact_phone_number || '',
        billing_address: customer.billing_address || '',
        delivery_address: customer.delivery_address || '',
        currency: customer.currency || 'USD',
        website: customer.website || '',
        business_identification_number_1: customer.business_identification_number_1 || '',
        business_identification_number_2: customer.business_identification_number_2 || '',
        business_identification_number_3: customer.business_identification_number_3 || '',
        credit_limit: customer.credit_limit?.toString() || '0',
        due_amount: customer.due_amount?.toString() || '0',
        paid_amount: customer.paid_amount?.toString() || '0',
        pending_amount: customer.pending_amount?.toString() || '0',
        total_purchases: customer.total_purchases?.toString() || '0',
      });
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount: number | null, currency: string | null = 'USD') => {
    if (amount === null || amount === undefined) return formatAmount(0);
    return formatAmount(amount);
  };

  if (!customer) return null;

  console.log('CustomerViewEditModal rendering with:', { customer, isOpen });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              {customer.customer_name || 'Unnamed Customer'}
            </DialogTitle>
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4 mr-1" />
                    )}
                    Save Changes
                  </Button>
                </>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setIsEditing(true)}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit Customer
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="overflow-y-auto max-h-[calc(90vh-120px)] space-y-6">
          {!isEditing ? (
            // View Mode
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Basic Information Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Basic Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-20">Name:</span>
                    <span className="font-medium">{customer.customer_name || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-20">Email:</span>
                    <span className="text-sm">{customer.email_address || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-20">Phone:</span>
                    <span className="text-sm">{customer.phone_number || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 w-20">Created:</span>
                    <span className="text-sm">{formatDate(customer.created_at)}</span>
                  </div>
                  {customer.account_number && (
                    <div className="pt-2">
                      <Badge variant="secondary">
                        Account: {customer.account_number}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Financial Summary Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <CreditCard className="w-4 h-4" />
                    Financial Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                    <span className="text-sm text-gray-600">Total Purchases</span>
                    <span className="font-medium text-green-600">
                      {formatCurrency(customer.total_purchases, customer.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-blue-50 rounded">
                    <span className="text-sm text-gray-600">Credit Limit</span>
                    <span className="font-medium text-blue-600">
                      {formatCurrency(customer.credit_limit, customer.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                    <span className="text-sm text-gray-600">Due Amount</span>
                    <span className="font-medium text-red-600">
                      {formatCurrency(customer.due_amount, customer.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-orange-50 rounded">
                    <span className="text-sm text-gray-600">Pending</span>
                    <span className="font-medium text-orange-600">
                      {formatCurrency(customer.pending_amount, customer.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                    <span className="text-sm text-gray-600">Paid Amount</span>
                    <span className="font-medium text-green-600">
                      {formatCurrency(customer.paid_amount, customer.currency)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Address Information Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Addresses
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Billing Address:</span>
                    <p className="text-sm text-gray-500 mt-1">
                      {customer.billing_address || 'Not provided'}
                    </p>
                  </div>
                  <Separator />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Delivery Address:</span>
                    <p className="text-sm text-gray-500 mt-1">
                      {customer.delivery_address || 'Not provided'}
                    </p>
                  </div>
                  {customer.website && (
                    <>
                      <Separator />
                      <div>
                        <span className="text-sm font-medium text-gray-600">Website:</span>
                        <p className="text-sm mt-1">
                          <a 
                            href={customer.website} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                          >
                            {customer.website}
                          </a>
                        </p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              {/* Additional Information Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500">Additional Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <span className="text-sm font-medium text-gray-600">Additional Contact:</span>
                    <p className="text-sm text-gray-500 mt-1">
                      {customer.additional_contact_name || 'N/A'}
                    </p>
                    {customer.additional_contact_email && (
                      <p className="text-sm text-gray-500">
                        {customer.additional_contact_email}
                      </p>
                    )}
                    {customer.additional_contact_phone_number && (
                      <p className="text-sm text-gray-500">
                        {customer.additional_contact_phone_number}
                      </p>
                    )}
                  </div>
                  <Separator />
                  <div>
                    <span className="text-sm font-medium text-gray-600">Business IDs:</span>
                    <div className="text-sm text-gray-500 mt-1 space-y-1">
                      {customer.business_identification_number_1 && (
                        <p>ID 1: {customer.business_identification_number_1}</p>
                      )}
                      {customer.business_identification_number_2 && (
                        <p>ID 2: {customer.business_identification_number_2}</p>
                      )}
                      {customer.business_identification_number_3 && (
                        <p>ID 3: {customer.business_identification_number_3}</p>
                      )}
                      {!customer.business_identification_number_1 && 
                       !customer.business_identification_number_2 && 
                       !customer.business_identification_number_3 && (
                        <p>No business IDs provided</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            // Edit Mode
            <div className="space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="customer_name">Customer Name *</Label>
                      <Input
                        id="customer_name"
                        value={formData.customer_name}
                        onChange={(e) => handleInputChange('customer_name', e.target.value)}
                        placeholder="Enter customer name"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="account_number">Account Number</Label>
                      <Input
                        id="account_number"
                        value={formData.account_number}
                        onChange={(e) => handleInputChange('account_number', e.target.value)}
                        placeholder="Enter account number"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="email_address">Email Address *</Label>
                      <Input
                        id="email_address"
                        type="email"
                        value={formData.email_address}
                        onChange={(e) => handleInputChange('email_address', e.target.value)}
                        placeholder="Enter email address"
                        required
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="phone_number">Phone Number</Label>
                      <Input
                        id="phone_number"
                        value={formData.phone_number}
                        onChange={(e) => handleInputChange('phone_number', e.target.value)}
                        placeholder="Enter phone number"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="currency">Currency</Label>
                      <Select value={formData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select currency" />
                        </SelectTrigger>
                        <SelectContent>
                          {currencies.map((currency) => (
                            <SelectItem key={currency.value} value={currency.value}>
                              {currency.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <Label htmlFor="website">Website</Label>
                      <Input
                        id="website"
                        value={formData.website}
                        onChange={(e) => handleInputChange('website', e.target.value)}
                        placeholder="https://example.com"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Addresses */}
              <Card>
                <CardHeader>
                  <CardTitle>Addresses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="billing_address">Billing Address</Label>
                      <Textarea
                        id="billing_address"
                        value={formData.billing_address}
                        onChange={(e) => handleInputChange('billing_address', e.target.value)}
                        placeholder="Enter billing address"
                        rows={3}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="delivery_address">Delivery Address</Label>
                      <Textarea
                        id="delivery_address"
                        value={formData.delivery_address}
                        onChange={(e) => handleInputChange('delivery_address', e.target.value)}
                        placeholder="Enter delivery address"
                        rows={3}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Financial Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Financial Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    <div>
                      <Label htmlFor="credit_limit">Credit Limit</Label>
                      <Input
                        id="credit_limit"
                        type="number"
                        step="0.01"
                        value={formData.credit_limit}
                        onChange={(e) => handleInputChange('credit_limit', e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="due_amount">Due Amount</Label>
                      <Input
                        id="due_amount"
                        type="number"
                        step="0.01"
                        value={formData.due_amount}
                        onChange={(e) => handleInputChange('due_amount', e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="paid_amount">Paid Amount</Label>
                      <Input
                        id="paid_amount"
                        type="number"
                        step="0.01"
                        value={formData.paid_amount}
                        onChange={(e) => handleInputChange('paid_amount', e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="pending_amount">Pending Amount</Label>
                      <Input
                        id="pending_amount"
                        type="number"
                        step="0.01"
                        value={formData.pending_amount}
                        onChange={(e) => handleInputChange('pending_amount', e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="total_purchases">Total Purchases</Label>
                      <Input
                        id="total_purchases"
                        type="number"
                        step="0.01"
                        value={formData.total_purchases}
                        onChange={(e) => handleInputChange('total_purchases', e.target.value)}
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}; 