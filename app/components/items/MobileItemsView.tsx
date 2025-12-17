'use client'

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Plus, 
  Package, 
  Edit, 
  Trash2, 
  MoreVertical,
  Warehouse,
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
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';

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
  onEdit: (item: UnifiedProduct, productType?: 'clothes' | 'electronics' | 'other') => void;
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
  const { theme, getThemeVideoPath, mode } = useTheme();
  const { t } = useLanguage();
  const [showFilters, setShowFilters] = useState(false);
  const [selectedItem, setSelectedItem] = useState<UnifiedProduct | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';

  // Ensure video never pauses and always loops
  useEffect(() => {
    if (!hasThemeBackground || !videoRef.current) return;
    
    const video = videoRef.current;
    
    // Force play and prevent pausing
    const handlePause = () => {
      if (video.paused) {
        video.play().catch(() => {
          // Ignore play errors (e.g., if user interaction is required)
        });
      }
    };
    
    const handleEnded = () => {
      video.currentTime = 0;
      video.play().catch(() => {
        // Ignore play errors
      });
    };
    
    // Ensure video is playing
    video.play().catch(() => {
      // Ignore initial play errors
    });
    
    // Add event listeners
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('loadedmetadata', () => {
      video.loop = true;
      video.play().catch(() => {});
    });
    
    // Periodically check and resume if paused
    const checkInterval = setInterval(() => {
      if (video.paused) {
        video.play().catch(() => {});
      }
    }, 1000);
    
    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
      clearInterval(checkInterval);
    };
  }, [hasThemeBackground, theme]);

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
    <div className={`fixed inset-0 h-screen flex flex-col ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50 dark:bg-black'}`} style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Video Background - Full viewport on mobile */}
      {hasThemeBackground && videoPath && (
        <video
          ref={videoRef}
          key={theme}
          autoPlay
          loop
          muted
          playsInline
          controls={false}
          data-background-theme
          disablePictureInPicture
          disableRemotePlayback
          className="fixed inset-0 w-full h-full object-cover z-0"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            objectFit: 'cover',
            zIndex: 0,
            pointerEvents: 'none',
          }}
          onPause={(e) => {
            e.preventDefault();
            const video = e.currentTarget;
            if (video.paused) {
              video.play().catch(() => {});
            }
          }}
          onEnded={(e) => {
            const video = e.currentTarget;
            video.currentTime = 0;
            video.play().catch(() => {});
          }}
        >
          <source src={videoPath} type="video/mp4" />
        </video>
      )}
      
      {/* Content Layer */}
      <div className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Header */}
        <motion.div 
        className="bg-transparent"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-6 pt-[80px] pb-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/dashboard')}
              className={cn(
                "p-2 rounded-full",
                hasThemeBackground 
                  ? "bg-white/70 backdrop-blur-md hover:bg-white/80 active:bg-white/90 border border-white/20" 
                  : "hover:bg-gray-100 active:bg-gray-200"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('items.title')}</h1>
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              onClick={onSuppliers}
              className={cn(
                "p-2 rounded-full",
                hasThemeBackground ? "bg-white/70 backdrop-blur-md" : "bg-white dark:bg-white"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <Warehouse className="w-5 h-5 text-gray-700 dark:text-gray-900" />
            </motion.button>
            <motion.button
              onClick={onAddNew}
              className={cn(
                "px-4 py-2 rounded-full font-medium flex items-center gap-2",
                hasThemeBackground 
                  ? "bg-black/70 backdrop-blur-md text-white border border-white/20" 
                  : "bg-black dark:bg-white text-white dark:text-gray-900"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <Plus className="w-5 h-5" />
              {t('items.add')}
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
                    ? hasThemeBackground 
                      ? "bg-black/70 backdrop-blur-md text-white border border-white/20"
                      : "bg-black dark:bg-white text-white dark:text-gray-900"
                    : hasThemeBackground
                      ? "bg-white/70 backdrop-blur-md text-gray-600 dark:text-gray-300 border border-white/20"
                      : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                )}
              >
                {type === 'all' ? t('items.all') : type === 'clothes' ? t('items.clothes') : type === 'electronics' ? t('items.electronics') : t('items.other')}
              </button>
            ))}
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-3 px-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500 z-10" />
            <input
              type="text"
              placeholder={t('items.searchProducts')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full pl-11 pr-14 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 border-0 outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500",
                hasThemeBackground ? "bg-white/70 backdrop-blur-md border border-white/20" : "bg-white dark:bg-gray-800"
              )}
            />
            <motion.button
              onClick={() => setShowFilters(!showFilters)}
              className={cn(
                "absolute right-4 top-1/2 transform -translate-y-1/2 p-1.5 rounded-lg z-10",
                hasThemeBackground 
                  ? "bg-white/70 backdrop-blur-md hover:bg-white/80 border border-white/20" 
                  : "bg-gray-100 dark:bg-white hover:bg-gray-200 dark:hover:bg-gray-100"
              )}
              whileTap={{ scale: 0.95 }}
            >
              <Filter className="w-4 h-4 text-gray-600 dark:text-gray-900" />
            </motion.button>
          </div>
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
                  <SelectTrigger className={cn(
                    "w-full rounded-xl",
                    hasThemeBackground ? "bg-white/70 backdrop-blur-md border border-white/20" : "bg-white dark:bg-gray-800"
                  )}>
                    <SelectValue placeholder={t('items.category')} />
                  </SelectTrigger>
                  <SelectContent>
                    {availableCategories.filter(cat => cat && cat.trim() !== '').map(category => (
                      <SelectItem key={category} value={category}>
                        {category === 'all' ? t('items.allCategories') : category}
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
      <div className="flex-1 overflow-y-auto px-4 pb-6 min-h-0" style={{ WebkitOverflowScrolling: 'touch' }}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-gray-200 dark:border-gray-700 border-t-black dark:border-t-white mb-4"></div>
            <p className="text-gray-500 dark:text-gray-400">{t('items.loadingProducts')}</p>
          </div>
        ) : items.length === 0 ? (
          <motion.div 
            className="flex flex-col items-center justify-center py-12"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={swiftTransition}
          >
            <Package className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 text-center">{t('items.noProductsFound')}</p>
            <motion.button
              onClick={onAddNew}
              className={cn(
                "mt-4 px-6 py-3 rounded-full font-medium",
                hasThemeBackground 
                  ? "bg-black/70 backdrop-blur-md text-white border border-white/20" 
                  : "bg-black text-white"
              )}
              whileTap={{ scale: 0.95 }}
            >
              {t('items.addYourFirstProduct')}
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
                  className={cn(
                    "rounded-3xl p-4",
                    hasThemeBackground 
                      ? "bg-white/70 backdrop-blur-md border border-white/20" 
                      : "bg-white dark:bg-gray-800"
                  )}
                  onClick={() => setSelectedItem(item)}
                >
                  <div className="flex items-start gap-4">
                    {/* Product Image */}
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                      {productImage ? (
                        <Image 
                          src={productImage} 
                          alt={productName || 'Product'}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                      )}
                    </div>
                    
                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 dark:text-white text-base truncate">{productName}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{productSku}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-lg text-gray-600 dark:text-white",
                          hasThemeBackground 
                            ? "bg-white/60 backdrop-blur-sm border border-white/20" 
                            : "bg-gray-100 dark:bg-gray-700"
                        )}>
                          {item.product_type === 'electronics' 
                            ? formatElectronicsType((item as any).electronics_type)
                            : productCategory}
                        </span>
                        {supplierName !== '-' && (
                          <div className="flex items-center gap-1">
                            <Warehouse className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                            <span className="text-xs text-gray-600 dark:text-gray-400">{supplierName}</span>
                          </div>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-gray-900 dark:text-white">
                          {formatAmount(productPrice)}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1">
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              stock === 0 ? "bg-gray-300 dark:bg-gray-600" : 
                              stock < 10 ? "bg-red-500" : 
                              stock < 30 ? "bg-yellow-500" : "bg-green-500"
                            )} />
                            <span className="text-sm text-gray-600 dark:text-gray-400">{stock} {stock === 0 ? t('items.noStock') : t('items.left')}</span>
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
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="fixed inset-0 bg-black backdrop-blur-sm z-[9998]"
              onClick={() => setSelectedItem(null)}
            />

            {/* Modal */}
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
                mass: 0.8,
              }}
              className="fixed bottom-0 left-0 right-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col z-[9999]"
              style={{
                paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
              }}
            >
              {/* Drag Handle */}
              <motion.div 
                className="flex justify-center pt-3 pb-4"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.3 }}
              >
                <motion.div
                  className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full"
                  whileHover={{ backgroundColor: '#9ca3af', scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                />
              </motion.div>

              {/* Title */}
              <div className="px-6 pb-6">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {selectedItem.product_type === 'clothes' 
                    ? (selectedItem as ClothesItem).name 
                    : ((selectedItem as any).product_name || (selectedItem as ProductItem).name)}
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {selectedItem.product_type === 'clothes' 
                    ? (selectedItem as ClothesItem).sku 
                    : ((selectedItem as any).sku || 'No SKU')}
                </p>
              </div>

              {/* Menu Items */}
              <div className="flex-1 overflow-y-auto px-6 pb-6">
                <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.2,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      onEdit(selectedItem, selectedItem.product_type);
                      setSelectedItem(null);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Edit className="w-6 h-6 text-gray-900 dark:text-white" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-gray-900 dark:text-white">{t('items.editProduct')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('items.updateItemDetails')}</span>
                      </div>
                    </div>
                  </motion.button>

                  <motion.button
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ 
                      delay: 0.25,
                      type: 'spring',
                      damping: 25,
                      stiffness: 300
                    }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      onDelete(selectedItem.id, selectedItem.product_type);
                      setSelectedItem(null);
                    }}
                    className="w-full flex items-center justify-between px-4 py-4 border-t border-gray-200 dark:border-gray-700"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 flex items-center justify-center">
                        <Trash2 className="w-6 h-6 text-red-600 dark:text-red-400" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-base font-semibold text-red-600 dark:text-red-400">{t('items.deleteProduct')}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{t('items.removeThisItemPermanently')}</span>
                      </div>
                    </div>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
};

