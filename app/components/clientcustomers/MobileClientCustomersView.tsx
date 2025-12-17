'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Plus,
  Mail,
  Phone,
  Trash2,
  ChevronRight,
  X,
  Users,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { Tables } from '@/integrations/supabase/types';

type ClientCustomer = Tables<'clientcustomers'>;

interface MobileClientCustomersViewProps {
  customers: Partial<ClientCustomer>[];
  loading: boolean;
  onAdd: () => void;
  onDelete: (customer: Partial<ClientCustomer>) => void;
}

const swiftTransition = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6,
};

export const MobileClientCustomersView: React.FC<MobileClientCustomersViewProps> = ({
  customers,
  loading,
  onAdd,
  onDelete,
}) => {
  const router = useRouter();
  const { theme, getThemeVideoPath } = useTheme();
   const { setHideBottomNav } = useBottomNav();
  const [selectedCustomer, setSelectedCustomer] = useState<Partial<ClientCustomer> | null>(null);
  const [showActionSheet, setShowActionSheet] = useState(false);

  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';

  // Hide bottom nav while the action sheet is open so it doesn't overlap
  useEffect(() => {
    setHideBottomNav(showActionSheet);
    return () => setHideBottomNav(false);
  }, [showActionSheet, setHideBottomNav]);

  const handleCustomerClick = (customer: Partial<ClientCustomer>) => {
    setSelectedCustomer(customer);
    setShowActionSheet(true);
  };

  return (
    <div
      className={`fixed inset-0 flex flex-col ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50 dark:bg-black'}`}
      style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
    >
      {/* Header */}
      <motion.div
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
        style={{ paddingTop: 'calc(47px + env(safe-area-inset-top))' }}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/dashboard')}
              className="rounded-full p-2 hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-800 dark:active:bg-gray-700"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="h-6 w-6 text-gray-900 dark:text-white" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Customers</h1>
          </div>
          <motion.button
            onClick={onAdd}
            className="rounded-full bg-black p-2.5 text-white dark:bg-white dark:text-gray-900"
            whileTap={{ scale: 0.95 }}
          >
            <Plus className="h-5 w-5" />
          </motion.button>
        </div>

        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          {customers.length} {customers.length === 1 ? 'customer' : 'customers'}
        </p>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-black dark:border-gray-700 dark:border-t-white" />
          </div>
        ) : customers.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl bg-white p-6 text-center shadow-sm dark:bg-gray-800">
            <Users className="h-8 w-8 text-gray-400" />
            <p className="text-gray-700 dark:text-gray-200">No customers yet.</p>
            <button
              onClick={onAdd}
              className="rounded-full bg-black px-4 py-2 text-sm font-semibold text-white dark:bg-white dark:text-gray-900"
            >
              Add your first customer
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {customers.map((customer, index) => (
              <motion.div
                key={customer.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...swiftTransition, delay: index * 0.05 }}
                onClick={() => handleCustomerClick(customer)}
                className={cn(
                  'rounded-3xl bg-white p-4 shadow-sm transition-transform dark:bg-gray-800',
                  'active:scale-[0.98] cursor-pointer'
                )}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-lg font-semibold text-white">
                    {(customer.customer_name || customer.email_address || 'C')
                      .charAt(0)
                      .toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold text-gray-900 dark:text-white">
                      {customer.customer_name || 'No name'}
                    </h3>
                    <p className="truncate text-sm text-gray-500 dark:text-gray-400">
                      {customer.email_address || 'No email'}
                    </p>
                    {customer.phone_number && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">{customer.phone_number}</p>
                    )}
                  </div>

                  <ChevronRight className="h-5 w-5 flex-shrink-0 text-gray-400 dark:text-gray-500" />
                </div>

                <div className="mt-4 flex gap-2">
                  {customer.email_address && (
                    <a
                      href={`mailto:${customer.email_address}`}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Mail className="h-4 w-4" />
                      Email
                    </a>
                  )}
                  {customer.phone_number && (
                    <a
                      href={`tel:${customer.phone_number}`}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Phone className="h-4 w-4" />
                      Call
                    </a>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <div className="h-6" />
      </div>

      {/* Action Sheet */}
      <AnimatePresence>
        {showActionSheet && selectedCustomer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 dark:bg-black/70"
              style={{ zIndex: 11000 }}
              onClick={() => setShowActionSheet(false)}
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
              className="fixed bottom-0 left-0 right-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-[#f5f5f5] dark:bg-gray-900"
              style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)', zIndex: 11010 }}
            >
              <div className="flex justify-center pt-3 pb-4">
                <div className="h-1.5 w-12 rounded-full bg-gray-300 dark:bg-gray-600" />
              </div>

              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-teal-500 text-lg font-semibold text-white">
                    {(selectedCustomer.customer_name || selectedCustomer.email_address || 'C')
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {selectedCustomer.customer_name || 'No name'}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {selectedCustomer.email_address || 'No email'}
                    </p>
                    {selectedCustomer.phone_number && (
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {selectedCustomer.phone_number}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Customer metrics */}
                  <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-gray-800">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Customer metrics</h4>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex flex-col">
                        <span className="text-gray-500 dark:text-gray-400">Total purchases</span>
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {selectedCustomer.total_purchases ?? '—'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500 dark:text-gray-400">Paid amount</span>
                        <span className="font-semibold text-green-600 dark:text-green-400">
                          {selectedCustomer.paid_amount ?? '—'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500 dark:text-gray-400">Pending amount</span>
                        <span className="font-semibold text-orange-600 dark:text-orange-400">
                          {selectedCustomer.pending_amount ?? '—'}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-gray-500 dark:text-gray-400">Due amount</span>
                        <span className="font-semibold text-red-600 dark:text-red-400">
                          {selectedCustomer.due_amount ?? '—'}
                        </span>
                      </div>
                      <div className="flex flex-col col-span-2">
                        <span className="text-gray-500 dark:text-gray-400">Tracking numbers</span>
                        <span className="font-semibold text-gray-900 dark:text-white break-words">
                          {Array.isArray(selectedCustomer.tracking_numbers)
                            ? (selectedCustomer.tracking_numbers as any[]).join(', ')
                            : typeof selectedCustomer.tracking_numbers === 'object' && selectedCustomer.tracking_numbers !== null
                              ? JSON.stringify(selectedCustomer.tracking_numbers)
                              : selectedCustomer.tracking_numbers || '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <motion.button
                    onClick={() => {
                      onDelete(selectedCustomer);
                      setShowActionSheet(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl bg-red-50 p-4 text-left transition-colors hover:bg-red-100 active:bg-red-200 dark:bg-red-900/30 dark:hover:bg-red-900/50 dark:active:bg-red-900/60"
                    whileTap={{ scale: 0.98 }}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/50">
                      <Trash2 className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-red-600 dark:text-red-400">Remove Customer</p>
                      <p className="text-sm text-red-500 dark:text-red-400">This action cannot be undone</p>
                    </div>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MobileClientCustomersView;





