'use client'

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Input } from '@/app/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/app/components/ui/table';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/app/components/ui/dropdown-menu';
import { 
  DollarSign,
  Users,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';

interface PaymentTransaction {
  id: string;
  title: string;
  link_name: string;
  amount: number;
  currency: string;
  payment_status: 'pending' | 'succeeded' | 'failed' | 'cancelled' | string;
  payment_method: string | null;
  paid_at: string | null;
  created_at: string | null;
  payment_intent_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  total_amount: number;
  view_count: number | null;
  conversion_count: number | null;
  current_uses: number | null;
  is_active: boolean | null;
  publishedinfo?: {
    name: string;
    email: string;
    phone: string;
    address: string;
  } | null;
}

interface PaymentTransactionsTableProps {
  refresh?: boolean;
  onRefreshComplete?: () => void;
}

// Function to determine payment status by checking paymentsubmissions table
const determinePaymentStatus = async (paymentLinks: any[], brandId?: string): Promise<PaymentTransaction[]> => {
  if (!brandId || !paymentLinks.length) return [];

  console.log('PaymentTransactionsTable: Determining payment statuses for', paymentLinks.length, 'payment links');

  try {
    // Get all payment link IDs
    const paymentLinkIds = paymentLinks.map(link => link.id);
    
         // Fetch successful payment submissions for these payment links
     const { data: successfulSubmissions, error: submissionsError } = await (supabase as any)
       .from('paymentsubmissions')
      .select('payment_link_id, brand_id, payment_status, paid_at, payment_intent_id, customer_name, customer_email, customer_phone, total_amount, payment_method')
      .eq('brand_id', brandId)
      .eq('payment_status', 'succeeded')
      .in('payment_link_id', paymentLinkIds);

    if (submissionsError) {
      console.error('PaymentTransactionsTable: Error fetching payment submissions:', submissionsError);
      return paymentLinks.map(link => ({
        ...link,
        payment_status: 'pending',
        payment_method: null,
        paid_at: null,
        payment_intent_id: null,
        customer_name: null,
        customer_email: null,
        customer_phone: null,
        total_amount: link.amount
      }));
    }

    console.log('PaymentTransactionsTable: Found', successfulSubmissions?.length || 0, 'successful submissions');

    // Map payment links to transactions with determined status
    const transactions: PaymentTransaction[] = paymentLinks.map(link => {
      // Get the most recent successful submission for this payment link
      const submissions = successfulSubmissions?.filter((sub: any) => sub.payment_link_id === link.id) || [];
      const latestSubmission = submissions.length > 0 
        ? submissions.sort((a: any, b: any) => new Date(b.paid_at || '').getTime() - new Date(a.paid_at || '').getTime())[0]
        : null;
      
      if (latestSubmission) {
        return {
          ...link,
          payment_status: 'succeeded',
          payment_method: latestSubmission.payment_method,
          paid_at: latestSubmission.paid_at,
          payment_intent_id: latestSubmission.payment_intent_id,
          customer_name: latestSubmission.customer_name,
          customer_email: latestSubmission.customer_email,
          customer_phone: latestSubmission.customer_phone,
          total_amount: latestSubmission.total_amount
        };
      } else {
        return {
          ...link,
          payment_status: 'pending',
          payment_method: null,
          paid_at: null,
          payment_intent_id: null,
          customer_name: null,
          customer_email: null,
          customer_phone: null,
          total_amount: link.amount
        };
      }
    });

    return transactions;

  } catch (error) {
    console.error('PaymentTransactionsTable: Error determining payment statuses:', error);
    return paymentLinks.map(link => ({
      ...link,
      payment_status: 'pending',
      payment_method: null,
      paid_at: null,
      payment_intent_id: null,
      customer_name: null,
      customer_email: null,
      customer_phone: null,
      total_amount: link.amount
    }));
  }
};

export const PaymentTransactionsTable: React.FC<PaymentTransactionsTableProps> = ({
  refresh,
  onRefreshComplete
}) => {
  const { user, profile, brand } = useAuth();
  const { formatAmount } = useCurrency();
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'succeeded' | 'failed' | 'cancelled'>('all');

  useEffect(() => {
    fetchTransactions();
  }, [refresh]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      console.log('PaymentTransactionsTable: Fetching payment links...');
      
      // Query payment links for this brand
      let query = supabase
        .from('payment_links')
        .select('*, publishedinfo')
        .order('created_at', { ascending: false });
      
      // Filter by brand_id if available
      if (profile?.brand_id) {
        console.log('PaymentTransactionsTable: Filtering by brand_id:', profile.brand_id);
        query = query.eq('brand_id', profile.brand_id);
      }
      
      const { data: paymentLinks, error } = await query;
      
      if (error) {
        console.error('PaymentTransactionsTable: Query error:', error);
        toast.error('Failed to fetch payment links');
        return;
      }

      console.log('PaymentTransactionsTable: Found', paymentLinks?.length || 0, 'payment links');

      // Determine payment statuses by checking paymentsubmissions
      const transactionsWithStatus = await determinePaymentStatus(paymentLinks || [], profile?.brand_id || '');
      
      setTransactions(transactionsWithStatus);
      
      console.log('PaymentTransactionsTable: Transactions with status loaded:', { 
        count: transactionsWithStatus?.length || 0,
        pending: transactionsWithStatus.filter(t => t.payment_status === 'pending').length,
        succeeded: transactionsWithStatus.filter(t => t.payment_status === 'succeeded').length
      });
      
      onRefreshComplete?.();
    } catch (error: any) {
      console.error('PaymentTransactionsTable: Error:', error);
      toast.error(error.message || 'Failed to fetch payment links');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number, currency: string, paymentMethod: string | null) => {
    // Use Bangladeshi Taka for ssl_commerce payment method (preserving specific business logic)
    if (paymentMethod === 'ssl_commerce') {
      return `৳${amount.toFixed(2)} BDT`;
    }
    
    // Use the user's selected currency for formatting
    return `${formatAmount(amount)} ${currency}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'succeeded':
        return (
          <Badge variant="outline" className="text-green-600 border-green-300 bg-green-50">
            <CheckCircle className="w-3 h-3 mr-1" />
            Paid
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="text-yellow-600 border-yellow-300 bg-yellow-50">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="outline" className="text-red-600 border-red-300 bg-red-50">
            <XCircle className="w-3 h-3 mr-1" />
            Failed
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge variant="outline" className="text-gray-600 border-gray-300 bg-gray-50">
            <AlertCircle className="w-3 h-3 mr-1" />
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-gray-600 border-gray-300">
            {status}
          </Badge>
        );
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'succeeded':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'cancelled':
        return <AlertCircle className="w-5 h-5 text-gray-600" />;
      default:
        return <AlertCircle className="w-5 h-5 text-gray-600" />;
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = 
      (transaction.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.customer_email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      transaction.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (transaction.payment_intent_id || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || transaction.payment_status === filterStatus;
    
    return matchesSearch && matchesFilter;
  });

  // Calculate summary stats
  const totalRevenue = transactions
    .filter(t => t.payment_status === 'succeeded')
    .reduce((sum, t) => sum + t.total_amount, 0);
  
  const pendingAmount = transactions
    .filter(t => t.payment_status === 'pending')
    .reduce((sum, t) => sum + t.total_amount, 0);

  const statusCounts = transactions.reduce((acc, t) => {
    const status = t.payment_status || 'unknown';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Calculate customer insights
  const uniqueCustomers = new Set(
    transactions
      .filter(t => t.customer_email)
      .map(t => t.customer_email)
  ).size;

  const repeatCustomers = 0; // TODO: Add customer_tracking to PaymentTransaction interface

  const averageOrderValue = transactions.length > 0 
    ? transactions.reduce((sum, t) => sum + t.total_amount, 0) / transactions.length 
    : 0;

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading transactions...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">${totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-500">Pending Amount</p>
                <p className="text-2xl font-bold text-yellow-600">${pendingAmount.toFixed(2)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Unique Customers</p>
                <p className="text-2xl font-bold">{uniqueCustomers}</p>
                {repeatCustomers > 0 && (
                  <p className="text-xs text-gray-400">{repeatCustomers} repeat customers</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-500">Avg. Order Value</p>
                <p className="text-2xl font-bold text-purple-600">${averageOrderValue.toFixed(2)}</p>
                <p className="text-xs text-gray-400">{transactions.length} total orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50">
                  <Filter className="w-4 h-4" />
                  <span>Status: {filterStatus}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setFilterStatus('all')}>
                  All Statuses
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('succeeded')}>
                  Paid Only
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('pending')}>
                  Pending Only
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('failed')}>
                  Failed Only
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('cancelled')}>
                  Cancelled Only
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Payment Link</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Transaction ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        {getStatusBadge(transaction.payment_status || 'unknown')}
                      </TableCell>
                                            <TableCell>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">
                              {transaction.publishedinfo?.name || transaction.customer_name || 'Anonymous'}
                            </span>
                            {transaction.publishedinfo?.name && (
                              <Badge variant="outline" className="text-xs">Published</Badge>
                            )}
                          </div>
                          <div className="text-sm text-gray-500">
                            {transaction.publishedinfo?.email || transaction.customer_email || 'No email'}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{transaction.title}</div>
                          <div className="text-sm text-gray-500">/{transaction.link_name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          {formatCurrency(transaction.total_amount, transaction.currency, transaction.payment_method)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="capitalize">{transaction.payment_method}</div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="text-sm">
                            {(() => {
                              const dateValue = transaction.paid_at || transaction.created_at;
                              return dateValue ? new Date(dateValue).toLocaleDateString() : 'N/A';
                            })()}
                          </div>
                          <div className="text-xs text-gray-500">
                            {(() => {
                              const dateValue = transaction.paid_at || transaction.created_at;
                              return dateValue ? new Date(dateValue).toLocaleTimeString() : 'N/A';
                            })()}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-mono text-gray-600">
                          {transaction.payment_intent_id || 'N/A'}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                      {searchTerm || filterStatus !== 'all' 
                        ? 'No transactions match your search criteria'
                        : 'No transactions found'
                      }
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 