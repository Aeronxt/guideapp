'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { Plus, Trash2, X } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';

type ProductItem = Tables<'products'>;
type ProductVariant = Tables<'product_variants'>;
type Supplier = Tables<'suppliers_locations'>;

interface ElectronicsEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: ProductItem | null;
  onSuccess: () => void;
}

interface VariantForm {
  id?: string;
  sku_variant: string;
  color: string;
  storage_capacity: string;
  ram: string;
  price: string;
  stock_qty: string;
  discount_price: string;
  cost_price: string;
}

const ELECTRONICS_TYPES = [
  { key: 'phone', label: 'Phone' },
  { key: 'laptop', label: 'Laptop' },
  { key: 'tablet', label: 'Tablet' },
  { key: 'smartwatch', label: 'Smartwatch' },
  { key: 'tv', label: 'TV' },
  { key: 'audio', label: 'Audio' },
  { key: 'accessory', label: 'Accessory' },
  { key: 'other', label: 'Other' },
];

export const ElectronicsEditDialog: React.FC<ElectronicsEditDialogProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { mode } = useTheme();
  const [loading, setLoading] = useState(false);
  const isDarkMode = mode === 'dark';
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [variants, setVariants] = useState<VariantForm[]>([]);
  const [existingVariants, setExistingVariants] = useState<ProductVariant[]>([]);

  const [formData, setFormData] = useState({
    product_name: '',
    brand: '',
    model: '',
    description: '',
    electronics_type: '',
    base_price: '',
    sku: '',
    supplier_id: 'none',
    vat: '',
    vat_inclusive: 'no' as 'yes' | 'no',
    is_featured: false,
  });

  // Fetch suppliers
  useEffect(() => {
    const fetchSuppliers = async () => {
      if (!profile?.brand_id) return;
      const { data } = await supabase
        .from('suppliers_locations')
        .select('*')
        .eq('brand_id', profile.brand_id);
      if (data) setSuppliers(data);
    };
    fetchSuppliers();
  }, [profile?.brand_id]);

  // Load item data and variants when dialog opens
  useEffect(() => {
    if (isOpen && item) {
      setFormData({
        product_name: item.product_name || item.name || '',
        brand: item.brand || '',
        model: item.model || '',
        description: item.description || '',
        electronics_type: item.electronics_type || '',
        base_price: item.base_price?.toString() || '',
        sku: item.sku || '',
        supplier_id: item.supplier_id || 'none',
        vat: item.vat?.toString() || '',
        vat_inclusive: (item.vat_inclusive as 'yes' | 'no') || 'no',
        is_featured: item.is_featured || false,
      });

      // Fetch existing product variants
      const fetchVariants = async () => {
        const { data } = await supabase
          .from('product_variants')
          .select('*')
          .eq('product_id', item.id);
        
        if (data) {
          setExistingVariants(data);
          setVariants(data.map(v => ({
            id: v.id,
            sku_variant: v.sku_variant,
            color: v.color || '',
            storage_capacity: v.storage_capacity || '',
            ram: v.ram || '',
            price: v.price?.toString() || '',
            stock_qty: v.stock_qty?.toString() || '0',
            discount_price: v.discount_price?.toString() || '',
            cost_price: v.cost_price?.toString() || '',
          })));
        } else {
          setVariants([{ sku_variant: '', color: '', storage_capacity: '', ram: '', price: '', stock_qty: '0', discount_price: '', cost_price: '' }]);
        }
      };
      fetchVariants();
    }
  }, [isOpen, item]);

  const addVariant = () => {
    setVariants([...variants, { sku_variant: '', color: '', storage_capacity: '', ram: '', price: '', stock_qty: '0', discount_price: '', cost_price: '' }]);
  };

  const removeVariant = (index: number) => {
    const newVariants = variants.filter((_, i) => i !== index);
    setVariants(newVariants);
  };

  const updateVariant = (index: number, field: keyof VariantForm, value: string) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: value };
    setVariants(newVariants);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !profile?.brand_id) return;

    setLoading(true);

    try {
      // Validate required fields
      if (!formData.product_name.trim()) {
        throw new Error('Product name is required');
      }
      if (!formData.brand.trim()) {
        throw new Error('Brand is required');
      }
      if (!formData.electronics_type) {
        throw new Error('Electronics type is required');
      }
      if (!formData.sku.trim()) {
        throw new Error('SKU is required');
      }

      // Validate VAT (if provided)
      if (formData.vat) {
        const vatValue = parseFloat(formData.vat);
        if (isNaN(vatValue) || vatValue < 0 || vatValue > 100) {
          throw new Error('VAT must be between 0 and 100');
        }
      }

      // Validate base_price
      const basePrice = parseFloat(formData.base_price);
      if (isNaN(basePrice) || basePrice < 0) {
        throw new Error('Base price must be a valid positive number');
      }

      // Validate vat_inclusive (must be 'yes' or 'no')
      if (formData.vat_inclusive && !['yes', 'no'].includes(formData.vat_inclusive)) {
        throw new Error('VAT inclusive must be either "yes" or "no"');
      }

      // Validate variants
      const validVariants = variants.filter(v => v.sku_variant.trim() && v.price && v.stock_qty);
      if (validVariants.length === 0) {
        throw new Error('Please add at least one variant with SKU, price, and stock quantity');
      }

      // Validate variant prices and stock
      for (const variant of validVariants) {
        const variantPrice = parseFloat(variant.price);
        if (isNaN(variantPrice) || variantPrice < 0) {
          throw new Error(`Variant "${variant.sku_variant}" must have a valid positive price`);
        }
        const stockQty = parseInt(variant.stock_qty);
        if (isNaN(stockQty) || stockQty < 0) {
          throw new Error(`Variant "${variant.sku_variant}" must have a valid stock quantity (0 or greater)`);
        }
        if (variant.discount_price) {
          const discountPrice = parseFloat(variant.discount_price);
          if (isNaN(discountPrice) || discountPrice < 0 || discountPrice > variantPrice) {
            throw new Error(`Variant "${variant.sku_variant}" discount price must be between 0 and the variant price`);
          }
        }
        if (variant.cost_price) {
          const costPrice = parseFloat(variant.cost_price);
          if (isNaN(costPrice) || costPrice < 0) {
            throw new Error(`Variant "${variant.sku_variant}" cost price must be a valid positive number`);
          }
        }
      }

      // Update the product
      const updateData: any = {
        product_name: formData.product_name.trim(),
        name: formData.product_name.trim(),
        brand: formData.brand.trim() || '',
        model: formData.model.trim() || null,
        description: formData.description.trim() || null,
        electronics_type: formData.electronics_type || null,
        base_price: basePrice,
        sku: formData.sku.trim(),
        supplier_id: formData.supplier_id === 'none' ? null : formData.supplier_id,
        vat: formData.vat ? parseFloat(formData.vat) : null,
        vat_inclusive: formData.vat_inclusive,
        is_featured: formData.is_featured,
      };

      const { error: updateError } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', item.id);

      if (updateError) throw updateError;

      // Handle product variants
      const variantIdsToKeep = validVariants.filter(v => v.id).map(v => v.id!);
      
      // Delete variants that are no longer in the list
      const variantsToDelete = existingVariants.filter(v => !variantIdsToKeep.includes(v.id));
      if (variantsToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('product_variants')
          .delete()
          .in('id', variantsToDelete.map(v => v.id));
        if (deleteError) throw deleteError;
      }

      // Update or insert variants
      for (const variant of validVariants) {
        const variantData = {
          product_id: item.id,
          sku_variant: variant.sku_variant.trim(),
          color: variant.color.trim() || null,
          storage_capacity: variant.storage_capacity.trim() || null,
          ram: variant.ram.trim() || null,
          price: parseFloat(variant.price) || 0,
          stock_qty: parseInt(variant.stock_qty) || 0,
          discount_price: variant.discount_price ? parseFloat(variant.discount_price) : null,
          cost_price: variant.cost_price ? parseFloat(variant.cost_price) : null,
        };

        if (variant.id) {
          // Update existing variant
          const { error: updateVarError } = await supabase
            .from('product_variants')
            .update(variantData)
            .eq('id', variant.id);
          if (updateVarError) throw updateVarError;
        } else {
          // Insert new variant
          const { error: insertVarError } = await supabase
            .from('product_variants')
            .insert([variantData]);
          if (insertVarError) throw insertVarError;
        }
      }

      // Close modal and trigger success callback
      onClose();
      onSuccess();
    } catch (error) {
      console.error('Error updating item:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update item",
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
        style={{background: isDarkMode ? 'rgba(0, 0, 0, 0.7)' : 'rgba(50, 40, 80, 0.6)'}}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      >
        <motion.div
          onClick={(e) => e.stopPropagation()} 
          className={isDarkMode 
            ? "relative w-full max-w-2xl h-[90vh] bg-gray-900 rounded-t-3xl shadow-2xl flex flex-col overflow-hidden" 
            : "relative w-full max-w-2xl h-[90vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
          }
          style={!isDarkMode ? {
            backgroundColor: '#fbfaff',
            backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)',
            backgroundSize: '25px 25px'
          } : {}}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        >
          <button 
            onClick={onClose} 
            className={`absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 rounded-full transition-colors focus:outline-none focus:ring-2 ${
              isDarkMode 
                ? "bg-gray-800 hover:bg-gray-700 focus:ring-gray-600" 
                : "bg-gray-100 hover:bg-gray-200 focus:ring-gray-400"
            }`}
            aria-label="Close modal"
          >
            <X className={`w-5 h-5 ${isDarkMode ? "text-gray-300" : "text-gray-700"}`} />
          </button>

          <div className="flex-shrink-0 p-8 pb-4 pt-12">
            <div>
              <h2 className={`text-2xl font-bold ${isDarkMode ? "text-white" : "text-gray-900"}`}>Edit Electronics Item</h2>
              <p className={`mt-1 text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`} style={{ opacity: 0.7 }}>
                Update the item details and manage stock variants
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-8 pb-4 space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>Basic Information</h3>
                
                <div>
                  <Label htmlFor="product_name" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Product Name *</Label>
                  <Input
                    id="product_name"
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                      isDarkMode 
                        ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                        : "border-gray-200"
                    }`}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="brand" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Brand *</Label>
                    <Input
                      id="brand"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                          : "border-gray-200"
                      }`}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="model" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Model</Label>
                    <Input
                      id="model"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                          : "border-gray-200"
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className={`w-full px-4 py-3 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all resize-none ${
                      isDarkMode 
                        ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                        : "border-gray-200"
                    }`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="electronics_type" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Electronics Type *</Label>
                    <Select
                      value={formData.electronics_type}
                      onValueChange={(value) => setFormData({ ...formData, electronics_type: value })}
                    >
                      <SelectTrigger className={`w-full h-11 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white" 
                          : "border-gray-200"
                      }`}>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent className={isDarkMode ? "bg-gray-800 border-gray-700" : ""}>
                        {ELECTRONICS_TYPES.map(type => (
                          <SelectItem key={type.key} value={type.key} className={isDarkMode ? "text-white hover:bg-gray-700" : ""}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="base_price" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Base Price *</Label>
                    <Input
                      id="base_price"
                      type="number"
                      step="0.01"
                      value={formData.base_price}
                      onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                          : "border-gray-200"
                      }`}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="sku" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>SKU *</Label>
                    <Input
                      id="sku"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                          : "border-gray-200"
                      }`}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="supplier_id" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Supplier</Label>
                    <Select
                      value={formData.supplier_id}
                      onValueChange={(value) => setFormData({ ...formData, supplier_id: value })}
                    >
                      <SelectTrigger className={`w-full h-11 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white" 
                          : "border-gray-200"
                      }`}>
                        <SelectValue placeholder="Select supplier" />
                      </SelectTrigger>
                      <SelectContent className={isDarkMode ? "bg-gray-800 border-gray-700" : ""}>
                        <SelectItem value="none" className={isDarkMode ? "text-white hover:bg-gray-700" : ""}>None</SelectItem>
                        {suppliers.map(supplier => (
                          <SelectItem key={supplier.id} value={supplier.id} className={isDarkMode ? "text-white hover:bg-gray-700" : ""}>
                            {supplier.supplier_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="vat" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>VAT (%)</Label>
                    <Input
                      id="vat"
                      type="number"
                      step="0.01"
                      value={formData.vat}
                      onChange={(e) => setFormData({ ...formData, vat: e.target.value })}
                      className={`w-full h-11 px-4 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white placeholder-gray-400" 
                          : "border-gray-200"
                      }`}
                    />
                  </div>

                  <div>
                    <Label htmlFor="vat_inclusive" className={`text-sm font-medium mb-2 block ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>VAT Inclusive</Label>
                    <Select
                      value={formData.vat_inclusive}
                      onValueChange={(value: 'yes' | 'no') => setFormData({ ...formData, vat_inclusive: value })}
                    >
                      <SelectTrigger className={`w-full h-11 rounded-xl border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                        isDarkMode 
                          ? "bg-gray-800 border-gray-700 text-white" 
                          : "border-gray-200"
                      }`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className={isDarkMode ? "bg-gray-800 border-gray-700" : ""}>
                        <SelectItem value="yes" className={isDarkMode ? "text-white hover:bg-gray-700" : ""}>Yes</SelectItem>
                        <SelectItem value="no" className={isDarkMode ? "text-white hover:bg-gray-700" : ""}>No</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Flags */}
              <div className="space-y-3">
                <h3 className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>Flags</h3>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="is_featured"
                    checked={formData.is_featured}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked as boolean })}
                    className={isDarkMode ? "border-gray-600" : ""}
                  />
                  <Label htmlFor="is_featured" className={`text-sm cursor-pointer ${isDarkMode ? "text-gray-300" : "text-gray-700"}`}>Featured</Label>
                </div>
              </div>

              {/* Product Variants (Stock) */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className={`text-lg font-semibold ${isDarkMode ? "text-white" : "text-gray-900"}`}>Stock Variants</h3>
                  <Button 
                    type="button" 
                    onClick={addVariant} 
                    size="sm"
                    className={`h-9 px-4 rounded-full ${
                      isDarkMode 
                        ? "bg-gray-800 hover:bg-gray-700 text-gray-200" 
                        : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                    }`}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Variant
                  </Button>
                </div>

                {variants.length === 0 && (
                  <p className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>No variants added. Click "Add Variant" to add stock.</p>
                )}

                <div className="space-y-3">
                  {variants.map((variant, index) => (
                    <div key={index} className={`rounded-xl p-4 space-y-3 ${isDarkMode ? "bg-gray-800" : "bg-white"}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-medium ${isDarkMode ? "text-white" : "text-gray-900"}`}>Variant {index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeVariant(index)}
                          className={`h-8 w-8 p-0 ${isDarkMode ? "hover:bg-red-900/30" : "hover:bg-red-50"}`}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>SKU Variant *</Label>
                          <Input
                            value={variant.sku_variant}
                            onChange={(e) => updateVariant(index, 'sku_variant', e.target.value)}
                            placeholder="SKU"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                            required
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Color</Label>
                          <Input
                            value={variant.color}
                            onChange={(e) => updateVariant(index, 'color', e.target.value)}
                            placeholder="Color"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Storage</Label>
                          <Input
                            value={variant.storage_capacity}
                            onChange={(e) => updateVariant(index, 'storage_capacity', e.target.value)}
                            placeholder="e.g., 128GB"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>RAM</Label>
                          <Input
                            value={variant.ram}
                            onChange={(e) => updateVariant(index, 'ram', e.target.value)}
                            placeholder="e.g., 8GB"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Price *</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={variant.price}
                            onChange={(e) => updateVariant(index, 'price', e.target.value)}
                            placeholder="0.00"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                            required
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Stock *</Label>
                          <Input
                            type="number"
                            min="0"
                            value={variant.stock_qty}
                            onChange={(e) => updateVariant(index, 'stock_qty', e.target.value)}
                            placeholder="0"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                            required
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Discount Price</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={variant.discount_price}
                            onChange={(e) => updateVariant(index, 'discount_price', e.target.value)}
                            placeholder="0.00"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                          />
                        </div>
                        <div>
                          <Label className={`text-xs font-medium mb-1 block ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}>Cost Price</Label>
                          <Input
                            type="number"
                            step="0.01"
                            value={variant.cost_price}
                            onChange={(e) => updateVariant(index, 'cost_price', e.target.value)}
                            placeholder="0.00"
                            className={`h-10 text-sm rounded-lg border focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 ${
                              isDarkMode 
                                ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400" 
                                : "border-gray-200"
                            }`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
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
                  className={`flex-1 h-12 rounded-full ${
                    isDarkMode 
                      ? "border-gray-700 hover:bg-gray-800 text-gray-300" 
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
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
                    'Save Changes'
                  )}
                </Button>
              </div>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
    </>
  );
};

