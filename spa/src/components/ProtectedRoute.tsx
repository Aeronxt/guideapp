import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/UnifiedAuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * ProtectedRoute component that wraps routes requiring authentication.
 * 
 * Behavior:
 * - If user is not authenticated, redirects to /auth/signin
 * - If user is authenticated but has no brand, redirects to external signup
 * - If user is authenticated with brand, allows access to the route
 * - Shows loading state while checking authentication
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Check if current route is public
  const publicRoutes = ['/auth', '/auth/signin', '/join-team'];
  const isPublicRoute = publicRoutes.some(
    (route) => location.pathname === route || location.pathname.startsWith(`${route}/`)
  );
  const isPaymentRoute = location.pathname.startsWith('/pay/') || 
                        location.pathname.startsWith('/payment-success/');

  // Allow public and payment routes
  if (isPublicRoute || isPaymentRoute) {
    return <>{children}</>;
  }

  // Redirect to signin if no user
  if (!user) {
    // Store the attempted location so we can redirect back after login
    try {
      sessionStorage.setItem('auth_redirect_path', location.pathname + location.search);
    } catch (e) {
      // Ignore storage errors
    }
    return <Navigate to="/auth/signin" state={{ from: location }} replace />;
  }

  // If profile failed to load, force re-auth
  if (!profile) {
    return <Navigate to="/auth/signin" state={{ from: location }} replace />;
  }

  // If user has no brand, redirect to external signup
  const hasInvitationMetadata = user?.user_metadata?.invitation_brand_id;
  if (profile && !profile.brand_id && !hasInvitationMetadata) {
    window.location.href = 'https://my.spensit.com/signup/app/view';
    return null;
  }

  // User is authenticated with brand - allow access
  return <>{children}</>;
};

