'use client'

import { useCallback, useRef, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useNavigation } from '@/contexts/NavigationContext';

interface NavigationOptions {
  showLoader?: boolean;
  timeout?: number;
  replace?: boolean;
}

export function useOptimizedNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { setIsLoading } = useNavigation();
  const navigationTimeoutRef = useRef<NodeJS.Timeout>();
  const isNavigatingRef = useRef(false);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
    };
  }, []);

  // Reset navigation state when pathname changes
  useEffect(() => {
    if (isNavigatingRef.current) {
      isNavigatingRef.current = false;
      setIsLoading(false);
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
    }
  }, [pathname, setIsLoading]);

  const navigate = useCallback((
    href: string, 
    options: NavigationOptions = {}
  ) => {
    const {
      showLoader = true,
      timeout = 5000,
      replace = false
    } = options;

    // Prevent multiple rapid navigations
    if (isNavigatingRef.current) {
      return;
    }

    // Don't navigate to the same page
    if (href === pathname) {
      return;
    }

    try {
      isNavigatingRef.current = true;

      if (showLoader) {
        setIsLoading(true);
      }

      // Set timeout to hide loader if navigation takes too long
      navigationTimeoutRef.current = setTimeout(() => {
        if (isNavigatingRef.current) {
          console.warn(`Navigation to ${href} took longer than ${timeout}ms`);
          setIsLoading(false);
          isNavigatingRef.current = false;
        }
      }, timeout);

      // Perform navigation
      if (replace) {
        router.replace(href);
      } else {
        router.push(href);
      }

    } catch (error) {
      console.error('Navigation error:', error);
      isNavigatingRef.current = false;
      setIsLoading(false);
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
    }
  }, [router, pathname, setIsLoading]);

  const navigateWithLoader = useCallback((href: string) => {
    navigate(href, { showLoader: true });
  }, [navigate]);

  const navigateQuiet = useCallback((href: string) => {
    navigate(href, { showLoader: false });
  }, [navigate]);

  const replace = useCallback((href: string) => {
    navigate(href, { replace: true });
  }, [navigate]);

  // Preload route for faster navigation
  const preloadRoute = useCallback((href: string) => {
    try {
      router.prefetch(href);
    } catch (error) {
      console.error('Failed to preload route:', href, error);
    }
  }, [router]);

  // Force navigation (bypass checks)
  const forceNavigate = useCallback((href: string) => {
    isNavigatingRef.current = false;
    navigate(href);
  }, [navigate]);

  return {
    navigate,
    navigateWithLoader,
    navigateQuiet,
    replace,
    preloadRoute,
    forceNavigate,
    isNavigating: isNavigatingRef.current,
    currentPath: pathname
  };
}