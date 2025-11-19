'use client'

import React, { useState, useEffect } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  DollarSign,
  Calendar,
  User,
  CreditCard,
  MoreHorizontal,
  Eye,
  Download,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/app/components/ui/dropdown-menu';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/app/components/ui/table';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';

interface Transaction {
  id: string;
  payment_status: 'pending' | 'succeeded' | 'failed' | 'cancelled' | string;
  total_amount: number;
  currency?: string;
  payment_method?: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  paid_at?: string;
  created_at: string;
  payment_intent_id?: string;
  payment_link?: {
    title: string;
    link_name: string;
  };
}

interface EnhancedTransactionsTableProps {
  refresh?: boolean;
  onRefresh?: () => void;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'succeeded':
      return {
        variant: 'default' as const,
        icon: <CheckCircle size={12} className="text-emerald-600" />,
        text: 'Succeeded',
        color: 'text-emerald-600'
      };
    case 'failed':
      return {
        variant: 'destructive' as const,
        icon: <XCircle size={12} className="text-red-600" />,
        text: 'Failed',
        color: 'text-red-600'
      };
    case 'cancelled':
      return {
        variant: 'secondary' as const,
        icon: <XCircle size={12} className="text-gray-600" />,
        text: 'Cancelled',
        color: 'text-gray-600'
      };
    default:
      return {
        variant: 'outline' as const,
        icon: <Clock size={12} className="text-amber-600" />,
        text: 'Pending',
        color: 'text-amber-600'
      };
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getPaymentMethodDisplay = (method?: string) => {
  if (!method) return 'Unknown';
  
  const methodMap: Record<string, string> = {
    'card': 'Credit Card',
    'bank_transfer': 'Bank Transfer',
    'paypal': 'PayPal',
    'ssl_commerce': 'SSL Commerce',
    'bkash': 'bKash',
    'nagad': 'Nagad',
    'stripe': 'Stripe'
  };
  
  return methodMap[method] || method;
};

export const EnhancedTransactionsTable: React.FC<EnhancedTransactionsTableProps> = ({
  refresh,
  onRefresh
}) => {
  const { profile } = useAuth();
  const { formatAmount } = useCurrency();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, [refresh]);

  const fetchTransactions = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoading(true);
      
             // Fetch from paymentsubmissions table
       const { data: linkTransactions, error: linkError } = await (supabase as any)
         .from('paymentsubmissions')
        .select(`
          *,
          payment_links (
            title,
            link_name
          )
        `)
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (linkError) throw linkError;

             // Also fetch from paymentsubmissions table for additional transaction data
       const { data: submissions, error: submissionError } = await (supabase as any)
         .from('paymentsubmissions')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .eq('payment_status', 'succeeded')
        .order('created_at', { ascending: false })
        .limit(50);

      if (submissionError) throw submissionError;

      // Combine and deduplicate transactions
      const combinedTransactions: Transaction[] = [];
      
             // Add payment link transactions
       linkTransactions?.forEach((transaction: any) => {
        combinedTransactions.push({
          id: transaction.id,
          payment_status: transaction.payment_status || 'pending',
          total_amount: transaction.total_amount || 0,
          currency: transaction.currency,
          payment_method: transaction.payment_method || undefined,
          customer_name: transaction.customer_name || undefined,
          customer_email: transaction.customer_email || undefined,
          customer_phone: transaction.customer_phone || undefined,
          paid_at: transaction.paid_at || undefined,
          created_at: transaction.created_at || new Date().toISOString(),
          payment_intent_id: transaction.payment_intent_id || undefined,
          payment_link: transaction.payment_links
        });
      });

             // Add payment submissions that aren't already included
       submissions?.forEach((submission: any) => {
         const exists = combinedTransactions.some(t => 
           t.payment_intent_id === submission.payment_intent_id
         );
        
        if (!exists) {
          combinedTransactions.push({
            id: submission.id,
            payment_status: submission.payment_status || 'pending',
            total_amount: submission.total_amount || 0,
            currency: 'USD', // Default currency for submissions
            payment_method: submission.payment_method || undefined,
            customer_name: submission.customer_name || undefined,
            customer_email: submission.customer_email || undefined,
            customer_phone: submission.customer_phone || undefined,
            paid_at: submission.paid_at || undefined,
            created_at: submission.created_at || new Date().toISOString(),
            payment_intent_id: submission.payment_intent_id || undefined
          });
        }
      });

      // Sort by created_at descending
      combinedTransactions.sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      setTransactions(combinedTransactions);
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to fetch transactions');
    } finally {
      setLoading(false);
      onRefresh?.();
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <DollarSign className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
          <p className="text-gray-500">
            Transactions will appear here once customers make payments
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        <Button
          variant="outline"
          size="sm"
          onClick={fetchTransactions}
          className="gap-2"
        >
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      <Card className="border-gray-100">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-100">
                <TableHead className="font-semibold">Transaction</TableHead>
                <TableHead className="font-semibold">Customer</TableHead>
                <TableHead className="font-semibold">Amount</TableHead>
                <TableHead className="font-semibold">Payment Method</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((transaction) => {
                const statusInfo = getStatusBadge(transaction.payment_status);
                
                return (
                  <TableRow 
                    key={transaction.id} 
                    className="hover:bg-gray-50/50 border-gray-50 group"
                  >
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium text-gray-900">
                          {transaction.payment_link?.title || 'Direct Payment'}
                        </div>
                        {transaction.payment_intent_id && (
                          <div className="text-sm text-gray-500 font-mono">
                            {transaction.payment_intent_id.slice(-8)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs bg-blue-50 text-blue-600">
                            {(transaction.customer_name || 'U').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {transaction.customer_name || 'Unknown Customer'}
                          </div>
                          {transaction.customer_email && (
                            <div className="text-sm text-gray-500">
                              {transaction.customer_email}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="font-semibold text-gray-900">
                        {formatAmount(transaction.total_amount)}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <CreditCard size={14} className="text-gray-400" />
                        <span className="text-gray-900">
                          {getPaymentMethodDisplay(transaction.payment_method)}
                        </span>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <Badge variant={statusInfo.variant} className="gap-1">
                        {statusInfo.icon}
                        {statusInfo.text}
                      </Badge>
                    </TableCell>
                    
                    <TableCell>
                      <div className="space-y-1">
                        <div className="text-gray-900">
                          {formatDate(transaction.paid_at || transaction.created_at)}
                        </div>
                        {transaction.paid_at && transaction.paid_at !== transaction.created_at && (
                          <div className="text-xs text-gray-500">
                            Created: {formatDate(transaction.created_at)}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <MoreHorizontal size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem className="gap-2">
                            <Eye size={14} />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2">
                            <Download size={14} />
                            Download Receipt
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}; 