'use client'

import React, { useState, useEffect } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import SpensPointsJoin from '@/app/components/spenspoints/SpensPointsJoin';
import SpensPointsJoinMobile from '@/app/components/spenspoints/SpensPointsJoinMobile';
import RevolutStyleDashboard from '@/app/components/spenspoints/RevolutStyleDashboard';
import SpensPointsMobileDashboard from '@/app/components/spenspoints/SpensPointsMobileDashboard';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useBottomNav } from '@/contexts/BottomNavContext';
import { useOnboarding } from '@/hooks/use-onboarding';

interface SpensPointsData {
  id: string;
  brand_id: string;
  user_id: string;
  brand_name: string;
  user_name: string;
  total_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  tier_level: 'Blue' | 'Silver' | 'Gold' | 'Diamond';
  points_available: number;
  created_at: string;
  updated_at: string;
}

export default function SpensPointsPage() {
  const [loading, setLoading] = useState(true);
  const [hasJoined, setHasJoined] = useState(false);
  const [spensPointsData, setSpensPointsData] = useState<SpensPointsData | null>(null);
  const [joining, setJoining] = useState(false);
  const { user, brand } = useAuth();
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const { setHideBottomNav } = useBottomNav();
  const { updateStep } = useOnboarding();

  const checkMembership = async () => {
    if (!user?.id || !brand?.id) {
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('spenspoints')
        .select('*')
        .eq('user_id', user.id)
        .eq('brand_id', brand.id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No record found - user hasn't joined yet
          setHasJoined(false);
        } else {
          console.error('Error checking membership:', error);
        }
      } else if (data) {
        setHasJoined(true);
        setSpensPointsData(data as SpensPointsData);
      }
    } catch (error) {
      console.error('Error checking membership:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkMembership();
  }, [user?.id, brand?.id]);

  // Hide bottom nav when showing join page, show it otherwise
  useEffect(() => {
    if (isMobile && !hasJoined) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }

    // Cleanup: show nav when component unmounts
    return () => {
      setHideBottomNav(false);
    };
  }, [isMobile, hasJoined, setHideBottomNav]);

  const handleJoinSpensPoints = async () => {
    if (!user?.id || !brand?.id) {
      toast.error('User or brand information not found. Please try logging in again.');
      return;
    }

    try {
      setJoining(true);

      // Get user name from user data
      const userName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
      const brandName = brand.name || 'Brand';

      const spensPointsEntry = {
        brand_id: brand.id,
        user_id: user.id,
        brand_name: brandName,
        user_name: userName,
        total_points: 0,
        lifetime_earned: 0,
        lifetime_redeemed: 0,
        tier_level: 'Blue' as const,
        points_available: 0,
      };

      const { data, error } = await supabase
        .from('spenspoints')
        .insert([spensPointsEntry])
        .select()
        .single();

      if (error) {
        console.error('Error joining SpensPoints:', error);
        toast.error('Failed to join SpensPoints. Please try again.');
        return;
      }

      toast.success(t('spenspoints.welcome'));
      setHasJoined(true);
      setSpensPointsData(data as SpensPointsData);
      
      // Mark onboarding step 6 as complete
      await updateStep(6, true);
    } catch (error) {
      console.error('Error joining SpensPoints:', error);
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setJoining(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">{t('spenspoints.loading')}</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  // Mobile view - no AdminLayout wrapper for join page
  if (isMobile && !hasJoined) {
    if (joining) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 flex items-center justify-center">
          <div className="text-center">
            <Loader2 className="w-12 h-12 animate-spin text-white mx-auto mb-4" />
            <p className="text-white">{t('spenspoints.joining')}</p>
          </div>
        </div>
      );
    }
    return <SpensPointsJoinMobile onJoinClick={handleJoinSpensPoints} />;
  }

  // Mobile view - show mobile dashboard when joined
  if (isMobile && hasJoined && spensPointsData) {
    return <SpensPointsMobileDashboard data={spensPointsData} />;
  }

  return (
    <AdminLayout>
      {!hasJoined ? (
        <div className="p-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center min-h-[60vh]">
              {joining ? (
                <div className="text-center">
                  <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('spenspoints.joining')}</p>
                </div>
              ) : (
                <SpensPointsJoin onJoinClick={handleJoinSpensPoints} />
              )}
            </div>
          </div>
        </div>
      ) : (
        spensPointsData && <RevolutStyleDashboard data={spensPointsData} onRefresh={checkMembership} />
      )}
    </AdminLayout>
  );
}

