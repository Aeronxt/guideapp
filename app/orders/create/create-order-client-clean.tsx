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

// Modern UI Components for the new design
const ModernCard = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-white/70 backdrop-blur-xl p-6 sm:p-8 rounded-3xl shadow-lg shadow-indigo-100/50 ${className}`}>
    {children}
  </div>
);

const ModernCardHeader = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="flex flex-wrap justify-between items-center mb-8 gap-4">
    <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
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
  onValueChange, 
  required = false,
  placeholder = "Select option"
}: { 
  label: string; 
  options: { value: string; label: string }[]; 
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean; 
  placeholder?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(opt => opt.value === value) || { label: placeholder, value: "" };

  return (
    <div className={`relative ${isOpen ? 'z-10' : ''}`} ref={selectRef}>
      <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between bg-white pl-6 pr-5 py-3 border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out"
      >
        <span className="text-gray-800">{selectedOption.label}</span>
        <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'transform rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <div className="absolute z-20 w-full mt-2 bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden animate-fade-in-down">
          <ul>
            {options.map((option) => (
              <li
                key={option.value}
                onClick={() => {
                  onValueChange(option.value);
                  setIsOpen(false);
                }}
                className="px-6 py-3 hover:bg-indigo-50 cursor-pointer transition-colors text-gray-700"
              >
                {option.label}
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
  <div className="flex justify-between items-center text-gray-600">
    <p>{label}</p>
    <p className="font-semibold text-gray-800">{value}</p>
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
  onAddProduct: (product: ClothingItem) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
  loading: boolean;
  formatAmount: (amount: number) => string;
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col m-4 animate-slide-up">
        <header className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Browse Products</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </header>
        <div className="p-6 flex-grow overflow-y-auto">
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
                <div key={product.id} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-indigo-50 transition-colors duration-200">
                  {product.image_url && (
                    <img src={product.image_url} alt={product.name} className="w-16 h-16 rounded-lg object-cover" />
                  )}
                  <div className="flex-grow">
                    <p className="font-semibold text-gray-800">{product.name}</p>
                    <p className="text-sm text-gray-500">Brand: {product.brand}</p>
                    <p className="text-sm text-gray-500">Category: {product.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-indigo-600">{formatAmount(product.price || product.original_price)}</p>
                    <ModernButton variant="secondary" className="px-4 py-1.5 mt-1" onClick={() => onAddProduct(product)}>
                      Add
                    </ModernButton>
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
        <footer className="p-6 bg-gray-50/80 border-t border-gray-200 rounded-b-3xl flex justify-end gap-3">
          <ModernButton variant="outline" onClick={onClose}>Cancel</ModernButton>
        </footer>
      </div>
    </div>
  );
};

export default function CreateOrderClient() {
  return <div>Component template - complete implementation needed</div>;
}