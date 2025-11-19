'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, 
  ChevronRight,
  Upload, 
  X, 
  Plus,
  Check,
  Package,
  Tag,
  DollarSign,
  Palette,
  Ruler,
  Image as ImageIcon,
  Sparkles,
  Loader2
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import { useOnboarding } from '@/hooks/use-onboarding';
import { CustomVariationManager, CustomVariation } from './CustomVariationManager';
import { Tables } from '@/integrations/supabase/types';
import MobileElectronicsAddItem from '@/app/components/electronics/MobileElectronicsAddItem';
import MobileOtherItemsAddView from '@/app/components/otheritems/MobileOtherItemsAddView';

type CustomCategory = Tables<'custom_categories'>;
type CustomCollectionType = Tables<'custom_collection_types'>;
type Supplier = Tables<'suppliers_locations'>;

const sizeOptions = {
  "kids": ["2Y", "3Y", "4Y", "5Y", "6Y", "7Y", "8Y", "9Y", "10Y"],
  "shoes": ["6", "7", "8", "9", "10", "11", "12"],
  "numeric": ["36", "38", "40", "42", "44", "46"],
  "one_size": ["ONE SIZE"],
  "standard": ["XS", "S", "M", "L", "XL", "XXL"]
};

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

interface MobileAddItemViewProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export const MobileAddItemView: React.FC<MobileAddItemViewProps> = ({ onClose, onSuccess }) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { getCurrencySymbol, formatAmount } = useCurrency();
  const { triggerSuccess } = useHapticFeedback();
  const { updateStep } = useOnboarding();

  // Product type selection
  const [productType, setProductType] = useState<'clothes' | 'electronics' | 'other' | null>(null);

  // Steps
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);

  // Dialogs
  const [showAddCategoryDialog, setShowAddCategoryDialog] = useState(false);
  const [showAddCollectionTypeDialog, setShowAddCollectionTypeDialog] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCollectionTypeName, setNewCollectionTypeName] = useState('');

  // Complex pricing
  const [enableComplexPricing, setEnableComplexPricing] = useState(false);
  const [wholesalePrice, setWholesalePrice] = useState<string>('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [profitMargin, setProfitMargin] = useState<number>(0);

  // VAT
  const [enableStandardVAT, setEnableStandardVAT] = useState(false);
  const [enableCustomVAT, setEnableCustomVAT] = useState(false);
  const [vatType, setVatType] = useState<'inclusive' | 'exclusive' | null>(null);
  const [customVATPercentage, setCustomVATPercentage] = useState<string>('');

  // Form data
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: '',
    item_type: 'T-Shirts',
    gender: 'Men',
    description: '',
    original_price: '',
    discount_percentage: '',
    sku: '',
    supplier_id: 'none',
    colors: ['Black'],
    materials: ['Cotton'],
    is_on_sale: false,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    trending: false,
    stock_by_color_size: {} as Record<string, Record<string, number>>
  });

  // State
  const [loading, setLoading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedSizeType, setSelectedSizeType] = useState<keyof typeof sizeOptions>('standard');
  const [useCustomVariations, setUseCustomVariations] = useState(false);
  const [customVariations, setCustomVariations] = useState<CustomVariation[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>([]);
  const [customCollectionTypes, setCustomCollectionTypes] = useState<CustomCollectionType[]>([]);

  // Fetch data
  useEffect(() => {
    if (profile?.brand_id) {
      fetchSuppliers();
      fetchCustomCategories();
      fetchCustomCollectionTypes();
    }
  }, [profile?.brand_id]);

  const fetchSuppliers = async () => {
    if (!profile?.brand_id) return;
    const { data } = await supabase
      .from('suppliers_locations')
      .select('*')
      .eq('brand_id', profile.brand_id)
      .eq('status', 'active')
      .order('supplier_name');
    if (data) setSuppliers(data);
  };

  const fetchCustomCategories = async () => {
    if (!profile?.brand_id) return;
    const { data } = await supabase
      .from('custom_categories')
      .select('*')
      .eq('brand_id', profile.brand_id);
    if (data) setCustomCategories(data);
  };

  const fetchCustomCollectionTypes = async () => {
    if (!profile?.brand_id) return;
    const { data } = await supabase
      .from('custom_collection_types')
      .select('*')
      .eq('brand_id', profile.brand_id);
    if (data) setCustomCollectionTypes(data);
  };

  const steps = [
    { id: 'basic', label: 'Basic Info', icon: Package },
    { id: 'details', label: 'Details', icon: Tag },
    { id: 'media', label: 'Images', icon: ImageIcon },
    { id: 'pricing', label: 'Pricing', icon: DollarSign },
    { id: 'stock', label: 'Stock', icon: Ruler }
  ];

  const getCategoryOptions = (gender: string) => {
    // If no gender selected, return all categories from all genders
    if (!gender) {
      const allDefaultCategories = [
        // Men
        'T-Shirts',
        'Shirts (Casual & Formal)',
        'Jeans',
        'Joggers',
        'Hoodies & Sweatshirts',
        // Women
        'Tops',
        'T-shirts',
        'Dresses',
        'Jeans & Trousers',
        'Skirts & Shorts',
        'Co-ords & Jumpsuits',
        'Outerwear (Jackets, Shrugs, Blazers)',
        // Children
        'Tshirt',
        'Joggers & Pants',
        'Jackets',
        'Hoodies & Sweatshirt',
        // General categories
        'Accessories',
        'Electronics',
        'Books',
        'Toys',
        'Home & Living',
        'Sports & Outdoors',
        'Beauty & Personal Care',
        'Other'
      ];

      // Add all custom categories regardless of gender
      const allCustomCategories = customCategories.map(cat => cat.category_name);

      return Array.from(new Set([...allDefaultCategories, ...allCustomCategories])); // Remove duplicates
    }

    const defaultCategories = (() => {
      switch (gender) {
        case 'Men':
          return ['T-Shirts', 'Shirts (Casual & Formal)', 'Jeans', 'Joggers', 'Hoodies & Sweatshirts'];
        case 'Women':
          return ['Tops', 'T-shirts', 'Dresses', 'Jeans & Trousers', 'Skirts & Shorts', 'Co-ords & Jumpsuits', 'Outerwear (Jackets, Shrugs, Blazers)'];
        case 'Children':
          return ['Tshirt', 'Jeans', 'Joggers & Pants', 'Jackets', 'Hoodies & Sweatshirt'];
        default:
          return [];
      }
    })();
    const customCategoriesForGender = customCategories
      .filter(cat => cat.gender === gender)
      .map(cat => cat.category_name);
    return [...defaultCategories, ...customCategoriesForGender];
  };

  const getCollectionTypes = () => {
    const defaultTypes = ['New Arrivals', 'Best Sellers', 'Western Fusion', 'Street Style', 'Work-Ready Fits', 'Summer Essentials', 'Party & Occasion Wear', 'Holiday fits', 'Casual fits', 'Winter collection'];
    const customTypes = customCollectionTypes.map(type => type.collection_type_name);
    return [...defaultTypes, ...customTypes];
  };

  // Calculate profit margin
  const calculateProfitMargin = (wholesale: string, selling: string) => {
    const wholesaleNum = parseFloat(wholesale);
    const sellingNum = parseFloat(selling);
    
    if (isNaN(wholesaleNum) || isNaN(sellingNum) || wholesaleNum === 0) {
      return 0;
    }
    
    return ((sellingNum - wholesaleNum) / wholesaleNum) * 100;
  };

  // Handle wholesale price change
  const handleWholesalePriceChange = (value: string) => {
    setWholesalePrice(value);
    if (sellingPrice) {
      const margin = calculateProfitMargin(value, sellingPrice);
      setProfitMargin(margin);
    }
  };

  // Handle selling price change
  const handleSellingPriceChange = (value: string) => {
    setSellingPrice(value);
    if (wholesalePrice) {
      const margin = calculateProfitMargin(wholesalePrice, value);
      setProfitMargin(margin);
    }
    // Also update the original_price in formData
    setFormData(prev => ({ ...prev, original_price: value }));
  };

  // Add custom category
  const handleAddCustomCategory = async () => {
    if (!newCategoryName.trim() || !profile?.brand_id) {
      toast({
        title: "Error",
        description: "Please enter a category name.",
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
          gender: formData.gender || null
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

      setCustomCategories(prev => [...prev, data]);
      setFormData(prev => ({ ...prev, category: newCategoryName.trim() }));
      setNewCategoryName('');
      setShowAddCategoryDialog(false);

      toast({
        title: "Category Added",
        description: `"${newCategoryName}" has been added.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add custom category.",
        variant: "destructive",
      });
    }
  };

  // Add custom collection type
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

      setCustomCollectionTypes(prev => [...prev, data]);
      setFormData(prev => ({ ...prev, item_type: newCollectionTypeName.trim() }));
      setNewCollectionTypeName('');
      setShowAddCollectionTypeDialog(false);

      toast({
        title: "Collection Type Added",
        description: `"${newCollectionTypeName}" has been added.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to add custom collection type.",
        variant: "destructive",
      });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (uploadedImages.length + files.length > 5) {
      toast({
        title: "Error",
        description: "Maximum 5 images allowed",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    const newImageUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        if (file.size > 4 * 1024 * 1024) {
          toast({
            title: "Error",
            description: `${file.name} is too large. Max 4MB.`,
            variant: "destructive"
          });
          continue;
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `products/${fileName}`;

        const { data, error } = await supabase.storage
          .from('productupload')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (error) {
          console.error('Upload error:', error);
          continue;
        }

        const { data: urlData } = supabase.storage
          .from('productupload')
          .getPublicUrl(filePath);

        if (urlData?.publicUrl) {
          newImageUrls.push(urlData.publicUrl);
        }
      }

      if (newImageUrls.length > 0) {
        setUploadedImages(prev => [...prev, ...newImageUrls]);
        toast({
          title: "Success",
          description: `${newImageUrls.length} image(s) uploaded`
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Upload failed",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeImage = async (index: number) => {
    const imageUrl = uploadedImages[index];
    const urlParts = imageUrl.split('/storage/v1/object/public/productupload/');
    if (urlParts.length === 2) {
      const filePath = urlParts[1];
      await supabase.storage.from('productupload').remove([filePath]);
    }
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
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

  const handleSubmit = async () => {
    setLoading(true);

    try {
      const validColors = formData.colors.filter(c => c.trim() !== '');
      
      if (useCustomVariations) {
        if (customVariations.length === 0) {
          throw new Error('Please add at least one custom variation');
        }
      } else {
        if (validColors.length === 0) {
          throw new Error('Please add at least one color');
        }
        const hasStock = validColors.every(color => {
          const colorStock = formData.stock_by_color_size[color] || {};
          return Object.values(colorStock).some(stock => stock > 0);
        });
        if (!hasStock) {
          throw new Error('Please set stock quantities');
        }
      }

      if (!formData.name.trim() || !formData.brand.trim() || !formData.category.trim() || !formData.sku.trim()) {
        throw new Error('Please fill all required fields');
      }

      if (!profile?.brand_id) {
        throw new Error('You must have a brand to create products');
      }

      // Calculate base price (before VAT adjustments)
      let basePrice = enableComplexPricing ? (parseFloat(sellingPrice) || 0) : (parseFloat(formData.original_price) || 0);
      
      // Calculate VAT percentage
      let vatPercentage: number | null = null;
      if (enableStandardVAT) {
        vatPercentage = 15;
      } else if (enableCustomVAT && customVATPercentage) {
        vatPercentage = parseFloat(customVATPercentage);
      }

      // Apply inclusive VAT to price if selected
      let finalPrice = basePrice;
      if (vatType === 'inclusive' && vatPercentage) {
        // For inclusive VAT, add VAT to the base price
        finalPrice = basePrice * (1 + vatPercentage / 100);
      }

      const itemData = {
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        brand_id: profile.brand_id,
        category: formData.category.trim(),
        item_type: formData.item_type.trim(),
        gender: formData.gender || null,
        description: formData.description.trim() || null,
        original_price: finalPrice, // Use final price with VAT if inclusive
        discount_percentage: parseInt(formData.discount_percentage) || null,
        sku: formData.sku.trim(),
        supplier_id: formData.supplier_id === 'none' ? null : formData.supplier_id,
        wholesale_price: enableComplexPricing && wholesalePrice ? parseFloat(wholesalePrice) : null,
        selling_price: enableComplexPricing && sellingPrice ? (vatType === 'inclusive' && vatPercentage ? parseFloat(sellingPrice) * (1 + vatPercentage / 100) : parseFloat(sellingPrice)) : null,
        profit_margin: enableComplexPricing ? profitMargin : null,
        cost_analysis: enableComplexPricing ? {
          wholesale_price: parseFloat(wholesalePrice) || 0,
          selling_price: vatType === 'inclusive' && vatPercentage ? (parseFloat(sellingPrice) || 0) * (1 + vatPercentage / 100) : (parseFloat(sellingPrice) || 0),
          profit_margin: profitMargin,
          profit_amount: (vatType === 'inclusive' && vatPercentage ? (parseFloat(sellingPrice) || 0) * (1 + vatPercentage / 100) : (parseFloat(sellingPrice) || 0)) - (parseFloat(wholesalePrice) || 0),
          calculated_at: new Date().toISOString()
        } : null,
        vat: vatPercentage,
        vat_inclusive: vatType ? (vatType === 'inclusive' ? 'yes' : 'no') : null,
        colors: validColors.length > 0 ? validColors : ['Black'],
        materials: formData.materials.filter(m => m.trim() !== '').length > 0 
          ? formData.materials.filter(m => m.trim() !== '') 
          : ['Cotton'],
        images: uploadedImages.length > 0 ? uploadedImages : [],
        is_on_sale: formData.is_on_sale,
        is_featured: formData.is_featured,
        is_bestseller: formData.is_bestseller,
        is_new: formData.is_new,
        trending: formData.trending,
        image_url: uploadedImages.length > 0 ? uploadedImages[0] : null,
        sizes_available: {
          [selectedSizeType]: sizeOptions[selectedSizeType]
        },
        stock_by_color_size: formData.stock_by_color_size,
        custom_variations: (useCustomVariations ? customVariations : []) as any
      };

      const { error } = await supabase
        .from('clothes')
        .insert([itemData]);

      if (error) throw error;

      // Check if this is the first product and mark onboarding step 3 as complete
      if (profile?.brand_id) {
        const { count } = await supabase
          .from('clothes')
          .select('*', { count: 'exact', head: true })
          .eq('brand_id', profile.brand_id);
        
        if (count === 1) {
          // This is the first product
          await updateStep(3, true);
        }
      }

      // Trigger haptic feedback for success
      await triggerSuccess();

      toast({
        title: "Success",
        description: `Product "${formData.name}" created successfully`
      });

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/items');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create item",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(prev => prev - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return formData.name && formData.brand && formData.category && formData.sku;
      case 1:
        return formData.item_type;
      case 2:
        return true; // Images optional
      case 3:
        return enableComplexPricing ? (wholesalePrice && sellingPrice) : formData.original_price;
      case 4:
        return useCustomVariations ? customVariations.length > 0 : Object.keys(formData.stock_by_color_size).length > 0;
      default:
        return true;
    }
  };

  if (productType === 'electronics') {
    return (
      <MobileElectronicsAddItem
        onBack={() => setProductType(null)}
        onDone={() => {
          if (onSuccess) onSuccess(); else router.push('/items');
        }}
      />
    );
  }

  if (productType === 'other') {
    return (
      <MobileOtherItemsAddView
        onBack={() => setProductType(null)}
        onDone={() => {
          if (onSuccess) onSuccess(); else router.push('/items');
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col rounded-t-3xl pt-safe" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-white border-b border-gray-100 px-4 py-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="flex items-center justify-between mb-4">
          <motion.button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100"
            whileTap={{ scale: 0.95 }}
          >
            <ArrowLeft className="w-6 h-6 text-gray-900" />
          </motion.button>
          <h1 className="text-xl font-bold text-gray-900">Add Product</h1>
          <div className="w-10" />
        </div>

        {/* Type selector moved to bottom */}

        {/* Progress Steps */}
        <div className="flex items-center justify-between">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            
            return (
              <div key={step.id} className="flex flex-col items-center flex-1">
                <motion.div
                  className={`w-10 h-10 rounded-full flex items-center justify-center mb-1 ${
                    isActive ? 'bg-black text-white' :
                    isCompleted ? 'bg-green-500 text-white' :
                    'bg-gray-100 text-gray-400'
                  }`}
                  initial={false}
                  animate={{
                    scale: isActive ? 1.1 : 1
                  }}
                  transition={swiftTransition}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5" />
                  ) : (
                    <Icon className="w-5 h-5" />
                  )}
                </motion.div>
                <span className={`text-xs ${isActive ? 'text-black font-medium' : 'text-gray-500'}`}>
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            custom={direction}
            initial={{ x: direction > 0 ? 300 : -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: direction > 0 ? -300 : 300, opacity: 0 }}
            transition={swiftTransition}
            className="px-4 pt-4 space-y-4"
          >
            {/* Step 0: Basic Info */}
            {productType !== null && currentStep === 0 && (
              <div className="space-y-4">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Product Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="Enter product name"
                  />
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Brand *</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="Enter brand name"
                  />
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value, category: '' }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
                  >
                    <option value="">No Gender</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Children">Children</option>
                  </select>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      if (e.target.value === '__ADD_CUSTOM__') {
                        setShowAddCategoryDialog(true);
                      } else {
                        setFormData(prev => ({ ...prev, category: e.target.value }));
                      }
                    }}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
                  >
                    <option value="">Select category</option>
                    {getCategoryOptions(formData.gender).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="__ADD_CUSTOM__">➕ Add Custom Category</option>
                  </select>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">SKU *</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="Enter SKU code"
                  />
                </motion.div>
              </div>
            )}

            {/* Step 1: Details */}
            {productType !== null && currentStep === 1 && (
              <div className="space-y-4">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Collection Type *</label>
                  <select
                    value={formData.item_type}
                    onChange={(e) => {
                      if (e.target.value === '__ADD_CUSTOM_COLLECTION__') {
                        setShowAddCollectionTypeDialog(true);
                      } else {
                        setFormData(prev => ({ ...prev, item_type: e.target.value }));
                      }
                    }}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
                  >
                    {getCollectionTypes().map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                    <option value="__ADD_CUSTOM_COLLECTION__">➕ Add Custom Collection Type</option>
                  </select>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full h-24 px-4 py-3 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all resize-none"
                    placeholder="Enter product description"
                  />
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Supplier</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, supplier_id: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
                  >
                    <option value="none">No Supplier</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.supplier_name} ({supplier.supplier_type})
                      </option>
                    ))}
                  </select>
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="space-y-3"
                >
                  <label className="block text-sm font-medium text-gray-700">Tags</label>
                  <div className="flex flex-wrap gap-2">
                    {['New', 'Featured', 'Bestseller', 'Sale', 'Trending'].map(tag => {
                      const isActive = 
                        (tag === 'New' && formData.is_new) ||
                        (tag === 'Featured' && formData.is_featured) ||
                        (tag === 'Bestseller' && formData.is_bestseller) ||
                        (tag === 'Sale' && formData.is_on_sale) ||
                        (tag === 'Trending' && formData.trending);

                      return (
                        <motion.button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (tag === 'New') setFormData(prev => ({ ...prev, is_new: !prev.is_new }));
                            if (tag === 'Featured') setFormData(prev => ({ ...prev, is_featured: !prev.is_featured }));
                            if (tag === 'Bestseller') setFormData(prev => ({ ...prev, is_bestseller: !prev.is_bestseller }));
                            if (tag === 'Sale') setFormData(prev => ({ ...prev, is_on_sale: !prev.is_on_sale }));
                            if (tag === 'Trending') setFormData(prev => ({ ...prev, trending: !prev.trending }));
                          }}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                            isActive 
                              ? 'bg-black text-white' 
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                          whileTap={{ scale: 0.95 }}
                        >
                          {tag}
                        </motion.button>
                      );
                    })}
                  </div>
                </motion.div>
              </div>
            )}

            {/* Step 2: Images */}
            {productType !== null && currentStep === 2 && (
              <div className="space-y-4">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-3">Product Images (Up to 5)</label>
                  
                  <div className="grid grid-cols-3 gap-3">
                    {uploadedImages.map((imageUrl, index) => (
                      <motion.div
                        key={index}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100"
                      >
                        <img 
                          src={imageUrl} 
                          alt={`Product ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </motion.div>
                    ))}
                    
                    {uploadedImages.length < 5 && (
                      <label className="aspect-square border-2 border-dashed border-gray-300 rounded-2xl cursor-pointer hover:border-gray-400 transition-colors flex flex-col items-center justify-center bg-gray-50">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={uploading}
                        />
                        {uploading ? (
                          <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
                        ) : (
                          <>
                            <Upload className="w-8 h-8 text-gray-400 mb-1" />
                            <span className="text-xs text-gray-500">Upload</span>
                          </>
                        )}
                      </label>
                    )}
                  </div>
                </motion.div>
              </div>
            )}

            {/* Step 3: Pricing */}
            {productType !== null && currentStep === 3 && (
              <div className="space-y-4">
                {/* Complex Pricing Toggle */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.05 }}
                  className="bg-gray-50 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Complex Pricing</label>
                    <button
                      type="button"
                      onClick={() => setEnableComplexPricing(!enableComplexPricing)}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        enableComplexPricing ? 'bg-black' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md"
                        animate={{ x: enableComplexPricing ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">
                    Enable wholesale vs selling rate tracking
                  </p>
                </motion.div>

                {/* Wholesale and Selling Price */}
                {enableComplexPricing && (
                  <>
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Wholesale Price ({getCurrencySymbol()}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={wholesalePrice}
                        onChange={(e) => handleWholesalePriceChange(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                        placeholder="0.00"
                      />
                    </motion.div>

                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.15 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Selling Price ({getCurrencySymbol()}) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={sellingPrice}
                        onChange={(e) => handleSellingPriceChange(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                        placeholder="0.00"
                      />
                    </motion.div>

                    {wholesalePrice && sellingPrice && (
                      <motion.div
                        initial={{ scale: 0.95, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-3"
                      >
                        <h4 className="font-semibold text-blue-900 text-sm">Profit Analysis</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Profit Margin:</span>
                            <span className={`font-semibold ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {profitMargin.toFixed(2)}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Profit Amount:</span>
                            <span className={`font-semibold ${(parseFloat(sellingPrice) - parseFloat(wholesalePrice)) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {getCurrencySymbol()}{(parseFloat(sellingPrice) - parseFloat(wholesalePrice)).toFixed(2)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Cost Ratio:</span>
                            <span className="font-semibold text-gray-900">
                              {wholesalePrice ? ((parseFloat(wholesalePrice) / parseFloat(sellingPrice)) * 100).toFixed(1) : 0}% cost
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </>
                )}

                {/* Simple Price (when complex pricing is off) */}
                {!enableComplexPricing && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price ({getCurrencySymbol()}) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.original_price}
                      onChange={(e) => setFormData(prev => ({ ...prev, original_price: e.target.value }))}
                      className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                      placeholder="0.00"
                    />
                  </motion.div>
                )}

                {/* Discount */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <label className="block text-sm font-medium text-gray-700 mb-2">Discount %</label>
                  <input
                    type="number"
                    value={formData.discount_percentage}
                    onChange={(e) => setFormData(prev => ({ ...prev, discount_percentage: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="0"
                  />
                </motion.div>

                {/* Standard VAT Toggle */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gray-50 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Standard VAT</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (enableStandardVAT) {
                          setEnableStandardVAT(false);
                          setVatType(null);
                        } else {
                          setEnableStandardVAT(true);
                          setEnableCustomVAT(false);
                          setCustomVATPercentage('');
                          if (!vatType) setVatType('exclusive');
                        }
                      }}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        enableStandardVAT ? 'bg-black' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md"
                        animate={{ x: enableStandardVAT ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  {enableStandardVAT && (
                    <div className="mt-4 space-y-3">
                      <p className="text-xs text-gray-500 mb-2">
                        Spensit is not currently authorized by the NBR to calculate VAT. Users can add Standard VAT of 15% for Bangladesh.
                      </p>
                      
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-700">VAT Type</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setVatType('inclusive')}
                            className={`h-12 rounded-full border-2 transition-all ${
                              vatType === 'inclusive'
                                ? 'border-black bg-black text-white'
                                : 'border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            Inclusive
                          </button>
                          <button
                            type="button"
                            onClick={() => setVatType('exclusive')}
                            className={`h-12 rounded-full border-2 transition-all ${
                              vatType === 'exclusive'
                                ? 'border-black bg-black text-white'
                                : 'border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            Exclusive
                          </button>
                        </div>
                      </div>

                      {vatType === 'inclusive' && (
                        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">
                          VAT will be calculated and added to the price of this item (15% will be added to the product price).
                        </p>
                      )}
                      {vatType === 'exclusive' && (
                        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">
                          VAT will be charged to customers (15% VAT will be added to the final price).
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>

                {/* Custom VAT Toggle */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="bg-gray-50 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Custom VAT</label>
                    <button
                      type="button"
                      onClick={() => {
                        if (enableCustomVAT) {
                          setEnableCustomVAT(false);
                          setCustomVATPercentage('');
                          setVatType(null);
                        } else {
                          setEnableCustomVAT(true);
                          setEnableStandardVAT(false);
                          if (!vatType) setVatType('exclusive');
                        }
                      }}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        enableCustomVAT ? 'bg-black' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md"
                        animate={{ x: enableCustomVAT ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  {enableCustomVAT && (
                    <div className="mt-4 space-y-3">
                      <p className="text-xs text-gray-500 mb-2">
                        Spensit is not currently authorized by the NBR to calculate VAT.
                      </p>
                      
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-2">Custom VAT Percentage (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={customVATPercentage}
                          onChange={(e) => setCustomVATPercentage(e.target.value)}
                          className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                          placeholder="0.00"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-medium text-gray-700">VAT Type</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setVatType('inclusive')}
                            className={`h-12 rounded-full border-2 transition-all ${
                              vatType === 'inclusive'
                                ? 'border-black bg-black text-white'
                                : 'border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            Inclusive
                          </button>
                          <button
                            type="button"
                            onClick={() => setVatType('exclusive')}
                            className={`h-12 rounded-full border-2 transition-all ${
                              vatType === 'exclusive'
                                ? 'border-black bg-black text-white'
                                : 'border-gray-200 bg-white text-gray-700'
                            }`}
                          >
                            Exclusive
                          </button>
                        </div>
                      </div>

                      {vatType === 'inclusive' && customVATPercentage && (
                        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">
                          VAT will be calculated and added to the price of this item ({customVATPercentage}% will be added to the product price).
                        </p>
                      )}
                      {vatType === 'exclusive' && customVATPercentage && (
                        <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg p-2">
                          VAT will be charged to customers ({customVATPercentage}% VAT will be added to the final price).
                        </p>
                      )}
                    </div>
                  )}
                </motion.div>

                {/* Final Price Display */}
                {!enableComplexPricing && formData.discount_percentage && parseFloat(formData.discount_percentage) > 0 && (
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-green-50 border border-green-200 rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Final Price:</span>
                      <span className="text-xl font-bold text-green-600">
                        {getCurrencySymbol()}{(parseFloat(formData.original_price || '0') * (1 - parseFloat(formData.discount_percentage) / 100)).toFixed(2)}
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* Step 4: Stock */}
            {productType !== null && currentStep === 4 && (
              <div className="space-y-4">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-gray-50 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700">Use Custom Variations</label>
                    <button
                      type="button"
                      onClick={() => setUseCustomVariations(!useCustomVariations)}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        useCustomVariations ? 'bg-black' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow-md"
                        animate={{ x: useCustomVariations ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">
                    Enable for flexible variations (Size + Color, Version + Year, etc.)
                  </p>
                </motion.div>

                {!useCustomVariations ? (
                  <div className="space-y-4">
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.15 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 mb-2">Size Type</label>
                      <select
                        value={selectedSizeType}
                        onChange={(e) => setSelectedSizeType(e.target.value as keyof typeof sizeOptions)}
                        className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all bg-white"
                      >
                        <option value="standard">Standard (XS-XXL)</option>
                        <option value="numeric">Numeric (36-46)</option>
                        <option value="shoes">Shoes (6-12)</option>
                        <option value="kids">Kids (2Y-10Y)</option>
                        <option value="one_size">One Size</option>
                      </select>
                    </motion.div>

                    {formData.colors.map((color, colorIndex) => (
                      <motion.div
                        key={colorIndex}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ delay: 0.2 + colorIndex * 0.05 }}
                        className="bg-white rounded-2xl border border-gray-200 p-4"
                      >
                        <div className="flex items-center gap-2 mb-3">
                          <Palette className="w-5 h-5 text-gray-600" />
                          <input
                            type="text"
                            value={color}
                            onChange={(e) => {
                              const newColors = [...formData.colors];
                              newColors[colorIndex] = e.target.value;
                              setFormData(prev => ({ ...prev, colors: newColors }));
                            }}
                            className="flex-1 h-10 px-3 rounded-lg border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none"
                            placeholder="Color name"
                          />
                          {formData.colors.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const newColors = formData.colors.filter((_, i) => i !== colorIndex);
                                setFormData(prev => ({ ...prev, colors: newColors }));
                              }}
                              className="w-10 h-10 rounded-lg bg-red-50 text-red-500 flex items-center justify-center"
                            >
                              <X className="w-5 h-5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          {sizeOptions[selectedSizeType].map((size) => (
                            <div key={size} className="space-y-1">
                              <label className="block text-xs text-gray-600">{size}</label>
                              <input
                                type="number"
                                min="0"
                                value={formData.stock_by_color_size[color]?.[size] || ''}
                                onChange={(e) => handleStockChange(color, size, e.target.value)}
                                className="w-full h-10 px-2 rounded-lg border border-gray-200 focus:border-black focus:ring-1 focus:ring-black/5 outline-none text-center"
                                placeholder="0"
                              />
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    ))}

                    <motion.button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, colors: [...prev.colors, ''] }))}
                      className="w-full h-12 rounded-full border-2 border-dashed border-gray-300 text-gray-600 hover:border-gray-400 hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                      whileTap={{ scale: 0.98 }}
                    >
                      <Plus className="w-5 h-5" />
                      Add Color
                    </motion.button>
                  </div>
                ) : (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15 }}
                  >
                    <CustomVariationManager
                      variations={customVariations}
                      onChange={setCustomVariations}
                      isMobile={true}
                    />
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Footer Navigation - Inside scrollable content */}
        <motion.div 
          className="px-4 pt-6 pb-32"
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {productType === null ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setProductType('clothes')}
                  className="h-12 rounded-full border-2 border-gray-200 hover:border-black transition"
                >
                  Clothes
                </button>
                <button
                  onClick={() => setProductType('electronics')}
                  className="h-12 rounded-full border-2 border-gray-200 hover:border-black transition"
                >
                  Electronics
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 mt-3">
                <button
                  onClick={() => setProductType('other')}
                  className="h-12 rounded-full border-2 border-gray-200 hover:border-black transition"
                >
                  Other
                </button>
              </div>
              <div className="text-xs text-gray-500 text-center">Choose a product type to continue</div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              {currentStep > 0 && (
                <motion.button
                  onClick={prevStep}
                  className="h-12 px-6 rounded-full bg-gray-100 text-gray-700 font-medium"
                  whileTap={{ scale: 0.98 }}
                >
                  Back
                </motion.button>
              )}
              
              <motion.button
                onClick={currentStep === steps.length - 1 ? handleSubmit : nextStep}
                disabled={!canProceed() || loading}
                className={`flex-1 h-12 rounded-full font-medium flex items-center justify-center gap-2 ${
                  canProceed() && !loading
                    ? 'bg-black text-white'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
                whileTap={canProceed() && !loading ? { scale: 0.98 } : {}}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Creating...
                  </>
                ) : currentStep === steps.length - 1 ? (
                  <>
                    <Sparkles className="w-5 h-5" />
                    Create Product
                  </>
                ) : (
                  <>
                    Continue
                    <ChevronRight className="w-5 h-5" />
                  </>
                )}
              </motion.button>
            </div>
          )}
        </motion.div>
      </div>

      {/* Add Custom Category Dialog */}
      <AnimatePresence>
        {showAddCategoryDialog && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddCategoryDialog(false)}
            />
            <motion.div
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 p-6 pb-8"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-900">Add Custom Category</h3>
                <button
                  onClick={() => setShowAddCategoryDialog(false)}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Category Name *</label>
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="Enter category name"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomCategory();
                      }
                    }}
                  />
                </div>
                <p className="text-sm text-gray-600">
                  This category will be added for <strong>{formData.gender || 'No Gender'}</strong> products.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowAddCategoryDialog(false);
                      setNewCategoryName('');
                    }}
                    className="flex-1 h-12 rounded-full bg-gray-100 text-gray-700 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddCustomCategory}
                    disabled={!newCategoryName.trim()}
                    className={`flex-1 h-12 rounded-full font-medium ${
                      newCategoryName.trim()
                        ? 'bg-black text-white'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Add Category
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Add Custom Collection Type Dialog */}
      <AnimatePresence>
        {showAddCollectionTypeDialog && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-50"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddCollectionTypeDialog(false)}
            />
            <motion.div
              className="fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl z-50 p-6 pb-8"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={swiftTransition}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-900">Add Custom Collection Type</h3>
                <button
                  onClick={() => setShowAddCollectionTypeDialog(false)}
                  className="p-2 rounded-full hover:bg-gray-100"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Collection Type Name *</label>
                  <input
                    type="text"
                    value={newCollectionTypeName}
                    onChange={(e) => setNewCollectionTypeName(e.target.value)}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 focus:border-black focus:ring-2 focus:ring-black/5 outline-none transition-all"
                    placeholder="Enter collection type name"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomCollectionType();
                      }
                    }}
                  />
                </div>
                <p className="text-sm text-gray-600">
                  This collection type will be available for all products.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowAddCollectionTypeDialog(false);
                      setNewCollectionTypeName('');
                    }}
                    className="flex-1 h-12 rounded-full bg-gray-100 text-gray-700 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddCustomCollectionType}
                    disabled={!newCollectionTypeName.trim()}
                    className={`flex-1 h-12 rounded-full font-medium ${
                      newCollectionTypeName.trim()
                        ? 'bg-black text-white'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Add Collection Type
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

