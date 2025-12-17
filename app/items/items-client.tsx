'use client'

import React, { useState, useEffect, useCallback } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/app/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/app/components/ui/dropdown-menu';
import { Trash2, Edit, Search, Package, Plus, AlertCircle, RefreshCw, MoreHorizontal, Users, RotateCcw, Eye, Bell, History, Warehouse, ChevronUp, ChevronDown } from 'lucide-react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ProductDialog } from '@/app/components/products/ProductDialog';
import { OtherItemEditDialog } from '@/app/components/otheritems/OtherItemEditDialog';
import { ElectronicsEditDialog } from '@/app/components/electronics/ElectronicsEditDialog';
import { SuccessModal } from '@/app/components/common/SuccessModal';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useIsMobile } from '@/hooks/use-mobile';
import Image from 'next/image';
import { MobileItemsView } from '@/app/components/items/MobileItemsView';
import { MobileAddItemView } from '@/app/components/items/MobileAddItemView';

type ClothesItem = Tables<'clothes'>;
type ProductItem = Tables<'products'>;
type OtherItem = any; // Using any temporarily until types are regenerated
type Order = Tables<'orders'>;
type Supplier = Tables<'suppliers_locations'>;

// Unified product type that can be either clothes, electronics, or other
type UnifiedProduct = (ClothesItem & { product_type: 'clothes' }) | (ProductItem & { product_type: 'electronics' }) | (OtherItem & { product_type: 'other' });

const ItemsClient = () => {
  const { profile } = useAuth();
  const [items, setItems] = useState<ClothesItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [otherItems, setOtherItems] = useState<OtherItem[]>([]);
  const [productVariants, setProductVariants] = useState<Record<string, number>>({}); // product_id -> total stock (for electronics)
  const [otherItemsStock, setOtherItemsStock] = useState<Record<string, number>>({}); // product_id -> total stock (for other items)
  const [orders, setOrders] = useState<Order[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isOtherItemDialogOpen, setIsOtherItemDialogOpen] = useState(false);
  const [isElectronicsDialogOpen, setIsElectronicsDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ClothesItem | null>(null);
  const [selectedOtherItem, setSelectedOtherItem] = useState<OtherItem | null>(null);
  const [selectedElectronicsItem, setSelectedElectronicsItem] = useState<ProductItem | null>(null);
  const [showItemSuccessModal, setShowItemSuccessModal] = useState(false);
  const [itemSuccessMessage, setItemSuccessMessage] = useState('');
  const [showMobileAddView, setShowMobileAddView] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedProductType, setSelectedProductType] = useState<'all' | 'clothes' | 'electronics' | 'other'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [availableTypes, setAvailableTypes] = useState<string[]>([]);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const { toast } = useToast();

  const isMobile = useIsMobile();
  const { getCurrencySymbol, formatAmount } = useCurrency();
  const { theme, getThemeVideoPath } = useTheme();
  const router = useRouter();
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';

  // Simple, reliable data fetching
  const fetchItems = useCallback(async () => {
    if (!profile?.brand_id) {
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Fetching items for brand:', profile.brand_id);

      // Fetch all data in parallel (simplified approach)
      const [clothesResult, productsResult, otherItemsResult, ordersResult, suppliersResult] = await Promise.allSettled([
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('products')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('otheritems' as any)
          .select('*')
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('*')
          .eq('brand_id', profile.brand_id),
        supabase
          .from('suppliers_locations')
          .select('*')
          .eq('brand_id', profile.brand_id)
      ]);

      // Process clothes data
      if (clothesResult.status === 'fulfilled') {
        const { data: clothesData, error: clothesError } = clothesResult.value;
        if (clothesError) {
          console.error('Clothes fetch error:', clothesError);
        } else {
          setItems(clothesData || []);
        }
      } else {
        console.error('Failed to fetch clothes:', clothesResult.reason);
      }

      // Process products (electronics) data
      if (productsResult.status === 'fulfilled') {
        const { data: productsData, error: productsError } = productsResult.value;
        if (productsError) {
          console.error('Products fetch error:', productsError);
        } else {
          setProducts(productsData || []);
          
          // Fetch product variants for stock calculation
          if (productsData && productsData.length > 0) {
            const productIds = productsData.map(p => p.id);
            const { data: variantsData, error: variantsError } = await supabase
              .from('product_variants' as any)
              .select('product_id, stock_qty')
              .in('product_id', productIds);
            
            if (!variantsError && variantsData) {
              // Calculate total stock per product
              const stockMap: Record<string, number> = {};
              (variantsData as any[]).forEach((variant: any) => {
                const productId = variant.product_id;
                if (!stockMap[productId]) {
                  stockMap[productId] = 0;
                }
                stockMap[productId] += Number(variant.stock_qty) || 0;
              });
              setProductVariants(stockMap);
            }
          }
        }
      } else {
        console.error('Failed to fetch products:', productsResult.reason);
      }

      // Process other items data
      if (otherItemsResult.status === 'fulfilled') {
        const { data: otherItemsData, error: otherItemsError } = otherItemsResult.value;
        if (otherItemsError) {
          console.error('Other items fetch error:', otherItemsError);
        } else {
          setOtherItems(otherItemsData || []);
          
          // Fetch product variations for stock calculation (other items use product_variations table)
          if (otherItemsData && otherItemsData.length > 0) {
            const otherItemIds = otherItemsData.map(item => item.id);
            const { data: variationsData, error: variationsError } = await supabase
              .from('product_variations' as any)
              .select('product_id, stock_quantity')
              .eq('product_type', 'otheritems')
              .in('product_id', otherItemIds);
            
            if (!variationsError && variationsData) {
              // Calculate total stock per other item
              const stockMap: Record<string, number> = {};
              (variationsData as any[]).forEach((variation: any) => {
                const productId = variation.product_id;
                if (!stockMap[productId]) {
                  stockMap[productId] = 0;
                }
                stockMap[productId] += Number(variation.stock_quantity) || 0;
              });
              setOtherItemsStock(stockMap);
            }
          }
        }
      } else {
        console.error('Failed to fetch other items:', otherItemsResult.reason);
      }

      // Set up filters from clothes, products, and other items
      const allItems = [
        ...(clothesResult.status === 'fulfilled' ? (clothesResult.value.data || []) : []), 
        ...(productsResult.status === 'fulfilled' ? (productsResult.value.data || []) : []),
        ...(otherItemsResult.status === 'fulfilled' ? (otherItemsResult.value.data || []) : [])
      ];
      const distinctCategories = Array.from(
        new Set(allItems?.map((item: any) => item.category || item.product_category).filter((cat: any) => cat && cat.trim() !== ''))
      ) as string[];
      setAvailableTypes(['all']);
      setAvailableCategories(['all', ...distinctCategories]);

      // Process orders data
      if (ordersResult.status === 'fulfilled') {
        const { data: ordersData, error: ordersError } = ordersResult.value;
        if (ordersError) {
          console.error('Orders fetch error:', ordersError);
        } else {
          setOrders(ordersData || []);
        }
      }

      // Process suppliers data
      if (suppliersResult.status === 'fulfilled') {
        const { data: suppliersData, error: suppliersError } = suppliersResult.value;
        if (suppliersError) {
          console.error('Suppliers fetch error:', suppliersError);
        } else {
          setSuppliers(suppliersData || []);
        }
      }

      console.log('✅ Data fetch completed');
      
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch data');
      
      toast({
        title: "Error",
        description: "Failed to fetch data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [profile?.brand_id, toast]);

  // Effect to fetch data when auth is ready
  // CRITICAL FIX: Wait for profile to be loaded before fetching data
  useEffect(() => {
    if (profile?.brand_id) {
      console.log('📦 Items: Fetching data for brand:', profile.brand_id);
      fetchItems();
    } else {
      console.log('⏳ Items: Waiting for profile data...');
    }
  }, [profile?.brand_id, fetchItems]);

  // Auth is handled by OptimizedRouteProtection, no loading check needed here

  // Show error state with retry
  if (error && !loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Error Loading Items</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchItems} className="mr-2">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
            <Button variant="outline" onClick={() => router.refresh()}>
              Refresh Page
            </Button>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const handleDelete = async (id: string, productType?: 'clothes' | 'electronics' | 'other') => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      // Determine which table to delete from based on product type
      const tableName = productType === 'electronics' ? 'products' : productType === 'other' ? 'otheritems' : 'clothes';
      
      const { error } = await supabase
        .from(tableName as any)
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      fetchItems(); // Refresh data
      toast({
        title: "Success",
        description: "Item deleted successfully",
      });
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({
        title: "Error",
        description: "Failed to delete item",
        variant: "destructive"
      });
    }
  };

  const handleEdit = (item: ClothesItem | OtherItem | ProductItem, productType?: 'clothes' | 'electronics' | 'other') => {
    if (productType === 'other') {
      setSelectedOtherItem(item as OtherItem);
      setIsOtherItemDialogOpen(true);
    } else if (productType === 'electronics') {
      setSelectedElectronicsItem(item as ProductItem);
      setIsElectronicsDialogOpen(true);
    } else {
      setSelectedItem(item as ClothesItem);
      setIsDialogOpen(true);
    }
  };

  const getStockStatus = (item: UnifiedProduct) => {
    const stock = getTotalStock(item);
    if (stock === 0) return { status: 'Out of Stock', color: 'bg-red-100 text-red-800' };
    if (stock < 10) return { status: 'Low Stock', color: 'bg-yellow-100 text-yellow-800' };
    return { status: 'In Stock', color: 'bg-green-100 text-green-800' };
  };

  const getTotalStock = (item: UnifiedProduct): number => {
    let total = 0;
    
    try {
      if (item.product_type === 'clothes') {
        const clothesItem = item as ClothesItem;
        // Check if item uses custom variations
        const customVariations = clothesItem.custom_variations as any[];
        
        if (customVariations && Array.isArray(customVariations) && customVariations.length > 0) {
          // Calculate stock from custom variations
          customVariations.forEach((variation) => {
            total += Number(variation.quantity) || 0;
          });
        } else if (clothesItem.stock_by_color_size) {
          // Calculate stock from traditional color/size structure
          Object.values(clothesItem.stock_by_color_size).forEach((colorStock) => {
            if (typeof colorStock === 'object' && colorStock !== null) {
              Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                total += Number(stock) || 0;
              });
            }
          });
        }
      } else if (item.product_type === 'electronics') {
        // For electronics, stock is calculated from product_variants
        const productItem = item as ProductItem;
        total = productVariants[productItem.id] || 0;
      } else if (item.product_type === 'other') {
        // For other items, stock can come from multiple sources - calculate total from all sources:
        // 1. product_variations table (primary source - this is where stock is typically stored)
        // 2. stock_by_color_size (if present)
        // 3. custom_variations (if present)
        const otherItem = item as OtherItem;
        
        // Start with stock from product_variations table (this is the main source for other items)
        total = otherItemsStock[otherItem.id] || 0;
        
        // Also add stock from stock_by_color_size if present
        if (otherItem.stock_by_color_size) {
          Object.values(otherItem.stock_by_color_size).forEach((colorStock) => {
            if (typeof colorStock === 'object' && colorStock !== null) {
              Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
                total += Number(stock) || 0;
              });
            }
          });
        }
        
        // Also add stock from custom_variations if present
        const customVariations = otherItem.custom_variations as any[];
        if (customVariations && Array.isArray(customVariations) && customVariations.length > 0) {
          customVariations.forEach((variation) => {
            total += Number(variation.quantity) || 0;
          });
        }
      }
    } catch (error) {
      console.error('Error calculating stock for', item.product_type === 'clothes' ? (item as ClothesItem).name : ((item as any).product_name || (item as any).name || 'product'), error);
    }
    
    return total;
  };

  const getStockProgress = (stock: number) => {
    // Define stock levels for progress calculation
    const maxStock = 100; // Consider 100+ as full stock
    const percentage = Math.min((stock / maxStock) * 100, 100);
    
    // Determine color based on stock level
    let progressColor = '';
    if (stock === 0) {
      progressColor = 'bg-gray-300';
    } else if (stock < 10) {
      progressColor = 'bg-red-500';
    } else if (stock < 30) {
      progressColor = 'bg-yellow-500';
    } else {
      progressColor = 'bg-green-500';
    }
    
    return { percentage, progressColor };
  };

  const getSupplierName = (supplierId: string | null): string => {
    if (!supplierId) return '-';
    const supplier = suppliers.find(s => s.id === supplierId);
    return supplier?.supplier_name || '-';
  };

  // Create unified items array with product type markers
  const unifiedItems: UnifiedProduct[] = [
    ...items.map(item => ({ ...item, product_type: 'clothes' as const })),
    ...products.map(item => ({ ...item, product_type: 'electronics' as const })),
    ...otherItems.map(item => ({ ...item, product_type: 'other' as const }))
  ];

  // Filter items
  const filteredItems = unifiedItems.filter(item => {
    const matchesSearch = (item.product_type === 'clothes' ? (item as ClothesItem).name : 
                          item.product_type === 'other' ? ((item as any).name || '') :
                          ((item as any).product_name || ''))?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (item.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProductType = selectedProductType === 'all' || item.product_type === selectedProductType;
    const matchesType = selectedType === 'all';
    const matchesCategory = selectedCategory === 'all' || 
                           (item.product_type === 'clothes' ? (item as ClothesItem).category === selectedCategory : 
                            item.product_type === 'electronics' ? ((item as any).product_category || (item as any).electronics_type) === selectedCategory : 
                            item.product_type === 'other' ? ((item as any).category) === selectedCategory : false);
    const matchesGender = selectedGender === 'all';
    
    return matchesSearch && matchesProductType && matchesType && matchesCategory && matchesGender;
  });

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  if (isMobile) {
    return (
      <>
        {!showMobileAddView ? (
          <MobileItemsView
            items={currentItems}
            loading={loading}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedCategory={selectedCategory}
            setSelectedCategory={setSelectedCategory}
            availableCategories={availableCategories}
            selectedProductType={selectedProductType}
            setSelectedProductType={setSelectedProductType}
            onEdit={(item, productType) => handleEdit(item as any, productType)}
            onDelete={handleDelete}
            onAddNew={() => setShowMobileAddView(true)}
            onSuppliers={() => router.push('/suppliers')}
            formatAmount={formatAmount}
            getCurrencySymbol={getCurrencySymbol}
            getSupplierName={getSupplierName}
            getTotalStock={getTotalStock}
          />
        ) : (
          <MobileAddItemView
            onClose={() => setShowMobileAddView(false)}
            onSuccess={() => {
              fetchItems();
              setShowMobileAddView(false);
            }}
          />
        )}
        <ProductDialog
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          item={selectedItem}
          onSuccess={() => {
            fetchItems();
            setIsDialogOpen(false);
            setItemSuccessMessage('Item updated successfully');
            setTimeout(() => setShowItemSuccessModal(true), 100);
          }}
        />
        <OtherItemEditDialog
          isOpen={isOtherItemDialogOpen}
          onClose={() => setIsOtherItemDialogOpen(false)}
          item={selectedOtherItem}
          onSuccess={() => {
            fetchItems();
            setIsOtherItemDialogOpen(false);
            setItemSuccessMessage('Item updated successfully');
            setTimeout(() => setShowItemSuccessModal(true), 100);
          }}
        />
        <ElectronicsEditDialog
          isOpen={isElectronicsDialogOpen}
          onClose={() => setIsElectronicsDialogOpen(false)}
          item={selectedElectronicsItem}
          onSuccess={() => {
            fetchItems();
            setIsElectronicsDialogOpen(false);
            setItemSuccessMessage('Item updated successfully');
            setTimeout(() => setShowItemSuccessModal(true), 100);
          }}
        />
        <SuccessModal
          isOpen={showItemSuccessModal}
          title="Item Updated Successfully"
          description={itemSuccessMessage}
          onClose={() => setShowItemSuccessModal(false)}
        />
      </>
    );
  }


  return (
    <AdminLayout>
      <div className={`p-4 sm:p-6 lg:p-8 min-h-screen font-sans ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50'}`}>
        <div className="max-w-7xl mx-auto">
          {/* Clean Header Section */}
          <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Products</h1>
              <p className="text-sm text-gray-500 mt-1">Manage your inventory</p>
            </div>
            <div className="flex items-center space-x-2 mt-4 sm:mt-0">
              <Button 
                variant="outline" 
                onClick={() => router.push('/suppliers')}
                className="px-4 py-2 rounded-full bg-white text-gray-700 hover:bg-gray-100"
              >
                <Users className="w-4 h-4 mr-2" />
                Manage Suppliers
              </Button>
              <Button 
                onClick={() => router.push('/items/add')}
                className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </div>
          </header>

          {/* Stats Cards - Inspired by Customers Page */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-2xl flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Total Products</p>
                <div className="flex items-center text-sm text-blue-500">
                  <Package size={16} className="mr-1" />
                  <span>{filteredItems.length}</span>
                </div>
              </div>
              <p className="text-3xl font-bold mt-2">{filteredItems.length}</p>
              <p className="text-xs text-gray-400 mt-1">All inventory items</p>
            </div>
            
            <div className="bg-white p-4 rounded-2xl flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">In Stock</p>
                <div className="flex items-center text-sm text-green-500">
                  <ChevronUp size={16} className="mr-1" />
                  <span>{((filteredItems.filter(item => getTotalStock(item) > 10).length / Math.max(filteredItems.length, 1)) * 100).toFixed(0)}%</span>
                </div>
              </div>
              <p className="text-3xl font-bold mt-2">{filteredItems.filter(item => getTotalStock(item) > 10).length}</p>
              <p className="text-xs text-gray-400 mt-1">Products available</p>
            </div>
            
            <div className="bg-white p-4 rounded-2xl flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Low Stock</p>
                <div className="flex items-center text-sm text-orange-500">
                  <AlertCircle size={16} className="mr-1" />
                  <span>{((filteredItems.filter(item => {
                    const stock = getTotalStock(item);
                    return stock > 0 && stock <= 10;
                  }).length / Math.max(filteredItems.length, 1)) * 100).toFixed(0)}%</span>
                </div>
              </div>
              <p className="text-3xl font-bold mt-2">{filteredItems.filter(item => {
                const stock = getTotalStock(item);
                return stock > 0 && stock <= 10;
              }).length}</p>
              <p className="text-xs text-gray-400 mt-1">Needs reorder</p>
            </div>
            
            <div className="bg-white p-4 rounded-2xl flex-1">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-500">Out of Stock</p>
                <div className="flex items-center text-sm text-red-500">
                  <ChevronDown size={16} className="mr-1" />
                  <span>{((filteredItems.filter(item => getTotalStock(item) === 0).length / Math.max(filteredItems.length, 1)) * 100).toFixed(0)}%</span>
                </div>
              </div>
              <p className="text-3xl font-bold mt-2">{filteredItems.filter(item => getTotalStock(item) === 0).length}</p>
              <p className="text-xs text-gray-400 mt-1">Urgent action needed</p>
            </div>
          </div>
          
          {/* Product List Section - Inspired by Customers Page */}
          <div className="bg-white rounded-2xl overflow-hidden">
            <div className="p-4 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800">Product List</h2>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Search..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-1.5 rounded-full text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none border-0 outline-none" 
                  />
                </div>
                <Select value={selectedProductType} onValueChange={setSelectedProductType}>
                  <SelectTrigger className="w-[140px] rounded-full text-sm">
                    <SelectValue placeholder="Product Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="clothes">Clothing</SelectItem>
                    <SelectItem value="electronics">Electronics</SelectItem>
                    <SelectItem value="other">Other Items</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-[140px] rounded-full text-sm">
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
                <button 
                  onClick={fetchItems}
                  className="flex items-center px-3 py-1.5 rounded-full bg-white text-gray-600 hover:bg-gray-100 text-sm"
                >
                  <RefreshCw size={14} className="mr-2" />
                  Refresh
                </button>
              </div>
            </div>
            
            {/* Table */}
            {loading ? (
              <div className="text-center py-10">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-500">Loading products...</p>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-10 text-gray-500">
                {searchTerm ? 'No products found matching your search.' : 'No products available. Add your first product to get started.'}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left text-gray-500">
                    <thead className="bg-gray-50 text-xs text-gray-700 uppercase">
                      <tr>
                        <th scope="col" className="px-6 py-3">Product</th>
                        <th scope="col" className="px-6 py-3">SKU</th>
                        <th scope="col" className="px-6 py-3">Category</th>
                        <th scope="col" className="px-6 py-3">Supplier</th>
                        <th scope="col" className="px-6 py-3">Stock Level</th>
                        <th scope="col" className="px-6 py-3">Unit Price</th>
                        <th scope="col" className="px-6 py-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                    {currentItems.map((item) => {
                      const stockStatus = getStockStatus(item);
                      const stock = getTotalStock(item);
                      const supplierId = item.product_type === 'clothes' 
                        ? (item as ClothesItem).supplier_id 
                        : ((item as any).supplier_id);
                      const supplierName = getSupplierName(supplierId || null);
                      const { percentage, progressColor } = getStockProgress(stock);
                      
                      // Handle product images - electronics can have objects in product_images
                      const productImage = item.product_type === 'clothes'
                        ? (item as ClothesItem).image_url
                        : (() => {
                            const firstImage = (item as any).product_images?.[0];
                            if (!firstImage) return null;
                            const imageUrl = typeof firstImage === 'string' 
                              ? firstImage 
                              : (firstImage?.url || firstImage?.image_url || null);
                            console.log('Electronics product image:', { 
                              productName: (item as any).product_name, 
                              firstImage, 
                              imageUrl 
                            });
                            return imageUrl;
                          })();
                      
                      console.log('Final product image for', 
                        item.product_type === 'clothes' ? (item as ClothesItem).name : ((item as any).product_name || 'Product'), 
                        ':', productImage);
                      
                      return (
                        <tr key={item.id} className="bg-white hover:bg-gray-50">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center flex-shrink-0">
                                {productImage ? (
                                  <Image 
                                    src={productImage}
                                    alt={item.product_type === 'clothes' 
                                      ? (item as ClothesItem).name 
                                      : ((item as any).product_name || 'Product')}
                                    width={40}
                                    height={40}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Package className="w-5 h-5 text-gray-400" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <div className="text-base font-semibold text-gray-800 truncate">
                                    {item.product_type === 'clothes' 
                                      ? (item as ClothesItem).name 
                                      : ((item as any).product_name || (item as any).name || 'Product')}
                                  </div>
                                  {item.product_type && (
                                    <Badge variant="outline" className="text-xs shrink-0">
                                      {item.product_type === 'clothes' ? 'Clothing' : 
                                       item.product_type === 'electronics' ? 'Electronics' : 'Other'}
                                    </Badge>
                                  )}
                                </div>
                                <div className="font-normal text-gray-500 text-xs truncate">
                                  {item.description || 'No description'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-mono text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                              {item.product_type === 'clothes' 
                                ? (item as ClothesItem).sku || 'N/A' 
                                : ((item as any).sku || 'N/A')}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-sm text-gray-900">
                              {item.product_type === 'clothes' 
                                ? (item as ClothesItem).category || 'Uncategorized' 
                                : ((item as any).product_category || (item as any).electronics_type || 'Uncategorized')}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Warehouse className="w-4 h-4 text-blue-600" />
                              <span className="text-sm text-gray-900">{supplierName}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="space-y-2 min-w-[200px]">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold text-gray-900">{stock}</span>
                                  <span className="text-xs text-gray-500">units</span>
                                </div>
                                <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                                  stock === 0 ? 'bg-gray-100 text-gray-600' :
                                  stock < 10 ? 'bg-red-100 text-red-700' :
                                  stock < 30 ? 'bg-orange-100 text-orange-700' :
                                  'bg-green-100 text-green-700'
                                }`}>
                                  {stock === 0 ? 'Out' : stock < 10 ? 'Low' : stock < 30 ? 'Med' : 'High'}
                                </span>
                              </div>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-gray-200 cursor-help">
                                      <div 
                                        className={`h-full transition-all duration-500 ${progressColor}`}
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{stock} units ({percentage.toFixed(1)}% capacity)</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-medium">
                              {formatAmount(item.product_type === 'clothes' 
                                ? (item as ClothesItem).original_price || 0 
                                : ((item as any).base_price || 0))}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {(item.product_type === 'clothes' || item.product_type === 'other') && (
                                  <DropdownMenuItem onClick={() => handleEdit(item as any, item.product_type)}>
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Product
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem>
                                  <RotateCcw className="mr-2 h-4 w-4" />
                                  Reorder Stock
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Eye className="mr-2 h-4 w-4" />
                                  Audit Stock
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <Bell className="mr-2 h-4 w-4" />
                                  Set Alert
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                  <History className="mr-2 h-4 w-4" />
                                  Stock History
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleDelete(item.id, item.product_type)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Product Dialog */}
      <ProductDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        item={selectedItem}
        onSuccess={() => {
          fetchItems();
          setIsDialogOpen(false);
          setItemSuccessMessage('Item updated successfully');
          setTimeout(() => setShowItemSuccessModal(true), 100);
        }}
      />
      
      {/* Other Item Edit Dialog */}
      <OtherItemEditDialog
        isOpen={isOtherItemDialogOpen}
        onClose={() => setIsOtherItemDialogOpen(false)}
        item={selectedOtherItem}
        onSuccess={() => {
          fetchItems();
          setIsOtherItemDialogOpen(false);
          setItemSuccessMessage('Item updated successfully');
          setTimeout(() => setShowItemSuccessModal(true), 100);
        }}
      />
      <ElectronicsEditDialog
        isOpen={isElectronicsDialogOpen}
        onClose={() => setIsElectronicsDialogOpen(false)}
        item={selectedElectronicsItem}
        onSuccess={() => {
          fetchItems();
          setIsElectronicsDialogOpen(false);
          setItemSuccessMessage('Item updated successfully');
          setTimeout(() => setShowItemSuccessModal(true), 100);
        }}
      />
      <SuccessModal
        isOpen={showItemSuccessModal}
        title="Item Updated Successfully"
        description={itemSuccessMessage}
        onClose={() => setShowItemSuccessModal(false)}
      />
    </AdminLayout>
  );
};

export default ItemsClient;