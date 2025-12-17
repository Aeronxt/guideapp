'use client'

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ChevronLeft, 
  Building, 
  Phone, 
  MapPin,
  Check
} from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Badge } from '@/app/components/ui/badge';

interface MobileSupplierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
  formData: {
    supplier_name: string;
    supplier_type: string;
    contact_person: string;
    email: string;
    phone: string;
    address: string;
    website: string;
    notes: string;
    status: string;
  };
  setFormData: React.Dispatch<React.SetStateAction<{
    supplier_name: string;
    supplier_type: string;
    contact_person: string;
    email: string;
    phone: string;
    address: string;
    website: string;
    notes: string;
    status: string;
  }>>;
  editingSupplier: any;
  supplierTypes: string[];
  statusOptions: Array<{ value: string; label: string; color: string }>;
}

type Step = 'basic' | 'contact' | 'details' | 'review';

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const MobileSupplierModal: React.FC<MobileSupplierModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  editingSupplier,
  supplierTypes,
  statusOptions
}) => {
  const [step, setStep] = useState<Step>('basic');
  const inputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    if (isOpen) {
      setStep('basic');
    }
  }, [isOpen]);

  const handleNext = () => {
    if (step === 'basic' && formData.supplier_name && formData.supplier_type) {
      setTimeout(() => setStep('contact'), 50);
    } else if (step === 'contact') {
      setTimeout(() => setStep('details'), 50);
    } else if (step === 'details') {
      setTimeout(() => setStep('review'), 50);
    }
  };

  const handleBack = () => {
    if (step === 'review') setTimeout(() => setStep('details'), 50);
    else if (step === 'details') setTimeout(() => setStep('contact'), 50);
    else if (step === 'contact') setTimeout(() => setStep('basic'), 50);
  };

  const canProceed = () => {
    if (step === 'basic') {
      return formData.supplier_name.trim().length > 0 && formData.supplier_type;
    }
    return true;
  };

  const getStepNumber = () => {
    const steps: Step[] = ['basic', 'contact', 'details', 'review'];
    return steps.indexOf(step) + 1;
  };

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  if (!mounted || typeof document === 'undefined') return null;

  const modalContent = (
    <AnimatePresence mode="wait">
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-[9998]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            className="fixed inset-x-0 bottom-0 bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl z-[9999] flex flex-col pt-safe"
            style={{ height: '90vh', fontFamily: 'Aeonik Pro, sans-serif' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={swiftTransition}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-4 bg-[#f5f5f5] dark:bg-gray-900">
              <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
            </div>

            {/* Header */}
            <div className="sticky top-0 bg-[#f5f5f5] dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 rounded-t-3xl z-10">
              <div className="flex items-center justify-between p-4">
                <button 
                  onClick={step !== 'basic' ? handleBack : onClose} 
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full"
                >
                  {step !== 'basic' ? <ChevronLeft className="w-6 h-6 text-gray-900 dark:text-white" /> : <X className="w-6 h-6 text-gray-900 dark:text-white" />}
                </button>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
                </h2>
                <div className="w-10 flex items-center justify-center">
                  <span className="text-sm text-gray-500 dark:text-gray-400">{getStepNumber()}/4</span>
                </div>
              </div>
              
              {/* Step Indicator */}
              <div className="flex items-center gap-1 pb-4 px-4">
                {['basic', 'contact', 'details', 'review'].map((s, idx) => (
                  <motion.div 
                    key={s}
                    className={`h-1 flex-1 rounded-full transition-all ${
                      ['basic', 'contact', 'details', 'review'].indexOf(step) >= idx ? 'bg-black dark:bg-white' : 'bg-gray-200 dark:bg-gray-700'
                    }`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ['basic', 'contact', 'details', 'review'].indexOf(step) >= idx ? 1 : 0.3 }}
                    transition={{ duration: 0.3 }}
                  />
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 pb-24">
              <AnimatePresence mode="wait">
                {/* Basic Info Step */}
                {step === 'basic' && (
                  <motion.div
                    key="basic"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={swiftTransition}
                    className="space-y-6"
                  >
                    <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Building className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Basic Information</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm">Let's start with the supplier details</p>
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Supplier Name *</Label>
                      <Input
                        ref={(el) => { inputRefs.current['supplier_name'] = el; }}
                        value={formData.supplier_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, supplier_name: e.target.value }))}
                        placeholder="Enter supplier name"
                        className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                        autoComplete="off"
                      />
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Supplier Type *</Label>
                      <Select 
                        value={formData.supplier_type} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, supplier_type: value }))}
                      >
                        <SelectTrigger className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white">
                          <SelectValue placeholder="Select supplier type" />
                        </SelectTrigger>
                        <SelectContent className="z-[99999]">
                          {supplierTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </motion.div>
                )}

                {/* Contact Info Step */}
                {step === 'contact' && (
                  <motion.div
                    key="contact"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={swiftTransition}
                    className="space-y-6"
                  >
                    <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-green-50 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Phone className="w-8 h-8 text-green-600 dark:text-green-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Contact Information</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm">How can we reach this supplier?</p>
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Contact Person</Label>
                      <Input
                        ref={(el) => { inputRefs.current['contact_person'] = el; }}
                        value={formData.contact_person}
                        onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                        placeholder="Contact person name"
                        className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                        autoComplete="off"
                      />
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Email</Label>
                      <Input
                        ref={(el) => { inputRefs.current['email'] = el; }}
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="supplier@example.com"
                        className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                        autoComplete="off"
                      />
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Phone</Label>
                      <Input
                        ref={(el) => { inputRefs.current['phone'] = el; }}
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="Phone number"
                        className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                        autoComplete="off"
                      />
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Website</Label>
                      <Input
                        ref={(el) => { inputRefs.current['website'] = el; }}
                        value={formData.website}
                        onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                        placeholder="https://supplier-website.com"
                        className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                        autoComplete="off"
                      />
                    </div>
                  </motion.div>
                )}

                {/* Details Step */}
                {step === 'details' && (
                  <motion.div
                    key="details"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={swiftTransition}
                    className="space-y-6"
                  >
                    <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-purple-50 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <MapPin className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Additional Details</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm">Location and notes</p>
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Address</Label>
                      <Textarea
                        value={formData.address}
                        onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                        placeholder="Supplier address"
                        rows={3}
                        className="text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 resize-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                      />
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Status</Label>
                      <Select 
                        value={formData.status} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                      >
                        <SelectTrigger className="h-12 text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="z-[99999]">
                          {statusOptions.map((status) => (
                            <SelectItem key={status.value} value={status.value}>
                              {status.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-base font-medium mb-2 block text-gray-900 dark:text-white">Notes</Label>
                      <Textarea
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        placeholder="Additional notes about this supplier"
                        rows={4}
                        className="text-base rounded-xl bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-800 resize-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                      />
                    </div>
                  </motion.div>
                )}

                {/* Review Step */}
                {step === 'review' && (
                  <motion.div
                    key="review"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={swiftTransition}
                    className="space-y-6"
                  >
                    <div className="text-center mb-8">
                      <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Check className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Review & Confirm</h3>
                      <p className="text-gray-600 dark:text-gray-400 text-sm">Please review the supplier details</p>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-5 space-y-4">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Supplier Name</p>
                        <p className="font-semibold text-gray-900 dark:text-white">{formData.supplier_name}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Type</p>
                        <p className="font-semibold text-gray-900 dark:text-white">{formData.supplier_type}</p>
                      </div>
                      {formData.contact_person && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Contact Person</p>
                          <p className="font-semibold text-gray-900 dark:text-white">{formData.contact_person}</p>
                        </div>
                      )}
                      {formData.email && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Email</p>
                          <p className="font-semibold text-gray-900 dark:text-white">{formData.email}</p>
                        </div>
                      )}
                      {formData.phone && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Phone</p>
                          <p className="font-semibold text-gray-900 dark:text-white">{formData.phone}</p>
                        </div>
                      )}
                      {formData.website && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Website</p>
                          <p className="font-semibold text-gray-900 dark:text-white">{formData.website}</p>
                        </div>
                      )}
                      {formData.address && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Address</p>
                          <p className="font-semibold text-gray-900 dark:text-white">{formData.address}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 font-medium">Status</p>
                        <Badge className={statusOptions.find(s => s.value === formData.status)?.color}>
                          {statusOptions.find(s => s.value === formData.status)?.label}
                        </Badge>
                      </div>
                      {formData.notes && (
                        <div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 font-medium">Notes</p>
                          <p className="text-sm text-gray-700 dark:text-gray-300">{formData.notes}</p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-[#f5f5f5] dark:bg-gray-900 p-4 pb-safe">
              {step !== 'review' ? (
                <motion.button
                  onClick={handleNext}
                  disabled={!canProceed()}
                  className={`w-full h-12 text-base font-medium rounded-full ${
                    canProceed() 
                      ? 'bg-black dark:bg-white text-white dark:text-gray-900' 
                      : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                  }`}
                  whileTap={canProceed() ? { scale: 0.98 } : {}}
                >
                  Continue
                </motion.button>
              ) : (
                <motion.button
                  onClick={onSubmit}
                  className="w-full h-12 text-base font-medium bg-black dark:bg-white text-white dark:text-gray-900 rounded-full"
                  whileTap={{ scale: 0.98 }}
                >
                  {editingSupplier ? 'Update Supplier' : 'Add Supplier'}
                </motion.button>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return document.body ? createPortal(modalContent, document.body) : null;
};

