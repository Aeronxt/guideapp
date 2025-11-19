'use client'

import React, { createContext, useContext, ReactNode } from 'react';

interface TimeoutConfig {
  pageLoadTimeout: number; // in milliseconds
  showWarning: boolean;
  warningDuration: number; // in milliseconds
  enableLogging: boolean;
}

interface TimeoutConfigContextType {
  config: TimeoutConfig;
}

const defaultConfig: TimeoutConfig = {
  pageLoadTimeout: 4000, // 4 seconds
  showWarning: true,
  warningDuration: 1000, // 1 second warning
  enableLogging: true,
};

const TimeoutConfigContext = createContext<TimeoutConfigContextType>({
  config: defaultConfig,
});

export const useTimeoutConfig = () => {
  const context = useContext(TimeoutConfigContext);
  if (!context) {
    throw new Error('useTimeoutConfig must be used within a TimeoutConfigProvider');
  }
  return context;
};

interface TimeoutConfigProviderProps {
  children: ReactNode;
  config?: Partial<TimeoutConfig>;
}

export const TimeoutConfigProvider: React.FC<TimeoutConfigProviderProps> = ({ 
  children, 
  config: customConfig 
}) => {
  const config = { ...defaultConfig, ...customConfig };

  return (
    <TimeoutConfigContext.Provider value={{ config }}>
      {children}
    </TimeoutConfigContext.Provider>
  );
};

export default TimeoutConfigProvider; 