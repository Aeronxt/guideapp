'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronRight, Upload, Plus, Check, Package, DollarSign, ImageIcon, Tag, Loader2, Sparkles, Percent, Star, TrendingUp, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import { useOnboarding } from '@/hooks/use-onboarding';
import { Switch } from '@/app/components/ui/switch';
import imageCompression from 'browser-image-compression';

interface Supplier {
  id: string;
  supplier_name: string;
}

interface MobileOtherItemsAddViewProps {
  onBack: () => void;
  onDone: () => void;
}

const swiftTransition = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6,
};

export const MobileOtherItemsAddView: React.FC<MobileOtherItemsAddViewProps> = ({ onBack, onDone }) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const { getCurrencySymbol } = useCurrency();
  const { triggerSuccess } = useHapticFeedback();
  const { updateStep } = useOnboarding();

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [newTag, setNewTag] = useState('');

  // Complex pricing
  const [enableComplexPricing, setEnableComplexPricing] = useState(false);
  const [wholesalePrice, setWholesalePrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [profitMargin, setProfitMargin] = useState(0);

  // VAT
  const [enableStandardVAT, setEnableStandardVAT] = useState(false);
  const [enableCustomVAT, setEnableCustomVAT] = useState(false);
  const [vatType, setVatType] = useState<'inclusive' | 'exclusive' | null>(null);
  const [customVATPercentage, setCustomVATPercentage] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    base_price: '',
    discount_percentage: '',
    sku: '',
    supplier_id: 'none',
    category: '',
    tags: [] as string[],
    is_on_sale: false,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    trending: false,
  });

  useEffect(() => {
    if (profile?.brand_id) {
      fetchSuppliers();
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

  useEffect(() => {
    if (enableComplexPricing && wholesalePrice && sellingPrice) {
      const wholesale = parseFloat(wholesalePrice);
      const selling = parseFloat(sellingPrice);
      if (!isNaN(wholesale) && !isNaN(selling) && wholesale > 0) {
        const margin = ((selling - wholesale) / wholesale) * 100;
        setProfitMargin(Math.round(margin * 100) / 100);
      } else {
        setProfitMargin(0);
      }
    }
  }, [wholesalePrice, sellingPrice, enableComplexPricing]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (uploadedImages.length + files.length > 5) {
      toast({ title: "Too many images", description: "Maximum 5 images allowed.", variant: "destructive" });
      return;
    }

    setUploading(true);
    const newImages: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const options = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true };
        const compressedFile = await imageCompression(file, options);
        const fileExt = file.name.split('.').pop();
        const fileName = `${profile?.brand_id}/${Date.now()}_${i}.${fileExt}`;

        const { error } = await supabase.storage.from('product-images').upload(fileName, compressedFile);
        if (error) throw error;

        const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(fileName);
        newImages.push(publicUrl);
      }

      setUploadedImages([...uploadedImages, ...newImages]);
      toast({ title: "Success", description: "Images uploaded successfully" });
    } catch (error) {
      console.error('Error uploading images:', error);
      toast({ title: "Error", description: "Failed to upload images", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index: number) => {
    setUploadedImages(uploadedImages.filter((_, i) => i !== index));
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] });
      setNewTag('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData({ ...formData, tags: formData.tags.filter(t => t !== tag) });
  };

  const handleSubmit = async () => {
    if (!profile?.brand_id) {
      toast({ title: "Error", description: "Brand ID not found", variant: "destructive" });
      return;
    }

    if (!formData.name.trim()) {
      toast({ title: "Validation Error", description: "Product name is required", variant: "destructive" });
      return;
    }

    if (!enableComplexPricing && !formData.base_price) {
      toast({ title: "Validation Error", description: "Price is required", variant: "destructive" });
      return;
    }

    if (enableComplexPricing && (!wholesalePrice || !sellingPrice)) {
      toast({ title: "Validation Error", description: "Wholesale and selling prices are required", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      let vatValue = null;
      let vatInclusiveValue = null;
      
      if (enableStandardVAT) {
        vatValue = 15;
        vatInclusiveValue = vatType === 'inclusive' ? 'yes' : 'no';
      } else if (enableCustomVAT && customVATPercentage) {
        vatValue = parseFloat(customVATPercentage);
        vatInclusiveValue = vatType === 'inclusive' ? 'yes' : 'no';
      }

      const itemData: any = {
        brand_id: profile.brand_id,
        name: formData.name,
        description: formData.description || null,
        base_price: enableComplexPricing ? parseFloat(sellingPrice) : parseFloat(formData.base_price),
        sku: formData.sku || `OTHER-${Date.now()}`,
        supplier_id: formData.supplier_id !== 'none' ? formData.supplier_id : null,
        category: formData.category || null,
        tags: formData.tags,
        images: uploadedImages,
        is_on_sale: formData.is_on_sale,
        is_featured: formData.is_featured,
        is_bestseller: formData.is_bestseller,
        is_new: formData.is_new,
        trending: formData.trending,
        discount_percentage: formData.discount_percentage ? parseInt(formData.discount_percentage) : null,
        vat: vatValue,
        vat_inclusive: vatInclusiveValue,
      };

      if (enableComplexPricing) {
        itemData.wholesale_price = parseFloat(wholesalePrice);
        itemData.selling_price = parseFloat(sellingPrice);
        itemData.profit_margin = profitMargin;
      }

      const { error } = await supabase.from('otheritems').insert([itemData]);
      if (error) throw error;

      await triggerSuccess();
      toast({ title: "Success", description: "Other item added successfully" });
      await updateStep(3, true);
      onDone();
    } catch (error) {
      console.error('Error adding item:', error);
      toast({ title: "Error", description: error instanceof Error ? error.message : "Failed to add item", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const steps = [
    { title: 'Basic Info', icon: Package },
    { title: 'Pricing', icon: DollarSign },
    { title: 'Images & Tags', icon: ImageIcon },
    { title: 'Settings', icon: Tag },
  ];

  const isStepValid = () => {
    switch (currentStep) {
      case 0:
        return formData.name.trim() !== '';
      case 1:
        return enableComplexPricing ? (wholesalePrice && sellingPrice) : formData.base_price;
      case 2:
        return true;
      case 3:
        return true;
      default:
        return true;
    }
  };

  return (
    <div className="fixed inset-0 bg-white dark:bg-black z-50 flex flex-col rounded-t-3xl pt-safe" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      <motion.div className="bg-white dark:bg-black border-b border-gray-100 dark:border-gray-800 px-4 py-4" initial={{ y: -100 }} animate={{ y: 0 }} transition={swiftTransition}>
        <div className="flex items-center justify-between mb-4">
          <motion.button onClick={onBack} className="p-2 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-900 rounded-full transition-colors" whileTap={{ scale: 0.95 }}>
            <X className="w-6 h-6 text-gray-700 dark:text-gray-300 dark:text-gray-300" />
          </motion.button>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white dark:text-white">Add Other Item</h1>
          <div className="w-10" />
        </div>

        <div className="flex items-center justify-between mb-2">
          {steps.map((step, index) => (
            <React.Fragment key={index}>
              <div className="flex flex-col items-center flex-1">
                <motion.div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    index === currentStep ? 'bg-blue-600 dark:bg-white dark:bg-gray-900 text-white dark:text-black shadow-lg' : index < currentStep ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-800 text-gray-400 dark:text-gray-500 dark:text-gray-400'
                  }`}
                  animate={{ scale: index === currentStep ? 1.1 : 1 }}
                >
                  {index < currentStep ? <Check className="w-5 h-5" /> : <step.icon className="w-5 h-5" />}
                </motion.div>
                <span className={`text-xs mt-1 ${index === currentStep ? 'text-blue-600 dark:text-white font-semibold' : 'text-gray-500 dark:text-gray-400 dark:text-gray-400'}`}>{step.title}</span>
              </div>
              {index < steps.length - 1 && <div className={`h-1 flex-1 mx-2 rounded ${index < currentStep ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-800'}`} />}
            </React.Fragment>
          ))}
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentStep}
            custom={direction}
            initial={{ x: direction > 0 ? 300 : -300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: direction > 0 ? -300 : 300, opacity: 0 }}
            transition={swiftTransition}
          >
            {currentStep === 0 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">Product Name *</label>
                  <input
                    placeholder="Enter product name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-900 dark:bg-gray-900 text-gray-900 dark:text-white dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Description</label>
                  <textarea
                    placeholder="Enter product description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[100px]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">SKU</label>
                  <input
                    placeholder="Auto-generated if empty"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Category</label>
                  <input
                    placeholder="Enter category"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Supplier</label>
                  <select
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="none">No Supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>{supplier.supplier_name}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="bg-blue-50 rounded-xl p-4 mb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">Complex Pricing</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Track wholesale & selling prices</p>
                    </div>
                    <Switch checked={enableComplexPricing} onCheckedChange={setEnableComplexPricing} />
                  </div>
                </div>

                {enableComplexPricing ? (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Wholesale Price *</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">{getCurrencySymbol()}</span>
                        <input
                          type="number"
                          placeholder="0.00"
                          value={wholesalePrice}
                          onChange={(e) => setWholesalePrice(e.target.value)}
                          className="w-full px-4 py-3 pl-8 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Selling Price *</label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">{getCurrencySymbol()}</span>
                        <input
                          type="number"
                          placeholder="0.00"
                          value={sellingPrice}
                          onChange={(e) => setSellingPrice(e.target.value)}
                          className="w-full px-4 py-3 pl-8 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    {profitMargin > 0 && (
                      <div className="bg-green-50 rounded-xl p-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Profit Margin</span>
                          <span className="text-lg font-bold text-green-600">{profitMargin}%</span>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Base Price *</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">{getCurrencySymbol()}</span>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={formData.base_price}
                        onChange={(e) => setFormData({ ...formData, base_price: e.target.value })}
                        className="w-full px-4 py-3 pl-8 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Discount %</label>
                  <input
                    type="number"
                    placeholder="0"
                    min="0"
                    max="100"
                    value={formData.discount_percentage}
                    onChange={(e) => setFormData({ ...formData, discount_percentage: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="space-y-3">
                  <div className="bg-purple-50 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Standard VAT (15%)</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Apply standard VAT rate</p>
                      </div>
                      <Switch checked={enableStandardVAT} onCheckedChange={(checked) => { setEnableStandardVAT(checked); if (checked) setEnableCustomVAT(false); }} />
                    </div>
                  </div>

                  <div className="bg-purple-50 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">Custom VAT</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Set custom VAT percentage</p>
                      </div>
                      <Switch checked={enableCustomVAT} onCheckedChange={(checked) => { setEnableCustomVAT(checked); if (checked) setEnableStandardVAT(false); }} />
                    </div>
                    {enableCustomVAT && (
                      <input
                        type="number"
                        placeholder="VAT %"
                        value={customVATPercentage}
                        onChange={(e) => setCustomVATPercentage(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent mt-2"
                      />
                    )}
                  </div>

                  {(enableStandardVAT || enableCustomVAT) && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setVatType('inclusive')}
                        className={`flex-1 px-4 py-3 rounded-xl font-medium transition ${vatType === 'inclusive' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
                      >
                        VAT Inclusive
                      </button>
                      <button
                        type="button"
                        onClick={() => setVatType('exclusive')}
                        className={`flex-1 px-4 py-3 rounded-xl font-medium transition ${vatType === 'exclusive' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'}`}
                      >
                        VAT Exclusive
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Product Images</label>
                  <div className="grid grid-cols-3 gap-3 mb-3">
                    {uploadedImages.map((image, index) => (
                      <div key={index} className="relative group">
                        <img src={image} alt={`Product ${index + 1}`} className="w-full h-24 object-cover rounded-xl" />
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
                      <label className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl cursor-pointer hover:border-blue-400 transition-colors flex flex-col items-center justify-center h-24">
                        <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                        {uploading ? <div className="text-xs text-gray-500 dark:text-gray-400">Uploading...</div> : <><Upload className="w-6 h-6 text-gray-400 mb-1" /><span className="text-xs text-gray-500 dark:text-gray-400">Upload</span></>}
                      </label>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Upload up to 5 images (max 4MB each)</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Tags</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      placeholder="Add a tag"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      className="flex-1 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button type="button" onClick={addTag} className="px-4 py-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag) => (
                      <div key={tag} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)} className="hover:bg-blue-200 rounded-full p-0.5">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-4">
                {[
                  { key: 'is_on_sale', icon: Percent, color: 'red', label: 'On Sale', desc: 'Mark as on sale' },
                  { key: 'is_featured', icon: Star, color: 'yellow', label: 'Featured', desc: 'Show in featured section' },
                  { key: 'is_bestseller', icon: TrendingUp, color: 'green', label: 'Bestseller', desc: 'Mark as bestseller' },
                  { key: 'is_new', icon: Sparkles, color: 'blue', label: 'New', desc: 'Mark as new arrival' },
                  { key: 'trending', icon: Zap, color: 'purple', label: 'Trending', desc: 'Mark as trending' },
                ].map(({ key, icon: Icon, color, label, desc }) => (
                  <div key={key} className="bg-gray-50 dark:bg-gray-900 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Icon className={`w-5 h-5 text-${color}-500`} />
                        <div>
                          <h3 className="font-semibold text-gray-900 dark:text-white">{label}</h3>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{desc}</p>
                        </div>
                      </div>
                      <Switch checked={formData[key as keyof typeof formData] as boolean} onCheckedChange={(checked) => setFormData({ ...formData, [key]: checked })} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="p-4 border-t border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-3">
          {currentStep > 0 && (
            <button onClick={prevStep} className="px-6 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-200">
              Back
            </button>
          )}
          
          <button
            onClick={currentStep === steps.length - 1 ? handleSubmit : nextStep}
            disabled={!isStepValid() || loading}
            className={`flex-1 px-6 py-3 rounded-xl font-medium flex items-center justify-center gap-2 ${
              isStepValid() && !loading ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {loading ? (
              <><Loader2 className="w-5 h-5 animate-spin" />Creating...</>
            ) : currentStep === steps.length - 1 ? (
              <><Sparkles className="w-5 h-5" />Create Product</>
            ) : (
              <>Continue<ChevronRight className="w-5 h-5" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MobileOtherItemsAddView;
