'use client'

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Trash2, 
  UploadCloud, 
  User, 
  FileText, 
  UserPlus, 
  Link, 
  Copy, 
  DollarSign, 
  Settings, 
  Info, 
  Calendar, 
  X, 
  Upload, 
  Search, 
  Package, 
  Image, 
  CreditCard, 
  Mail, 
  Phone, 
  Building, 
  Receipt, 
  Users,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Check,
  Minus
} from 'lucide-react';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency, CURRENCY_OPTIONS } from '@/contexts/CurrencyContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Badge } from '@/app/components/ui/badge';
import { Textarea } from '@/app/components/ui/textarea';
import type { Database } from '@/integrations/supabase/types';

interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  tax: number;
  amount: number;
  product_id?: string;
  product_name?: string;
  product_sku?: string;
  size?: string;
  color?: string;
  availableStock?: number;
  image?: string;
}

interface InvoiceFormProps {
  isOpen: boolean;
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

// Generate invoice number
const generateInvoiceNumber = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `INV-${year}${month}${day}-${random}`;
};

// Mobile-optimized product card
const MobileProductCard = ({ product, currency, onSelect, isSelected }: {
  product: any;
  currency: string;
  onSelect: (product: any) => void;
  isSelected: boolean;
}) => (
  <div 
    className={`border rounded-2xl p-4 cursor-pointer transition-all duration-200 active:scale-[0.98] ${
      isSelected 
        ? 'border-blue-500 bg-blue-50 shadow-md' 
        : 'border-gray-200 bg-white'
    }`}
    onClick={() => onSelect(product)}
  >
    <div className="flex items-center gap-3">
      {product.image_url ? (
        <img
          src={product.image_url}
          alt={product.name}
          className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
        />
      ) : (
        <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
          <Package className="text-gray-400" size={24} />
        </div>
      )}
      <div className="flex-grow min-w-0">
        <h3 className="font-semibold text-sm mb-1 line-clamp-2">{product.name}</h3>
        <p className="text-xs text-gray-500 mb-1">{product.brand}</p>
        <div className="flex justify-between items-center">
          <span className="font-bold text-blue-600 text-sm">
            {currency === 'USD' ? '$' : currency} {(product.price || product.original_price || 0).toFixed(2)}
          </span>
          <Badge variant="secondary" className="text-xs">
            {product.category}
          </Badge>
        </div>
      </div>
    </div>
  </div>
);

export function MobileInvoiceForm({ isOpen, onClose, onSuccess }: InvoiceFormProps) {
  const { profile, brand, user } = useAuth();
  const { currency: defaultCurrency } = useCurrency();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentStep, setCurrentStep] = useState(1);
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
  const [showProductBrowser, setShowProductBrowser] = useState(false);
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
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

  // Mobile-specific states
  const [expandedSections, setExpandedSections] = useState({
    customer: false,
    items: false,
    additional: false,
    payment: false
  });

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
    
    const numericValue = ['quantity', 'rate', 'tax'].includes(field) ? parseFloat(value.toString()) || 0 : value;
    
    newItems[index] = { ...item, [field]: numericValue };
    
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

  // Fetch products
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

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Add product to items
  const addProductToItems = (product: any, color?: string, size?: string, quantity = 1) => {
    if (product.stock_by_color_size && (!color || !size)) {
      toast({
        title: "Selection Required",
        description: "Please select both color and size for this product",
        variant: "destructive"
      });
      return;
    }

    if (product.stock_by_color_size && color && size) {
      const availableStock = product.stock_by_color_size[color]?.[size] || 0;
      if (quantity > availableStock) {
        toast({
          title: "Insufficient Stock",
          description: `Only ${availableStock} items available in ${color} ${size}`,
          variant: "destructive"
        });
        return;
      }
    }

    const newItem: InvoiceItem = {
      description: product.name,
      quantity,
      rate: product.price || product.original_price || 0,
      tax: 0,
      amount: (product.price || product.original_price || 0) * quantity,
      product_id: product.id,
      product_name: product.name,
      product_sku: product.sku,
      color,
      size,
      availableStock: product.stock_by_color_size && color && size ? product.stock_by_color_size[color]?.[size] : undefined,
      image: product.image_url
    };

    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, newItem]
    }));

    setShowProductBrowser(false);
    setSelectedProduct(null);
    setSelectedColor('');
    setSelectedSize('');
    setQuantity(1);
  };

  // Fetch payment methods
  useEffect(() => {
    const fetchPaymentMethods = async () => {
      if (!profile?.brand_id) return;

      try {
        const { data, error } = await supabase
          .from('payment_methods')
          .select('*')
          .eq('brand_id', profile.brand_id);

        if (error) throw error;
        
        // Transform the data to match PaymentMethod interface
        const transformedMethods: PaymentMethod[] = [];
        if (data) {
          const method = data[0];
          if (method?.stripe) transformedMethods.push({ name: 'stripe', enabled: true, display_name: 'Credit Card' });
          if (method?.bkash) transformedMethods.push({ name: 'bkash', enabled: true, display_name: 'bKash' });
          if (method?.bank_transfer) transformedMethods.push({ name: 'bank_transfer', enabled: true, display_name: 'Bank Transfer' });
          if (method?.cash) transformedMethods.push({ name: 'cash', enabled: true, display_name: 'Cash' });
        }
        
        setPaymentMethods(transformedMethods);
      } catch (error) {
        console.error('Error fetching payment methods:', error);
      }
    };

    fetchPaymentMethods();
  }, [profile?.brand_id]);

  // Fetch products when product browser opens
  useEffect(() => {
    if (showProductBrowser && profile?.brand_id) {
      fetchProducts();
    }
  }, [showProductBrowser, profile?.brand_id]);

  // Handle form submission
  const handleSubmit = async () => {
    if (!invoice.to.name || !invoice.to.details) {
      toast({
        title: "Missing Information",
        description: "Please fill in customer details",
        variant: "destructive"
      });
      return;
    }

    if (invoice.items.some(item => !item.description || item.rate <= 0)) {
      toast({
        title: "Invalid Items",
        description: "Please ensure all items have descriptions and valid rates",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const invoiceData = {
        brand_id: profile?.brand_id!,
        invoice_number: invoice.invoiceNumber,
        customer_name: invoice.to.name,
        customer_email: invoice.to.details,
        customer_phone_number: invoice.customer_phone_number,
        invoice_title: invoice.invoice_title || invoice.invoiceNumber,
        service_date: invoice.service_date || invoice.invoiceDate,
        description: invoice.description,
        items: invoice.items as any,
        image_attachment_url: invoice.image_attachment_url,
        price: total,
        payment_method: invoice.payment_method,
        status: invoice.status,
        invoice_date: invoice.invoiceDate,
        due_date: invoice.dueDate,
        currency: invoice.currency,
        subtotal,
        tax_amount: taxTotal,
        company_info: companyInfo as any,
        custom_fields: customFields as any,
        notes: invoice.notes,
        terms: invoice.terms,
        logo_url: invoice.logo_url
      };

      const { error } = await supabase
        .from('invoices')
        .insert([invoiceData]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Invoice created successfully",
      });

      if (sendEmailToCustomer && invoice.to.details) {
        // Send email notification
        try {
          const response = await fetch('/api/invoices/send-email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              invoiceId: invoice.invoiceNumber,
              customerEmail: invoice.to.details.includes('@') ? invoice.to.details : null,
              customerName: invoice.to.name
            })
          });

          if (!response.ok) throw new Error('Failed to send email');
        } catch (emailError) {
          console.error('Email sending failed:', emailError);
        }
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error('Error creating invoice:', error);
      toast({
        title: "Error",
        description: "Failed to create invoice",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mobile step navigation
  const steps = [
    { id: 1, title: "Customer", icon: User },
    { id: 2, title: "Items", icon: Package },
    { id: 3, title: "Details", icon: FileText },
    { id: 4, title: "Review", icon: Check }
  ];

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <>
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
          onClick={onClose}
        />
        
        {/* Modal */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ 
            type: 'spring', 
            damping: 25, 
            stiffness: 300,
            mass: 0.8
          }}
          className="fixed inset-0 z-50 bg-white flex flex-col rounded-t-3xl pt-safe"
        >
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-full w-10 h-10 p-0"
            >
              <X size={20} />
            </Button>
            <h1 className="text-xl font-bold text-gray-900">New Invoice</h1>
          </div>
          {/* Only show in header on final step - removed per user request */}
          <div className="w-10" />
        </div>

        {/* Step Progress */}
        <div className="flex items-center justify-center mt-4 gap-2">
          {steps.map((step, index) => (
            <React.Fragment key={step.id}>
              <div className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium ${
                currentStep === step.id 
                  ? 'bg-gray-900 text-white' 
                  : currentStep > step.id
                  ? 'bg-gray-100 text-gray-600'
                  : 'bg-gray-50 text-gray-400'
              }`}>
                <step.icon size={16} />
                <span className="hidden sm:block">{step.title}</span>
              </div>
              {index < steps.length - 1 && (
                <ChevronRight className="text-gray-300" size={16} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-6" style={{ WebkitOverflowScrolling: 'touch' }}>
        {/* Step 1: Customer Information */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Customer Details</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCustomerBrowser(true)}
                  className="rounded-full gap-2"
                >
                  <Users size={16} />
                  Browse
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Customer Name *
                  </label>
                  <Input
                    value={invoice.to.name}
                    onChange={(e) => handleInputChange('to', 'name', e.target.value)}
                    placeholder="Enter customer name"
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <Input
                    value={invoice.to.details}
                    onChange={(e) => handleInputChange('to', 'details', e.target.value)}
                    placeholder="customer@example.com"
                    type="email"
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <Input
                    value={invoice.customer_phone_number}
                    onChange={(e) => setInvoice(prev => ({ ...prev, customer_phone_number: e.target.value }))}
                    placeholder="+1 (555) 123-4567"
                    type="tel"
                    className="rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Invoice Information</h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Invoice Date
                    </label>
                    <Input
                      type="date"
                      value={invoice.invoiceDate}
                      onChange={(e) => handleDateChange('invoiceDate', e.target.value)}
                      className="rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Due Date
                    </label>
                    <Input
                      type="date"
                      value={invoice.dueDate}
                      onChange={(e) => handleDateChange('dueDate', e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Invoice Number
                  </label>
                  <Input
                    value={invoice.invoiceNumber}
                    onChange={(e) => setInvoice(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Currency
                  </label>
                  <select
                    value={invoice.currency}
                    onChange={(e) => setInvoice(prev => ({ ...prev, currency: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {CURRENCY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.symbol} - {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Items */}
        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Invoice Items</h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowProductBrowser(true)}
                  className="rounded-full gap-2"
                >
                  <Package size={16} />
                  Add Product
                </Button>
              </div>

              <div className="space-y-4">
                {invoice.items.map((item, index) => (
                  <div key={index} className="border border-gray-100 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-medium text-gray-700">Item {index + 1}</span>
                      {invoice.items.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(index)}
                          className="text-red-500 hover:text-red-600 p-1"
                        >
                          <Trash2 size={16} />
                        </Button>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <Input
                          value={item.description}
                          onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                          placeholder="Item description"
                          className="rounded-xl"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Qty</label>
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                            className="rounded-xl text-center"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Rate</label>
                          <Input
                            type="number"
                            value={item.rate}
                            onChange={(e) => handleItemChange(index, 'rate', e.target.value)}
                            placeholder="0.00"
                            className="rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block text-xs text-gray-500 mb-1">Amount</label>
                          <div className="bg-gray-50 rounded-xl px-3 py-2 text-sm font-medium">
                            {CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{item.amount.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                <Button
                  variant="outline"
                  onClick={addNewItem}
                  className="w-full rounded-xl gap-2"
                >
                  <Plus size={16} />
                  Add Item
                </Button>
              </div>
            </div>

            {/* Totals */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Totals</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tax</span>
                  <span className="font-medium">{CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{taxTotal.toFixed(2)}</span>
                </div>
                <div className="border-t pt-3">
                  <div className="flex justify-between">
                    <span className="text-lg font-semibold">Total</span>
                    <span className="text-lg font-bold text-blue-600">{CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Additional Details */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Information</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Invoice Title
                  </label>
                  <Input
                    value={invoice.invoice_title}
                    onChange={(e) => setInvoice(prev => ({ ...prev, invoice_title: e.target.value }))}
                    placeholder="Optional invoice title"
                    className="rounded-xl"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <Textarea
                    value={invoice.description}
                    onChange={(e) => setInvoice(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Additional description or notes"
                    className="rounded-xl"
                    rows={3}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Terms & Conditions
                  </label>
                  <Textarea
                    value={invoice.terms}
                    onChange={(e) => setInvoice(prev => ({ ...prev, terms: e.target.value }))}
                    placeholder="Payment terms and conditions"
                    className="rounded-xl"
                    rows={3}
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Options</h2>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Send email to customer</span>
                  <Button
                    variant={sendEmailToCustomer ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSendEmailToCustomer(!sendEmailToCustomer)}
                    className="rounded-full"
                  >
                    {sendEmailToCustomer ? "Yes" : "No"}
                  </Button>
                </div>

                {paymentMethods.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Payment Method
                    </label>
                    <select
                      value={invoice.payment_method}
                      onChange={(e) => setInvoice(prev => ({ ...prev, payment_method: e.target.value }))}
                      className="w-full rounded-xl border border-gray-200 px-3 py-2"
                    >
                      <option value="">Select payment method</option>
                      {paymentMethods.map((method) => (
                        <option key={method.name} value={method.name}>
                          {method.display_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Invoice Summary</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium text-gray-900 mb-2">Customer</h3>
                  <p className="text-gray-600">{invoice.to.name}</p>
                  <p className="text-gray-600">{invoice.to.details}</p>
                </div>

                <div>
                  <h3 className="font-medium text-gray-900 mb-2">Items</h3>
                  {invoice.items.map((item, index) => (
                    <div key={index} className="flex justify-between py-2 border-b border-gray-100 last:border-0">
                      <div>
                        <p className="text-sm font-medium">{item.description}</p>
                        <p className="text-xs text-gray-500">Qty: {item.quantity} × {CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{item.rate}</p>
                      </div>
                      <p className="text-sm font-medium">{CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{item.amount.toFixed(2)}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-blue-600">{CURRENCY_OPTIONS.find(c => c.value === invoice.currency)?.symbol || '$'}{total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Create Invoice Button - Final Step */}
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full rounded-full py-6 text-base font-semibold bg-black hover:bg-gray-900"
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block" />
                  Creating Invoice...
                </>
              ) : (
                'Create Invoice'
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="bg-white border-t border-gray-100 px-4 py-4 flex-shrink-0">
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="rounded-full"
          >
            <ArrowLeft size={16} />
            Back
          </Button>

          {currentStep !== 4 && (
            <Button
              onClick={() => setCurrentStep(Math.min(4, currentStep + 1))}
              className="rounded-full"
            >
              Next
              <ChevronRight size={16} />
            </Button>
          )}
        </div>
      </div>

      {/* Product Browser Modal */}
      {showProductBrowser && (
        <div className="fixed inset-0 z-50 bg-white flex flex-col">
          <div className="bg-white border-b border-gray-100 px-4 py-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowProductBrowser(false)}
                  className="rounded-full w-10 h-10 p-0"
                >
                  <ArrowLeft size={20} />
                </Button>
                <h1 className="text-xl font-bold text-gray-900">Select Product</h1>
              </div>
            </div>

            <div className="mt-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 rounded-xl"
                />
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 pb-6" style={{ WebkitOverflowScrolling: 'touch' }}>
            {productsLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => (
                  <MobileProductCard
                    key={product.id}
                    product={product}
                    currency={invoice.currency}
                    onSelect={(product) => {
                      if (product.stock_by_color_size) {
                        setSelectedProduct(product);
                        // Handle color/size selection logic here
                      } else {
                        addProductToItems(product);
                      }
                    }}
                    isSelected={selectedProduct?.id === product.id}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customer Browser Modal */}
      <CustomerBrowser
        isOpen={showCustomerBrowser}
        onSelectCustomer={(customer) => {
          setInvoice(prev => ({
            ...prev,
            to: {
              name: customer.customer_name || '',
              details: customer.email_address || customer.phone_number || ''
            },
            customer_phone_number: customer.phone_number || ''
          }));
          setShowCustomerBrowser(false);
        }}
        onClose={() => setShowCustomerBrowser(false)}
        title="Select Customer"
      />
    </motion.div>
      </>
    </AnimatePresence>
  );
}
