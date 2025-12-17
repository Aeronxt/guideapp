'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Check, ChevronRight, Cpu, Image as ImageIcon, Package, Plus, Settings2, Sparkles, Tag, Upload, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';

type Supplier = Tables<'suppliers_locations'>;

type AttributeSchema = {
  id: string;
  electronics_type: string;
  attribute_key: string;
  input_type: 'text' | 'number' | 'select' | 'multiselect' | 'json' | 'boolean';
  options_json: any[] | null;
  is_variant_axis: boolean;
  is_required: boolean;
  order_index: number;
};

type ProductDraft = {
  id?: string;
  product_name: string;
  brand: string;
  model?: string;
  description?: string;
  product_category: 'electronics';
  electronics_type: string;
  base_price: number;
  cost_price?: number | null;
  sku: string;
  barcode?: string | null;
  product_images: string[];
  video_url?: string | null;
  status: string;
  shipping_weight?: number | null;
  shipping_dimensions?: string | null;
  display_on_storefront: boolean;
  tags: string[];
};

interface MobileElectronicsAddItemProps {
  onBack: () => void;
  onDone: () => void;
}

const swiftTransition = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6,
};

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

export const MobileElectronicsAddItem: React.FC<MobileElectronicsAddItemProps> = ({ onBack, onDone }) => {
  const { profile } = useAuth();
  const { toast } = useToast();

  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);

  const [subType, setSubType] = useState<string>('');
  // no draft id; we will insert on publish like clothes flow
  const [loading, setLoading] = useState(false);

  const [basic, setBasic] = useState({
    product_name: '',
    brand: '',
    model: '',
    description: '',
    sku: '',
    base_price: '',
    supplier_id: 'none',
  });

  const [attributes, setAttributes] = useState<Record<string, any>>({});
  const [selectedStockOptions, setSelectedStockOptions] = useState<Record<string, string[]>>({}); // Selected tags for stock axes
  const [stockItems, setStockItems] = useState<Array<any>>([]);
  const [stockByAttributes, setStockByAttributes] = useState<Record<string, Record<string, number>>>({});
  const [priceByAttributes, setPriceByAttributes] = useState<Record<string, Record<string, string>>>({});
  const [discountByAttributes, setDiscountByAttributes] = useState<Record<string, Record<string, string>>>({});
  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, string>>({}); // For adding custom options
  const [showCustomInput, setShowCustomInput] = useState<Record<string, boolean>>({}); // Toggle custom input per attribute
  const [inventory, setInventory] = useState({ stock_qty: 0, reorder_level: 0, warehouse_location: '' });
  const [pricing, setPricing] = useState({ tax_class: '', discount_price: '' });
  // Complex pricing and VAT (clothes-style)
  const [enableComplexPricing, setEnableComplexPricing] = useState(false);
  const [wholesalePrice, setWholesalePrice] = useState<string>('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [profitMargin, setProfitMargin] = useState<number>(0);
  const [enableStandardVAT, setEnableStandardVAT] = useState(false);
  const [enableCustomVAT, setEnableCustomVAT] = useState(false);
  const [vatType, setVatType] = useState<'inclusive' | 'exclusive' | null>(null);
  const [customVATPercentage, setCustomVATPercentage] = useState<string>('');
  const [shipping, setShipping] = useState({ weight: '', dimensions: '', display_on_storefront: true });
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  // Helpers to humanize DB-driven keys and values for user-friendly display
  const formatAttributeLabel = useCallback((key: string) => {
    const explicitMap: Record<string, string> = {
      sku: 'SKU',
      cpu: 'CPU',
      gpu: 'GPU',
      ram: 'RAM',
      tv: 'TV',
      os: 'Operating System',
      storage_capacity: 'Storage',
      display_size: 'Display Size',
      battery_life: 'Battery Life',
      battery_capacity_mah: 'Battery Capacity (mAh)',
      warehouse_location: 'Warehouse Location',
      tax_class: 'Tax Class',
      discount_price: 'Discount Price',
      product_name: 'Product Name',
    };
    if (explicitMap[key]) return explicitMap[key];
    const pretty = key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (m) => m.toUpperCase())
      .replace(/\b(Io|Tv|Cpu|Gpu|Ram)\b/gi, (m) => m.toUpperCase());
    return pretty;
  }, []);

  const normalizeOptions = useCallback((options: any[] | null | undefined): Array<{ value: string; label: string }> => {
    if (!Array.isArray(options)) return [];
    return options.map((o: any) => {
      if (o && typeof o === 'object') {
        const value = String(o.value ?? o.code ?? o.key ?? o.id ?? o.label ?? o.name ?? '');
        const label = String(o.label ?? o.name ?? o.title ?? value);
        return { value, label };
      }
      const value = String(o);
      return { value, label: value };
    });
  }, []);

  const formatReviewValue = useCallback((val: any) => {
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    if (Array.isArray(val)) return val.join(', ');
    if (val == null) return '';
    return String(val);
  }, []);

  // Profit helpers
  const calculateProfitMargin = (wholesale: string, selling: string) => {
    const wholesaleNum = parseFloat(wholesale);
    const sellingNum = parseFloat(selling);
    if (isNaN(wholesaleNum) || isNaN(sellingNum) || wholesaleNum === 0) return 0;
    return ((sellingNum - wholesaleNum) / wholesaleNum) * 100;
  };
  const handleWholesalePriceChange = (value: string) => {
    setWholesalePrice(value);
    if (sellingPrice) setProfitMargin(calculateProfitMargin(value, sellingPrice));
  };
  const handleSellingPriceChange = (value: string) => {
    setSellingPrice(value);
    if (wholesalePrice) setProfitMargin(calculateProfitMargin(wholesalePrice, value));
  };

  // Streamlined steps mirror clothes strategy: subtype → basic → media → attributes → stock → pricing → shipping → review
  const steps = useMemo(() => ([
    { id: 'subtype', label: 'Type', icon: Settings2 },
    { id: 'basic', label: 'Basic', icon: Package },
    { id: 'media', label: 'Images', icon: ImageIcon },
    { id: 'attributes', label: 'Specs', icon: Cpu },
    { id: 'stock', label: 'Stock', icon: Sparkles },
    { id: 'pricing', label: 'Pricing', icon: Package },
    { id: 'shipping', label: 'Shipping', icon: Package },
    { id: 'review', label: 'Review', icon: Check },
  ]), []);

  // removed autosave; we will write at publish time

  // Default schema fallback when DB has no configuration
  const buildDefaultSchema = (type: string): AttributeSchema[] => {
    switch (type) {
      case 'phone':
        return [
          { id: 'c', electronics_type: 'phone', attribute_key: 'color', input_type: 'select', options_json: ['Black','White','Blue','Red'], is_variant_axis: true, is_required: true, order_index: 0 },
          { id: 's', electronics_type: 'phone', attribute_key: 'storage_capacity', input_type: 'select', options_json: ['64GB','128GB','256GB'], is_variant_axis: true, is_required: true, order_index: 1 },
          { id: 'r', electronics_type: 'phone', attribute_key: 'ram', input_type: 'select', options_json: ['4GB','6GB','8GB'], is_variant_axis: true, is_required: true, order_index: 2 },
          { id: 'p', electronics_type: 'phone', attribute_key: 'processor', input_type: 'text', options_json: [], is_variant_axis: false, is_required: false, order_index: 3 },
          { id: 'd', electronics_type: 'phone', attribute_key: 'display_size', input_type: 'text', options_json: [], is_variant_axis: false, is_required: false, order_index: 4 },
        ] as any;
      case 'laptop':
        return [
          { id: 'r', electronics_type: 'laptop', attribute_key: 'ram', input_type: 'select', options_json: ['8GB','16GB','32GB'], is_variant_axis: true, is_required: true, order_index: 0 },
          { id: 's', electronics_type: 'laptop', attribute_key: 'storage_capacity', input_type: 'select', options_json: ['256GB','512GB','1TB'], is_variant_axis: true, is_required: true, order_index: 1 },
          { id: 'g', electronics_type: 'laptop', attribute_key: 'gpu', input_type: 'text', options_json: [], is_variant_axis: false, is_required: false, order_index: 2 },
        ] as any;
      case 'smartwatch':
        return [
          { id: 'c', electronics_type: 'smartwatch', attribute_key: 'color', input_type: 'select', options_json: ['Black','Silver','Gold'], is_variant_axis: true, is_required: true, order_index: 0 },
          { id: 'b', electronics_type: 'smartwatch', attribute_key: 'battery_life', input_type: 'text', options_json: [], is_variant_axis: false, is_required: false, order_index: 1 },
        ] as any;
      default:
        return [
          { id: 'c', electronics_type: type, attribute_key: 'color', input_type: 'select', options_json: ['Black','White'], is_variant_axis: true, is_required: false, order_index: 0 },
        ] as any;
    }
  };

  // Fetch suppliers
  useEffect(() => {
    if (profile?.brand_id) {
      const fetchSuppliers = async () => {
        const { data } = await supabase
          .from('suppliers_locations')
          .select('*')
          .eq('brand_id', profile.brand_id!)
          .eq('status', 'active')
          .order('supplier_name');
        if (data) setSuppliers(data);
      };
      fetchSuppliers();
    }
  }, [profile?.brand_id]);

  // Load attribute schema for selected subtype
  const [schema, setSchema] = useState<AttributeSchema[]>([]);
  useEffect(() => {
    (async () => {
      if (!subType) return;
      const { data, error } = await supabase
        .from('attribute_schemas' as any)
        .select('*')
        .eq('electronics_type', subType)
        .order('order_index');
      if (!error && data) {
        const rows = (data as unknown as AttributeSchema[]) || [];
        setSchema(rows.length ? rows : buildDefaultSchema(subType));
      } else {
        setSchema(buildDefaultSchema(subType));
      }
    })();
  }, [subType]);

  // Get available options for an attribute (from schema or custom)
  const getAvailableOptions = useCallback((attributeKey: string): Array<{ value: string; label: string }> => {
    const attr = schema.find(s => s.attribute_key === attributeKey);
    if (!attr) return [];
    return normalizeOptions(attr.options_json);
  }, [schema, normalizeOptions]);

  // Add a stock option tag
  const addStockOption = useCallback((attributeKey: string, value: string) => {
    if (!value.trim()) return;
    setSelectedStockOptions(prev => {
      const current = prev[attributeKey] || [];
      if (current.includes(value.trim())) return prev;
      return { ...prev, [attributeKey]: [...current, value.trim()] };
    });
    setNewOptionInputs(prev => ({ ...prev, [attributeKey]: '' }));
  }, []);

  // Remove a stock option tag
  const removeStockOption = useCallback((attributeKey: string, value: string) => {
    setSelectedStockOptions(prev => {
      const current = prev[attributeKey] || [];
      return { ...prev, [attributeKey]: current.filter(v => v !== value) };
    });
  }, []);

  // Generate stock combinations only from selected options
  const regenerateStockItems = useCallback(() => {
    const axesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
    if (axesKeys.length === 0) { 
      setStockItems([]);
      setStockByAttributes({});
      return;
    }
    
    // Generate all combinations from selected options only
    const combos: any[] = [];
    const backtrack = (idx: number, current: any) => {
      if (idx === axesKeys.length) { combos.push({ ...current }); return; }
      const key = axesKeys[idx];
      for (const val of selectedStockOptions[key]) backtrack(idx + 1, { ...current, [key]: val });
    };
    backtrack(0, {});
    
    // Convert to stock items
    const items = combos.map((c, i) => ({
      ...c,
      sku_variant: `${basic.sku}-${Object.values(c).join('-')}`.toUpperCase(),
      price: parseFloat(basic.base_price || '0') || 0,
      stock_qty: 0,
      status: 'active',
      idx: i,
    }));
    
    setStockItems(items);
    
    // Maintain stock_by_attributes structure for grid editing
    if (axesKeys.length > 0) {
      const firstKey = axesKeys[0];
      const stockStructure: Record<string, Record<string, number>> = {};
      const priceStructure: Record<string, Record<string, string>> = {};
      const discountStructure: Record<string, Record<string, string>> = {};
      
      items.forEach(item => {
        const firstValue = String(item[firstKey] || '');
        const otherKeys = axesKeys.slice(1);
        const otherValue = otherKeys.length > 0 
          ? otherKeys.map(k => String(item[k] || '')).join('-')
          : 'default';
        
        if (!stockStructure[firstValue]) {
          stockStructure[firstValue] = {};
        }
        if (!priceStructure[firstValue]) {
          priceStructure[firstValue] = {};
        }
        if (!discountStructure[firstValue]) {
          discountStructure[firstValue] = {};
        }
        stockStructure[firstValue][otherValue] = item.stock_qty || 0;
        // Initialize price/discount with current base values if empty
        if (priceStructure[firstValue][otherValue] === undefined) {
          priceStructure[firstValue][otherValue] = String(parseFloat(basic.base_price || sellingPrice || '0') || 0);
        }
        if (discountStructure[firstValue][otherValue] === undefined) {
          discountStructure[firstValue][otherValue] = String(pricing.discount_price || '');
        }
      });
      
      setStockByAttributes(stockStructure);
      setPriceByAttributes(prev => ({ ...priceStructure, ...prev }));
      setDiscountByAttributes(prev => ({ ...discountStructure, ...prev }));
    }
  }, [selectedStockOptions, basic.sku, basic.base_price]);

  useEffect(() => { regenerateStockItems(); }, [regenerateStockItems]);

  // Handle stock change (similar to clothes handleStockChange)
  const handleStockChange = useCallback((primaryValue: string, secondaryValue: string, value: string) => {
    const numValue = parseInt(value) || 0;
    setStockByAttributes(prev => ({
      ...prev,
      [primaryValue]: {
        ...(prev[primaryValue] || {}),
        [secondaryValue]: numValue
      }
    }));
    
    // Also update stockItems
    setStockItems(prev => prev.map(item => {
      const axesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
      if (axesKeys.length === 0) return item;
      
      const firstKey = axesKeys[0];
      const otherKeys = axesKeys.slice(1);
      const itemFirstValue = String(item[firstKey] || '');
      const itemOtherValue = otherKeys.length > 0 
        ? otherKeys.map(k => String(item[k] || '')).join('-')
        : 'default';
      
      if (itemFirstValue === primaryValue && itemOtherValue === secondaryValue) {
        return { ...item, stock_qty: numValue };
      }
      return item;
    }));
  }, [selectedStockOptions]);

  const handlePriceChange = useCallback((primaryValue: string, secondaryValue: string, value: string) => {
    setPriceByAttributes(prev => ({
      ...prev,
      [primaryValue]: {
        ...(prev[primaryValue] || {}),
        [secondaryValue]: value
      }
    }));
  }, []);

  const handleDiscountChange = useCallback((primaryValue: string, secondaryValue: string, value: string) => {
    setDiscountByAttributes(prev => ({
      ...prev,
      [primaryValue]: {
        ...(prev[primaryValue] || {}),
        [secondaryValue]: value
      }
    }));
  }, []);

  const canProceed = () => {
    switch (currentStep) {
      case 0: return !!subType;
      case 1: return !!basic.product_name && !!basic.sku && (!!basic.base_price || enableComplexPricing);
      case 2: return true; // images optional
      case 3: {
        // Specs are optional - users can proceed without entering any specs
        return true;
      }
      case 4: {
        const axesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
        if (axesKeys.length === 0) return true; // No stock axes required - allow products without variants
        // If stock axes exist, check if at least one stock item has quantity > 0
        return stockItems.some(item => item.stock_qty > 0);
      }
      case 5: {
        if (enableComplexPricing) return !!wholesalePrice && !!sellingPrice;
        return !!basic.base_price;
      }
      default: return true;
    }
  };

  const nextStep = () => {
    setDirection(1);
    setCurrentStep(s => Math.min(s + 1, steps.length - 1));
  };

  const prevStep = () => { setDirection(-1); setCurrentStep(s => Math.max(0, s - 1)); };

  // Media handlers
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    if (images.length + files.length > 5) {
      toast({ title: 'Error', description: 'Maximum 5 images allowed', variant: 'destructive' });
      return;
    }
    setUploading(true);
    const newUrls: string[] = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 4 * 1024 * 1024) continue;
        const ext = file.name.split('.').pop();
        const name = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const path = `products/${name}`;
        const { error } = await supabase.storage.from('productupload').upload(path, file, { cacheControl: '3600', upsert: false });
        if (error) continue;
        const { data: urlData } = supabase.storage.from('productupload').getPublicUrl(path);
        if (urlData?.publicUrl) newUrls.push(urlData.publicUrl);
      }
      if (newUrls.length) setImages(prev => [...prev, ...newUrls]);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removeImage = async (index: number) => {
    const url = images[index];
    const parts = url.split('/storage/v1/object/public/productupload/');
    if (parts.length === 2) {
      const path = parts[1];
      await supabase.storage.from('productupload').remove([path]);
    }
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const publish = async () => {
    if (!profile?.brand_id) {
      toast({ title: 'Error', description: 'Brand not found', variant: 'destructive' });
      return;
    }
    
    // Validate only required fields: product_name, sku, and base_price
    if (!basic.product_name.trim()) {
      toast({ title: 'Error', description: 'Product name is required', variant: 'destructive' });
      setLoading(false);
      return;
    }
    if (!basic.sku.trim()) {
      toast({ title: 'Error', description: 'SKU is required', variant: 'destructive' });
      setLoading(false);
      return;
    }
    const validatedBasePrice = enableComplexPricing ? (parseFloat(sellingPrice || '0') || 0) : (parseFloat(basic.base_price || '0') || 0);
    if (!validatedBasePrice || validatedBasePrice <= 0) {
      toast({ title: 'Error', description: 'Price is required and must be greater than 0', variant: 'destructive' });
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      // 1) Create product
      // Calculate base price with VAT adjustments
      let basePrice = enableComplexPricing ? (parseFloat(sellingPrice || '0') || 0) : (parseFloat(basic.base_price || '0') || 0);
      let vatPercentage: number | null = null;
      if (enableStandardVAT) vatPercentage = 15;
      else if (enableCustomVAT && customVATPercentage) vatPercentage = parseFloat(customVATPercentage);
      let finalBasePrice = basePrice;
      if (vatType === 'inclusive' && vatPercentage) finalBasePrice = basePrice * (1 + vatPercentage / 100);

      const productPayload = {
        brand_id: profile.brand_id,
        name: basic.product_name.trim(), // Required field 'name'
        product_name: basic.product_name.trim(),
        brand: basic.brand.trim() || '', // Allow empty string, schema has default ''
        model: basic.model?.trim() || null,
        description: basic.description?.trim() || null,
        product_category: 'electronics' as const,
        electronics_type: subType || 'other',
        base_price: finalBasePrice,
        sku: basic.sku.trim(),
        product_images: images.length > 0 ? images : [], // Ensure it's an array, convert to JSONB format
        status: 'published',
        shipping_weight: shipping.weight ? parseFloat(shipping.weight) : null,
        shipping_dimensions: shipping.dimensions || null,
        display_on_storefront: !!shipping.display_on_storefront,
        tags: [],
        // Supplier field - store supplier information
        supplier_id: basic.supplier_id === 'none' ? null : basic.supplier_id,
        // VAT fields - store VAT information in products table
        vat: vatPercentage,
        vat_inclusive: vatType ? (vatType === 'inclusive' ? 'yes' : 'no') : null,
        // Complex pricing fields - store pricing information if complex pricing is enabled
        wholesale_price: enableComplexPricing && wholesalePrice ? parseFloat(wholesalePrice) : null,
        selling_price: enableComplexPricing && sellingPrice 
          ? (vatType === 'inclusive' && vatPercentage 
              ? parseFloat(sellingPrice) * (1 + vatPercentage / 100) 
              : parseFloat(sellingPrice))
          : null,
        profit_margin: enableComplexPricing ? profitMargin : null,
        cost_analysis: enableComplexPricing ? {
          wholesale_price: parseFloat(wholesalePrice) || 0,
          selling_price: vatType === 'inclusive' && vatPercentage 
            ? (parseFloat(sellingPrice) || 0) * (1 + vatPercentage / 100) 
            : (parseFloat(sellingPrice) || 0),
          profit_margin: profitMargin,
          profit_amount: (vatType === 'inclusive' && vatPercentage 
            ? (parseFloat(sellingPrice) || 0) * (1 + vatPercentage / 100) 
            : (parseFloat(sellingPrice) || 0)) - (parseFloat(wholesalePrice) || 0),
          calculated_at: new Date().toISOString()
        } : null,
      } as any;

      const { data: created, error: prodErr } = await supabase
        .from('products')
        .insert(productPayload)
        .select('id')
        .single();
      if (prodErr) {
        console.error('Product insert error:', prodErr);
        throw prodErr;
      }
      const newProductId = created.id as string;

      // 2) Insert attributes - value must be JSONB format
      // Supabase handles JSONB conversion automatically, but we ensure proper format
      const attrRows = Object.entries(attributes).map(([k, v]) => {
        // Handle different value types for JSONB storage
        let jsonbValue: any = v;
        if (v === null || v === undefined) {
          jsonbValue = null;
        } else if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          jsonbValue = v; // Primitives work directly
        } else if (Array.isArray(v) || typeof v === 'object') {
          jsonbValue = v; // Arrays and objects - Supabase will convert to JSONB
        }
        
        return {
          product_id: newProductId,
          attribute_key: k,
          value: jsonbValue
        };
      });
      if (attrRows.length) {
        const { error: attrErr } = await supabase.from('product_attributes' as any).insert(attrRows as any);
        if (attrErr) {
          console.error('Product attributes insert error:', attrErr);
          throw attrErr;
        }
      }

      // 3) Insert stock variants (product_variants table) - using stockByAttributes as source of truth
      const axesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
      // Allow products without stock variants (some simple electronics might not need variants)
      if (axesKeys.length === 0) {
        // If no stock axes, we still create the product, just without variants
        toast({ title: 'Success', description: 'Electronics product published (no variants)' });
        onDone();
        setLoading(false);
        return;
      }
      
      // Build variant payloads from stockByAttributes (what user actually entered)
      const variantPayloads: any[] = [];
      const firstKey = axesKeys[0];
      const otherKeys = axesKeys.slice(1);
      
      // Separate color from other axes for pricing
      const hasColor = axesKeys.includes('color');
      const pricingAxesKeys = axesKeys.filter(k => k !== 'color');
      const colorKey = hasColor ? 'color' : null;
      
      Object.entries(stockByAttributes).forEach(([primaryValue, secondaryMap]) => {
        Object.entries(secondaryMap).forEach(([secondaryValue, quantity]) => {
          if (quantity <= 0) return; // Skip zero quantities
          
          // Reconstruct the full variant attributes from stockByAttributes structure
          const variantAttrs: Record<string, string> = {};
          variantAttrs[firstKey] = primaryValue;
          
          if (secondaryValue !== 'default' && otherKeys.length > 0) {
            const secondaryParts = secondaryValue.split('-');
            otherKeys.forEach((key, idx) => {
              variantAttrs[key] = secondaryParts[idx] || '';
            });
          }
          
          // Build SKU variant
          const skuParts = [basic.sku, ...axesKeys.map(k => variantAttrs[k] || '').filter(Boolean)];
          const skuVariant = skuParts.join('-').toUpperCase();
          
          // Get pricing key - exclude color from pricing lookup
          // Build pricing key using only non-color attributes
          let pricingKey = 'default';
          let pricingSecondary = 'default';
          
          if (pricingAxesKeys.length > 0) {
            const pricingFirstKey = pricingAxesKeys[0];
            const pricingFirstValue = variantAttrs[pricingFirstKey] || 'default';
            pricingKey = pricingFirstValue;
            
            if (pricingAxesKeys.length > 1) {
              const pricingOtherKeys = pricingAxesKeys.slice(1);
              const pricingOtherValue = pricingOtherKeys
                .map(k => variantAttrs[k] || '')
                .filter(Boolean)
                .join('-');
              pricingSecondary = pricingOtherValue || 'default';
            } else {
              pricingSecondary = 'default';
            }
          }
          
          // Build variant data
          const variantData: any = {
            product_id: newProductId,
            sku_variant: skuVariant,
            price: (() => {
              // Look up price using non-color axes only
              const p = priceByAttributes[pricingKey]?.[pricingSecondary];
              if (p !== undefined && p !== '') return parseFloat(p) || 0;
              const base = enableComplexPricing ? (parseFloat(sellingPrice || '0') || 0) : (parseFloat(basic.base_price || '0') || 0);
              if (vatType === 'inclusive' && vatPercentage) return base * (1 + vatPercentage / 100);
              return base;
            })(),
            discount_price: (() => {
              // Look up discount using non-color axes only
              const d = discountByAttributes[pricingKey]?.[pricingSecondary];
              if (d !== undefined && d !== '') return parseFloat(d) || 0;
              if (pricing.discount_price) return parseFloat(pricing.discount_price);
              const pct = parseFloat(String((pricing as any).discount_percentage || ''));
              if (!isNaN(pct) && pct > 0) {
                const priceVal = (() => {
                  const base = enableComplexPricing ? (parseFloat(sellingPrice || '0') || 0) : (parseFloat(basic.base_price || '0') || 0);
                  if (vatType === 'inclusive' && vatPercentage) return base * (1 + vatPercentage / 100);
                  return base;
                })();
                return priceVal * (1 - pct / 100);
              }
              return null;
            })(),
            stock_qty: Number(quantity) || 0,
            warehouse_location: inventory.warehouse_location || null,
            reorder_level: inventory.reorder_level || 0,
            weight: shipping.weight ? parseFloat(shipping.weight) : null,
            dimensions: shipping.dimensions || null,
            status: 'active'
          };
          
          // Map known attributes to variant columns
          axesKeys.forEach(key => {
            const value = variantAttrs[key];
            if (key === 'color') variantData.color = value;
            else if (key === 'storage_capacity') variantData.storage_capacity = value;
            else if (key === 'ram') variantData.ram = value;
            // For other attributes, we store in product_attributes
          });
          
          variantPayloads.push(variantData);
        });
      });
      
      if (variantPayloads.length === 0) {
        // If no variants with quantity, just publish without variants
        toast({ title: 'Success', description: 'Electronics product published (no stock variants)' });
        onDone();
        setLoading(false);
        return;
      }
      
      const { error: varErr } = await supabase.from('product_variants' as any).insert(variantPayloads as any);
      if (varErr) {
        console.error('Product variants insert error:', varErr);
        throw varErr;
      }

      // 4) Initial inventory logs
      const { data: createdVariants } = await supabase.from('product_variants' as any).select('id, stock_qty').eq('product_id', newProductId);
      if (createdVariants && createdVariants.length) {
        const logs = createdVariants
          .filter(v => (v as any).stock_qty > 0)
          .map(v => ({
            variant_id: (v as any).id,
            change_type: 'restock',
            quantity_delta: (v as any).stock_qty,
            reference: 'initial_publish',
          }));
        if (logs.length) await supabase.from('inventory_logs' as any).insert(logs as any);
      }

      toast({ title: 'Success', description: 'Electronics product published' });
      onDone();
    } catch (e: any) {
      toast({ title: 'Error', description: e.message || 'Failed to publish', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-white dark:bg-black z-50 flex flex-col rounded-t-3xl pt-safe">
      <motion.div className="bg-white dark:bg-black border-b border-gray-100 dark:border-gray-800 px-4 py-4" initial={{ y: -100 }} animate={{ y: 0 }} transition={swiftTransition}>
        <div className="flex items-center justify-between mb-4">
          <motion.button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800" whileTap={{ scale: 0.95 }}>
            <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white dark:text-white" />
          </motion.button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white dark:text-white">Add Electronics</h1>
          <div className="w-10" />
        </div>
        {/* Progress Steps - Stacked 2 rows (4 per row) */}
        <div className="space-y-3">
          {/* Row 1: First 4 steps */}
          <div className="grid grid-cols-4 gap-2">
            {steps.slice(0, 4).map((step, index) => {
            const Icon = step.icon as any;
            const isActive = index === currentStep;
            const isCompleted = index < currentStep;
            return (
                <div key={step.id} className="flex flex-col items-center">
                  <motion.div 
                    className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 ${
                      isActive ? 'bg-black dark:bg-white dark:bg-gray-900 text-white dark:text-black' : 
                      isCompleted ? 'bg-green-500 text-white' : 
                      'bg-gray-100 dark:bg-gray-900 dark:bg-gray-900 text-gray-400 dark:text-gray-500 dark:text-gray-500 dark:text-gray-400 dark:text-gray-500'
                    }`} 
                    initial={false} 
                    animate={{ scale: isActive ? 1.1 : 1 }} 
                    transition={swiftTransition}
                  >
                  {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                </motion.div>
                  <span className={`text-[10px] text-center ${isActive ? 'text-black dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 dark:text-gray-500 dark:text-gray-400 dark:text-gray-500'}`}>
                    {step.label}
                  </span>
              </div>
            );
          })}
          </div>
          {/* Row 2: Last 4 steps */}
          <div className="grid grid-cols-4 gap-2">
            {steps.slice(4, 8).map((step, index) => {
              const actualIndex = index + 4;
              const Icon = step.icon as any;
              const isActive = actualIndex === currentStep;
              const isCompleted = actualIndex < currentStep;
              return (
                <div key={step.id} className="flex flex-col items-center">
                  <motion.div 
                    className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 ${
                      isActive ? 'bg-black dark:bg-white dark:bg-gray-900 text-white dark:text-black' : 
                      isCompleted ? 'bg-green-500 text-white' : 
                      'bg-gray-100 dark:bg-gray-900 dark:bg-gray-900 text-gray-400 dark:text-gray-500 dark:text-gray-500 dark:text-gray-400 dark:text-gray-500'
                    }`} 
                    initial={false} 
                    animate={{ scale: isActive ? 1.1 : 1 }} 
                    transition={swiftTransition}
                  >
                    {isCompleted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </motion.div>
                  <span className={`text-[10px] text-center ${isActive ? 'text-black dark:text-white font-medium' : 'text-gray-500 dark:text-gray-400 dark:text-gray-500 dark:text-gray-400 dark:text-gray-500'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div key={currentStep} custom={direction} initial={{ x: direction > 0 ? 300 : -300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: direction > 0 ? -300 : 300, opacity: 0 }} transition={swiftTransition} className="px-4 pt-4 space-y-4">
            {/* Step 0: Sub-type */}
            {currentStep === 0 && (
              <div className="grid grid-cols-2 gap-3">
                {ELECTRONICS_TYPES.map(t => (
                  <button 
                    key={t.key} 
                    onClick={() => setSubType(t.key)} 
                    className={`h-16 rounded-full border-2 transition-all ${subType === t.key ? 'border-black dark:border-white bg-black dark:bg-white dark:bg-gray-900 text-white dark:text-black' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 dark:bg-gray-900 text-gray-800 dark:text-gray-200 dark:text-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            )}

            {/* Step 1: Basic */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Product Name *</label>
                  <input className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.product_name} onChange={e => setBasic(v => ({ ...v, product_name: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Brand</label>
                    <input className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.brand} onChange={e => setBasic(v => ({ ...v, brand: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Model</label>
                    <input className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.model} onChange={e => setBasic(v => ({ ...v, model: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">SKU *</label>
                    <input className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.sku} onChange={e => setBasic(v => ({ ...v, sku: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Base Price *</label>
                    <input type="number" className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.base_price} onChange={e => setBasic(v => ({ ...v, base_price: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Description</label>
                  <textarea className="w-full h-24 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500" value={basic.description} onChange={e => setBasic(v => ({ ...v, description: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm mb-1 text-gray-700 dark:text-gray-300">Supplier</label>
                  <select
                    value={basic.supplier_id}
                    onChange={(e) => setBasic(v => ({ ...v, supplier_id: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none transition-all bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
                  >
                    <option value="none">No Supplier</option>
                    {suppliers.map(supplier => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.supplier_name} ({supplier.supplier_type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Step 2: Media */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Product Images (Up to 5)</label>
                  <div className="grid grid-cols-3 gap-3">
                    {images.map((imageUrl, index) => (
                      <div key={index} className="relative aspect-square rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-900">
                        <img src={imageUrl} alt={`Media ${index + 1}`} className="w-full h-full object-cover" />
                        <button type="button" onClick={() => removeImage(index)} className="absolute top-2 right-2 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {images.length < 5 && (
                      <label className="aspect-square border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl cursor-pointer hover:border-gray-400 transition-colors flex flex-col items-center justify-center bg-gray-50 dark:bg-gray-900">
                        <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
                        {uploading ? (
                          <ImageIcon className="w-8 h-8 text-gray-400 dark:text-gray-500 animate-spin" />
                        ) : (
                          <>
                            <Upload className="w-8 h-8 text-gray-400 dark:text-gray-500 mb-1" />
                            <span className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">Upload</span>
                          </>
                        )}
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Attributes (Specs) */}
            {currentStep === 3 && (
              <div className="space-y-6">
                {schema.length === 0 && (
                  <div className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 text-center py-8">
                    <Cpu className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-500 animate-spin" />
                    <p>Loading specifications...</p>
                  </div>
                )}
                
                {schema.length > 0 && schema.map(s => {
                  const friendlyLabel = formatAttributeLabel(s.attribute_key);
                  const opts = getAvailableOptions(s.attribute_key);
                  const current = attributes[s.attribute_key];
                  const isStockAxis = s.is_variant_axis;
                  const selectedOptions = selectedStockOptions[s.attribute_key] || [];
                  const newInputValue = newOptionInputs[s.attribute_key] || '';

                  // Stock axes: Tag-style UI with + buttons
                  if (isStockAxis) {
                    return (
                      <motion.div
                        key={s.id}
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="space-y-3"
                      >
                        <div className="flex items-center gap-2">
                          <label className="block text-sm font-medium text-gray-900 dark:text-white">
                            {friendlyLabel}
                          </label>
                          <span className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-900 px-2 py-0.5 rounded-full">Stock</span>
                        </div>
                        
                        {/* Selected tags */}
                        {selectedOptions.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {selectedOptions.map((value) => {
                              const opt = opts.find(o => o.value === value);
                              const displayLabel = opt?.label || value;
                              return (
                                <motion.div
                                  key={value}
                                  initial={{ scale: 0.8, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-black text-white rounded-full text-sm"
                                >
                                  <span>{displayLabel}</span>
                                  <button
                                    type="button"
                                    onClick={() => removeStockOption(s.attribute_key, value)}
                                    className="hover:bg-white dark:bg-gray-900/20 rounded-full p-0.5 transition-colors"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </motion.div>
                              );
                            })}
                          </div>
                        )}

                        {/* Quick add buttons from available options */}
                        {opts.length > 0 && (
                          <div className="flex flex-wrap gap-2 mb-3">
                            {opts
                              .filter(o => !selectedOptions.includes(o.value))
                              .map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => addStockOption(s.attribute_key, opt.value)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-sm hover:border-black hover:bg-gray-50 dark:bg-gray-900 transition-colors"
                                >
                                  <Plus className="w-4 h-4" />
                                  <span>{opt.label}</span>
                                </button>
                              ))}
                      </div>
                    )}

                        {/* Custom input appears only when clicking custom button - for ALL stock axes */}
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => setShowCustomInput(prev => ({ ...prev, [s.attribute_key]: !prev[s.attribute_key] }))}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-dashed border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-sm hover:border-black hover:bg-gray-50 dark:bg-gray-900 transition-colors"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Custom {friendlyLabel}</span>
                          </button>
                          {showCustomInput[s.attribute_key] && (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={newInputValue}
                                onChange={(e) => setNewOptionInputs(prev => ({ ...prev, [s.attribute_key]: e.target.value }))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && newInputValue.trim()) {
                                    e.preventDefault();
                                    addStockOption(s.attribute_key, newInputValue.trim());
                                  }
                                }}
                                className="flex-1 h-10 px-3 rounded-lg border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
                                placeholder={`Enter custom ${friendlyLabel.toLowerCase()}...`}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (newInputValue.trim()) {
                                    addStockOption(s.attribute_key, newInputValue.trim());
                                  }
                                }}
                                disabled={!newInputValue.trim()}
                                className={`h-10 px-4 rounded-lg font-medium transition-colors ${
                                  newInputValue.trim()
                                    ? 'bg-black text-white hover:bg-gray-800'
                                    : 'bg-gray-100 dark:bg-gray-900 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                                }`}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>

                        {selectedOptions.length === 0 && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">Add options to create stock combinations</p>
                        )}
                      </motion.div>
                    );
                  }

                  // Non-stock attributes: Simple inputs
                  return (
                    <motion.div
                      key={s.id}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="space-y-2"
                    >
                      <label className="block text-sm font-medium text-gray-900 dark:text-white">
                        {friendlyLabel}
                      </label>
                      {s.input_type === 'boolean' ? (
                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <input
                            type="checkbox"
                            checked={!!current}
                            onChange={(e) => setAttributes(a => ({ ...a, [s.attribute_key]: e.target.checked }))}
                            className="w-4 h-4 rounded border-gray-300 dark:border-gray-700"
                          />
                          <span>{!!current ? 'Yes' : 'No'}</span>
                        </label>
                      ) : s.input_type === 'number' ? (
                        <input
                          type="number"
                          className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
                          value={current ?? ''}
                          onChange={(e) => setAttributes(a => ({ ...a, [s.attribute_key]: e.target.value }))}
                          placeholder={`Enter ${friendlyLabel.toLowerCase()}`}
                        />
                      ) : (
                        <input
                          className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
                          value={current ?? ''}
                          onChange={(e) => setAttributes(a => ({ ...a, [s.attribute_key]: e.target.value }))}
                          placeholder={`Enter ${friendlyLabel.toLowerCase()}`}
                        />
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Step 4: Stock */}
            {currentStep === 4 && (
              <div className="space-y-4">
                {(() => {
                  const axesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
                  
                  if (axesKeys.length === 0) {
                    return (
                      <div className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 text-center py-8">
                        <Package className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-500" />
                        <p>No stock options selected.</p>
                        <p className="text-xs mt-1">Go back to Specs step and add options using the + buttons.</p>
                    </div>
                    );
                  }
                  
                  const firstAxis = axesKeys[0];
                  const otherAxes = axesKeys.slice(1);
                  const firstAxisOptions = selectedStockOptions[firstAxis] || [];
                  
                  // Get all secondary combinations from selected options only
                  let secondaryCombos: string[] = [];
                  if (otherAxes.length > 0) {
                    const backtrack = (idx: number, current: string[]): void => {
                      if (idx === otherAxes.length) {
                        secondaryCombos.push(current.join('-'));
                        return;
                      }
                      const key = otherAxes[idx];
                      const options = selectedStockOptions[key] || [];
                      for (const val of options) {
                        backtrack(idx + 1, [...current, val]);
                      }
                    };
                    backtrack(0, []);
                  } else {
                    secondaryCombos = ['default'];
                  }
                  
                  return (
                    <>
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4 mb-4">
                        <p className="text-xs text-gray-600 mb-2">
                          <strong>Primary:</strong> {formatAttributeLabel(firstAxis)}
                          {otherAxes.length > 0 && (
                            <> · <strong>Secondary:</strong> {otherAxes.map(k => formatAttributeLabel(k)).join(', ')}</>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
                          Set stock quantities for each combination. Only selected options from Specs step are shown.
                        </p>
                  </div>
                      
                      {firstAxisOptions.map((primaryValue, primaryIdx) => {
                        const friendlyPrimaryLabel = getAvailableOptions(firstAxis)
                          .find(o => o.value === primaryValue)?.label || primaryValue;
                        
                        return (
                          <motion.div
                            key={primaryValue}
                            initial={{ y: 20, opacity: 0 }}
                            animate={{ y: 0, opacity: 1 }}
                            transition={{ delay: 0.1 + primaryIdx * 0.05 }}
                            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                          >
                            <div className="flex items-center gap-2 mb-3">
                              <Tag className="w-5 h-5 text-gray-600" />
                              <span className="font-medium text-gray-900 dark:text-white">{friendlyPrimaryLabel}</span>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2">
                              {secondaryCombos.map((secondaryValue) => {
                                const secondaryLabel = secondaryValue === 'default' 
                                  ? 'Default'
                                  : secondaryValue.split('-').map((v, i) => {
                                      const axisKey = otherAxes[i];
                                      const opts = getAvailableOptions(axisKey);
                                      const opt = opts.find(o => o.value === v);
                                      return opt?.label || v;
                                    }).join(' · ');
                                
                                return (
                                  <div key={secondaryValue} className="space-y-1">
                                    <label className="block text-xs text-gray-600 truncate" title={secondaryLabel}>
                                      {secondaryLabel}
                                    </label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={stockByAttributes[primaryValue]?.[secondaryValue] || ''}
                                      onChange={(e) => handleStockChange(primaryValue, secondaryValue, e.target.value)}
                                      className="w-full h-10 px-2 rounded-lg border border-gray-200 dark:border-gray-700 focus:border-black focus:ring-1 focus:ring-black/5 outline-none text-center"
                                      placeholder="0"
                                    />
                                  </div>
                                );
                              })}
                    </div>
                          </motion.div>
                        );
                      })}
                      
                      {firstAxisOptions.length === 0 && (
                        <div className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 text-center py-4">
                          No {formatAttributeLabel(firstAxis)} options selected in Specs step.
                  </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {/* Step 5: Pricing (with per-variant pricing) */}
            {currentStep === 5 && (
              <div className="space-y-4">
                {/* Variant pricing grid when variants exist - excluding color */}
                {(() => {
                  // Filter out 'color' from pricing axes - color doesn't affect pricing
                  const allAxesKeys = Object.keys(selectedStockOptions).filter(k => (selectedStockOptions[k] || []).length > 0);
                  const pricingAxesKeys = allAxesKeys.filter(k => k !== 'color');
                  
                  if (pricingAxesKeys.length === 0 && allAxesKeys.length > 0) {
                    // Only color variants exist - show base price only
                    return (
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4">
                        <p className="text-xs text-gray-600 mb-2">
                          <strong>Pricing</strong>
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">Color doesn't affect pricing. All colors will use the same price.</p>
                      </div>
                    );
                  }
                  
                  if (pricingAxesKeys.length > 0) {
                    const firstAxis = pricingAxesKeys[0];
                    const otherAxes = pricingAxesKeys.slice(1);
                    const firstAxisOptions = selectedStockOptions[firstAxis] || [];
                    let secondaryCombos: string[] = [];
                    if (otherAxes.length > 0) {
                      const backtrack = (idx: number, current: string[]): void => {
                        if (idx === otherAxes.length) { secondaryCombos.push(current.join('-')); return; }
                        const key = otherAxes[idx];
                        const options = selectedStockOptions[key] || [];
                        for (const val of options) backtrack(idx + 1, [...current, val]);
                      };
                      backtrack(0, []);
                    } else {
                      secondaryCombos = ['default'];
                    }
                    return (
                      <div className="space-y-3">
                        <div className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4">
                          <p className="text-xs text-gray-600 mb-2">
                            <strong>Per-Variant Pricing</strong>
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">
                            Enter price and optional discount for each combination.{' '}
                            {allAxesKeys.includes('color') && <span className="font-medium">Color variants will share the same price.</span>}
                          </p>
                        </div>
                        {firstAxisOptions.map((primaryValue, primaryIdx) => {
                          const friendlyPrimaryLabel = getAvailableOptions(firstAxis).find(o => o.value === primaryValue)?.label || primaryValue;
                          return (
                            <motion.div
                              key={`price-${primaryValue}`}
                              initial={{ y: 20, opacity: 0 }}
                              animate={{ y: 0, opacity: 1 }}
                              transition={{ delay: 0.05 + primaryIdx * 0.05 }}
                              className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                            >
                              <div className="flex items-center gap-2 mb-3">
                                <Tag className="w-5 h-5 text-gray-600" />
                                <span className="font-medium text-gray-900 dark:text-white">{friendlyPrimaryLabel}</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {secondaryCombos.map((secondaryValue) => {
                                  const secondaryLabel = secondaryValue === 'default' 
                                    ? 'Default'
                                    : secondaryValue.split('-').map((v, i) => {
                                        const axisKey = otherAxes[i];
                                        const opts = getAvailableOptions(axisKey);
                                        const opt = opts.find(o => o.value === v);
                                        return opt?.label || v;
                                      }).join(' · ');
                                  // Use non-color axes directly for pricing (color doesn't affect price)
                                  const priceVal = priceByAttributes[primaryValue]?.[secondaryValue] || '';
                                  const discountVal = discountByAttributes[primaryValue]?.[secondaryValue] || '';
                                  return (
                                    <div key={`price-${primaryValue}-${secondaryValue}`} className="space-y-1">
                                      <label className="block text-xs text-gray-600 truncate" title={secondaryLabel}>
                                        {secondaryLabel}
                                      </label>
                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={priceVal}
                                          onChange={(e) => {
                                            handlePriceChange(primaryValue, secondaryValue, e.target.value);
                                          }}
                                          className="w-full h-10 px-2 rounded-lg border border-gray-200 dark:border-gray-700 focus:border-black focus:ring-1 focus:ring-black/5 outline-none"
                                          placeholder="Price"
                                        />
                                        <input
                                          type="number"
                                          step="0.01"
                                          value={discountVal}
                                          onChange={(e) => {
                                            handleDiscountChange(primaryValue, secondaryValue, e.target.value);
                                          }}
                                          className="w-full h-10 px-2 rounded-lg border border-gray-200 dark:border-gray-700 focus:border-black focus:ring-1 focus:ring-black/5 outline-none"
                                          placeholder="Discount"
                                        />
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* Complex Pricing Toggle */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.05 }}
                  className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Complex Pricing</label>
                    <button
                      type="button"
                      onClick={() => setEnableComplexPricing(!enableComplexPricing)}
                      className={`relative w-14 h-7 rounded-full transition-colors ${
                        enableComplexPricing ? 'bg-black' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white dark:bg-gray-900 rounded-full shadow-md"
                        animate={{ x: enableComplexPricing ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500">Enable wholesale vs selling rate tracking</p>
                </motion.div>

                {/* Wholesale & Selling */}
                {enableComplexPricing ? (
                  <>
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Wholesale Price *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={wholesalePrice}
                        onChange={(e) => handleWholesalePriceChange(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
                        placeholder="0.00"
                      />
                    </motion.div>
                    <motion.div
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.15 }}
                    >
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Selling Price *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={sellingPrice}
                        onChange={(e) => handleSellingPriceChange(e.target.value)}
                        className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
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
                            <span className={`font-semibold ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>{profitMargin.toFixed(2)}%</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-600">Profit Amount:</span>
                            <span className={`font-semibold ${(parseFloat(sellingPrice) - parseFloat(wholesalePrice)) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {(parseFloat(sellingPrice || '0') - parseFloat(wholesalePrice || '0')).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </>
                ) : (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                  >
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Base Price *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={basic.base_price}
                      onChange={(e) => setBasic(v => ({ ...v, base_price: e.target.value }))}
                      className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none"
                      placeholder="0.00"
                    />
                  </motion.div>
                )}

                {/* VAT toggles */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Standard VAT</label>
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
                        className="absolute top-0.5 left-0.5 w-6 h-6 bg-white dark:bg-gray-900 rounded-full shadow-md"
                        animate={{ x: enableStandardVAT ? 28 : 0 }}
                        transition={swiftTransition}
                      />
                    </button>
                  </div>
                  {enableStandardVAT && (
                    <div className="mt-4 space-y-3">
                      <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-2">Use 15% VAT.</p>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setVatType('inclusive')} className={`h-12 rounded-full border-2 transition-all ${vatType === 'inclusive' ? 'border-black bg-black text-white' : 'border-gray-200 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'}`}>Inclusive</button>
                        <button type="button" onClick={() => setVatType('exclusive')} className={`h-12 rounded-full border-2 transition-all ${vatType === 'exclusive' ? 'border-black bg-black text-white' : 'border-gray-200 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'}`}>Exclusive</button>
                      </div>
                    </div>
                  )}
                </motion.div>

                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="bg-gray-50 dark:bg-gray-900 rounded-2xl p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Custom VAT</label>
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
                      <motion.div className="absolute top-0.5 left-0.5 w-6 h-6 bg-white dark:bg-gray-900 rounded-full shadow-md" animate={{ x: enableCustomVAT ? 28 : 0 }} transition={swiftTransition} />
                    </button>
                  </div>
                  {enableCustomVAT && (
                    <div className="mt-4 space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Custom VAT Percentage (%)</label>
                        <input type="number" step="0.01" value={customVATPercentage} onChange={(e) => setCustomVATPercentage(e.target.value)} className="w-full h-12 px-4 rounded-xl border border-gray-200 dark:border-gray-700 focus:border-black dark:focus:border-white focus:ring-2 focus:ring-black/5 dark:focus:ring-white/5 outline-none" placeholder="0.00" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setVatType('inclusive')} className={`h-12 rounded-full border-2 transition-all ${vatType === 'inclusive' ? 'border-black bg-black text-white' : 'border-gray-200 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'}`}>Inclusive</button>
                        <button type="button" onClick={() => setVatType('exclusive')} className={`h-12 rounded-full border-2 transition-all ${vatType === 'exclusive' ? 'border-black bg-black text-white' : 'border-gray-200 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'}`}>Exclusive</button>
                      </div>
                    </div>
                  )}
                </motion.div>

                {/* Additional pricing meta */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm mb-1">Discount Price</label>
                    <input type="number" className="w-full h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-700" value={pricing.discount_price} onChange={e => setPricing(v => ({ ...v, discount_price: e.target.value }))} />
                  </div>
                  <div>
                    <label className="block text-sm mb-1">Discount %</label>
                    <input type="number" className="w-full h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-700" value={(pricing as any).discount_percentage || ''} onChange={e => setPricing(v => ({ ...v, discount_percentage: e.target.value }))} />
                  </div>
                </div>
              </div>
            )}

            {/* Step 6: Shipping */}
            {currentStep === 6 && (
              <div className="grid grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-sm mb-1">Weight (kg)</label>
                  <input type="number" className="w-full h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-700" value={shipping.weight} onChange={e => setShipping(v => ({ ...v, weight: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm mb-1">Dimensions (LxWxH)</label>
                  <input className="w-full h-12 px-3 rounded-xl border border-gray-200 dark:border-gray-700" value={shipping.dimensions} onChange={e => setShipping(v => ({ ...v, dimensions: e.target.value }))} />
                </div>
                <div className="col-span-3 flex items-center gap-2">
                  <input type="checkbox" checked={shipping.display_on_storefront} onChange={e => setShipping(v => ({ ...v, display_on_storefront: e.target.checked }))} />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Display on storefront</span>
                </div>
              </div>
            )}

            {/* Step 7: Review */}
            {currentStep === 7 && (
              <div className="space-y-4">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-lg font-bold text-gray-900 dark:text-white mb-4"
                >
                  Review Product
                </motion.div>

                {/* Basic Information Card */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                >
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Basic Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">{formatAttributeLabel('product_name')}:</span>
                      <span className="text-gray-900 dark:text-white font-medium">{basic.product_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">{formatAttributeLabel('brand')}:</span>
                      <span className="text-gray-900 dark:text-white font-medium">{basic.brand}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">{formatAttributeLabel('sku')}:</span>
                      <span className="text-gray-900 dark:text-white font-medium">{basic.sku}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Type:</span>
                      <span className="text-gray-900 dark:text-white font-medium">{ELECTRONICS_TYPES.find(t => t.key === subType)?.label || formatAttributeLabel(subType)}</span>
                    </div>
                    {basic.model && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Model:</span>
                        <span className="text-gray-900 dark:text-white font-medium">{basic.model}</span>
                      </div>
                    )}
                    {basic.supplier_id && basic.supplier_id !== 'none' && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Supplier:</span>
                        <span className="text-gray-900 dark:text-white font-medium">
                          {suppliers.find(s => s.id === basic.supplier_id)?.supplier_name || 'Unknown'}
                        </span>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Specifications Card */}
                {schema.filter(s => !s.is_variant_axis && attributes[s.attribute_key]).length > 0 && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15 }}
                    className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                      <Cpu className="w-4 h-4" />
                      Specifications
                    </h3>
                    <div className="space-y-2 text-sm">
                      {schema.filter(s => !s.is_variant_axis).map(s => {
                        const value = attributes[s.attribute_key];
                        if (!value) return null;
                        return (
                          <div key={`rev-${s.id}`} className="flex justify-between">
                            <span className="text-gray-600">{formatAttributeLabel(s.attribute_key)}:</span>
                            <span className="text-gray-900 dark:text-white font-medium">{formatReviewValue(value)}</span>
                          </div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* Stock Information Card */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                  className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                >
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Stock Information
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Combinations:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {(() => {
                          let count = 0;
                          Object.values(stockByAttributes).forEach(primary => {
                            Object.values(primary).forEach(qty => {
                              if (qty > 0) count++;
                            });
                          });
                          return count;
                        })()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Quantity:</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {(() => {
                          let total = 0;
                          Object.values(stockByAttributes).forEach(primary => {
                            Object.values(primary).forEach(qty => {
                              total += Number(qty) || 0;
                            });
                          });
                          return total;
                        })()}
                      </span>
                    </div>
                    {Object.keys(selectedStockOptions).length > 0 && (
                      <div className="pt-2 border-t border-gray-100">
                        <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mb-2">Stock Options:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(selectedStockOptions).map(([key, values]) => (
                            values.map(val => (
                              <span key={`${key}-${val}`} className="px-2 py-1 bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 rounded-full text-xs">
                                {formatAttributeLabel(key)}: {getAvailableOptions(key).find(o => o.value === val)?.label || val}
                              </span>
                            ))
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Pricing Information Card */}
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                >
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Pricing
                  </h3>
                  <div className="space-y-2 text-sm">
                    {enableComplexPricing ? (
                      <>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Wholesale Price:</span>
                          <span className="text-gray-900 dark:text-white font-medium">{wholesalePrice || '0.00'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Selling Price:</span>
                          <span className="text-gray-900 dark:text-white font-medium">{sellingPrice || '0.00'}</span>
                        </div>
                        {profitMargin !== 0 && (
                          <div className="flex justify-between pt-2 border-t border-gray-100">
                            <span className="text-gray-600">Profit Margin:</span>
                            <span className={`font-medium ${profitMargin >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                              {profitMargin.toFixed(2)}%
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Base Price:</span>
                        <span className="text-gray-900 dark:text-white font-medium">{basic.base_price || '0.00'}</span>
                      </div>
                    )}
                    {(enableStandardVAT || enableCustomVAT) && (
                      <div className="flex justify-between pt-2 border-t border-gray-100">
                        <span className="text-gray-600">VAT:</span>
                        <span className="text-gray-900 dark:text-white font-medium">
                          {enableStandardVAT ? '15%' : `${customVATPercentage}%`} ({vatType})
                        </span>
                      </div>
                    )}
                    {pricing.discount_price && (
                      <div className="flex justify-between">
                        <span className="text-gray-600">Discount Price:</span>
                        <span className="text-gray-900 dark:text-white font-medium">{pricing.discount_price}</span>
                      </div>
                    )}
                  </div>
                </motion.div>

                {/* Images Card */}
                {images.length > 0 && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-4"
                  >
                    <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Product Images
                    </h3>
                    <div className="grid grid-cols-3 gap-2">
                      {images.map((img, idx) => (
                        <div key={idx} className="aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-900">
                          <img src={img} alt={`Product ${idx + 1}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <motion.div className="px-4 pt-6 pb-32" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center gap-3">
            {currentStep > 0 && (
              <motion.button onClick={prevStep} className="h-12 px-6 rounded-full bg-gray-100 dark:bg-gray-900 text-gray-700 dark:text-gray-300 font-medium" whileTap={{ scale: 0.98 }}>
                Back
              </motion.button>
            )}
            <motion.button onClick={currentStep === steps.length - 1 ? publish : nextStep} disabled={!canProceed() || loading} className={`flex-1 h-12 rounded-full font-medium flex items-center justify-center gap-2 ${canProceed() && !loading ? 'bg-black text-white' : 'bg-gray-200 text-gray-400 dark:text-gray-500 cursor-not-allowed'}`} whileTap={canProceed() && !loading ? { scale: 0.98 } : {}}>
              {loading ? (
                <>
                  <ImageIcon className="w-5 h-5 animate-spin" />
                  Saving...
                </>
              ) : currentStep === steps.length - 1 ? (
                <>
                  <Sparkles className="w-5 h-5" />
                  Publish
                </>
              ) : (
                <>
                  Continue
                  <ChevronRight className="w-5 h-5" />
                </>
              )}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MobileElectronicsAddItem;


