'use client'

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/UnifiedAuthContext';

/**
 * Optional hook for pages that want client-side auth protection
 * Usage: Simply call useAuthRedirect() at the top of your component
 * 
 * This will:
 * - Redirect to /auth/signin if no user is authenticated
 * - Redirect to external signup page if user has no brand
 * - Allow the page to render if user is authenticated with a brand
 */
export function useAuthRedirect() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Don't redirect while loading
    if (loading) return;
    if (!pathname) return;

    // Allow public routes
    const publicRoutes = ['/auth', '/auth/signin', '/join-team'];
    const isPublicRoute = publicRoutes.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    );
    const isPaymentRoute = pathname.startsWith('/pay/') || pathname.startsWith('/payment-success/');

    if (isPublicRoute || isPaymentRoute) {
      return;
    }

    // Redirect to signin if no user
    if (!user) {
      router.replace('/auth/signin');
      return;
    }

    // If profile failed to load, force re-auth to avoid stuck loaders
    if (!profile) {
      router.replace('/auth/signin');
      return;
    }

    // If user has no brand, redirect to external signup
    const hasInvitationMetadata = user?.user_metadata?.invitation_brand_id;
    if (profile && !profile.brand_id && !hasInvitationMetadata) {
      window.location.href = 'https://my.spensit.com/signup/app/view';
      return;
    }
  }, [user, profile, loading, pathname, router]);

  return { user, profile, loading };
}

/**
 * Hook to check if user is authenticated (without redirecting)
 * Useful for conditional rendering
 */
export function useAuthCheck() {
  const { user, profile, loading } = useAuth();
  
  return {
    isAuthenticated: Boolean(user && profile?.brand_id),
    hasUser: Boolean(user),
    hasProfile: Boolean(profile),
    hasBrand: Boolean(profile?.brand_id),
    loading,
  };
}



