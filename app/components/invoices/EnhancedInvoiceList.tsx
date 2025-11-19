'use client'

import React, { useState, useEffect } from 'react';
import { 
  Eye, 
  Edit, 
  Trash2, 
  Download, 
  Send, 
  MoreHorizontal, 
  Calendar,
  DollarSign,
  User,
  Mail,
  Phone,
  FileText,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Filter,
  SortAsc,
  SortDesc,
  X,
  Save
} from 'lucide-react';
import { Card, CardContent } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/app/components/ui/avatar';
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
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';
import { toast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { handleInvoicePaidPoints } from '@/lib/spenspoints-utils';

type Invoice = Database['public']['Tables']['invoices']['Row'];

interface EnhancedInvoiceListProps {
  invoices: Invoice[];
  loading: boolean;
  searchTerm: string;
  statusFilter: string;
  onRefresh: () => void;
}

const getStatusBadge = (status: string, dueDate?: string) => {
  let displayStatus = status;
  let variant: 'default' | 'secondary' | 'destructive' | 'outline' = 'default';
  let icon = null;

  if (status === 'Paid') {
    variant = 'default';
    icon = <CheckCircle size={12} className="text-emerald-600" />;
    displayStatus = 'Paid';
  } else if (status === 'Due') {
    const isOverdue = dueDate && new Date(dueDate) < new Date();
    if (isOverdue) {
      variant = 'destructive';
      icon = <AlertCircle size={12} className="text-red-600" />;
      displayStatus = 'Overdue';
    } else {
      variant = 'secondary';
      icon = <Clock size={12} className="text-amber-600" />;
      displayStatus = 'Due';
    }
  } else {
    variant = 'outline';
    icon = <Clock size={12} className="text-gray-600" />;
    displayStatus = 'Pending';
  }

  return { variant, icon, displayStatus };
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
};

const formatDateForInput = (dateString: string) => {
  return new Date(dateString).toISOString().split('T')[0];
};

export function EnhancedInvoiceList({ 
  invoices, 
  loading, 
  searchTerm, 
  statusFilter, 
  onRefresh 
}: EnhancedInvoiceListProps) {
  const { profile } = useAuth();
  const { formatAmount } = useCurrency();
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'status'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Filter and sort invoices
  const filteredInvoices = React.useMemo(() => {
    let filtered = invoices.filter(invoice => {
      const matchesSearch = 
        invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.invoice_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (invoice.invoice_number && invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()));
      
      if (!matchesSearch) return false;

      switch (statusFilter) {
        case 'paid':
          return invoice.status === 'Paid';
        case 'pending':
          return invoice.status === 'Pending' || invoice.status === 'Due';
        case 'overdue':
          if (invoice.status !== 'Due') return false;
          const dueDate = new Date(invoice.due_date || invoice.created_at || new Date());
          return dueDate < new Date();
        default:
          return true;
      }
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'amount':
          aVal = Number(a.price);
          bVal = Number(b.price);
          break;
        case 'status':
          aVal = a.status;
          bVal = b.status;
          break;
        default:
          aVal = new Date(a.created_at || 0);
          bVal = new Date(b.created_at || 0);
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [invoices, searchTerm, statusFilter, sortBy, sortOrder]);

  const handleSort = (field: 'date' | 'amount' | 'status') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const handleStatusUpdate = async (invoiceId: string, newStatus: string) => {
    try {
      // Get invoice details first
      const invoice = invoices.find(inv => inv.id === invoiceId);
      
      const { error } = await supabase
        .from('invoices')
        .update({ 
          status: newStatus as Database['public']['Enums']['invoice_status'],
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoiceId);

      if (error) throw error;

      // Award SpensPoints if invoice is marked as Paid
      if (newStatus === 'Paid' && profile?.id && profile?.brand_id && invoice?.customer_email) {
        handleInvoicePaidPoints(
          profile.id,
          profile.brand_id,
          invoice.customer_email
        ).then(results => {
          const successfulAwards = results.filter(r => r.success);
          if (successfulAwards.length > 0) {
            console.log(`✨ Earned points for invoice payment!`);
          }
        });
      }

      toast({
        title: "Status Updated",
        description: `Invoice status updated to ${newStatus}`
      });

      onRefresh();
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice status",
        variant: "destructive"
      });
    }
  };

  const handleUpdateInvoice = async (invoiceId: string, updates: Partial<Invoice>) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          ...updates,
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoiceId);

      if (error) throw error;

      toast({
        title: "Invoice Updated",
        description: "Invoice has been successfully updated"
      });

      setEditingInvoice(null);
      setSelectedInvoice(null);
      onRefresh();
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice",
        variant: "destructive"
      });
    }
  };

  const handleDelete = async (invoiceId: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;

      toast({
        title: "Invoice Deleted",
        description: "Invoice has been successfully deleted"
      });

      onRefresh();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: "Error",
        description: "Failed to delete invoice",
        variant: "destructive"
      });
    }
  };

  const handleSaveEdit = () => {
    if (!editingInvoice) return;
    handleUpdateInvoice(editingInvoice.id, editingInvoice);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedInvoice) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px';
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    }

    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [selectedInvoice]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 bg-gray-200 rounded-xl"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (filteredInvoices.length === 0) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
          <p className="text-gray-500">
            {searchTerm || statusFilter !== 'all' 
              ? 'Try adjusting your search terms or filters'
              : 'Create your first invoice to get started'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Enhanced Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">
            {filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
            <SelectTrigger className="w-[120px] rounded-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Date</SelectItem>
              <SelectItem value="amount">Amount</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSort(sortBy)}
            className="gap-2 rounded-full"
          >
            {sortOrder === 'asc' ? <SortAsc size={14} /> : <SortDesc size={14} />}
          </Button>
        </div>
      </div>

      {/* Enhanced Table */}
      <Card className="border-gray-100 rounded-2xl">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="border-gray-100">
                <TableHead className="font-semibold">Invoice</TableHead>
                <TableHead className="font-semibold">Customer</TableHead>
                <TableHead className="font-semibold">Amount</TableHead>
                <TableHead className="font-semibold">Issue Date</TableHead>
                <TableHead className="font-semibold">Due Date</TableHead>
                <TableHead className="font-semibold">Status</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInvoices.map((invoice) => {
                const statusInfo = getStatusBadge(invoice.status, invoice.due_date || undefined);
                
                return (
                  <TableRow 
                    key={invoice.id} 
                    className="hover:bg-gray-50/50 border-gray-50 group cursor-pointer"
                    onClick={() => setSelectedInvoice(invoice)}
                  >
                    <TableCell>
                      <div className="space-y-1">
                        <div className="font-medium text-blue-600">
                          {invoice.invoice_number || `INV-${invoice.id.slice(0, 6)}`}
                        </div>
                        <div className="text-sm text-gray-600 truncate max-w-[200px]">
                          {invoice.invoice_title}
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarFallback className="text-xs bg-blue-50 text-blue-600">
                            {invoice.customer_name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                          <div className="font-medium text-gray-900">
                            {invoice.customer_name}
                          </div>
                          {invoice.customer_email && (
                            <div className="text-sm text-gray-500 flex items-center gap-1">
                              <Mail size={12} />
                              {invoice.customer_email}
                            </div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="font-semibold text-gray-900">
                        {formatAmount(Number(invoice.price))}
                      </div>
                      {invoice.subtotal && (
                        <div className="text-sm text-gray-500">
                          Subtotal: {formatAmount(Number(invoice.subtotal))}
                        </div>
                      )}
                    </TableCell>
                    
                    <TableCell>
                      <div className="text-gray-900">
                        {formatDate(invoice.invoice_date || invoice.created_at || new Date().toISOString())}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <div className="text-gray-900">
                        {formatDate(invoice.due_date || invoice.created_at || new Date().toISOString())}
                      </div>
                    </TableCell>
                    
                    <TableCell>
                      <Badge variant={statusInfo.variant} className="gap-1 rounded-full">
                        {statusInfo.icon}
                        {statusInfo.displayStatus}
                      </Badge>
                    </TableCell>
                    
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"
                          >
                            <MoreHorizontal size={16} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-2xl">
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedInvoice(invoice);
                            }}
                          >
                            <Eye size={14} />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingInvoice({ ...invoice });
                              setSelectedInvoice(invoice);
                            }}
                          >
                            <Edit size={14} />
                            Edit Invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2">
                            <Send size={14} />
                            Send Invoice
                          </DropdownMenuItem>
                          <DropdownMenuItem className="gap-2">
                            <Download size={14} />
                            Download PDF
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusUpdate(invoice.id, 'Paid');
                            }}
                          >
                            <CheckCircle size={14} />
                            Mark as Paid
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            className="gap-2"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStatusUpdate(invoice.id, 'Due');
                            }}
                          >
                            <Clock size={14} />
                            Mark as Due
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            className="gap-2 text-red-600 focus:text-red-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(invoice.id);
                            }}
                          >
                            <Trash2 size={14} />
                            Delete Invoice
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

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]" 
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedInvoice(null);
              setEditingInvoice(null);
            }
          }}
        >
          <div 
            className="bg-white rounded-3xl max-w-6xl w-full max-h-[95vh] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-white bg-opacity-20 p-3 rounded-2xl">
                    <FileText size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      {selectedInvoice.invoice_number || `INV-${selectedInvoice.id.slice(0, 6)}`}
                    </h2>
                    <p className="text-blue-100">{selectedInvoice.invoice_title}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {!editingInvoice && (
                    <Button
                      onClick={() => setEditingInvoice({ ...selectedInvoice })}
                      className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full transition-colors"
                      variant="ghost"
                      size="sm"
                    >
                      <Edit size={20} />
                    </Button>
                  )}
                  <Button
                    onClick={() => {
                      setSelectedInvoice(null);
                      setEditingInvoice(null);
                    }}
                    className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full transition-colors"
                    variant="ghost"
                    size="sm"
                  >
                    <X size={20} />
                  </Button>
                </div>
              </div>
              
              {/* Status Badge */}
              <div className="mt-4">
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                  getStatusBadge(selectedInvoice.status, selectedInvoice.due_date || undefined).displayStatus === 'Paid' 
                    ? 'bg-green-100 text-green-800' 
                    : getStatusBadge(selectedInvoice.status, selectedInvoice.due_date || undefined).displayStatus === 'Overdue'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${
                    getStatusBadge(selectedInvoice.status, selectedInvoice.due_date || undefined).displayStatus === 'Paid' 
                      ? 'bg-green-500' 
                      : getStatusBadge(selectedInvoice.status, selectedInvoice.due_date || undefined).displayStatus === 'Overdue'
                      ? 'bg-red-500'
                      : 'bg-yellow-500'
                  }`}></div>
                  {getStatusBadge(selectedInvoice.status, selectedInvoice.due_date || undefined).displayStatus}
                </span>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              {/* Invoice Content */}
              <div className="p-8 space-y-8">
                {/* Invoice Header Info */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Invoice Details */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                      Invoice Details
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Invoice Number</label>
                        {editingInvoice ? (
                          <Input
                            value={editingInvoice.invoice_number || ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_number: e.target.value } : null)}
                            className="rounded-full"
                          />
                        ) : (
                          <p className="text-gray-900 font-medium">{selectedInvoice.invoice_number || `INV-${selectedInvoice.id.slice(0, 6)}`}</p>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Issue Date</label>
                        {editingInvoice ? (
                          <Input
                            type="date"
                            value={editingInvoice.invoice_date ? formatDateForInput(editingInvoice.invoice_date) : ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_date: e.target.value } : null)}
                            className="rounded-full"
                          />
                        ) : (
                          <p className="text-gray-900">{formatDate(selectedInvoice.invoice_date || selectedInvoice.created_at || new Date().toISOString())}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Due Date</label>
                        {editingInvoice ? (
                          <Input
                            type="date"
                            value={editingInvoice.due_date ? formatDateForInput(editingInvoice.due_date) : ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, due_date: e.target.value } : null)}
                            className="rounded-full"
                          />
                        ) : (
                          <p className="text-gray-900">{formatDate(selectedInvoice.due_date || selectedInvoice.created_at || new Date().toISOString())}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="bg-gray-50 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <User className="w-5 h-5 mr-2 text-blue-600" />
                      Customer Information
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Name</label>
                        {editingInvoice ? (
                          <Input
                            value={editingInvoice.customer_name || ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_name: e.target.value } : null)}
                            className="rounded-full"
                          />
                        ) : (
                          <p className="text-gray-900 font-medium">{selectedInvoice.customer_name}</p>
                        )}
                      </div>

                      {selectedInvoice.customer_email && (
                        <div>
                          <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                          {editingInvoice ? (
                            <Input
                              type="email"
                              value={editingInvoice.customer_email || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_email: e.target.value } : null)}
                              className="rounded-full"
                            />
                          ) : (
                            <p className="text-gray-700 flex items-center">
                              <Mail className="w-4 h-4 mr-2 text-gray-400" />
                              {selectedInvoice.customer_email}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedInvoice.customer_phone_number && (
                        <div>
                          <label className="block text-sm font-medium text-gray-600 mb-1">Phone</label>
                          {editingInvoice ? (
                            <Input
                              type="tel"
                              value={editingInvoice.customer_phone_number || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_phone_number: e.target.value } : null)}
                              className="rounded-full"
                            />
                          ) : (
                            <p className="text-gray-700 flex items-center">
                              <Phone className="w-4 h-4 mr-2 text-gray-400" />
                              {selectedInvoice.customer_phone_number}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Amount Summary */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <DollarSign className="w-5 h-5 mr-2 text-blue-600" />
                      Amount Details
                    </h3>
                    <div className="space-y-3">
                      {selectedInvoice.subtotal && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Subtotal:</span>
                          <span className="text-gray-900">{formatAmount(Number(selectedInvoice.subtotal))}</span>
                        </div>
                      )}
                      {selectedInvoice.tax_amount && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Tax:</span>
                          <span className="text-gray-900">{formatAmount(Number(selectedInvoice.tax_amount))}</span>
                        </div>
                      )}
                      <div className="border-t border-blue-200 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold text-gray-900">Total:</span>
                          {editingInvoice ? (
                            <Input
                              type="number"
                              step="0.01"
                              value={editingInvoice.price || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, price: parseFloat(e.target.value) || 0 } : null)}
                              className="w-32 text-right font-bold text-lg rounded-full"
                            />
                          ) : (
                            <span className="text-2xl font-bold text-blue-600">{formatAmount(Number(selectedInvoice.price))}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status Update Section */}
                {editingInvoice && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Update Invoice</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Invoice Title</label>
                        <Input
                          value={editingInvoice.invoice_title || ''}
                          onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_title: e.target.value } : null)}
                          placeholder="Enter invoice title..."
                          className="rounded-full"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                        <Select
                          value={editingInvoice.status}
                          onValueChange={(value) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, status: value as Database['public']['Enums']['invoice_status'] } : null)}
                        >
                          <SelectTrigger className="rounded-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Pending">Pending</SelectItem>
                            <SelectItem value="Due">Due</SelectItem>
                            <SelectItem value="Paid">Paid</SelectItem>
                            <SelectItem value="Cancelled">Cancelled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="bg-gray-50 px-8 py-6 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <Button
                  onClick={() => handleDelete(selectedInvoice.id)}
                  variant="outline"
                  className="text-red-600 hover:bg-red-50 border-red-200 rounded-full"
                >
                  <Trash2 size={16} className="mr-2" />
                  Delete Invoice
                </Button>
                
                <div className="flex space-x-3">
                  {editingInvoice ? (
                    <>
                      <Button
                        onClick={() => setEditingInvoice(null)}
                        variant="outline"
                        className="rounded-full"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleSaveEdit}
                        className="bg-blue-600 hover:bg-blue-700 rounded-full"
                      >
                        <Save size={16} className="mr-2" />
                        Save Changes
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button variant="outline" className="rounded-full">
                        <Download size={16} className="mr-2" />
                        Download PDF
                      </Button>
                      <Button className="bg-blue-600 hover:bg-blue-700 rounded-full">
                        <Send size={16} className="mr-2" />
                        Send Invoice
                      </Button>
                      <Button
                        onClick={() => {
                          setSelectedInvoice(null);
                          setEditingInvoice(null);
                        }}
                        variant="outline"
                        className="rounded-full"
                      >
                        Close
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 