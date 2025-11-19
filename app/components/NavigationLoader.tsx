'use client'

import React from 'react';

const NavigationLoader = () => {
  return (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="loader">
        <svg className="w-60 h-60" viewBox="0 0 240 240">
          <circle 
            className="animate-ring-a" 
            cx={120} 
            cy={120} 
            r={105} 
            fill="none" 
            stroke="#f42f25" 
            strokeWidth={20} 
            strokeDasharray="0 660" 
            strokeDashoffset={-330} 
            strokeLinecap="round" 
          />
          <circle 
            className="animate-ring-b" 
            cx={120} 
            cy={120} 
            r={35} 
            fill="none" 
            stroke="#f49725" 
            strokeWidth={20} 
            strokeDasharray="0 220" 
            strokeDashoffset={-110} 
            strokeLinecap="round" 
          />
          <circle 
            className="animate-ring-c" 
            cx={85} 
            cy={120} 
            r={70} 
            fill="none" 
            stroke="#255ff4" 
            strokeWidth={20} 
            strokeDasharray="0 440" 
            strokeLinecap="round" 
          />
          <circle 
            className="animate-ring-d" 
            cx={155} 
            cy={120} 
            r={70} 
            fill="none" 
            stroke="#f42582" 
            strokeWidth={20} 
            strokeDasharray="0 440" 
            strokeLinecap="round" 
          />
        </svg>
      </div>
    </div>
  );
};

export default NavigationLoader; 