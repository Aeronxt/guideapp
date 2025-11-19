'use client'

import React from 'react';
import Link, { LinkProps } from 'next/link';
import { useNavigation } from '@/contexts/NavigationContext';

interface NavigationLinkProps extends LinkProps {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

const NavigationLink: React.FC<NavigationLinkProps> = ({ 
  children, 
  className, 
  onClick, 
  ...linkProps 
}) => {
  const { setIsLoading } = useNavigation();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Don't show loader for external links
    const href = linkProps.href.toString();
    if (!href.startsWith('/') && !href.startsWith('#')) {
      if (onClick) onClick(e);
      return;
    }

    // Don't show loader if we're already on the same page
    if (typeof window !== 'undefined' && href === window.location.pathname) {
      if (onClick) onClick(e);
      return;
    }

    // Show loader for internal navigation with a shorter timeout for mobile
    setIsLoading(true);
    
    // Clear loading state after a short delay to prevent infinite loading
    setTimeout(() => {
      setIsLoading(false);
    }, 1000); // Reduced timeout for better mobile experience
    
    if (onClick) onClick(e);
  };

  return (
    <Link {...linkProps} className={className} onClick={handleClick}>
      {children}
    </Link>
  );
};

export default NavigationLink; 