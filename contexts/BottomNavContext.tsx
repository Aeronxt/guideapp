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
  
  // Paths that should have the bottom nav hidden by default
  const pathsWithHiddenNav = ['/profile'];
  
  // Set hideBottomNav based on pathname
  // This ensures the nav bar state is correct when navigating
  useEffect(() => {
    const shouldHide = pathsWithHiddenNav.includes(pathname);
    // Set based on current path - this handles both initial mount and navigation
    setHideBottomNav(shouldHide);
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

