'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Check, 
  Image as ImageIcon, 
  CreditCard, 
  Package, 
  Link as LinkIcon, 
  ShoppingCart,
  Star,
  ChevronRight
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '@/hooks/use-onboarding';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

const swiftTransition = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 25,
  mass: 0.6,
};

interface Step {
  id: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  completed: boolean;
  action: () => void;
}

export function OnboardingModal() {
  const router = useRouter();
  const { user, profile, brand, planType: authPlanType } = useAuth();
  const isMobile = useIsMobile();
  const { onboarding, showOnboarding, updateStep, refresh } = useOnboarding();
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [startY, setStartY] = useState(0);
  const hasAttemptedOpenRef = useRef(false);
  const manuallyClosedRef = useRef(false);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [waitingForStepCompletion, setWaitingForStepCompletion] = useState(false);
  const previousOnboardingRef = useRef<typeof onboarding | null>(null);
  const [hasActivePlan, setHasActivePlan] = useState<boolean | null>(null);

  // Check for active plan type - don't show modal if no plan
  useEffect(() => {
    const checkPlanStatus = async () => {
      if (!profile?.brand_id) {
        setHasActivePlan(false);
        return;
      }

      try {
        // First check auth context planType
        if (authPlanType === 'Starter' || authPlanType === 'Professional') {
          setHasActivePlan(true);
          return;
        }

        // If no plan in auth context, check database directly
        const { data, error: queryError } = await (supabase as any)
          .from('newplanstatus')
          .select('plan_type, active')
          .eq('brand_id', profile.brand_id)
          .eq('active', true)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (queryError && queryError.code !== 'PGRST116') {
          console.error('Error checking plan status in OnboardingModal:', queryError);
          setHasActivePlan(false);
          return;
        }

        // Set hasActivePlan based on whether plan exists
        setHasActivePlan(!!(data && data.plan_type));
      } catch (err) {
        console.error('Error checking plan status in OnboardingModal:', err);
        setHasActivePlan(false);
      }
    };

    checkPlanStatus();
  }, [profile?.brand_id, authPlanType]);

  // Only show on mobile - use refs to prevent loops
  // Also check if user has active plan - don't show if no plan
  useEffect(() => {
    // Don't open if no active plan
    if (hasActivePlan === false) return;
    
    // Don't open if still checking plan status
    if (hasActivePlan === null) return;
    
    // Don't open if manually closed
    if (manuallyClosedRef.current) return;
    
    // Don't open if already attempted
    if (hasAttemptedOpenRef.current) return;
    
    // Don't open if already open
    if (isOpen) return;
    
    // Only open if conditions are met
    if (isMobile && showOnboarding) {
      hasAttemptedOpenRef.current = true;
      // Delay showing modal slightly after page load
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [isMobile, showOnboarding, isOpen, hasActivePlan]);

  // Close modal ONLY if onboarding is actually completed (not just showOnboarding changing)
  useEffect(() => {
    // Only close if onboarding is actually complete, not just if showOnboarding is false
    // This prevents closing during loading state changes
    if (onboarding?.onboarding_complete && isOpen) {
      setIsOpen(false);
      manuallyClosedRef.current = false;
      hasAttemptedOpenRef.current = false;
      setWaitingForStepCompletion(false);
    }
  }, [onboarding?.onboarding_complete, isOpen]);

  // Detect step completions and reopen modal if it was closed for step navigation
  useEffect(() => {
    // Skip if no previous onboarding data
    if (!previousOnboardingRef.current || !onboarding) {
      previousOnboardingRef.current = onboarding;
      return;
    }

    // Check if any step was just completed
    const steps = [1, 2, 3, 4, 5, 6] as const;
    const stepKeys = ['step_1', 'step_2', 'step_3', 'step_4', 'step_5', 'step_6'] as const;
    
    let stepCompleted = false;
    for (let i = 0; i < steps.length; i++) {
      const prevCompleted = (previousOnboardingRef.current as any)[stepKeys[i]];
      const currentCompleted = (onboarding as any)[stepKeys[i]];
      
      if (!prevCompleted && currentCompleted) {
        stepCompleted = true;
        console.log(`Step ${steps[i]} completed! Reopening modal...`);
        break;
      }
    }

    // If a step was completed and modal should show, reopen it
    // Reopen if modal should be showing (showOnboarding is true) and step was just completed
    if (stepCompleted && !isOpen && !onboarding.onboarding_complete && showOnboarding) {
      console.log('Step completed detected, reopening modal...', { 
        stepCompleted, 
        waitingForStepCompletion, 
        showOnboarding,
        onboardingComplete: onboarding.onboarding_complete,
        isOpen
      });
      
      if (waitingForStepCompletion) {
        setWaitingForStepCompletion(false);
      }
      
      // Reset manually closed flag to allow reopening
      manuallyClosedRef.current = false;
      
      // Small delay to allow page navigation and state updates to complete
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }

    // Update previous onboarding ref
    previousOnboardingRef.current = onboarding;
  }, [onboarding, isOpen, waitingForStepCompletion, showOnboarding]);

  // Store refresh in ref to access latest version without causing re-renders
  const refreshRef = useRef(refresh);
  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  // Refresh onboarding data periodically to check for step completions
  // Always refresh when modal was closed for step navigation (to detect completions)
  useEffect(() => {
    // If modal is open, set up interval
    if (isOpen) {
      // Don't refresh if onboarding is already complete
      if (onboarding?.onboarding_complete) {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
        return;
      }

      // Clear any existing interval before creating a new one
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }

      // Set up interval to refresh data every 2 seconds when modal is open
      refreshIntervalRef.current = setInterval(() => {
        refreshRef.current(); // Use ref to access latest function
      }, 2000);

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      };
    }

    // If modal is closed for step navigation, refresh more frequently to detect completions
    if (waitingForStepCompletion && !onboarding?.onboarding_complete) {
      // Clear any existing interval before creating a new one
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }

      // Refresh more frequently (every 500ms) when waiting for step completion to detect changes faster
      refreshIntervalRef.current = setInterval(() => {
        refreshRef.current(); // Use ref to access latest function
      }, 500); // Reduced from 1000ms to 500ms for faster detection

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      };
    }

    // Otherwise, clear interval
    if (refreshIntervalRef.current) {
      clearInterval(refreshIntervalRef.current);
      refreshIntervalRef.current = null;
    }
  }, [isOpen, onboarding?.onboarding_complete, waitingForStepCompletion]);

  const handleDragStart = (e: React.TouchEvent | React.MouseEvent) => {
    setIsDragging(true);
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    setStartY(clientY);
  };

  const handleDragMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDragging) return;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    const deltaY = clientY - startY;
    if (deltaY > 0) {
      setDragY(deltaY);
    }
  };

  const handleDragEnd = () => {
    if (dragY > 100) {
      setIsOpen(false);
      manuallyClosedRef.current = true; // Track manual close via drag
      setWaitingForStepCompletion(false); // Reset step navigation flag
    }
    setIsDragging(false);
    setDragY(0);
    setStartY(0);
  };

  const handleClose = () => {
    setIsOpen(false);
    manuallyClosedRef.current = true; // Track that user manually closed
    setWaitingForStepCompletion(false); // Reset step navigation flag
  };

  const handleStepClick = (stepAction: () => void) => {
    // Close modal before navigating
    setIsOpen(false);
    setWaitingForStepCompletion(true); // Mark that we closed for step navigation
    manuallyClosedRef.current = false; // Allow reopening after step completion
    
    // Execute the step action (navigation)
    stepAction();
  };

  // Don't render if not mobile
  if (!isMobile) return null;

  // Don't render if no active plan (user should be redirected to subscriptions)
  if (hasActivePlan === false) return null;

  // Don't render if no onboarding data yet (still loading initial data)
  // But keep modal open if it was already open and we're just refreshing
  if (!onboarding && !isOpen) return null;

  // If onboarding is null but modal is open, we'll use empty/default values
  // This can happen during refresh
  const safeOnboarding = onboarding || {
    id: '',
    brand_id: profile?.brand_id || '',
    step_1: false,
    step_2: false,
    step_3: false,
    step_4: false,
    step_5: false,
    step_6: false,
    onboarding_complete: false,
    created_at: '',
    updated_at: '',
  };

  const stepsData: Omit<Step, 'action'>[] = [
    {
      id: 1,
      title: 'Setup Brand Image',
      description: 'Add a logo to personalize your brand',
      icon: ImageIcon,
      completed: safeOnboarding.step_1,
    },
    {
      id: 2,
      title: 'Setup Payment Method',
      description: 'Configure how customers will pay you',
      icon: CreditCard,
      completed: safeOnboarding.step_2,
    },
    {
      id: 3,
      title: 'Add First Product',
      description: 'Create your first product listing',
      icon: Package,
      completed: safeOnboarding.step_3,
    },
    {
      id: 4,
      title: 'Create Checkout Link',
      description: 'Generate a link to share with customers',
      icon: LinkIcon,
      completed: safeOnboarding.step_4,
    },
    {
      id: 5,
      title: 'View Orders',
      description: 'See where your customer orders will appear',
      icon: ShoppingCart,
      completed: safeOnboarding.step_5,
    },
    {
      id: 6,
      title: 'Join SpensPoints',
      description: 'Start earning points and unlock rewards',
      icon: Star,
      completed: safeOnboarding.step_6,
    },
  ];

  const stepActions: Record<1 | 2 | 3 | 4 | 5 | 6, () => void> = {
    1: () => router.push('/profile?open=account-details'),
    2: () => router.push('/settings'),
    3: () => router.push('/items'),
    4: () => router.push('/invoicing'),
    5: () => {
      router.push('/orders');
      // Mark as complete after user visits
      setTimeout(() => {
        updateStep(5, true);
      }, 1000);
    },
    6: () => router.push('/spenspoints'),
  };

  const steps: Step[] = stepsData.map(step => ({
    ...step,
    action: () => handleStepClick(stepActions[step.id]),
  }));

  const completedCount = steps.filter(s => s.completed).length;
  const progressPercentage = (completedCount / steps.length) * 100;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: isDragging ? 0.3 : 0.6 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black z-[100]"
            onClick={handleClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ 
              y: isDragging ? dragY : 0,
              opacity: isDragging && dragY > 50 ? 1 - (dragY / 300) : 1
            }}
            exit={{ y: '100%' }}
            transition={swiftTransition}
            className={cn(
              "fixed bottom-0 left-0 right-0 z-[101]",
              "bg-[#f5f5f5] dark:bg-gray-900 rounded-t-3xl shadow-2xl",
              "max-h-[85vh] flex flex-col"
            )}
            style={{
              paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
            }}
            onTouchStart={handleDragStart}
            onTouchMove={handleDragMove}
            onTouchEnd={handleDragEnd}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                handleDragStart(e);
              }
            }}
            onMouseMove={handleDragMove}
            onMouseUp={handleDragEnd}
            onMouseLeave={handleDragEnd}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pt-3 pb-16 cursor-grab active:cursor-grabbing">
              <motion.div
                className="w-12 h-1.5 bg-gray-300 dark:bg-gray-700 rounded-full"
                whileHover={{ backgroundColor: '#9ca3af' }}
              />
            </div>

            {/* Header */}
            <div className="px-6 pb-4">
              <div className="mb-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
                  Let's get you started
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">
                  Complete these steps to set up your store
                </p>
              </div>

              {/* Progress Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    Progress
                  </span>
                  <span className="text-xs font-medium text-gray-900 dark:text-white">
                    {completedCount} of {steps.length} completed
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-800 to-blue-950 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progressPercentage}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>
              </div>
            </div>

            {/* Steps List */}
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              <div className="backdrop-blur-md bg-white/70 dark:bg-gray-800/70 rounded-2xl overflow-hidden">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <motion.button
                      key={step.id}
                      onClick={step.action}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={cn(
                        "w-full flex items-center justify-between px-4 py-4",
                        "transition-all",
                        "active:scale-[0.98]"
                      )}
                      style={{ fontFamily: 'Aeonik Pro, sans-serif' }}
                    >
                      <div className="flex items-center flex-1 min-w-0">
                        {/* Content */}
                        <div className="flex-1 min-w-0 text-left">
                          <h3 className="font-semibold text-base text-gray-900 dark:text-white text-left">
                            {step.title}
                          </h3>
                          {step.completed && (
                            <p className="text-sm text-green-600 font-medium mt-0.5 mb-1 text-left">
                              Completed
                            </p>
                          )}
                          <p className="text-sm text-left text-gray-500 dark:text-gray-300">
                            {step.description}
                          </p>
                        </div>
                      </div>

                      {/* Arrow */}
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-300 flex-shrink-0 ml-2" />
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Completion Message */}
            {safeOnboarding.onboarding_complete && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-6 pb-4"
              >
                <div className="bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl p-4 text-white">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                      <Check className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg">All set!</h3>
                      <p className="text-sm text-white/90">You're ready to start selling.</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
