'use client'

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, ArrowLeft, ArrowRight, Link, Copy, Send, Trash2, User, ShoppingBag, Settings, CreditCard, DollarSign, CheckCircle, Share2, Facebook, Instagram, MessageSquare, ChevronDown, Search } from 'lucide-react';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useCurrency, CURRENCY_SYMBOLS, CURRENCY_OPTIONS } from '@/contexts/CurrencyContext';
import { toast } from 'sonner';
import { NotificationHelpers } from '@/lib/services/notification-service';
import { Capacitor } from '@capacitor/core';
import { SuccessModal } from '@/app/components/common/SuccessModal';

interface PaymentLinkModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  title: string;
  linkName: string;
  description: string;
  items: Array<{
    id: number;
    name?: string;
    description: string;
    price: number;
    qty: number;
  }>;
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
  };
  customFields: Array<{
    key: string;
    value: string;
  }>;
  currency: string;
  amount: string;
  paymentMethods: string[];
  redirectUrl: string;
  successMessage: string;
  expiresAt: string;
  maxUses: string;
}

// Payment methods mapping
// Note: Currency options are now imported from CURRENCY_OPTIONS in CurrencyContext

const PAYMENT_METHODS_MAP = {
  'card': 'Credit/Debit Card',
  'cash': 'Cash',
  'bank_transfer': 'Bank Transfer', 
  'paypal': 'PayPal',
  'ssl_commerce': 'SSL Commerce',
  'bkash': 'bKash',
  'nagad': 'Nagad',
  'pathaopay': 'Pathao Pay',
  'stripe': 'Stripe',
  'shopify': 'Shopify',
  'payid': 'PayID'
};

export const PaymentLinkModal: React.FC<PaymentLinkModalProps> = ({ onClose, onSuccess }) => {
    const { profile, brand, user } = useAuth();
    const { getCurrencySymbol } = useCurrency();
    const [isOpen, setIsOpen] = useState(true);
    const [step, setStep] = useState(1);
    const [direction, setDirection] = useState(1);
    const [loading, setLoading] = useState(false);
    const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
    const [existingItems, setExistingItems] = useState<any[]>([]);
    const [existingCustomers, setExistingCustomers] = useState<any[]>([]);
    const [availablePaymentMethods, setAvailablePaymentMethods] = useState<string[]>(['card']);
    const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(true);
    const [generatedLink, setGeneratedLink] = useState('');
    const [paymentLinkData, setPaymentLinkData] = useState<any>(null);
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const successDataRef = useRef<{ title: string } | null>(null);
    
    const [formData, setFormData] = useState<FormData>({
        title: '', linkName: '', description: '', items: [],
        customer: { name: '', email: '', phone: '', address: '' }, customFields: [],
        currency: brand?.default_currency || 'USD', amount: '', paymentMethods: ['card'],
        redirectUrl: '', successMessage: 'Thank you for your payment!', expiresAt: '', maxUses: '',
    });

    // Update payment methods when available methods change
    useEffect(() => {
        if (availablePaymentMethods.length > 0) {
            setFormData(prev => ({
                ...prev,
                paymentMethods: [availablePaymentMethods[0]] // Default to first available method
            }));
        }
    }, [availablePaymentMethods]);

    // Fetch existing items and customers when component mounts
    useEffect(() => {
        fetchExistingItems();
        fetchExistingCustomers();
    fetchAvailablePaymentMethods();
    }, [profile?.brand_id]);

    const fetchExistingItems = async () => {
        if (!profile?.brand_id) return;
        
        try {
            // Fetch from all product tables
            const [clothesResult, productsResult, otherItemsResult] = await Promise.allSettled([
                supabase
                    .from('clothes')
                    .select('*')
                    .eq('brand_id', profile.brand_id)
                    .order('created_at', { ascending: false })
                    .limit(50),
                supabase
                    .from('products')
                    .select('*')
                    .eq('brand_id', profile.brand_id)
                    .order('created_at', { ascending: false })
                    .limit(50),
                supabase
                    .from('otheritems' as any)
                    .select('*')
                    .eq('brand_id', profile.brand_id)
                    .order('created_at', { ascending: false })
                    .limit(50)
            ]);

            const allItems: any[] = [];
            
            // Transform clothes items
            if (clothesResult.status === 'fulfilled' && clothesResult.value.data) {
                const clothesItems = clothesResult.value.data.map(item => ({
                    id: item.id,
                    name: item.name,
                    description: item.name,
                    price: item.original_price || 0,
                    qty: 1
                }));
                allItems.push(...clothesItems);
            }
            
            // Transform electronics items
            if (productsResult.status === 'fulfilled' && productsResult.value.data) {
                const electronicsItems = productsResult.value.data.map((item: any) => ({
                    id: item.id,
                    name: item.product_name || item.name || 'Unnamed Product',
                    description: item.product_name || item.name || 'Unnamed Product',
                    price: item.base_price || 0,
                    qty: 1
                }));
                allItems.push(...electronicsItems);
            }
            
            // Transform other items
            if (otherItemsResult.status === 'fulfilled' && otherItemsResult.value.data) {
                const otherItems = otherItemsResult.value.data.map((item: any) => ({
                    id: item.id,
                    name: item.name || 'Unnamed Product',
                    description: item.name || 'Unnamed Product',
                    price: item.base_price || 0,
                    qty: 1
                }));
                allItems.push(...otherItems);
            }
            
            setExistingItems(allItems);
        } catch (error) {
            console.error('Error fetching items:', error);
        }
    };

    const fetchExistingCustomers = async () => {
        if (!brand?.id) return;
        
        try {
            const { data, error } = await supabase
                .from('clientcustomers')
                .select('*')
                .eq('brand_id', brand.id)
                .order('customer_name', { ascending: true })
                .limit(50);

            if (error) throw error;
            
            // Transform to match expected format
            const transformedCustomers = data?.map(customer => ({
                id: customer.id,
                name: customer.customer_name,
                email: customer.email_address,
                phone: customer.phone_number,
                address: customer.billing_address || customer.delivery_address || ''
            })) || [];
            
            setExistingCustomers(transformedCustomers);
        } catch (error) {
            console.error('Error fetching customers:', error);
        }
    };

    const fetchAvailablePaymentMethods = async () => {
        try {
            setLoadingPaymentMethods(true);
            
            if (!profile?.brand_id) {
                setAvailablePaymentMethods(['card']);
                setLoadingPaymentMethods(false);
                return;
            }

            // Fetch payment methods directly from Supabase
            const { data, error } = await supabase
                .from('payment_methods')
                .select('*')
                .eq('brand_id', profile.brand_id)
                .single();

            if (error && error.code !== 'PGRST116') {
                console.error('Error fetching payment methods:', error);
                setAvailablePaymentMethods(['card']);
                setLoadingPaymentMethods(false);
                return;
            }

            const enabledMethods = [];
            
            // Always include card as default
            enabledMethods.push('card');
            
            if (data) {
                // Add enabled payment methods based on the database
                if (data.cash) enabledMethods.push('cash');
                if (data.bank_transfer) enabledMethods.push('bank_transfer');
                if (data.paypal) enabledMethods.push('paypal');
                if (data.ssl_commerce) enabledMethods.push('ssl_commerce');
                if (data.bkash) enabledMethods.push('bkash');
                if (data.nagad) enabledMethods.push('nagad');
                if (data.pathaopay) enabledMethods.push('pathaopay');
                if (data.stripe) enabledMethods.push('stripe');
                if (data.shopify) enabledMethods.push('shopify');
                if (data.payid) enabledMethods.push('payid');
            }
            
            setAvailablePaymentMethods(enabledMethods);
            console.log('Payment methods fetched for brand:', profile.brand_id, 'Enabled methods:', enabledMethods);
        } catch (error) {
            console.error('Error fetching payment methods:', error);
            // Fallback to card only
            setAvailablePaymentMethods(['card']);
        } finally {
            setLoadingPaymentMethods(false);
        }
    };

    const nextStep = () => { 
        setDirection(1); 
        setStep(s => s < 6 ? s + 1 : s); 
    };
    
    const prevStep = () => { 
        setDirection(-1); 
        setStep(s => s > 1 ? s - 1 : s); 
    };

    const handleClose = () => {
        setStep(1);
        setFormData({
            title: '', linkName: '', description: '', items: [],
            customer: { name: '', email: '', phone: '', address: '' }, customFields: [],
            currency: brand?.default_currency || 'USD', amount: '', paymentMethods: ['card'],
            redirectUrl: '', successMessage: 'Thank you for your payment!', expiresAt: '', maxUses: '',
        });
        setGeneratedLink('');
        setPaymentLinkData(null);
        setIsOpen(false);
        onClose();
    };

    const handleFinalSubmit = async () => {
        if (!profile?.brand_id) {
            toast.error('Brand not found. Please contact support.');
            return;
        }

        setLoading(true);
        
        try {
            // Validation
            const trimmedTitle = formData.title?.trim();
            const trimmedLinkName = formData.linkName?.trim() || formData.title.toLowerCase().replace(/\s+/g, '-');
            
            if (!trimmedTitle || !trimmedLinkName) {
                toast.error('Title and link name are required');
                return;
            }

            const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
            const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');
            
            if (isNaN(finalAmount) || finalAmount <= 0) {
                toast.error('Amount must be a valid positive number');
                return;
            }

            // Generate secure token
            const generateSecureToken = () => {
                const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
                let result = '';
                for (let i = 0; i < 64; i++) {
                    result += chars.charAt(Math.floor(Math.random() * chars.length));
                }
                return result;
            };

            const secureToken = generateSecureToken();

            // Check if link name already exists for this brand
            const { data: existingLink } = await supabase
                .from('payment_links')
                .select('id')
                .eq('brand_id', profile.brand_id)
                .eq('link_name', trimmedLinkName)
                .single();

            if (existingLink) {
                toast.error('Link name already exists for your brand');
                return;
            }

            // Prepare data for insertion following the invoice pattern
            const insertData: Database['public']['Tables']['payment_links']['Insert'] = {
                brand_id: profile.brand_id,
                title: trimmedTitle,
                description: formData.description?.trim() || null,
                link_name: trimmedLinkName,
                amount: finalAmount,
                currency: formData.currency,
                items: formData.items.length > 0 ? JSON.parse(JSON.stringify(formData.items.map(item => ({
                    name: item.name || item.description,
                    description: item.description,
                    price: item.price,
                    quantity: item.qty
                })))) : null,
                payment_methods: formData.paymentMethods,
                allow_tips: false,
                collect_customer_info: JSON.parse(JSON.stringify({
                    name: true,
                    email: true,
                    phone: !!formData.customer.phone,
                    address: !!formData.customer.address
                })),
                custom_fields: formData.customFields.length > 0 ? JSON.parse(JSON.stringify(formData.customFields.map(field => ({
                    label: field.key,
                    type: 'text',
                    required: false
                })))) : null,
                redirect_url: formData.redirectUrl?.trim() || null,
                success_message: formData.successMessage?.trim() || null,
                expires_at: formData.expiresAt && formData.expiresAt.trim() ? new Date(formData.expiresAt).toISOString() : null,
                max_uses: formData.maxUses ? parseInt(formData.maxUses) : null,
                secure_token: secureToken,
                created_by: user?.id || null
            };

            // Insert directly into Supabase (like InvoiceForm does)
            const { data: paymentLink, error } = await supabase
                .from('payment_links')
                .insert(insertData)
                .select()
                .single();

            if (error) {
                console.error('Supabase insert error:', error);
                throw error;
            }

            // Generate the link URL using the correct format: spenspay.spensit.com/{brandname}/{paymentlinkid}
            const brandName = brand?.slug || brand?.name?.toLowerCase().replace(/\s+/g, '-') || 'brand';
            const generatedUrl = `https://spenspay.spensit.com/${brandName}/${paymentLink.id}`;
            setGeneratedLink(generatedUrl);
            setPaymentLinkData(paymentLink);

            // Send local notification
            if (Capacitor.isNativePlatform()) {
              await NotificationHelpers.sendNow(
                '💳 Payment Link Created!',
                `Your payment link "${formData.title}" is ready to share with customers!`
              );
            }

            // Store success data in ref so it persists after modal closes
            successDataRef.current = { title: formData.title };
            
            // Hide the modal first, then show success modal
            setIsOpen(false);
            
            // Show success modal after a small delay to allow modal to close animation
            setTimeout(() => {
              setShowSuccessModal(true);
            }, 300);
        } catch (error: any) {
            console.error('Error creating payment link:', error);
            toast.error(error.message || 'Failed to create payment link');
        } finally {
            setLoading(false);
        }
    };

    const steps = [
        { number: 1, title: "Link Details", component: <Step1Details formData={formData} setFormData={setFormData} existingItems={existingItems} /> },
        { number: 2, title: "Customer Info", component: <Step2Customer formData={formData} setFormData={setFormData} existingCustomers={existingCustomers} /> },
        { number: 3, title: "Payment Details", component: <Step3Payment formData={formData} setFormData={setFormData} availablePaymentMethods={availablePaymentMethods} loadingPaymentMethods={loadingPaymentMethods} /> },
        { number: 4, title: "Settings", component: <Step4Settings formData={formData} setFormData={setFormData} /> },
        { number: 5, title: "Confirm", component: <Step5Confirm formData={formData} /> },
        { number: 6, title: "Link Generated", component: <Step6GeneratedLink formData={formData} generatedLink={generatedLink} paymentLinkData={paymentLinkData} brandName={brand?.name || undefined} brandLogo={brand?.logo_url || undefined} /> },
    ];
    
    const totalSteps = steps.length;
    const currentStepData = steps[step - 1];

    const variants = {
        enter: (direction: number) => ({ x: direction > 0 ? '100%' : '-100%', opacity: 0 }),
        center: { x: 0, opacity: 1 },
        exit: (direction: number) => ({ x: direction < 0 ? '100%' : '-100%', opacity: 0 }),
    };

  return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 pt-safe"
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        transition={{ duration: 0.3 }}
                        className="bg-white text-gray-900 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
                    >
        {/* Header */}
                        <div className="p-6 border-b border-gray-200 flex justify-between items-center flex-shrink-0">
                            <h2 className="text-xl font-bold text-gray-800">{currentStepData.title}</h2>
                            <button onClick={handleClose} className="text-gray-500 hover:text-gray-800 transition-colors">
                                <X size={24} />
                            </button>
          </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-gray-200 h-1.5 flex-shrink-0">
                            <motion.div
                                className="bg-indigo-500 h-1.5 rounded-full"
                                animate={{ width: `${(step / totalSteps) * 100}%` }}
                                transition={{ duration: 0.5, ease: "easeInOut" }}
                            />
                        </div>

                        {/* Content */}
                        <div className="p-8 overflow-y-auto flex-grow">
                           <AnimatePresence initial={false} custom={direction}>
                                <motion.div
                                    key={step}
                                    custom={direction}
                                    variants={variants}
                                    initial="enter"
                                    animate="center"
                                    exit="exit"
                                    transition={{ x: { type: "spring", stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
                                >
                                    {currentStepData.component}
                                </motion.div>
                            </AnimatePresence>
        </div>

                        {/* Footer */}
                        <div className="p-6 border-t border-gray-200 flex justify-between items-center flex-shrink-0 bg-gray-50 rounded-b-2xl">
                <button
                                onClick={prevStep}
                                disabled={step === 1 || step === 6}
                                className="px-6 py-2.5 bg-white border border-gray-300 text-gray-800 rounded-full font-semibold hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                <ArrowLeft size={18} />
                                Back
                </button>
                            {step < 5 && (
                                <button
                                    onClick={nextStep}
                                    className="px-6 py-2.5 bg-gray-900 text-white rounded-full font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                    Next
                                    <ArrowRight size={18} />
                                </button>
                            )}
                            {step === 5 && (
                                <button
                                    onClick={handleFinalSubmit}
                                    disabled={loading}
                                    className="px-6 py-2.5 bg-gray-900 text-white rounded-full font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50"
                                >
                                    {loading ? 'Creating...' : 'Confirm & Generate Link'}
                                    <CheckCircle size={18} />
                                </button>
                            )}
                             {step === 6 && (
                                <button
                                    onClick={() => { handleClose(); onSuccess(); }}
                                    className="px-6 py-2.5 bg-gray-900 text-white rounded-full font-semibold hover:bg-gray-800 transition-colors"
                                >
                                    Done
                                </button>
                            )}
          </div>
                    </motion.div>
                </motion.div>
            )}

            {/* Customer Browser Modal */}
            <CustomerBrowser
                isOpen={showCustomerBrowser}
                onClose={() => setShowCustomerBrowser(false)}
                onSelectCustomer={(customer) => {
                    setFormData(prev => ({ 
                        ...prev, 
                        customer: {
                            name: customer.customer_name || '',
                            email: customer.email_address || '',
                            phone: customer.phone_number || '',
                            address: customer.billing_address || customer.delivery_address || ''
                        }
                    }));
                    setShowCustomerBrowser(false);
                }}
                title="Select Customer for Payment Link"
            />
            
            {/* Success Modal */}
            <SuccessModal
                isOpen={showSuccessModal}
                title="Payment link created successfully"
                description={successDataRef.current ? `Your payment link "${successDataRef.current.title}" is ready to share!` : 'Your payment link is ready to share!'}
                onClose={() => {
                    setShowSuccessModal(false);
                    successDataRef.current = null;
                    onClose();
                    onSuccess();
                }}
            />
        </AnimatePresence>
    );
};

// --- CUSTOM COMPONENTS ---
const InputField = ({ label, type = 'text', value, onChange, placeholder, prefix, disabled = false }: {
    label: string;
    type?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    placeholder?: string;
    prefix?: string;
    disabled?: boolean;
}) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-600 mb-1.5 px-2">{label}</label>
        <div className="relative">
            {prefix && <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-400 font-bold">{prefix}</div>}
            <input
                type={type}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                disabled={disabled}
                className={`w-full bg-gray-100 border border-gray-200 rounded-full py-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all disabled:bg-gray-200 disabled:cursor-not-allowed ${prefix ? 'pl-10' : 'px-5'}`}
            />
                  </div>
                </div>
);

const TabButton = ({ active, onClick, children }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) => (
    <button
        onClick={onClick}
        className={`px-5 py-2 text-sm font-semibold rounded-full transition-colors ${active ? 'bg-gray-900 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}
    >
        {children}
    </button>
);

const CurrencyDropdown = ({ selectedCurrency, onCurrencyChange }: {
    selectedCurrency: string;
    onCurrencyChange: (code: string) => void;
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);

    const filteredCurrencies = CURRENCY_OPTIONS.filter(c => 
        c.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.value.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSelect = (currencyCode: string) => {
        onCurrencyChange(currencyCode);
        setIsOpen(false);
        setSearchTerm('');
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const selected = CURRENCY_OPTIONS.find(c => c.value === selectedCurrency);

    return (
        <div className="relative" ref={dropdownRef}>
            <label className="block text-sm font-medium text-gray-600 mb-1.5 px-2">Currency</label>
            <button
                        type="button" 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full bg-gray-100 border border-gray-200 rounded-full py-3 px-5 text-left flex justify-between items-center"
            >
                <span>{selected ? `${selected.symbol} - ${selected.label}` : 'Select Currency'}</span>
                <ChevronDown size={20} className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="absolute z-10 mt-1 w-full bg-white shadow-lg rounded-2xl border border-gray-200 max-h-60 overflow-y-auto"
                    >
                        <div className="p-2 sticky top-0 bg-white">
                            <div className="relative">
                                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    placeholder="Search currency..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full bg-gray-100 rounded-full py-2 pl-10 pr-4 border border-gray-200"
                                />
                  </div>
                        </div>
                        <ul>
                            {filteredCurrencies.map(currency => (
                                <li
                                    key={currency.value}
                                    onClick={() => handleSelect(currency.value)}
                                    className="px-4 py-2 hover:bg-indigo-50 cursor-pointer flex justify-between items-center"
                                >
                        <div>
                                        <span className="font-bold">{currency.value}</span>
                                        <span className="text-gray-500 ml-2">{currency.label}</span>
                        </div>
                                    <span className="text-lg">{currency.symbol}</span>
                                </li>
                            ))}
                        </ul>
                    </motion.div>
                )}
            </AnimatePresence>
                </div>
    );
};

// --- STEP COMPONENTS ---
const Step1Details = ({ formData, setFormData, existingItems }: {
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    existingItems: any[];
}) => {
    const [itemTab, setItemTab] = useState('manual');
    const [manualItem, setManualItem] = useState({ description: '', price: '', qty: 1 });

    const handleItemChange = (field: string, value: any) => setManualItem(prev => ({ ...prev, [field]: value }));
    
    const addManualItem = () => {
        if (manualItem.description && parseFloat(manualItem.price) > 0 && manualItem.qty > 0) {
            setFormData(prev => ({ 
                ...prev, 
                items: [...prev.items, { 
                    ...manualItem, 
                    id: Date.now(),
                    price: parseFloat(manualItem.price),
                    qty: parseInt(manualItem.qty.toString())
                }] 
            }));
            setManualItem({ description: '', price: '', qty: 1 });
        }
    };
    
    const addExistingItem = (item: any) => {
        if (!formData.items.find(i => i.id === item.id)) {
            setFormData(prev => ({ ...prev, items: [...prev.items, item] }));
        }
    };
    
    const removeItem = (id: number) => setFormData(prev => ({ ...prev, items: prev.items.filter(item => item.id !== id) }));

    return (
        <div className="space-y-6">
            <InputField label="Payment Link Title" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} placeholder="e.g., Spring Collection Sale" />
            <InputField label="Link Name (for URL)" value={formData.linkName} onChange={e => setFormData({ ...formData, linkName: e.target.value.replace(/\s+/g, '-').toLowerCase() })} placeholder="e.g., spring-collection" />
                <div>
                <label className="block text-sm font-medium text-gray-600 mb-1.5 px-2">Description</label>
                <textarea 
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })} 
                    placeholder="Briefly describe what this payment is for." 
                    className="w-full bg-gray-100 border border-gray-200 rounded-2xl p-4 h-24 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                  />
                </div>

            <div className="border-t border-gray-200 pt-6">
                <h3 className="font-semibold mb-3 flex items-center gap-2 text-gray-800"><ShoppingBag size={20}/> Items</h3>
                <div className="flex gap-2 mb-4">
                    <TabButton active={itemTab === 'manual'} onClick={() => setItemTab('manual')}>Add Manually</TabButton>
                    <TabButton active={itemTab === 'browse'} onClick={() => setItemTab('browse')}>Browse Existing</TabButton>
                        </div>

                {itemTab === 'manual' && (
                    <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                            <InputField label="Item Description" value={manualItem.description} onChange={e => handleItemChange('description', e.target.value)} placeholder="e.g., Graphic Hoodie" />
                            <InputField label="Price" type="number" value={manualItem.price} onChange={e => handleItemChange('price', e.target.value)} placeholder="0.00" prefix={CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$'} />
                            <InputField label="Qty" type="number" value={manualItem.qty.toString()} onChange={e => handleItemChange('qty', parseInt(e.target.value) || 1)} placeholder="1" />
                        </div>
                        <button onClick={addManualItem} className="w-full bg-gray-800 text-white font-semibold py-2 rounded-full hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"><Plus size={18}/>Add Item</button>
                        </div>
                )}

                {itemTab === 'browse' && (
                    <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl max-h-48 overflow-y-auto">
                        {existingItems.map(item => (
                            <div key={item.id} className="flex justify-between items-center p-2 hover:bg-gray-100 rounded-full">
                                <div>
                                    <p className="font-medium text-gray-800">{item.name}</p>
                                    <p className="text-xs text-gray-500">{CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{item.price.toFixed(2)}</p>
                        </div>
                                <button onClick={() => addExistingItem(item)} className="text-indigo-600 hover:text-indigo-800 disabled:text-gray-400 font-semibold" disabled={!!formData.items.find(i => i.id === item.id)}>
                                    {formData.items.find(i => i.id === item.id) ? 'Added' : 'Add'}
                                </button>
                      </div>
                    ))}
              </div>
            )}
                 {formData.items.length > 0 && (
                    <div className="mt-4 space-y-2">
                        {formData.items.map(item => (
                            <div key={item.id} className="flex justify-between items-center bg-gray-100 p-3 rounded-full">
                  <div>
                                    <p className="font-medium text-gray-800">{item.description || item.name}</p>
                                    <p className="text-sm text-gray-500">{item.qty} x {CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{parseFloat(item.price.toString()).toFixed(2)}</p>
                  </div>
                                <div className="flex items-center gap-4">
                                    <p className="font-semibold text-gray-900">{CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$'}{(item.qty * item.price).toFixed(2)}</p>
                                    <button onClick={() => removeItem(item.id)} className="text-red-500 hover:text-red-700"><Trash2 size={16}/></button>
                  </div>
                </div>
                        ))}
                    </div>
                              )}
                            </div>
                          </div>
                        );
};

const Step2Customer = ({ formData, setFormData, existingCustomers }: {
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    existingCustomers: any[];
}) => {
    const [customerTab, setCustomerTab] = useState('manual');
    const [customField, setCustomField] = useState({ key: '', value: '' });

    const handleCustomerChange = (field: string, value: string) => setFormData(prev => ({ ...prev, customer: { ...prev.customer, [field]: value } }));
    
    const selectExistingCustomer = (customer: any) => {
        setFormData(prev => ({ ...prev, customer: {
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            address: customer.address
        }}));
        setCustomerTab('manual');
    };
    
    const addCustomField = () => {
        if (customField.key && customField.value) {
            setFormData(prev => ({ ...prev, customFields: [...prev.customFields, customField] }));
            setCustomField({ key: '', value: '' });
        }
    };
    
    const removeCustomField = (index: number) => setFormData(prev => ({ ...prev, customFields: prev.customFields.filter((_, i) => i !== index) }));

    return (
        <div className="space-y-6">
            <div className="flex gap-2 mb-4">
                <TabButton active={customerTab === 'manual'} onClick={() => setCustomerTab('manual')}>Enter Manually</TabButton>
                <TabButton active={customerTab === 'browse'} onClick={() => setCustomerTab('browse')}>Browse Existing</TabButton>
                    </div>
            
            {customerTab === 'manual' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <InputField label="Full Name" value={formData.customer.name} onChange={e => handleCustomerChange('name', e.target.value)} placeholder="John Doe" />
                    <InputField label="Email Address" type="email" value={formData.customer.email} onChange={e => handleCustomerChange('email', e.target.value)} placeholder="john.doe@example.com" />
                    <InputField label="Phone Number" type="tel" value={formData.customer.phone} onChange={e => handleCustomerChange('phone', e.target.value)} placeholder="123-456-7890" />
                    <InputField label="Address" value={formData.customer.address} onChange={e => handleCustomerChange('address', e.target.value)} placeholder="123 Main St, Anytown" />
              </div>
            )}

            {customerTab === 'browse' && (
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl max-h-48 overflow-y-auto">
                    {existingCustomers.map(customer => (
                        <div key={customer.id} className="flex justify-between items-center p-2 hover:bg-gray-100 rounded-full">
                      <div>
                                <p className="font-medium text-gray-800">{customer.name}</p>
                                <p className="text-xs text-gray-500">{customer.email}</p>
                      </div>
                            <button onClick={() => selectExistingCustomer(customer)} className="text-indigo-600 hover:text-indigo-800 font-semibold">Select</button>
                      </div>
                    ))}
                      </div>
            )}

            <div className="border-t border-gray-200 pt-6">
                <h3 className="font-semibold mb-3 text-gray-800">Custom Fields</h3>
                <div className="bg-gray-50 border border-gray-200 p-4 rounded-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                        <InputField label="Field Name" value={customField.key} onChange={e => setCustomField({ ...customField, key: e.target.value })} placeholder="e.g., Order ID" />
                        <InputField label="Field Value" value={customField.value} onChange={e => setCustomField({ ...customField, value: e.target.value })} placeholder="e.g., #12345" />
                        <div className="flex items-end">
                            <button onClick={addCustomField} className="w-full bg-gray-800 text-white font-semibold py-3 rounded-full hover:bg-gray-900 transition-colors flex items-center justify-center gap-2"><Plus size={18}/>Add Field</button>
                      </div>
                    </div>
                </div>
                {formData.customFields.length > 0 && (
                    <div className="mt-4 space-y-2">
                        {formData.customFields.map((field, index) => (
                            <div key={index} className="flex justify-between items-center bg-gray-100 p-3 rounded-full">
                                <p className="font-medium text-gray-800">{field.key}: <span className="text-gray-600 font-normal">{field.value}</span></p>
                                <button onClick={() => removeCustomField(index)} className="text-red-500 hover:text-red-700"><Trash2 size={16}/></button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const Step3Payment = ({ formData, setFormData, availablePaymentMethods, loadingPaymentMethods }: {
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
    availablePaymentMethods: string[];
    loadingPaymentMethods?: boolean;
}) => {
    const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const currencySymbol = CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$';

    const handlePaymentMethodToggle = (method: string) => {
        const currentMethods = formData.paymentMethods;
                            setFormData(prev => ({
                              ...prev,
            paymentMethods: currentMethods.includes(method) 
                ? currentMethods.filter(m => m !== method) 
                : [...currentMethods, method] 
        }));
    };

    return (
        <div className="space-y-6">
            <CurrencyDropdown 
                selectedCurrency={formData.currency}
                onCurrencyChange={(code) => setFormData({...formData, currency: code})}
            />
            <InputField 
                label="Amount" 
                type="number" 
                value={totalAmount > 0 ? totalAmount.toFixed(2) : formData.amount} 
                onChange={e => setFormData({ ...formData, amount: e.target.value })} 
                placeholder="0.00"
                prefix={currencySymbol}
                disabled={totalAmount > 0}
            />
             {totalAmount > 0 && <p className="text-xs text-gray-500 -mt-3 px-2">Amount is calculated from items.</p>}

                        <div>
                <label className="block text-sm font-medium text-gray-600 mb-2 px-2">Payment Methods</label>
                {loadingPaymentMethods ? (
                    <div className="grid grid-cols-1 gap-3">
                        <div className="p-4 border-2 rounded-full text-center font-semibold border-gray-300 bg-gray-100 animate-pulse">
                            Loading payment methods...
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-3">
                        {availablePaymentMethods.map(method => (
                            <PaymentMethodButton 
                                key={method}
                                label={PAYMENT_METHODS_MAP[method as keyof typeof PAYMENT_METHODS_MAP] || method} 
                                active={formData.paymentMethods.includes(method)} 
                                onClick={() => handlePaymentMethodToggle(method)} 
                            />
                        ))}
                    </div>
                )}
            </div>
                        </div>
    );
};

const PaymentMethodButton = ({ label, active, onClick }: {
    label: string;
    active: boolean;
    onClick: () => void;
}) => (
    <button onClick={onClick} className={`p-4 border-2 rounded-full text-center font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${active ? 'border-gray-800 bg-gray-800 text-white' : 'border-gray-300 text-gray-600 hover:border-gray-800 hover:text-gray-800'}`}>
        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${active ? 'border-gray-800 bg-gray-800' : 'border-gray-400'}`}>
           {active && <CheckCircle size={12} className="text-white"/>}
                      </div>
        {label}
    </button>
);

const Step4Settings = ({ formData, setFormData }: {
    formData: FormData;
    setFormData: React.Dispatch<React.SetStateAction<FormData>>;
}) => {
    return (
              <div className="space-y-6">
            <InputField 
                label="Redirect URL after payment" 
                      value={formData.redirectUrl}
                onChange={e => setFormData({ ...formData, redirectUrl: e.target.value })} 
                placeholder="https://your-site.com/thank-you" 
                    />
                  <div>
                <label className="block text-sm font-medium text-gray-600 mb-1.5 px-2">Success Message</label>
                <textarea 
                      value={formData.successMessage}
                    onChange={e => setFormData({ ...formData, successMessage: e.target.value })} 
                    placeholder="Customize the message shown after a successful payment." 
                    className="w-full bg-gray-100 border border-gray-200 rounded-2xl p-4 h-24 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                    />
                  </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField 
                    label="Expiration Date (Optional)" 
                      type="datetime-local"
                      value={formData.expiresAt}
                    onChange={e => setFormData({ ...formData, expiresAt: e.target.value })} 
                />
                <InputField 
                    label="Maximum Uses (Optional)" 
                      type="number"
                      value={formData.maxUses}
                    onChange={e => setFormData({ ...formData, maxUses: e.target.value })} 
                    placeholder="e.g., 100"
                    />
                  </div>
                </div>
    );
};

const Step5Confirm = ({ formData }: { formData: FormData }) => {
    const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
    const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');
    const currencySymbol = CURRENCY_SYMBOLS[formData.currency as keyof typeof CURRENCY_SYMBOLS] || '$';

    return (
        <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-2">
            <h3 className="text-lg font-bold text-center text-indigo-600">Please review all details.</h3>
            
            <div className="p-4 bg-gray-50 rounded-2xl space-y-2 border border-gray-200">
                <p><strong>Title:</strong> {formData.title || 'N/A'}</p>
                <p><strong>URL Slug:</strong> /<span className="text-indigo-600 font-medium">{formData.linkName || 'auto-generated'}</span></p>
                <p><strong>Description:</strong> {formData.description || 'N/A'}</p>
            </div>

            {formData.items.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <h4 className="font-semibold mb-2 text-gray-800">Items:</h4>
                    {formData.items.map(item => (
                        <div key={item.id} className="flex justify-between text-sm mb-1">
                            <span className="text-gray-700">{item.description || item.name} (x{item.qty})</span>
                            <span className="text-gray-800 font-medium">{currencySymbol}{(item.price * item.qty).toFixed(2)}</span>
                        </div>
                    ))}
              </div>
            )}

            <div className="p-4 bg-gray-50 rounded-2xl space-y-2 border border-gray-200">
                <h4 className="font-semibold text-gray-800">Customer:</h4>
                <p><strong>Name:</strong> {formData.customer.name || 'N/A'}</p>
                <p><strong>Email:</strong> {formData.customer.email || 'N/A'}</p>
          </div>

            <div className="p-4 bg-gray-50 rounded-2xl space-y-2 border border-gray-200">
                 <h4 className="font-semibold text-gray-800">Payment:</h4>
                 <p><strong>Total Amount:</strong> <span className="text-green-600 font-bold text-lg">{currencySymbol}{finalAmount.toFixed(2)} {formData.currency}</span></p>
                 <p><strong>Methods:</strong> {formData.paymentMethods.map(method => PAYMENT_METHODS_MAP[method as keyof typeof PAYMENT_METHODS_MAP] || method).join(', ')}</p>
              </div>
              </div>
    );
};

const Step6GeneratedLink = ({ formData, generatedLink, paymentLinkData, brandName, brandLogo }: {
    formData: FormData;
    generatedLink: string;
    paymentLinkData: any;
    brandName?: string;
    brandLogo?: string;
}) => {
    const [copied, setCopied] = useState(false);
    const [customerEmail, setCustomerEmail] = useState('');
    const [sendingEmail, setSendingEmail] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const copyToClipboard = () => {
        navigator.clipboard.writeText(generatedLink).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
        });
    };

    const sendEmailToCustomer = async () => {
        if (!customerEmail.trim()) {
            toast.error('Please enter a customer email address');
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(customerEmail)) {
            toast.error('Please enter a valid email address');
            return;
        }

        if (!generatedLink) {
            toast.error('Payment link not available');
            return;
        }

        setSendingEmail(true);

        try {
            // Calculate total amount from items or use formData.amount
            const totalAmount = formData.items.reduce((acc, item) => acc + (item.price * item.qty), 0);
            const finalAmount = totalAmount > 0 ? totalAmount : parseFloat(formData.amount || '0');

            const response = await fetch('/api/payment-links/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    customerEmail: customerEmail.trim(),
                    brandName: brandName || 'Your Business',
                    brandLogo: brandLogo || undefined,
                    paymentLinkTitle: formData.title,
                    paymentLinkUrl: generatedLink,
                    amount: finalAmount,
                    currency: formData.currency,
                    description: formData.description || undefined
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Failed to send email');
            }

            toast.success(`Payment link sent successfully to ${customerEmail}`);
            setEmailSent(true);
        } catch (error: any) {
            console.error('Error sending email:', error);
            toast.error(error.message || 'Failed to send email');
        } finally {
            setSendingEmail(false);
        }
    };
    
    const shareUrl = (platform: string) => {
        const url = encodeURIComponent(generatedLink);
        const text = encodeURIComponent(`Here is the payment link for: ${formData.title}`);
        switch(platform) {
            case 'facebook': return `https://www.facebook.com/sharer/sharer.php?u=${url}`;
            case 'instagram': return `https://www.instagram.com`;
            case 'messenger': return `fb-messenger://share?link=${url}`;
            default: return '#';
        }
    }

    return (
        <div className="text-center flex flex-col items-center justify-center h-full space-y-6">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: { delay: 0.2, type: 'spring' } }}>
                <CheckCircle size={64} className="text-green-500" />
            </motion.div>
            <h3 className="text-2xl font-bold text-gray-800">Your link is ready!</h3>
            
            <div className="w-full p-3 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-between gap-2">
                <Link size={20} className="text-gray-400 flex-shrink-0 ml-2" />
                <span className="font-mono text-indigo-600 truncate">{generatedLink}</span>
                <button onClick={copyToClipboard} className="bg-gray-800 text-white px-4 py-2 rounded-full font-semibold hover:bg-gray-900 transition-colors flex-shrink-0">
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>

            {/* Email Section */}
            <div className="w-full space-y-3">
                <div className="flex items-center gap-2">
                    <div className="flex-1">
                        <input
                            type="email"
                            placeholder="Enter customer email to send payment link"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="w-full px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            disabled={sendingEmail}
                        />
                    </div>
                </div>
                <button 
                    onClick={sendEmailToCustomer}
                    disabled={sendingEmail || emailSent}
                    className={`w-full font-semibold py-3 rounded-full transition-colors flex items-center justify-center gap-2 ${
                        emailSent 
                            ? 'bg-green-500 text-white cursor-not-allowed' 
                            : sendingEmail 
                                ? 'bg-blue-400 text-white cursor-not-allowed' 
                                : 'bg-blue-500 text-white hover:bg-blue-600'
                    }`}
                >
                    {sendingEmail ? (
                        <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            Sending...
                        </>
                    ) : emailSent ? (
                        <>
                            <CheckCircle size={18}/>
                            Email Sent!
                        </>
                    ) : (
                        <>
                            <Send size={18}/> Send Email
                        </>
                    )}
                </button>
            </div>

            {/* Share Section */}
            <div className="relative group w-full">
                <button className="w-full bg-gray-200 text-gray-800 font-semibold py-3 px-6 rounded-full hover:bg-gray-300 transition-colors flex items-center justify-center gap-2">
                    <Share2 size={18}/> Share on Social Media
                </button>
                <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 bg-white border border-gray-200 rounded-2xl shadow-lg p-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none group-hover:pointer-events-auto">
                    <a href={shareUrl('facebook')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-lg"><Facebook size={20}/> Facebook</a>
                    <a href={shareUrl('instagram')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-lg"><Instagram size={20}/> Instagram</a>
                    <a href={shareUrl('messenger')} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-2 hover:bg-gray-100 rounded-lg"><MessageSquare size={20}/> Messenger</a>
                </div>
            </div>
            
            <p className="text-xs text-gray-500">You can send this link directly to your customer via email or share it on social media.</p>
        </div>
    );
}; 