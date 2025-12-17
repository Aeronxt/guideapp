'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Building, 
  Edit, 
  Trash2, 
  Factory,
  AlertCircle,
  Truck,
  Package,
  X,
  Filter,
  ArrowLeft,
  User,
  Mail,
  Phone,
  MapPin,
  Globe
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tables } from '@/integrations/supabase/types';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

type Supplier = Tables<'suppliers_locations'>;

interface MobileSuppliersViewProps {
  suppliers: Supplier[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  stats: {
    total: number;
    active: number;
    inactive: number;
    pending: number;
    totalProducts: number;
  };
  onEdit: (supplier: Supplier) => void;
  onDelete: (supplier: Supplier) => void;
  onAddNew: () => void;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

const statusOptions = [
  { value: 'active', label: 'Active', color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' },
  { value: 'inactive', label: 'Inactive', color: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300' },
  { value: 'pending', label: 'Pending', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300' }
];

export const MobileSuppliersView: React.FC<MobileSuppliersViewProps> = ({
  suppliers,
  loading,
  searchTerm,
  setSearchTerm,
  stats,
  onEdit,
  onDelete,
  onAddNew
}) => {
  const router = useRouter();
  const { theme, getThemeVideoPath, mode } = useTheme();
  const { t } = useLanguage();
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';

  return (
    <div className={`fixed inset-0 flex flex-col ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50 dark:bg-black'}`} style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/items')}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('suppliers.title')}</h1>
          </div>
          <motion.button
            onClick={onAddNew}
            className="px-4 py-2 rounded-full bg-black dark:bg-white text-white dark:text-gray-900 font-medium shadow-lg flex items-center gap-2"
            whileTap={{ scale: 0.95 }}
          >
            <Plus className="w-5 h-5" />
            {t('suppliers.add')}
          </motion.button>
        </div>

        {/* Stats Cards - Horizontal Scroll */}
        <div className="flex gap-3 overflow-x-auto pb-3 mb-4 no-scrollbar">
          <motion.div 
            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Building className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-2" />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{t('suppliers.total')}</p>
          </motion.div>

          <motion.div 
            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Factory className="w-6 h-6 text-green-600 dark:text-green-400 mb-2" />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.active}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{t('suppliers.active')}</p>
          </motion.div>

          <motion.div 
            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <AlertCircle className="w-6 h-6 text-yellow-600 dark:text-yellow-400 mb-2" />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pending}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{t('suppliers.pending')}</p>
          </motion.div>

          <motion.div 
            className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Truck className="w-6 h-6 text-purple-600 dark:text-purple-400 mb-2" />
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalProducts}</p>
            <p className="text-xs text-gray-600 dark:text-gray-400">{t('suppliers.products')}</p>
          </motion.div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
          <input
            type="text"
            placeholder={t('suppliers.searchSuppliers')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 shadow-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>
      </motion.div>

      {/* Suppliers List */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 dark:border-gray-700 border-t-black dark:border-t-white mb-4"></div>
            <p className="text-gray-500 dark:text-gray-400">{t('suppliers.loadingSuppliers')}</p>
          </div>
        ) : suppliers.length === 0 ? (
          <motion.div 
            className="flex flex-col items-center justify-center py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={swiftTransition}
          >
            <Building className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 text-center">{t('suppliers.noSuppliersFound')}</p>
            <motion.button
              onClick={onAddNew}
              className="mt-4 px-6 py-3 rounded-full bg-black dark:bg-white text-white dark:text-gray-900 font-medium"
              whileTap={{ scale: 0.95 }}
            >
              {t('suppliers.addYourFirstSupplier')}
            </motion.button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {suppliers.map((supplier, index) => {
              const statusInfo = statusOptions.find(s => s.value === supplier.status) || statusOptions[0];
              
              return (
                <motion.div
                  key={supplier.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...swiftTransition, delay: index * 0.05 }}
                  className="bg-white dark:bg-gray-800 rounded-3xl p-4 shadow-sm"
                  onClick={() => setSelectedSupplier(supplier)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white text-base truncate">{supplier.supplier_name}</h3>
                        <Badge className={cn("text-xs px-2 py-0.5 rounded-lg", statusInfo.color)}>
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{supplier.supplier_type}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {supplier.contact_person && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <User className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span className="truncate">{supplier.contact_person}</span>
                      </div>
                    )}

                    {supplier.email && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Mail className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span className="truncate">{supplier.email}</span>
                      </div>
                    )}

                    {supplier.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <Phone className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span>{supplier.phone}</span>
                      </div>
                    )}

                    {supplier.address && (
                      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                        <MapPin className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                        <span className="truncate">{supplier.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm font-medium text-gray-900 dark:text-white">{supplier.total_products_supplied || 0} {t('suppliers.products')}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Supplier Action Sheet */}
      <AnimatePresence>
        {selectedSupplier && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSupplier(null)}
            />
            <motion.div
              className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-black rounded-t-3xl z-50 flex flex-col"
              style={{ maxHeight: '85vh', paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
            >
              {/* Drag Handle */}
              <div className="flex justify-center pt-3 pb-4">
                <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto">
                {/* Header */}
                <div className="px-6 pb-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">{selectedSupplier.supplier_name}</h1>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{selectedSupplier.supplier_type}</p>
                      <div className="mt-2">
                        <Badge className={cn("text-xs px-2 py-1 rounded-lg", 
                          statusOptions.find(s => s.value === selectedSupplier.status)?.color || statusOptions[0].color)}>
                          {statusOptions.find(s => s.value === selectedSupplier.status)?.label || 'Active'}
                        </Badge>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedSupplier(null)}
                      className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 ml-4"
                    >
                      <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="px-6 pb-4">
                {/* Supplier Details */}
                <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 mb-4 space-y-3">
                  {selectedSupplier.contact_person && (
                    <div className="flex items-center gap-3">
                      <User className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{selectedSupplier.contact_person}</span>
                    </div>
                  )}
                  {selectedSupplier.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-700 dark:text-gray-300 break-all">{selectedSupplier.email}</span>
                    </div>
                  )}
                  {selectedSupplier.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{selectedSupplier.phone}</span>
                    </div>
                  )}
                  {selectedSupplier.website && (
                    <div className="flex items-center gap-3">
                      <Globe className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-700 dark:text-gray-300 break-all">{selectedSupplier.website}</span>
                    </div>
                  )}
                  {selectedSupplier.address && (
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{selectedSupplier.address}</span>
                    </div>
                  )}
                    <div className="flex items-center gap-3 pt-2 border-t border-gray-200 dark:border-gray-700">
                    <Package className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">{selectedSupplier.total_products_supplied || 0} {t('suppliers.productsSupplied')}</span>
                  </div>
                </div>
                </div>
              </div>

              {/* Fixed Footer with Actions */}
              <div className="border-t border-gray-100 dark:border-gray-700 px-6 py-4 space-y-3 bg-[#f5f5f5] dark:bg-black">
                <motion.button
                  onClick={() => {
                    onEdit(selectedSupplier);
                    setSelectedSupplier(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 font-medium text-gray-900 dark:text-white"
                  whileTap={{ scale: 0.98 }}
                >
                  <Edit className="w-5 h-5" />
                  {t('suppliers.editSupplier')}
                </motion.button>
                
                <motion.button
                  onClick={() => {
                    onDelete(selectedSupplier);
                    setSelectedSupplier(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/40 font-medium text-red-600 dark:text-red-400"
                  whileTap={{ scale: 0.98 }}
                >
                  <Trash2 className="w-5 h-5" />
                  {t('suppliers.deleteSupplier')}
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

