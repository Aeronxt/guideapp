'use client'

import React, { useState, useEffect } from 'react';
import { Eye, Edit, Trash2, Download, Send, Calendar, DollarSign, User, Mail, Phone, FileText, Clock, Search, MoreHorizontal, Save, X } from 'lucide-react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';
import { handleInvoicePaidPoints } from '@/lib/spenspoints-utils';

type Invoice = Database['public']['Tables']['invoices']['Row'];

interface InvoiceListProps {
  refresh: boolean;
  onRefreshComplete: () => void;
}

export function InvoiceList({ refresh, onRefreshComplete }: InvoiceListProps) {
  const { profile } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Analytics data
  const totalInvoices = invoices.length;
  const totalRevenue = invoices.reduce((sum, invoice) => sum + Number(invoice.price), 0);
  const paidInvoices = invoices.filter(invoice => invoice.status === 'Paid');
  const unpaidInvoices = invoices.filter(invoice => invoice.status === 'Due' || invoice.status === 'Pending');
  const overdueInvoices = invoices.filter(invoice => {
    if (invoice.status !== 'Due') return false;
    const dueDate = new Date(invoice.due_date || invoice.created_at || new Date());
    return dueDate < new Date();
  });
  const pendingInvoices = invoices.filter(invoice => invoice.status === 'Pending');

  const fetchInvoices = async () => {
    if (!profile?.brand_id) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInvoices(data || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast({
        title: "Error",
        description: "Failed to fetch invoices",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
      onRefreshComplete();
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [profile?.brand_id, refresh]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Paid':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'Unpaid':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'Overdue':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDisplayStatus = (invoice: Invoice) => {
    if (invoice.status === 'Paid') return 'Paid';
    if (invoice.status === 'Due') {
      const dueDate = new Date(invoice.due_date || invoice.created_at || new Date());
      if (dueDate < new Date()) return 'Overdue';
      return 'Unpaid';
    }
    if (invoice.status === 'Pending') return 'Unpaid';
    return invoice.status;
  };

  const updateInvoiceStatus = async (invoiceId: string, newStatus: string) => {
    try {
      // Get the invoice details first
      const invoice = invoices.find(inv => inv.id === invoiceId);
      
      const { error } = await supabase
        .from('invoices')
        .update({ 
          status: newStatus as Database['public']['Enums']['invoice_status'], 
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoiceId);

      if (error) throw error;

      setInvoices((prev: Invoice[]) => prev.map(invoice => 
        invoice.id === invoiceId 
          ? { ...invoice, status: newStatus as Database['public']['Enums']['invoice_status'], updated_at: new Date().toISOString() }
          : invoice
      ));

      // Award SpensPoints if invoice is marked as Paid
      if (newStatus === 'Paid' && profile?.id && profile?.brand_id && invoice?.customer_email) {
        handleInvoicePaidPoints(
          profile.id,
          profile.brand_id,
          invoice.customer_email
        ).then(results => {
          const successfulAwards = results.filter(r => r.success);
          if (successfulAwards.length > 0) {
            const totalPoints = successfulAwards.reduce((sum, r: any) => sum + (r.newTotalPoints || 0), 0);
            console.log(`✨ Earned points for invoice payment!`);
          }
        });
      }

      toast({
        title: "Status Updated",
        description: `Invoice status updated to ${newStatus}`
      });
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice status",
        variant: "destructive"
      });
    }
  };

  const updateInvoiceDetails = async (invoiceId: string, updates: Partial<Invoice>) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          ...updates,
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoiceId);

      if (error) throw error;

      setInvoices((prev: Invoice[]) => prev.map(invoice => 
        invoice.id === invoiceId 
          ? { ...invoice, ...updates, updated_at: new Date().toISOString() }
          : invoice
      ));

      setSelectedInvoice((prev: Invoice | null) => prev ? { ...prev, ...updates } : null);
      setEditingInvoice(null);

      toast({
        title: "Invoice Updated",
        description: "Invoice details have been successfully updated"
      });
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice details",
        variant: "destructive"
      });
    }
  };

  const handleSaveEdit = () => {
    if (!editingInvoice) return;
    updateInvoiceDetails(editingInvoice.id, editingInvoice);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (selectedInvoice) {
      document.body.style.overflow = 'hidden';
      document.body.style.paddingRight = '0px'; // Prevent layout shift
    } else {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    }

    // Cleanup function
    return () => {
      document.body.style.overflow = 'unset';
      document.body.style.paddingRight = '0px';
    };
  }, [selectedInvoice]);

  const deleteInvoice = async (invoiceId: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;

    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId);

      if (error) throw error;

      setInvoices((prev: Invoice[]) => prev.filter(invoice => invoice.id !== invoiceId));
      setSelectedInvoice(null);
      toast({
        title: "Invoice Deleted",
        description: "Invoice has been successfully deleted"
      });
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: "Error",
        description: "Failed to delete invoice",
        variant: "destructive"
      });
    }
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

  // Filter invoices based on active filter and search term
  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         invoice.invoice_title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (invoice.invoice_number && invoice.invoice_number.toLowerCase().includes(searchTerm.toLowerCase()));
    
    if (!matchesSearch) return false;

    switch (activeFilter) {
      case 'Paid':
        return invoice.status === 'Paid';
      case 'Unpaid':
        return invoice.status === 'Due' || invoice.status === 'Pending';
      case 'Overdue':
        if (invoice.status !== 'Due') return false;
        const dueDate = new Date(invoice.due_date || invoice.created_at || new Date());
        return dueDate < new Date();
      default:
        return true;
    }
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-200">
          <div className="text-gray-500 text-sm mb-1">Total Invoices</div>
          <div className="text-3xl font-bold text-gray-900">{totalInvoices}</div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200">
          <div className="text-gray-500 text-sm mb-1">Total Revenue</div>
          <div className="text-3xl font-bold text-gray-900">${totalRevenue.toLocaleString()}</div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200">
          <div className="text-gray-500 text-sm mb-1">Paid Invoices</div>
          <div className="text-3xl font-bold text-gray-900">{paidInvoices.length}</div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-200">
          <div className="text-gray-500 text-sm mb-1">Pending</div>
          <div className="text-3xl font-bold text-gray-900">{pendingInvoices.length}</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-2xl border border-gray-200">
        <div className="p-6">
          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            {[
              { label: 'All', count: totalInvoices },
              { label: 'Paid', count: paidInvoices.length },
              { label: 'Unpaid', count: unpaidInvoices.length },
              { label: 'Overdue', count: overdueInvoices.length }
            ].map((filter) => (
              <button
                key={filter.label}
                onClick={() => setActiveFilter(filter.label)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                  activeFilter === filter.label
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span>{filter.label}</span>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  activeFilter === filter.label ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  {filter.count}
                </span>
              </button>
            ))}
            
            {/* Search */}
            <div className="ml-auto relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Table */}
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No invoices found</h3>
              <p className="text-gray-500">
                {searchTerm ? 'Try adjusting your search terms' : 'Create your first invoice to get started'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Invoice number</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Invoice receiver</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Amount</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Issue date</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Due date</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">Status</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-4 px-4">
                        <div className="text-blue-600 font-medium">
                          {invoice.invoice_number || `INV-${invoice.id.slice(0, 6)}`}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-blue-600 font-medium">
                          {invoice.customer_name}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-gray-900 font-medium">
                          ${Number(invoice.price).toLocaleString()}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-gray-900">
                          {formatDate(invoice.invoice_date || invoice.created_at || new Date().toISOString())}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-gray-900">
                          {formatDate(invoice.due_date || invoice.created_at || new Date().toISOString())}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(getDisplayStatus(invoice))}`}>
                          {getDisplayStatus(invoice)}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => setSelectedInvoice(invoice)}
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <MoreHorizontal size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[9999]" 
          style={{ 
            zIndex: 9999,
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          onClick={(e) => {
            // Close modal when clicking the backdrop
            if (e.target === e.currentTarget) {
              setSelectedInvoice(null);
              setEditingInvoice(null);
            }
          }}
        >
          <div 
            className="bg-white rounded-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden shadow-2xl"
            style={{ position: 'relative', zIndex: 10000 }}
            onClick={(e) => e.stopPropagation()} // Prevent backdrop click when clicking modal content
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="bg-white bg-opacity-20 p-3 rounded-xl">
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
                    <button
                      onClick={() => setEditingInvoice({ ...selectedInvoice })}
                      className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-colors"
                      title="Edit Invoice"
                    >
                      <Edit size={20} />
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedInvoice(null);
                      setEditingInvoice(null);
                    }}
                    className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              
              {/* Status Badge */}
              <div className="mt-4">
                <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
                  getDisplayStatus(selectedInvoice) === 'Paid' 
                    ? 'bg-green-100 text-green-800' 
                    : getDisplayStatus(selectedInvoice) === 'Overdue'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  <div className={`w-2 h-2 rounded-full mr-2 ${
                    getDisplayStatus(selectedInvoice) === 'Paid' 
                      ? 'bg-green-500' 
                      : getDisplayStatus(selectedInvoice) === 'Overdue'
                      ? 'bg-red-500'
                      : 'bg-yellow-500'
                  }`}></div>
                  {getDisplayStatus(selectedInvoice)}
                </span>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[calc(95vh-200px)]">
              {/* Invoice Content */}
              <div className="p-8 space-y-8">
                {/* Invoice Header Info */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Invoice Details */}
                  <div className="bg-gray-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                      Invoice Details
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Invoice Number</label>
                        {editingInvoice ? (
                          <input
                            type="text"
                            value={editingInvoice.invoice_number || ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_number: e.target.value } : null)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        ) : (
                          <p className="text-gray-900 font-medium">{selectedInvoice.invoice_number || `INV-${selectedInvoice.id.slice(0, 6)}`}</p>
                        )}
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Issue Date</label>
                        {editingInvoice ? (
                          <input
                            type="date"
                            value={editingInvoice.invoice_date ? formatDateForInput(editingInvoice.invoice_date) : ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_date: e.target.value } : null)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        ) : (
                          <p className="text-gray-900">{formatDate(selectedInvoice.invoice_date || selectedInvoice.created_at || new Date().toISOString())}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Due Date</label>
                        {editingInvoice ? (
                          <input
                            type="date"
                            value={editingInvoice.due_date ? formatDateForInput(editingInvoice.due_date) : ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, due_date: e.target.value } : null)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        ) : (
                          <p className="text-gray-900">{formatDate(selectedInvoice.due_date || selectedInvoice.created_at || new Date().toISOString())}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Customer Information */}
                  <div className="bg-gray-50 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <User className="w-5 h-5 mr-2 text-blue-600" />
                      Customer Information
                    </h3>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Name</label>
                        {editingInvoice ? (
                          <input
                            type="text"
                            value={editingInvoice.customer_name || ''}
                            onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_name: e.target.value } : null)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          />
                        ) : (
                          <p className="text-gray-900 font-medium">{selectedInvoice.customer_name}</p>
                        )}
                      </div>

                      {selectedInvoice.customer_email && (
                        <div>
                          <label className="block text-sm font-medium text-gray-600 mb-1">Email</label>
                          {editingInvoice ? (
                            <input
                              type="email"
                              value={editingInvoice.customer_email || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_email: e.target.value } : null)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                            <input
                              type="tel"
                              value={editingInvoice.customer_phone_number || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, customer_phone_number: e.target.value } : null)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-100">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                      <DollarSign className="w-5 h-5 mr-2 text-blue-600" />
                      Amount Details
                    </h3>
                    <div className="space-y-3">
                      {selectedInvoice.subtotal && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Subtotal:</span>
                          <span className="text-gray-900">${Number(selectedInvoice.subtotal).toFixed(2)}</span>
                        </div>
                      )}
                      {selectedInvoice.tax_amount && (
                        <div className="flex justify-between">
                          <span className="text-gray-600">Tax:</span>
                          <span className="text-gray-900">${Number(selectedInvoice.tax_amount).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="border-t border-blue-200 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-semibold text-gray-900">Total:</span>
                          {editingInvoice ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editingInvoice.price || ''}
                              onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, price: parseFloat(e.target.value) || 0 } : null)}
                              className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right font-bold text-lg"
                            />
                          ) : (
                            <span className="text-2xl font-bold text-blue-600">${Number(selectedInvoice.price).toFixed(2)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Description */}
                {(selectedInvoice.description || editingInvoice) && (
                  <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Description</h3>
                    {editingInvoice ? (
                      <textarea
                        value={editingInvoice.description || ''}
                        onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, description: e.target.value } : null)}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter invoice description..."
                      />
                    ) : (
                      selectedInvoice.description ? (
                        <p className="text-gray-700 leading-relaxed">{selectedInvoice.description}</p>
                      ) : (
                        <p className="text-gray-500 italic">No description provided</p>
                      )
                    )}
                  </div>
                )}

                {/* Items Table */}
                {selectedInvoice.items && Array.isArray(selectedInvoice.items) && selectedInvoice.items.length > 0 && (
                  <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900">Invoice Items</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quantity</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rate</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tax</th>
                            <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {(selectedInvoice.items as any[]).map((item: any, index: number) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-6 py-4 text-sm text-gray-900">{item.description}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">{item.quantity}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">${Number(item.rate || 0).toFixed(2)}</td>
                              <td className="px-6 py-4 text-sm text-gray-600">${Number(item.tax || 0).toFixed(2)}</td>
                              <td className="px-6 py-4 text-sm font-medium text-gray-900 text-right">${Number(item.amount || 0).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Status Update Section */}
                {editingInvoice && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Update Status</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Invoice Title</label>
                        <input
                          type="text"
                          value={editingInvoice.invoice_title || ''}
                          onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, invoice_title: e.target.value } : null)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="Enter invoice title..."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-600 mb-1">Status</label>
                        <select
                          value={editingInvoice.status}
                          onChange={(e) => setEditingInvoice((prev: Invoice | null) => prev ? { ...prev, status: e.target.value as Database['public']['Enums']['invoice_status'] } : null)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Due">Due</option>
                          <option value="Paid">Paid</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="bg-gray-50 px-8 py-6 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => deleteInvoice(selectedInvoice.id)}
                  className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Trash2 size={16} />
                  <span>Delete Invoice</span>
                </button>
                
                <div className="flex space-x-3">
                  {editingInvoice ? (
                    <>
                      <button
                        onClick={() => setEditingInvoice(null)}
                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-white transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSaveEdit}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                      >
                        <Save size={16} />
                        <span>Save Changes</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-white transition-colors flex items-center space-x-2">
                        <Download size={16} />
                        <span>Download PDF</span>
                      </button>
                      <button className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
                        <Send size={16} />
                        <span>Send Invoice</span>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedInvoice(null);
                          setEditingInvoice(null);
                        }}
                        className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-white transition-colors"
                      >
                        Close
                      </button>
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