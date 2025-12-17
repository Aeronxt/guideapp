'use client'

import React, { useState } from 'react';
import { motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { ArrowLeft, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CURRENCY_OPTIONS, Currency } from '@/contexts/CurrencyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { ThemeSelector } from '@/app/components/settings/ThemeSelector';

interface MobileGeneralSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  currency: string;
  onCurrencyChange: (currency: Currency) => Promise<void>;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const MobileGeneralSettings: React.FC<MobileGeneralSettingsProps> = ({
  isOpen,
  onClose,
  currency,
  onCurrencyChange
}) => {
  const { theme, getThemeVideoPath } = useTheme();
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>(currency as Currency);
  const [isUpdating, setIsUpdating] = useState(false);
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';

  const x = useMotionValue(0);
  const opacity = useTransform(x, [0, 200], [1, 0.5]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 150) {
      onClose();
    }
  };

  const handleCurrencySelect = async (value: Currency) => {
    setSelectedCurrency(value);
    setIsUpdating(true);
    try {
      await onCurrencyChange(value);
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      className={`fixed inset-0 top-0 left-0 right-0 bottom-0 z-[9999] flex flex-col ${hasThemeBackground ? 'bg-transparent' : 'bg-gray-50'}`}
      style={{ 
        fontFamily: 'Aeonik Pro, sans-serif',
        width: '100vw',
        height: '100vh',
        margin: 0,
        padding: 0,
        x,
        opacity
      }}
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={swiftTransition}
      drag="x"
      dragConstraints={{ left: 0, right: 300 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
    >
      {/* Header */}
      <motion.div 
        className="bg-transparent"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        <div className="px-4 pt-6 pb-4">
          {/* Swipe indicator */}
          <div className="flex justify-center mb-3">
            <div className="w-10 h-1 bg-gray-300 rounded-full" />
          </div>
          <div className="flex items-center justify-between">
            <motion.button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-lg font-bold text-gray-900">General Settings</h1>
            <div className="w-10" />
          </div>
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.1 }}
          className="space-y-6"
        >
          {/* Currency Section */}
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-gray-900 mb-1">Currency</h3>
              <p className="text-sm text-gray-500">
                Select your preferred currency for displaying prices
              </p>
            </div>

            {/* Current Currency Display */}
            <div className="mb-4 p-4 bg-gray-50 rounded-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Current Currency</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {CURRENCY_OPTIONS.find(opt => opt.value === selectedCurrency)?.label || currency}
                  </p>
                </div>
                <div className="text-3xl">
                  {CURRENCY_OPTIONS.find(opt => opt.value === selectedCurrency)?.symbol}
                </div>
              </div>
            </div>

            {/* Currency Categories */}
            <div className="space-y-4">
              {['Major', 'Asian', 'European', 'Middle East', 'African', 'American', 'Other'].map((category) => {
                const categoryOptions = CURRENCY_OPTIONS.filter(opt => opt.category === category);
                if (categoryOptions.length === 0) return null;

                return (
                  <div key={category}>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-2">
                      {category} Currencies
                    </h4>
                    <div className="space-y-2">
                      {categoryOptions.map((option) => (
                        <motion.button
                          key={option.value}
                          onClick={() => handleCurrencySelect(option.value)}
                          className={cn(
                            "w-full flex items-center justify-between p-4 rounded-2xl transition-all",
                            selectedCurrency === option.value
                              ? "bg-black text-white"
                              : "bg-gray-50 text-gray-900 active:bg-gray-100"
                          )}
                          whileTap={{ scale: 0.98 }}
                          disabled={isUpdating}
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{option.symbol}</span>
                            <div className="text-left">
                              <p className={cn(
                                "font-medium text-sm",
                                selectedCurrency === option.value ? "text-white" : "text-gray-900"
                              )}>
                                {option.label}
                              </p>
                              <p className={cn(
                                "text-xs",
                                selectedCurrency === option.value ? "text-gray-300" : "text-gray-500"
                              )}>
                                {option.value}
                              </p>
                            </div>
                          </div>
                          {selectedCurrency === option.value && (
                            <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center">
                              <Check className="w-4 h-4 text-black" />
                            </div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Appearance / Theme Section */}
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-gray-900 mb-1">Appearance</h3>
              <p className="text-sm text-gray-500">
                Customize your dashboard background theme
              </p>
            </div>
            <ThemeSelector />
          </div>

          {/* Store Information Section */}
          <div className="bg-white rounded-3xl p-5 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-semibold text-gray-900 mb-1">Store Information</h3>
              <p className="text-sm text-gray-500">
                Manage your store's basic details
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500 mb-1">Store Name</p>
                <p className="text-sm font-medium text-gray-900">Your Store</p>
              </div>
              
              <div className="p-4 bg-gray-50 rounded-2xl">
                <p className="text-xs text-gray-500 mb-1">Default Currency</p>
                <p className="text-sm font-medium text-gray-900">
                  {CURRENCY_OPTIONS.find(opt => opt.value === selectedCurrency)?.label}
                </p>
              </div>
            </div>
          </div>

          <div className="h-6" /> {/* Bottom spacing */}
        </motion.div>
      </div>
    </motion.div>
  );
};

