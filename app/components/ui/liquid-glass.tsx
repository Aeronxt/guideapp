'use client'

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

export interface LiquidGlassProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Content to display inside the glass container */
  children?: React.ReactNode;
  /** Additional TailwindCSS classes */
  className?: string;
  /** Blur level for the backdrop filter (in px) */
  backdropBlur?: number;
  /** Tint overlay color */
  tintColor?: string;
  /** Displacement map scale (liquid effect intensity) */
  displacementScale?: number;
  /** Turbulence base frequency (controls noise size) */
  turbulenceBaseFrequency?: string;
  /** Turbulence seed (for different noise patterns) */
  turbulenceSeed?: number;
  /** Additional inline styles */
  style?: React.CSSProperties;
}

export const LiquidGlass: React.FC<LiquidGlassProps> = ({
  children,
  className = '',
  backdropBlur = 2,
  tintColor = 'rgba(255, 255, 255, 0.2)',
  displacementScale = 150,
  turbulenceBaseFrequency = '0.008 0.008',
  turbulenceSeed = 1.5,
  style,
  ...props
}) => {
  // Generate unique filter ID to avoid conflicts
  const filterId = useMemo(() => `liquid-glass-${Math.random().toString(36).substr(2, 9)}`, []);

  return (
    <>
      {/* SVG Filter Definition */}
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id={filterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency={turbulenceBaseFrequency}
              numOctaves="3"
              seed={turbulenceSeed}
              result="turbulence"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="turbulence"
              scale={displacementScale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Glass Container */}
      <div
        className={cn('relative overflow-hidden', className)}
        style={{
          ...style,
          backdropFilter: `blur(${backdropBlur}px)`,
          WebkitBackdropFilter: `blur(${backdropBlur}px)`,
        }}
        {...props}
      >
        {/* Tint Overlay */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: tintColor,
            filter: `url(#${filterId})`,
          }}
        />
        
        {/* Content */}
        <div className="relative z-10">
          {children}
        </div>
      </div>
    </>
  );
};

export default LiquidGlass;
