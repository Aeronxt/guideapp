'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Plus, Trash2, UploadCloud, User, FileText, UserPlus, Link, Copy, DollarSign, Settings, Info, Calendar, X, Upload, Search, Package, Image, CreditCard, Mail, Phone, Building, Receipt, Users } from 'lucide-react';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency, CURRENCY_OPTIONS } from '@/contexts/CurrencyContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';
import { SuccessModal } from '@/app/components/common/SuccessModal';

interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  tax: number;
  amount: number;
  // New fields for stock management
  product_id?: string;
  product_name?: string;
  product_sku?: string;
  size?: string;
  color?: string;
  availableStock?: number;
  image?: string;
}

interface InvoiceFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface CustomField {
  id: string;
  label: string;
  value: string;
  type: 'text' | 'number' | 'date' | 'textarea';
}

interface PaymentMethod {
  name: string;
  enabled: boolean;
  display_name: string;
}

// Helper to format date for display
const formatDate = (dateString: string) => {
  const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', day: 'numeric' };
  return new Date(dateString).toLocaleDateString('en-US', options);
};

// Generate invoice number
const generateInvoiceNumber = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `INV-${year}${month}${day}-${random}`;
};

// Helper component for product cards in the browser
const ProductCard = ({ product, currencySymbol, onSelect, isSelected }: {
  product: any;
  currencySymbol: string;
  onSelect: (product: any) => void;
  isSelected: boolean;
}) => (
  <div 
    className={`border rounded-lg p-4 cursor-pointer transition-all duration-200 ${
      isSelected 
        ? 'border-blue-500 bg-blue-50 shadow-md' 
        : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
    }`}
    onClick={() => onSelect(product)}
  >
    <div className="flex items-start gap-3">
      {product.image_url && (
        <img
          src={product.image_url}
          alt={product.name}
          className="w-16 h-16 rounded-lg object-cover flex-shrink-0"
        />
      )}
      <div className="flex-grow min-w-0">
        <h3 className="font-medium text-sm mb-1 line-clamp-2">{product.name}</h3>
        <p className="text-xs text-gray-500 mb-1">{product.brand}</p>
        <p className="text-xs text-gray-500 mb-2">SKU: {product.sku}</p>
        <div className="flex justify-between items-center">
          <span className="font-semibold text-blue-600 text-sm">
            {currencySymbol}{(product.price || product.original_price || 0).toFixed(2)}
          </span>
          <span className="text-xs bg-gray-100 px-2 py-1 rounded">{product.category}</span>
        </div>
      </div>
    </div>
  </div>
);

// Helper component for product selection panel
const ProductSelectionPanel = ({ 
  product, 
  currencySymbol, 
  selectedColor, 
  selectedSize, 
  quantity,
  onColorChange,
  onSizeChange,
  onQuantityChange,
  onAddToInvoice
}: {
  product: any;
  currencySymbol: string;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  onColorChange: (color: string) => void;
  onSizeChange: (size: string) => void;
  onQuantityChange: (quantity: number) => void;
  onAddToInvoice: (product: any, color?: string, size?: string, quantity?: number) => void;
}) => {
  const getAvailableStock = (color: string, size: string): number => {
    if (!product.stock_by_color_size || !color || !size) return 0;
    return product.stock_by_color_size[color]?.[size] || 0;
  };

  const getAvailableSizes = (color: string): string[] => {
    if (!product.stock_by_color_size || !color) return [];
    const colorStock = product.stock_by_color_size[color] || {};
    return Object.keys(colorStock).filter(size => colorStock[size] > 0);
  };

  const currentStock = selectedColor && selectedSize 
    ? getAvailableStock(selectedColor, selectedSize)
    : 0;

  const canAddToInvoice = product.stock_by_color_size 
    ? (selectedColor && selectedSize && currentStock > 0 && quantity <= currentStock)
    : (quantity > 0); // For products without stock management, just need quantity > 0

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">{product.name}</h3>
        <p className="text-gray-600 mb-4">
          {product.stock_by_color_size 
            ? "Select color, size, and quantity for invoice (Stock management enabled)" 
            : "Select quantity for invoice"
          }
        </p>
        
        {product.image_url && (
          <img 
            src={product.image_url} 
            alt={product.name} 
            className="w-32 h-32 rounded-lg object-cover mb-4" 
          />
        )}
        
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium text-gray-700">Price:</span>
              <span className="ml-2 text-blue-600 font-bold">
                {currencySymbol}{(product.price || product.original_price || 0).toFixed(2)}
              </span>
            </div>
            <div>
              <span className="font-medium text-gray-700">SKU:</span>
              <span className="ml-2 text-gray-600">{product.sku}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Color Selection */}
      {product.colors && product.colors.length > 0 && (
        <div>
          <label className="block text-sm font-semibold text-gray-600 mb-2">
            Select Color <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {product.colors.map((color: string) => (
              <button
                key={color}
                onClick={() => onColorChange(color)}
                className={`p-3 rounded-lg border-2 transition-colors text-sm font-medium ${
                  selectedColor === color
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300 text-gray-700'
                }`}
              >
                {color}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Size Selection */}
      {selectedColor && (
        <div>
          <label className="block text-sm font-semibold text-gray-600 mb-2">
            Select Size <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {getAvailableSizes(selectedColor).map((size) => {
              const stock = getAvailableStock(selectedColor, size);
              return (
                <button
                  key={size}
                  onClick={() => onSizeChange(size)}
                  className={`p-3 rounded-lg border-2 transition-colors text-sm font-medium ${
                    selectedSize === size
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  <div>{size}</div>
                  <div className="text-xs text-gray-500">Stock: {stock}</div>
                </button>
              );
            })}
          </div>
          {getAvailableSizes(selectedColor).length === 0 && (
            <p className="text-sm text-red-500 mt-2">No sizes available for {selectedColor}</p>
          )}
        </div>
      )}

      {/* Quantity Selection */}
      {((product.stock_by_color_size && selectedColor && selectedSize && currentStock > 0) || !product.stock_by_color_size) && (
        <div>
          <label className="block text-sm font-semibold text-gray-600 mb-2">
            Quantity{product.stock_by_color_size && currentStock > 0 ? ` (Available: ${currentStock})` : ''}
          </label>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 font-medium"
            >
              -
            </button>
            <input
              type="number"
              min="1"
              max={product.stock_by_color_size ? currentStock : undefined}
              value={quantity}
              onChange={(e) => {
                const newQuantity = parseInt(e.target.value) || 1;
                if (product.stock_by_color_size) {
                  onQuantityChange(Math.min(currentStock, Math.max(1, newQuantity)));
                } else {
                  onQuantityChange(Math.max(1, newQuantity));
                }
              }}
              className="w-20 text-center py-2 border border-gray-300 rounded-lg font-medium"
            />
            <button
              onClick={() => {
                if (product.stock_by_color_size) {
                  onQuantityChange(Math.min(currentStock, quantity + 1));
                } else {
                  onQuantityChange(quantity + 1);
                }
              }}
              className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 font-medium"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Add to Invoice Button */}
      <div className="pt-4">
        <button
          onClick={() => onAddToInvoice(product, selectedColor, selectedSize, quantity)}
          disabled={!canAddToInvoice}
          className={`w-full py-3 rounded-lg font-medium transition-colors ${
            canAddToInvoice
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-500 cursor-not-allowed'
          }`}
        >
          {canAddToInvoice 
            ? `Add to Invoice (${currencySymbol}${((product.price || product.original_price || 0) * quantity).toFixed(2)})`
            : product.stock_by_color_size 
              ? 'Please select color and size'
              : 'Please enter quantity'
          }
        </button>
        {product.stock_by_color_size && (!selectedColor || !selectedSize) && (
          <p className="text-sm text-gray-500 mt-2 text-center">Please select color and size</p>
        )}
        {product.stock_by_color_size && selectedColor && selectedSize && currentStock === 0 && (
          <p className="text-sm text-red-500 mt-2 text-center">Out of stock for selected variant</p>
        )}
        {product.stock_by_color_size && selectedColor && selectedSize && currentStock > 0 && quantity > currentStock && (
          <p className="text-sm text-red-500 mt-2 text-center">Quantity exceeds available stock</p>
        )}
        {!product.stock_by_color_size && quantity <= 0 && (
          <p className="text-sm text-gray-500 mt-2 text-center">Please enter a valid quantity</p>
        )}
      </div>
    </div>
  );
};

export function InvoiceForm({ onClose, onSuccess }: InvoiceFormProps) {
  const { profile, brand, user } = useAuth();
  const { currency: defaultCurrency, getCurrencySymbol } = useCurrency();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [invoice, setInvoice] = useState({
    logo: null,
    invoiceNumber: generateInvoiceNumber(),
    from: {
      name: brand?.name || 'Your Company',
      details: `${brand?.description || ''}\n${user?.email || ''}`.trim(),
    },
    to: {
      name: '',
      details: '',
    },
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [
      { description: '', quantity: 1, rate: 0, tax: 0, amount: 0 },
    ],
    currency: brand?.default_currency || defaultCurrency || 'USD',
    service_date: '',
    description: '',
    image_attachment_url: '',
    payment_method: '',
    status: 'Pending' as 'Pending' | 'Due' | 'Paid' | 'Cancelled',
    customer_phone_number: '',
    invoice_title: '',
    notes: '',
    terms: 'Payment is due within 30 days from the invoice date. Late fees may apply.',
    logo_url: brand?.logo_url || ''
  });

  const [customFields, setCustomFields] = useState<CustomField[]>([]);
  const [companyInfo, setCompanyInfo] = useState({
    address: '',
    phone: '',
    email: user?.email || '',
    website: brand?.website_url || '',
    taxId: '',
    bankDetails: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showProductBrowser, setShowProductBrowser] = useState(false);
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
  const [showCompanyInfo, setShowCompanyInfo] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const successDataRef = useRef<{ invoiceNumber: string } | null>(null);
  const [showCustomFields, setShowCustomFields] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [sendEmailToCustomer, setSendEmailToCustomer] = useState(false);
  
  // Stock management state
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  // --- Handlers for updating state ---
  const handleInputChange = (section: 'from' | 'to', field: string, value: string) => {
    setInvoice(prev => ({
      ...prev,
      [section]: { ...prev[section], [field]: value }
    }));
  };

  const handleDateChange = (field: string, value: string) => {
    setInvoice(prev => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const newItems = [...invoice.items];
    const item = newItems[index];
    
    // Ensure value is a number for quantity, rate, and tax
    const numericValue = ['quantity', 'rate', 'tax'].includes(field) ? parseFloat(value.toString()) || 0 : value;
    
    newItems[index] = { ...item, [field]: numericValue };
    
    // Recalculate amount for this item
    if (['quantity', 'rate'].includes(field)) {
      newItems[index].amount = newItems[index].quantity * newItems[index].rate;
    }
    
    setInvoice(prev => ({ ...prev, items: newItems }));
  };

  const addNewItem = () => {
    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, rate: 0, tax: 0, amount: 0 }]
    }));
  };

  const removeItem = (index: number) => {
    if (invoice.items.length > 1) {
      setInvoice(prev => ({
        ...prev,
        items: prev.items.filter((_, i) => i !== index)
      }));
    }
  };

  // Custom fields handlers
  const addCustomField = () => {
    const newField: CustomField = {
      id: Date.now().toString(),
      label: '',
      value: '',
      type: 'text'
    };
    setCustomFields(prev => [...prev, newField]);
  };

  const updateCustomField = (id: string, field: keyof CustomField, value: string) => {
    setCustomFields(prev => prev.map(f => f.id === id ? { ...f, [field]: value } : f));
  };

  const removeCustomField = (id: string) => {
    setCustomFields(prev => prev.filter(f => f.id !== id));
  };

  // --- Memoized Calculations for Totals ---
  const { subtotal, taxTotal, total } = useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    invoice.items.forEach(item => {
      const itemSubtotal = item.quantity * item.rate;
      subtotal += itemSubtotal;
      taxTotal += item.tax;
    });
    const total = subtotal + taxTotal;
    return { subtotal, taxTotal, total };
  }, [invoice.items]);

  // Fetch products from the clothes table
  const fetchProducts = async () => {
    if (!profile?.brand_id) return;

    setProductsLoading(true);
    try {
      // Fetch from all product tables
      const [clothesResult, productsResult, otherItemsResult] = await Promise.allSettled([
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
          .order('created_at', { ascending: false })
      ]);

      const allProducts: any[] = [];
      
      // Add clothes
      if (clothesResult.status === 'fulfilled' && clothesResult.value.data) {
        allProducts.push(...clothesResult.value.data.map((item: any) => ({ ...item, product_type: 'clothes' })));
      }
      
      // Add electronics
      if (productsResult.status === 'fulfilled' && productsResult.value.data) {
        allProducts.push(...productsResult.value.data.map((item: any) => ({ 
          ...item, 
          product_type: 'electronics',
          name: item.product_name || item.name,
          brand: item.brand || '',
          category: item.product_category || item.electronics_type || '',
          price: item.selling_price || item.base_price,
          original_price: item.base_price
        })));
      }
      
      // Add other items
      if (otherItemsResult.status === 'fulfilled' && otherItemsResult.value.data) {
        allProducts.push(...otherItemsResult.value.data.map((item: any) => ({ 
          ...item, 
          product_type: 'other',
          brand: item.brand || '',
          category: item.category || '',
          price: item.selling_price || item.base_price,
          original_price: item.base_price,
          image_url: item.images?.[0] || null
        })));
      }

      setProducts(allProducts);
    } catch (error) {
      console.error('Error fetching products:', error);
      toast({
        title: "Error",
        description: "Failed to fetch products",
        variant: "destructive"
      });
    } finally {
      setProductsLoading(false);
    }
  };

  // Filter products based on search term
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Add product from browse to items with stock management
  const addProductToItems = (product: any, color?: string, size?: string, quantity = 1) => {
    // Enforce color and size selection for products with stock management
    if (product.stock_by_color_size && (!color || !size)) {
      toast({
        title: "Selection Required",
        description: "Please select both color and size for this product",
        variant: "destructive"
      });
      return;
    }

    // Check stock availability for products with stock management
    if (product.stock_by_color_size && color && size) {
      const availableStock = product.stock_by_color_size[color]?.[size] || 0;
      if (availableStock < quantity) {
        toast({
          title: "Insufficient Stock",
          description: `Only ${availableStock} items available for ${color} ${size}`,
          variant: "destructive"
        });
        return;
      }
    }

    const price = product.price || product.original_price || 0;
    const newItem: InvoiceItem = {
      description: `${product.name} - ${product.brand}${color ? ` (${color}${size ? `, ${size}` : ''})` : ''}`,
      quantity,
      rate: price,
      tax: 0,
      amount: price * quantity,
      // Stock management fields
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku,
      size: size || undefined,
      color: color || undefined,
      availableStock: color && size && product.stock_by_color_size 
        ? (product.stock_by_color_size[color]?.[size] || 0) 
        : undefined,
      image: product.image_url
    };

    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));
    
    toast({
      title: "Product Added",
      description: `${product.name}${color && size ? ` (${color}, ${size})` : ''} has been added to the invoice`
    });
  };

  // Handle customer selection from browser
  const handleCustomerSelect = (selectedCustomer: any) => {
    setInvoice(prev => ({
      ...prev,
      to: {
        ...prev.to,
        name: selectedCustomer.customer_name || '',
        details: [
          selectedCustomer.email_address || '',
          selectedCustomer.billing_address || selectedCustomer.delivery_address || ''
        ].filter(Boolean).join('\n')
      },
      customer_phone_number: selectedCustomer.phone_number || ''
    }));
    
    setShowCustomerBrowser(false);
    toast({
      title: "Customer Selected",
      description: `${selectedCustomer.customer_name || 'Customer'} has been selected for the invoice`
    });
  };

  useEffect(() => {
    if (showProductBrowser && products.length === 0) {
      fetchProducts();
    }
  }, [showProductBrowser, profile?.brand_id]);

  // Handle logo upload with proper naming convention
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand ID not found. Please try again.",
        variant: "destructive"
      });
      return;
    }

    // Basic file validation
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB",
        variant: "destructive"
      });
      return;
    }

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive"
      });
      return;
    }

    setUploadingLogo(true);
    
    try {
      const fileExt = file.name.split('.').pop();
      // Use brand_id and invoice_number for proper organization
      const fileName = `logos/${profile.brand_id}/${invoice.invoiceNumber}/logo.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('invoice-attachments')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true // Allow overwriting existing logo
        });

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('invoice-attachments')
        .getPublicUrl(data.path);

      setInvoice(prev => ({ ...prev, logo_url: publicUrl }));
      toast({
        title: "Logo uploaded successfully",
        description: `Logo saved for brand ${profile.brand_id} and invoice ${invoice.invoiceNumber}`
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload logo. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Basic file validation
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select a file smaller than 5MB",
        variant: "destructive"
      });
      return;
    }

    setUploading(true);
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `attachments/${profile?.brand_id}/${invoice.invoiceNumber}/${Math.random().toString(36).substring(2)}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('invoice-attachments')
        .upload(fileName, file);

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('invoice-attachments')
        .getPublicUrl(data.path);

      setInvoice(prev => ({ ...prev, image_attachment_url: publicUrl }));
      toast({
        title: "File uploaded successfully",
        description: "Attachment has been added to the invoice"
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand not found. Please contact support.",
        variant: "destructive"
      });
      return;
    }

    // Enhanced validation with proper trimming
    const trimmedToName = invoice.to.name?.trim() || '';
    const trimmedToDetails = invoice.to.details?.trim() || '';
    const trimmedInvoiceTitle = invoice.invoice_title?.trim() || '';

    if (!trimmedToName || !trimmedToDetails || !trimmedInvoiceTitle) {
      const missingFields = [];
      if (!trimmedToName) missingFields.push('Recipient Name');
      if (!trimmedToDetails) missingFields.push('Recipient Contact Details');
      if (!trimmedInvoiceTitle) missingFields.push('Invoice Title');
      
      toast({
        title: "Validation Error",
        description: `Please fill in the following required fields: ${missingFields.join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    // Check if at least one item has a description
    const hasValidItems = invoice.items.some(item => item.description?.trim());
    if (!hasValidItems) {
      toast({
        title: "Validation Error",
        description: "Please add at least one item with a description",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const validItems = invoice.items.filter(item => item.description?.trim());
      
      // Better email extraction logic
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/;
      const emailMatch = trimmedToDetails.match(emailRegex);
      const customerEmail = emailMatch ? emailMatch[0] : '';
      
      const insertData: Database['public']['Tables']['invoices']['Insert'] = {
        brand_id: profile.brand_id,
        customer_name: trimmedToName,
        customer_email: customerEmail,
        customer_phone_number: invoice.customer_phone_number?.trim() || null,
        invoice_title: trimmedInvoiceTitle,
        service_date: invoice.service_date || null,
        description: invoice.description?.trim() || null,
        items: JSON.parse(JSON.stringify(validItems)),
        image_attachment_url: invoice.image_attachment_url || null,
        price: total,
        payment_method: invoice.payment_method || null,
        status: invoice.status,
        invoice_number: invoice.invoiceNumber,
        invoice_date: invoice.invoiceDate,
        due_date: invoice.dueDate,
        currency: invoice.currency,
        subtotal: subtotal,
        tax_amount: taxTotal,
        company_info: JSON.parse(JSON.stringify(companyInfo)),
        custom_fields: customFields.length > 0 ? JSON.parse(JSON.stringify(customFields)) : null,
        notes: invoice.notes?.trim() || null,
        terms: invoice.terms?.trim() || null,
        logo_url: invoice.logo_url || null
      };

      const { data, error } = await supabase
        .from('invoices')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;

      // Deduct stock for items with product variants
      try {
        for (const item of validItems) {
          const invoiceItem = item as InvoiceItem;
          if (invoiceItem.product_id && invoiceItem.color && invoiceItem.size && invoiceItem.quantity) {
            // Get current stock data for the item
            const { data: currentItem, error: fetchError } = await supabase
              .from('clothes')
              .select('stock_by_color_size, custom_variations')
              .eq('id', invoiceItem.product_id)
              .single();

            if (!fetchError) {
              // Check if item uses custom variations
              const customVariations = currentItem?.custom_variations as any[];
              
              if (customVariations && Array.isArray(customVariations) && customVariations.length > 0) {
                // Handle custom variations stock deduction
                const updatedVariations = customVariations.map(variation => {
                  // Match variation by comparing attributes
                  const isMatch = 
                    (variation.variation_value === invoiceItem.size || variation.variation_value === invoiceItem.color) ||
                    (variation.secondary_value === invoiceItem.color || variation.secondary_value === invoiceItem.size);
                  
                  if (isMatch) {
                    const newQuantity = Math.max(0, (variation.quantity || 0) - invoiceItem.quantity);
                    return { ...variation, quantity: newQuantity };
                  }
                  return variation;
                });

                const { error: updateError } = await supabase
                  .from('clothes')
                  .update({ custom_variations: updatedVariations })
                  .eq('id', invoiceItem.product_id);

                if (updateError) {
                  console.error(`Failed to update custom variation stock for product ${invoiceItem.product_id}:`, updateError);
                }
              } else if (currentItem?.stock_by_color_size) {
                // Handle traditional stock_by_color_size deduction
                const currentStock = currentItem.stock_by_color_size as Record<string, Record<string, number>>;
                const colorStock = currentStock[invoiceItem.color!] || {};
                const currentQuantity = colorStock[invoiceItem.size!] || 0;
                const newQuantity = Math.max(0, currentQuantity - invoiceItem.quantity);

                // Update stock_by_color_size with new quantity
                const updatedStock = {
                  ...currentStock,
                  [invoiceItem.color!]: {
                    ...colorStock,
                    [invoiceItem.size!]: newQuantity
                  }
                };

                const { error: updateError } = await supabase
                  .from('clothes')
                  .update({ stock_by_color_size: updatedStock })
                  .eq('id', invoiceItem.product_id);

                if (updateError) {
                  console.error(`Failed to update stock for product ${invoiceItem.product_id}:`, updateError);
                  // Continue with other items even if one fails
                }
              }
            }
          }
        }
      } catch (stockError) {
        console.error('Error updating stock quantities:', stockError);
        // Don't fail the invoice creation if stock update fails
        toast({
          title: "Warning",
          description: "Invoice created but stock quantities may not have been updated correctly",
          variant: "destructive"
        });
      }

      // Send email notification if toggle is checked
      if (sendEmailToCustomer && customerEmail) {
        try {
          const emailResponse = await fetch('/api/invoices/send-email', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              customerEmail,
              customerName: trimmedToName,
              brandName: brand?.name || 'Your Company',
              brandLogo: invoice.logo_url || brand?.logo_url,
              invoiceNumber: invoice.invoiceNumber,
              invoiceTitle: trimmedInvoiceTitle,
              invoiceDate: invoice.invoiceDate,
              dueDate: invoice.dueDate,
              items: validItems,
              subtotal,
              taxTotal,
              total,
              currency: invoice.currency,
              notes: invoice.notes,
              terms: invoice.terms,
              invoiceViewUrl: `${window.location.origin}/invoice/${data.id}`
            }),
          });

          const emailResult = await emailResponse.json();

          if (!emailResponse.ok) {
            // Email failed but invoice was created - still show success modal
            console.error('Email sending failed:', emailResult.error?.message || 'Unknown error');
          }
        } catch (emailError) {
          console.error('Error sending invoice email:', emailError);
          // Email failed but invoice was created - still show success modal
        }
      }

      // Store success data in ref so it persists after modal closes
      successDataRef.current = { invoiceNumber: invoice.invoiceNumber };

      // Close the modal first (hide it)
      onClose();
      
      // Show success modal after a small delay to allow modal to close animation
      setTimeout(() => {
        setShowSuccessModal(true);
      }, 300);
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to create invoice. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generate shareable link
  const generateShareLink = () => {
    const baseUrl = window.location.origin;
    const shareLink = `${baseUrl}/invoice/preview/${invoice.invoiceNumber}`;
    navigator.clipboard.writeText(shareLink);
    toast({
      title: "Link Copied",
      description: "Invoice preview link copied to clipboard"
    });
  };

  // Copy invoice functionality
  const copyInvoice = () => {
    const newInvoiceNumber = generateInvoiceNumber();
    setInvoice(prev => ({
      ...prev,
      invoiceNumber: newInvoiceNumber,
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      status: 'Pending'
    }));
    toast({
      title: "Invoice Copied",
      description: `New invoice ${newInvoiceNumber} created from template`
    });
  };

  // --- Right Sidebar Action Item Component ---
  const ActionItem = ({ icon, text, isDelete = false, onClick }: { 
    icon: React.ReactNode; 
    text: string; 
    isDelete?: boolean;
    onClick?: () => void;
  }) => (
    <button 
      onClick={onClick}
      className={`w-full flex items-center p-2.5 rounded-lg text-sm transition-colors ${
        isDelete ? 'text-red-500 hover:bg-red-50' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {icon}
      <span className="ml-3">{text}</span>
    </button>
  );

  // Prevent background scrolling when modal is open
  useEffect(() => {
    // Disable background scrolling
    document.body.style.overflow = 'hidden';
    
    // Re-enable scrolling when component unmounts
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  // Fetch payment methods for the brand
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      if (!profile?.brand_id) return;

      try {
        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .select('*')
          .eq('brand_id', profile.brand_id)
          .single();

        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching payment methods:', error);
          return;
        }

        if (data) {
          const methods: PaymentMethod[] = [];
          
          // Map database fields to payment methods
          if (data.cash) methods.push({ name: 'cash', enabled: true, display_name: 'Cash' });
          if (data.shopify) methods.push({ name: 'shopify', enabled: true, display_name: 'Shopify' });
          if (data.paypal) methods.push({ name: 'paypal', enabled: true, display_name: 'PayPal' });
          if (data.bkash) methods.push({ name: 'bkash', enabled: true, display_name: 'bKash' });
          if (data.nagad) methods.push({ name: 'nagad', enabled: true, display_name: 'Nagad' });
          if (data.pathaopay) methods.push({ name: 'pathaopay', enabled: true, display_name: 'Pathao Pay' });
          if (data.stripe) methods.push({ name: 'stripe', enabled: true, display_name: 'Stripe' });
          if (data.ssl_commerce) methods.push({ name: 'ssl_commerce', enabled: true, display_name: 'SSL Commerce' });
          
          // Add default payment methods if none are enabled
          if (methods.length === 0) {
            methods.push(
              { name: 'cash', enabled: true, display_name: 'Cash' },
              { name: 'bank_transfer', enabled: true, display_name: 'Bank Transfer' },
              { name: 'check', enabled: true, display_name: 'Check' }
            );
          }
          
          setPaymentMethods(methods);
        }
      } catch (error) {
        console.error('Error fetching payment methods:', error);
        // Set default payment methods on error
        setPaymentMethods([
          { name: 'cash', enabled: true, display_name: 'Cash' },
          { name: 'bank_transfer', enabled: true, display_name: 'Bank Transfer' },
          { name: 'check', enabled: true, display_name: 'Check' }
        ]);
      }
    };

    fetchPaymentMethods();
  }, [profile?.brand_id]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-hidden">
      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out forwards;
        }
      `}</style>
      <div className="bg-white rounded-2xl shadow-lg w-full max-w-7xl h-[95vh] flex flex-col overflow-hidden">
        {/* Header - Fixed */}
        <div className="p-6 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Create New Invoice</h1>
            <p className="text-gray-600 mt-1">Fill in the details below to create a professional invoice</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Area - Scrollable */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden">
          {/* Left Side: Invoice Form */}
          <div className="w-full lg:w-2/3 overflow-y-auto">
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Logo Upload */}
                <div className="flex items-center justify-center p-6 border-2 border-dashed border-gray-300 rounded-xl text-center">
                  <div className="text-gray-500">
                    {invoice.logo_url ? (
                      <div className="relative">
                        <img src={invoice.logo_url} alt="Logo" className="max-h-20 mx-auto mb-2" />
                        <button
                          onClick={() => logoInputRef.current?.click()}
                          className="absolute top-0 right-0 bg-blue-600 text-white rounded-full p-1 text-xs"
                        >
                          ✎
                        </button>
                      </div>
                    ) : (
                      <UploadCloud className="mx-auto h-10 w-10 text-gray-400" />
                    )}
                    <p className="mt-2 font-semibold">
                      {invoice.logo_url ? 'Change logo' : 'Drag your logo here'}
                    </p>
                    <p className="text-sm">or select a file</p>
                    <input
                      ref={logoInputRef}
                      type="file"
                      onChange={handleLogoUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploadingLogo}
                      className="mt-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {uploadingLogo ? 'Uploading...' : 'Select Logo'}
                    </button>
                  </div>
                </div>
                
                {/* Invoice Number & Title */}
                <div className="space-y-4">
                  <div className="flex items-center justify-end">
                    <label htmlFor="invoiceNumber" className="text-lg font-semibold text-gray-700 mr-4">Invoice No:</label>
                  <input
                    type="text"
                      id="invoiceNumber"
                      value={invoice.invoiceNumber}
                      onChange={(e) => setInvoice(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                      className="w-32 text-lg font-bold text-gray-800 p-2 border border-gray-300 rounded-lg text-right"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invoice Title *
                  </label>
                  <input
                      type="text"
                      value={invoice.invoice_title}
                      onChange={(e) => setInvoice(prev => ({ ...prev, invoice_title: e.target.value }))}
                      className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                      placeholder="Invoice title"
                    required
                  />
                  </div>
                </div>
                </div>

              {/* From/To Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <div>
                  <h3 className="text-sm font-semibold text-gray-500 mb-2">From</h3>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center">
                      <div className="p-2 bg-white rounded-full mr-3">
                        <User className="h-5 w-5 text-gray-400" />
                      </div>
                  <input
                        type="text"
                        value={invoice.from.name}
                        onChange={(e) => handleInputChange('from', 'name', e.target.value)}
                        className="w-full bg-transparent font-semibold text-gray-800 placeholder-gray-500 focus:outline-none"
                        placeholder="Sender Name"
                  />
                </div>
                    <hr className="my-3 border-gray-200" />
                    <textarea
                      value={invoice.from.details}
                      onChange={(e) => handleInputChange('from', 'details', e.target.value)}
                      className="w-full bg-transparent text-sm text-gray-600 placeholder-gray-500 focus:outline-none resize-none"
                      placeholder="Sender Contact Details"
                      rows={3}
                    />
              </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-gray-500">To</h3>
                    <button
                      type="button"
                      onClick={() => setShowCustomerBrowser(true)}
                      className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-lg hover:bg-blue-100 transition-colors flex items-center gap-1"
                    >
                      <Users className="w-3 h-3" />
                      Browse
                    </button>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center">
                      <div className="p-2 bg-white rounded-full mr-3">
                        <User className="h-5 w-5 text-gray-400" />
                      </div>
                  <input
                    type="text"
                        value={invoice.to.name}
                        onChange={(e) => handleInputChange('to', 'name', e.target.value)}
                        className="w-full bg-transparent font-semibold text-gray-800 placeholder-gray-500 focus:outline-none"
                        placeholder="Recipient Name *"
                    required
                  />
                    </div>
                    <hr className="my-3 border-gray-200" />
                    <textarea
                      value={invoice.to.details}
                      onChange={(e) => handleInputChange('to', 'details', e.target.value)}
                      className="w-full bg-transparent text-sm text-gray-600 placeholder-gray-500 focus:outline-none resize-none"
                      placeholder="Recipient Contact Details *"
                      rows={2}
                      required
                    />
                    <hr className="my-3 border-gray-200" />
                    <input
                      type="tel"
                      value={invoice.customer_phone_number}
                      onChange={(e) => setInvoice(prev => ({ ...prev, customer_phone_number: e.target.value }))}
                      className="w-full bg-transparent text-sm text-gray-600 placeholder-gray-500 focus:outline-none"
                      placeholder="Phone Number"
                    />
                  </div>
                </div>
                </div>

              {/* Dates Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                <div>
                  <label className="text-sm font-semibold text-gray-500 mb-2 block">Invoice Date</label>
                  <input
                    type="date"
                    value={invoice.invoiceDate}
                    onChange={(e) => handleDateChange('invoiceDate', e.target.value)}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-500 mb-2 block">Due Date</label>
                  <input
                    type="date"
                    value={invoice.dueDate}
                    onChange={(e) => handleDateChange('dueDate', e.target.value)}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-500 mb-2 block">Service Date</label>
                  <input
                    type="date"
                    value={invoice.service_date}
                    onChange={(e) => setInvoice(prev => ({ ...prev, service_date: e.target.value }))}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                  />
              </div>
            </div>

            {/* Description */}
              <div className="mb-8">
                <label className="text-sm font-semibold text-gray-500 mb-2 block">Description</label>
              <textarea
                  value={invoice.description}
                  onChange={(e) => setInvoice(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                placeholder="Additional details about the invoice..."
              />
            </div>

              {/* Items Table */}
              <div className="mb-8">
                <div className="hidden md:grid md:grid-cols-12 gap-4 text-sm font-semibold text-gray-500 mb-2 px-2">
                  <div className="col-span-4">Item</div>
                  <div className="col-span-2">HRS/QTY</div>
                  <div className="col-span-2">Rate</div>
                  <div className="col-span-2">Tax</div>
                  <div className="col-span-2 text-right">Subtotal</div>
                </div>
                
                {invoice.items.map((item, index) => {
                  const subtotal = item.quantity * item.rate;
                  const invoiceItem = item as InvoiceItem;
                  return (
                    <div key={index} className="grid grid-cols-12 gap-4 items-center mb-3 p-2 rounded-lg hover:bg-gray-50">
                      {/* Item Description */}
                      <div className="col-span-12 md:col-span-4">
                         <label className="md:hidden text-xs font-semibold text-gray-500">Item</label>
                      <input
                        type="text"
                        value={item.description}
                           onChange={(e) => handleItemChange(index, 'description', e.target.value)} 
                           className="w-full p-2 bg-white border border-gray-200 rounded-lg" 
                           placeholder="Item Name"
                      />
                      {/* Show variant and stock info if available */}
                      {(invoiceItem.color || invoiceItem.size || invoiceItem.availableStock !== undefined) && (
                        <div className="text-xs text-gray-500 mt-1 space-y-1">
                          {invoiceItem.color && <div>Color: {invoiceItem.color}</div>}
                          {invoiceItem.size && <div>Size: {invoiceItem.size}</div>}
                          {invoiceItem.availableStock !== undefined && (
                            <div className={`font-medium ${invoiceItem.availableStock > 0 ? 'text-green-600' : 'text-red-500'}`}>
                              Stock: {invoiceItem.availableStock}
                            </div>
                          )}
                          {invoiceItem.product_sku && <div>SKU: {invoiceItem.product_sku}</div>}
                        </div>
                      )}
                    </div>
                      {/* Quantity */}
                      <div className="col-span-6 md:col-span-2">
                        <label className="md:hidden text-xs font-semibold text-gray-500">HRS/QTY</label>
                      <input
                        type="number"
                        value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', e.target.value)} 
                          className="w-full p-2 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                      {/* Rate */}
                      <div className="col-span-6 md:col-span-2">
                        <label className="md:hidden text-xs font-semibold text-gray-500">Rate</label>
                      <input
                        type="number"
                        value={item.rate}
                          onChange={(e) => handleItemChange(index, 'rate', e.target.value)} 
                          className="w-full p-2 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                      {/* Tax */}
                      <div className="col-span-6 md:col-span-2">
                        <label className="md:hidden text-xs font-semibold text-gray-500">Tax</label>
                        <input 
                          type="number" 
                          value={item.tax} 
                          onChange={(e) => handleItemChange(index, 'tax', e.target.value)} 
                          className="w-full p-2 bg-white border border-gray-200 rounded-lg"
                        />
                        </div>
                      {/* Subtotal & Delete */}
                      <div className="col-span-6 md:col-span-2 flex items-center justify-end">
                        <span className="text-gray-800 font-semibold mr-2 md:mr-4">${subtotal.toFixed(2)}</span>
                        {invoice.items.length > 1 && (
                          <button onClick={() => removeItem(index)} className="p-1 text-gray-400 hover:text-red-500">
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}

                <div className="flex flex-col sm:flex-row gap-3 mt-4">
                  <button onClick={addNewItem} className="flex items-center text-sm font-semibold text-blue-600 hover:text-blue-800 p-2 rounded-lg">
                    <Plus size={18} className="mr-2" /> Add New Invoice Item
                  </button>
                        <button
                    onClick={() => setShowProductBrowser(true)}
                    className="flex items-center text-sm font-semibold text-green-600 hover:text-green-800 p-2 rounded-lg"
                        >
                    <Search size={18} className="mr-2" /> Browse Products
                        </button>
                </div>
              </div>

              {/* Additional Notes and Terms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                <div>
                  <label className="text-sm font-semibold text-gray-500 mb-2 block">Notes</label>
                  <textarea
                    value={invoice.notes}
                    onChange={(e) => setInvoice(prev => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                    placeholder="Internal notes (not visible to customer)..."
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-500 mb-2 block">Terms & Conditions</label>
                  <textarea
                    value={invoice.terms}
                    onChange={(e) => setInvoice(prev => ({ ...prev, terms: e.target.value }))}
                    rows={3}
                    className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-800"
                    placeholder="Payment terms and conditions..."
                  />
                </div>
              </div>

              {/* Attachment Upload */}
              {invoice.image_attachment_url && (
                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl">
                  <div className="flex items-center">
                    <Image className="h-5 w-5 text-green-600 mr-2" />
                    <span className="text-sm text-green-800">File attached successfully</span>
                  </div>
                </div>
              )}

              {/* Invoice Summary */}
              <div className="pt-6 border-t border-gray-200 max-w-xs ml-auto mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold text-gray-800">{invoice.currency === 'USD' ? '$' : invoice.currency} {subtotal.toFixed(2)}</span>
                    </div>
                <div className="flex justify-between items-center mb-4">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-semibold text-gray-800">{invoice.currency === 'USD' ? '$' : invoice.currency} {taxTotal.toFixed(2)}</span>
                  </div>
                <div className="flex justify-between items-center text-lg font-bold border-t border-gray-200 pt-4">
                  <span className="text-gray-800">Total</span>
                  <span className="text-gray-800">{invoice.currency === 'USD' ? '$' : invoice.currency} {total.toFixed(2)}</span>
                </div>
              </div>
            </div>
              </div>

          {/* Right Side: Actions */}
          <div className="w-full lg:w-1/3 bg-gray-50 lg:rounded-r-2xl border-l border-gray-200 overflow-y-auto">
            <div className="p-6">
              {/* Email Notification Toggle */}
              <div className="mb-6 bg-white rounded-xl p-4 border border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Mail className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Email Invoice</p>
                      <p className="text-xs text-gray-500">Send a copy to customer</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSendEmailToCustomer(!sendEmailToCustomer)}
                    className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      sendEmailToCustomer ? 'bg-blue-600' : 'bg-gray-300'
                    }`}
                    role="switch"
                    aria-checked={sendEmailToCustomer}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-lg transition-transform duration-300 ease-in-out ${
                        sendEmailToCustomer ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
                {sendEmailToCustomer && (
                  <div className="mt-3 pt-3 border-t border-gray-100 animate-fade-in">
                    <p className="text-xs text-gray-600 flex items-center">
                      <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                      Invoice will be emailed to the customer after creation
                    </p>
                  </div>
                )}
              </div>

              <div className="flex space-x-3 mb-6">
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creating...
                    </>
                  ) : (
                    'Send invoice'
                  )}
                </button>
                <button className="w-full py-3 px-4 bg-white border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-100 transition-colors">
                  Save
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div>
                  <label className="text-sm font-semibold text-gray-600 mb-2 block">Currency</label>
                  <select 
                    value={invoice.currency}
                    onChange={(e) => setInvoice(prev => ({...prev, currency: e.target.value}))}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl appearance-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {/* Group currencies by category */}
                    <optgroup label="Major Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'Major').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="Asian Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'Asian').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="European Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'European').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="Middle Eastern Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'Middle East').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="African Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'African').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="American Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'American').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                    
                    <optgroup label="Other Currencies">
                      {CURRENCY_OPTIONS.filter(option => option.category === 'Other').map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.symbol} - {option.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Default: {brand?.default_currency || defaultCurrency}
                  </p>
            </div>

            <div>
                  <label className="text-sm font-semibold text-gray-600 mb-2 block">Payment Method</label>
                  <select
                    value={invoice.payment_method}
                    onChange={(e) => setInvoice(prev => ({ ...prev, payment_method: e.target.value }))}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl appearance-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select payment method</option>
                    {paymentMethods.map((method) => (
                      <option key={method.name} value={method.name}>
                        {method.display_name}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {paymentMethods.length} payment method{paymentMethods.length !== 1 ? 's' : ''} available
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="text-sm font-semibold text-gray-600 mb-2 block">Status</label>
                  <select
                    value={invoice.status}
                    onChange={(e) => setInvoice(prev => ({...prev, status: e.target.value as 'Pending' | 'Due' | 'Paid' | 'Cancelled'}))}
                    className="w-full p-3 bg-white border border-gray-300 rounded-xl appearance-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Due">Due</option>
                    <option value="Paid">Paid</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* File Upload Button */}
              <div className="mb-6">
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileUpload}
                  accept="image/*,.pdf,.doc,.docx"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex items-center justify-center p-3 border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <Upload size={16} className="mr-2" />
                  {uploading ? 'Uploading...' : 'Upload Attachment'}
                </button>
              </div>

              <div className="space-y-2">
                <ActionItem 
                  icon={<Building size={20} />} 
                  text="Add company info" 
                  onClick={() => setShowCompanyInfo(true)}
                />
                <ActionItem icon={<UserPlus size={20} />} text="Add client info" />
                <ActionItem 
                  icon={<Settings size={20} />} 
                  text="Add custom field" 
                  onClick={() => setShowCustomFields(true)}
                />
            </div>

              <hr className="my-6 border-gray-200" />

              <div className="space-y-2">
                <ActionItem 
                  icon={<Link size={20} />} 
                  text="Get link" 
                  onClick={generateShareLink}
                />
                <ActionItem 
                  icon={<Copy size={20} />} 
                  text="Copy invoice" 
                  onClick={copyInvoice}
                />
              </div>

              <hr className="my-6 border-gray-200" />

              <ActionItem icon={<Trash2 size={20} />} text="Delete" isDelete />
            </div>
          </div>
        </div>
        </div>

      {/* Company Info Modal */}
      {showCompanyInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Company Information</h2>
              <button
                onClick={() => setShowCompanyInfo(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Company Address</label>
                  <textarea
                    value={companyInfo.address}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, address: e.target.value }))}
                    rows={3}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Street address, city, state, zip"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={companyInfo.phone}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Company phone number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={companyInfo.email}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Company email"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
                  <input
                    type="url"
                    value={companyInfo.website}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, website: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Company website"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tax ID</label>
                  <input
                    type="text"
                    value={companyInfo.taxId}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, taxId: e.target.value }))}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Tax identification number"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bank Details</label>
                  <textarea
                    value={companyInfo.bankDetails}
                    onChange={(e) => setCompanyInfo(prev => ({ ...prev, bankDetails: e.target.value }))}
                    rows={3}
                    className="w-full p-3 border border-gray-300 rounded-lg"
                    placeholder="Bank account information for payments"
                  />
                </div>
              </div>
            </div>

        <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
          <button
                onClick={() => setShowCompanyInfo(false)}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
                onClick={() => {
                  setShowCompanyInfo(false);
                  toast({ title: "Company info updated", description: "Company information has been saved" });
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Fields Modal */}
      {showCustomFields && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Custom Fields</h2>
              <button
                onClick={() => setShowCustomFields(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {customFields.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-4">No custom fields added yet</p>
                  <button
                    onClick={addCustomField}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add First Custom Field
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {customFields.map((field) => (
                    <div key={field.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => updateCustomField(field.id, 'label', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md"
                            placeholder="Field label"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                          <select
                            value={field.type}
                            onChange={(e) => updateCustomField(field.id, 'type', e.target.value)}
                            className="w-full p-2 border border-gray-300 rounded-md"
                          >
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="date">Date</option>
                            <option value="textarea">Textarea</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                          <div className="flex">
                            {field.type === 'textarea' ? (
                              <textarea
                                value={field.value}
                                onChange={(e) => updateCustomField(field.id, 'value', e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md"
                                rows={2}
                              />
                            ) : (
                              <input
                                type={field.type}
                                value={field.value}
                                onChange={(e) => updateCustomField(field.id, 'value', e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md"
                              />
                            )}
                            <button
                              onClick={() => removeCustomField(field.id)}
                              className="ml-2 p-2 text-red-600 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 size={16} />
          </button>
        </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  <button
                    onClick={addCustomField}
                    className="flex items-center text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Another Field
                  </button>
                </div>
              )}
      </div>

            <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setShowCustomFields(false)}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Product Browser Modal with Stock Management */}
      {showProductBrowser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-[60]">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Browse Products for Invoice</h2>
              <button
                onClick={() => setShowProductBrowser(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* Product List */}
              <div className="w-1/2 p-6 border-r border-gray-200 overflow-y-auto">
                <div className="relative mb-6">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Search products by name, brand, or category..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="space-y-4">
                  {productsLoading ? (
                    <div className="flex items-center justify-center h-32">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  ) : filteredProducts.length === 0 ? (
                    <div className="text-center py-12">
                      <Package className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
                      <p className="text-gray-500">
                        {searchTerm ? 'Try a different search term' : 'No products available in your inventory'}
                      </p>
                    </div>
                  ) : (
                    filteredProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        currencySymbol={getCurrencySymbol()}
                        onSelect={(product) => {
                          setSelectedProduct(product);
                          setSelectedColor('');
                          setSelectedSize('');
                          setQuantity(1);
                        }}
                        isSelected={selectedProduct?.id === product.id}
                      />
                    ))
                  )}
                </div>
              </div>

              {/* Product Details & Selection */}
              <div className="w-1/2 p-6 overflow-y-auto">
                {selectedProduct ? (
                  <ProductSelectionPanel
                    product={selectedProduct}
                    currencySymbol={getCurrencySymbol()}
                    selectedColor={selectedColor}
                    selectedSize={selectedSize}
                    quantity={quantity}
                    onColorChange={(color) => {
                      setSelectedColor(color);
                      setSelectedSize('');
                    }}
                    onSizeChange={setSelectedSize}
                    onQuantityChange={setQuantity}
                    onAddToInvoice={(product, color, size, qty) => {
                      addProductToItems(product, color, size, qty);
                      setShowProductBrowser(false);
                      setSelectedProduct(null);
                      setSelectedColor('');
                      setSelectedSize('');
                      setQuantity(1);
                    }}
                  />
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Product</h3>
                    <p className="text-sm">Choose a product from the list to view details and add to invoice</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end p-6 border-t bg-gray-50">
              <button
                onClick={() => {
                  setShowProductBrowser(false);
                  setSelectedProduct(null);
                  setSelectedColor('');
                  setSelectedSize('');
                  setQuantity(1);
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Browser Modal */}
      <CustomerBrowser
        isOpen={showCustomerBrowser}
        onClose={() => setShowCustomerBrowser(false)}
        onSelectCustomer={handleCustomerSelect}
        title="Select Customer for Invoice"
      />
      
      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        title="Invoice created successfully"
        description={successDataRef.current ? `Invoice ${successDataRef.current.invoiceNumber} has been created successfully` : 'Invoice has been created successfully'}
        onClose={() => {
          setShowSuccessModal(false);
          successDataRef.current = null;
          onSuccess();
        }}
      />
    </div>
  );
} 