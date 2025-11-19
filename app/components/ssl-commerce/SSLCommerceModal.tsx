'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';

interface SSLCommerceModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStatus: boolean;
  onStatusChange: (enabled: boolean) => void;
}

// --- ICONS ---

// Close (X) Icon
const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-gray-600">
    <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

// Aspect Logo
const AspectLogo = () => (
    <img src="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/public//Black%20and%20Green%20Typographical%20Green%20Energy%20Logo.png" alt="Aspect Logo" className="h-12 w-12 object-contain" />
);

// SSL Commerz Logo
const IntegrationPartnerIcon = () => (
    <img src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//images.jfif" alt="SSL Commerz Logo" className="h-12 w-12 object-contain" />
);

// Back Arrow Icon
const ArrowLeftIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2">
        <line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline>
    </svg>
);

// --- ANIMATED DOTS ---
const AnimatedDot = () => {
  const size = Math.random() * 3.5 + 1.5;
  const duration = Math.random() * 2 + 3;
  const delay = Math.random() * 5;
  const top = Math.random() * 100;
  const color = Math.random() > 0.4 ? 'bg-purple-400' : 'bg-pink-300';
  const opacity = Math.random() * 0.6 + 0.3;

  const style = {
    width: `${size}px`, height: `${size}px`, top: `${top}%`,
    animation: `flow ${duration}s linear ${delay}s infinite`,
  };
  return <div className={`absolute rounded-full ${color}`} style={{...style, opacity: opacity}}></div>;
};

// --- FORM INPUT COMPONENT ---
interface FormInputProps {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const FormInput: React.FC<FormInputProps> = ({ id, label, type = 'text', placeholder, value, onChange }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 text-left">{label}</label>
        <div className="mt-1">
            <input
                type={type}
                name={id}
                id={id}
                value={value}
                onChange={onChange}
                className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
                placeholder={placeholder}
            />
        </div>
    </div>
);

export const SSLCommerceModal: React.FC<SSLCommerceModalProps> = ({
  isOpen,
  onClose,
  currentStatus,
  onStatusChange
}) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isEnabled, setIsEnabled] = useState(currentStatus);
  const [storeId, setStoreId] = useState('');
  const [storePassword, setStorePassword] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [dots, setDots] = useState<number[]>([]);
  const [view, setView] = useState('initial'); // 'initial' or 'form'
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    setIsEnabled(currentStatus);
    setShowModal(isOpen);
    if (isOpen && profile?.brand_id) {
      fetchSSLCommerceConfig();
      const newDots = Array.from({ length: 100 }, (_, i) => i);
      setDots(newDots);
    }
  }, [currentStatus, isOpen, profile?.brand_id]);

  const handleClose = () => {
    setShowModal(false);
    // Reset view to initial after a short delay to allow animation to finish
    setTimeout(() => {
      setView('initial');
      onClose();
    }, 300);
  }

  const handleConnectClick = () => {
    setDirection(1);
    setView('form');
  };

  const handleBackClick = () => {
    setDirection(-1);
    setView('initial');
  };

  const fetchSSLCommerceConfig = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching payment methods:', error);
        return;
      }

      if (paymentMethods?.api_keys?.ssl_commerce) {
        const config = paymentMethods.api_keys.ssl_commerce;
        setStoreId(config.store_id || '');
        setStorePassword(config.store_password || '');
        // Always live mode - no sandbox option
      }
    } catch (error) {
      console.error('Error fetching SSL Commerce config:', error);
    }
  };

  const handleSave = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "User profile or brand not found.",
        variant: "destructive"
      });
      return;
    }

    if (!storeId.trim() || !storePassword.trim()) {
      toast({
        title: "Missing Configuration",
        description: "Please provide both Store ID and Store Password to enable SSL Commerce.",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Check if payment_methods record exists
      const { data: existing, error: fetchError } = await (supabase as any)
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      // Prepare the update data
      const existingApiKeys = existing?.api_keys || {};
      let updateData: any = {
        ssl_commerce: true // Always enabled when saving
      };

      // Add SSL Commerce configuration (always live mode)
      updateData.api_keys = {
        ...existingApiKeys,
        ssl_commerce: {
          store_id: storeId.trim(),
          store_password: storePassword.trim(),
          is_live: true // Always live mode
        }
      };

      let result;
      if (existing) {
        // Update existing record
        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .update(updateData)
          .eq('brand_id', profile.brand_id)
          .select()
          .single();

        if (error) throw error;
        result = data;
      } else {
        // Create new record
        const insertData = {
          brand_id: profile.brand_id,
          shopify: false,
          paypal: false,
          bkash: false,
          nagad: false,
          pathaopay: false,
          stripe: false,
          ssl_commerce: true, // Always enabled when saving
          api_keys: updateData.api_keys
        };

        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .insert(insertData)
          .select()
          .single();

        if (error) throw error;
        result = data;
      }

      onStatusChange(true); // Always true since we're always enabling
      toast({
        title: "SSL Commerce Configuration Updated",
        description: "SSL Commerce payment method has been enabled successfully in live mode.",
      });
      handleClose();

    } catch (error: any) {
      console.error('Error updating SSL Commerce config:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update SSL Commerce configuration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  if (!showModal) {
    return null;
  }

  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: '0%',
      opacity: 1,
    },
    exit: (direction: number) => ({
      x: direction < 0 ? '100%' : '-100%',
      opacity: 0,
    }),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center w-full h-full font-sans pt-safe" style={{background: 'rgba(50, 40, 80, 0.6)'}}>
      <style>{`@keyframes flow { 0% { transform: translateX(0px) scale(0.5); opacity: 0; } 50% { opacity: 1; transform: scale(1); } 100% { transform: translateX(200px) scale(0.5); opacity: 0; } }`}</style>
      
      {/* Main modal container with dynamic height */}
      <motion.div 
        className="relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl" 
        style={{
            backgroundColor: '#fbfaff',
            backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)',
            backgroundSize: '25px 25px'
        }}
        initial={false}
        animate={{ height: view === 'form' ? '460px' : '500px' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <button onClick={handleClose} className="absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400" aria-label="Close modal">
          <XIcon />
        </button>

        <AnimatePresence initial={false} custom={direction}>
          {view === 'initial' && (
            <motion.div
              key="initial"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
              className="absolute w-full h-full p-8 pb-10 pt-10 flex flex-col items-center text-center justify-center"
            >
              {/* Main content wrapper */}
              <div className="w-full">
                <div className="relative flex items-center justify-center w-full mb-8">
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border border-gray-200/70 shadow-lg"><AspectLogo /></div>
                  <div className="w-12"></div>
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border border-gray-200/70 shadow-lg p-2"><IntegrationPartnerIcon /></div>
                  <div className="absolute left-1/2 -translate-x-1/2 w-[200px] h-full">{dots.map(id => <AnimatedDot key={id} />)}</div>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Connect to SSL Commerz</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto" style={{ opacity: 0.7 }}>To start accepting payments, connect your SSL Commerz account. This will allow Spensit to process transactions securely.</p>
              </div>
              {/* Bottom buttons wrapper */}
              <div className="w-full flex flex-col items-center mt-10">
                <button onClick={handleConnectClick} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-60 transition-all duration-300 ease-in-out transform hover:scale-105">Connect to SSL Commerz</button>
                <button onClick={handleClose} className="mt-5 text-sm text-gray-500 hover:text-gray-700 focus:outline-none">Not now</button>
              </div>
            </motion.div>
          )}

          {view === 'form' && (
            <motion.div
              key="form"
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }}
              className="absolute w-full h-full p-8 pt-10 flex flex-col"
            >
              <div className="text-center mb-6">
                  <h2 className="text-xl font-bold text-gray-900">SSL Commerz Configuration</h2>
                  <p className="mt-1 text-sm text-gray-500 max-w-xs mx-auto" style={{ opacity: 0.7 }}>Enter your SSL Commerz store credentials (Live Mode).</p>
              </div>
              <div className="space-y-4 flex-grow overflow-y-auto pr-2">
                  <FormInput 
                    id="storeId" 
                    label="Store ID" 
                    placeholder="Enter your Store ID"
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                  />
                  <FormInput 
                    id="storePassword" 
                    label="Store Password" 
                    type="password" 
                    placeholder="Enter your Store Password"
                    value={storePassword}
                    onChange={(e) => setStorePassword(e.target.value)}
                  />
              </div>
               <div className="w-full mt-6 flex flex-col items-center pt-4 border-t border-gray-200">
                <button 
                  onClick={handleSave}
                  disabled={loading || !storeId.trim() || !storePassword.trim()}
                  className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-60 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block" />
                      Connecting...
                    </>
                  ) : (
                    'Save & Connect'
                  )}
                </button>
                <button onClick={handleBackClick} className="mt-4 flex items-center text-sm text-gray-500 hover:text-gray-700 focus:outline-none"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}; 