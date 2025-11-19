'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';

interface BkashModalProps {
  onClose: () => void;
  onSuccess: () => void;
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

const FormInput: React.FC<FormInputProps> = ({ id, label, type = 'text', placeholder, value, onChange, error }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 text-left">{label}</label>
        <div className="mt-1">
            <input
                type={type}
                name={id}
                id={id}
                value={value}
                onChange={onChange}
                className={`block w-full px-3 py-2 bg-white border rounded-md shadow-sm placeholder-gray-400 focus:outline-none sm:text-sm ${error ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 focus:ring-purple-500 focus:border-purple-500'}`}
                placeholder={placeholder}
            />
        </div>
        {error && <p className="mt-1 text-xs text-red-600 text-left">{error}</p>}
    </div>
);

export const BkashModal: React.FC<BkashModalProps> = ({ onClose, onSuccess }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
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
          case 'initial': return '500px';
          case 'choice': return '500px';
          case 'apiForm': return '480px';
          case 'sendMoneyForm': return '460px';
          default: return '500px';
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center w-full h-full font-sans pt-safe" style={{background: 'rgba(50, 40, 80, 0.6)'}}>
      <style>{`@keyframes flow { 0% { transform: translateX(0px) scale(0.5); opacity: 0; } 50% { opacity: 1; transform: scale(1); } 100% { transform: translateX(200px) scale(0.5); opacity: 0; } }`}</style>
      
      <motion.div 
        className="relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl" 
        style={{ backgroundColor: '#fbfaff', backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)', backgroundSize: '25px 25px' }}
        initial={false}
        animate={{ height: getModalHeight() }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <button onClick={handleClose} className="absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 bg-gray-100 rounded-full hover:bg-gray-200" aria-label="Close modal"><XIcon /></button>

        <AnimatePresence initial={false} custom={direction}>
          {view === 'initial' && (
            <motion.div key="initial" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full p-8 pb-10 pt-10 flex flex-col items-center text-center justify-center">
              <div className="w-full">
                <div className="relative flex items-center justify-center w-full mb-8">
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border"><AspectLogo /></div>
                  <div className="w-12"></div>
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border p-2"><IntegrationPartnerIcon /></div>
                  <div className="absolute left-1/2 -translate-x-1/2 w-[200px] h-full">{dots.map(id => <AnimatedDot key={id} />)}</div>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Connect to bKash</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">To start accepting payments, connect your bKash account. This will allow Spensit to process transactions securely.</p>
              </div>
              <div className="w-full flex flex-col items-center mt-10">
                <button onClick={() => handleNavigate('choice', 1)} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg">Connect to bKash</button>
                <button onClick={handleClose} className="mt-5 text-sm text-gray-500 hover:text-gray-700">Not now</button>
              </div>
            </motion.div>
          )}

          {view === 'choice' && (
            <motion.div key="choice" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full p-8 pb-10 pt-10 flex flex-col items-center text-center justify-center">
              <div className="w-full">
                <h2 className="text-xl font-bold text-gray-900">Choose Integration Type</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">How would you like to connect to bKash?</p>
              </div>
              <div className="w-full flex flex-col items-center space-y-4 my-8">
                <button onClick={() => { handleNavigate('sendMoneyForm', 1); setSelectedOption('send-money'); }} className="w-full max-w-xs h-12 px-6 text-purple-700 font-semibold bg-purple-100 border border-purple-200 rounded-full shadow-sm">bKash Send Money</button>
                <button onClick={() => handleOptionSelect('api')} className="w-full max-w-xs h-12 px-6 text-gray-700 font-semibold bg-gray-100 border border-gray-200 rounded-full shadow-sm opacity-60 cursor-not-allowed">bKash API (Coming Soon)</button>
              </div>
              <button onClick={() => handleNavigate('initial', -1)} className="flex items-center text-sm text-gray-500 hover:text-gray-700"><ArrowLeftIcon/> Back</button>
            </motion.div>
          )}

          {view === 'sendMoneyForm' && (
            <motion.div key="sendMoneyForm" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full p-8 pt-10 flex flex-col">
              <div className="text-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">bKash Send Money</h2>
                <p className="mt-1 text-sm text-gray-500 max-w-xs mx-auto opacity-70">Enter the phone number to enable Send Money.</p>
              </div>
              <div className="space-y-4 flex-grow">
                <FormInput 
                  id="phoneNumber" 
                  label="Phone Number" 
                  placeholder="01XXXXXXXXX" 
                  value={bkashNumber} 
                  onChange={handlePhoneChange} 
                  error={phoneError} 
                />
              </div>
              <div className="w-full mt-6 flex flex-col items-center pt-4 border-t">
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
                <button onClick={() => handleNavigate('choice', -1)} className="mt-4 flex items-center text-sm text-gray-500"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}; 