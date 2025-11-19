'use client'

import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { usePathname } from 'next/navigation';

interface BottomNavContextType {
  hideBottomNav: boolean;
  setHideBottomNav: (hide: boolean) => void;
}

const BottomNavContext = createContext<BottomNavContextType | undefined>(undefined);

export function BottomNavProvider({ children }: { children: ReactNode }) {
  const [hideBottomNav, setHideBottomNav] = useState(false);
  const pathname = usePathname();
  const previousPathnameRef = useRef<string>(pathname);
  
  // Reset hideBottomNav state to false on initial mount
  // This ensures the nav bar starts in the correct state after page load/refresh
  useEffect(() => {
    setHideBottomNav(false);
  }, []);
  
  // Reset hideBottomNav when pathname actually changes (not just on mount)
  // This ensures the nav bar doesn't get stuck in a hidden state when navigating
  useEffect(() => {
    if (previousPathnameRef.current !== pathname && previousPathnameRef.current !== null) {
      setHideBottomNav(false);
    }
    previousPathnameRef.current = pathname;
  }, [pathname]);

  return (
    <BottomNavContext.Provider value={{ hideBottomNav, setHideBottomNav }}>
      {children}
    </BottomNavContext.Provider>
  );
}

export function useBottomNav() {
  const context = useContext(BottomNavContext);
  if (context === undefined) {
    return { hideBottomNav: false, setHideBottomNav: () => {} };
  }
  return context;
}

