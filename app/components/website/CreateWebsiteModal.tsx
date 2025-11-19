'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Globe, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/app/components/ui/button';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

interface CreateWebsiteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const swiftTransition = {
  type: "spring" as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6
};

export const CreateWebsiteModal: React.FC<CreateWebsiteModalProps> = ({
  isOpen,
  onClose
}) => {
  const { profile } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleCreateWebsite = async () => {
    setLoading(true);

    try {
      // Open website builder URL directly
      const buildUrl = 'https://my.spensit.com/spensbuild';

      console.log('Opening website builder URL:', buildUrl);

      // Open URL in iOS in-app browser or regular browser
      if (Capacitor.isNativePlatform()) {
        await Browser.open({
          url: buildUrl,
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        });
      } else {
        // Fallback for web - open in new tab
        if (typeof window !== 'undefined') {
          window.open(buildUrl, '_blank');
        }
      }

      onClose();
    } catch (error: any) {
      console.error('Error opening website builder:', error);
      toast({
        title: "Error",
        description: "Failed to open website builder. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={swiftTransition}
            className="fixed inset-0 bg-black/50 z-[9998]"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={swiftTransition}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 relative">
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-full transition-colors"
                disabled={loading}
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>

              {/* Content */}
              <div className="text-center pt-4">
                <div className="flex justify-center mb-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center">
                    <Globe className="w-8 h-8 text-white" />
                  </div>
                </div>

                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Create Your Free Website
                </h2>

                <p className="text-gray-600 mb-6">
                  You don't have a website yet. Click the button below to create your free website and start building your online presence.
                </p>

                <Button
                  onClick={handleCreateWebsite}
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-semibold shadow-lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Globe className="w-5 h-5 mr-2" />
                      Create Your Free Website
                    </>
                  )}
                </Button>

                <p className="text-xs text-gray-400 mt-4">
                  You will be redirected to Spensit Websites
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

