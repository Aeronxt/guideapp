"use client";

import { lazy, Suspense, ComponentType } from 'react';
import { AutoRefreshWrapper } from './AutoRefreshWrapper';

interface DynamicComponentWithRefreshProps {
  component: () => Promise<{ default: ComponentType<any> }>;
  loadingComponent?: () => JSX.Element;
  timeoutMs?: number;
  maxRetries?: number;
  refreshMethod?: 'reload' | 'router' | 'custom';
}

// Enhanced dynamic loading with auto-refresh functionality
export function createDynamicComponentWithRefresh<T = any>({
  component,
  loadingComponent,
  timeoutMs = 3000,
  maxRetries = 10,
  refreshMethod = 'reload'
}: DynamicComponentWithRefreshProps) {
  
  const LoadingComponent = loadingComponent || (() => (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading component...</p>
      </div>
    </div>
  ));

  const DynamicComponent = lazy(component);

  return function WrappedComponent(props: T) {
    return (
      <AutoRefreshWrapper
        timeoutMs={timeoutMs}
        maxRetries={maxRetries}
        refreshMethod={refreshMethod}
        fallback={<LoadingComponent />}
      >
        <Suspense fallback={<LoadingComponent />}>
          <DynamicComponent {...props} />
        </Suspense>
      </AutoRefreshWrapper>
    );
  };
}

// Pre-configured components for different use cases
export const DynamicPageWithRefresh = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponentWithRefresh({
    component,
    timeoutMs: 3000,
    maxRetries: 10,
    refreshMethod: 'reload'
  });

export const DynamicChartWithRefresh = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponentWithRefresh({
    component,
    timeoutMs: 5000, // Charts might take longer
    maxRetries: 8,
    refreshMethod: 'router',
    loadingComponent: () => (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">Loading chart...</p>
        </div>
      </div>
    )
  });

export const DynamicAdminWithRefresh = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponentWithRefresh({
    component,
    timeoutMs: 3000,
    maxRetries: 12,
    refreshMethod: 'reload',
    loadingComponent: () => (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading admin panel...</p>
          </div>
        </div>
      </div>
    )
  });