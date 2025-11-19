'use client'

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useNavigation } from '@/contexts/NavigationContext';
import { useAuth } from '@/contexts/UnifiedAuthContext';

interface LoadingStateRecoveryProps {
  children: React.ReactNode;
}

/**
 * Component that monitors and recovers from stuck loading states
 * This helps prevent infinite loading issues when navigating between pages
 */
export default function LoadingStateRecovery({ children }: LoadingStateRecoveryProps) {
  const { isLoading, setIsLoading } = useNavigation();
  const { loading: authLoading } = useAuth();
  const pathname = usePathname();
  const loadingTimeoutRef = useRef<NodeJS.Timeout>();
  const authTimeoutRef = useRef<NodeJS.Timeout>();
  const lastPathnameRef = useRef<string>(pathname);

  // Monitor navigation loading state
  useEffect(() => {
    if (isLoading) {
      // Clear any existing timeout
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }

      // Set a recovery timeout for navigation loading
      loadingTimeoutRef.current = setTimeout(() => {
        console.warn('Navigation loading state recovery triggered');
        setIsLoading(false);
      }, 6000); // 6 second recovery timeout

      return () => {
        if (loadingTimeoutRef.current) {
          clearTimeout(loadingTimeoutRef.current);
        }
      };
    }
  }, [isLoading, setIsLoading]);

  // Monitor auth loading state
  useEffect(() => {
    if (authLoading) {
      // Clear any existing timeout
      if (authTimeoutRef.current) {
        clearTimeout(authTimeoutRef.current);
      }

      // Set a recovery timeout for auth loading
      authTimeoutRef.current = setTimeout(() => {
        console.warn('Auth loading state appears stuck, triggering page refresh');
        // Force a hard refresh to reset everything
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      }, 10000); // 10 second recovery timeout for auth

      return () => {
        if (authTimeoutRef.current) {
          clearTimeout(authTimeoutRef.current);
        }
      };
    }
  }, [authLoading]);

  // Clear loading states on pathname change
  useEffect(() => {
    const currentPathname = pathname;
    const previousPathname = lastPathnameRef.current;

    if (currentPathname !== previousPathname) {
      lastPathnameRef.current = currentPathname;
      
      // If we're stuck in loading state during navigation, clear it
      if (isLoading) {
        setTimeout(() => {
          console.log('Clearing loading state due to pathname change');
          setIsLoading(false);
        }, 300); // Small delay to allow normal navigation to complete
      }
    }
  }, [pathname, isLoading, setIsLoading]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
      if (authTimeoutRef.current) {
        clearTimeout(authTimeoutRef.current);
      }
    };
  }, []);

  return <>{children}</>;
}