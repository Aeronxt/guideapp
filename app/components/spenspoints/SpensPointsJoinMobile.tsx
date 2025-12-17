'use client'

import React from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/components/ui/button';
import { ArrowLeft, FileText, Link2, Users, Coins, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';
import { useHapticFeedback } from '@/hooks/use-haptic-feedback';

interface SpensPointsJoinMobileProps {
  onJoinClick?: () => void;
}

const SpensPointsJoinMobile: React.FC<SpensPointsJoinMobileProps> = ({ 
  onJoinClick = () => console.log('Join clicked') 
}) => {
  const router = useRouter();
  const { triggerSuccess } = useHapticFeedback();

  const features = [
    {
      icon: FileText,
      title: 'Create Invoices',
      points: '+100 points'
    },
    {
      icon: Link2,
      title: 'Payment Links',
      points: '+120 points'
    },
    {
      icon: Users,
      title: 'Add Customers',
      points: '+140 points'
    }
  ];

  const handleBack = () => {
    router.push('/');
  };

  const handleJoin = async () => {
    // Trigger success haptic feedback
    await triggerSuccess();
    // Call the actual join handler
    onJoinClick();
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Revolut-style Gradient Header */}
      <div className="relative bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -ml-24 -mb-24" />
        
        {/* Back Button */}
        <div className="absolute top-12 left-6 z-20">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={handleBack}
            className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/20 transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Header Content */}
        <div className="relative z-10 px-6 pt-28 pb-16">
          {/* SpensPoints Icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="flex justify-center mb-6"
          >
            <div className="w-20 h-20 rounded-3xl bg-white/10 backdrop-blur-md flex items-center justify-center">
              <Coins className="w-10 h-10 text-white" />
            </div>
          </motion.div>

          {/* Title */}
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-3xl font-bold text-white text-center mb-3"
          >
            SpensPoints
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-white/90 text-center text-base max-w-xs mx-auto"
          >
            Earn points from your business activity
          </motion.p>
        </div>

        {/* Gradient fade to white */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-b from-transparent to-gray-50 dark:to-gray-900" />
      </div>

      {/* Content */}
      <div className="px-6 -mt-12 relative z-20 pb-32">
        {/* Features Grid */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm mb-6"
        >
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">How it works</h2>
          
          <div className="space-y-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <span className="text-gray-900 dark:text-white font-medium">{feature.title}</span>
                  </div>
                  <span className="text-indigo-600 dark:text-indigo-400 font-semibold">{feature.points}</span>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Benefits */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-3xl p-6 mb-6"
        >
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Benefits</h2>
          </div>
          
          <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
            <p className="flex items-center gap-2">
              <span className="text-indigo-600 dark:text-indigo-400">•</span>
              Redeem points for gift cards
            </p>
            <p className="flex items-center gap-2">
              <span className="text-indigo-600 dark:text-indigo-400">•</span>
              Get merchant discounts
            </p>
            <p className="flex items-center gap-2">
              <span className="text-indigo-600 dark:text-indigo-400">•</span>
              Unlock subscription discounts
            </p>
          </div>
        </motion.div>
      </div>

      {/* Fixed Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 p-6 z-20 border-t border-gray-100 dark:border-gray-800 pb-safe">
        <div className="relative backdrop-blur-xl bg-white/80 dark:bg-gray-800/80 rounded-3xl overflow-hidden shadow-2xl">
          {/* Blur fade gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/80 via-purple-600/80 to-blue-700/80 backdrop-blur-sm"></div>
          
          <Button 
            onClick={handleJoin}
            className="relative w-full bg-transparent text-white hover:bg-transparent rounded-3xl py-8 text-lg font-semibold shadow-lg"
          >
            Join SpensPoints
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SpensPointsJoinMobile;

