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
import { useTheme } from '@/contexts/ThemeContext';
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
  onIntegrationClick?: (integration: Integration) => void;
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
  currency,
  onIntegrationClick
}) => {
  const { t } = useLanguage();
  const router = useRouter();
  const { theme, mode, getThemeVideoPath } = useTheme();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'payment' | 'shipping'>('all');
  
  // Check if theme video is active
  const videoPath = getThemeVideoPath(theme);
  const hasThemeBackground = videoPath && theme !== 'none';
  const isDarkMode = mode === 'dark';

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
    <div className={`fixed inset-0 flex flex-col ${hasThemeBackground ? 'bg-transparent' : (isDarkMode ? 'bg-black' : 'bg-gray-50')}`} style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Header */}
      <motion.div 
        className="bg-transparent px-4 pt-6 pb-4"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={swiftTransition}
        style={{ paddingTop: 'calc(47px + env(safe-area-inset-top))' }}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <motion.button
              onClick={() => router.push('/dashboard')}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 active:bg-gray-200 dark:active:bg-gray-700"
              whileTap={{ scale: 0.95 }}
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </motion.button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{t('tools.title')}</h1>
          </div>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {t('tools.integrationsDescription')}
        </p>
      </motion.div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
        
        {/* General Settings Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...swiftTransition, delay: 0.1 }}
          onClick={onGeneralSettings}
          className="bg-white dark:bg-gray-800 rounded-3xl p-5 shadow-sm active:scale-[0.98] transition-transform cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Settings className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 dark:text-white text-base">{t('tools.generalSettings')}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{t('tools.currency')}: {currency}</p>
            </div>
            <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500" />
          </div>
        </motion.div>

        {/* Integrations Section */}
        <div className="pt-2">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-3 px-1">
            {t('tools.integrations')}
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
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
                onClick={() => {
                  if (onIntegrationClick) {
                    onIntegrationClick(integration);
                  } else {
                    integration.onConnect();
                  }
                }}
                className={cn(
                  "bg-white dark:bg-gray-800 rounded-3xl p-4 shadow-sm active:scale-[0.98] transition-transform cursor-pointer",
                  integration.className
                )}
              >
                <div className="flex items-center gap-4">
                  {/* Integration Icon */}
                  <div className="w-14 h-14 rounded-2xl bg-gray-50 dark:bg-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                    <img
                      src={integration.icon}
                      alt={integration.name}
                      className="w-10 h-10 object-contain"
                    />
                  </div>
                  
                  {/* Integration Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 dark:text-white text-base truncate">
                        {integration.name}
                      </h3>
                      {integration.isConnected && (
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                          <Check className="w-3 h-3 text-white" />
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                      {integration.description}
                    </p>
                  </div>

                  {/* Status Indicator */}
                  <div className="flex-shrink-0">
                    {integration.isConnected ? (
                      <div className="px-3 py-1.5 rounded-full bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-medium">
                        {t('tools.active')}
                      </div>
                    ) : (
                      <div className="px-3 py-1.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-medium">
                        {t('tools.setup')}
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
            <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-4">
              <Globe className="w-8 h-8 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-gray-500 dark:text-gray-400">{t('tools.noIntegrationsFound')}</p>
          </motion.div>
        )}

        <div className="h-6" /> {/* Bottom spacing */}
      </div>
    </div>
  );
};

