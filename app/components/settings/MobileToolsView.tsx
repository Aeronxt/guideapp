'use client'

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft,
  Settings,
  ChevronRight,
  Check,
  X,
  Globe
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface Integration {
  icon: string;
  name: string;
  description: string;
  isConnected: boolean;
  onConnect: () => void;
  className?: string;
}

interface MobileToolsViewProps {
  onGeneralSettings: () => void;
  integrations: Integration[];
  currency: string;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const MobileToolsView: React.FC<MobileToolsViewProps> = ({
  onGeneralSettings,
  integrations,
  currency
}) => {
  const { t } = useLanguage();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'payment' | 'shipping'>('all');

  const categories = [
    { value: 'all', label: t('tools.all') },
    { value: 'payment', label: t('tools.payment') },
    { value: 'shipping', label: t('tools.shipping') }
  ];

  const getFilteredIntegrations = () => {
    if (selectedCategory === 'all') return integrations;
    
    const paymentNames = ['Cash', 'Bkash', 'Nagad', 'PathaoPay', 'SSL Commerce', 'Bank Transfer', 'PayID', 'Stripe', 'Paypal'];
    const shippingNames = ['Pathao Courier', 'Steadfast Courier'];
    
    if (selectedCategory === 'payment') {
      return integrations.filter(int => paymentNames.includes(int.name));
    }
    
    return integrations.filter(int => shippingNames.includes(int.name));
  };

  const filteredIntegrations = getFilteredIntegrations();

  return (
    <div className="fixed inset-0 bg-gray-50 flex flex-col" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
      >
        {/* Swipe indicator */}
        <div className="flex justify-center mb-3">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 active:bg-gray-200"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900">{t('tools.title')}</h1>
          </div>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          {t('tools.integrationsDescription')}
        </p>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((category) => (
            <motion.button
              key={category.value}
              onClick={() => setSelectedCategory(category.value as any)}
              className={cn(
                "px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-colors",
                selectedCategory === category.value
                  ? "bg-black text-white"
                  : "bg-white text-gray-600"
              )}
              whileTap={{ scale: 0.95 }}
            >
              {category.label}
            </motion.button>
          ))}
        </div>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
        
        {/* General Settings Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.1 }}
          onClick={onGeneralSettings}
          className="bg-white rounded-3xl p-5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Settings className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 text-base">General Settings</h3>
              <p className="text-sm text-gray-500 truncate">Currency: {currency}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400" />
          </div>
        </motion.div>

        {/* Integrations Section */}
        <div className="pt-2">
          <h2 className="text-lg font-bold text-gray-900 mb-3 px-1">
            Integrations
            <span className="text-sm font-normal text-gray-500 ml-2">
              ({filteredIntegrations.length})
            </span>
          </h2>

          <div className="space-y-3">
            {filteredIntegrations.map((integration, index) => (
              <motion.div
                key={integration.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...swiftTransition, delay: 0.15 + (index * 0.05) }}
                onClick={integration.onConnect}
                className={cn(
                  "bg-white rounded-3xl p-4 shadow-sm active:scale-[0.98] transition-transform cursor-pointer",
                  integration.className
                )}
              >
                <div className="flex items-center gap-4">
                  {/* Integration Icon */}
                  <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                    <img
                      src={integration.icon}
                      alt={integration.name}
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                  
                  {/* Integration Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 text-base truncate">
                        {integration.name}
                      </h3>
                      {integration.isConnected && (
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2">
                      {integration.description}
                    </p>
                  </div>

                  {/* Status Indicator */}
                  <div className="flex-shrink-0">
                    {integration.isConnected ? (
                      <div className="px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-xs font-medium">
                        Active
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">
                        Setup
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {filteredIntegrations.length === 0 && (
          <motion.div
            className="text-center py-12"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={swiftTransition}
          >
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
              <Globe className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500">No integrations found in this category</p>
          </motion.div>
        )}

        <div className="h-6" /> {/* Bottom spacing */}
      </div>
    </div>
  );
};

