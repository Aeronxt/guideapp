import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';

interface TrialStatus {
  isOnTrial: boolean;
  isExpired: boolean;
  daysRemaining: number;
  trialEndDate: Date | null;
  hasActivePaidPlan: boolean;
  loading: boolean;
}

export function useTrialStatus(): TrialStatus {
  const { user, profile } = useAuth();
  const [trialStatus, setTrialStatus] = useState<TrialStatus>({
    isOnTrial: false,
    isExpired: false,
    daysRemaining: 0,
    trialEndDate: null,
    hasActivePaidPlan: false,
    loading: true,
  });

  useEffect(() => {
    const checkTrialStatus = async () => {
      if (!user || !profile) {
        setTrialStatus({
          isOnTrial: false,
          isExpired: false,
          daysRemaining: 0,
          trialEndDate: null,
          hasActivePaidPlan: false,
          loading: false,
        });
        return;
      }

      try {
        // Check if user has an active paid plan
        const { data: transactions } = await (supabase as any)
          .from('brand_billing_transactions')
          .select('payment_status, billing_period_end')
          .eq('brand_id', profile.brand_id)
          .eq('payment_status', 'succeeded')
          .order('created_at', { ascending: false })
          .limit(1);

        const hasActivePaidPlan = transactions && transactions.length > 0;

        // If user has active paid plan, they're not on trial
        if (hasActivePaidPlan || profile.subscription_active) {
          setTrialStatus({
            isOnTrial: false,
            isExpired: false,
            daysRemaining: 0,
            trialEndDate: null,
            hasActivePaidPlan: true,
            loading: false,
          });
          return;
        }

        // Calculate trial status based on created_at
        if (!profile.created_at) {
          // If no created_at, assume trial has expired
          setTrialStatus({
            isOnTrial: false,
            isExpired: true,
            daysRemaining: 0,
            trialEndDate: null,
            hasActivePaidPlan: false,
            loading: false,
          });
          return;
        }

        const createdAt = new Date(profile.created_at);
        const now = new Date();
        const trialEndDate = new Date(createdAt);
        trialEndDate.setDate(trialEndDate.getDate() + 14); // 14 days trial

        const diffTime = trialEndDate.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        const isOnTrial = profile.free_trial === true;
        const isExpired = isOnTrial && diffDays <= 0;

        setTrialStatus({
          isOnTrial,
          isExpired,
          daysRemaining: Math.max(0, diffDays),
          trialEndDate,
          hasActivePaidPlan: false,
          loading: false,
        });

        console.log('🔔 Trial Status:', {
          isOnTrial,
          isExpired,
          daysRemaining: Math.max(0, diffDays),
          createdAt: createdAt.toISOString(),
          trialEndDate: trialEndDate.toISOString(),
        });

      } catch (error) {
        console.error('Error checking trial status:', error);
        setTrialStatus({
          isOnTrial: false,
          isExpired: false,
          daysRemaining: 0,
          trialEndDate: null,
          hasActivePaidPlan: false,
          loading: false,
        });
      }
    };

    checkTrialStatus();
  }, [user, profile]);

  return trialStatus;
}

