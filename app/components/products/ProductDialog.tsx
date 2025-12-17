import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Plus, X } from 'lucide-react';

type ClothesItem = Tables<'clothes'>;
type CustomCategory = Tables<'custom_categories'>;
type CustomCollectionType = Tables<'custom_collection_types'>;
type Supplier = Tables<'suppliers_locations'>;

// Define size options for each category
const sizeOptions = {
  "kids": ["2Y", "3Y", "4Y", "5Y", "6Y", "7Y", "8Y", "9Y", "10Y"],
  "shoes": ["6", "7", "8", "9", "10", "11", "12"],
  "numeric": ["36", "38", "40", "42", "44", "46"],
  "one_size": ["ONE SIZE"],
  "standard": ["XS", "S", "M", "L", "XL", "XXL"]
};

interface ProductDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item?: ClothesItem | null;
  onSuccess: () => void;
}

export const ProductDialog: React.FC<ProductDialogProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const isMobile = useIsMobile();
  const { theme, getThemeVideoPath } = useTheme();
  const [loading, setLoading] = useState(false);
  
  // Check if theme video is active on mobile
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = isMobile && videoPath && theme !== 'none';
  const [selectedSizeType, setSelectedSizeType] = useState<keyof typeof sizeOptions>('standard');
  const [selectedColor, setSelectedColor] = useState<string>('');
  
  // Custom categories state
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [showAddCategoryDialog, setShowAddCategoryDialog] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  // Custom collection types state
  const [customCollectionTypes, setCustomCollectionTypes] = useState<CustomCollectionType[]>([]);
  const [showAddCollectionTypeDialog, setShowAddCollectionTypeDialog] = useState(false);
  const [newCollectionTypeName, setNewCollectionTypeName] = useState('');
  
  // Suppliers state
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: '',
    item_type: '',
    gender: '',
    description: '',
    original_price: '',
    discount_percentage: '',
    sku: '',
    supplier_id: 'none',
    colors: [''],
    materials: [''],
    images: [''],
    is_on_sale: false,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    trending: false,
    stock_by_color_size: {} as Record<string, Record<string, number>>
  });

  // Fetch custom categories for the current brand
  const fetchCustomCategories = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('custom_categories')
        .select('*')
        .eq('brand_id', profile.brand_id);

      if (error) {
        console.error('Error fetching custom categories:', error);
        return;
      }

      setCustomCategories(data || []);
    } catch (error) {
      console.error('Error in fetchCustomCategories:', error);
    }
  };

  // Fetch custom collection types for the current brand
  const fetchCustomCollectionTypes = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('custom_collection_types')
        .select('*')
        .eq('brand_id', profile.brand_id);

      if (error) {
        console.error('Error fetching custom collection types:', error);
        return;
      }

      setCustomCollectionTypes(data || []);
    } catch (error) {
      console.error('Error in fetchCustomCollectionTypes:', error);
    }
  };

  // Fetch suppliers for the current brand
  const fetchSuppliers = async () => {
    if (!profile?.brand_id) return;

    try {
      const { data, error } = await supabase
        .from('suppliers_locations')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .eq('status', 'active')
        .order('supplier_name');

      if (error) {
        console.error('Error fetching suppliers:', error);
        return;
      }

      setSuppliers(data || []);
    } catch (error) {
      console.error('Error in fetchSuppliers:', error);
    }
  };

  // Load custom categories, collection types, and suppliers when dialog opens
  useEffect(() => {
    if (isOpen) {
      fetchCustomCategories();
      fetchCustomCollectionTypes();
      fetchSuppliers();
    }
  }, [isOpen, profile?.brand_id]);

  // Define category options based on gender (includes default + custom categories)
  const getCategoryOptions = (gender: string) => {
    const defaultCategories = (() => {
      switch (gender) {
        case 'Men':
          return [
            'T-Shirts',
            'Shirts (Casual & Formal)',
            'Jeans',
            'Joggers',
            'Hoodies & Sweatshirts'
          ];
        case 'Women':
          return [
            'Tops',
            'T-shirts',
            'Dresses',
            'Jeans & Trousers',
            'Skirts & Shorts',
            'Co-ords & Jumpsuits',
            'Outerwear (Jackets, Shrugs, Blazers)'
          ];
        case 'Children':
          return [
            'Tshirt',
            'Jeans',
            'Joggers & Pants',
            'Jackets',
            'Hoodies & Sweatshirt'
          ];
        default:
          return [];
      }
    })();

    // Add custom categories for the selected gender
    const customCategoriesForGender = customCategories
      .filter(cat => cat.gender === gender)
      .map(cat => cat.category_name);

    return [...defaultCategories, ...customCategoriesForGender];
  };

  // Define collection types (item_type options) - includes default + custom collection types
  const getCollectionTypes = () => {
    const defaultCollectionTypes = [
      'New Arrivals',
      'Best Sellers',
      'Western Fusion',
      'Street Style',
      'Work-Ready Fits',
      'Summer Essentials',
      'Party & Occasion Wear',
      'Holiday fits',
      'Casual fits',
      'Winter collection'
    ];

    // Add custom collection types
    const customCollectionTypeNames = customCollectionTypes.map(type => type.collection_type_name);

    return [...defaultCollectionTypes, ...customCollectionTypeNames];
  };

  // Handle adding a new custom category
  const handleAddCustomCategory = async () => {
    if (!newCategoryName.trim() || !profile?.brand_id || !formData.gender) {
      toast({
        title: "Error",
        description: "Please enter a category name and ensure gender is selected.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('custom_categories')
        .insert({
          brand_id: profile.brand_id,
          category_name: newCategoryName.trim(),
          gender: formData.gender
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast({
            title: "Category Already Exists",
            description: `The category "${newCategoryName}" already exists for ${formData.gender}.`,
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return;
      }

      // Add to local state
      setCustomCategories(prev => [...prev, data]);
      
      // Set the new category as selected
      setFormData(prev => ({ ...prev, category: newCategoryName.trim() }));
      
      // Reset dialog state
      setNewCategoryName('');
      setShowAddCategoryDialog(false);

      toast({
        title: "Category Added",
        description: `"${newCategoryName}" has been added as a custom category.`,
      });
    } catch (error) {
      console.error('Error adding custom category:', error);
      toast({
        title: "Error",
        description: "Failed to add custom category. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle adding a new custom collection type
  const handleAddCustomCollectionType = async () => {
    if (!newCollectionTypeName.trim() || !profile?.brand_id) {
      toast({
        title: "Error",
        description: "Please enter a collection type name.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('custom_collection_types')
        .insert({
          brand_id: profile.brand_id,
          collection_type_name: newCollectionTypeName.trim()
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast({
            title: "Collection Type Already Exists",
            description: `The collection type "${newCollectionTypeName}" already exists.`,
            variant: "destructive",
          });
        } else {
          throw error;
        }
        return;
      }

      // Add to local state
      setCustomCollectionTypes(prev => [...prev, data]);
      
      // Set the new collection type as selected
      setFormData(prev => ({ ...prev, item_type: newCollectionTypeName.trim() }));
      
      // Reset dialog state
      setNewCollectionTypeName('');
      setShowAddCollectionTypeDialog(false);

      toast({
        title: "Collection Type Added",
        description: `"${newCollectionTypeName}" has been added as a custom collection type.`,
      });
    } catch (error) {
      console.error('Error adding custom collection type:', error);
      toast({
        title: "Error",
        description: "Failed to add custom collection type. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Reset category when gender changes
  const handleGenderChange = (value: string) => {
    setFormData(prev => ({ 
      ...prev, 
      gender: value,
      category: '' // Reset category when gender changes
    }));
  };

  useEffect(() => {
    if (item) {
      // Determine the size type from the item's sizes_available
      let detectedSizeType: keyof typeof sizeOptions = 'standard';
      if (item.sizes_available) {
        const availableSizes = Object.keys(item.sizes_available)[0] as keyof typeof sizeOptions;
        if (availableSizes && sizeOptions[availableSizes]) {
          detectedSizeType = availableSizes;
        }
      }
      
      setSelectedSizeType(detectedSizeType);
      
      setFormData({
        name: item.name || '',
        brand: item.brand || '',
        category: item.category || '',
        item_type: item.item_type || '',
        gender: item.gender || '',
        description: item.description || '',
        original_price: item.original_price?.toString() || '',
        discount_percentage: item.discount_percentage?.toString() || '',
        sku: item.sku || '',
        supplier_id: item.supplier_id || 'none',
        colors: item.colors || [''],
        materials: item.materials || [''],
        images: item.images || [''],
        is_on_sale: item.is_on_sale || false,
        is_featured: item.is_featured || false,
        is_bestseller: item.is_bestseller || false,
        is_new: item.is_new || false,
        trending: item.trending || false,
        stock_by_color_size: (item.stock_by_color_size as Record<string, Record<string, number>>) || {}
      });
    } else {
      setSelectedSizeType('standard');
      setFormData({
        name: '',
        brand: '',
        category: '',
        item_type: '',
        gender: '',
        description: '',
        original_price: '',
        discount_percentage: '',
        sku: '',
        supplier_id: 'none',
        colors: [''],
        materials: [''],
        images: [''],
        is_on_sale: false,
        is_featured: false,
        is_bestseller: false,
        is_new: false,
        trending: false,
        stock_by_color_size: {}
      });
    }
  }, [item]);

  const handleArrayChange = (field: 'colors' | 'materials' | 'images', index: number, value: string) => {
    const newArray = [...formData[field]];
    newArray[index] = value;
    setFormData(prev => ({ ...prev, [field]: newArray }));
  };

  const addArrayField = (field: 'colors' | 'materials' | 'images') => {
    setFormData(prev => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeArrayField = (field: 'colors' | 'materials' | 'images', index: number) => {
    const newArray = formData[field].filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, [field]: newArray }));
  };

  const handleStockChange = (color: string, size: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setFormData(prev => ({
      ...prev,
      stock_by_color_size: {
        ...prev.stock_by_color_size,
        [color]: {
          ...(prev.stock_by_color_size[color] || {}),
          [size]: numValue
        }
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        throw new Error('Product name is required');
      }
      if (!formData.brand.trim()) {
        throw new Error('Brand is required');
      }
      if (!formData.category.trim()) {
        throw new Error('Category is required');
      }
      if (!formData.sku.trim()) {
        throw new Error('SKU is required');
      }

      // Validate original_price
      const originalPrice = parseFloat(formData.original_price);
      if (isNaN(originalPrice) || originalPrice < 0) {
        throw new Error('Original price must be a valid positive number');
      }

      // Validate discount_percentage (must be 0-100 per Supabase constraint)
      if (formData.discount_percentage) {
        const discountValue = parseInt(formData.discount_percentage);
        if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
          throw new Error('Discount percentage must be between 0 and 100');
        }
      }

      // Validate gender (must be 'Men', 'Women', or 'Children' if provided, per Supabase constraint)
      if (formData.gender && !['Men', 'Women', 'Children'].includes(formData.gender)) {
        throw new Error('Gender must be Men, Women, or Children');
      }

      // Validate colors and stock
      const validColors = formData.colors.filter(c => c.trim() !== '');
      if (validColors.length === 0) {
        throw new Error('Please add at least one color');
      }

      // Check if at least one size has stock for each color
      const hasStock = validColors.every(color => {
        const colorStock = formData.stock_by_color_size[color] || {};
        return Object.values(colorStock).some(stock => stock > 0);
      });

      if (!hasStock) {
        throw new Error('Please set stock quantities for at least one size per color');
      }

      const data = {
        name: formData.name,
        brand: formData.brand,
        category: formData.category,
        item_type: formData.item_type,
        gender: formData.gender || null,
        description: formData.description || null,
        original_price: originalPrice,
        discount_percentage: formData.discount_percentage ? parseInt(formData.discount_percentage) : null,
        sku: formData.sku,
        supplier_id: formData.supplier_id === 'none' ? null : formData.supplier_id,
        colors: validColors,
        materials: formData.materials.filter(m => m.trim() !== ''),
        images: formData.images.filter(i => i.trim() !== ''),
        is_on_sale: formData.is_on_sale,
        is_featured: formData.is_featured,
        is_bestseller: formData.is_bestseller,
        is_new: formData.is_new,
        trending: formData.trending,
        image_url: formData.images.find(img => img.trim() !== '') || null,
        sizes_available: {
          [selectedSizeType]: sizeOptions[selectedSizeType]
        },
        stock_by_color_size: formData.stock_by_color_size
      };

      let error;
      if (item) {
        const result = await supabase
          .from('clothes')
          .update(data)
          .eq('id', item.id);
        error = result.error;
      } else {
        const result = await supabase
          .from('clothes')
          .insert([data]);
        error = result.error;
      }

      if (error) throw error;

      // Close modal and trigger success callback
      onClose();
      onSuccess();
    } catch (error) {
      console.error('Error saving item:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save item",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
    <AnimatePresence>
      <motion.div 
        className="fixed inset-0 z-50 flex items-center justify-center w-full h-full font-sans pt-safe" 
        style={{background: 'rgba(50, 40, 80, 0.6)'}}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      >
        <motion.div
          onClick={(e) => e.stopPropagation()} 
          className="relative w-full max-w-3xl h-[90vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden" 
          style={{
            backgroundColor: '#fbfaff',
            backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)',
            backgroundSize: '25px 25px'
          }}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <button 
            onClick={onClose} 
            className="absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400" 
            aria-label="Close modal"
          >
            <X className="w-5 h-5 text-gray-700" />
          </button>

          <div className="flex-shrink-0 p-8 pb-4 pt-12">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">{item ? 'Edit Item' : 'Add New Item'}</h2>
              <p className="mt-1 text-sm text-gray-500" style={{ opacity: 0.7 }}>
                {item ? 'Update the item details below.' : 'Fill in the item details below.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-8 pb-4 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name" className="text-sm font-medium text-gray-700 mb-2 block">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                required
              />
            </div>
            <div>
              <Label htmlFor="brand" className="text-sm font-medium text-gray-700 mb-2 block">Brand *</Label>
              <Input
                id="brand"
                value={formData.brand}
                onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="gender" className="text-sm font-medium text-gray-700 mb-2 block">Gender *</Label>
              <Select 
                value={formData.gender} 
                onValueChange={handleGenderChange}
                required
              >
                <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Men">Men</SelectItem>
                  <SelectItem value="Women">Women</SelectItem>
                  <SelectItem value="Children">Children</SelectItem>
                  <SelectItem value="Unisex">Unisex</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="category" className="text-sm font-medium text-gray-700 mb-2 block">Category *</Label>
              {formData.gender ? (
                <Select 
                  value={formData.category} 
                  onValueChange={(value) => {
                    if (value === "__ADD_CUSTOM__") {
                      setShowAddCategoryDialog(true);
                    } else {
                      setFormData(prev => ({ ...prev, category: value }));
                    }
                  }} 
                  required
                >
                  <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {getCategoryOptions(formData.gender).map(category => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                    {formData.gender && (
                      <SelectItem 
                        key="add-custom" 
                        value="__ADD_CUSTOM__"
                      >
                        <div className="flex items-center gap-2 text-blue-600">
                          <Plus className="w-4 h-4" />
                          Add Custom Category
                        </div>
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  disabled
                  placeholder="Select gender first"
                  value=""
                  className="w-full h-11 px-4 rounded-xl border border-gray-200"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="item_type" className="text-sm font-medium text-gray-700 mb-2 block">Collection Type *</Label>
              <Select 
                value={formData.item_type} 
                onValueChange={(value) => {
                  if (value === "__ADD_CUSTOM_TYPE__") {
                    setShowAddCollectionTypeDialog(true);
                  } else {
                    setFormData(prev => ({ ...prev, item_type: value }));
                  }
                }} 
                required
              >
                <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                  <SelectValue placeholder="Select collection type" />
                </SelectTrigger>
                <SelectContent>
                  {getCollectionTypes().map(type => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                  <SelectItem 
                    key="add-custom-type" 
                    value="__ADD_CUSTOM_TYPE__"
                  >
                    <div className="flex items-center gap-2 text-blue-600">
                      <Plus className="w-4 h-4" />
                      Add Custom Type
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="supplier" className="text-sm font-medium text-gray-700 mb-2 block">Supplier (Optional)</Label>
              <Select 
                value={formData.supplier_id} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, supplier_id: value }))}
              >
                <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                  <SelectValue placeholder="Select supplier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Supplier</SelectItem>
                  {suppliers.map(supplier => (
                    <SelectItem key={supplier.id} value={supplier.id}>
                      {supplier.supplier_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="sku" className="text-sm font-medium text-gray-700 mb-2 block">SKU *</Label>
              <Input
                id="sku"
                value={formData.sku}
                onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                required
              />
            </div>
            <div>
              <Label htmlFor="original_price" className="text-sm font-medium text-gray-700 mb-2 block">Original Price *</Label>
              <Input
                id="original_price"
                type="number"
                step="0.01"
                value={formData.original_price}
                onChange={(e) => setFormData(prev => ({ ...prev, original_price: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="description" className="text-sm font-medium text-gray-700 mb-2 block">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="discount_percentage" className="text-sm font-medium text-gray-700 mb-2 block">Discount %</Label>
              <Input
                id="discount_percentage"
                type="number"
                value={formData.discount_percentage}
                onChange={(e) => setFormData(prev => ({ ...prev, discount_percentage: e.target.value }))}
                className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Colors</Label>
            {formData.colors.map((color, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={color}
                  onChange={(e) => handleArrayChange('colors', index, e.target.value)}
                  placeholder="Enter color"
                  className="flex-1 h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                />
                {formData.colors.length > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => removeArrayField('colors', index)}
                    className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => addArrayField('colors')}
              className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Color
            </Button>
          </div>

          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Materials</Label>
            {formData.materials.map((material, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={material}
                  onChange={(e) => handleArrayChange('materials', index, e.target.value)}
                  placeholder="Enter material"
                  className="flex-1 h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                />
                {formData.materials.length > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => removeArrayField('materials', index)}
                    className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => addArrayField('materials')}
              className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Material
            </Button>
          </div>

          <div>
            <Label className="text-sm font-medium text-gray-700 mb-2 block">Images</Label>
            {formData.images.map((image, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={image}
                  onChange={(e) => handleArrayChange('images', index, e.target.value)}
                  placeholder="Enter image URL"
                  className="flex-1 h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                />
                {formData.images.length > 1 && (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => removeArrayField('images', index)}
                    className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
                  >
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => addArrayField('images')}
              className="h-11 px-4 rounded-xl border border-gray-200 hover:bg-gray-50"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Image
            </Button>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-900">Flags</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_on_sale"
                  checked={formData.is_on_sale}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_on_sale: !!checked }))}
                />
                <Label htmlFor="is_on_sale" className="text-sm text-gray-700 cursor-pointer">On Sale</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_featured"
                  checked={formData.is_featured}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_featured: !!checked }))}
                />
                <Label htmlFor="is_featured" className="text-sm text-gray-700 cursor-pointer">Featured</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_bestseller"
                  checked={formData.is_bestseller}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_bestseller: !!checked }))}
                />
                <Label htmlFor="is_bestseller" className="text-sm text-gray-700 cursor-pointer">Bestseller</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_new"
                  checked={formData.is_new}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_new: !!checked }))}
                />
                <Label htmlFor="is_new" className="text-sm text-gray-700 cursor-pointer">New</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="trending"
                  checked={formData.trending}
                  onCheckedChange={(checked) => setFormData(prev => ({ ...prev, trending: !!checked }))}
                />
                <Label htmlFor="trending" className="text-sm text-gray-700 cursor-pointer">Trending</Label>
              </div>
            </div>
          </div>

          {/* Stock Management Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Stock Management</h3>
            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">Size Type</Label>
              <Select value={selectedSizeType} onValueChange={(value: keyof typeof sizeOptions) => setSelectedSizeType(value)}>
                <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                  <SelectValue placeholder="Select size type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard (XS-XXL)</SelectItem>
                  <SelectItem value="numeric">Numeric (36-46)</SelectItem>
                  <SelectItem value="shoes">Shoes (6-12)</SelectItem>
                  <SelectItem value="kids">Kids (2Y-10Y)</SelectItem>
                  <SelectItem value="one_size">One Size</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              <Label className="text-sm font-medium text-gray-700 mb-2 block">Stock by Color and Size</Label>
              <Tabs defaultValue={formData.colors[0] || ''} className="w-full">
                <TabsList className="w-full rounded-xl bg-gray-100 p-1">
                  {formData.colors.map((color, index) => (
                    color.trim() && (
                      <TabsTrigger key={index} value={color} className="flex-1 rounded-lg data-[state=active]:bg-white data-[state=active]:shadow-sm">
                        {color}
                      </TabsTrigger>
                    )
                  ))}
                </TabsList>
                {formData.colors.map((color, colorIndex) => (
                  color.trim() && (
                    <TabsContent key={colorIndex} value={color} className="mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        {sizeOptions[selectedSizeType].map((size) => (
                          <div key={size} className="space-y-2">
                            <Label className="text-xs font-medium text-gray-600">{size}</Label>
                            <Input
                              type="number"
                              min="0"
                              value={formData.stock_by_color_size[color]?.[size] || ''}
                              onChange={(e) => handleStockChange(color, size, e.target.value)}
                              placeholder="0"
                              className="h-10 text-sm rounded-lg border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                            />
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  )
                ))}
              </Tabs>
            </div>
          </div>
              </div>

            {/* Footer */}
            <div className="flex-shrink-0 w-full px-8 pb-8 pt-4 flex flex-col items-center">
              <div className="w-full max-w-xs flex gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={onClose}
                  className="flex-1 h-12 rounded-full border-gray-200 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading}
                  className="flex-1 h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-60 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block" />
                      Saving...
                    </>
                  ) : (
                    item ? 'Update Item' : 'Create Item'
                  )}
                </Button>
              </div>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>

      {/* Add Custom Category Dialog */}
      <Dialog open={showAddCategoryDialog} onOpenChange={setShowAddCategoryDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Custom Category</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="newCategoryName">Category Name *</Label>
              <Input
                id="newCategoryName"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Enter category name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomCategory();
                  }
                }}
              />
            </div>
            <div className="text-sm text-gray-600">
              This category will be added for {formData.gender} items.
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowAddCategoryDialog(false);
                setNewCategoryName('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddCustomCategory}
              disabled={!newCategoryName.trim()}
            >
              Add Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Custom Collection Type Dialog */}
      <Dialog open={showAddCollectionTypeDialog} onOpenChange={setShowAddCollectionTypeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Custom Collection Type</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="newCollectionTypeName">Collection Type Name *</Label>
              <Input
                id="newCollectionTypeName"
                value={newCollectionTypeName}
                onChange={(e) => setNewCollectionTypeName(e.target.value)}
                placeholder="Enter collection type name"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomCollectionType();
                  }
                }}
              />
            </div>
            <div className="text-sm text-gray-600">
              This collection type will be available for all items.
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowAddCollectionTypeDialog(false);
                setNewCollectionTypeName('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleAddCustomCollectionType}
              disabled={!newCollectionTypeName.trim()}
            >
              Add Collection Type
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
