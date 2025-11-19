'use client'

import React from 'react';
import { useNavigation } from '@/contexts/NavigationContext';

interface RefreshNavigationLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

const RefreshNavigationLink: React.FC<RefreshNavigationLinkProps> = ({ 
  href,
  children, 
  className, 
  onClick 
}) => {
  const { setIsLoading } = useNavigation();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    
    // Don't refresh if we're already on the same page
    if (typeof window !== 'undefined' && href === window.location.pathname) {
      if (onClick) onClick(e);
      return;
    }

    // Show loader immediately
    setIsLoading(true);
    
    // Call custom onClick if provided
    if (onClick) onClick(e);
    
    // Add a small delay to ensure the loader appears before navigation
    setTimeout(() => {
      if (typeof window !== 'undefined') {
        // Force a full page refresh by navigating to the URL
        window.location.href = href;
      }
    }, 50); // Small delay to ensure loader is visible
  };

  return (
    <a 
      href={href} 
      className={className} 
      onClick={handleClick}
      role="button"
      tabIndex={0}
    >
      {children}
    </a>
  );
};

export default RefreshNavigationLink; 