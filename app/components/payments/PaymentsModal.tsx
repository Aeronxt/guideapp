'use client'

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X, FileText, Link2, Lock, Search, ShoppingBag, Home } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Dialog, DialogContent } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { MobilePaymentLinkModal } from '@/app/components/payment-links/MobilePaymentLinkModal';
import { MobileCreateCheckoutLinkModal } from '@/app/components/checkout-links/MobileCreateCheckoutLinkModal';
import { MobileInvoiceForm } from '@/app/components/invoices/MobileInvoiceForm';
import { motion, AnimatePresence } from 'framer-motion';

interface Customer {
  id: string;
  customer_name: string | null;
  email_address: string | null;
  phone_number: string | null;
}

interface PaymentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNestedModalOpen?: (open: boolean) => void;
}

export const PaymentsModal: React.FC<PaymentsModalProps> = ({ isOpen, onClose, onNestedModalOpen }) => {
  const router = useRouter();
  const { brand } = useAuth();
  const { t } = useLanguage();
  const { theme, getThemeVideoPath } = useTheme();
  const [customers, setCustomers] = useState<Customer[]>([]);
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [showPaymentLinkModal, setShowPaymentLinkModal] = useState(false);
  const [showCheckoutLinkModal, setShowCheckoutLinkModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => {
    if (isOpen && brand?.id) {
      fetchCustomers();
    }
  }, [isOpen, brand?.id]);

  // Hide bottom nav when this modal is open
  useEffect(() => {
    if (isOpen) {
      onNestedModalOpen?.(true);
    } else {
      onNestedModalOpen?.(false);
    }
    // Cleanup: restore bottom nav when modal closes
    return () => {
      onNestedModalOpen?.(false);
    };
  }, [isOpen, onNestedModalOpen]);

  const fetchCustomers = async () => {
    if (!brand?.id) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('clientcustomers')
        .select('id, customer_name, email_address, phone_number')
        .eq('brand_id', brand.id)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        console.error('Error fetching customers:', error);
      } else {
        setCustomers(data || []);
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.customer_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.email_address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    customer.phone_number?.includes(searchTerm)
  );

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowActionDialog(true);
  };

  const handleSendInvoice = () => {
    setShowActionDialog(false);
    onClose();
    router.push('/invoicing');
  };

  const handleSendPaymentLink = () => {
    setShowActionDialog(false);
    onClose();
    // Navigate to create payment link page - you may need to adjust this route
    router.push('/billing'); // or wherever your payment link creation page is
  };

  const getInitials = (name: string | null) => {
    if (!name) return '?';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getRandomColor = (name: string | null) => {
    const colors = [
      'bg-blue-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-indigo-500',
    ];
    if (!name) return colors[0];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  if (!isOpen && !showPaymentLinkModal && !showCheckoutLinkModal && !showInvoiceModal) return null;

  return (
    <>
      <AnimatePresence mode="wait">
        {isOpen && !isTransitioning && (
          <>
            {/* Backdrop with blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[9998]"
              onClick={onClose}
            />
            
            {/* Modal */}
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ 
                type: 'spring',
                damping: 35,
                stiffness: 400,
                mass: 0.8,
                duration: 0.4
              }}
              className={`fixed inset-0 top-0 left-0 right-0 bottom-0 z-[9999] flex flex-col shadow-2xl ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50 dark:bg-black'}`}
              style={{ 
                width: '100vw',
                height: '100vh',
                margin: 0,
                padding: 0,
                transformOrigin: 'center center'
              }}
            >
        {/* Header - Added 47pt (11.75rem) top padding for notch */}
        <div className="bg-transparent px-4 py-4" style={{ paddingTop: 'calc(47px + env(safe-area-inset-top))' }}>
          <div className="flex items-center justify-between mb-4">
            <button onClick={onClose} className="p-2 -ml-2">
              <X className="w-6 h-6 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
              {t('modals.payments.title')}
            </h1>
            <div className="w-10"></div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder={t('modals.payments.searchCustomers')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              style={{ fontFamily: 'Aeroik Pro, sans-serif' }}
            />
          </div>
        </div>

        {/* Payment Options */}
        <motion.div 
          className="px-4 py-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
        >
          <div className="grid grid-cols-4 gap-4 mb-6">
            {/* Invoice */}
            <motion.button 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ 
                delay: 0.2,
                type: 'spring',
                damping: 20,
                stiffness: 300
              }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setIsTransitioning(true);
                onNestedModalOpen?.(true);
                setTimeout(() => {
                  setShowInvoiceModal(true);
                }, 50);
              }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center mb-2 transition-colors hover:bg-gray-300 dark:hover:bg-gray-600">
                <FileText className="w-7 h-7 text-gray-900 dark:text-white" />
              </div>
              <span className="text-xs text-gray-900 dark:text-white font-medium" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                {t('modals.invoice.title')}
              </span>
            </motion.button>

            {/* LinkPay */}
            <motion.button 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ 
                delay: 0.25,
                type: 'spring',
                damping: 20,
                stiffness: 300
              }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setIsTransitioning(true);
                onNestedModalOpen?.(true);
                setTimeout(() => {
                  setShowPaymentLinkModal(true);
                }, 50);
              }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center mb-2 transition-colors hover:bg-gray-300 dark:hover:bg-gray-600">
                <Link2 className="w-7 h-7 text-gray-900 dark:text-white" />
              </div>
              <span className="text-xs text-gray-900 dark:text-white font-medium" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                {t('modals.paymentLink.title')}
              </span>
            </motion.button>

            {/* Checkout */}
            <motion.button 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ 
                delay: 0.3,
                type: 'spring',
                damping: 20,
                stiffness: 300
              }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setIsTransitioning(true);
                onNestedModalOpen?.(true);
                setTimeout(() => {
                  setShowCheckoutLinkModal(true);
                }, 50);
              }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center mb-2 transition-colors hover:bg-gray-300 dark:hover:bg-gray-600">
                <ShoppingBag className="w-7 h-7 text-gray-900 dark:text-white" />
              </div>
              <span className="text-xs text-gray-900 dark:text-white font-medium" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                {t('modals.checkoutLink.title')}
              </span>
            </motion.button>

            {/* Booking Link */}
            <motion.button 
              initial={{ opacity: 0, scale: 0.8, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ 
                delay: 0.35,
                type: 'spring',
                damping: 20,
                stiffness: 300
              }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setIsTransitioning(true);
                onNestedModalOpen?.(true);
                setTimeout(() => {
                  onClose();
                  router.push('/my-listings?openBookingLink=1');
                }, 50);
              }}
              className="flex flex-col items-center"
            >
              <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-2xl flex items-center justify-center mb-2 transition-colors hover:bg-gray-300 dark:hover:bg-gray-600">
                <Home className="w-7 h-7 text-gray-900 dark:text-white" />
              </div>
              <span className="text-xs text-gray-900 dark:text-white font-medium" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                Booking Link
              </span>
            </motion.button>
          </div>

        </motion.div>

        {/* Recipients List */}
        <motion.div 
          className="flex-1 overflow-y-auto px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.3 }}
        >
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white"></div>
            </div>
          ) : (
            <>
              {/* Saved Recipients Section */}
              {filteredCustomers.length > 0 && (
                <div className="mb-6">
                  <motion.h2 
                    className="text-sm font-semibold text-gray-900 dark:text-white mb-3" 
                    style={{ fontFamily: 'Aeroik Pro, sans-serif' }}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4, duration: 0.3 }}
                  >
                    {t('modals.payments.selectCustomer')} · {filteredCustomers.length}
                  </motion.h2>
                  <div className="space-y-2">
                    {filteredCustomers.map((customer, index) => (
                      <motion.button
                        key={customer.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ 
                          delay: 0.45 + (index * 0.05),
                          type: 'spring',
                          damping: 25,
                          stiffness: 300
                        }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleCustomerSelect(customer)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                      >
                        <div className={`w-12 h-12 rounded-full ${getRandomColor(customer.customer_name)} flex items-center justify-center flex-shrink-0`}>
                          <span className="text-white font-semibold text-sm">
                            {getInitials(customer.customer_name)}
                          </span>
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <p className="font-semibold text-gray-900 dark:text-white text-sm truncate" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                            {customer.customer_name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                            {customer.email_address || customer.phone_number}
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              )}

              {filteredCustomers.length === 0 && !loading && (
                <motion.div 
                  className="text-center py-12"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4, duration: 0.3 }}
                >
                  <p className="text-gray-500 dark:text-gray-400 text-sm" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                    {t('modals.payments.noCustomersFound')}
                  </p>
                </motion.div>
              )}
            </>
          )}
        </motion.div>
          </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Action Selection Dialog */}
      {showActionDialog && selectedCustomer && (
        <Dialog open={showActionDialog} onOpenChange={setShowActionDialog}>
          <DialogContent className="sm:max-w-md bg-white dark:bg-gray-800">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                {t('modals.payments.sendInvoice')} {selectedCustomer.customer_name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-6" style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>
                {t('modals.payments.whatWouldYouLikeToDo')}
              </p>
              <div className="space-y-3">
                <Button
                  onClick={handleSendInvoice}
                  className="w-full justify-start gap-3 h-14 bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-900 dark:text-blue-300"
                >
                  <FileText className="w-5 h-5" />
                  <span style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>{t('modals.payments.sendInvoice')}</span>
                </Button>
                <Button
                  onClick={handleSendPaymentLink}
                  className="w-full justify-start gap-3 h-14 bg-purple-50 dark:bg-purple-900/30 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-900 dark:text-purple-300"
                >
                  <Link2 className="w-5 h-5" />
                  <span style={{ fontFamily: 'Aeroik Pro, sans-serif' }}>{t('modals.payments.sendPaymentLink')}</span>
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Mobile Payment Link Modal */}
      <MobilePaymentLinkModal
        isOpen={showPaymentLinkModal}
        onClose={() => {
          setShowPaymentLinkModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
        onSuccess={() => {
          setShowPaymentLinkModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
      />

      {/* Mobile Checkout Link Modal */}
      <MobileCreateCheckoutLinkModal
        isOpen={showCheckoutLinkModal}
        onClose={() => {
          setShowCheckoutLinkModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
        onSuccess={() => {
          setShowCheckoutLinkModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
      />

      {/* Mobile Invoice Form Modal */}
      <MobileInvoiceForm
        isOpen={showInvoiceModal}
        onClose={() => {
          setShowInvoiceModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
        onSuccess={() => {
          setShowInvoiceModal(false);
          setIsTransitioning(false);
          onNestedModalOpen?.(false);
          onClose();
        }}
      />
    </>
  );
};

