"use client";

import { useEffect, useState } from 'react';

interface PageLoadingIndicatorProps {
  retryCount?: number;
  maxRetries?: number;
  timeoutMs?: number;
  componentName?: string;
}

export function PageLoadingIndicator({
  retryCount = 0,
  maxRetries = 10,
  timeoutMs = 3000,
  componentName = "Page"
}: PageLoadingIndicatorProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress(prev => {
        const increment = 100 / (timeoutMs / 100);
        return Math.min(prev + increment, 100);
      });
    }, 100);

    const timeout = setTimeout(() => {
      setProgress(100);
      clearInterval(interval);
    }, timeoutMs);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [timeoutMs]);

  const isNearMaxRetries = retryCount >= maxRetries * 0.7;
  const progressColor = isNearMaxRetries ? 'bg-red-500' : 'bg-blue-500';

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md mx-4">
        {/* Loading Animation */}
        <div className="relative mb-6">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-gray-200 border-t-blue-600 mx-auto"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-semibold text-blue-600">
              {Math.round(progress)}%
            </span>
          </div>
        </div>

        {/* Main Message */}
        <h3 className="text-xl font-bold text-gray-900 mb-2">
          Loading {componentName}...
        </h3>
        
        <p className="text-gray-600 mb-4">
          {retryCount === 0 
            ? "Please wait while we load your content."
            : "Taking longer than expected. Auto-refreshing..."
          }
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${progressColor}`}
            style={{ width: `${progress}%` }}
          ></div>
        </div>

        {/* Retry Information */}
        {retryCount > 0 && (
          <div className="text-sm text-gray-500 space-y-2">
            <div className="flex justify-between">
              <span>Retry Attempt:</span>
              <span className={isNearMaxRetries ? 'text-red-600 font-semibold' : 'text-blue-600'}>
                {retryCount} / {maxRetries}
              </span>
            </div>
            
            {isNearMaxRetries && (
              <div className="text-red-600 text-xs">
                ⚠️ Reaching maximum retry attempts
              </div>
            )}
          </div>
        )}

        {/* Tips for users */}
        <div className="mt-6 p-3 bg-blue-50 rounded-lg text-left">
          <h4 className="text-sm font-semibold text-blue-900 mb-2">💡 Having trouble?</h4>
          <ul className="text-xs text-blue-800 space-y-1">
            <li>• Check your internet connection</li>
            <li>• Try refreshing your browser</li>
            <li>• Clear your browser cache</li>
            <li>• Contact support if issues persist</li>
          </ul>
        </div>

        {/* Manual refresh button */}
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
        >
          Refresh Now
        </button>
      </div>
    </div>
  );
}