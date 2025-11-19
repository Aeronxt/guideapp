/**
 * Remember Me Feature - Usage Examples
 * 
 * This file contains practical examples of how to use the auto-login
 * functionality throughout your application.
 */

import { autoLoginWithStoredCredentials, hasStoredCredentials } from '@/lib/rememberMe';

// ============================================================================
// EXAMPLE 1: Auto-login when user opens the app
// ============================================================================
// Use this in your main layout or app initialization

export async function tryAutoLoginOnAppStart() {
  // Check if credentials exist before attempting login
  if (hasStoredCredentials()) {
    console.log('Found stored credentials, attempting auto-login...');
    
    const result = await autoLoginWithStoredCredentials();
    
    if (result.success) {
      console.log('✅ User automatically logged in!');
      return true;
    } else {
      console.error('❌ Auto-login failed:', result.error);
      return false;
    }
  }
  
  console.log('No stored credentials found');
  return false;
}

// ============================================================================
// EXAMPLE 2: Auto-login with redirect
// ============================================================================
// Automatically login and redirect user to dashboard

export async function autoLoginAndRedirect(router: any) {
  const result = await autoLoginWithStoredCredentials();
  
  if (result.success) {
    // Successful login, redirect to dashboard
    router.push('/dashboard');
    return true;
  } else {
    // Failed login, redirect to signin
    router.push('/auth/signin');
    return false;
  }
}

// ============================================================================
// EXAMPLE 3: Silent auto-login with error handling
// ============================================================================
// Try to login silently, show error only if explicitly needed

export async function silentAutoLogin(showErrorToast?: (message: string) => void) {
  if (!hasStoredCredentials()) {
    return { success: false, reason: 'no_credentials' };
  }
  
  const result = await autoLoginWithStoredCredentials();
  
  if (!result.success && showErrorToast) {
    showErrorToast(result.error || 'Auto-login failed');
  }
  
  return {
    success: result.success,
    reason: result.success ? 'logged_in' : 'auth_failed',
    error: result.error
  };
}

// ============================================================================
// EXAMPLE 4: Check and auto-login before protected route
// ============================================================================
// Use in a custom hook for protected routes

export async function ensureAuthenticated(
  currentUser: any,
  router: any,
  toast: any
) {
  // User is already authenticated
  if (currentUser) {
    return true;
  }
  
  // Try auto-login
  if (hasStoredCredentials()) {
    const result = await autoLoginWithStoredCredentials();
    
    if (result.success) {
      toast({
        title: "Welcome back!",
        description: "You've been automatically logged in",
      });
      return true;
    }
  }
  
  // No credentials or login failed - redirect to signin
  toast({
    title: "Authentication required",
    description: "Please sign in to continue",
    variant: "destructive",
  });
  
  router.push('/auth/signin');
  return false;
}

// ============================================================================
// EXAMPLE 5: Auto-login button component
// ============================================================================
// Create a standalone "Quick Login" button

export function QuickLoginButtonExample() {
  const handleQuickLogin = async () => {
    if (!hasStoredCredentials()) {
      alert('No saved credentials found. Please login normally first with "Remember Me" checked.');
      return;
    }
    
    const result = await autoLoginWithStoredCredentials();
    
    if (result.success) {
      alert('✅ Logged in successfully!');
      // Redirect or refresh as needed
      window.location.href = '/dashboard';
    } else {
      alert('❌ Auto-login failed: ' + (result.error || 'Unknown error'));
    }
  };
  
  return (
    <button 
      onClick={handleQuickLogin}
      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
    >
      Quick Login
    </button>
  );
}

// ============================================================================
// EXAMPLE 6: Auto-login with loading state
// ============================================================================
// Show loading indicator while attempting auto-login

export async function autoLoginWithLoading(
  setLoading: (loading: boolean) => void,
  onSuccess: () => void,
  onError: (error: string) => void
) {
  setLoading(true);
  
  try {
    const result = await autoLoginWithStoredCredentials();
    
    if (result.success) {
      onSuccess();
    } else {
      onError(result.error || 'Auto-login failed');
    }
  } catch (error) {
    onError(error instanceof Error ? error.message : 'Unknown error');
  } finally {
    setLoading(false);
  }
}

// ============================================================================
// EXAMPLE 7: Auto-login on session expiry
// ============================================================================
// Automatically restore session when it expires

export function setupAutoLoginOnSessionExpiry(supabaseClient: any) {
  supabaseClient.auth.onAuthStateChange(async (event: string) => {
    if (event === 'SIGNED_OUT') {
      console.log('Session expired, attempting auto-restore...');
      
      const result = await autoLoginWithStoredCredentials();
      
      if (result.success) {
        console.log('✅ Session restored automatically');
      } else {
        console.log('❌ Could not restore session:', result.error);
      }
    }
  });
}

// ============================================================================
// EXAMPLE 8: Conditional auto-login (only on specific pages)
// ============================================================================
// Auto-login only when user tries to access certain pages

export async function conditionalAutoLogin(
  pathname: string,
  protectedPaths: string[]
) {
  // Only auto-login for protected paths
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path));
  
  if (isProtectedPath && hasStoredCredentials()) {
    const result = await autoLoginWithStoredCredentials();
    return result.success;
  }
  
  return false;
}

// ============================================================================
// EXAMPLE 9: Auto-login with retry logic
// ============================================================================
// Retry auto-login if it fails (useful for network issues)

export async function autoLoginWithRetry(
  maxRetries: number = 3,
  delayMs: number = 1000
): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    console.log(`Auto-login attempt ${attempt}/${maxRetries}...`);
    
    const result = await autoLoginWithStoredCredentials();
    
    if (result.success) {
      console.log('✅ Auto-login successful!');
      return true;
    }
    
    if (attempt < maxRetries) {
      console.log(`Retrying in ${delayMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  
  console.log('❌ Auto-login failed after all retries');
  return false;
}

// ============================================================================
// EXAMPLE 10: React Hook for auto-login
// ============================================================================
// Custom hook to handle auto-login in React components

import { useEffect, useState } from 'react';

export function useAutoLogin() {
  const [isAutoLoggingIn, setIsAutoLoggingIn] = useState(false);
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);
  const [autoLoginSuccess, setAutoLoginSuccess] = useState(false);
  
  useEffect(() => {
    const attemptAutoLogin = async () => {
      if (autoLoginAttempted) return;
      
      setIsAutoLoggingIn(true);
      setAutoLoginAttempted(true);
      
      const result = await autoLoginWithStoredCredentials();
      
      setAutoLoginSuccess(result.success);
      setIsAutoLoggingIn(false);
    };
    
    if (hasStoredCredentials()) {
      attemptAutoLogin();
    } else {
      setAutoLoginAttempted(true);
    }
  }, [autoLoginAttempted]);
  
  return {
    isAutoLoggingIn,
    autoLoginAttempted,
    autoLoginSuccess,
    hasCredentials: hasStoredCredentials()
  };
}

// Usage in a component:
// const { isAutoLoggingIn, autoLoginSuccess } = useAutoLogin();





