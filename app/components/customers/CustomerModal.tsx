'use client'

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Plus, Loader2, Copy, Globe } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency, CURRENCY_OPTIONS } from '@/contexts/CurrencyContext';
import { toast } from 'sonner';
import { checkCustomerMilestone } from '@/lib/spenspoints-utils';

interface CustomerModalProps {
  onCustomerAdded: () => void;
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

// Currency to country mapping
const CURRENCY_TO_COUNTRY: { [key: string]: string } = {
  USD: 'United States',
  AUD: 'Australia',
  BDT: 'Bangladesh',
  EUR: 'European Union',
  GBP: 'United Kingdom',
  CAD: 'Canada',
  JPY: 'Japan',
  INR: 'India',
  SGD: 'Singapore',
  CNY: 'China',
  HKD: 'Hong Kong',
  NZD: 'New Zealand',
  CHF: 'Switzerland',
  SEK: 'Sweden',
  NOK: 'Norway',
  DKK: 'Denmark',
  PLN: 'Poland',
  CZK: 'Czech Republic',
  HUF: 'Hungary',
  TRY: 'Turkey',
  RUB: 'Russia',
  AED: 'United Arab Emirates',
  SAR: 'Saudi Arabia',
  QAR: 'Qatar',
  KWD: 'Kuwait',
  BHD: 'Bahrain',
  JOD: 'Jordan',
  ILS: 'Israel',
  ZAR: 'South Africa',
  EGP: 'Egypt',
  NGN: 'Nigeria',
  KES: 'Kenya',
  GHS: 'Ghana',
  MAD: 'Morocco',
  MXN: 'Mexico',
  BRL: 'Brazil',
  ARS: 'Argentina',
  CLP: 'Chile',
  COP: 'Colombia',
  PEN: 'Peru',
  PKR: 'Pakistan',
  LKR: 'Sri Lanka',
  KRW: 'South Korea',
  THB: 'Thailand',
  VND: 'Vietnam',
  IDR: 'Indonesia',
  MYR: 'Malaysia',
  PHP: 'Philippines'
};

export const CustomerModal: React.FC<CustomerModalProps> = ({ onCustomerAdded }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { brand } = useAuth();
  const { currency } = useCurrency();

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
    currency: currency || 'USD',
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

  const handleInputChange = (field: keyof CustomerFormData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const copyBillingToDelivery = () => {
    setFormData(prev => ({
      ...prev,
      delivery_address: prev.billing_address
    }));
    toast.success('Billing address copied to delivery address');
  };

  const resetForm = () => {
    setFormData({
      customer_name: '',
      account_number: '',
      email_address: '',
      phone_number: '',
      additional_contact_name: '',
      additional_contact_email: '',
      additional_contact_phone_number: '',
      billing_address: '',
      delivery_address: '',
      currency: currency || 'USD',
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
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!brand?.id) {
      toast.error('Brand not found. Please try logging in again.');
      return;
    }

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
        brand_id: brand.id,
        website: formData.website || null,
        business_identification_number_1: formData.business_identification_number_1 || null,
        business_identification_number_2: formData.business_identification_number_2 || null,
        business_identification_number_3: formData.business_identification_number_3 || null,
        credit_limit: formData.credit_limit ? parseFloat(formData.credit_limit) : null,
        due_amount: formData.due_amount ? parseFloat(formData.due_amount) : null,
        paid_amount: formData.paid_amount ? parseFloat(formData.paid_amount) : null,
        pending_amount: formData.pending_amount ? parseFloat(formData.pending_amount) : null,
        total_purchases: formData.total_purchases ? parseFloat(formData.total_purchases) : null,
        tracking_numbers: null, // Will be set later when orders are made
      };

      const { data, error } = await supabase
        .from('clientcustomers')
        .insert([customerData])
        .select();

      if (error) {
        console.error('Error creating customer:', error);
        toast.error('Failed to create customer. Please try again.');
        return;
      }

      // Check and award milestone points for customer count
      if (brand.id) {
        const { id: userId } = await supabase.auth.getUser().then(r => r.data.user || { id: '' });
        if (userId) {
          checkCustomerMilestone(userId, brand.id).then(result => {
            if (result.success) {
              console.log(`✨ Earned milestone points for customer addition!`);
            }
          });
        }
      }

      toast.success('Customer created successfully!');
      resetForm();
      setOpen(false);
      onCustomerAdded();

    } catch (error) {
      console.error('Error creating customer:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center px-6 py-3 rounded-full bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-300 ease-in-out transform hover:scale-105 shadow-lg hover:shadow-xl">
          <Plus size={18} className="mr-2" />
          Add New Customer
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl max-h-[95vh] overflow-y-auto rounded-3xl border-0 shadow-2xl bg-white">
        <DialogHeader className="text-center pb-6 border-b border-gray-100">
          <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
            Add New Customer
          </DialogTitle>
          <p className="text-gray-500 mt-2">Create a new customer profile with all the essential details</p>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-8 pt-6">
          {/* Basic Information */}
          <div className="space-y-6 bg-gradient-to-br from-blue-50/30 to-indigo-50/30 p-6 rounded-2xl border border-blue-100/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Basic Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="customer_name" className="text-sm font-medium text-gray-700">Customer Name *</Label>
                <Input
                  id="customer_name"
                  value={formData.customer_name}
                  onChange={(e) => handleInputChange('customer_name', e.target.value)}
                  placeholder="Enter customer name"
                  required
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="account_number" className="text-sm font-medium text-gray-700">Account Number</Label>
                <Input
                  id="account_number"
                  value={formData.account_number}
                  onChange={(e) => handleInputChange('account_number', e.target.value)}
                  placeholder="Enter account number"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email_address" className="text-sm font-medium text-gray-700">Email Address *</Label>
                <Input
                  id="email_address"
                  type="email"
                  value={formData.email_address}
                  onChange={(e) => handleInputChange('email_address', e.target.value)}
                  placeholder="Enter email address"
                  required
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone_number" className="text-sm font-medium text-gray-700">Phone Number</Label>
                <Input
                  id="phone_number"
                  value={formData.phone_number}
                  onChange={(e) => handleInputChange('phone_number', e.target.value)}
                  placeholder="Enter phone number"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="currency" className="text-sm font-medium text-gray-700">Currency & Country</Label>
                <div className="relative">
                  <Select value={formData.currency} onValueChange={(value) => handleInputChange('currency', value)}>
                    <SelectTrigger className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200">
                      <div className="flex items-center gap-2">
                        <Globe className="w-4 h-4 text-gray-500" />
                        <SelectValue placeholder="Select currency" />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-2 border-gray-200 shadow-xl">
                      {CURRENCY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value} className="rounded-xl py-3 px-4 hover:bg-blue-50">
                          <div className="flex items-center justify-between w-full">
                            <span className="font-medium">{option.label}</span>
                            <span className="text-sm text-gray-500 ml-2">{CURRENCY_TO_COUNTRY[option.value]}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {formData.currency && CURRENCY_TO_COUNTRY[formData.currency] && (
                    <p className="text-xs text-gray-500 mt-1 ml-4">
                      Country: {CURRENCY_TO_COUNTRY[formData.currency]}
                    </p>
                  )}
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="website" className="text-sm font-medium text-gray-700">Website</Label>
                <Input
                  id="website"
                  value={formData.website}
                  onChange={(e) => handleInputChange('website', e.target.value)}
                  placeholder="https://example.com"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Additional Contact Information */}
          <div className="space-y-6 bg-gradient-to-br from-green-50/30 to-emerald-50/30 p-6 rounded-2xl border border-green-100/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Additional Contact</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="additional_contact_name" className="text-sm font-medium text-gray-700">Contact Name</Label>
                <Input
                  id="additional_contact_name"
                  value={formData.additional_contact_name}
                  onChange={(e) => handleInputChange('additional_contact_name', e.target.value)}
                  placeholder="Enter contact name"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="additional_contact_email" className="text-sm font-medium text-gray-700">Contact Email</Label>
                <Input
                  id="additional_contact_email"
                  type="email"
                  value={formData.additional_contact_email}
                  onChange={(e) => handleInputChange('additional_contact_email', e.target.value)}
                  placeholder="Enter contact email"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="additional_contact_phone_number" className="text-sm font-medium text-gray-700">Contact Phone</Label>
                <Input
                  id="additional_contact_phone_number"
                  value={formData.additional_contact_phone_number}
                  onChange={(e) => handleInputChange('additional_contact_phone_number', e.target.value)}
                  placeholder="Enter contact phone"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Addresses */}
          <div className="space-y-6 bg-gradient-to-br from-purple-50/30 to-violet-50/30 p-6 rounded-2xl border border-purple-100/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-violet-600 rounded-full flex items-center justify-center">
                  <Plus className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">Addresses</h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copyBillingToDelivery}
                className="rounded-full px-4 py-2 text-sm border-2 border-purple-200 text-purple-700 hover:bg-purple-50 hover:border-purple-300 transition-all duration-200"
                disabled={!formData.billing_address}
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy Billing to Delivery
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="billing_address" className="text-sm font-medium text-gray-700">Billing Address</Label>
                <Textarea
                  id="billing_address"
                  value={formData.billing_address}
                  onChange={(e) => handleInputChange('billing_address', e.target.value)}
                  placeholder="Enter billing address"
                  rows={4}
                  className="rounded-2xl px-4 py-3 border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200 resize-none"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="delivery_address" className="text-sm font-medium text-gray-700">Delivery Address</Label>
                <Textarea
                  id="delivery_address"
                  value={formData.delivery_address}
                  onChange={(e) => handleInputChange('delivery_address', e.target.value)}
                  placeholder="Enter delivery address"
                  rows={4}
                  className="rounded-2xl px-4 py-3 border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 transition-all duration-200 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Business Information */}
          <div className="space-y-6 bg-gradient-to-br from-orange-50/30 to-amber-50/30 p-6 rounded-2xl border border-orange-100/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-amber-600 rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Business Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label htmlFor="business_identification_number_1" className="text-sm font-medium text-gray-700">Business ID 1</Label>
                <Input
                  id="business_identification_number_1"
                  value={formData.business_identification_number_1}
                  onChange={(e) => handleInputChange('business_identification_number_1', e.target.value)}
                  placeholder="Tax ID, VAT, etc."
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="business_identification_number_2" className="text-sm font-medium text-gray-700">Business ID 2</Label>
                <Input
                  id="business_identification_number_2"
                  value={formData.business_identification_number_2}
                  onChange={(e) => handleInputChange('business_identification_number_2', e.target.value)}
                  placeholder="Registration number"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="business_identification_number_3" className="text-sm font-medium text-gray-700">Business ID 3</Label>
                <Input
                  id="business_identification_number_3"
                  value={formData.business_identification_number_3}
                  onChange={(e) => handleInputChange('business_identification_number_3', e.target.value)}
                  placeholder="Other ID"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Financial Information */}
          <div className="space-y-6 bg-gradient-to-br from-red-50/30 to-pink-50/30 p-6 rounded-2xl border border-red-100/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-red-500 to-pink-600 rounded-full flex items-center justify-center">
                <Plus className="w-5 h-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-800">Financial Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <div className="space-y-2">
                <Label htmlFor="credit_limit" className="text-sm font-medium text-gray-700">Credit Limit</Label>
                <Input
                  id="credit_limit"
                  type="number"
                  step="0.01"
                  value={formData.credit_limit}
                  onChange={(e) => handleInputChange('credit_limit', e.target.value)}
                  placeholder="0.00"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="due_amount" className="text-sm font-medium text-gray-700">Due Amount</Label>
                <Input
                  id="due_amount"
                  type="number"
                  step="0.01"
                  value={formData.due_amount}
                  onChange={(e) => handleInputChange('due_amount', e.target.value)}
                  placeholder="0.00"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="paid_amount" className="text-sm font-medium text-gray-700">Paid Amount</Label>
                <Input
                  id="paid_amount"
                  type="number"
                  step="0.01"
                  value={formData.paid_amount}
                  onChange={(e) => handleInputChange('paid_amount', e.target.value)}
                  placeholder="0.00"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="pending_amount" className="text-sm font-medium text-gray-700">Pending Amount</Label>
                <Input
                  id="pending_amount"
                  type="number"
                  step="0.01"
                  value={formData.pending_amount}
                  onChange={(e) => handleInputChange('pending_amount', e.target.value)}
                  placeholder="0.00"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="total_purchases" className="text-sm font-medium text-gray-700">Total Purchases</Label>
                <Input
                  id="total_purchases"
                  type="number"
                  step="0.01"
                  value={formData.total_purchases}
                  onChange={(e) => handleInputChange('total_purchases', e.target.value)}
                  placeholder="0.00"
                  className="rounded-full px-4 py-3 border-2 border-gray-200 focus:border-red-500 focus:ring-2 focus:ring-red-200 transition-all duration-200"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-4 pt-8 border-t border-gray-200">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
              className="rounded-full px-8 py-3 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-all duration-300 font-medium"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-full px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Creating Customer...
                </>
              ) : (
                'Create Customer'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}; 