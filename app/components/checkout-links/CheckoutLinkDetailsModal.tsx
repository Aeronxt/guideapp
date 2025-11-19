'use client'

import React, { useState } from 'react';
import { X, Copy, Check, Edit2, Save, ExternalLink } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { motion, AnimatePresence } from 'framer-motion';

interface Product {
  id: string;
  name: string;
  sku: string;
  price: number | null;
  selling_price: number | null;
  image_url: string | null;
}

interface CheckoutLink {
  id: string;
  product_id: string | null;
  brand_id: string | null;
  order_sku: string;
  name: string;
  phone: string | null;
  email: string | null;
  payment_methods: any;
  shipping_options: any;
  checkout_url: string | null;
  currency: string | null;
  created_at: string | null;
  updated_at: string | null;
  product?: Product;
}

interface CheckoutLinkDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  checkoutLink: CheckoutLink | null;
  onUpdate?: () => void;
}

export function CheckoutLinkDetailsModal({
  isOpen,
  onClose,
  checkoutLink,
  onUpdate,
}: CheckoutLinkDetailsModalProps) {
  const { brand } = useAuth();
  const { formatAmount } = useCurrency();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [formData, setFormData] = useState({
    name: checkoutLink?.name || '',
    phone: checkoutLink?.phone || '',
    email: checkoutLink?.email || '',
  });

  React.useEffect(() => {
    if (checkoutLink) {
      setFormData({
        name: checkoutLink.name || '',
        phone: checkoutLink.phone || '',
        email: checkoutLink.email || '',
      });
    }
  }, [checkoutLink]);

  if (!isOpen || !checkoutLink) return null;

  const getCheckoutUrl = () => {
    // Use the saved checkout_url from database if available
    if (checkoutLink.checkout_url) {
      return checkoutLink.checkout_url;
    }
    // Fallback: Generate URL with correct format
    return `https://spenspay.spensit.com/checkout/${checkoutLink.brand_id}/${checkoutLink.product_id}`;
  };

  const copyToClipboard = async () => {
    const url = getCheckoutUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      toast({
        title: 'Copied!',
        description: 'Checkout link copied to clipboard',
      });
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive',
      });
    }
  };

  const handleSave = async () => {
    if (!checkoutLink) return;

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('checkoutlink')
        .update({
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          updated_at: new Date().toISOString(),
        })
        .eq('id', checkoutLink.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Checkout link updated successfully',
      });

      setIsEditing(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error('Error updating checkout link:', error);
      toast({
        title: 'Error',
        description: 'Failed to update checkout link',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const openLink = () => {
    window.open(getCheckoutUrl(), '_blank');
  };

  const getPrice = () => {
    if (checkoutLink.product) {
      return checkoutLink.product.selling_price || checkoutLink.product.price || 0;
    }
    return 0;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Checkout Link Details</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Created {checkoutLink.created_at ? new Date(checkoutLink.created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
              {/* Product Information */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Product Information</h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  {checkoutLink.product ? (
                    <div className="flex items-center gap-4">
                      {checkoutLink.product.image_url && (
                        <img
                          src={checkoutLink.product.image_url}
                          alt={checkoutLink.product.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900 text-lg">
                          {checkoutLink.product.name}
                        </p>
                        <p className="text-sm text-gray-600 mt-1">
                          SKU: {checkoutLink.product.sku}
                        </p>
                        <p className="text-sm text-gray-600">
                          Product ID: {checkoutLink.product_id?.slice(0, 8)}...
                        </p>
                        <p className="text-xl font-bold text-gray-900 mt-2">
                          {formatAmount(getPrice())}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500">Product not found</p>
                  )}
                </div>
              </div>

              {/* Customer Information */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Customer Information</h3>
                  {!isEditing ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2"
                    >
                      <Edit2 size={14} />
                      <span>Edit</span>
                    </Button>
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setIsEditing(false);
                          setFormData({
                            name: checkoutLink.name || '',
                            phone: checkoutLink.phone || '',
                            email: checkoutLink.email || '',
                          });
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex items-center gap-2"
                      >
                        <Save size={14} />
                        <span>{isSaving ? 'Saving...' : 'Save'}</span>
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Customer Name
                    </label>
                    {isEditing ? (
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter customer name"
                      />
                    ) : (
                      <p className="text-gray-900">{checkoutLink.name || '-'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    {isEditing ? (
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="Enter phone number"
                      />
                    ) : (
                      <p className="text-gray-900">{checkoutLink.phone || '-'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    {isEditing ? (
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Enter email address"
                      />
                    ) : (
                      <p className="text-gray-900">{checkoutLink.email || '-'}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Checkout Link */}
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Checkout Link</h3>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <code className="flex-1 text-sm text-gray-700 bg-white px-3 py-2 rounded-lg border border-gray-200 overflow-x-auto">
                      {getCheckoutUrl()}
                    </code>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={copyToClipboard}
                      className="flex-1 flex items-center justify-center gap-2"
                    >
                      {copiedUrl ? (
                        <>
                          <Check size={16} className="text-green-600" />
                          <span className="text-green-600">Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={16} />
                          <span>Copy Link</span>
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={openLink}
                      className="flex-1 flex items-center justify-center gap-2"
                    >
                      <ExternalLink size={16} />
                      <span>Open Link</span>
                    </Button>
                  </div>
                </div>
              </div>

              {/* Additional Details */}
              {checkoutLink.shipping_options && Array.isArray(checkoutLink.shipping_options) && checkoutLink.shipping_options.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Shipping Options</h3>
                  <div className="space-y-2">
                    {checkoutLink.shipping_options.map((option: any, index: number) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <span className="text-gray-900">{option.city}</span>
                        <span className="font-semibold text-gray-900">
                          {formatAmount(option.cost)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex justify-end gap-3">
                <Button variant="outline" onClick={onClose}>
                  Close
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

