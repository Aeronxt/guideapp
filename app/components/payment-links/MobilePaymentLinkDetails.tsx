'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Edit2, 
  Trash2, 
  Check, 
  DollarSign,
  FileText,
  Copy,
  CheckCircle,
  ExternalLink,
  Calendar,
  User,
  Mail,
  CreditCard
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/app/components/ui/alert-dialog';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

interface MobilePaymentLinkDetailsProps {
  paymentLink: any;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: () => void;
}

export function MobilePaymentLinkDetails({ paymentLink, isOpen, onClose, onUpdate }: MobilePaymentLinkDetailsProps) {
  const { formatAmount } = useCurrency();
  const { brand } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedLink, setEditedLink] = useState(paymentLink);
  const [copied, setCopied] = useState(false);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'active': 'bg-green-100 text-green-800 border-green-200',
      'inactive': 'bg-gray-100 text-gray-800 border-gray-200',
      'expired': 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getPaymentLink = () => {
    const baseUrl = window.location.origin;
    const brandSlug = brand?.slug || 'brand';
    return `${baseUrl}/pay/${paymentLink.payment_link_token}`;
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('payment_links')
        .update({ 
          ...editedLink,
          updated_at: new Date().toISOString() 
        })
        .eq('id', paymentLink.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Payment link updated successfully"
      });

      setIsEditing(false);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error updating payment link:', error);
      toast({
        title: "Error",
        description: "Failed to update payment link",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      const { error } = await supabase
        .from('payment_links')
        .delete()
        .eq('id', paymentLink.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Payment link deleted successfully"
      });

      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error deleting payment link:', error);
      toast({
        title: "Error",
        description: "Failed to delete payment link",
        variant: "destructive"
      });
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      const { error } = await supabase
        .from('payment_links')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString() 
        })
        .eq('id', paymentLink.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Payment link status updated to ${newStatus}`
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

  const copyPaymentLink = () => {
    navigator.clipboard.writeText(getPaymentLink());
    setCopied(true);
    toast({
      title: "Copied!",
      description: "Payment link copied to clipboard"
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const openPaymentLink = () => {
    window.open(getPaymentLink(), '_blank');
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
              <h1 className="text-lg font-bold text-gray-900">Payment Link</h1>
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
            
            {/* Link Preview & Status */}
            <motion.div
              className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-3xl p-6 shadow-sm border border-emerald-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.1 }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-600" />
                  <p className="text-sm text-emerald-700 font-medium">Payment Link</p>
                </div>
                {isEditing ? (
                  <Select 
                    value={editedLink.status || 'active'}
                    onValueChange={(value) => setEditedLink({ ...editedLink, status: value })}
                  >
                    <SelectTrigger className="w-32 h-10 rounded-full border-emerald-200">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-[99999]">
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                ) : (
                  <Badge className={`${getStatusColor(paymentLink.status)} border px-3 py-1`}>
                    {paymentLink.status || 'active'}
                  </Badge>
                )}
              </div>
              
              <div className="bg-white/80 backdrop-blur rounded-2xl p-4 mb-3">
                <p className="text-xs text-gray-500 mb-2">Link URL</p>
                <p className="text-sm font-mono text-gray-700 break-all">
                  {getPaymentLink()}
                </p>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 rounded-full bg-white/80 border-emerald-200 hover:bg-white"
                  onClick={copyPaymentLink}
                >
                  {copied ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                      <span className="text-green-600">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Link
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 rounded-full bg-white/80 border-emerald-200 hover:bg-white"
                  onClick={openPaymentLink}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open
                </Button>
              </div>
            </motion.div>

            {/* Title & Description */}
            <motion.div
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.2 }}
            >
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Title</p>
                  {isEditing ? (
                    <Input 
                      value={editedLink.title || ''}
                      onChange={(e) => setEditedLink({ ...editedLink, title: e.target.value })}
                      className="rounded-2xl"
                    />
                  ) : (
                    <p className="font-semibold text-gray-900 text-lg">{paymentLink.title || 'Untitled'}</p>
                  )}
                </div>

                {(paymentLink.description || isEditing) && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Description</p>
                    {isEditing ? (
                      <Input 
                        value={editedLink.description || ''}
                        onChange={(e) => setEditedLink({ ...editedLink, description: e.target.value })}
                        className="rounded-2xl"
                      />
                    ) : (
                      <p className="text-gray-700">{paymentLink.description}</p>
                    )}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Amount & Details */}
            <motion.div
              className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...swiftTransition, delay: 0.3 }}
            >
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Payment Details</h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-gray-100">
                  <p className="text-gray-600">Amount</p>
                  {isEditing ? (
                    <Input 
                      type="number"
                      value={editedLink.amount || 0}
                      onChange={(e) => setEditedLink({ ...editedLink, amount: parseFloat(e.target.value) })}
                      className="w-32 text-right rounded-2xl"
                    />
                  ) : (
                    <p className="text-2xl font-bold text-gray-900">
                      {formatAmount(Number(paymentLink.amount || 0))}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">Created</p>
                  <p className="text-sm font-medium text-gray-900">
                    {paymentLink.created_at ? new Date(paymentLink.created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>

                {paymentLink.expires_at && (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500">Expires</p>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(paymentLink.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                )}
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
                <div className="grid grid-cols-3 gap-3">
                  {['active', 'inactive', 'expired'].map((status) => (
                    <Button
                      key={status}
                      variant={paymentLink.status === status ? "default" : "outline"}
                      className="rounded-full capitalize"
                      onClick={() => handleStatusUpdate(status)}
                      disabled={paymentLink.status === status}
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
                    Delete Payment Link
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="rounded-3xl z-[99999]">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Payment Link</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete this payment link? This action cannot be undone.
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
                    setEditedLink(paymentLink);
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

