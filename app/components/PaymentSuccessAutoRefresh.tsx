"use client";
import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

interface PaymentSuccessAutoRefreshProps {
  isLoading: boolean;
  hasData: boolean;
  hasError: boolean;
  onRefreshNeeded: () => void;
  isHydrated?: boolean; // Optional prop to track hydration state
}

export function PaymentSuccessAutoRefresh({
  isLoading,
  hasData,
  hasError,
  onRefreshNeeded,
  isHydrated = true, // Default to true for backward compatibility
}: PaymentSuccessAutoRefreshProps) {
  const searchParams = useSearchParams();
  const [refreshCount, setRefreshCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const mountTimeRef = useRef<number>(Date.now());

  // Check if this is a return from SSL payment session
  const isFromSSLPayment = React.useMemo(() => {
    const valId = searchParams.get('val_id');
    const status = searchParams.get('status');
    const bankTransId = searchParams.get('bank_tran_id');
    
    // If we have SSL Commerce parameters, this is a return from payment
    return !!(valId || status || bankTransId);
  }, [searchParams]);

  // Maximum number of refresh attempts
  const MAX_REFRESH_ATTEMPTS = 3;
  const REFRESH_TIMEOUT = 3000; // 3 seconds

  useEffect(() => {
    // Only set up auto-refresh for SSL payment returns and after hydration
    if (!isFromSSLPayment || !isHydrated) {
      return;
    }

    // Clear any existing timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // If we already have data or hit max refresh attempts, don't set timer
    if (hasData || refreshCount >= MAX_REFRESH_ATTEMPTS) {
      return;
    }

    // If there's an error and we haven't refreshed much, try refreshing
    if (hasError && refreshCount < MAX_REFRESH_ATTEMPTS) {
      console.log(`🔄 Payment success page error detected, scheduling refresh attempt ${refreshCount + 1}/${MAX_REFRESH_ATTEMPTS}`);
      
      timerRef.current = setTimeout(() => {
        setIsRefreshing(true);
        setRefreshCount(prev => prev + 1);
        
        console.log(`🔄 Auto-refreshing payment success page (attempt ${refreshCount + 1})`);
        
        // Trigger refresh
        window.location.reload();
      }, 1000); // Quick refresh on error
      
      return;
    }

    // Set up auto-refresh timer if still loading
    if (isLoading) {
      console.log(`⏱️ Setting up ${REFRESH_TIMEOUT}ms auto-refresh timer for SSL payment return`);
      
      timerRef.current = setTimeout(() => {
        const timeElapsed = Date.now() - mountTimeRef.current;
        
        console.log(`⏱️ ${REFRESH_TIMEOUT}ms timeout reached. Time elapsed: ${timeElapsed}ms`);
        console.log(`📊 Current state - Loading: ${isLoading}, HasData: ${hasData}, HasError: ${hasError}`);
        
        // Only refresh if still loading and no data
        if (isLoading && !hasData && refreshCount < MAX_REFRESH_ATTEMPTS) {
          setIsRefreshing(true);
          setRefreshCount(prev => prev + 1);
          
          console.log(`🔄 Auto-refreshing payment success page due to timeout (attempt ${refreshCount + 1}/${MAX_REFRESH_ATTEMPTS})`);
          
          // Add a small delay to show refresh message
          setTimeout(() => {
            window.location.reload();
          }, 500);
        }
      }, REFRESH_TIMEOUT);
    }

    // Cleanup timer on unmount or dependency change
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isLoading, hasData, hasError, refreshCount, isFromSSLPayment, isHydrated]);

  // Reset refresh count when we successfully get data
  useEffect(() => {
    if (hasData && refreshCount > 0) {
      console.log("✅ Payment data loaded successfully, resetting refresh count");
      setRefreshCount(0);
      setIsRefreshing(false);
    }
  }, [hasData, refreshCount]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Show refresh notification if we're about to refresh or are refreshing
  if (isFromSSLPayment && (isRefreshing || (isLoading && refreshCount > 0))) {
    return (
      <div className="fixed top-safe right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center gap-2">
        <div className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full"></div>
        <span className="text-sm">
          {isRefreshing 
            ? "Refreshing page..." 
            : `Loading payment data... (${refreshCount}/${MAX_REFRESH_ATTEMPTS})`
          }
        </span>
      </div>
    );
  }

  // Show timeout warning if we're approaching max attempts
  if (isFromSSLPayment && isLoading && refreshCount >= MAX_REFRESH_ATTEMPTS - 1) {
    return (
      <div className="fixed top-safe right-4 bg-orange-600 text-white px-4 py-2 rounded-lg shadow-lg z-50">
        <p className="text-sm font-medium">Payment data loading slowly</p>
        <p className="text-xs opacity-90">Please wait or try refreshing manually</p>
      </div>
    );
  }

  return null;
} 