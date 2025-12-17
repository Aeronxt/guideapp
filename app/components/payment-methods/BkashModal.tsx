'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface BkashModalProps {
  onClose: () => void;
  onSuccess: () => void;
  slideUp?: boolean;
}

// --- ICONS ---

// Close (X) Icon
const XIcon = ({ isDarkMode }: { isDarkMode?: boolean }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("h-5 w-5", isDarkMode ? "text-gray-300" : "text-gray-600")}>
    <line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

// Aspect Logo
const AspectLogo = () => (
    <img src="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/public//Black%20and%20Green%20Typographical%20Green%20Energy%20Logo.png" alt="Aspect Logo" className="h-12 w-12 object-contain" />
);

// bKash Logo
const IntegrationPartnerIcon = () => (
    <img src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//bkash-logo-free-vector.jpg" alt="bKash Logo" className="h-12 w-12 object-contain" />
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
  error?: string;
}

const FormInput: React.FC<FormInputProps & { isDarkMode?: boolean }> = ({ id, label, type = 'text', placeholder, value, onChange, error, isDarkMode }) => (
    <div>
        <label htmlFor={id} className={cn("block text-sm font-medium text-left", isDarkMode ? "text-gray-300" : "text-gray-700")}>{label}</label>
        <div className="mt-1">
            <input
                type={type}
                name={id}
                id={id}
                value={value}
                onChange={onChange}
                className={cn(
                    "block w-full px-3 py-2 border rounded-md shadow-sm placeholder-gray-400 focus:outline-none sm:text-sm",
                    isDarkMode ? "bg-gray-800 text-white" : "bg-white text-gray-900",
                    error 
                        ? 'border-red-500 focus:ring-red-500 focus:border-red-500' 
                        : isDarkMode 
                            ? 'border-gray-700 focus:ring-purple-500 focus:border-purple-500'
                            : 'border-gray-300 focus:ring-purple-500 focus:border-purple-500'
                )}
                placeholder={placeholder}
            />
        </div>
        {error && <p className={cn("mt-1 text-xs text-left", isDarkMode ? "text-red-400" : "text-red-600")}>{error}</p>}
    </div>
);

export const BkashModal: React.FC<BkashModalProps> = ({ onClose, onSuccess, slideUp = false }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { mode } = useTheme();
  const isDarkMode = mode === 'dark';
  const [selectedOption, setSelectedOption] = useState<'send-money' | 'api' | null>(null);
  const [bkashNumber, setBkashNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showModal, setShowModal] = useState(true);
  const [dots, setDots] = useState<number[]>([]);
  const [view, setView] = useState('initial'); // 'initial', 'choice', 'apiForm', 'sendMoneyForm'
  const [direction, setDirection] = useState(1);
  const [phoneError, setPhoneError] = useState('');

  useEffect(() => {
    const newDots = Array.from({ length: 100 }, (_, i) => i);
    setDots(newDots);
  }, []);

  const handleClose = () => {
    setShowModal(false);
    setTimeout(() => {
      setView('initial');
      onClose();
    }, 300);
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^0-9]/g, ''); // Allow only numbers
    setBkashNumber(value);

    if (!value.startsWith('01')) {
        setPhoneError('Number must start with "01".');
    } else if (value.length !== 11) {
        setPhoneError('Number must be exactly 11 digits.');
    } else {
        setPhoneError('');
    }
  };

  const handleNavigate = (targetView: string, dir: number) => {
    setDirection(dir);
    setView(targetView);
  };

  const getModalHeight = () => {
      switch(view) {
          case 'initial': return '420px';
          case 'choice': return '420px';
          case 'apiForm': return '400px';
          case 'sendMoneyForm': return '400px';
          default: return '420px';
      }
  }

  const handleOptionSelect = (option: 'send-money' | 'api') => {
    if (option === 'api') {
      toast({
        title: "Coming Soon",
        description: "API-based integration is not available yet.",
        variant: "default"
      });
      return;
    }
    setSelectedOption(option);
  };

  const handleConfirm = async () => {
    if (!bkashNumber.trim() || phoneError) {
      toast({
        title: "Error",
        description: phoneError || "Please enter a valid Bkash number.",
        variant: "destructive"
      });
      return;
    }

    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand information not found.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Get existing payment methods record
      const { data: existing, error: fetchError } = await (supabase as any)
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      // Prepare update data
      const updateData = {
        bkash: true,
        bkashsendmoneyno: bkashNumber.replace(/\s+/g, '')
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
        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .insert({
            brand_id: profile.brand_id,
            ...updateData
          })
          .select()
          .single();
        
        if (error) throw error;
        result = data;
      }

      toast({
        title: "Success",
        description: "Bkash Send Money has been configured successfully!",
        variant: "default"
      });

      onSuccess();
      handleClose();
    } catch (error) {
      console.error('Error saving Bkash configuration:', error);
      toast({
        title: "Error",
        description: "Failed to save Bkash configuration. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!showModal) {
    return null;
  }

  const variants = {
    enter: (dir: number) => ({ x: dir > 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: '0%', opacity: 1 },
    exit: (dir: number) => ({ x: dir < 0 ? '100%' : '-100%', opacity: 0 }),
  };

  const modalContent = (
    <>
      <style>{`@keyframes flow { 0% { transform: translateX(0px) scale(0.5); opacity: 0; } 50% { opacity: 1; transform: scale(1); } 100% { transform: translateX(200px) scale(0.5); opacity: 0; } }`}</style>
      
      <motion.div 
        className={cn(
          slideUp ? "relative w-full overflow-hidden" : "relative w-full max-w-md overflow-hidden rounded-3xl shadow-2xl",
          isDarkMode ? "bg-gray-900" : "bg-white"
        )} 
        style={slideUp ? {} : (isDarkMode ? {} : { backgroundColor: '#fbfaff', backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)', backgroundSize: '25px 25px' })}
        initial={false}
        animate={{ height: slideUp ? 'auto' : getModalHeight() }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {!slideUp && (
          <button onClick={handleClose} className={cn("absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 rounded-full", isDarkMode ? "bg-gray-800 hover:bg-gray-700" : "bg-gray-100 hover:bg-gray-200")} aria-label="Close modal"><XIcon isDarkMode={isDarkMode} /></button>
        )}

        <AnimatePresence initial={false} custom={direction}>
          {view === 'initial' && (
            <motion.div key="initial" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center" : "absolute w-full h-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center"}>
              <div className="w-full">
                <div className="relative flex items-center justify-center w-full mb-6">
                  <div className={cn("z-10 flex items-center justify-center w-[84px] h-[84px] rounded-2xl border", isDarkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200")}><AspectLogo /></div>
                  <div className="w-12"></div>
                  <div className={cn("z-10 flex items-center justify-center w-[84px] h-[84px] rounded-2xl border p-2", isDarkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200")}><IntegrationPartnerIcon /></div>
                  <div className="absolute left-1/2 -translate-x-1/2 w-[200px] h-full">{dots.map(id => <AnimatedDot key={id} />)}</div>
                </div>
                <h2 className={cn("text-xl font-bold", isDarkMode ? "text-white" : "text-gray-900")}>Connect to bKash</h2>
                <p className={cn("mt-2 text-base max-w-xs mx-auto opacity-70", isDarkMode ? "text-gray-300" : "text-gray-500")}>To start accepting payments, connect your bKash account. This will allow Spensit to process transactions securely.</p>
              </div>
              <div className="w-full flex flex-col items-center mt-6">
                <button onClick={() => handleNavigate('choice', 1)} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg">Connect to bKash</button>
                <button onClick={handleClose} className={cn("mt-3 text-sm", isDarkMode ? "text-gray-400 hover:text-gray-300" : "text-gray-500 hover:text-gray-700")}>Not now</button>
              </div>
            </motion.div>
          )}

          {view === 'choice' && (
            <motion.div key="choice" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center" : "absolute w-full h-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center"}>
              <div className="w-full">
                <h2 className={cn("text-xl font-bold", isDarkMode ? "text-white" : "text-gray-900")}>Choose Integration Type</h2>
                <p className={cn("mt-2 text-base max-w-xs mx-auto opacity-70", isDarkMode ? "text-gray-300" : "text-gray-500")}>How would you like to connect to bKash?</p>
              </div>
              <div className="w-full flex flex-col items-center space-y-4 my-6">
                <button onClick={() => { handleNavigate('sendMoneyForm', 1); setSelectedOption('send-money'); }} className={cn("w-full max-w-xs h-12 px-6 font-semibold border rounded-full shadow-sm", isDarkMode ? "text-purple-300 bg-purple-900/30 border-purple-700" : "text-purple-700 bg-purple-100 border-purple-200")}>bKash Send Money</button>
                <button onClick={() => handleOptionSelect('api')} className={cn("w-full max-w-xs h-12 px-6 font-semibold border rounded-full shadow-sm opacity-60 cursor-not-allowed", isDarkMode ? "text-gray-400 bg-gray-800 border-gray-700" : "text-gray-700 bg-gray-100 border-gray-200")}>bKash API (Coming Soon)</button>
              </div>
              <button onClick={() => handleNavigate('initial', -1)} className={cn("flex items-center text-sm", isDarkMode ? "text-gray-400 hover:text-gray-300" : "text-gray-500 hover:text-gray-700")}><ArrowLeftIcon/> Back</button>
            </motion.div>
          )}

          {view === 'sendMoneyForm' && (
            <motion.div key="sendMoneyForm" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pt-6 flex flex-col" : "absolute w-full h-full p-6 pt-6 flex flex-col"}>
              <div className="text-center mb-4">
                <h2 className={cn("text-xl font-bold", isDarkMode ? "text-white" : "text-gray-900")}>bKash Send Money</h2>
                <p className={cn("mt-1 text-sm max-w-xs mx-auto opacity-70", isDarkMode ? "text-gray-300" : "text-gray-500")}>Enter the phone number to enable Send Money.</p>
              </div>
              <div className="space-y-4 flex-grow">
                <FormInput 
                  id="phoneNumber" 
                  label="Phone Number" 
                  placeholder="01XXXXXXXXX" 
                  value={bkashNumber} 
                  onChange={handlePhoneChange} 
                  error={phoneError} 
                  isDarkMode={isDarkMode}
                />
              </div>
              <div className={cn("w-full mt-6 flex flex-col items-center pt-4 border-t", isDarkMode ? "border-gray-700" : "border-gray-200")}>
                <button 
                  onClick={handleConfirm}
                  disabled={!!phoneError || !bkashNumber || isLoading} 
                  className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2 inline-block" />
                      Connecting...
                    </>
                  ) : (
                    'Save & Connect'
                  )}
                </button>
                <button onClick={() => handleNavigate('choice', -1)} className={cn("mt-4 flex items-center text-sm", isDarkMode ? "text-gray-400" : "text-gray-500")}><ArrowLeftIcon/> Back</button>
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
              "absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 rounded-full",
              isDarkMode 
                ? "bg-gray-800 hover:bg-gray-700" 
                : "bg-gray-100 hover:bg-gray-200"
            )} 
            aria-label="Close modal"
          >
            <XIcon isDarkMode={isDarkMode} />
          </button>

          {/* Content */}
          <div className="flex-1 overflow-y-auto relative" style={{ minHeight: getModalHeight() }}>
            {modalContent}
          </div>
        </motion.div>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center w-full h-full font-sans pt-safe" style={{background: 'rgba(50, 40, 80, 0.6)'}}>
      <div className="w-full max-w-md">
        {modalContent}
      </div>
    </div>
  );
}; 