"use client";

import { lazy, Suspense, ComponentType } from 'react';

interface DynamicWrapperProps {
  component: () => Promise<{ default: ComponentType<any> }>;
  loading?: () => JSX.Element;
  fallback?: JSX.Element;
}

// Default loading component
const DefaultLoading = () => {
  const handleRefresh = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
        <button
          onClick={handleRefresh}
          className="mt-4 px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors duration-200"
        >
          Refresh if Not Loading
        </button>
      </div>
    </div>
  );
};

// Default admin layout loading
export const AdminLayoutLoading = () => {
  const handleRefresh = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <button
            onClick={handleRefresh}
            className="mt-4 px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors duration-200"
          >
            Refresh if Not Loading
          </button>
        </div>
      </div>
    </div>
  );
};

// Chart loading component
export const ChartLoading = () => (
  <div className="flex items-center justify-center h-64">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
  </div>
);

// Create dynamic component with consistent settings
export function createDynamicComponent<T = any>(
  component: () => Promise<{ default: ComponentType<T> }>,
  LoadingComponent: () => JSX.Element = DefaultLoading
) {
  const LazyComponent = lazy(component);
  
  return function DynamicWrapper(props: T) {
    return (
      <Suspense fallback={<LoadingComponent />}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}

// Pre-configured dynamic wrappers for common use cases
export const DynamicPageComponent = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponent(component, DefaultLoading);

export const DynamicChartComponent = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponent(component, ChartLoading);

export const DynamicAdminComponent = (component: () => Promise<{ default: ComponentType<any> }>) =>
  createDynamicComponent(component, AdminLayoutLoading);