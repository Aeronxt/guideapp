'use client'

import { ReactNode } from 'react';
import { ErrorBoundary, SuspenseErrorBoundary } from './ErrorBoundary';
import { AdminLayout } from './layout/AdminLayout';

interface PageWrapperProps {
  children: ReactNode;
  pageTitle?: string;
  useAdminLayout?: boolean;
  retryAttempts?: number;
}

export function PageWrapper({ 
  children, 
  pageTitle = "Page",
  useAdminLayout = true,
  retryAttempts = 3
}: PageWrapperProps) {
  const content = (
    <ErrorBoundary 
      componentName={pageTitle}
      retryAttempts={retryAttempts}
    >
      <SuspenseErrorBoundary componentName={`${pageTitle} Content`}>
        {children}
      </SuspenseErrorBoundary>
    </ErrorBoundary>
  );

  if (useAdminLayout) {
    return (
      <AdminLayout>
        {content}
      </AdminLayout>
    );
  }

  return content;
}

// Higher-order component for pages
export function withPageWrapper(
  PageComponent: React.ComponentType<any>,
  options: Omit<PageWrapperProps, 'children'> = {}
) {
  const WrappedPage = (props: any) => (
    <PageWrapper {...options}>
      <PageComponent {...props} />
    </PageWrapper>
  );

  WrappedPage.displayName = `withPageWrapper(${PageComponent.displayName || PageComponent.name})`;

  return WrappedPage;
}