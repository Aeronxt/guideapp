'use client'

import React from 'react';
import { SpensAIManager } from './SpensAIManager';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useIsMobile } from '@/hooks/use-mobile';

export function SpensAIFAB() {
  const { user } = useAuth();
  const isMobile = useIsMobile();

  // Don't render if user is not authenticated
  if (!user) return null;

  return (
    <SpensAIManager 
      variant="fab" 
      size={isMobile ? "md" : "lg"}
      className="shadow-2xl hover:shadow-3xl transition-shadow duration-300"
    />
  );
} 