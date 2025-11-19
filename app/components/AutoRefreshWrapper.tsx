"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';

interface AutoRefreshWrapperProps {
  children: React.ReactNode;
  timeoutMs?: number;
  maxRetries?: number;
  refreshMethod?: 'reload' | 'router' | 'custom';
  onRefresh?: () => void;
  fallback?: React.ReactNode;
}

export function AutoRefreshWrapper({
  children,
  timeoutMs = 3000, // 3 seconds default
  maxRetries = 10, // Maximum number of refresh attempts
  refreshMethod = 'reload',
  onRefresh,
  fallback
}: AutoRefreshWrapperProps) {
  const [hasLoaded, setHasLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [showRetryUI, setShowRetryUI] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const retryTimeoutRef = useRef<NodeJS.Timeout>();
  const router = useRouter();

  useEffect(() => {
    // Set loading timeout
    timeoutRef.current = setTimeout(() => {
      if (!hasLoaded && retryCount < maxRetries) {
        console.log(`⏰ Component not loaded in ${timeoutMs}ms, attempting refresh #${retryCount + 1}`);
        setShowRetryUI(true);
        performRefresh();
      }
    }, timeoutMs);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [hasLoaded, retryCount, timeoutMs, maxRetries]);

  const performRefresh = () => {
    if (retryCount >= maxRetries) {
      console.log('🚫 Maximum retry attempts reached');
      return;
    }

    setRetryCount(prev => prev + 1);

    switch (refreshMethod) {
      case 'reload':
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
        break;
      case 'router':
        router.refresh();
        break;
      case 'custom':
        if (onRefresh) {
          onRefresh();
        }
        break;
    }

    // Reset for next attempt
    retryTimeoutRef.current = setTimeout(() => {
      setShowRetryUI(false);
      setHasLoaded(false);
    }, 1000);
  };

  // Mark as loaded when children mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setHasLoaded(true);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    }, 100); // Small delay to ensure children are mounted

    return () => clearTimeout(timer);
  }, [children]);

  if (showRetryUI) {
    return (
      fallback || (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md mx-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Loading Page...
            </h3>
            <p className="text-gray-600 mb-4">
              Page is taking longer than expected. Refreshing automatically...
            </p>
            <div className="text-sm text-gray-500">
              Attempt {retryCount} of {maxRetries}
            </div>
            <button
              onClick={performRefresh}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              Refresh Now
            </button>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}

// Hook for manual auto-refresh logic
export function useAutoRefresh(timeoutMs: number = 3000, maxRetries: number = 10) {
  const [retryCount, setRetryCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();

  const triggerRefresh = () => {
    if (retryCount >= maxRetries) {
      console.log('🚫 Maximum retry attempts reached');
      return;
    }

    setIsRefreshing(true);
    setRetryCount(prev => prev + 1);
    
    setTimeout(() => {
      router.refresh();
      setIsRefreshing(false);
    }, 1000);
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (retryCount < maxRetries) {
        triggerRefresh();
      }
    }, timeoutMs);

    return () => clearTimeout(timeout);
  }, [timeoutMs, maxRetries, retryCount]);

  return {
    retryCount,
    isRefreshing,
    triggerRefresh,
    maxRetries
  };
}