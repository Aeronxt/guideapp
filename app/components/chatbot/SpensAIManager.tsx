'use client'

import React, { useState } from 'react';
import { MessageCircle, Bot, Sparkles } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { SpensAI } from './SpensAI';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { cn } from '@/lib/utils';

interface SpensAIManagerProps {
  className?: string;
  variant?: 'button' | 'fab' | 'icon';
  size?: 'sm' | 'md' | 'lg';
}

export function SpensAIManager({ 
  className, 
  variant = 'button', 
  size = 'md' 
}: SpensAIManagerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { user, brand } = useAuth();

  // Don't render if user is not authenticated
  if (!user) return null;

  const handleOpen = () => setIsOpen(true);
  const handleClose = () => setIsOpen(false);

  const renderButton = () => {
    switch (variant) {
      case 'fab':
        return (
          <Button
            onClick={handleOpen}
            className={cn(
              "fixed bottom-6 right-6 z-40 rounded-full shadow-lg bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white",
              size === 'sm' && "w-12 h-12",
              size === 'md' && "w-14 h-14",
              size === 'lg' && "w-16 h-16",
              className
            )}
          >
            <Bot className={cn(
              size === 'sm' && "w-5 h-5",
              size === 'md' && "w-6 h-6", 
              size === 'lg' && "w-8 h-8"
            )} />
          </Button>
        );

      case 'icon':
        return (
          <Button
            variant="ghost"
            size={size === 'md' ? 'default' : size}
            onClick={handleOpen}
            className={cn(
              "relative text-gray-600 hover:text-blue-600 hover:bg-blue-50",
              className
            )}
          >
            <MessageCircle className="w-5 h-5" />
            <Badge 
              variant="secondary" 
              className="absolute -top-1 -right-1 w-3 h-3 p-0 bg-blue-600 text-white text-xs"
            >
              <Sparkles className="w-2 h-2" />
            </Badge>
          </Button>
        );

      default:
        return (
          <Button
            onClick={handleOpen}
            className={cn(
              "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-md",
              size === 'sm' && "px-3 py-1.5 text-sm",
              size === 'md' && "px-4 py-2",
              size === 'lg' && "px-6 py-3 text-lg",
              className
            )}
          >
            <Bot className={cn(
              "mr-2",
              size === 'sm' && "w-4 h-4",
              size === 'md' && "w-5 h-5",
              size === 'lg' && "w-6 h-6"
            )} />
            SpensAI
            <Badge 
              variant="secondary" 
              className="ml-2 bg-white/20 text-white border-white/20"
            >
              AI
            </Badge>
          </Button>
        );
    }
  };

  return (
    <>
      {renderButton()}
      <SpensAI isOpen={isOpen} onClose={handleClose} />
    </>
  );
} 