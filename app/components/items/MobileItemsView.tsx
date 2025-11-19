'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Package, 
  Edit, 
  Trash2, 
  MoreVertical,
  Warehouse,
  X,
  Filter,
  ArrowLeft
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Tables } from '@/integrations/supabase/types';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useBottomNav } from '@/contexts/BottomNavContext';

type ClothesItem = Tables<'clothes'>;
type ProductItem = Tables<'products'>;
type UnifiedProduct = (ClothesItem & { product_type: 'clothes' }) | (ProductItem & { product_type: 'electronics' }) | (any & { product_type: 'other' });

interface MobileItemsViewProps {
  items: UnifiedProduct[];
  loading: boolean;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  availableCategories: string[];
  selectedProductType: 'all' | 'clothes' | 'electronics' | 'other';
  setSelectedProductType: (type: 'all' | 'clothes' | 'electronics' | 'other') => void;
  onEdit: (item: ClothesItem) => void;
  onDelete: (id: string, productType?: 'clothes' | 'electronics' | 'other') => void;
  onAddNew: () => void;
  onSuppliers: () => void;
  formatAmount: (amount: number) => string;
  getCurrencySymbol: () => string;
  getSupplierName: (supplierId: string | null) => string;
  getTotalStock: (item: UnifiedProduct) => number;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

// Helper function to format electronics type
const formatElectronicsType = (type: string | null | undefined): string => {
  if (!type) return 'Electronics';
  const formatted = type.charAt(0).toUpperCase() + type.slice(1).toLowerCase();
  // Handle special cases
  if (type.toLowerCase() === 'tv') return 'TV';
  if (type.toLowerCase() === 'audio') return 'Audio';
  return formatted;
};

export const MobileItemsView: React.FC<MobileItemsViewProps> = ({
  items,
  loading,
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
  availableCategories,
  selectedProductType,
  setSelectedProductType,
  onEdit,
  onDelete,
  onAddNew,
  onSuppliers,
  formatAmount,
  getCurrencySymbol,
  getSupplierName,
  getTotalStock
}) => {
  const router = useRouter();
  const { setHideBottomNav } = useBottomNav();
  const [showFilters, setShowFilters] = useState(false);
  const [selectedItem, setSelectedItem] = useState<UnifiedProduct | null>(null);

  // Hide bottom nav when action sheet is open
  useEffect(() => {
    if (selectedItem) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
    // Cleanup: ensure nav is shown when component unmounts or item is deselected
    return () => {
      setHideBottomNav(false);
    };
  }, [selectedItem, setHideBottomNav]);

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
              onClick={() => router.push('/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Products</h1>
              <p className="text-xs text-gray-500 mt-0.5">{items.length} {items.length !== 1 ? 'items' : 'item'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              onClick={onSuppliers}
              className="p-2 rounded-full bg-white shadow-sm hover:shadow-md"
              whileTap={{ scale: 0.95 }}
            >
              <Warehouse className="w-5 h-5 text-gray-700" />
            </motion.button>
            <motion.button
              onClick={onAddNew}
              className="px-4 py-2 rounded-full bg-black text-white font-medium shadow-lg flex items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-5 h-5" />
              Add
            </motion.button>
          </div>
        </div>

        {/* Product Type Filter Tabs */}
        <div className="px-4 py-3 overflow-x-auto scrollbar-hide">
          <div className="flex space-x-2">
            {['all', 'clothes', 'electronics', 'other'].map((type) => (
              <button
                key={type}
                onClick={() => setSelectedProductType(type as 'all' | 'clothes' | 'electronics' | 'other')}
                className={cn(
                  "py-2.5 px-5 text-sm font-semibold rounded-full transition-all whitespace-nowrap",
                  selectedProductType === type
                    ? "bg-black text-white shadow-lg"
                    : "bg-white text-gray-600 border border-gray-200"
                )}
              >
                {type === 'all' ? 'All' : type === 'clothes' ? 'Clothes' : type === 'electronics' ? 'Electronics' : 'Other'}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-3 px-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-12 py-3 bg-white rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
          />
          <motion.button
            onClick={() => setShowFilters(!showFilters)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200"
            whileTap={{ scale: 0.95 }}
          >
            <Filter className="w-4 h-4 text-gray-600" />
          </motion.button>
        </div>

        {/* Filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-2 px-4 pb-2">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-full rounded-xl bg-white shadow-sm">
                    <SelectValue placeholder="Category" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCategories.filter(cat => cat && cat.trim() !== '').map(category => (
                      <SelectItem key={category} value={category}>
                        {category === 'all' ? 'All Categories' : category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Product List */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 border-t-black mb-4"></div>
            <p className="text-gray-500">Loading products...</p>
          </div>
        ) : items.length === 0 ? (
          <motion.div 
            className="flex flex-col items-center justify-center py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={swiftTransition}
          >
            <Package className="w-16 h-16 text-gray-300 mb-4" />
            <p className="text-gray-500 text-center">No products found</p>
            <motion.button
              onClick={onAddNew}
              className="mt-4 px-6 py-3 rounded-full bg-black text-white font-medium"
              whileTap={{ scale: 0.95 }}
            >
              Add Your First Product
            </motion.button>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {items.map((item, index) => {
              const stock = getTotalStock(item);
              const supplierId = item.product_type === 'clothes' 
                ? (item as ClothesItem).supplier_id 
                : ((item as any as ProductItem & { supplier_id?: string | null }).supplier_id);
              const supplierName = getSupplierName(supplierId || null);
              
              // Handle different field names for clothes vs electronics
              const productName = item.product_type === 'clothes' 
                ? (item as ClothesItem).name 
                : ((item as any).product_name || (item as ProductItem).name);
              const productSku = item.product_type === 'clothes' 
                ? (item as ClothesItem).sku 
                : ((item as any).sku || 'No SKU');
              const productCategory = item.product_type === 'clothes'
                ? (item as ClothesItem).category
                : ((item as any).product_category || (item as any).electronics_type);
              
              // Handle product images - electronics can have objects in product_images
              const productImage = item.product_type === 'clothes'
                ? (item as ClothesItem).image_url
                : (() => {
                    const firstImage = (item as any).product_images?.[0];
                    if (!firstImage) return null;
                    return typeof firstImage === 'string' 
                      ? firstImage 
                      : (firstImage?.url || firstImage?.image_url || null);
                  })();
              const productPrice = item.product_type === 'clothes'
                ? (item as ClothesItem).original_price || 0
                : ((item as any).base_price || 0);
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...swiftTransition, delay: index * 0.05 }}
                  className="bg-white rounded-3xl p-4 shadow-sm"
                  onClick={() => item.product_type === 'clothes' && setSelectedItem(item)}
                >
                  <div className="flex items-start gap-4">
                    {/* Product Image */}
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                      {productImage ? (
                        <Image 
                          src={productImage} 
                          alt={productName || 'Product'}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                    
                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 text-base truncate">{productName}</h3>
                          <p className="text-sm text-gray-500 mt-0.5">{productSku}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-xs px-2 py-1 bg-gray-100 rounded-lg text-gray-600">
                          {item.product_type === 'electronics' 
                            ? formatElectronicsType((item as any).electronics_type)
                            : productCategory}
                        </span>
                        {supplierName !== '-' && (
                          <div className="flex items-center gap-1">
                            <Warehouse className="w-3 h-3 text-blue-600" />
                            <span className="text-xs text-gray-600">{supplierName}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-gray-900">
                          {formatAmount(productPrice)}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              stock === 0 ? "bg-gray-300" : 
                              stock < 10 ? "bg-red-500" : 
                              stock < 30 ? "bg-yellow-500" : "bg-green-500"
                            )} />
                            <span className="text-sm text-gray-600">{stock}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Item Action Sheet */}
      <AnimatePresence>
        {selectedItem && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-[9998]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedItem(null)}
            />
            <motion.div
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-[9999] p-6 pb-8"
              style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {selectedItem.product_type === 'clothes' 
                      ? (selectedItem as ClothesItem).name 
                      : ((selectedItem as any).product_name || (selectedItem as ProductItem).name)}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {selectedItem.product_type === 'clothes' 
                      ? (selectedItem as ClothesItem).sku 
                      : ((selectedItem as any).sku || 'No SKU')}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedItem(null)}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="space-y-3">
                {selectedItem.product_type === 'clothes' && (
                  <motion.button
                    onClick={() => {
                      onEdit(selectedItem as ClothesItem);
                      setSelectedItem(null);
                    }}
                    className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-gray-100 hover:bg-gray-200 font-medium text-gray-900"
                    whileTap={{ scale: 0.98 }}
                  >
                    <Edit className="w-5 h-5" />
                    Edit Product
                  </motion.button>
                )}
                
                <motion.button
                  onClick={() => {
                    onDelete(selectedItem.id, selectedItem.product_type);
                    setSelectedItem(null);
                  }}
                  className="w-full flex items-center justify-center gap-3 py-4 rounded-2xl bg-red-50 hover:bg-red-100 font-medium text-red-600"
                  whileTap={{ scale: 0.98 }}
                >
                  <Trash2 className="w-5 h-5" />
                  Delete Product
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

