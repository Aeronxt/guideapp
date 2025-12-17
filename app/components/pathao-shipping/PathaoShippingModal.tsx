'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface PathaoShippingModalProps {
  onClose: () => void;
  onSuccess: () => void;
  slideUp?: boolean;
}

// --- ICONS ---

// Close (X) Icon
const XIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 text-gray-600">
    <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

// Aspect Logo - Updated
const AspectLogo = () => (
    <img src="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/public//Black%20and%20Green%20Typographical%20Green%20Energy%20Logo.png" alt="Aspect Logo" className="h-12 w-12 object-contain" />
);

// Pathao Courier / Delivery Icon - Updated
const CourierIcon = () => (
    <img src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png" alt="Pathao Courier Logo" className="h-12 w-12 object-contain" />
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

export const PathaoShippingModal: React.FC<PathaoShippingModalProps> = ({ onClose, onSuccess, slideUp = false }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { mode } = useTheme();
  const isDarkMode = mode === 'dark';
  const [selectedOption, setSelectedOption] = useState<'api' | 'manual' | null>(null);
  const [apiKey, setApiKey] = useState(''); // User's client_id
  const [apiSecret, setApiSecret] = useState(''); // User's client_secret
  const [username, setUsername] = useState(''); // User's username
  const [password, setPassword] = useState(''); // User's password
  const [storeId, setStoreId] = useState(''); // User's store ID
  const [baseUrl, setBaseUrl] = useState('https://api-hermes.pathao.com'); // Production base URL
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(true);
  const [dots, setDots] = useState<number[]>([]);
  const [view, setView] = useState('initial'); // 'initial' or 'form'

  useEffect(() => {
    const newDots = Array.from({ length: 100 }, (_, i) => i);
    setDots(newDots);
  }, []);

  const handleOptionSelect = (option: 'api' | 'manual') => {
    setSelectedOption(option);
    if (option === 'api') {
      // Always use production URL
      setBaseUrl('https://api-hermes.pathao.com');
    }
  };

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
    setSelectedOption('api'); // Set to API integration when connecting
  };

  const handleBackClick = () => {
    setDirection(-1);
    setView('initial');
  };

  const handleConfirm = async () => {
    // Since we're only showing API form, automatically set to 'api'
    const currentOption = selectedOption || 'api';
    
    if (!apiKey.trim() || !apiSecret.trim() || !username.trim() || !password.trim() || !storeId.trim()) {
      toast({
        title: "Error",
        description: "Please enter valid API credentials including username, password, and store ID.",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand information not found. Please ensure you are logged in properly.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      console.log('=== PATHAO CONFIGURATION START ===');
      console.log('Brand ID:', profile.brand_id);
      console.log('Selected Option:', currentOption);
      
      // Get existing shipping record
      console.log('Fetching existing shipping configuration...');
      const { data: existing, error: fetchError } = await supabase
        .from('shipping')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .maybeSingle(); // Use maybeSingle to avoid error if no record exists

      if (fetchError) {
        console.error('Error fetching existing config:', fetchError);
        throw new Error(`Failed to fetch existing configuration: ${fetchError.message}`);
      }

      console.log('Existing shipping config:', existing);

      // Prepare credentials and update data
      const pathaoCredentials = currentOption === 'api' ? {
        type: 'api',
        api_key: apiKey.trim(), // This is client_id for Pathao
        api_secret: apiSecret.trim(), // This is client_secret for Pathao
        username: username.trim(),
        password: password.trim(),
        store_id: storeId.trim(),
        base_url: baseUrl.trim(),
        grant_type: 'password'
      } : {
        type: 'manual'
      };

      console.log('Pathao credentials prepared:', { 
        type: pathaoCredentials.type, 
        hasApiKey: !!pathaoCredentials.api_key,
        hasApiSecret: !!pathaoCredentials.api_secret,
        hasUsername: !!pathaoCredentials.username,
        hasPassword: !!pathaoCredentials.password,
        baseUrl: pathaoCredentials.base_url
      });

      // Prepare the full credentials object
      const existingCredentials = (existing?.credentials || {}) as Record<string, any>;
      const fullCredentials = {
        ...existingCredentials,
        pathao: pathaoCredentials
      };

      const updateData = {
        pathao_courier: true,
        credentials: fullCredentials,
        updated_at: new Date().toISOString()
      };

      console.log('Update data prepared:', {
        pathao_courier: updateData.pathao_courier,
        hasCredentials: !!updateData.credentials,
        credentialsKeys: Object.keys(updateData.credentials || {}),
        updated_at: updateData.updated_at
      });

      let result;
      if (existing) {
        // Update existing record
        console.log('Updating existing shipping record...');
        const { data, error } = await supabase
          .from('shipping')
          .update(updateData)
          .eq('brand_id', profile.brand_id)
          .select()
          .single();
        
        if (error) {
          console.error('Update error:', error);
          throw new Error(`Failed to update configuration: ${error.message}`);
        }
        result = data;
        console.log('Update successful:', result);
      } else {
        // Create new record
        console.log('Creating new shipping record...');
        const insertData = {
          brand_id: profile.brand_id,
          ...updateData
        };
        
        console.log('Insert data:', insertData);
        
        const { data, error } = await supabase
          .from('shipping')
          .insert(insertData)
          .select()
          .single();
        
        if (error) {
          console.error('Insert error:', error);
          throw new Error(`Failed to create configuration: ${error.message}`);
        }
        result = data;
        console.log('Insert successful:', result);
      }

      console.log('=== PATHAO CONFIGURATION SUCCESS ===');
      console.log('Final result:', result);

      toast({
        title: "Success",
        description: "Pathao Courier has been configured successfully!",
        variant: "default"
      });

      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('=== PATHAO CONFIGURATION ERROR ===');
      console.error('Error details:', error);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
      
      toast({
        title: "Configuration Failed",
        description: error.message || "Failed to save Pathao Courier configuration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const [direction, setDirection] = useState(1);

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

  const modalContent = (
    <>
      <style>{`@keyframes flow { 0% { transform: translateX(0px) scale(0.5); opacity: 0; } 50% { opacity: 1; transform: scale(1); } 100% { transform: translateX(200px) scale(0.5); opacity: 0; } }`}</style>
      
      {/* Main modal container with dynamic height */}
      <motion.div 
        className={slideUp ? "relative w-full overflow-hidden" : "relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl"} 
        style={slideUp ? {} : {
            backgroundColor: '#fbfaff',
            backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)',
            backgroundSize: '25px 25px'
        }}
        initial={false}
        animate={{ height: slideUp ? 'auto' : (view === 'form' ? '560px' : '420px') }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {!slideUp && (
        <button onClick={handleClose} className="absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400" aria-label="Close modal">
          <XIcon />
        </button>
        )}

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
              className={slideUp ? "w-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center" : "absolute w-full h-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center"}
            >
              {/* Main content wrapper */}
              <div className="w-full">
                <div className="relative flex items-center justify-center w-full mb-6">
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border border-gray-200/70 shadow-lg"><AspectLogo /></div>
                  <div className="w-12"></div>
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border border-gray-200/70 shadow-lg p-2"><CourierIcon /></div>
                  <div className="absolute left-1/2 -translate-x-1/2 w-[200px] h-full">{dots.map(id => <AnimatedDot key={id} />)}</div>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Connect to Pathao Courier</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto" style={{ opacity: 0.7 }}>To start managing your shipments, connect your Pathao Courier account. This will allow Spensit to create and track Pathao Courier deliveries.</p>
              </div>
              {/* Bottom buttons wrapper */}
              <div className="w-full flex flex-col items-center mt-6">
                <button onClick={handleConnectClick} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-60 transition-all duration-300 ease-in-out transform hover:scale-105">Connect to Pathao</button>
                <button onClick={handleClose} className="mt-3 text-sm text-gray-500 hover:text-gray-700 focus:outline-none">Not now</button>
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
              className={slideUp ? "w-full p-6 pt-6 flex flex-col" : "absolute w-full h-full p-6 pt-6 flex flex-col"}
            >
              <div className="text-center mb-4">
                  <h2 className="text-xl font-bold text-gray-900">API Credentials</h2>
                  <p className="mt-1 text-sm text-gray-500 max-w-xs mx-auto" style={{ opacity: 0.7 }}>Enter your Pathao Courier API credentials to enable automated shipping.</p>
              </div>
              <div className="space-y-4 flex-grow overflow-y-auto pr-2">
                  <FormInput 
                    id="clientId" 
                    label="Client ID" 
                    placeholder="Enter your Client ID"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                  <FormInput 
                    id="clientSecret" 
                    label="Client Secret" 
                    type="password" 
                    placeholder="Enter your Client Secret"
                    value={apiSecret}
                    onChange={(e) => setApiSecret(e.target.value)}
                  />
                  <FormInput 
                    id="username" 
                    label="Username" 
                    placeholder="Enter your username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                  <FormInput 
                    id="password" 
                    label="Password" 
                    type="password" 
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <FormInput 
                    id="storeId" 
                    label="Store ID" 
                    placeholder="Enter your Store ID"
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                  />
                  <FormInput 
                    id="baseUrl" 
                    label="Base URL" 
                    placeholder="e.g., https://api.pathao.com"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                  />
              </div>
               <div className="w-full mt-6 flex flex-col items-center pt-4 border-t border-gray-200">
                <button 
                  onClick={handleConfirm}
                  disabled={isLoading || (!apiKey.trim() || !apiSecret.trim() || !username.trim() || !password.trim() || !storeId.trim())}
                  className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-60 transition-all duration-300 ease-in-out transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block" />
                      Connecting...
                    </>
                  ) : (
                    'Connect to Production'
                  )}
                </button>
                <button onClick={handleBackClick} className="mt-4 flex items-center text-sm text-gray-500 hover:text-gray-700 focus:outline-none"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );

  if (slideUp) {
    return (
      <>
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.6 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 bg-black backdrop-blur-sm"
          style={{ zIndex: 10001 }}
          onClick={handleClose}
        />
        
        {/* Slide-up Modal */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 400, damping: 25, mass: 0.6 }}
          className={cn(
            "fixed bottom-0 left-0 right-0 rounded-t-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden",
            isDarkMode ? "bg-gray-900" : "bg-white"
          )}
          style={{
            zIndex: 10002,
            paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
            ...(isDarkMode ? {} : {
              backgroundColor: '#fbfaff',
              backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)',
              backgroundSize: '25px 25px'
            })
          }}
        >
          {/* Drag Handle */}
          <div className="flex justify-center pt-3 pb-4">
            <div className={cn("w-12 h-1.5 rounded-full", isDarkMode ? "bg-gray-700" : "bg-gray-300")} />
          </div>
          
          {/* Close Button */}
          <button 
            onClick={handleClose} 
            className={cn(
              "absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-gray-400",
              isDarkMode 
                ? "bg-gray-800 hover:bg-gray-700" 
                : "bg-gray-100 hover:bg-gray-200"
            )} 
            aria-label="Close modal"
          >
            <XIcon />
          </button>

          {/* Content */}
          <div className="flex-1 overflow-y-auto relative" style={{ minHeight: view === 'form' ? '560px' : '420px' }}>
            {modalContent}
          </div>
        </motion.div>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center w-full h-full font-sans" style={{background: 'rgba(50, 40, 80, 0.6)'}}>
      <div className="w-full max-w-md">
        {modalContent}
      </div>
    </div>
  );
};