import React, { useState, useEffect } from 'react';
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
import { Plus } from 'lucide-react';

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
  const [loading, setLoading] = useState(false);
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
        gender: formData.gender,
        description: formData.description,
        original_price: parseFloat(formData.original_price) || 0,
        discount_percentage: parseInt(formData.discount_percentage) || null,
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

      toast({
        title: "Success",
        description: `Item ${item ? 'updated' : 'created'} successfully`
      });

      onSuccess();
      onClose();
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

  return (
    <>
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className={isMobile 
          ? "fixed inset-0 !top-0 !left-0 !right-0 !bottom-0 !translate-x-0 !translate-y-0 max-w-none h-screen w-screen m-0 p-0 rounded-none overflow-y-auto bg-gray-50 border-none" 
          : "max-w-3xl max-h-[90vh] overflow-y-auto"
        }
        style={isMobile ? { 
          transform: 'none',
          width: '100vw',
          height: '100vh',
          maxWidth: '100vw',
          maxHeight: '100vh'
        } : undefined}
      >
        <DialogHeader className={isMobile ? "px-4 pt-6 pb-4 bg-transparent" : ""}>
          <div className={isMobile ? "flex justify-center mb-3" : ""}>
            {isMobile && <div className="w-10 h-1 bg-gray-300 rounded-full" />}
          </div>
          <DialogTitle className={isMobile ? "text-center text-xl" : ""}>{item ? 'Edit Item' : 'Add New Item'}</DialogTitle>
          {!isMobile && (
            <DialogDescription>
              {item ? 'Update the item details below.' : 'Fill in the item details below.'}
            </DialogDescription>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className={isMobile ? "space-y-6 px-4 pb-6" : "space-y-6"}>
          <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-2 gap-4"}>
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

          <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-2 gap-4"}>
            <div>
              <Label htmlFor="gender">Gender *</Label>
              <Select 
                value={formData.gender} 
                onValueChange={handleGenderChange}
                required
              >
                <SelectTrigger>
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
              <Label htmlFor="category">Category *</Label>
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
                  <SelectTrigger>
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
                />
              )}
            </div>
          </div>

          <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-2 gap-4"}>
            <div>
              <Label htmlFor="item_type">Collection Type *</Label>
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
                <SelectTrigger>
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
              <Label htmlFor="supplier">Supplier (Optional)</Label>
              <Select 
                value={formData.supplier_id} 
                onValueChange={(value) => setFormData(prev => ({ ...prev, supplier_id: value }))}
              >
                <SelectTrigger>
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

          <div className={isMobile ? "grid grid-cols-1 gap-4" : "grid grid-cols-2 gap-4"}>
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

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={3}
            />
          </div>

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

          <div>
            <Label>Images</Label>
            {formData.images.map((image, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  value={image}
                  onChange={(e) => handleArrayChange('images', index, e.target.value)}
                  placeholder="Enter image URL"
                />
                {formData.images.length > 1 && (
                  <Button type="button" variant="outline" onClick={() => removeArrayField('images', index)}>
                    Remove
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={() => addArrayField('images')}>
              Add Image
            </Button>
          </div>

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

          {/* Stock Management Section */}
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

          <div className={isMobile ? "flex flex-col gap-3" : "flex justify-end space-x-2"}>
            <Button 
              type="submit" 
              disabled={loading}
              className={isMobile ? "w-full h-12 rounded-full font-medium" : ""}
            >
              {loading ? 'Saving...' : item ? 'Update Item' : 'Create Item'}
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className={isMobile ? "w-full h-12 rounded-full font-medium" : ""}
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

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
