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
  { value: 'active', label: 'Active', color: 'bg-green-100 text-green-800' },
  { value: 'inactive', label: 'Inactive', color: 'bg-gray-100 text-gray-800' },
  { value: 'pending', label: 'Pending', color: 'bg-yellow-100 text-yellow-800' }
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
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  return (
    <div className="fixed inset-0 bg-gray-50 flex flex-col" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        {/* Swipe indicator */}
        <div className="flex justify-center mb-3">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/items')}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900">Suppliers</h1>
          </div>
          <motion.button
            onClick={onAddNew}
            className="px-4 py-2 rounded-full bg-black text-white font-medium shadow-lg flex items-center gap-2"
            whileTap={{ scale: 0.95 }}
          >
            <Plus className="w-5 h-5" />
            Add
          </motion.button>
        </div>

        {/* Stats Cards - Horizontal Scroll */}
        <div className="flex gap-3 overflow-x-auto pb-3 mb-4 no-scrollbar">
          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Building className="w-6 h-6 text-blue-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            <p className="text-xs text-gray-600">Total</p>
          </motion.div>

          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Factory className="w-6 h-6 text-green-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
            <p className="text-xs text-gray-600">Active</p>
          </motion.div>

          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <AlertCircle className="w-6 h-6 text-yellow-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
            <p className="text-xs text-gray-600">Pending</p>
          </motion.div>

          <motion.div 
            className="bg-white rounded-2xl p-4 shadow-sm min-w-[140px]"
            whileTap={{ scale: 0.98 }}
          >
            <Truck className="w-6 h-6 text-purple-600 mb-2" />
            <p className="text-2xl font-bold text-gray-900">{stats.totalProducts}</p>
            <p className="text-xs text-gray-600">Products</p>
          </motion.div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search suppliers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
        </div>
      </motion.div>

      {/* Suppliers List */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-500">Loading suppliers...</p>
          </div>
        ) : suppliers.length === 0 ? (
          <motion.div 
            className="flex flex-col items-center justify-center py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={swiftTransition}
          >
            <Building className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-gray-500 text-center">No suppliers found</p>
            <motion.button
              onClick={onAddNew}
              className="mt-4 px-6 py-3 rounded-full bg-black text-white font-medium"
              whileTap={{ scale: 0.95 }}
            >
              Add Your First Supplier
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
                  className="bg-white rounded-3xl p-4 shadow-sm"
                  onClick={() => setSelectedSupplier(supplier)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-gray-900 text-base truncate">{supplier.supplier_name}</h3>
                        <Badge className={cn("text-xs px-2 py-0.5 rounded-lg", statusInfo.color)}>
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500">{supplier.supplier_type}</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {supplier.contact_person && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{supplier.contact_person}</span>
                      </div>
                    )}

                    {supplier.email && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{supplier.email}</span>
                      </div>
                    )}

                    {supplier.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span>{supplier.phone}</span>
                      </div>
                    )}

                    {supplier.address && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span className="truncate">{supplier.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 mt-3 border-t border-gray-100">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-gray-400" />
                      <span className="text-sm font-medium text-gray-900">{supplier.total_products_supplied || 0} Products</span>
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
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 flex flex-col"
              style={{ maxHeight: '85vh' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
            >
              {/* Swipe Indicator */}
              <div className="flex justify-center pt-3 pb-2">
                <div className="w-10 h-1 bg-gray-300 rounded-full" />
              </div>

              {/* Header */}
              <div className="flex justify-between items-start px-6 pt-2 pb-4 border-b border-gray-100">
                <div className="flex-1 min-w-0">
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{selectedSupplier.supplier_name}</h3>
                  <p className="text-sm text-gray-500">{selectedSupplier.supplier_type}</p>
                  <div className="mt-2">
                    <Badge className={cn("text-xs px-2 py-1 rounded-lg", 
                      statusOptions.find(s => s.value === selectedSupplier.status)?.color || statusOptions[0].color)}>
                      {statusOptions.find(s => s.value === selectedSupplier.status)?.label || 'Active'}
                    </Badge>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedSupplier(null)}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                {/* Supplier Details */}
                <div className="bg-gray-50 rounded-2xl p-4 mb-4 space-y-3">
                  {selectedSupplier.contact_person && (
                    <div className="flex items-center gap-3">
                      <User className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-700">{selectedSupplier.contact_person}</span>
                    </div>
                  )}
                  {selectedSupplier.email && (
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-700 break-all">{selectedSupplier.email}</span>
                    </div>
                  )}
                  {selectedSupplier.phone && (
                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-700">{selectedSupplier.phone}</span>
                    </div>
                  )}
                  {selectedSupplier.website && (
                    <div className="flex items-center gap-3">
                      <Globe className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-700 break-all">{selectedSupplier.website}</span>
                    </div>
                  )}
                  {selectedSupplier.address && (
                    <div className="flex items-center gap-3">
                      <MapPin className="w-5 h-5 text-gray-400" />
                      <span className="text-sm text-gray-700">{selectedSupplier.address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 pt-2 border-t border-gray-200">
                    <Package className="w-5 h-5 text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">{selectedSupplier.total_products_supplied || 0} Products Supplied</span>
                  </div>
                </div>
              </div>

              {/* Fixed Footer with Actions */}
              <div className="border-t border-gray-100 px-6 py-4 pb-safe bg-white space-y-3">
                <motion.button
                  onClick={() => {
                    onEdit(selectedSupplier);
                    setSelectedSupplier(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-gray-100 hover:bg-gray-200 font-medium text-gray-900"
                  whileTap={{ scale: 0.98 }}
                >
                  <Edit className="w-5 h-5" />
                  Edit Supplier
                </motion.button>
                
                <motion.button
                  onClick={() => {
                    onDelete(selectedSupplier);
                    setSelectedSupplier(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-red-50 hover:bg-red-100 font-medium text-red-600"
                  whileTap={{ scale: 0.98 }}
                >
                  <Trash2 className="w-5 h-5" />
                  Delete Supplier
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

