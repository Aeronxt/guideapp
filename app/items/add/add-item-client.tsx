'use client'

import React, { useState, useEffect } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Checkbox } from '@/app/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/app/components/ui/dialog';
import { ArrowLeft, Upload, X, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/app/components/ui/tabs";
import { Tables } from '@/integrations/supabase/types';
import { CustomVariationManager, CustomVariation } from '@/app/components/items/CustomVariationManager';

// Define size options for each category
const sizeOptions = {
  "kids": ["2Y", "3Y", "4Y", "5Y", "6Y", "7Y", "8Y", "9Y", "10Y"],
  "shoes": ["6", "7", "8", "9", "10", "11", "12"],
  "numeric": ["36", "38", "40", "42", "44", "46"],
  "one_size": ["ONE SIZE"],
  "standard": ["XS", "S", "M", "L", "XL", "XXL"]
};

type CustomCategory = Tables<'custom_categories'>;
type CustomCollectionType = Tables<'custom_collection_types'>;
type Supplier = Tables<'suppliers_locations'>;

const AddItemClient: React.FC = () => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedSizeType, setSelectedSizeType] = useState<keyof typeof sizeOptions>('standard');
  const [selectedColor, setSelectedColor] = useState<string>('');
  
  // Image compression helper: compress images larger than a target size
  const compressImageToMaxSize = async (file: File, maxBytes: number): Promise<File> => {
    if (file.size <= maxBytes) return file;
    const createImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = (e) => reject(e);
        img.src = src;
      });
    };
    const readAsDataURL = (f: File): Promise<string> => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(f);
    });
    try {
      const dataUrl = await readAsDataURL(file);
      const img = await createImage(dataUrl);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      // Start with original dimensions; we will optionally scale down if needed
      let targetWidth = img.naturalWidth || img.width;
      let targetHeight = img.naturalHeight || img.height;
      
      // Hard cap very large images for faster compression and lower memory use
      const maxDimension = 3000; // keeps quality high while avoiding huge buffers
      if (targetWidth > maxDimension || targetHeight > maxDimension) {
        const scale = Math.min(maxDimension / targetWidth, maxDimension / targetHeight);
        targetWidth = Math.floor(targetWidth * scale);
        targetHeight = Math.floor(targetHeight * scale);
      }
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      
      // We will attempt quality-based compression first (JPEG), then optionally downscale
      const mime = 'image/jpeg';
      let quality = 0.9;
      let blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
      if (!blob) return file;
      
      // Iteratively reduce quality until under size or minimum quality reached
      let minQuality = 0.3;
      while (blob.size > maxBytes && quality > minQuality) {
        quality = Math.max(minQuality, quality - 0.1);
        blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
        if (!blob) break;
      }
      
      // If still too big, progressively downscale dimensions and retry at mid quality
      let downscaleAttempts = 0;
      while (blob && blob.size > maxBytes && downscaleAttempts < 6) {
        downscaleAttempts++;
        targetWidth = Math.max(640, Math.floor(targetWidth * 0.85));
        targetHeight = Math.max(640, Math.floor(targetHeight * 0.85));
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        quality = Math.max(0.5, quality);
        blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
      }
      
      if (blob && blob.size < file.size) {
        const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: mime, lastModified: Date.now() });
        return compressedFile.size <= maxBytes ? compressedFile : compressedFile; // return best-effort even if slightly over
      }
      return file;
    } catch {
      return file;
    }
  };
  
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
  
  // Price calculation state
  const [enableComplexPricing, setEnableComplexPricing] = useState(true);
  const [wholesalePrice, setWholesalePrice] = useState<string>('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [profitMargin, setProfitMargin] = useState<number>(0);

  // VAT
  const [enableStandardVAT, setEnableStandardVAT] = useState(false);
  const [enableCustomVAT, setEnableCustomVAT] = useState(false);
  const [vatType, setVatType] = useState<'inclusive' | 'exclusive' | null>(null);
  const [customVATPercentage, setCustomVATPercentage] = useState<string>('');
  
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: '',
    item_type: 'T-Shirts', // Set default to valid constraint value
    gender: 'none', // Optional - using 'none' instead of empty string for Select compatibility
    description: '',
    original_price: '',
    discount_percentage: '',
    sku: '',
    supplier_id: 'none',
    colors: ['Black'], // Set default color to ensure NOT NULL constraint
    materials: ['Cotton'], // Set default material to ensure NOT NULL constraint
    is_on_sale: false,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    trending: false,
    stock_by_color_size: {} as Record<string, Record<string, number>>
  });

  // Custom variations state
  const [useCustomVariations, setUseCustomVariations] = useState(false);
  const [customVariations, setCustomVariations] = useState<CustomVariation[]>([]);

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

    // Add custom collection types, filtering out empty strings
    const customCollectionTypeNames = customCollectionTypes
      .map(type => type.collection_type_name)
      .filter(name => name && name.trim() !== '');

    return [...defaultCollectionTypes, ...customCollectionTypeNames];
  };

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

  // Load custom categories, collection types, and suppliers on component mount and when brand_id changes
  useEffect(() => {
    fetchCustomCategories();
    fetchCustomCollectionTypes();
    fetchSuppliers();
  }, [profile?.brand_id]);

  // Define category options based on gender (includes default + custom categories)
  const getCategoryOptions = (gender: string) => {
    // If no gender selected or "none", return all categories from all genders
    if (!gender || gender === 'none') {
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

      // Add all custom categories regardless of gender, filtering out empty strings
      const allCustomCategories = customCategories
        .map(cat => cat.category_name)
        .filter(name => name && name.trim() !== '');

      return Array.from(new Set([...allDefaultCategories, ...allCustomCategories])); // Remove duplicates
    }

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

    // Add custom categories for the selected gender, filtering out empty strings
    const customCategoriesForGender = customCategories
      .filter(cat => cat.gender === gender)
      .map(cat => cat.category_name)
      .filter(name => name && name.trim() !== '');

    return [...defaultCategories, ...customCategoriesForGender];
  };

  // Reset category when gender changes
  const handleGenderChange = (value: string) => {
    setFormData(prev => ({ 
      ...prev, 
      gender: value,
      category: '' // Reset category when gender changes
    }));
  };

  // Handle adding a new custom category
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
        if (error.code === '23505') { // Unique constraint violation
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
        if (error.code === '23505') { // Unique constraint violation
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

  // Calculate profit margin when prices change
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

  // Test function to check Supabase storage connection
  const testStorageConnection = async () => {
    try {
      console.log('Testing Supabase storage connection...');
      
      // Test bucket access
      const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
      
      if (bucketsError) {
        console.error('Buckets error:', bucketsError);
        toast({
          title: "Storage Error",
          description: `Cannot access storage buckets: ${bucketsError.message}`,
          variant: "destructive"
        });
        return;
      }
      
      console.log('Available buckets:', buckets);
      
      // Check if productupload bucket exists
      const productuploadBucket = buckets?.find(bucket => bucket.name === 'productupload');
      if (!productuploadBucket) {
        toast({
          title: "Bucket Error",
          description: "The 'productupload' bucket does not exist",
          variant: "destructive"
        });
        return;
      }
      
      console.log('Productupload bucket found:', productuploadBucket);
      
      // Test listing files in bucket
      const { data: files, error: filesError } = await supabase.storage
        .from('productupload')
        .list('products', { limit: 1 });
        
      if (filesError) {
        console.error('Files list error:', filesError);
        toast({
          title: "Storage Test",
          description: `Storage accessible but folder test failed: ${filesError.message}`,
        });
      } else {
        console.log('Storage test successful. Files in products folder:', files);
        toast({
          title: "Storage Test",
          description: "Storage connection successful!",
        });
      }
      
    } catch (error) {
      console.error('Storage test error:', error);
      toast({
        title: "Storage Test Error",
        description: `Failed to test storage: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    if (uploadedImages.length + files.length > 5) {
      toast({
        title: "Error",
        description: "You can upload a maximum of 5 images per product",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    const newImageUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        let file = files[i];
        
        console.log(`Processing file: ${file.name}, size: ${file.size}, type: ${file.type}`);

        // If over 4MB, compress client-side for mobile/Capacitor compatibility
        const MAX_BYTES = 4 * 1024 * 1024;
        if (file.size > MAX_BYTES) {
          const before = file.size;
          file = await compressImageToMaxSize(file, MAX_BYTES);
          console.log(`Compressed ${before} -> ${file.size} bytes`);
          if (file.size > MAX_BYTES) {
            toast({
              title: "Image Too Large",
              description: `Could not compress ${file.name} under 4MB. Try a smaller image.`,
              variant: "destructive"
            });
            continue;
          }
        }

        // Check file type
        if (!file.type.startsWith('image/')) {
          toast({
            title: "Error",
            description: `${file.name} is not an image file.`,
            variant: "destructive"
          });
          continue;
        }

        // Generate unique filename
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `products/${fileName}`;

        console.log(`Uploading to path: ${filePath}`);

        try {
          // Upload to Supabase storage (productupload bucket)
          const { data, error } = await supabase.storage
            .from('productupload')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: false
            });

          if (error) {
            console.error('Upload error:', error);
            toast({
              title: "Upload Error",
              description: `Failed to upload ${file.name}: ${error.message}`,
              variant: "destructive"
            });
            continue;
          }

          console.log('Upload successful:', data);

          // Get public URL
          const { data: urlData } = supabase.storage
            .from('productupload')
            .getPublicUrl(filePath);

          console.log('Public URL data:', urlData);

          if (urlData?.publicUrl) {
            newImageUrls.push(urlData.publicUrl);
            console.log(`Added URL: ${urlData.publicUrl}`);
          } else {
            toast({
              title: "Error",
              description: `Failed to get public URL for ${file.name}`,
              variant: "destructive"
            });
          }
        } catch (uploadError) {
          console.error('Individual upload error:', uploadError);
          toast({
            title: "Upload Error",
            description: `Failed to upload ${file.name}: ${uploadError instanceof Error ? uploadError.message : 'Unknown error'}`,
            variant: "destructive"
          });
        }
      }

      if (newImageUrls.length > 0) {
        setUploadedImages(prev => [...prev, ...newImageUrls]);
        toast({
          title: "Success",
          description: `${newImageUrls.length} image(s) uploaded successfully`
        });
      }
    } catch (error) {
      console.error('General upload error:', error);
      toast({
        title: "Error",
        description: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    } finally {
      setUploading(false);
      // Clear the input
      e.target.value = '';
    }
  };

  const removeImage = async (index: number) => {
    const imageUrl = uploadedImages[index];
    
    try {
      // Extract file path from the URL
      // URL format: https://[project].supabase.co/storage/v1/object/public/productupload/products/filename.ext
      const urlParts = imageUrl.split('/storage/v1/object/public/productupload/');
      if (urlParts.length !== 2) {
        console.error('Invalid image URL format:', imageUrl);
        toast({
          title: "Error",
          description: "Invalid image URL format",
          variant: "destructive"
        });
        return;
      }
      
      const filePath = urlParts[1]; // e.g., "products/filename.ext"
      
      console.log(`Deleting image from storage: ${filePath}`);
      
      // Delete from Supabase storage
      const { error } = await supabase.storage
        .from('productupload')
        .remove([filePath]);
      
      if (error) {
        console.error('Error deleting from storage:', error);
        toast({
          title: "Delete Error",
          description: `Failed to delete image from storage: ${error.message}`,
          variant: "destructive"
        });
        return;
      }
      
      console.log('Successfully deleted from storage:', filePath);
      
      // Remove from local state
      setUploadedImages(prev => prev.filter((_, i) => i !== index));
      
      toast({
        title: "Success",
        description: "Image deleted successfully",
      });
      
    } catch (error) {
      console.error('Error removing image:', error);
      toast({
        title: "Error",
        description: `Failed to delete image: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: "destructive"
      });
    }
  };

  const handleArrayChange = (field: 'colors' | 'materials', index: number, value: string) => {
    const newArray = [...formData[field]];
    newArray[index] = value;
    setFormData(prev => ({ ...prev, [field]: newArray }));
  };

  const addArrayField = (field: 'colors' | 'materials') => {
    setFormData(prev => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeArrayField = (field: 'colors' | 'materials', index: number) => {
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
      // Validate colors for both modes
      const validColors = formData.colors.filter(c => c.trim() !== '');
      
      // Validate stock based on mode
      if (useCustomVariations) {
        // Validate custom variations
        if (customVariations.length === 0) {
          throw new Error('Please add at least one custom variation');
        }
      } else {
        // Validate colors and stock for traditional mode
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
      }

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

      // Check if user has a brand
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

      // Prepare the data for insertion
      const itemData = {
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        brand_id: profile.brand_id,
        category: formData.category.trim(),
        item_type: formData.item_type.trim(),
        gender: formData.gender && formData.gender !== 'none' ? formData.gender : null,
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
        colors: validColors.length > 0 ? validColors : ['Black'], // Ensure at least one color
        materials: formData.materials.filter(m => m.trim() !== '').length > 0 
          ? formData.materials.filter(m => m.trim() !== '') 
          : ['Cotton'], // Ensure at least one material
        images: uploadedImages.length > 0 ? uploadedImages : [], // Empty array is allowed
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

      console.log('Attempting to create item with data:', itemData);
      console.log('Uploaded images count:', uploadedImages.length);
      console.log('Uploaded images:', uploadedImages);

      const { data: uploadResult, error: uploadError } = await supabase
        .from('clothes')
        .insert([itemData])
        .select(); // Add select to get the created item back

      if (uploadError) {
        console.error('Database error:', uploadError);
        throw new Error(`Failed to save item: ${uploadError.message}`);
      }

      console.log('Item created successfully:', uploadResult);

      // Update supplier product count if a supplier was selected
      if (formData.supplier_id && formData.supplier_id !== 'none' && uploadResult && uploadResult[0]) {
        try {
          await supabase
            .from('suppliers_locations')
            .update({
              total_products_supplied: suppliers.find(s => s.id === formData.supplier_id)?.total_products_supplied ? 
                (suppliers.find(s => s.id === formData.supplier_id)?.total_products_supplied || 0) + 1 : 1,
              updated_at: new Date().toISOString()
            })
            .eq('id', formData.supplier_id);
        } catch (supplierError) {
          console.error('Error updating supplier count:', supplierError);
          // Don't show error to user as the main item creation was successful
        }
      }

      toast({
        title: "Success",
        description: `Item "${formData.name}" created successfully with ${uploadedImages.length} image(s)`
      });

      // Reset form
      setFormData({
        name: '',
        brand: '',
        category: '',
        item_type: 'T-Shirts', // Set default to valid constraint value
        gender: '', // Optional - can be empty for non-clothing items
        description: '',
        original_price: '',
        discount_percentage: '',
        sku: '',
        supplier_id: 'none',
        colors: ['Black'], // Set default color to ensure NOT NULL constraint
        materials: ['Cotton'], // Set default material to ensure NOT NULL constraint
        is_on_sale: false,
        is_featured: false,
        is_bestseller: false,
        is_new: false,
        trending: false,
        stock_by_color_size: {}
      });
      setUploadedImages([]);
      setSelectedSizeType('standard');
      
      // Reset pricing fields
      setEnableComplexPricing(false);
      setWholesalePrice('');
      setSellingPrice('');
      setProfitMargin(0);

      // Reset custom variations
      setUseCustomVariations(false);
      setCustomVariations([]);

      router.push('/items');
    } catch (error) {
      console.error('Error creating item:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create item",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => router.push('/items')}
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <CardTitle className="text-2xl font-bold">Add New Item</CardTitle>
            </div>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Image Upload Section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label>Product Images (Up to 5 images, max 4MB each; larger files auto-compress)</Label>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm"
                    onClick={testStorageConnection}
                  >
                    Test Storage
                  </Button>
                </div>
                <div className="mt-2">
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                    {uploadedImages.map((imageUrl, index) => (
                      <div key={index} className="relative group">
                        <img 
                          src={imageUrl} 
                          alt={`Product ${index + 1}`}
                          className="w-full h-24 object-cover rounded border"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    
                    {uploadedImages.length < 5 && (
                      <label className="border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-gray-400 transition-colors flex flex-col items-center justify-center h-24">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                          disabled={uploading}
                        />
                        {uploading ? (
                          <div className="text-sm text-gray-500">Uploading...</div>
                        ) : (
                          <>
                            <Upload className="w-6 h-6 text-gray-400 mb-1" />
                            <span className="text-xs text-gray-500">Upload</span>
                          </>
                        )}
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="brand">Brand *</Label>
                  <Input
                    id="brand"
                    value={formData.brand}
                    onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => handleGenderChange(value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="No Gender (Optional)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Gender</SelectItem>
                      <SelectItem value="Men">Men</SelectItem>
                      <SelectItem value="Women">Women</SelectItem>
                      <SelectItem value="Children">Children</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category *</Label>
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
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {getCategoryOptions(formData.gender).map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                      <SelectItem 
                        key="add-custom" 
                        value="__ADD_CUSTOM__"
                      >
                        <div className="flex items-center gap-2 text-blue-600">
                          <Plus className="w-4 h-4" />
                          Add Custom Category
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="item_type">Collection Type *</Label>
                  <Select 
                    value={formData.item_type} 
                    onValueChange={(value) => {
                      if (value === "__ADD_CUSTOM_COLLECTION__") {
                        setShowAddCollectionTypeDialog(true);
                      } else {
                        setFormData(prev => ({ ...prev, item_type: value }));
                      }
                    }} 
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select collection type" />
                    </SelectTrigger>
                    <SelectContent>
                      {getCollectionTypes().map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                      <SelectItem 
                        key="add-custom-collection" 
                        value="__ADD_CUSTOM_COLLECTION__"
                      >
                        <div className="flex items-center gap-2 text-blue-600">
                          <Plus className="w-4 h-4" />
                          Add Custom Collection Type
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>

              {/* Supplier Selection */}
              <div>
                <Label htmlFor="supplier">Supplier</Label>
                <Select 
                  value={formData.supplier_id} 
                  onValueChange={(value) => setFormData(prev => ({ ...prev, supplier_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a supplier (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Supplier</SelectItem>
                    {suppliers.map((supplier) => (
                      <SelectItem key={supplier.id} value={supplier.id}>
                        <div className="flex items-center gap-2">
                          <span>{supplier.supplier_name}</span>
                          <Badge variant="outline" className="text-xs">
                            {supplier.supplier_type}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {suppliers.length === 0 && (
                  <p className="text-sm text-gray-500 mt-1">
                    No suppliers found. <Button 
                      variant="link" 
                      className="p-0 h-auto text-blue-600" 
                      onClick={() => router.push('/suppliers')}
                    >
                      Add suppliers
                    </Button> to track supply chain.
                  </p>
                )}
              </div>

              {/* Complex Pricing Toggle */}
              <div className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center gap-3 mb-4">
                  <Checkbox
                    id="enableComplexPricing"
                    checked={enableComplexPricing}
                    onCheckedChange={(checked) => setEnableComplexPricing(!!checked)}
                  />
                  <Label htmlFor="enableComplexPricing" className="font-medium">
                    Enable Complex Pricing (Wholesale vs Selling Rate)
                  </Label>
                </div>
                
                {enableComplexPricing && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="wholesale_price">Wholesale Price *</Label>
                        <Input
                          id="wholesale_price"
                          type="number"
                          step="0.01"
                          value={wholesalePrice}
                          onChange={(e) => handleWholesalePriceChange(e.target.value)}
                          placeholder="0.00"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="selling_price">Selling Price *</Label>
                        <Input
                          id="selling_price"
                          type="number"
                          step="0.01"
                          value={sellingPrice}
                          onChange={(e) => handleSellingPriceChange(e.target.value)}
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    
                    {wholesalePrice && sellingPrice && (
                      <div className="bg-blue-50 border border-blue-200 rounded p-3">
                        <h4 className="font-medium text-blue-900 mb-2">Profit Analysis</h4>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Profit Margin:</span>
                            <span className={`ml-2 font-medium ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {profitMargin.toFixed(2)}%
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Profit Amount:</span>
                            <span className={`ml-2 font-medium ${(parseFloat(sellingPrice) - parseFloat(wholesalePrice)) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              ${(parseFloat(sellingPrice) - parseFloat(wholesalePrice)).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Cost Ratio:</span>
                            <span className="ml-2 font-medium text-gray-900">
                              {wholesalePrice ? ((parseFloat(wholesalePrice) / parseFloat(sellingPrice)) * 100).toFixed(1) : 0}% cost
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div className="text-sm text-gray-600">
                      <p><strong>Note:</strong> When complex pricing is enabled, the selling price will be used as the product's display price.</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Pricing */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="original_price">Original Price *</Label>
                  <Input
                    id="original_price"
                    type="number"
                    step="0.01"
                    value={formData.original_price}
                    onChange={(e) => setFormData(prev => ({ ...prev, original_price: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="discount_percentage">Discount %</Label>
                  <Input
                    id="discount_percentage"
                    type="number"
                    value={formData.discount_percentage}
                    onChange={(e) => setFormData(prev => ({ ...prev, discount_percentage: e.target.value }))}
                  />
                </div>
              </div>

              {/* Standard VAT Toggle */}
              <div className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center gap-3 mb-4">
                  <Checkbox
                    id="enableStandardVAT"
                    checked={enableStandardVAT}
                    onCheckedChange={(checked) => {
                      const isChecked = !!checked;
                      setEnableStandardVAT(isChecked);
                      if (!isChecked) {
                        setVatType(null);
                      } else {
                        setEnableCustomVAT(false);
                        setCustomVATPercentage('');
                        if (!vatType) setVatType('exclusive');
                      }
                    }}
                  />
                  <Label htmlFor="enableStandardVAT" className="font-medium">
                    Standard VAT
                  </Label>
                </div>
                
                {enableStandardVAT && (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Spensit is not currently authorized by the NBR to calculate VAT. Users can add Standard VAT of 15% for Bangladesh.
                    </p>
                    
                    <div className="space-y-2">
                      <Label>VAT Type</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <Button
                          type="button"
                          variant={vatType === 'inclusive' ? 'default' : 'outline'}
                          onClick={() => setVatType('inclusive')}
                          className="h-10"
                        >
                          Inclusive
                        </Button>
                        <Button
                          type="button"
                          variant={vatType === 'exclusive' ? 'default' : 'outline'}
                          onClick={() => setVatType('exclusive')}
                          className="h-10"
                        >
                          Exclusive
                        </Button>
                      </div>
                    </div>

                    {vatType === 'inclusive' && (
                      <div className="bg-amber-50 border border-amber-200 rounded p-3">
                        <p className="text-sm text-amber-600">
                          VAT will be calculated and added to the price of this item (15% will be added to the product price).
                        </p>
                      </div>
                    )}
                    {vatType === 'exclusive' && (
                      <div className="bg-amber-50 border border-amber-200 rounded p-3">
                        <p className="text-sm text-amber-600">
                          VAT will be charged to customers (15% VAT will be added to the final price).
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Custom VAT Toggle */}
              <div className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-center gap-3 mb-4">
                  <Checkbox
                    id="enableCustomVAT"
                    checked={enableCustomVAT}
                    onCheckedChange={(checked) => {
                      const isChecked = !!checked;
                      setEnableCustomVAT(isChecked);
                      if (!isChecked) {
                        setCustomVATPercentage('');
                        setVatType(null);
                      } else {
                        setEnableStandardVAT(false);
                        if (!vatType) setVatType('exclusive');
                      }
                    }}
                  />
                  <Label htmlFor="enableCustomVAT" className="font-medium">
                    Custom VAT
                  </Label>
                </div>
                
                {enableCustomVAT && (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Spensit is not currently authorized by the NBR to calculate VAT.
                    </p>
                    
                    <div>
                      <Label htmlFor="customVATPercentage">Custom VAT Percentage (%)</Label>
                      <Input
                        id="customVATPercentage"
                        type="number"
                        step="0.01"
                        value={customVATPercentage}
                        onChange={(e) => setCustomVATPercentage(e.target.value)}
                        placeholder="0.00"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>VAT Type</Label>
                      <div className="grid grid-cols-2 gap-4">
                        <Button
                          type="button"
                          variant={vatType === 'inclusive' ? 'default' : 'outline'}
                          onClick={() => setVatType('inclusive')}
                          className="h-10"
                        >
                          Inclusive
                        </Button>
                        <Button
                          type="button"
                          variant={vatType === 'exclusive' ? 'default' : 'outline'}
                          onClick={() => setVatType('exclusive')}
                          className="h-10"
                        >
                          Exclusive
                        </Button>
                      </div>
                    </div>

                    {vatType === 'inclusive' && customVATPercentage && (
                      <div className="bg-amber-50 border border-amber-200 rounded p-3">
                        <p className="text-sm text-amber-600">
                          VAT will be calculated and added to the price of this item ({customVATPercentage}% will be added to the product price).
                        </p>
                      </div>
                    )}
                    {vatType === 'exclusive' && customVATPercentage && (
                      <div className="bg-amber-50 border border-amber-200 rounded p-3">
                        <p className="text-sm text-amber-600">
                          VAT will be charged to customers ({customVATPercentage}% VAT will be added to the final price).
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Colors */}
              <div>
                <Label>Colors</Label>
                {formData.colors.map((color, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      value={color}
                      onChange={(e) => handleArrayChange('colors', index, e.target.value)}
                      placeholder="Enter color"
                    />
                    {formData.colors.length > 1 && (
                      <Button type="button" variant="outline" onClick={() => removeArrayField('colors', index)}>
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={() => addArrayField('colors')}>
                  Add Color
                </Button>
              </div>

              {/* Materials */}
              <div>
                <Label>Materials</Label>
                {formData.materials.map((material, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <Input
                      value={material}
                      onChange={(e) => handleArrayChange('materials', index, e.target.value)}
                      placeholder="Enter material"
                    />
                    {formData.materials.length > 1 && (
                      <Button type="button" variant="outline" onClick={() => removeArrayField('materials', index)}>
                        Remove
                      </Button>
                    )}
                  </div>
                ))}
                <Button type="button" variant="outline" onClick={() => addArrayField('materials')}>
                  Add Material
                </Button>
              </div>

              {/* Stock Management Section */}
              <Card className="mt-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Stock Management</CardTitle>
                    <div className="flex items-center gap-3">
                      <Label htmlFor="useCustomVariations" className="text-sm font-medium">
                        Use Custom Variations
                      </Label>
                      <Checkbox
                        id="useCustomVariations"
                        checked={useCustomVariations}
                        onCheckedChange={(checked) => setUseCustomVariations(!!checked)}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {!useCustomVariations ? (
                    <div className="space-y-4">
                      <div>
                        <Label>Size Type</Label>
                        <Select value={selectedSizeType} onValueChange={(value: keyof typeof sizeOptions) => setSelectedSizeType(value)}>
                          <SelectTrigger>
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
                        <Label>Stock by Color and Size</Label>
                        <Tabs defaultValue={formData.colors[0] || ''} className="w-full">
                          <TabsList className="w-full">
                            {formData.colors.map((color, index) => (
                              color.trim() && (
                                <TabsTrigger key={index} value={color} className="flex-1">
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
                                      <Label>{size}</Label>
                                      <Input
                                        type="number"
                                        min="0"
                                        value={formData.stock_by_color_size[color]?.[size] || ''}
                                        onChange={(e) => handleStockChange(color, size, e.target.value)}
                                        placeholder="0"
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
                  ) : (
                    <div className="py-4">
                      <CustomVariationManager
                        variations={customVariations}
                        onChange={setCustomVariations}
                        isMobile={false}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Checkboxes */}
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_on_sale"
                    checked={formData.is_on_sale}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_on_sale: !!checked }))}
                  />
                  <Label htmlFor="is_on_sale">On Sale</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_featured"
                    checked={formData.is_featured}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_featured: !!checked }))}
                  />
                  <Label htmlFor="is_featured">Featured</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_bestseller"
                    checked={formData.is_bestseller}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_bestseller: !!checked }))}
                  />
                  <Label htmlFor="is_bestseller">Bestseller</Label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_new"
                    checked={formData.is_new}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_new: !!checked }))}
                  />
                  <Label htmlFor="is_new">New</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="trending"
                    checked={formData.trending}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, trending: !!checked }))}
                  />
                  <Label htmlFor="trending">Trending</Label>
                </div>
              </div>

              {/* Submit buttons */}
              <div className="flex justify-end gap-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => router.push('/items')}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Creating...' : 'Create Item'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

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
              This category will be added for <strong>{formData.gender || 'No Gender'}</strong> products and can be reused for future products.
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
              This collection type will be available for all products and can be reused for future products.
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
    </AdminLayout>
  );
};

export default AddItemClient; 