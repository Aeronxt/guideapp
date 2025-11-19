'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Edit2, 
  Trash2, 
  Check, 
  Calendar,
  User,
  Mail,
  Phone,
  MapPin,
  DollarSign,
  FileText,
  Download,
  Send,
  Copy,
  CheckCircle
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/app/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useCurrency } from '@/contexts/CurrencyContext';

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

interface MobileInvoiceDetailsProps {
  invoice: any;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export function MobileInvoiceDetails({ invoice, isOpen, onClose, onUpdate }: MobileInvoiceDetailsProps) {
  const { formatAmount } = useCurrency();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedInvoice, setEditedInvoice] = useState(invoice);
  const [copied, setCopied] = useState(false);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'Paid': 'bg-green-100 text-green-800 border-green-200',
      'Pending': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'Due': 'bg-orange-100 text-orange-800 border-orange-200',
      'Cancelled': 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          ...editedInvoice,
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoice.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Invoice updated successfully"
      });

      setIsEditing(false);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to update invoice",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoice.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Invoice deleted successfully"
      });

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      toast({
        title: "Error",
        description: "Failed to delete invoice",
        variant: "destructive"
      });
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      const { error } = await supabase
        .from('invoices')
        .update({ 
          status: newStatus as 'Pending' | 'Due' | 'Paid' | 'Cancelled',
          updated_at: new Date().toISOString() 
        })
        .eq('id', invoice.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Invoice status updated to ${newStatus}`
      });

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating status:', error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    }
  };

  const copyInvoiceNumber = () => {
    navigator.clipboard.writeText(invoice.invoice_number || '');
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Invoice number copied to clipboard"
    });
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={swiftTransition}
          className="fixed inset-0 bg-white z-[9999] flex flex-col"
          style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
        >
          {/* Header */}
          <div className="px-4 pt-6 pb-4 border-b border-gray-200">
            <div className="flex justify-center mb-3">
              <div className="w-10 h-1 bg-gray-300 rounded-full" />
            </div>
            <div className="flex items-center justify-between">
              <motion.button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-gray-100"
                whileTap={{ scale: 0.95 }}
              >
                <X className="w-6 h-6 text-gray-900" />
              </motion.button>
              <h1 className="text-lg font-bold text-gray-900">Invoice Details</h1>
              <motion.button
                onClick={() => setIsEditing(!isEditing)}
                className="p-2 rounded-full hover:bg-gray-100"
                whileTap={{ scale: 0.95 }}
              >
                <Edit2 className="w-5 h-5 text-gray-900" />
              </motion.button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
            
            {/* Invoice Number & Status */}
            <motion.div
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.1 }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <p className="text-sm text-gray-500">Invoice Number</p>
                </div>
                <button onClick={copyInvoiceNumber} className="p-1">
                  {copied ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>
              <p className="text-xl font-bold text-gray-900 mb-4">
                {invoice.invoice_number || `INV-${invoice.id?.slice(0, 8)}`}
              </p>
              
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Status</p>
                {isEditing ? (
                  <Select 
                    value={editedInvoice.status || 'Pending'}
                    onValueChange={(value) => setEditedInvoice({ ...editedInvoice, status: value })}
                  >
                    <SelectTrigger className="w-32 h-10 rounded-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Due">Due</SelectItem>
                      <SelectItem value="Cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge className={`${getStatusColor(invoice.status)} border px-3 py-1`}>
                    {invoice.status || 'Pending'}
                  </Badge>
                )}
              </div>
            </motion.div>

            {/* Customer Info */}
            <motion.div
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <User className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Customer</h3>
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Name</p>
                  {isEditing ? (
                    <Input 
                      value={editedInvoice.customer_name || ''}
                      onChange={(e) => setEditedInvoice({ ...editedInvoice, customer_name: e.target.value })}
                      className="rounded-2xl"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">{invoice.customer_name || 'N/A'}</p>
                  )}
                </div>

                {invoice.customer_email && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Email</p>
                    {isEditing ? (
                      <Input 
                        value={editedInvoice.customer_email || ''}
                        onChange={(e) => setEditedInvoice({ ...editedInvoice, customer_email: e.target.value })}
                        className="rounded-2xl"
                      />
                    ) : (
                      <p className="font-medium text-gray-900">{invoice.customer_email}</p>
                    )}
                  </div>
                )}

                {invoice.customer_phone && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Phone</p>
                    {isEditing ? (
                      <Input 
                        value={editedInvoice.customer_phone || ''}
                        onChange={(e) => setEditedInvoice({ ...editedInvoice, customer_phone: e.target.value })}
                        className="rounded-2xl"
                      />
                    ) : (
                      <p className="font-medium text-gray-900">{invoice.customer_phone}</p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Amount & Dates */}
            <motion.div
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Details</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <p className="text-gray-600">Amount</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatAmount(Number(invoice.price || 0))}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Invoice Date</p>
                  <p className="text-sm font-medium text-gray-900">
                    {invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString() : 'N/A'}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Due Date</p>
                  <p className="text-sm font-medium text-gray-900">
                    {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Quick Status Update */}
            {!isEditing && (
              <motion.div
                className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...swiftTransition, delay: 0.4 }}
              >
                <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-3">
                  {['Paid', 'Pending', 'Due', 'Cancelled'].map((status) => (
                    <Button
                      key={status}
                      variant={invoice.status === status ? "default" : "outline"}
                      className="rounded-full"
                      onClick={() => handleStatusUpdate(status)}
                      disabled={invoice.status === status}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Delete Button */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.5 }}
            >
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button 
                    variant="destructive" 
                    className="w-full h-12 rounded-full"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Invoice
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl z-[99999]">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Invoice</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this invoice? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                    <AlertDialogAction 
                      className="rounded-full bg-red-600 hover:bg-red-700"
                      onClick={handleDelete}
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </motion.div>

            <div className="h-6" />
          </div>

          {/* Bottom Actions */}
          {isEditing && (
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1 h-12 rounded-full"
                  onClick={() => {
                    setIsEditing(false);
                    setEditedInvoice(invoice);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 h-12 rounded-full bg-blue-600 hover:bg-blue-700"
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

