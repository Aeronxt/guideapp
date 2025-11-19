'use client'

import React, { useState, useEffect } from 'react';
import { 
  Copy, 
  ExternalLink, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Trash2,
  TrendingUp,
  Users,
  DollarSign,
  Calendar,
  Link as LinkIcon,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  Mail,
  User
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Avatar, AvatarFallback } from '@/app/components/ui/avatar';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { Progress } from '@/app/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';

interface PaymentLink {
  id: string;
  title: string;
  link_name: string;
  amount: number;
  currency: string;
  is_active: boolean | null;
  view_count: number | null;
  conversion_count: number | null;
  current_uses: number | null;
  max_uses: number | null;
  expires_at: string | null;
  created_at: string | null;
  secure_token: string;
  publishedinfo?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
  } | null;
  brands?: {
    slug: string;
    name: string;
  } | null;
  // Added fields from payment status check
  payment_status?: 'paid' | 'unpaid' | 'due';
  customer_name?: string;
  customer_email?: string;
  paid_at?: string;
}

interface EnhancedPaymentLinksTableProps {
  refresh?: boolean;
  onRefresh?: () => void;
}

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
};

const getStatusBadge = (link: PaymentLink) => {
  if (!link.is_active) {
    return {
      variant: 'secondary' as const,
      icon: <XCircle size={12} className="text-gray-600" />,
      text: 'Inactive'
    };
  }

  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return {
      variant: 'destructive' as const,
      icon: <AlertCircle size={12} className="text-red-600" />,
      text: 'Expired'
    };
  }

  // Check payment status
  if (link.payment_status === 'paid') {
    return {
      variant: 'default' as const,
      icon: <CheckCircle size={12} className="text-emerald-600" />,
      text: 'Paid'
    };
  }

  // Check if due date has passed for unpaid links
  if (link.payment_status === 'unpaid' && link.expires_at) {
    const dueDate = new Date(link.expires_at);
    if (dueDate < new Date()) {
      return {
        variant: 'destructive' as const,
        icon: <AlertCircle size={12} className="text-red-600" />,
        text: 'Due'
      };
    }
  }

  // Default unpaid status
  return {
    variant: 'outline' as const,
    icon: <Clock size={12} className="text-amber-600" />,
    text: 'Unpaid'
  };
};

// Function to determine payment status from paymentsubmissions table
const determinePaymentStatus = async (paymentLinks: PaymentLink[], brandId: string): Promise<PaymentLink[]> => {
  if (!brandId || !paymentLinks.length) return paymentLinks;

  try {
    // Get all payment link IDs
    const paymentLinkIds = paymentLinks.map(link => link.id);
    
         // Fetch payment submissions for these payment links
     const { data: submissions, error: submissionsError } = await (supabase as any)
       .from('paymentsubmissions')
      .select('payment_link_id, brand_id, payment_status, paid_at, customer_name, customer_email, total_amount')
      .eq('brand_id', brandId)
      .in('payment_link_id', paymentLinkIds)
      .order('created_at', { ascending: false });

    if (submissionsError) {
      console.error('Error fetching payment submissions:', submissionsError);
      // Return links with default unpaid status but keep publishedinfo
      return paymentLinks.map(link => ({
        ...link,
        payment_status: 'unpaid' as const,
        // Keep published customer info even if submission fetch fails
        customer_name: link.publishedinfo?.name || undefined,
        customer_email: link.publishedinfo?.email || undefined,
        paid_at: undefined
      }));
    }

    // Map payment links with their payment status
    return paymentLinks.map(link => {
      // Find the most recent submission for this payment link
      const linkSubmissions = submissions?.filter((sub: any) => sub.payment_link_id === link.id) || [];
      const latestSubmission = linkSubmissions.find((sub: any) => sub.payment_status === 'succeeded');
      
      if (latestSubmission) {
        return {
          ...link,
          payment_status: 'paid' as const,
          // Use submission customer data
          customer_name: latestSubmission.customer_name || undefined,
          customer_email: latestSubmission.customer_email || undefined,
          paid_at: latestSubmission.paid_at || undefined
        };
      } else {
        // Check if link has expired to determine if it's due
        const isExpired = link.expires_at && new Date(link.expires_at) < new Date();
        return {
          ...link,
          payment_status: isExpired ? 'due' as const : 'unpaid' as const,
          // No customer data for unpaid links
          customer_name: undefined,
          customer_email: undefined,
          paid_at: undefined
        };
      }
    });

  } catch (error) {
    console.error('Error determining payment statuses:', error);
    return paymentLinks.map(link => ({
      ...link,
      payment_status: 'unpaid' as const,
      // Keep published customer info even on error
      customer_name: link.publishedinfo?.name || undefined,
      customer_email: link.publishedinfo?.email || undefined,
      paid_at: undefined
    }));
  }
};

export const EnhancedPaymentLinksTable: React.FC<EnhancedPaymentLinksTableProps> = ({
  refresh,
  onRefresh
}) => {
  const { user, profile, brand } = useAuth();
  const { formatAmount } = useCurrency();
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentLinks();
  }, [refresh]);

  const fetchPaymentLinks = async () => {
    try {
      setLoading(true);
      
      let query = supabase
        .from('payment_links')
        .select(`
          *,
          brands (
            slug,
            name
          )
        `)
        .order('created_at', { ascending: false });

      if (profile?.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      const links = data || [];
      
      // Determine payment status for each link
      const linksWithStatus = profile?.brand_id 
        ? await determinePaymentStatus(links as any, profile.brand_id)
        : links.map(link => ({ 
            ...link, 
            payment_status: 'unpaid' as const,
            // No customer data for unpaid links
            customer_name: undefined,
            customer_email: undefined
          }));
      
      setPaymentLinks(linksWithStatus as any);
    } catch (error) {
      console.error('Error fetching payment links:', error);
      toast.error('Failed to fetch payment links');
    } finally {
      setLoading(false);
      onRefresh?.();
    }
  };

  const copyToClipboard = (link: PaymentLink) => {
    if (typeof window === 'undefined') return;
    const baseUrl = window.location.origin;
    const paymentUrl = `${baseUrl}/pay/${link.secure_token}`;
    navigator.clipboard.writeText(paymentUrl);
    toast.success('Payment link copied to clipboard');
  };

  const openLink = (link: PaymentLink) => {
    if (typeof window === 'undefined') return;
    const baseUrl = window.location.origin;
    const paymentUrl = `${baseUrl}/pay/${link.secure_token}`;
    window.open(paymentUrl, '_blank');
  };

  const toggleActiveStatus = async (linkId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('payment_links')
        .update({ is_active: !currentStatus })
        .eq('id', linkId);

      if (error) throw error;

      toast.success(`Payment link ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchPaymentLinks();
    } catch (error) {
      console.error('Error updating payment link status:', error);
      toast.error('Failed to update payment link status');
    }
  };

  const deletePaymentLink = async (linkId: string) => {
    if (!confirm('Are you sure you want to delete this payment link?')) return;

    try {
      const { error } = await supabase
        .from('payment_links')
        .delete()
        .eq('id', linkId);

      if (error) throw error;

      toast.success('Payment link deleted successfully');
      fetchPaymentLinks();
    } catch (error) {
      console.error('Error deleting payment link:', error);
      toast.error('Failed to delete payment link');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (paymentLinks.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <LinkIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No payment links found</h3>
          <p className="text-gray-500">
            Create your first payment link to start accepting payments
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
            {paymentLinks.length} payment link{paymentLinks.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      <Card className="border-gray-100">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-100">
                <TableHead className="font-semibold">Payment Link</TableHead>
                <TableHead className="font-semibold">Amount</TableHead>
                <TableHead className="font-semibold">Customer Details</TableHead>
                <TableHead className="font-semibold">Performance</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="font-semibold">Created</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentLinks.map((link) => {
                const statusInfo = getStatusBadge(link);
                const conversionRate = link.view_count && link.view_count > 0 
                  ? ((link.conversion_count || 0) / link.view_count) * 100 
                  : 0;

                return (
                  <TableRow 
                    key={link.id} 
                    className="hover:bg-gray-50/50 border-gray-50 group"
                  >
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium text-gray-900">
                          {link.title}
                        </div>
                        <div className="text-sm text-blue-600">
                          /{link.link_name}
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="font-semibold text-gray-900">
                        {formatAmount(link.amount)}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      {link.customer_name || link.customer_email ? (
                        <div className="flex items-center gap-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="text-xs bg-blue-50 text-blue-600">
                              {(link.customer_name || 'U').charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="space-y-1">
                            {link.customer_name && (
                              <div className="font-medium text-gray-900">
                                {link.customer_name}
                                {link.publishedinfo?.name && (
                                  <Badge variant="outline" className="ml-2 text-xs">Published</Badge>
                                )}
                              </div>
                            )}
                            {link.customer_email && (
                              <div className="text-sm text-gray-500 flex items-center gap-1">
                                <Mail size={12} />
                                {link.customer_email}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500 flex items-center gap-1">
                          <User size={12} />
                          No customer data
                        </div>
                      )}
                    </TableCell>
                    
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex items-center gap-1">
                            <Eye size={12} className="text-gray-400" />
                            <span>{link.view_count || 0}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <TrendingUp size={12} className="text-gray-400" />
                            <span>{conversionRate.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <Badge variant={statusInfo.variant} className="gap-1">
                        {statusInfo.icon}
                        {statusInfo.text}
                      </Badge>
                    </TableCell>
                    
                    <TableCell>
                      <div className="text-gray-900">
                        {formatDate(link.created_at || '')}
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
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => copyToClipboard(link)}
                          >
                            <Copy size={14} />
                            Copy Link
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => openLink(link)}
                          >
                            <ExternalLink size={14} />
                            Open Link
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2">
                            <Eye size={14} />
                            View Analytics
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2">
                            <Edit size={14} />
                            Edit Link
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={() => toggleActiveStatus(link.id, link.is_active || false)}
                          >
                            {link.is_active ? 'Deactivate' : 'Activate'}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2 text-red-600 focus:text-red-600"
                            onClick={() => deletePaymentLink(link.id)}
                          >
                            <Trash2 size={14} />
                            Delete Link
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