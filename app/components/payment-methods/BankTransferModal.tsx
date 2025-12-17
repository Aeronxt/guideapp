'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useTheme } from '@/contexts/ThemeContext';
import { cn } from '@/lib/utils';

interface BankTransferModalProps {
  onClose: () => void;
  onSuccess: () => void;
  slideUp?: boolean;
}

interface BankDetails {
  country: string;
  // Australia
  bsb?: string;
  accountNumber?: string;
  accountName?: string;
  // Bangladesh
  bankName?: string;
  // Worldwide
  swiftCode?: string;
  branchCode?: string;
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

// Bank Transfer Logo
const IntegrationPartnerIcon = () => (
    <img src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//symbols.png" alt="Bank Transfer Logo" className="h-12 w-12 object-contain" />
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
export const BankTransferModal: React.FC<BankTransferModalProps> = ({ onClose, onSuccess, slideUp = false }) => {
  const { toast } = useToast();
  const { profile } = useAuth();
  const { mode } = useTheme();
  const isDarkMode = mode === 'dark';
  const [showModal, setShowModal] = useState(true);
  const [dots, setDots] = useState<number[]>([]);
  const [view, setView] = useState('initial'); // 'initial', 'countryChoice', 'formAustralia', 'formBangladesh', 'formWorldwide'
  const [direction, setDirection] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  
  // Form data
  const [bankDetails, setBankDetails] = useState<BankDetails>({
    country: '',
    bsb: '',
    accountNumber: '',
    accountName: '',
    bankName: '',
    swiftCode: '',
    branchCode: ''
  });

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

  const updateBankDetail = (field: keyof BankDetails, value: string) => {
    setBankDetails(prev => ({ ...prev, [field]: value }));
  };

  const handleSaveDetails = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "No brand ID found. Please try again.",
        variant: "destructive"
      });
      return;
    }

    // Validate required fields based on country
    let isValid = true;
    let errorMessage = '';

    if (bankDetails.country === 'australia') {
      if (!bankDetails.bsb || !bankDetails.accountNumber || !bankDetails.accountName) {
        isValid = false;
        errorMessage = 'Please fill in all required fields for Australian bank account.';
      }
    } else if (bankDetails.country === 'bangladesh') {
      if (!bankDetails.accountNumber || !bankDetails.accountName || !bankDetails.bankName) {
        isValid = false;
        errorMessage = 'Please fill in all required fields for Bangladeshi bank account.';
      }
    } else if (bankDetails.country === 'worldwide') {
      if (!bankDetails.swiftCode || !bankDetails.accountNumber || !bankDetails.accountName || !bankDetails.bankName) {
        isValid = false;
        errorMessage = 'Please fill in all required fields for worldwide bank account.';
      }
    }

    if (!isValid) {
      toast({
        title: "Validation Error",
        description: errorMessage,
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
        bank_transfer: true,
        bank_details: bankDetails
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
        description: "Bank Transfer has been configured successfully!",
        variant: "default"
      });

      onSuccess();
      handleClose();
    } catch (error) {
      console.error('Error saving Bank Transfer configuration:', error);
      toast({
        title: "Error",
        description: "Failed to save Bank Transfer configuration. Please try again.",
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

  const handleNavigate = (targetView: string, dir: number) => {
    setDirection(dir);
    setView(targetView);
  };
  
  const getModalHeight = () => {
      switch(view) {
          case 'initial': return '420px';
          case 'countryChoice': return '420px';
          case 'formAustralia': return '440px';
          case 'formBangladesh': return '440px';
          case 'formWorldwide': return '600px';
          default: return '420px';
      }
  }

  const modalContent = (
    <>
      <style>{`@keyframes flow { 0% { transform: translateX(0px) scale(0.5); opacity: 0; } 50% { opacity: 1; transform: scale(1); } 100% { transform: translateX(200px) scale(0.5); opacity: 0; } }`}</style>
      
      <motion.div 
        className={slideUp ? "relative w-full overflow-hidden" : "relative w-full max-w-md overflow-hidden bg-white rounded-3xl shadow-2xl"} 
        style={slideUp ? {} : { backgroundColor: '#fbfaff', backgroundImage: 'radial-gradient(circle at 1px 1px, #00000010 1px, transparent 0)', backgroundSize: '25px 25px' }}
        initial={false}
        animate={{ height: slideUp ? 'auto' : getModalHeight() }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        {!slideUp && (
        <button onClick={handleClose} className="absolute top-5 right-5 z-20 flex items-center justify-center w-9 h-9 bg-gray-100 rounded-full hover:bg-gray-200" aria-label="Close modal"><XIcon /></button>
        )}

        <AnimatePresence initial={false} custom={direction}>
          {view === 'initial' && (
            <motion.div key="initial" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center" : "absolute w-full h-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center"}>
              <div className="w-full">
                <div className="relative flex items-center justify-center w-full mb-6">
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border"><AspectLogo /></div>
                  <div className="w-12"></div>
                  <div className="z-10 flex items-center justify-center w-[84px] h-[84px] bg-white rounded-2xl border p-2"><IntegrationPartnerIcon /></div>
                  <div className="absolute left-1/2 -translate-x-1/2 w-[200px] h-full">{dots.map(id => <AnimatedDot key={id} />)}</div>
                </div>
                <h2 className="text-xl font-bold text-gray-900">Connect for Bank Transfer</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">Customers can transfer you through their Bank Account but requires manual validation by your team.</p>
              </div>
              <div className="w-full flex flex-col items-center mt-6">
                <button onClick={() => handleNavigate('countryChoice', 1)} className="w-full max-w-xs h-12 px-6 text-white font-semibold bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full shadow-lg">Enter Bank Details</button>
                <button onClick={handleClose} className="mt-3 text-sm text-gray-500 hover:text-gray-700">Not now</button>
              </div>
            </motion.div>
          )}

          {view === 'countryChoice' && (
            <motion.div key="countryChoice" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center" : "absolute w-full h-full p-6 pb-6 pt-6 flex flex-col items-center text-center justify-center"}>
              <div className="w-full">
                <h2 className="text-xl font-bold text-gray-900">Choose Bank Country</h2>
                <p className="mt-2 text-base text-gray-500 max-w-xs mx-auto opacity-70">Select the country where your bank account is located.</p>
              </div>
              <div className="w-full flex flex-col items-center space-y-4 my-8">
                <button onClick={() => { handleNavigate('formAustralia', 1); updateBankDetail('country', 'australia'); }} className="w-full max-w-xs h-12 px-6 text-purple-700 font-semibold bg-purple-100 border border-purple-200 rounded-full shadow-sm">Australia</button>
                <button onClick={() => { handleNavigate('formBangladesh', 1); updateBankDetail('country', 'bangladesh'); }} className="w-full max-w-xs h-12 px-6 text-purple-700 font-semibold bg-purple-100 border border-purple-200 rounded-full shadow-sm">Bangladesh</button>
                <button onClick={() => { handleNavigate('formWorldwide', 1); updateBankDetail('country', 'worldwide'); }} className="w-full max-w-xs h-12 px-6 text-purple-700 font-semibold bg-purple-100 border border-purple-200 rounded-full shadow-sm">Worldwide</button>
              </div>
              <button onClick={() => handleNavigate('initial', -1)} className="flex items-center text-sm text-gray-500 hover:text-gray-700"><ArrowLeftIcon/> Back</button>
            </motion.div>
          )}

          {view === 'formAustralia' && (
            <motion.div key="formAustralia" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pt-6 flex flex-col" : "absolute w-full h-full p-6 pt-6 flex flex-col"}>
              <div className="text-center mb-6"><h2 className="text-xl font-bold text-gray-900">Australian Bank Details</h2></div>
              <div className="space-y-4 flex-grow">
                <FormInput 
                  id="bsb" 
                  label="BSB" 
                  placeholder="e.g., 000-000" 
                  value={bankDetails.bsb || ''} 
                  onChange={(value) => updateBankDetail('bsb', value)} 
                />
                <FormInput 
                  id="accNumber" 
                  label="Account Number" 
                  placeholder="Enter account number" 
                  value={bankDetails.accountNumber || ''} 
                  onChange={(value) => updateBankDetail('accountNumber', value)} 
                />
                <FormInput 
                  id="accName" 
                  label="Account Name" 
                  placeholder="Enter account name" 
                  value={bankDetails.accountName || ''} 
                  onChange={(value) => updateBankDetail('accountName', value)} 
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
                <button onClick={() => handleNavigate('countryChoice', -1)} className="mt-4 flex items-center text-sm text-gray-500"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}

          {view === 'formBangladesh' && (
            <motion.div key="formBangladesh" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pt-6 flex flex-col" : "absolute w-full h-full p-6 pt-6 flex flex-col"}>
              <div className="text-center mb-6"><h2 className="text-xl font-bold text-gray-900">Bangladeshi Bank Details</h2></div>
              <div className="space-y-4 flex-grow">
                <FormInput 
                  id="accNumberBD" 
                  label="Account Number" 
                  placeholder="Enter account number" 
                  value={bankDetails.accountNumber || ''} 
                  onChange={(value) => updateBankDetail('accountNumber', value)} 
                />
                <FormInput 
                  id="accNameBD" 
                  label="Account Name" 
                  placeholder="Enter account name" 
                  value={bankDetails.accountName || ''} 
                  onChange={(value) => updateBankDetail('accountName', value)} 
                />
                <FormInput 
                  id="bankNameBD" 
                  label="Bank Name" 
                  placeholder="Enter bank name" 
                  value={bankDetails.bankName || ''} 
                  onChange={(value) => updateBankDetail('bankName', value)} 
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
                <button onClick={() => handleNavigate('countryChoice', -1)} className="mt-4 flex items-center text-sm text-gray-500"><ArrowLeftIcon/> Back</button>
              </div>
            </motion.div>
          )}
          
          {view === 'formWorldwide' && (
            <motion.div key="formWorldwide" custom={direction} variants={variants} initial="enter" animate="center" exit="exit" transition={{ x: { type: 'spring', stiffness: 300, damping: 30 }, opacity: { duration: 0.2 } }} className={slideUp ? "w-full p-6 pt-6 flex flex-col" : "absolute w-full h-full p-6 pt-6 flex flex-col"}>
              <div className="text-center mb-6"><h2 className="text-xl font-bold text-gray-900">Worldwide Bank Details</h2></div>
              <div className="space-y-4 flex-grow overflow-y-auto pr-2">
                <FormInput 
                  id="swift" 
                  label="Swift Code" 
                  placeholder="Enter Swift/BIC code" 
                  value={bankDetails.swiftCode || ''} 
                  onChange={(value) => updateBankDetail('swiftCode', value)} 
                />
                <FormInput 
                  id="branchCode" 
                  label="Branch Code" 
                  placeholder="Enter branch code" 
                  value={bankDetails.branchCode || ''} 
                  onChange={(value) => updateBankDetail('branchCode', value)} 
                />
                <FormInput 
                  id="accNumberWW" 
                  label="Account Number" 
                  placeholder="Enter account number" 
                  value={bankDetails.accountNumber || ''} 
                  onChange={(value) => updateBankDetail('accountNumber', value)} 
                />
                <FormInput 
                  id="accNameWW" 
                  label="Account Name" 
                  placeholder="Enter account name" 
                  value={bankDetails.accountName || ''} 
                  onChange={(value) => updateBankDetail('accountName', value)} 
                />
                <FormInput 
                  id="bankNameWW" 
                  label="Bank Name" 
                  placeholder="Enter bank name" 
                  value={bankDetails.bankName || ''} 
                  onChange={(value) => updateBankDetail('bankName', value)} 
                />
                <FormInput 
                  id="countryWW" 
                  label="Country" 
                  placeholder="Enter country name" 
                  value={bankDetails.country === 'worldwide' ? '' : bankDetails.country} 
                  onChange={(value) => updateBankDetail('country', value)} 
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
                <button onClick={() => handleNavigate('countryChoice', -1)} className="mt-4 flex items-center text-sm text-gray-500"><ArrowLeftIcon/> Back</button>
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
            <XIcon />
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
}