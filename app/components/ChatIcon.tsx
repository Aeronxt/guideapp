'use client'

import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { SpensAI } from './chatbot/SpensAI';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { cn } from '@/lib/utils';
import Loader from './Loader';

interface ChatIconProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ChatIcon({ 
  className, 
  size = 'sm' 
}: ChatIconProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  // Don't render if user is not authenticated
  if (!user) return null;

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => setIsOpen(false);

  return (
    <>
      <div 
        className={cn(
          "relative inline-flex items-center justify-center",
          className
        )}
      >
        <Loader 
          size={size} 
          onClick={handleOpen}
          className="transition-all duration-200 hover:scale-105"
        />
        {/* Removed the blue sparkle badge */}
      </div>
      <SpensAI isOpen={isOpen} onClose={handleClose} />
    </>
  );
}