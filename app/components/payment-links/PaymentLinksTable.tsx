'use client'

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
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
  Eye, 
  Copy, 
  Edit, 
  Trash2, 
  MoreHorizontal, 
  ExternalLink, 
  TrendingUp,
  Calendar,
  DollarSign,
  Users,
  Link as LinkIcon,
  Search,
  Filter
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/UnifiedAuthContext';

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
  brands?: {
    slug: string;
    name: string;
  } | null;
  payment_link_transactions: Array<{
    id: string;
    payment_status: string | null;
    total_amount: number;
    created_at: string | null;
  }>;
}

interface PaymentLinksTableProps {
  refresh?: boolean;
  onRefreshComplete?: () => void;
}

export const PaymentLinksTable: React.FC<PaymentLinksTableProps> = ({
  refresh,
  onRefreshComplete
}) => {
  const { user, profile, brand } = useAuth();
  const [paymentLinks, setPaymentLinks] = useState<PaymentLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive' | 'expired'>('all');

  useEffect(() => {
    fetchPaymentLinks();
  }, [refresh]);

  const fetchPaymentLinks = async () => {
    try {
      setLoading(true);
      console.log('PaymentLinksTable: Starting to fetch payment links...');
      console.log('PaymentLinksTable: Current user:', user?.id);
      console.log('PaymentLinksTable: Current profile:', profile);
      console.log('PaymentLinksTable: Current brand:', brand);
      
      // Try direct Supabase query first
      console.log('PaymentLinksTable: Using direct Supabase query...');
      
      let query = supabase
        .from('payment_links')
        .select(`
          *,
          brands(
            slug,
            name
          ),
          payment_link_transactions(
            id,
            payment_status,
            total_amount,
            created_at
          )
        `)
        .order('created_at', { ascending: false });
      
      // Filter by brand_id if available
      if (profile?.brand_id) {
        console.log('PaymentLinksTable: Filtering by brand_id:', profile.brand_id);
        query = query.eq('brand_id', profile.brand_id);
      }
      
      const { data: directData, error: directError } = await query;
        
      console.log('PaymentLinksTable: Direct query error:', directError);
      console.log('PaymentLinksTable: Direct query data count:', directData?.length || 0);
      console.log('PaymentLinksTable: Direct query data:', directData);
      
      if (!directError && directData) {
        console.log('PaymentLinksTable: Setting payment links from direct query:', directData);
        setPaymentLinks(directData as any);
        onRefreshComplete?.();
        return;
      }
      
      // Fallback to API route
      console.log('PaymentLinksTable: Falling back to API route...');
      const response = await fetch('/api/payment-links');
      console.log('PaymentLinksTable: Response status:', response.status);
      console.log('PaymentLinksTable: Response ok:', response.ok);
      
      const data = await response.json();
      console.log('PaymentLinksTable: Response data:', data);
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch payment links');
      }
      
      console.log('PaymentLinksTable: Setting payment links from API:', data.paymentLinks || []);
      setPaymentLinks(data.paymentLinks || []);
      onRefreshComplete?.();
    } catch (error: any) {
      console.error('PaymentLinksTable: Error fetching payment links:', error);
      toast.error(error.message || 'Failed to fetch payment links');
    } finally {
      setLoading(false);
    }
  };

  const copyPaymentLink = (paymentLinkId: string, brandSlug: string) => {
    const url = `https://spenspay.spensit.com/${brandSlug}/${paymentLinkId}`;
    navigator.clipboard.writeText(url);
    toast.success('Payment link copied to clipboard!');
  };

  const openPaymentLink = (paymentLinkId: string, brandSlug: string) => {
    window.open(`https://spenspay.spensit.com/${brandSlug}/${paymentLinkId}`, '_blank');
  };

  const toggleLinkStatus = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('payment_links')
        .update({ is_active: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      toast.success(`Payment link ${!currentStatus ? 'activated' : 'deactivated'}`);
      fetchPaymentLinks();
    } catch (error: any) {
      console.error('Error updating payment link:', error);
      toast.error(error.message || 'Failed to update payment link');
    }
  };

  const deletePaymentLink = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payment link? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('payment_links')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Payment link deleted successfully');
      fetchPaymentLinks();
    } catch (error: any) {
      console.error('Error deleting payment link:', error);
      toast.error(error.message || 'Failed to delete payment link');
    }
  };

  const getConversionRate = (link: PaymentLink) => {
    const viewCount = link.view_count || 0;
    const conversionCount = link.conversion_count || 0;
    if (viewCount === 0) return 0;
    return ((conversionCount / viewCount) * 100).toFixed(1);
  };

  const getTotalRevenue = (link: PaymentLink) => {
    return link.payment_link_transactions
      .filter(t => t.payment_status === 'succeeded')
      .reduce((total, t) => total + t.total_amount, 0);
  };

  const isExpired = (link: PaymentLink) => {
    return link.expires_at && new Date(link.expires_at) < new Date();
  };

  const isMaxUsesReached = (link: PaymentLink) => {
    const currentUses = link.current_uses || 0;
    return link.max_uses && currentUses >= link.max_uses;
  };

  const getStatusBadge = (link: PaymentLink) => {
    if (!link.is_active) {
      return <Badge variant="outline" className="text-gray-500">Inactive</Badge>;
    }
    if (isExpired(link)) {
      return <Badge variant="outline" className="text-red-500">Expired</Badge>;
    }
    if (isMaxUsesReached(link)) {
      return <Badge variant="outline" className="text-orange-500">Limit Reached</Badge>;
    }
    return <Badge variant="outline" className="text-green-500">Active</Badge>;
  };

  const filteredLinks = paymentLinks.filter(link => {
    const matchesSearch = link.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         link.link_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = filterStatus === 'all' || 
                         (filterStatus === 'active' && link.is_active && !isExpired(link) && !isMaxUsesReached(link)) ||
                         (filterStatus === 'inactive' && !link.is_active) ||
                         (filterStatus === 'expired' && (isExpired(link) || isMaxUsesReached(link)));
    
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    console.log('PaymentLinksTable: Currently loading...');
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600">Loading payment links...</p>
        </CardContent>
      </Card>
    );
  }

  console.log('PaymentLinksTable: Render state:');
  console.log('- paymentLinks length:', paymentLinks.length);
  console.log('- paymentLinks data:', paymentLinks);
  console.log('- filteredLinks length:', filteredLinks.length);
  console.log('- filteredLinks data:', filteredLinks);
  console.log('- searchTerm:', searchTerm);
  console.log('- filterStatus:', filterStatus);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <LinkIcon className="w-5 h-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-500">Total Links</p>
                <p className="text-2xl font-bold">{paymentLinks.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Eye className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-500">Total Views</p>
                <p className="text-2xl font-bold">
                  {paymentLinks.reduce((sum, link) => sum + (link.view_count || 0), 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-purple-600" />
              <div>
                <p className="text-sm text-gray-500">Conversions</p>
                <p className="text-2xl font-bold">
                  {paymentLinks.reduce((sum, link) => sum + (link.conversion_count || 0), 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-500">Total Revenue</p>
                <p className="text-2xl font-bold">
                  ${paymentLinks.reduce((sum, link) => sum + getTotalRevenue(link), 0).toFixed(2)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Links</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search payment links..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="flex items-center space-x-2">
                  <Filter className="w-4 h-4" />
                  <span>Filter: {filterStatus}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setFilterStatus('all')}>
                  All Links
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('active')}>
                  Active Only
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('inactive')}>
                  Inactive Only
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setFilterStatus('expired')}>
                  Expired/Limit Reached
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Views</TableHead>
                  <TableHead>Conversions</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLinks.length > 0 ? (
                  filteredLinks.map((link) => (
                    <TableRow key={link.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{link.title}</div>
                          <div className="text-sm text-gray-500">/{link.link_name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          ${link.amount.toFixed(2)} {link.currency}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(link)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Eye className="w-4 h-4 text-gray-400" />
                          <span>{link.view_count}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{link.conversion_count}</div>
                          <div className="text-sm text-gray-500">
                            {getConversionRate(link)}% rate
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          ${getTotalRevenue(link).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {link.created_at ? new Date(link.created_at).toLocaleDateString() : 'N/A'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openPaymentLink(link.id, link.brands?.slug || 'default')}>
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Open Link
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => copyPaymentLink(link.id, link.brands?.slug || 'default')}>
                              <Copy className="w-4 h-4 mr-2" />
                              Copy Link
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleLinkStatus(link.id, link.is_active || false)}>
                              <Eye className="w-4 h-4 mr-2" />
                              {link.is_active ? 'Deactivate' : 'Activate'}
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => deletePaymentLink(link.id)}
                              className="text-red-600"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                      {searchTerm || filterStatus !== 'all' 
                        ? 'No payment links match your search criteria'
                        : 'No payment links created yet'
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