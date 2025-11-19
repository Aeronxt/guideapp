'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';

interface NavigationContextType {
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

const NavigationContext = createContext<NavigationContextType | undefined>(undefined);

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (context === undefined) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};

interface NavigationProviderProps {
  children: ReactNode;
}

export const NavigationProvider: React.FC<NavigationProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const pathname = usePathname();
  const [previousPathname, setPreviousPathname] = useState<string>('');

  // Listen for route changes to automatically hide loader
  useEffect(() => {
    // Only clear loading if pathname actually changed
    if (pathname !== previousPathname) {
      setPreviousPathname(pathname);
      
      // Shorter delay for mobile/Capacitor apps
      const timer = setTimeout(() => {
        setIsLoading(false);
      }, 100); // Reduced delay for better mobile experience

      return () => clearTimeout(timer);
    }
  }, [pathname, previousPathname]);

  // Enhanced setIsLoading with conflict prevention
  const enhancedSetIsLoading = useCallback((loading: boolean) => {
    setIsLoading(loading);
    
    // If setting to true, add a safety timeout to prevent infinite loading
    if (loading) {
      const safetyTimeout = setTimeout(() => {
        console.warn('Navigation loading timeout reached, clearing loading state');
        setIsLoading(false);
      }, 3000); // Reduced to 3 seconds for better mobile experience
      
      return () => clearTimeout(safetyTimeout);
    }
  }, []);

  const value = {
    isLoading,
    setIsLoading: enhancedSetIsLoading,
  };

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}; 