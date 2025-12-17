'use client'

import React from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/contexts/ThemeContext';

interface SlideUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const SlideUpModal: React.FC<SlideUpModalProps> = ({
  isOpen,
  onClose,
  children,
  title
}) => {
  const { mode } = useTheme();
  const isDarkMode = mode === 'dark';
  const y = useMotionValue(0);
  const opacity = useTransform(y, [0, 200], [1, 0.5]);

  const handleDragEnd = (event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 150) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black z-[9998]"
            onClick={onClose}
          />

          {/* Slide-up Modal */}
          <motion.div
            className={cn(
              "fixed bottom-0 left-0 right-0 z-[9999]",
              "rounded-t-3xl shadow-2xl",
              "max-h-[90vh] flex flex-col",
              isDarkMode ? "bg-gray-900" : "bg-white"
            )}
            style={{
              paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
              y,
              opacity
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={swiftTransition}
            drag="y"
            dragConstraints={{ top: 0, bottom: 300 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-4">
              <motion.div
                className={cn(
                  "w-12 h-1.5 rounded-full",
                  isDarkMode ? "bg-gray-700" : "bg-gray-300"
                )}
                whileHover={{ backgroundColor: isDarkMode ? '#4b5563' : '#9ca3af', scale: 1.1 }}
              />
            </div>

            {/* Header */}
            {title && (
              <div className="px-6 pb-4 flex items-center justify-between">
                <h2 className={cn(
                  "text-2xl font-bold",
                  isDarkMode ? "text-white" : "text-gray-900"
                )}>
                  {title}
                </h2>
                <motion.button
                  onClick={onClose}
                  className={cn(
                    "p-2 rounded-full",
                    isDarkMode 
                      ? "hover:bg-gray-800 active:bg-gray-700" 
                      : "hover:bg-gray-100 active:bg-gray-200"
                  )}
                  whileTap={{ scale: 0.95 }}
                >
                  <X className={cn(
                    "w-5 h-5",
                    isDarkMode ? "text-gray-300" : "text-gray-600"
                  )} />
                </motion.button>
              </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

