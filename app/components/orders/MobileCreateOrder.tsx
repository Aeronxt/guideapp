'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Check,
  ChevronRight,
  X,
  Plus,
  Minus,
  Search,
  Package,
  Users,
  FileText,
  Truck,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  Home,
  ShoppingBag,
  DollarSign,
  Tag,
  MessageSquare,
  Banknote
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from "@/hooks/use-toast";
import { useCurrency } from '@/contexts/CurrencyContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { updateCustomerPurchaseTracking } from '@/lib/customer-tracking';

interface ClothingItem {
  id: string;
  name: string;
  brand: string;
  category: string;
  price: number | null;
  original_price: number | null;
  image_url?: string | null;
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

const PAYMENT_METHODS = [
  { 
    value: 'cash_on_delivery', 
    label: 'Cash', 
    icon: Banknote,
    useIcon: true
  },
  { 
    value: 'credit_card', 
    label: 'Credit Card', 
    icon: CreditCard,
    useIcon: true
  },
  { 
    value: 'bkash', 
    label: 'bKash', 
    imageUrl: 'https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//BKash_Logo_icon-700x662%20(1).png',
    useIcon: false
  },
  { 
    value: 'nagad', 
    label: 'Nagad', 
    imageUrl: 'https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//nagad.png',
    useIcon: false
  },
  { 
    value: 'rocket', 
    label: 'Rocket', 
    icon: Phone,
    useIcon: true
  }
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

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0
  }),
  center: {
    x: 0,
    opacity: 1
  },
  exit: (direction: number) => ({
    x: direction < 0 ? '100%' : '-100%',
    opacity: 0
  })
};

interface MobileCreateOrderProps {
  initialItems?: OrderItem[];
  initialCustomer?: CustomerInfo;
  onSubmit?: (data: any) => void;
  onClose?: () => void;
}

export const MobileCreateOrder: React.FC<MobileCreateOrderProps> = ({
  initialItems = [],
  initialCustomer,
  onSubmit,
  onClose
}) => {
  const router = useRouter();
  const { toast } = useToast();
  const { formatAmount } = useCurrency();
  const { brand } = useAuth();
  const { triggerSuccess } = useHapticFeedback();

  // Step management
  const [currentStep, setCurrentStep] = useState(0);
  const [direction, setDirection] = useState(0);

  // Order state
  const [orderItems, setOrderItems] = useState<OrderItem[]>(initialItems);
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo>(initialCustomer || {
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'Bangladesh'
  });
  
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [orderNotes, setOrderNotes] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [includeShipping, setIncludeShipping] = useState(false);
  const [shippingCost, setShippingCost] = useState(0);

  // Product browser state
  const [showProductBrowser, setShowProductBrowser] = useState(false);
  const [products, setProducts] = useState<ClothingItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
  const [loading, setLoading] = useState(false);

  // Calculate totals
  const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const total = subtotal - discount + shippingCost;

  const steps = [
    { id: 'items', label: 'Products', icon: ShoppingBag },
    { id: 'customer', label: 'Customer', icon: Users },
    { id: 'details', label: 'Details', icon: FileText },
    { id: 'review', label: 'Review', icon: Check }
  ];

  useEffect(() => {
    if (brand?.id) {
      fetchProducts();
    }
  }, [brand]);

  const fetchProducts = async () => {
    if (!brand?.id) return;
    
    try {
      // Fetch products from clothes, products (electronics), and otheritems tables
      const [clothesResult, productsResult, otherItemsResult] = await Promise.all([
        supabase
          .from('clothes')
          .select('*')
          .eq('brand_id', brand.id),
        supabase
          .from('products')
          .select('*')
          .eq('brand_id', brand.id),
        supabase
          .from('otheritems' as any)
          .select('*')
          .eq('brand_id', brand.id)
      ]);

      const clothesError = clothesResult.error;
      const productsError = productsResult.error;
      const otherItemsError = otherItemsResult.error;

      if (clothesError) throw clothesError;
      if (productsError) throw productsError;
      if (otherItemsError) throw otherItemsError;

      // Format clothes products
      const clothesProducts = (clothesResult.data || []).map((item: any) => ({
        ...item,
        product_type: 'clothes' as const
      }));

      // Format electronics products - map product fields to match clothing structure
      const electronicsProductsRaw = (productsResult.data || []);
      // Fetch min variant prices for electronics
      let minPriceMap: Record<string, number> = {};
      if (electronicsProductsRaw.length > 0) {
        const ids = electronicsProductsRaw.map((p: any) => p.id);
        const { data: variants } = await supabase
          .from('product_variants' as any)
          .select('product_id, price')
          .in('product_id', ids);
        if (variants) {
          (variants as any[]).forEach(v => {
            const pid = v.product_id;
            const price = Number(v.price) || 0;
            if (minPriceMap[pid] === undefined) minPriceMap[pid] = price;
            else minPriceMap[pid] = Math.min(minPriceMap[pid], price);
          });
        }
      }

      const electronicsProducts = electronicsProductsRaw.map((item: any) => {
        // Get first image from product_images if available
        const productImages = item.product_images as any[] | null;
        const firstImage = productImages && productImages.length > 0 
          ? (typeof productImages[0] === 'string' ? productImages[0] : productImages[0]?.url || productImages[0]?.image_url)
          : null;

        return {
          ...item,
          name: item.product_name || item.name || 'Unnamed Product',
          price: (minPriceMap[item.id] !== undefined ? minPriceMap[item.id] : (item.selling_price || item.base_price || null)),
          original_price: item.base_price || null,
          image_url: firstImage,
          colors: [], // Electronics might not have colors in the same way
          sizes_available: {}, // Electronics use variants instead
          product_type: 'electronics' as const,
          product_images: productImages,
          product_category: item.product_category
        };
      });

      // Format other items - map fields to match clothing structure
      const otherItemsProducts = (otherItemsResult.data || []).map((item: any) => {
        // Get first image from images array if available
        const images = item.images as string[] | null;
        const firstImage = images && images.length > 0 ? images[0] : null;

        return {
          ...item,
          name: item.name || 'Unnamed Item',
          price: item.selling_price || item.base_price || null,
          original_price: item.base_price || null,
          image_url: firstImage,
          brand: item.brand || '',
          category: item.category || '',
          colors: [], // Other items don't have color variants
          sizes_available: {}, // Other items don't have size variants
          product_type: 'other' as const
        };
      });

      // Combine all types of products
      setProducts([...clothesProducts, ...electronicsProducts, ...otherItemsProducts] as ClothingItem[]);
    } catch (error) {
      console.error('Error fetching products:', error);
    }
  };

  const handleAddProduct = (product: ClothingItem, color?: string, size?: string, quantity: number = 1) => {
    const existingItem = orderItems.find(
      item => item.id === product.id && item.color === color && item.size === size
    );

    if (existingItem) {
      setOrderItems(orderItems.map(item =>
        item.id === product.id && item.color === color && item.size === size
          ? { ...item, quantity: item.quantity + quantity }
          : item
      ));
    } else {
      setOrderItems([...orderItems, {
        id: product.id,
        name: product.name,
        price: product.price || 0,
        quantity,
        size,
        color,
        image: product.image_url || undefined
      }]);
    }
    
    toast({
      title: "Product Added",
      description: `${product.name} added to order`
    });
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const handleQuantityChange = (index: number, change: number) => {
    setOrderItems(orderItems.map((item, i) => 
      i === index ? { ...item, quantity: Math.max(1, item.quantity + change) } : item
    ));
  };

  const handleCustomerSelect = (customer: any) => {
    setCustomerInfo({
      name: customer.customer_name || '',
      email: customer.email_address || '',
      phone: customer.phone_number || '',
      address: customer.billing_address || customer.delivery_address || '',
      city: customer.city || '',
      state: customer.state || '',
      zipCode: customer.zip_code || '',
      country: customer.country || 'Bangladesh'
    });
    setShowCustomerBrowser(false);
    toast({
      title: "Customer Selected",
      description: `${customer.customer_name || 'Customer'} details loaded`
    });
  };

  const handleSubmit = async () => {
    if (orderItems.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one product",
        variant: "destructive"
      });
      return;
    }

    if (!customerInfo.name || !customerInfo.phone) {
      toast({
        title: "Error",
        description: "Please fill in customer details",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      // Create order for each product (database expects one product per order)
      const orderPromises = orderItems.map(async (item) => {
        const itemTotal = item.price * item.quantity;
        const itemDiscount = itemTotal * (discount / subtotal);
        const itemShipping = includeShipping ? (shippingCost * itemTotal / subtotal) : 0;
        
        const orderData = {
          product_name: item.name,
          category: 'Product',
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
          product_sku: `SKU-${item.id}`,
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

        if (error) throw error;
        return data;
      });

      const orders = await Promise.all(orderPromises);

      // Reduce stock quantities for each ordered item
      const stockUpdatePromises = orderItems.map(async (item) => {
        try {
          // Get current stock data for the item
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
                console.log(`✅ Custom variation stock updated for ${item.name}`);
                return { ...variation, quantity: newQuantity };
              }
              return variation;
            });

            const { error: updateError } = await supabase
              .from('clothes')
              .update({ 
                custom_variations: updatedVariations,
                updated_at: new Date().toISOString()
              })
              .eq('id', item.id);

            if (updateError) {
              console.error(`Error updating custom variation stock for ${item.name}:`, updateError);
            }
          } else if (currentItem?.stock_by_color_size) {
            // Handle traditional stock_by_color_size deduction
            const currentStock = currentItem.stock_by_color_size as Record<string, Record<string, number>>;
            const colorStock = currentStock[item.color!] || {};
            const currentQuantity = colorStock[item.size!] || 0;
            const newQuantity = Math.max(0, currentQuantity - item.quantity);

            const updatedStock = {
              ...currentStock,
              [item.color!]: {
                ...colorStock,
                [item.size!]: newQuantity
              }
            };

            const { error: updateError } = await supabase
              .from('clothes')
              .update({ 
                stock_by_color_size: updatedStock,
                updated_at: new Date().toISOString()
              })
              .eq('id', item.id);

            if (updateError) {
              console.error(`Error updating stock for ${item.name}:`, updateError);
            } else {
              console.log(`✅ Stock updated for ${item.name}`);
            }
          }
        } catch (error) {
          console.error(`Failed to update stock for ${item.name}:`, error);
        }
      });

      // Wait for all stock updates to complete
      try {
        await Promise.all(stockUpdatePromises);
        console.log('✅ All stock quantities updated successfully');
      } catch (error) {
        console.error('❌ Error updating stock quantities:', error);
      }

      // Update customer purchase tracking if we have a customer email
      if (customerInfo.email && orders.length > 0) {
        await updateCustomerPurchaseTracking({
          customer_name: customerInfo.name,
          customer_email: customerInfo.email,
          phone_number: customerInfo.phone,
          address: customerInfo.address,
          amount: total,
          brand_id: brand?.id
        } as any);
      }

      // Trigger haptic feedback for success
      await triggerSuccess();

      toast({
        title: "Success",
        description: "Order created successfully"
      });

      // Call the onSubmit callback if provided
      if (onSubmit) {
        onSubmit({
          orders: orders,
          customerInfo: customerInfo,
          orderItems: orderItems,
          total: total
        });
      }

      // Close the modal if onClose is provided
      if (onClose) {
        onClose();
      } else {
        // Fallback to navigation if no onClose callback
        router.push('/orders');
      }
    } catch (error) {
      console.error('Error creating order:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create order",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const goToStep = (step: number) => {
    setDirection(step > currentStep ? 1 : -1);
    setCurrentStep(step);
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setDirection(1);
      setCurrentStep(currentStep + 1);
    } else {
      handleSubmit();
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setDirection(-1);
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0:
        return orderItems.length > 0;
      case 1:
        return customerInfo.name && customerInfo.phone;
      case 2:
        return true;
      case 3:
        return true;
      default:
        return false;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-50 z-50 flex flex-col" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent pt-safe-ios"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <motion.button
              onClick={() => onClose ? onClose() : router.back()}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-lg font-bold text-gray-900">Create Order</h1>
            <div className="w-10" /> {/* Spacer */}
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <motion.div
                  className="flex flex-col items-center"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...swiftTransition, delay: index * 0.1 }}
                >
                  <motion.button
                    onClick={() => goToStep(index)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      index === currentStep
                        ? 'bg-black text-white'
                        : index < currentStep
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-400'
                    }`}
                    whileTap={{ scale: 0.9 }}
                  >
                    {index < currentStep ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </motion.button>
                  <span className={`text-xs mt-1 font-medium ${
                    index === currentStep ? 'text-black' : 'text-gray-400'
                  }`}>
                    {step.label}
                  </span>
                </motion.div>
                {index < steps.length - 1 && (
                  <div className="flex-1 h-0.5 bg-gray-200 mx-2 mb-6">
                    <motion.div
                      className="h-full bg-black"
                      initial={{ width: 0 }}
                      animate={{ width: index < currentStep ? '100%' : '0%' }}
                      transition={swiftTransition}
                    />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence initial={false} custom={direction} mode="wait">
          <motion.div
            key={currentStep}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={swiftTransition}
            className="absolute inset-0 overflow-y-auto"
          >
            <div className="p-4 pb-24">
              {/* Step 0: Products */}
              {currentStep === 0 && (
                <motion.div
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-xl font-bold text-gray-900">Order Items</h2>
                      <motion.button
                        onClick={() => setShowProductBrowser(true)}
                        className="px-4 py-2 bg-black text-white rounded-full text-sm font-medium flex items-center gap-2"
                        whileTap={{ scale: 0.95 }}
                      >
                        <Plus className="w-4 h-4" />
                        Add Product
                      </motion.button>
                    </div>

                    {orderItems.length === 0 ? (
                      <div className="text-center py-12">
                        <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-2">No items added</p>
                        <p className="text-sm text-gray-400">Tap "Add Product" to get started</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {orderItems.map((item, index) => (
                          <motion.div
                            key={index}
                            className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                          >
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-16 h-16 object-cover rounded-xl"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-gray-900 truncate">{item.name}</h3>
                              {item.color && (
                                <span className="text-xs text-gray-500">Color: {item.color}</span>
                              )}
                              {item.size && (
                                <span className="text-xs text-gray-500 ml-2">Size: {item.size}</span>
                              )}
                              <p className="text-sm font-medium text-gray-900 mt-1">
                                {formatAmount(item.price)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <motion.button
                                onClick={() => handleQuantityChange(index, -1)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center border border-gray-200"
                                whileTap={{ scale: 0.9 }}
                              >
                                <Minus className="w-4 h-4" />
                              </motion.button>
                              <span className="w-8 text-center font-medium">{item.quantity}</span>
                              <motion.button
                                onClick={() => handleQuantityChange(index, 1)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center border border-gray-200"
                                whileTap={{ scale: 0.9 }}
                              >
                                <Plus className="w-4 h-4" />
                              </motion.button>
                              <motion.button
                                onClick={() => handleRemoveItem(index)}
                                className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center ml-2"
                                whileTap={{ scale: 0.9 }}
                              >
                                <X className="w-4 h-4 text-red-500" />
                              </motion.button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Subtotal */}
                  {orderItems.length > 0 && (
                    <motion.div
                      className="bg-white rounded-3xl p-6 shadow-sm"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Subtotal</span>
                        <span className="text-2xl font-bold text-gray-900">{formatAmount(subtotal)}</span>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Step 1: Customer */}
              {currentStep === 1 && (
                <motion.div
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-bold text-gray-900">Customer Details</h2>
                      <motion.button
                        onClick={() => setShowCustomerBrowser(true)}
                        className="px-4 py-2 bg-gray-100 text-gray-900 rounded-full text-sm font-medium"
                        whileTap={{ scale: 0.95 }}
                      >
                        Browse
                      </motion.button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Name <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="text"
                            value={customerInfo.name}
                            onChange={(e) => setCustomerInfo({...customerInfo, name: e.target.value})}
                            placeholder="Enter customer name"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Phone <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="tel"
                            value={customerInfo.phone}
                            onChange={(e) => setCustomerInfo({...customerInfo, phone: e.target.value})}
                            placeholder="01XXXXXXXXX"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                        <div className="relative">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="email"
                            value={customerInfo.email}
                            onChange={(e) => setCustomerInfo({...customerInfo, email: e.target.value})}
                            placeholder="customer@example.com"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                        <div className="relative">
                          <Home className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                          <textarea
                            value={customerInfo.address}
                            onChange={(e) => setCustomerInfo({...customerInfo, address: e.target.value})}
                            placeholder="Enter full address"
                            rows={3}
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all resize-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                        <div className="relative">
                          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="text"
                            value={customerInfo.city}
                            onChange={(e) => setCustomerInfo({...customerInfo, city: e.target.value})}
                            placeholder="Enter city"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Details */}
              {currentStep === 2 && (
                <motion.div
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Order Details</h2>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                        <div className="grid grid-cols-2 gap-2">
                          {PAYMENT_METHODS.map((method) => {
                            return (
                              <motion.button
                                key={method.value}
                                onClick={() => setPaymentMethod(method.value)}
                                className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all ${
                                  paymentMethod === method.value
                                    ? 'border-black bg-black text-white'
                                    : 'border-gray-200 bg-gray-50 text-gray-900'
                                }`}
                                whileTap={{ scale: 0.95 }}
                              >
                                {method.useIcon && method.icon ? (
                                  <method.icon className="w-5 h-5" />
                                ) : method.imageUrl ? (
                                  <img 
                                    src={method.imageUrl} 
                                    alt={method.label}
                                    className="w-8 h-8 object-contain"
                                  />
                                ) : null}
                                <span className="text-xs font-medium">{method.label}</span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Order Status</label>
                        <select
                          value={orderStatus}
                          onChange={(e) => setOrderStatus(e.target.value)}
                          className="w-full px-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Payment Status</label>
                        <select
                          value={paymentStatus}
                          onChange={(e) => setPaymentStatus(e.target.value)}
                          className="w-full px-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                        >
                          {PAYMENT_STATUSES.map((status) => (
                            <option key={status.value} value={status.value}>
                              {status.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Coupon Code</label>
                        <div className="relative">
                          <Tag className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="text"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            placeholder="Enter coupon code"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Discount Amount</label>
                        <div className="relative">
                          <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                          <input
                            type="number"
                            value={discount}
                            onChange={(e) => setDiscount(Number(e.target.value))}
                            placeholder="0.00"
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Order Notes</label>
                        <div className="relative">
                          <MessageSquare className="absolute left-4 top-4 w-5 h-5 text-gray-400" />
                          <textarea
                            value={orderNotes}
                            onChange={(e) => setOrderNotes(e.target.value)}
                            placeholder="Add any special instructions"
                            rows={3}
                            className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all resize-none"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                        <div className="flex items-center gap-3">
                          <Truck className="w-5 h-5 text-gray-600" />
                          <span className="font-medium text-gray-900">Include Shipping</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={includeShipping}
                            onChange={(e) => setIncludeShipping(e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-300 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-black rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black"></div>
                        </label>
                      </div>

                      {includeShipping && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                        >
                          <label className="block text-sm font-medium text-gray-700 mb-2">Shipping Cost</label>
                          <div className="relative">
                            <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                              type="number"
                              value={shippingCost}
                              onChange={(e) => setShippingCost(Number(e.target.value))}
                              placeholder="0.00"
                              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                            />
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Review */}
              {currentStep === 3 && (
                <motion.div
                  className="space-y-4"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  {/* Order Summary */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

                    {/* Items */}
                    <div className="space-y-3 mb-6">
                      {orderItems.map((item, index) => (
                        <div key={index} className="flex justify-between items-center">
                          <div>
                            <p className="font-medium text-gray-900">{item.name}</p>
                            <p className="text-sm text-gray-500">
                              Qty: {item.quantity} × {formatAmount(item.price)}
                            </p>
                          </div>
                          <p className="font-semibold text-gray-900">
                            {formatAmount(item.price * item.quantity)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-gray-200 pt-4">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal</span>
                        <span>{formatAmount(subtotal)}</span>
                      </div>
                      {discount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Discount</span>
                          <span>-{formatAmount(discount)}</span>
                        </div>
                      )}
                      {shippingCost > 0 && (
                        <div className="flex justify-between text-gray-600">
                          <span>Shipping</span>
                          <span>{formatAmount(shippingCost)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t border-gray-200">
                        <span>Total</span>
                        <span>{formatAmount(total)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Customer</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-600">Name:</span> <span className="font-medium">{customerInfo.name}</span></p>
                      <p><span className="text-gray-600">Phone:</span> <span className="font-medium">{customerInfo.phone}</span></p>
                      {customerInfo.email && (
                        <p><span className="text-gray-600">Email:</span> <span className="font-medium">{customerInfo.email}</span></p>
                      )}
                      {customerInfo.address && (
                        <p><span className="text-gray-600">Address:</span> <span className="font-medium">{customerInfo.address}</span></p>
                      )}
                    </div>
                  </div>

                  {/* Payment & Status */}
                  <div className="bg-white rounded-3xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Details</h3>
                    <div className="space-y-2 text-sm">
                      <p><span className="text-gray-600">Payment Method:</span> <span className="font-medium">{PAYMENT_METHODS.find(m => m.value === paymentMethod)?.label}</span></p>
                      <p><span className="text-gray-600">Order Status:</span> <span className="font-medium">{ORDER_STATUSES.find(s => s.value === orderStatus)?.label}</span></p>
                      <p><span className="text-gray-600">Payment Status:</span> <span className="font-medium">{PAYMENT_STATUSES.find(s => s.value === paymentStatus)?.label}</span></p>
                      {orderNotes && (
                        <p><span className="text-gray-600">Notes:</span> <span className="font-medium">{orderNotes}</span></p>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Navigation */}
      <motion.div 
        className="bg-white/60 backdrop-blur-lg p-4 safe-area-bottom"
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="flex gap-3">
          {currentStep > 0 && (
            <motion.button
              onClick={prevStep}
              className="px-6 py-3 bg-gray-100 text-gray-900 rounded-full font-medium"
              whileTap={{ scale: 0.95 }}
            >
              Back
            </motion.button>
          )}
          <motion.button
            onClick={nextStep}
            disabled={!canProceed() || loading}
            className={`flex-1 py-3 rounded-full font-medium flex items-center justify-center gap-2 ${
              canProceed() && !loading
                ? 'bg-black text-white'
                : 'bg-gray-200 text-gray-400'
            }`}
            whileTap={canProceed() ? { scale: 0.95 } : {}}
          >
            {loading ? (
              'Creating...'
            ) : currentStep === steps.length - 1 ? (
              <>
                <Check className="w-5 h-5" />
                Create Order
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

      {/* Product Browser Modal */}
      <AnimatePresence>
        {showProductBrowser && (
          <motion.div
            className="fixed inset-0 bg-white z-50"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={swiftTransition}
          >
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 pt-safe-ios border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Select Products</h2>
                <motion.button
                  onClick={() => setShowProductBrowser(false)}
                  className="p-2 rounded-full hover:bg-gray-100"
                  whileTap={{ scale: 0.95 }}
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>

              <div className="p-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search products..."
                    className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-2xl focus:ring-2 focus:ring-black transition-all"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <div className="grid grid-cols-2 gap-3">
                  {products
                    .filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map((product) => (
                      <motion.div
                        key={product.id}
                        className="bg-white rounded-2xl overflow-hidden border border-gray-200"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          handleAddProduct(product, product.colors[0], Object.values(product.sizes_available)[0]?.[0]);
                          setShowProductBrowser(false);
                        }}
                      >
                        {(product.image_url || 
                          (product.product_type === 'electronics' && product.product_images?.[0])) && (
                          <img
                            src={
                              product.image_url || 
                              (product.product_type === 'electronics' && product.product_images?.[0]
                                ? (typeof product.product_images[0] === 'string'
                                    ? product.product_images[0]
                                    : product.product_images[0]?.url || product.product_images[0]?.image_url)
                                : '')
                            }
                            alt={product.name}
                            className="w-full h-32 object-cover"
                          />
                        )}
                        <div className="p-3">
                          <h3 className="font-semibold text-gray-900 text-sm truncate">{product.name}</h3>
                          <p className="text-xs text-gray-500 truncate">{product.brand}</p>
                          {product.category && (
                            <p className="text-xs text-gray-400 truncate">{product.category}</p>
                          )}
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-sm font-bold text-gray-900">{formatAmount(product.price || 0)}</p>
                            {product.product_type && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                {product.product_type === 'clothes' ? 'Clothing' : product.product_type === 'electronics' ? 'Electronics' : 'Other'}
                              </span>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Customer Browser Modal */}
      <AnimatePresence>
        {showCustomerBrowser && (
          <motion.div
            className="fixed inset-0 bg-white z-50"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={swiftTransition}
          >
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 pt-safe-ios border-b border-gray-200">
                <h2 className="text-lg font-bold text-gray-900">Select Customer</h2>
                <motion.button
                  onClick={() => setShowCustomerBrowser(false)}
                  className="p-2 rounded-full hover:bg-gray-100"
                  whileTap={{ scale: 0.95 }}
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <CustomerBrowser
                  isOpen={true}
                  onSelectCustomer={handleCustomerSelect}
                  onClose={() => setShowCustomerBrowser(false)}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

