'use client'

import React, { useState, useEffect } from 'react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { X, Search, User, Mail, Phone, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';

interface Customer {
  id: string;
  customer_name: string | null;
  account_number: string | null;
  email_address: string | null;
  phone_number: string | null;
  billing_address: string | null;
  delivery_address: string | null;
  currency: string | null;
  due_amount: number | null;
  paid_amount: number | null;
  pending_amount: number | null;
  total_purchases: number | null;
}

interface CustomerBrowserProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCustomer: (customer: Customer) => void;
  title?: string;
}

export const CustomerBrowser: React.FC<CustomerBrowserProps> = ({
  isOpen,
  onClose,
  onSelectCustomer,
  title = "Browse Customers"
}) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { brand } = useAuth();

  const fetchCustomers = async () => {
    if (!brand?.id) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('clientcustomers')
        .select('*')
        .eq('brand_id', brand.id)
        .order('customer_name', { ascending: true });

      if (error) {
        console.error('Error fetching customers:', error);
        return;
      }

      setCustomers(data || []);
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCustomers();
    }
  }, [isOpen, brand?.id]);

  const filteredCustomers = customers.filter(customer => {
    if (!searchTerm) return true;
    
    const searchLower = searchTerm.toLowerCase();
    return (
      (customer.customer_name || '').toLowerCase().includes(searchLower) ||
      (customer.email_address || '').toLowerCase().includes(searchLower) ||
      (customer.phone_number || '').toLowerCase().includes(searchLower) ||
      (customer.account_number || '').toLowerCase().includes(searchLower)
    );
  });

  const handleSelectCustomer = (customer: Customer) => {
    onSelectCustomer(customer);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-4xl mx-4 max-h-[80vh] overflow-hidden">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">{title}</h2>
            <Button variant="ghost" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
          
          {/* Search */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <Input
              placeholder="Search customers by name, email, phone, or account number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-500">Loading customers...</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="text-center py-8">
              <User className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">
                {searchTerm ? 'No customers found matching your search.' : 'No customers found.'}
              </p>
              {!searchTerm && (
                <p className="text-sm text-gray-400 mt-1">
                  Add customers first to select them here.
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCustomers.map((customer) => (
                <Card key={customer.id} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-medium text-lg mb-1">
                          {customer.customer_name || 'Unnamed Customer'}
                        </h3>
                        {customer.account_number && (
                          <Badge variant="secondary" className="text-xs">
                            {customer.account_number}
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-2 mb-4">
                      {customer.email_address && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Mail className="w-4 h-4 mr-2" />
                          {customer.email_address}
                        </div>
                      )}
                      
                      {customer.phone_number && (
                        <div className="flex items-center text-sm text-gray-600">
                          <Phone className="w-4 h-4 mr-2" />
                          {customer.phone_number}
                        </div>
                      )}
                      
                      {customer.billing_address && (
                        <div className="flex items-center text-sm text-gray-600">
                          <MapPin className="w-4 h-4 mr-2" />
                          <span className="truncate">{customer.billing_address}</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Financial Summary */}
                    <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-500">Total Purchases</p>
                        <p className="font-medium">${(customer.total_purchases || 0).toLocaleString()}</p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-500">Pending Orders</p>
                        <p className={`font-medium ${(customer.pending_amount || 0) > 0 ? 'text-orange-600' : 'text-gray-500'}`}>
                          ${(customer.pending_amount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-500">Due Amount</p>
                        <p className={`font-medium ${(customer.due_amount || 0) > 0 ? 'text-red-600' : 'text-gray-500'}`}>
                          ${(customer.due_amount || 0).toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-gray-500">Total Paid</p>
                        <p className={`font-medium ${(customer.paid_amount || 0) > 0 ? 'text-green-600' : 'text-gray-500'}`}>
                          ${(customer.paid_amount || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => handleSelectCustomer(customer)}
                      className="w-full"
                      size="sm"
                    >
                      Select Customer
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 