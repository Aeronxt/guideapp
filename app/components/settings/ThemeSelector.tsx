'use client'

import React from 'react';
import { useTheme, THEME_OPTIONS } from '@/contexts/ThemeContext';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Palette } from 'lucide-react';

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Palette className="w-4 h-4 text-gray-600" />
        <Label htmlFor="theme-select" className="text-sm font-medium">
          Background Theme
        </Label>
      </div>
      <Select value={theme} onValueChange={(value) => {
        setTheme(value as any).catch(err => {
          console.error('Error setting theme:', err);
        });
      }}>
        <SelectTrigger id="theme-select" className="w-full">
          <SelectValue placeholder="Select a theme" />
        </SelectTrigger>
        <SelectContent>
          {THEME_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              <div className="flex flex-col">
                <span className="font-medium">{option.label}</span>
                <span className="text-xs text-gray-500">{option.description}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-gray-500 mt-1">
        Choose a video background theme for your dashboard
      </p>
    </div>
  );
}

