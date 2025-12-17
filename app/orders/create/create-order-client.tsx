'use client'

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Separator } from '@/app/components/ui/separator';
import { Textarea } from '@/app/components/ui/textarea';
import { Switch } from '@/app/components/ui/switch';
import { Checkbox } from '@/app/components/ui/checkbox';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { NotificationHelpers } from '@/lib/services/notification-service';
import { Capacitor } from '@capacitor/core';
import { 
  ArrowLeft, 
  Search, 
  Trash2, 
  Plus,
  Edit,
  Copy,
  X,
  Package,
  Users,
  Truck,
  MapPin,
  PlusCircle,
  FileText,
  ShoppingBag,
  ChevronDown
} from 'lucide-react';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { updateCustomerPurchaseTracking } from '@/lib/customer-tracking';
import { MobileCreateOrder } from '@/app/components/orders/MobileCreateOrder';
import { OrderCreatedSuccessModal } from '@/app/components/orders/OrderCreatedSuccessModal';

interface ClothingItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  original_price: number;
  image_url?: string;
  sku: string;
  colors: string[];
  sizes_available: Record<string, string[]>;
  stock_by_color_size?: Record<string, Record<string, number>>;
  product_type?: 'clothes' | 'electronics' | 'other';
  product_images?: any[] | null;
  product_name?: string;
  product_category?: string;
}

interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  size?: string;
  color?: string;
  image?: string;
  availableStock?: number;
}

interface CustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

// Database constraint enums
const PAYMENT_METHODS = [
  { value: 'cash_on_delivery', label: 'Cash on Delivery' },
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'bkash', label: 'bKash' },
  { value: 'nagad', label: 'Nagad' },
  { value: 'rocket', label: 'Rocket' }
];

const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'pending_payment', label: 'Pending Payment' },
  { value: 'paid', label: 'Paid' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'completed', label: 'Completed' }
];

const PAYMENT_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'pending_payment', label: 'Pending Payment' },
  { value: 'completed', label: 'Completed' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' }
];

// Custom Modern Components
const ModernCardHeader = ({ icon: Icon, title, children }: { icon: React.ComponentType<any>; title: string; children?: React.ReactNode }) => (
  <div className="flex items-center gap-3 mb-6">
    <Icon className="w-6 h-6 text-indigo-600" />
    <h3 className="text-xl font-bold text-gray-900">{title}</h3>
    <div>{children}</div>
  </div>
);

const ModernInput = ({ 
  label, 
  name, 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  required = false, 
  icon: Icon 
}: { 
  label: string; 
  name: string; 
  type?: string; 
  placeholder?: string; 
  value: string; 
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; 
  required?: boolean; 
  icon?: React.ComponentType<any>; 
}) => (
  <div>
    <label htmlFor={name} className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
       {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"/>}
       <input
        type={type}
        id={name}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`w-full ${Icon ? 'pl-11' : 'pl-6'} pr-6 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out`}
      />
    </div>
  </div>
);

const ModernSelect = ({ 
  label, 
  options, 
  value, 
  onValueChange
}: { 
  label: string; 
  options: { value: string; label: string }[]; 
  value: string;
  onValueChange: (value: string) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedOption = options.find(option => option.value === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full pl-6 pr-11 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out text-left"
      >
        <span className="block truncate">
          {selectedOption ? selectedOption.label : 'Select an option'}
        </span>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
      </button>
      {isOpen && (
        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-2xl shadow-lg max-h-60 overflow-auto">
          <ul className="py-2">
            {options.map((option) => (
              <li key={option.value}>
                <button
                  type="button"
                onClick={() => {
                  onValueChange(option.value);
                  setIsOpen(false);
                }}
                  className="w-full px-6 py-3 text-left hover:bg-indigo-50 focus:bg-indigo-50 transition-colors"
              >
                {option.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

const ModernButton = ({ 
  children, 
  variant = "primary", 
  className = "", 
  icon: Icon,
  onClick,
  disabled = false,
  type = "button"
}: { 
  children: React.ReactNode; 
  variant?: "primary" | "secondary" | "outline"; 
  className?: string; 
  icon?: React.ComponentType<any>;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) => {
  const baseStyles = "inline-flex items-center justify-center px-6 py-3 rounded-full font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500 disabled:hover:bg-indigo-600",
    secondary: "bg-indigo-100 text-indigo-800 hover:bg-indigo-200 focus:ring-indigo-300 disabled:hover:bg-indigo-100",
    outline: "bg-white/80 border border-gray-300 text-gray-800 hover:bg-white hover:border-gray-400 focus:ring-indigo-500 disabled:hover:bg-white/80",
  };
  return (
    <button 
      type={type}
      className={`${baseStyles} ${variants[variant]} ${className}`} 
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon className="w-5 h-5 mr-2 -ml-1" />}
      {children}
    </button>
  );
};

const OrderSummaryRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <span className="text-gray-600">{label}</span>
    <span className="font-semibold text-gray-900">{value}</span>
  </div>
);

const ProductBrowserModal = ({ 
  isOpen, 
  onClose, 
  products, 
  onAddProduct, 
  searchTerm, 
  onSearchChange,
  loading,
  formatAmount
}: { 
  isOpen: boolean; 
  onClose: () => void;
  products: ClothingItem[];
  onAddProduct: (product: ClothingItem, color?: string, size?: string, quantity?: number) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  loading: boolean;
  formatAmount: (amount: number) => string;
}) => {
  const [selectedProduct, setSelectedProduct] = useState<ClothingItem | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  const resetSelection = () => {
    setSelectedProduct(null);
    setSelectedColor('');
    setSelectedSize('');
    setQuantity(1);
  };

  const handleClose = () => {
    resetSelection();
    onClose();
  };

  const getAvailableStock = (product: ClothingItem, color: string, size: string): number => {
    if (!product.stock_by_color_size || !color || !size) return 0;
    return product.stock_by_color_size[color]?.[size] || 0;
  };

  const getAvailableSizes = (product: ClothingItem, color: string): string[] => {
    if (!product.stock_by_color_size || !color) return [];
    const colorStock = product.stock_by_color_size[color] || {};
    return Object.keys(colorStock).filter(size => colorStock[size] > 0);
  };

  const handleAddToOrder = () => {
    if (!selectedProduct) return;

    // Validate stock availability
    const availableStock = getAvailableStock(selectedProduct, selectedColor, selectedSize);
    if (quantity > availableStock) {
      alert(`Only ${availableStock} units available in stock for ${selectedColor} ${selectedSize}`);
      return;
    }

    onAddProduct(selectedProduct, selectedColor, selectedSize, quantity);
    resetSelection();
    onClose();
  };

  const currentStock = selectedProduct && selectedColor && selectedSize 
    ? getAvailableStock(selectedProduct, selectedColor, selectedSize)
    : 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col m-4 animate-slide-up">
        <header className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Browse Products</h2>
          <button onClick={handleClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </header>
        
        <div className="flex flex-1 overflow-hidden">
          {/* Product List */}
          <div className="w-1/2 p-6 border-r border-gray-200 overflow-y-auto">
            <ModernInput 
              name="search_modal" 
              label=""
              placeholder="Search products by name..." 
              icon={Search}
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <div className="mt-6 space-y-4">
              {loading ? (
                <div className="text-center py-8">Loading products...</div>
              ) : products.length > 0 ? (
                products.map(product => (
                  <div 
                    key={product.id} 
                    className={`flex items-center gap-4 p-4 rounded-2xl transition-colors duration-200 cursor-pointer ${
                      selectedProduct?.id === product.id 
                        ? 'bg-indigo-100 border-2 border-indigo-300' 
                        : 'hover:bg-indigo-50 border-2 border-transparent'
                    }`}
                    onClick={() => {
                      setSelectedProduct(product);
                      setSelectedColor('');
                      setSelectedSize('');
                      setQuantity(1);
                    }}
                  >
                    {product.image_url && (
                      <img src={product.image_url} alt={product.name} className="w-16 h-16 rounded-lg object-cover" />
                    )}
                    <div className="flex-grow">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-800">{product.name}</p>
                        {product.product_type && (
                          <Badge variant="secondary" className="text-xs">
                            {product.product_type === 'clothes' ? 'Clothing' : product.product_type === 'electronics' ? 'Electronics' : 'Other'}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500">Brand: {product.brand}</p>
                      <p className="text-sm text-gray-500">Category: {product.category}</p>
                      <p className="text-sm text-gray-500">SKU: {product.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-indigo-600">{formatAmount(product.price || product.original_price)}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm">No products found</p>
                </div>
              )}
            </div>
          </div>

          {/* Product Details & Selection */}
          <div className="w-1/2 p-6 overflow-y-auto">
            {selectedProduct ? (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{selectedProduct.name}</h3>
                  <p className="text-gray-600 mb-4">Select color, size, and quantity</p>
                  
                  {selectedProduct.image_url && (
                    <img 
                      src={selectedProduct.image_url} 
                      alt={selectedProduct.name} 
                      className="w-32 h-32 rounded-lg object-cover mb-4" 
                    />
                  )}
                  
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Price:</span>
                        <span className="ml-2 text-indigo-600 font-bold">
                          {formatAmount(selectedProduct.price || selectedProduct.original_price)}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">SKU:</span>
                        <span className="ml-2 text-gray-600">{selectedProduct.sku}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Color Selection */}
                <div>
                  <label className="block text-sm font-semibold text-gray-600 mb-2">
                    Select Color <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedProduct.colors.map((color) => (
                      <button
                        key={color}
                        onClick={() => {
                          setSelectedColor(color);
                          setSelectedSize('');
                        }}
                        className={`p-3 rounded-lg border-2 transition-colors text-sm font-medium ${
                          selectedColor === color
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                            : 'border-gray-200 hover:border-gray-300 text-gray-700'
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size Selection */}
                {selectedColor && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">
                      Select Size <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {getAvailableSizes(selectedProduct, selectedColor).map((size) => {
                        const stock = getAvailableStock(selectedProduct, selectedColor, size);
                        return (
                          <button
                            key={size}
                            onClick={() => setSelectedSize(size)}
                            className={`p-3 rounded-lg border-2 transition-colors text-sm font-medium ${
                              selectedSize === size
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-gray-200 hover:border-gray-300 text-gray-700'
                            }`}
                          >
                            <div>{size}</div>
                            <div className="text-xs text-gray-500">Stock: {stock}</div>
                          </button>
                        );
                      })}
                    </div>
                    {getAvailableSizes(selectedProduct, selectedColor).length === 0 && (
                      <p className="text-sm text-red-500 mt-2">No sizes available for {selectedColor}</p>
                    )}
                  </div>
                )}

                {/* Quantity Selection */}
                {selectedColor && selectedSize && currentStock > 0 && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-600 mb-2">
                      Quantity (Available: {currentStock})
                    </label>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 font-medium"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={currentStock}
                        value={quantity}
                        onChange={(e) => setQuantity(Math.min(currentStock, Math.max(1, parseInt(e.target.value) || 1)))}
                        className="w-20 text-center py-2 border border-gray-300 rounded-lg font-medium"
                      />
                      <button
                        onClick={() => setQuantity(Math.min(currentStock, quantity + 1))}
                        className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 font-medium"
                      >
                        +
                      </button>
                    </div>
                  </div>
                )}

                {/* Add to Order Button */}
                <div className="pt-4">
                  <ModernButton
                    onClick={handleAddToOrder}
                    className="w-full"
                    disabled={!selectedColor || !selectedSize || currentStock === 0}
                  >
                    Add to Order ({formatAmount((selectedProduct.price || selectedProduct.original_price) * quantity)})
                  </ModernButton>
                  {(!selectedColor || !selectedSize) && (
                    <p className="text-sm text-gray-500 mt-2 text-center">Please select color and size</p>
                  )}
                  {selectedColor && selectedSize && currentStock === 0 && (
                    <p className="text-sm text-red-500 mt-2 text-center">Out of stock for selected variant</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Product</h3>
                <p className="text-sm">Choose a product from the list to view details and add to order</p>
              </div>
            )}
          </div>
        </div>

        <footer className="p-6 bg-gray-50/80 border-t border-gray-200 rounded-b-3xl flex justify-end gap-3">
          <ModernButton variant="outline" onClick={handleClose}>Cancel</ModernButton>
        </footer>
      </div>
    </div>
  );
};

export default function CreateOrderClient() {
  const router = useRouter();
  const { toast } = useToast();
  const { formatAmount } = useCurrency();
  const { brand } = useAuth();
  const isMobile = useIsMobile();

  // Order State
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'Bangladesh'
  });

  // Order Details
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);

  // Shipping Details
  const [includeShipping, setIncludeShipping] = useState(false);
  const [shippingProvider, setShippingProvider] = useState<'pathao' | 'steadfast'>('pathao');
  const [shippingCost, setShippingCost] = useState(0);
  const [shippingCalculated, setShippingCalculated] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedZone, setSelectedZone] = useState('');
  const [cities, setCities] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingZones, setLoadingZones] = useState(false);
  const [calculatingShipping, setCalculatingShipping] = useState(false);

  // UI State
  const [showProductBrowser, setShowProductBrowser] = useState(false);
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOrderSuccessModal, setShowOrderSuccessModal] = useState(false);
  const [createdOrderCount, setCreatedOrderCount] = useState(0);
  const [createdOrderCustomerName, setCreatedOrderCustomerName] = useState<string>('');
  const [createdOrderIds, setCreatedOrderIds] = useState<string[]>([]);

  // Product Data
  const [products, setProducts] = useState<ClothingItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      if (!brand?.id) return;
      
      try {
        setLoadingProducts(true);
        
        // Fetch from all product tables
        const [clothesResult, productsResult, otherItemsResult] = await Promise.allSettled([
          supabase
            .from('clothes')
            .select('*')
            .eq('brand_id', brand.id)
            .order('name', { ascending: true }),
          supabase
            .from('products')
            .select('*')
            .eq('brand_id', brand.id)
            .order('product_name', { ascending: true }),
          supabase
            .from('otheritems' as any)
            .select('*')
            .eq('brand_id', brand.id)
            .order('name', { ascending: true })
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
            name: item.product_name,
            brand: item.brand || '',
            category: item.product_category || item.electronics_type || ''
          })));
        }
        
        // Add other items
        if (otherItemsResult.status === 'fulfilled' && otherItemsResult.value.data) {
          allProducts.push(...otherItemsResult.value.data.map((item: any) => ({ 
            ...item, 
            product_type: 'other',
            brand: item.brand || '',
            category: item.category || ''
          })));
        }

        setProducts(allProducts);
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoadingProducts(false);
      }
    };

    fetchProducts();
  }, [brand?.id]);

  // Calculations
  const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = subtotal * (discount / 100);
  const total = subtotal - discountAmount + (includeShipping ? shippingCost : 0);

  // Filter products based on search
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    product.brand.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
    product.category.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  // Product management
  const addProductToOrder = (product: ClothingItem, color?: string, size?: string, quantity = 1) => {
    const existingItemIndex = orderItems.findIndex(item => 
      item.id === product.id && item.color === color && item.size === size
    );

    if (existingItemIndex >= 0) {
      // Update existing item quantity
      const updatedItems = [...orderItems];
      updatedItems[existingItemIndex].quantity += quantity;
      setOrderItems(updatedItems);
    } else {
      // Add new item
      const newItem: OrderItem = {
        id: product.id,
        name: product.name,
        price: product.price || product.original_price,
        quantity,
        color,
        size,
        image: product.image_url,
        availableStock: product.stock_by_color_size?.[color || '']?.[size || ''] || 0
      };
      setOrderItems([...orderItems, newItem]);
    }
    
    toast({
      title: "Product Added",
      description: `${product.name} has been added to the order.`,
    });
  };

  const removeOrderItem = (index: number) => {
    const updatedItems = orderItems.filter((_, i) => i !== index);
    setOrderItems(updatedItems);
    toast({
      title: "Item Removed",
      description: "Item has been removed from the order.",
    });
  };

  const updateItemQuantity = async (index: number, quantity: number) => {
    if (quantity <= 0) {
      removeOrderItem(index);
      return;
    }

    const updatedItems = [...orderItems];
    const item = updatedItems[index];
    
    // Validate against current stock if color and size are available
    if (item.color && item.size && brand?.id) {
      try {
        const { data: currentItem } = await supabase
          .from('clothes')
          .select('stock_by_color_size')
          .eq('id', item.id)
          .single();

        if (currentItem?.stock_by_color_size) {
          const currentStock = currentItem.stock_by_color_size as Record<string, Record<string, number>>;
          const availableStock = currentStock[item.color]?.[item.size] || 0;
          
          if (quantity > availableStock) {
            toast({
              title: "Insufficient Stock",
              description: `Only ${availableStock} units available for ${item.name} (${item.color}, ${item.size})`,
              variant: "destructive"
            });
            return;
          }
          
          // Update available stock info
          updatedItems[index].availableStock = availableStock;
        }
      } catch (error) {
        console.error('Error checking stock:', error);
      }
    }
    
    updatedItems[index].quantity = quantity;
    setOrderItems(updatedItems);
  };

  // Customer management
  const handleCustomerSelect = (customer: any) => {
    setCustomerInfo({
      name: customer.customer_name || '',
      email: customer.email_address || '',
      phone: customer.phone_number || '',
      address: customer.billing_address || customer.delivery_address || '',
      city: '',
      state: '',
      zipCode: '',
      country: 'Bangladesh'
    });
    setShowCustomerBrowser(false);
    toast({
      title: "Customer Selected",
      description: `${customer.customer_name} has been selected for this order.`,
    });
  };

  // Shipping management
  const fetchCities = async () => {
    if (!brand?.id || shippingProvider !== 'pathao') return;
    
    try {
      setLoadingCities(true);
      const response = await fetch('/api/shipping/pathao/cities', {
        method: 'GET',
        headers: {
          'x-brand-id': brand.id
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch cities');
      }

      const result = await response.json();
      if (result.success && result.cities) {
        setCities(result.cities);
      } else {
        throw new Error(result.error || 'Failed to fetch cities');
      }
    } catch (error) {
      console.error('Error fetching cities:', error);
      toast({
        title: "Error",
        description: "Failed to fetch cities. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingCities(false);
    }
  };

  const fetchZones = async (cityId: string) => {
    if (!brand?.id || shippingProvider !== 'pathao') return;
    
    try {
      setLoadingZones(true);
      const response = await fetch(`/api/shipping/pathao/zones?city_id=${cityId}`, {
        method: 'GET',
        headers: {
          'x-brand-id': brand.id
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch zones');
      }

      const result = await response.json();
      if (result.success && result.zones) {
        setZones(result.zones);
      } else {
        throw new Error(result.error || 'Failed to fetch zones');
      }
    } catch (error) {
      console.error('Error fetching zones:', error);
      toast({
        title: "Error",
        description: "Failed to fetch zones. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingZones(false);
    }
  };

  const calculateShippingCost = async () => {
    if (!selectedCity || !selectedZone || orderItems.length === 0 || !brand?.id) {
      toast({
        title: "Missing Information",
        description: "Please select city, zone and add products to calculate shipping cost.",
        variant: "destructive"
      });
      return;
    }

    try {
      setCalculatingShipping(true);
      
      if (shippingProvider === 'pathao') {
        const totalWeight = orderItems.reduce((sum, item) => sum + (item.quantity * 0.5), 0); // Assuming 0.5kg per item
        
        const response = await fetch('/api/shipping/pathao/price', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-brand-id': brand.id
          },
          body: JSON.stringify({
            recipient_city: selectedCity,
            recipient_zone: selectedZone,
            delivery_type: 48, // Normal delivery
            item_weight: Math.max(totalWeight, 0.5), // Minimum 0.5kg
            item_type: 2, // Parcel
            brand_id: brand.id
          })
        });

        if (!response.ok) {
          throw new Error('Failed to calculate shipping cost');
        }

        const result = await response.json();
        if (result.success && result.final_price) {
          setShippingCost(result.final_price);
          setShippingCalculated(true);
          toast({
            title: "Shipping Cost Calculated",
            description: `Pathao delivery charge: ${formatAmount(result.final_price)}`,
          });
        } else {
          throw new Error(result.error || 'Failed to calculate shipping cost');
        }
      }
    } catch (error) {
      console.error('Error calculating shipping cost:', error);
      toast({
        title: "Calculation Failed",
        description: "Failed to calculate shipping cost. Please try again.",
        variant: "destructive"
      });
    } finally {
      setCalculatingShipping(false);
    }
  };

  // Fetch cities when shipping is enabled and provider is selected
  useEffect(() => {
    if (includeShipping && shippingProvider === 'pathao') {
      fetchCities();
    }
  }, [includeShipping, shippingProvider, brand?.id]);

  // Fetch zones when city is selected
  useEffect(() => {
    if (selectedCity && shippingProvider === 'pathao') {
      fetchZones(selectedCity);
      setSelectedZone(''); // Reset zone selection
      setShippingCalculated(false);
      setShippingCost(0);
    }
  }, [selectedCity, shippingProvider, brand?.id]);

  // Reset shipping calculation when zone changes
  useEffect(() => {
    if (selectedZone) {
      setShippingCalculated(false);
      setShippingCost(0);
    }
  }, [selectedZone]);

  // Order submission
  const handleSubmitOrder = async () => {
    if (orderItems.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one product to the order.",
        variant: "destructive"
      });
      return;
    }

    if (!customerInfo.name || !customerInfo.email || !customerInfo.phone || !customerInfo.address) {
      toast({
        title: "Error",
        description: "Please fill in all required customer information.",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);

      // Validate that all items have color and size selected
      for (const item of orderItems) {
        if (!item.color || !item.size) {
          throw new Error(`Please select color and size for ${item.name} before creating the order.`);
        }
      }

      // Validate stock availability and get product details before creating orders
      const itemDetails = new Map();
      for (const item of orderItems) {
        // Get current stock data and product details for validation
        const { data: currentItem, error: fetchError } = await supabase
          .from('clothes')
          .select('category, sku, stock_by_color_size')
          .eq('id', item.id)
          .single();

        if (fetchError) {
          throw new Error(`Failed to fetch product details for ${item.name}: ${fetchError.message}`);
        }

        if (currentItem?.stock_by_color_size) {
          const currentStock = currentItem.stock_by_color_size as Record<string, Record<string, number>>;
          const availableStock = currentStock[item.color!]?.[item.size!] || 0;
          
          if (availableStock < item.quantity) {
            throw new Error(
              `Not enough stock for item ${item.name} (Color: ${item.color}, Size: ${item.size}). Available: ${availableStock}, Requested: ${item.quantity}`
            );
          }

          // Store item details for order creation
          itemDetails.set(item.id, {
            category: currentItem.category,
            sku: currentItem.sku
          });
        } else {
          throw new Error(`No stock information available for ${item.name}`);
        }
      }

      // Create order for each product (current database structure expects one product per order)
      const orderPromises = orderItems.map(async (item) => {
        const itemTotal = item.price * item.quantity;
        const itemDiscount = itemTotal * (discount / 100);
        const itemShipping = includeShipping ? (shippingCost * itemTotal / subtotal) : 0; // Proportional shipping
        
        const productDetails = itemDetails.get(item.id);
        
        const orderData = {
          product_name: item.name,
          category: productDetails?.category || 'Clothing',
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          phone_number: customerInfo.phone,
          address: customerInfo.address,
          quantity: item.quantity,
          amount: itemTotal - itemDiscount + itemShipping,
          original_amount: itemTotal,
          discount_amount: itemDiscount,
          payment_method: paymentMethod,
          order_status: orderStatus,
          payment_status: paymentStatus,
          product_sku: productDetails?.sku || `SKU-${item.id}`,
          size: item.size || null,
          color: item.color || null,
          notes: orderNotes || null,
          coupon_code: couponCode || null,
          brand_id: brand?.id
        };

        const { data, error } = await supabase
          .from('orders')
          .insert([orderData])
          .select()
          .single();

        if (error) {
          throw error;
        }

        return data;
      });

      const orders = await Promise.all(orderPromises);

      // Reduce stock quantities for each ordered item
      const stockUpdatePromises = orderItems.map(async (item) => {
        try {
          // Get current stock data for the item (fresh read to avoid race conditions)
          const { data: currentItem, error: fetchError } = await supabase
            .from('clothes')
            .select('stock_by_color_size, custom_variations')
            .eq('id', item.id)
            .single();

          if (fetchError) {
            console.error(`Error fetching stock for ${item.name}:`, fetchError);
            return;
          }

          // Check if item uses custom variations
          const customVariations = currentItem?.custom_variations as any[];
          
          if (customVariations && Array.isArray(customVariations) && customVariations.length > 0) {
            // Handle custom variations stock deduction
            const updatedVariations = customVariations.map(variation => {
              // Match variation by comparing attributes
              const isMatch = 
                (variation.variation_value === item.size || variation.variation_value === item.color) ||
                (variation.secondary_value === item.color || variation.secondary_value === item.size);
              
              if (isMatch) {
                const newQuantity = Math.max(0, (variation.quantity || 0) - item.quantity);
                console.log(`✅ Custom variation stock updated for ${item.name} (${variation.variation_type}: ${variation.variation_value}, ${variation.secondary_type}: ${variation.secondary_value}): ${variation.quantity} → ${newQuantity}`);
                return { ...variation, quantity: newQuantity };
              }
              return variation;
            });

            // Update custom variations in the database
            const { error: updateError } = await supabase
              .from('clothes')
              .update({ 
                custom_variations: updatedVariations,
                updated_at: new Date().toISOString()
              })
              .eq('id', item.id);

            if (updateError) {
              console.error(`Error updating custom variation stock for ${item.name}:`, updateError);
              throw updateError;
            }
          } else if (currentItem?.stock_by_color_size) {
            // Handle traditional stock_by_color_size deduction
            const currentStock = currentItem.stock_by_color_size as Record<string, Record<string, number>>;
            const colorStock = currentStock[item.color!] || {};
            const currentQuantity = colorStock[item.size!] || 0;
            const newQuantity = Math.max(0, currentQuantity - item.quantity);

            // Update stock_by_color_size with new quantity
            const updatedStock = {
              ...currentStock,
              [item.color!]: {
                ...colorStock,
                [item.size!]: newQuantity
              }
            };

            // Update the stock in the database
            const { error: updateError } = await supabase
              .from('clothes')
              .update({ 
                stock_by_color_size: updatedStock,
                updated_at: new Date().toISOString()
              })
              .eq('id', item.id);

            if (updateError) {
              console.error(`Error updating stock for ${item.name}:`, updateError);
              throw updateError;
            } else {
              console.log(`✅ Stock updated for ${item.name} (${item.color}, ${item.size}): ${currentQuantity} → ${newQuantity}`);
            }
          }
        } catch (error) {
          console.error(`Failed to update stock for ${item.name}:`, error);
          throw error;
        }
      });

      // Wait for all stock updates to complete
      try {
        await Promise.all(stockUpdatePromises);
        console.log('✅ All stock quantities updated successfully');
      } catch (error) {
        console.error('❌ Error updating stock quantities:', error);
        // Still continue with the order creation as orders are already created
        toast({
          title: "Warning",
          description: "Orders created successfully, but there was an issue updating stock levels. Please check inventory manually.",
          variant: "destructive"
        });
      }

      // Update customer purchase tracking if customer exists
      if (customerInfo.email) {
        try {
          await updateCustomerPurchaseTracking({
            customer_name: customerInfo.name,
            customer_email: customerInfo.email,
            phone_number: customerInfo.phone,
            amount: total,
            payment_status: paymentStatus,
            brand_id: brand?.id || '',
            address: customerInfo.address
          });
        } catch (error) {
          console.error('Error updating customer tracking:', error);
        }
      }

      toast({
        title: "Orders Created Successfully",
        description: `${orders.length} order(s) have been created successfully.`,
      });

      // Send local notification
      if (Capacitor.isNativePlatform()) {
        await NotificationHelpers.sendNow(
          '✅ Order Created Successfully!',
          `${orders.length} order${orders.length > 1 ? 's' : ''} for ${customerInfo.name} has been created!`
        );
      }

      // Store customer name and order IDs before resetting form (for success modal)
      const customerNameForModal = customerInfo.name;
      const orderIds = orders.map(order => order.id).filter(Boolean) as string[];

      // Show success modal
      setCreatedOrderCount(orders.length);
      setCreatedOrderCustomerName(customerNameForModal);
      setCreatedOrderIds(orderIds);
      setShowOrderSuccessModal(true);

      // Reset form
      setOrderItems([]);
      setCustomerInfo({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'Bangladesh'
      });
      setOrderNotes('');
      setCouponCode('');
      setDiscount(0);

      // Navigate to orders page after modal closes (handled by modal's onClose)
      
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: "Error",
        description: "Failed to create order. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Shipping Integration
  const handleCreateShipping = async (provider: 'steadfast' | 'pathao') => {
    if (orderItems.length === 0) {
      toast({
        title: "Error",
        description: "Please add products to create shipping.",
        variant: "destructive"
      });
      return;
    }

    // For Pathao, ensure shipping cost is calculated
    if (provider === 'pathao') {
      if (!selectedCity || !selectedZone) {
        toast({
          title: "Missing Information",
          description: "Please select city and zone for Pathao shipping.",
          variant: "destructive"
        });
        return;
      }
      
      if (!shippingCalculated || shippingCost === 0) {
        toast({
          title: "Shipping Cost Required",
          description: "Please calculate shipping cost before creating order with Pathao.",
          variant: "destructive"
        });
        return;
      }
    }

    try {
      setLoading(true);

      // First create the orders with shipping costs
      await handleSubmitOrder();

      // Then create shipping orders
      if (provider === 'steadfast') {
        const shippingData = {
          invoice: `INV-${Date.now()}`,
          recipient_name: customerInfo.name,
          recipient_phone: customerInfo.phone,
          recipient_email: customerInfo.email,
          recipient_address: customerInfo.address,
          cod_amount: total,
          note: orderNotes,
          item_description: orderItems.map(item => `${item.name} x${item.quantity}`).join(', '),
          total_lot: orderItems.reduce((sum, item) => sum + item.quantity, 0),
          brand_id: brand?.id
        };

        const response = await fetch('/api/shipping/steadfast/create-order', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-brand-id': brand?.id || ''
          },
          body: JSON.stringify(shippingData)
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to create Steadfast shipping');
        }

        toast({
          title: "Steadfast Shipping Created",
          description: "Shipping order has been created successfully with Steadfast.",
        });
        
      } else if (provider === 'pathao') {
        const shippingData = {
          store_id: 0,
          merchant_order_id: `ORD-${Date.now()}`,
          recipient_name: customerInfo.name,
          recipient_phone: customerInfo.phone,
          recipient_address: customerInfo.address,
          recipient_city: customerInfo.city || 'Dhaka',
          recipient_zone: 1,
          delivery_type: 48,
          item_type: 2,
          special_instruction: orderNotes,
          item_quantity: orderItems.reduce((sum, item) => sum + item.quantity, 0),
          item_weight: 0.5,
          amount_to_collect: total,
          item_description: orderItems.map(item => `${item.name} x${item.quantity}`).join(', '),
          brand_id: brand?.id
        };

        const response = await fetch('/api/shipping/create', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-brand-id': brand?.id || ''
          },
          body: JSON.stringify({
            ...shippingData,
            provider: 'pathao'
          })
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to create Pathao shipping');
        }

        toast({
          title: "Pathao Shipping Created",
          description: "Shipping order has been created successfully with Pathao.",
        });
      }

    } catch (error) {
      console.error('Error creating shipping:', error);
      toast({
        title: "Shipping Error",
        description: error instanceof Error ? error.message : "Failed to create shipping order.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Render mobile-optimized UI on mobile devices
  if (isMobile) {
    return (
      <MobileCreateOrder
        initialItems={orderItems}
        initialCustomer={customerInfo}
        onSubmit={handleSubmitOrder}
      />
    );
  }

  return (
    <AdminLayout>
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => router.back()}
                  className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-gray-600" />
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Create New Order</h1>
                  <p className="text-sm text-gray-500">Add products and customer details to create an order</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ModernButton
                  variant="outline"
                  onClick={() => setShowProductBrowser(true)}
                  icon={Package}
                >
                  Browse Products
                </ModernButton>
                <ModernButton
                  variant="outline"
                  onClick={() => setShowCustomerBrowser(true)}
                  icon={Users}
                >
                  Browse Customers
                </ModernButton>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column - Customer & Order Details */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Customer Information */}
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={Users} title="Customer Information" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ModernInput
                    label="Customer Name"
                    name="customer_name"
                    placeholder="Enter customer name"
                    value={customerInfo.name}
                    onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                    required
                  />
                  <ModernInput
                    label="Email Address"
                    name="customer_email"
                    type="email"
                    placeholder="customer@example.com"
                    value={customerInfo.email}
                    onChange={(e) => setCustomerInfo({...customerInfo, email: e.target.value})}
                    required
                  />
                  <ModernInput
                    label="Phone Number"
                    name="customer_phone"
                    placeholder="01XXXXXXXXX"
                    value={customerInfo.phone}
                    onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                    required
                  />
                  <ModernInput
                    label="City"
                    name="customer_city"
                    placeholder="Enter city"
                    value={customerInfo.city}
                    onChange={(e) => setCustomerInfo({...customerInfo, city: e.target.value})}
                  />
                </div>
                <div className="mt-4">
                  <ModernInput
                    label="Full Address"
                    name="customer_address"
                    placeholder="Enter complete address"
                    value={customerInfo.address}
                    onChange={(e) => setCustomerInfo({...customerInfo, address: e.target.value})}
                    required
                  />
                </div>
              </div>

              {/* Order Items */}
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={ShoppingBag} title="Order Items" />
                
                {orderItems.length === 0 ? (
                  <div className="text-center py-12">
                    <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No items added yet</h3>
                    <p className="text-gray-500 mb-6">Browse products to add items to this order</p>
                    <ModernButton
                      onClick={() => setShowProductBrowser(true)}
                      icon={Plus}
                    >
                      Add Products
                    </ModernButton>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orderItems.map((item, index) => (
                      <div key={`${item.id}-${item.color}-${item.size}`} className="flex items-center gap-4 p-4 border border-gray-200 rounded-2xl hover:border-gray-300 transition-colors">
                        {item.image && (
                          <img src={item.image} alt={item.name} className="w-16 h-16 rounded-lg object-cover" />
                        )}
                        <div className="flex-grow">
                          <h3 className="font-semibold text-gray-900">{item.name}</h3>
                          <div className="flex items-center gap-4 text-sm text-gray-500 mt-1">
                            <span>Price: {formatAmount(item.price)}</span>
                            {item.color && <span>Color: {item.color}</span>}
                            {item.size && <span>Size: {item.size}</span>}
                            {item.availableStock !== undefined && (
                              <span className={`${item.availableStock < item.quantity ? 'text-red-500' : 'text-green-600'}`}>
                                Stock: {item.availableStock}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateItemQuantity(index, item.quantity - 1)}
                            className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <button
                            onClick={() => updateItemQuantity(index, item.quantity + 1)}
                            className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50"
                          >
                            +
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">{formatAmount(item.price * item.quantity)}</p>
                          <button
                            onClick={() => removeOrderItem(index)}
                            className="text-red-500 hover:text-red-700 transition-colors mt-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order Details */}
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={FileText} title="Order Details" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ModernSelect
                    label="Payment Method"
                    options={PAYMENT_METHODS}
                    value={paymentMethod}
                    onValueChange={setPaymentMethod}
                  />
                  <ModernSelect
                    label="Order Status"
                    options={ORDER_STATUSES}
                    value={orderStatus}
                    onValueChange={setOrderStatus}
                  />
                  <ModernSelect
                    label="Payment Status"
                    options={PAYMENT_STATUSES}
                    value={paymentStatus}
                    onValueChange={setPaymentStatus}
                  />
                  <ModernInput
                    label="Coupon Code"
                    name="coupon_code"
                    placeholder="Enter coupon code"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                  />
                </div>
                <div className="mt-4">
                  <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                    Order Notes
                  </label>
                  <Textarea
                    placeholder="Add any special instructions or notes for this order"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                    rows={3}
                  />
                </div>
              </div>

              {/* Shipping Details */}
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={Truck} title="Shipping Details" />
                
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={includeShipping}
                      onCheckedChange={setIncludeShipping}
                    />
                    <Label className="text-sm font-medium">Include shipping in order</Label>
                  </div>

                  {includeShipping && (
                    <div className="space-y-4 mt-4">
                      <ModernSelect
                        label="Shipping Provider"
                        options={[
                          { value: 'pathao', label: 'Pathao Courier' },
                          { value: 'steadfast', label: 'Steadfast Courier' }
                        ]}
                        value={shippingProvider}
                        onValueChange={(value) => setShippingProvider(value as 'pathao' | 'steadfast')}
                      />

                      {shippingProvider === 'pathao' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <ModernSelect
                              label="City"
                              options={cities.map(city => ({ 
                                value: city.city_id.toString(), 
                                label: city.city_name 
                              }))}
                              value={selectedCity}
                              onValueChange={setSelectedCity}
                            />
                            {loadingCities && (
                              <p className="text-sm text-gray-500 mt-1">Loading cities...</p>
                            )}
                          </div>

                          <div>
                            <ModernSelect
                              label="Zone"
                              options={zones.map(zone => ({ 
                                value: zone.zone_id.toString(), 
                                label: zone.zone_name 
                              }))}
                              value={selectedZone}
                              onValueChange={setSelectedZone}
                            />
                            {loadingZones && (
                              <p className="text-sm text-gray-500 mt-1">Loading zones...</p>
                            )}
                          </div>
                        </div>
                      )}

                      {shippingProvider === 'pathao' && selectedCity && selectedZone && (
                        <div className="mt-4">
                          <ModernButton
                            onClick={calculateShippingCost}
                            disabled={calculatingShipping || orderItems.length === 0}
                            variant="outline"
                            className="w-full"
                          >
                            {calculatingShipping ? 'Calculating...' : 'Calculate Shipping Cost'}
                          </ModernButton>
                          
                          {shippingCalculated && shippingCost > 0 && (
                            <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-2xl">
                              <p className="text-sm text-green-800">
                                <span className="font-medium">Shipping Cost: </span>
                                {formatAmount(shippingCost)}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column - Order Summary & Actions */}
            <div className="space-y-6">
              
              {/* Order Summary */}
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6 sticky top-24">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h3>
                
                <div className="space-y-3">
                  <OrderSummaryRow label="Subtotal" value={formatAmount(subtotal)} />
                  {discount > 0 && (
                    <OrderSummaryRow 
                      label={`Discount (${discount}%)`} 
                      value={`-${formatAmount(discountAmount)}`} 
                    />
                  )}
                  {includeShipping && shippingCost > 0 && (
                    <OrderSummaryRow 
                      label={`Shipping (${shippingProvider})`} 
                      value={formatAmount(shippingCost)} 
                    />
                  )}
                  <Separator />
                  <OrderSummaryRow label="Total" value={formatAmount(total)} />
                </div>

                <div className="mt-6 space-y-3">
                  <ModernButton
                    onClick={handleSubmitOrder}
                    className="w-full"
                    disabled={loading || orderItems.length === 0}
                    icon={Plus}
                  >
                    {loading ? 'Creating Order...' : 'Create Order'}
                  </ModernButton>

                  <div className="text-center">
                    <p className="text-sm text-gray-500 mb-3">Create with shipping</p>
                    <div className="space-y-2">
                      <ModernButton
                        onClick={() => {
                          setIncludeShipping(true);
                          setShippingProvider('steadfast');
                          handleCreateShipping('steadfast');
                        }}
                        variant="outline"
                        className="w-full"
                        disabled={loading || orderItems.length === 0}
                        icon={Truck}
                      >
                        Create with Steadfast
                      </ModernButton>
                      <ModernButton
                        onClick={() => {
                          setIncludeShipping(true);
                          setShippingProvider('pathao');
                          handleCreateShipping('pathao');
                        }}
                        variant="outline"
                        className="w-full"
                        disabled={loading || orderItems.length === 0 || (shippingProvider === 'pathao' && (!shippingCalculated || shippingCost === 0))}
                        icon={Truck}
                      >
                        Create with Pathao {shippingProvider === 'pathao' && (!shippingCalculated || shippingCost === 0) ? '(Calculate shipping first)' : ''}
                      </ModernButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Browser Modal */}
        <ProductBrowserModal
          isOpen={showProductBrowser}
          onClose={() => setShowProductBrowser(false)}
          products={filteredProducts}
          onAddProduct={addProductToOrder}
          searchTerm={productSearchTerm}
          onSearchChange={setProductSearchTerm}
          loading={loadingProducts}
          formatAmount={formatAmount}
        />

        {/* Customer Browser Modal */}
        <CustomerBrowser
          isOpen={showCustomerBrowser}
          onClose={() => setShowCustomerBrowser(false)}
          onSelectCustomer={handleCustomerSelect}
          title="Select Customer for Order"
        />

        {/* Order Created Success Modal */}
        <OrderCreatedSuccessModal
          isOpen={showOrderSuccessModal}
          orderCount={createdOrderCount}
          customerName={createdOrderCustomerName || undefined}
          onClose={() => {
            setShowOrderSuccessModal(false);
            setCreatedOrderCustomerName('');
            setCreatedOrderIds([]);
            router.push('/orders');
          }}
        />
      </div>
    </AdminLayout>
  );
}