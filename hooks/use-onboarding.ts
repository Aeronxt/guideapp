'use client'

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';

export interface OnboardingData {
  id: string;
  brand_id: string;
  step_1: boolean;
  step_2: boolean;
  step_3: boolean;
  step_4: boolean;
  step_5: boolean;
  step_6: boolean;
  onboarding_complete: boolean;
  created_at: string;
  updated_at: string;
}

export function useOnboarding() {
  const { user, profile, brand } = useAuth();
  const [onboarding, setOnboarding] = useState<OnboardingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOnboarding = useCallback(async (setLoadingState: boolean = true) => {
    if (!profile?.brand_id) {
      if (setLoadingState) {
        setLoading(false);
      }
      return;
    }

    try {
      if (setLoadingState) {
        setLoading(true);
      }
      const { data, error: fetchError } = await supabase
        .from('onboarding')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          // No record exists, create one
          const { data: newData, error: insertError } = await supabase
            .from('onboarding')
            .insert([{ brand_id: profile.brand_id }])
            .select()
            .single();

          if (insertError) throw insertError;
          setOnboarding(newData);
        } else {
          throw fetchError;
        }
      } else {
        setOnboarding(data);
      }
      setError(null);
    } catch (err) {
      console.error('Error fetching onboarding:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch onboarding data');
    } finally {
      if (setLoadingState) {
        setLoading(false);
      }
    }
  }, [profile?.brand_id]);

  useEffect(() => {
    fetchOnboarding();
  }, [fetchOnboarding]);

  const updateStep = useCallback(async (step: 1 | 2 | 3 | 4 | 5 | 6, completed: boolean) => {
    if (!profile?.brand_id || !onboarding) return;

    try {
      const stepKey = `step_${step}` as keyof OnboardingData;
      const updateData: any = { [stepKey]: completed };

      // Check if all steps are completed
      const updatedSteps = {
        ...onboarding,
        [stepKey]: completed,
      };

      const allStepsComplete = 
        updatedSteps.step_1 &&
        updatedSteps.step_2 &&
        updatedSteps.step_3 &&
        updatedSteps.step_4 &&
        updatedSteps.step_5 &&
        updatedSteps.step_6;

      if (allStepsComplete) {
        updateData.onboarding_complete = true;
      }

      const { data, error: updateError } = await supabase
        .from('onboarding')
        .update(updateData)
        .eq('brand_id', profile.brand_id)
        .select()
        .single();

      if (updateError) throw updateError;

      // Update local state immediately with the new data
      setOnboarding(data);
      
      // Small delay to ensure state update is propagated
      await new Promise(resolve => setTimeout(resolve, 100));
      
      return { success: true };
    } catch (err) {
      console.error('Error updating onboarding step:', err);
      return { success: false, error: err instanceof Error ? err.message : 'Failed to update step' };
    }
  }, [profile?.brand_id, onboarding]);

  // Create a refresh function that doesn't set loading state
  const refresh = useCallback(async () => {
    await fetchOnboarding(false); // Don't set loading state during refresh
  }, [fetchOnboarding]);

  const isCompleted = onboarding?.onboarding_complete ?? false;
  const showOnboarding = !loading && !isCompleted && !!onboarding;

  return {
    onboarding,
    loading,
    error,
    isCompleted,
    showOnboarding,
    updateStep,
    refresh,
  };
}
