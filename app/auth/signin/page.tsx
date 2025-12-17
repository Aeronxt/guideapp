"use client";

import { useAuth } from "@/contexts/UnifiedAuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

const SignInPageDemo = () => {
  const { user, profile, loading, refreshUserData } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSignInForm, setShowSignInForm] = useState(false);
  const [showTimeoutError, setShowTimeoutError] = useState(false);

  // Clear any stored credentials on mount to prevent auto-login
  useEffect(() => {
    try {
      localStorage.removeItem('spensit_remember_me');
    } catch (e) {
      // Ignore errors
    }
  }, []);

  // Profile loading timeout ref to prevent multiple timeouts
  const profileTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasTimedOutRef = useRef(false);

  // Track if we've already redirected to prevent multiple redirects
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    // Only run redirect logic if we're actually on the signin page
    // This prevents redirects when navigating between pages
    if (typeof window === 'undefined') return;
    const currentPath = window.location.pathname;
    if (!currentPath.includes('/auth/signin')) {
      return;
    }

    // Clear any existing timeout
    if (profileTimeoutRef.current) {
      clearTimeout(profileTimeoutRef.current);
      profileTimeoutRef.current = null;
    }

    // CRITICAL FIX: Only redirect after profile is fully loaded
    // Don't make redirect decisions when profile is still null/loading
    // Also check if we've already redirected to prevent loops
    if (user && !loading && profile !== null && !hasRedirectedRef.current) {
      // Profile is loaded - clear timeout and reset flag
      hasTimedOutRef.current = false;
      
      // Profile is loaded, now we can safely check brand_id
      if (!profile?.brand_id) {
        console.log('✅ User authenticated but no brand - redirecting to external signup');
        setIsSubmitting(false);
        hasRedirectedRef.current = true; // Mark as redirected
        window.location.href = 'https://my.spensit.com/signup/app/view';
      } else {
        // Check if there's a stored redirect path from ProtectedRoute
        let redirectPath = '/dashboard';
        try {
          const storedPath = sessionStorage.getItem('auth_redirect_path');
          if (storedPath && storedPath !== '/auth/signin') {
            redirectPath = storedPath;
            sessionStorage.removeItem('auth_redirect_path');
          }
        } catch (e) {
          // Ignore storage errors
        }
        console.log('✅ User authenticated with brand - redirecting to', redirectPath);
        
        // Mark as redirected BEFORE navigation to prevent re-triggering
        hasRedirectedRef.current = true;
        
        // Reset submitting state before redirect
        setIsSubmitting(false);
        
        // Ensure splash screen is hidden on iOS before navigation
        const hideSplashAndNavigate = async () => {
          try {
            if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
              const { SplashScreen } = await import('@capacitor/splash-screen');
              await SplashScreen.hide().catch(() => {
                // Ignore errors - splash might already be hidden
              });
            }
          } catch (error) {
            // Ignore errors
          }
          
          // On iOS Capacitor, use window.location for more reliable navigation
          if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
            // Use window.location for iOS to ensure navigation works
            window.location.href = redirectPath;
          } else {
            // Use router for web
            router.push(redirectPath);
          }
        };
        
        hideSplashAndNavigate();
      }
    } else if (user && !loading && profile === null && !hasTimedOutRef.current) {
      // Profile is still being fetched, set a single timeout
      console.log('⏳ User authenticated but profile still loading - waiting...');
      
      profileTimeoutRef.current = setTimeout(async () => {
        if (hasTimedOutRef.current) return; // Already handled
        
        hasTimedOutRef.current = true;
        console.error('❌ Profile loading timeout - profile failed to load after 15 seconds');
        
        // Try to refresh user data one more time
        toast({
          title: "Connection Error",
          description: "Profile loading is taking longer than expected. Retrying...",
          variant: "destructive",
        });
        
        // Attempt to manually refresh user data
        try {
          await refreshUserData();
          // If refresh succeeds, the effect will run again and handle redirect
          hasTimedOutRef.current = false; // Reset timeout flag if refresh succeeds
        } catch (e) {
          // If refresh fails, reload the page as last resort
          setTimeout(() => {
            if (typeof window !== 'undefined') {
              window.location.reload();
            }
          }, 2000);
        }
      }, 15000); // Increased to 15 seconds to match improved fetch retry logic
    }

    // Cleanup function
    return () => {
      if (profileTimeoutRef.current) {
        clearTimeout(profileTimeoutRef.current);
        profileTimeoutRef.current = null;
      }
    };
  }, [user, loading, profile, router, toast, refreshUserData]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    setShowTimeoutError(false);

    // Set a timeout to show error after 4 seconds
    const timeoutId = setTimeout(() => {
      setShowTimeoutError(true);
    }, 4000);
    
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      // Clear the timeout since we got a response
      clearTimeout(timeoutId);
      
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
        setIsSubmitting(false);
        setShowTimeoutError(false);
      } else {
        // Success - reset submitting state
        // The redirect will happen via useEffect when profile loads
        // But we reset isSubmitting to prevent stuck loading state
        setTimeout(() => {
          setIsSubmitting(false);
        }, 1000);
      }
    } catch (error) {
      // Clear the timeout on any error
      clearTimeout(timeoutId);
      setIsSubmitting(false);
      setShowTimeoutError(false);
    }
  };

  const handleSignInClick = () => {
    setShowSignInForm(true);
  };

  const handleSignUpClick = async () => {
    // Open signup page in native SFSafariViewController that slides up within the app
    try {
      if (Capacitor.isNativePlatform()) {
        // Use Capacitor Browser plugin for native SFSafariViewController experience
        await Browser.open({
          url: 'https://my.spensit.com/signup/app/view',
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        });
      } else {
        // Fallback for web - open in new tab
        if (typeof window !== 'undefined') {
          window.open('https://my.spensit.com/signup/app/view', '_blank');
        }
      }
    } catch (error) {
      console.error('Error opening signup:', error);
      // Fallback if Capacitor Browser fails
      if (typeof window !== 'undefined') {
        window.open('https://my.spensit.com/signup/app/view', '_system');
      }
    }
  };

  const handleForgotPasswordClick = async () => {
    // Open forgot password page in native SFSafariViewController that slides up within the app
    try {
      if (Capacitor.isNativePlatform()) {
        // Use Capacitor Browser plugin for native SFSafariViewController experience
        await Browser.open({
          url: 'https://my.spensit.com/forgotpassword/app/view',
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        });
      } else {
        // Fallback for web - open in new tab
        if (typeof window !== 'undefined') {
          window.open('https://my.spensit.com/forgotpassword/app/view', '_blank');
        }
      }
    } catch (error) {
      console.error('Error opening forgot password:', error);
      // Fallback if Capacitor Browser fails
      if (typeof window !== 'undefined') {
        window.open('https://my.spensit.com/forgotpassword/app/view', '_system');
      }
    }
  };

  const handleBackToOptions = () => {
    setShowSignInForm(false);
  };

  // Recovery mechanism for stuck loading states - removed to avoid conflicts with profile timeout

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-sm">Loading...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Background Image */}
      <div 
        className="fixed inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/theme/2342.png')`,
          backgroundAttachment: 'fixed',
          backgroundSize: 'cover'
        }}
      >
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-black/20"></div>
      </div>

      {/* Quarter Card Modal */}
      <div className={`fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-2xl transition-transform duration-500 ease-out ${
        showSignInForm ? 'translate-y-0' : 'translate-y-1/4'
      }`}>
        {/* Spacing area */}
        <div className="pt-4 pb-2"></div>

        {!showSignInForm ? (
          /* Initial Options */
          <div className="px-8 pb-8">
            {/* Pill Buttons */}
            <div className="space-y-4 mt-4">
              <button
                onClick={handleSignInClick}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                Sign In
              </button>
              
              <button
                onClick={handleSignUpClick}
                className="w-full py-4 bg-white text-blue-600 hover:bg-blue-50 font-semibold rounded-full transition-all duration-200"
              >
                Sign Up
              </button>
            </div>

            {/* Terms and Privacy Policy */}
            <div className="text-center mt-4 px-4">
              <p className="text-xs text-gray-500 leading-relaxed">
                By continuing, you are agreeing to the{' '}
                <a
                  href="https://spensit.com/termsandconditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-gray-600 underline"
                >
                  Terms and Conditions
                </a>
                {' '}and{' '}
                <a
                  href="https://spensit.com/privacypolicy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-gray-600 underline"
                >
                  Privacy Policy
                </a>
                {' '}of Spensit
              </p>
            </div>

            {/* Forgot Password */}
            <div className="text-center mt-6">
              <button
                onClick={handleForgotPasswordClick}
                className="text-sm text-gray-600 hover:text-blue-600 font-medium"
              >
                Forgot password?
              </button>
            </div>
          </div>
        ) : (
          /* Sign In Form */
          <div className="px-8 pb-8">
            {/* Logo */}
            <div className="flex justify-center mb-6">
              <img 
                src="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spensitlogo.png"
                alt="Spensit Logo"
                className="h-12 w-auto"
              />
            </div>

            {/* Header with back button */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={handleBackToOptions}
                className="p-2 rounded-full hover:bg-gray-100 transition-colors"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h2 className="text-xl font-semibold text-gray-800">Sign In</h2>
              <div className="w-10"></div> {/* Spacer for centering */}
            </div>
            
            <form onSubmit={handleSignIn} className="space-y-4">
              {/* Email Input */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-full text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {/* Password Input */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-full text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>

              {/* Forgot Password */}
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleForgotPasswordClick}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  Forgot password?
                </button>
              </div>

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Signing in..." : "Sign In"}
              </button>

              {/* Timeout Error Message */}
              {showTimeoutError && (
                <div className="mt-2 text-center">
                  <p className="text-sm text-red-600 font-medium animate-pulse">
                    Incorrect password or email address entered
                  </p>
                </div>
              )}
            </form>

            {/* Sign Up Link */}
            <div className="text-center mt-6">
              <span className="text-sm text-gray-600">Don't have an account? </span>
              <button
                type="button"
                onClick={handleSignUpClick}
                className="text-sm text-blue-600 hover:text-blue-700 font-semibold hover:underline"
              >
                Sign up
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SignInPageDemo; 