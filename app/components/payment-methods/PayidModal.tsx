'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';

interface PayidModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

interface PayidDetails {
  type: string;
  value: string;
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

// PayID Logo
const IntegrationPartnerIcon = () => (
    <img src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//pay-id-logo-png_seeklogo-450734.png" alt="PayID Logo" className="h-12 w-12 object-contain" />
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
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}

const FormInput: React.FC<FormInputProps> = ({ id, label, placeholder, value, onChange }) => (
    <div>
        <label htmlFor={id} className="block text-sm font-medium text-gray-700 text-left">{label}</label>
        <div className="mt-1">
            <input
                type="text"
                name={id}
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm"
                placeholder={placeholder}
            />
        </div>
    </div>
);

// --- MAIN MODAL COMPONENT ---
export const PayidModal: React.FC<PayidModalProps> = ({ onClose, onSuccess }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const [showModal, setShowModal] = useState(true);
  const [dots, setDots] = useState<number[]>([]);
  const [view, setView] = useState('initial'); // 'initial', 'payIdChoice', 'formPayId'
  const [payIdType, setPayIdType] = useState<string | null>(null);
  const [direction, setDirection] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [payIdValue, setPayIdValue] = useState('');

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

  const handleNavigate = (targetView: string, dir: number) => {
    setDirection(dir);
    setView(targetView);
  };

  const handlePayIdSelect = (type: string) => {
      setPayIdType(type);
      setPayIdValue(''); // Reset value when changing type
      handleNavigate('formPayId', 1);
  }
  
  const getModalHeight = () => {
      switch(view) {
          case 'initial': return '520px';
          case 'payIdChoice': return '620px';
          case 'formPayId': return '460px';
          default: return '520px';
      }
  }
  
  const payIdOptions: Record<string, { label: string; placeholder: string }> = {
      'Phone Number': { label: 'Phone Number', placeholder: 'e.g., 0400 000 000' },
      'Email': { label: 'Email Address', placeholder: 'e.g., name@example.com' },
      'ABN': { label: 'ABN', placeholder: 'Enter Australian Business Number' },
      'Landline': { label: 'Landline Number', placeholder: 'e.g., 02 0000 0000' },
      'Org ID': { label: 'Organisation ID', placeholder: 'Enter Organisation ID' },
  }

  const handleSaveDetails = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "No brand ID found. Please try again.",
        variant: "destructive"
      });
      return;
    }

    if (!payIdType || !payIdValue.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid PayID value.",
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

      // Prepare PayID details
      const payidDetails: PayidDetails = {
        type: payIdType,
        value: payIdValue.trim()
      };

      // Prepare update data
      const updateData = {
        payid: true,
        payiddetails: payidDetails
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
        description: "PayID has been configured successfully!",
        variant: "default"
      });

      onSuccess();
      handleClose();
    } catch (error) {
      console.error('Error saving PayID configuration:', error);
      toast({
        title: "Error",
        description: "Failed to save PayID configuration. Please try again.",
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
                <h2 className="text-xl font-bold text-gray-900">Connect to PayID</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">PayID allows instant payments using a simple identifier like a phone number or email. This option is valid for Australia only and requires manual validation by your team.</p>
              </div>
              <div className="w-full flex flex-col items-center mt-10">
                <button onClick={() => handleNavigate('payIdChoice', 1)} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg">Enter PayID Details</button>
                <button onClick={handleClose} className="mt-5 text-sm text-gray-500 hover:text-gray-700">Not now</button>
              </div>
            </motion.div>
          )}

          {view === 'payIdChoice' && (
            <motion.div key="payIdChoice" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full p-8 pb-10 pt-10 flex flex-col items-center text-center justify-center">
              <div className="w-full">
                <h2 className="text-xl font-bold text-gray-900">Choose PayID Type</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">Select the type of PayID you want to add.</p>
              </div>
              <div className="w-full flex flex-col items-center space-y-3 my-6">
                {Object.keys(payIdOptions).map(type => (
                    <button key={type} onClick={() => handlePayIdSelect(type)} className="w-full max-w-xs h-12 px-6 text-purple-700 font-semibold bg-purple-100 border border-purple-200 rounded-full shadow-sm">{type}</button>
                ))}
              </div>
              <button onClick={() => handleNavigate('initial', -1)} className="flex items-center text-sm text-gray-500 hover:text-gray-700"><ArrowLeftIcon/> Back</button>
            </motion.div>
          )}

          {view === 'formPayId' && payIdType && (
            <motion.div key="formPayId" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className="absolute w-full h-full p-8 pt-10 flex flex-col">
              <div className="text-center mb-6"><h2 className="text-xl font-bold text-gray-900">Enter {payIdType}</h2></div>
              <div className="space-y-4 flex-grow">
                <FormInput 
                    id="payIdValue" 
                    label={payIdOptions[payIdType].label} 
                    placeholder={payIdOptions[payIdType].placeholder}
                    value={payIdValue}
                    onChange={setPayIdValue}
                />
              </div>
              <div className="w-full mt-6 flex flex-col items-center pt-4 border-t">
                <button 
                  onClick={handleSaveDetails}
                  disabled={isLoading}
                  className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg disabled:opacity-50"
                >
                  {isLoading ? 'Saving...' : 'Save Details'}
                </button>
                <button onClick={() => handleNavigate('payIdChoice', -1)} className="mt-4 flex items-center text-sm text-gray-500"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>
    </div>
  );
}