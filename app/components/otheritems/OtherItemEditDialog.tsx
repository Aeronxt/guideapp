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
import { Plus, Trash2, X } from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';

type OtherItem = Tables<'otheritems'>;
type ProductVariation = Tables<'product_variations'>;
type Supplier = Tables<'suppliers_locations'>;

interface OtherItemEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  item: OtherItem | null;
  onSuccess: () => void;
}

interface VariationForm {
  id?: string;
  sku: string;
  price: string;
  stock_quantity: string;
  extra_data?: any;
}

export const OtherItemEditDialog: React.FC<OtherItemEditDialogProps> = ({
  isOpen,
  onClose,
  item,
  onSuccess
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [variations, setVariations] = useState<VariationForm[]>([]);
  const [existingVariations, setExistingVariations] = useState<ProductVariation[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    base_price: '',
    sku: '',
    supplier_id: 'none',
    category: '',
    tags: [] as string[],
    is_on_sale: false,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    trending: false,
    discount_percentage: '',
    vat: '',
    vat_inclusive: 'no' as 'yes' | 'no',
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

  // Load item data and variations when dialog opens
  useEffect(() => {
    if (isOpen && item) {
      setFormData({
        name: item.name || '',
        description: item.description || '',
        base_price: item.base_price?.toString() || '',
        sku: item.sku || '',
        supplier_id: item.supplier_id || 'none',
        category: item.category || '',
        tags: item.tags || [],
        is_on_sale: item.is_on_sale || false,
        is_featured: item.is_featured || false,
        is_bestseller: item.is_bestseller || false,
        is_new: item.is_new || false,
        trending: item.trending || false,
        discount_percentage: item.discount_percentage?.toString() || '',
        vat: item.vat?.toString() || '',
        vat_inclusive: (item.vat_inclusive as 'yes' | 'no') || 'no',
      });

      // Fetch existing product variations
      const fetchVariations = async () => {
        const { data } = await supabase
          .from('product_variations')
          .select('*')
          .eq('product_id', item.id)
          .eq('product_type', 'otheritems');
        
        if (data) {
          setExistingVariations(data);
          setVariations(data.map(v => ({
            id: v.id,
            sku: v.sku,
            price: v.price?.toString() || '',
            stock_quantity: v.stock_quantity?.toString() || '0',
            extra_data: v.extra_data
          })));
        } else {
          setVariations([{ sku: '', price: '', stock_quantity: '0' }]);
        }
      };
      fetchVariations();
    }
  }, [isOpen, item]);

  const addVariation = () => {
    setVariations([...variations, { sku: '', price: '', stock_quantity: '0' }]);
  };

  const removeVariation = (index: number) => {
    const newVariations = variations.filter((_, i) => i !== index);
    setVariations(newVariations);
  };

  const updateVariation = (index: number, field: keyof VariationForm, value: string) => {
    const newVariations = [...variations];
    newVariations[index] = { ...newVariations[index], [field]: value };
    setVariations(newVariations);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item || !profile?.brand_id) return;

    setLoading(true);

    try {
      // Validate required fields
      if (!formData.name.trim()) {
        throw new Error('Item name is required');
      }
      if (!formData.sku.trim()) {
        throw new Error('SKU is required');
      }

      // Validate base_price
      const basePrice = parseFloat(formData.base_price);
      if (isNaN(basePrice) || basePrice < 0) {
        throw new Error('Base price must be a valid positive number');
      }

      // Validate VAT (must be 0-100 per Supabase constraint)
      if (formData.vat) {
        const vatValue = parseFloat(formData.vat);
        if (isNaN(vatValue) || vatValue < 0 || vatValue > 100) {
          throw new Error('VAT must be between 0 and 100');
        }
      }

      // Validate discount_percentage (must be 0-100 per Supabase constraint)
      if (formData.discount_percentage) {
        const discountValue = parseInt(formData.discount_percentage);
        if (isNaN(discountValue) || discountValue < 0 || discountValue > 100) {
          throw new Error('Discount percentage must be between 0 and 100');
        }
      }

      // Validate vat_inclusive (must be 'yes' or 'no' per Supabase constraint)
      if (formData.vat_inclusive && !['yes', 'no'].includes(formData.vat_inclusive)) {
        throw new Error('VAT inclusive must be either "yes" or "no"');
      }

      // Validate variations
      const validVariations = variations.filter(v => v.sku.trim() && v.price && v.stock_quantity);
      if (validVariations.length === 0) {
        throw new Error('Please add at least one variation with SKU, price, and stock quantity');
      }

      // Validate variation prices and stock
      for (const variation of validVariations) {
        const variationPrice = parseFloat(variation.price);
        if (isNaN(variationPrice) || variationPrice < 0) {
          throw new Error(`Variation "${variation.sku}" must have a valid positive price`);
        }
        const stockQty = parseInt(variation.stock_quantity);
        if (isNaN(stockQty) || stockQty < 0) {
          throw new Error(`Variation "${variation.sku}" must have a valid stock quantity (0 or greater)`);
        }
      }

      // Update the other item
      const updateData: any = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        base_price: basePrice,
        sku: formData.sku.trim(),
        supplier_id: formData.supplier_id === 'none' ? null : formData.supplier_id,
        category: formData.category.trim() || null,
        tags: formData.tags,
        is_on_sale: formData.is_on_sale,
        is_featured: formData.is_featured,
        is_bestseller: formData.is_bestseller,
        is_new: formData.is_new,
        trending: formData.trending,
        discount_percentage: formData.discount_percentage ? parseInt(formData.discount_percentage) : null,
        vat: formData.vat ? parseFloat(formData.vat) : null,
        vat_inclusive: formData.vat_inclusive,
      };

      const { error: updateError } = await supabase
        .from('otheritems')
        .update(updateData)
        .eq('id', item.id);

      if (updateError) throw updateError;

      // Handle product variations
      const variationIdsToKeep = validVariations.filter(v => v.id).map(v => v.id!);
      
      // Delete variations that are no longer in the list
      const variationsToDelete = existingVariations.filter(v => !variationIdsToKeep.includes(v.id));
      if (variationsToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('product_variations')
          .delete()
          .in('id', variationsToDelete.map(v => v.id));
        if (deleteError) throw deleteError;
      }

      // Update or insert variations
      for (const variation of validVariations) {
        const variationData = {
          product_id: item.id,
          product_type: 'otheritems',
          sku: variation.sku.trim(),
          price: parseFloat(variation.price) || 0,
          stock_quantity: parseInt(variation.stock_quantity) || 0,
          extra_data: variation.extra_data || {},
        };

        if (variation.id) {
          // Update existing variation
          const { error: updateVarError } = await supabase
            .from('product_variations')
            .update(variationData)
            .eq('id', variation.id);
          if (updateVarError) throw updateVarError;
        } else {
          // Insert new variation
          const { error: insertVarError } = await supabase
            .from('product_variations')
            .insert([variationData]);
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
        style={{background: 'rgba(50, 40, 80, 0.6)'}}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      >
        <motion.div
          onClick={(e) => e.stopPropagation()} 
          className="relative w-full max-w-2xl h-[90vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden" 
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
            {/* Header */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Edit Other Item</h2>
              <p className="mt-1 text-sm text-gray-500" style={{ opacity: 0.7 }}>
                Update the item details and manage stock variations
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto px-8 pb-4 space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                  
                  <div>
                    <Label htmlFor="name" className="text-sm font-medium text-gray-700 mb-2 block">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="description" className="text-sm font-medium text-gray-700 mb-2 block">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="base_price" className="text-sm font-medium text-gray-700 mb-2 block">Base Price *</Label>
                      <Input
                        id="base_price"
                        type="number"
                        step="0.01"
                        value={formData.base_price}
                        onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                        className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                        required
                      />
                    </div>

                    <div>
                      <Label htmlFor="sku" className="text-sm font-medium text-gray-700 mb-2 block">SKU *</Label>
                      <Input
                        id="sku"
                        value={formData.sku}
                        onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                        className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="category" className="text-sm font-medium text-gray-700 mb-2 block">Category</Label>
                      <Input
                        id="category"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <Label htmlFor="supplier_id" className="text-sm font-medium text-gray-700 mb-2 block">Supplier</Label>
                      <Select
                        value={formData.supplier_id}
                        onValueChange={(value) => setFormData({ ...formData, supplier_id: value })}
                      >
                        <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                          <SelectValue placeholder="Select supplier" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">None</SelectItem>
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
                      <Label htmlFor="vat" className="text-sm font-medium text-gray-700 mb-2 block">VAT (%)</Label>
                      <Input
                        id="vat"
                        type="number"
                        step="0.01"
                        value={formData.vat}
                        onChange={(e) => setFormData({ ...formData, vat: e.target.value })}
                        className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                      />
                    </div>

                    <div>
                      <Label htmlFor="vat_inclusive" className="text-sm font-medium text-gray-700 mb-2 block">VAT Inclusive</Label>
                      <Select
                        value={formData.vat_inclusive}
                        onValueChange={(value: 'yes' | 'no') => setFormData({ ...formData, vat_inclusive: value })}
                      >
                        <SelectTrigger className="w-full h-11 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="discount_percentage" className="text-sm font-medium text-gray-700 mb-2 block">Discount Percentage</Label>
                    <Input
                      id="discount_percentage"
                      type="number"
                      min="0"
                      max="100"
                      value={formData.discount_percentage}
                      onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {/* Flags */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Flags</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_on_sale"
                        checked={formData.is_on_sale}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_on_sale: checked as boolean })}
                      />
                      <Label htmlFor="is_on_sale" className="text-sm text-gray-700 cursor-pointer">On Sale</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_featured"
                        checked={formData.is_featured}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_featured: checked as boolean })}
                      />
                      <Label htmlFor="is_featured" className="text-sm text-gray-700 cursor-pointer">Featured</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_bestseller"
                        checked={formData.is_bestseller}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_bestseller: checked as boolean })}
                      />
                      <Label htmlFor="is_bestseller" className="text-sm text-gray-700 cursor-pointer">Bestseller</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="is_new"
                        checked={formData.is_new}
                        onCheckedChange={(checked) => setFormData({ ...formData, is_new: checked as boolean })}
                      />
                      <Label htmlFor="is_new" className="text-sm text-gray-700 cursor-pointer">New</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="trending"
                        checked={formData.trending}
                        onCheckedChange={(checked) => setFormData({ ...formData, trending: checked as boolean })}
                      />
                      <Label htmlFor="trending" className="text-sm text-gray-700 cursor-pointer">Trending</Label>
                    </div>
                  </div>
                </div>

                {/* Product Variations (Stock) */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">Stock Variations</h3>
                    <Button 
                      type="button" 
                      onClick={addVariation} 
                      size="sm"
                      className="h-9 px-4 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Variation
                    </Button>
                  </div>

                  {variations.length === 0 && (
                    <p className="text-sm text-gray-500">No variations added. Click "Add Variation" to add stock.</p>
                  )}

                  <div className="space-y-3">
                    {variations.map((variation, index) => (
                      <div key={index} className="rounded-xl p-4 space-y-3 bg-white">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-900">Variation {index + 1}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeVariation(index)}
                            className="h-8 w-8 p-0 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <Label className="text-xs font-medium text-gray-600 mb-1 block">SKU *</Label>
                            <Input
                              value={variation.sku}
                              onChange={(e) => updateVariation(index, 'sku', e.target.value)}
                              placeholder="SKU"
                              className="h-10 text-sm rounded-lg border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                              required
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-medium text-gray-600 mb-1 block">Price *</Label>
                            <Input
                              type="number"
                              step="0.01"
                              value={variation.price}
                              onChange={(e) => updateVariation(index, 'price', e.target.value)}
                              placeholder="0.00"
                              className="h-10 text-sm rounded-lg border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                              required
                            />
                          </div>
                          <div>
                            <Label className="text-xs font-medium text-gray-600 mb-1 block">Stock *</Label>
                            <Input
                              type="number"
                              min="0"
                              value={variation.stock_quantity}
                              onChange={(e) => updateVariation(index, 'stock_quantity', e.target.value)}
                              placeholder="0"
                              className="h-10 text-sm rounded-lg border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
                              required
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
