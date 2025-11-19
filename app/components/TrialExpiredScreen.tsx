'use client';

import React from 'react';
import { AlertCircle, CreditCard, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface TrialExpiredScreenProps {
  daysExpired?: number;
}

export function TrialExpiredScreen({ daysExpired = 0 }: TrialExpiredScreenProps) {

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 md:p-12 text-center"
      >
        {/* Icon */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="flex justify-center mb-6"
        >
          <div className="bg-red-100 rounded-full p-6">
            <AlertCircle className="w-16 h-16 text-red-600" />
          </div>
        </motion.div>

        {/* Title */}
        <motion.h1
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="text-3xl md:text-4xl font-bold text-gray-900 mb-4"
        >
          Your Account Has Been Deactivated
        </motion.h1>

        {/* Message */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="text-lg text-gray-600 mb-8 max-w-md mx-auto"
        >
          Visit Manage Account to activate your account and continue using Spensit.
        </motion.p>

        {/* CTA Button */}
        <motion.button
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.4 }}
          onClick={() => window.open('https://my.spensit.com/settings', '_blank')}
          className="relative w-full md:w-auto px-10 py-4 bg-black text-white font-semibold rounded-full hover:bg-gray-900 transition-all flex items-center justify-center gap-3 mx-auto shadow-lg hover:shadow-xl group overflow-hidden"
        >
          <CreditCard className="w-5 h-5 relative z-10" />
          <span className="relative z-10">Manage Account</span>
          <motion.div
            animate={{ x: [0, 5, 0] }}
            transition={{ 
              duration: 1.5, 
              repeat: Infinity, 
              ease: "easeInOut" 
            }}
            className="relative z-10"
          >
            <ArrowRight className="w-5 h-5" />
          </motion.div>
          {/* Shimmer effect */}
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "linear",
              delay: 0.5
            }}
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
          />
        </motion.button>

        {/* Support Link */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.4 }}
          className="mt-6 text-sm text-gray-500"
        >
          Need help?{' '}
          <a
            href="https://spensit.com/contactus"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline font-medium"
          >
            Contact Support
          </a>
        </motion.p>
      </motion.div>
    </div>
  );
}

