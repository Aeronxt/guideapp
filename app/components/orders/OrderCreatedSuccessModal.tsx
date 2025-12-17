'use client'

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useBottomNav } from '@/contexts/BottomNavContext';

interface OrderCreatedSuccessModalProps {
  isOpen: boolean;
  orderCount: number;
  customerName?: string;
  onClose: () => void;
}

export const OrderCreatedSuccessModal: React.FC<OrderCreatedSuccessModalProps> = ({
  isOpen,
  orderCount,
  customerName,
  onClose,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { setHideBottomNav } = useBottomNav();
  const [mounted, setMounted] = useState(false);
  const [progress, setProgress] = useState(0);

  // Ensure component is mounted before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Hide bottom nav when modal opens - run immediately
  useEffect(() => {
    if (isOpen) {
      // Hide immediately when modal is open
      setHideBottomNav(true);
      return () => {
        // Restore when modal closes
        setHideBottomNav(false);
      };
    }
  }, [isOpen, setHideBottomNav]);

  // Play sound when modal opens
  useEffect(() => {
    if (isOpen && typeof window !== 'undefined') {
      try {
        // Create audio element if it doesn't exist
        if (!audioRef.current) {
          audioRef.current = new Audio('/new-notification-021-370045.mp3');
          audioRef.current.volume = 0.7; // Set volume to 70%
        }
        
        // Reset and play the sound
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch((error) => {
          console.error('Error playing notification sound:', error);
        });
      } catch (error) {
        console.error('Error initializing audio:', error);
      }
    }
  }, [isOpen]);

  // Progress bar animation and auto close after 5 seconds
  useEffect(() => {
    if (isOpen) {
      setProgress(0);
      const startTime = Date.now();
      const duration = 5000; // 5 seconds
      
      const updateProgress = () => {
        const elapsed = Date.now() - startTime;
        const newProgress = Math.min((elapsed / duration) * 100, 100);
        setProgress(newProgress);
        
        if (newProgress < 100) {
          requestAnimationFrame(updateProgress);
        }
      };
      
      const frameId = requestAnimationFrame(updateProgress);
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      
      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(timer);
      };
    } else {
      setProgress(0);
    }
  }, [isOpen, onClose]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  if (!mounted) return null;

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop - Topmost layer (above everything including bottom nav) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/20 dark:bg-black/40 backdrop-blur-sm"
            style={{ zIndex: 999999 }}
            onClick={onClose}
          />
          
          {/* Slide-up Modal - Topmost layer (above everything including bottom nav) */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ 
              type: 'spring', 
              damping: 25, 
              stiffness: 300,
              mass: 0.8
            }}
            className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-3xl shadow-2xl pt-safe border-t border-gray-200 dark:border-gray-700"
            style={{
              zIndex: 999999,
              paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
              borderTopLeftRadius: '1.5rem',
              borderTopRightRadius: '1.5rem',
            }}
          >
            <div className="px-6 pt-4 pb-12">
              {/* Close button */}
              <div className="flex justify-end mb-2">
                <button
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                </button>
              </div>

              {/* Progress bar */}
              <div className="w-1/3 mx-auto h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-8">
                <motion.div
                  className="h-full bg-green-500 dark:bg-green-600 rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.1, ease: 'linear' }}
                />
              </div>
              
              {/* Success content */}
              <div className="flex flex-col items-center justify-center text-center space-y-4">
                {/* Simple green tick */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 200,
                    damping: 15,
                    delay: 0.1,
                  }}
                >
                  <Check className="w-16 h-16 text-green-500 dark:text-green-400" strokeWidth={3} />
                </motion.div>
                
                {/* Success message */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.3 }}
                  className="space-y-2"
                >
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    Order{orderCount > 1 ? 's' : ''} created successfully
                  </h3>
                  {customerName && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {orderCount} order{orderCount > 1 ? 's' : ''} for {customerName}
                    </p>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  // Render in portal at document.body level for topmost stacking context
  return typeof window !== 'undefined' && createPortal(modalContent, document.body);
};



