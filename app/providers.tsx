'use client'

import { Toaster } from "@/app/components/ui/toaster";
import { Toaster as Sonner } from "@/app/components/ui/sonner";
import { TooltipProvider } from "@/app/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CurrencyProvider } from "@/contexts/CurrencyContext";
import { UnifiedAuthProvider, useAuth } from "@/contexts/UnifiedAuthContext";
import { NavigationProvider } from "@/contexts/NavigationContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ModalProvider } from "@/contexts/ModalContext";
import { BottomNavProvider } from "@/contexts/BottomNavContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useState, Suspense, useEffect } from "react";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ClientOnlyHydrationFix } from "./components/ClientOnlyHydrationFix";
import NavigationLoaderWrapper from "./components/NavigationLoaderWrapper";
import '@/lib/i18n'; // Initialize i18n
import { useBiometricLock } from '@/hooks/use-biometric-lock';
import { Capacitor } from '@capacitor/core';
import { BiometricAuthService } from '@/lib/services/biometric-auth-service';
import { SubscriptionGuard } from './components/SubscriptionGuard';

// Loading fallback component
function LoadingFallback() {
  return null;
}

// Inner component that uses auth data
function ProvidersInner({ children }: { children: React.ReactNode }) {
  const { brand, user } = useAuth();
  const { locked } = useBiometricLock();

  // Biometric prompt disabled to prevent conflicts with tab navigation
  // useEffect(() => {
  //   const maybePrompt = async () => {
  //     if (!user) return;
  //     if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios')) return;
  //     const { available } = await BiometricAuthService.isAvailable();
  //     if (!available) return;
  //     const already = await BiometricAuthService.isEnabled();
  //     if (already) return;
  //     try {
  //       const { Dialog } = await import('@capacitor/dialog');
  //       const res = await Dialog.confirm({
  //         title: 'Enable Biometric Login?',
  //         message: 'Use Face ID / Touch ID to quickly unlock the app when you return.',
  //         okButtonTitle: 'Enable',
  //         cancelButtonTitle: 'Not now'
  //       });
  //       if (res.value) {
  //         const ok = await BiometricAuthService.verify('Enable biometric login');
  //         if (ok) {
  //           await BiometricAuthService.setEnabled(true);
  //         }
  //       }
  //     } catch {}
  //   };
  //   maybePrompt();
  // }, [user]);
  
  return (
    <ThemeProvider>
      <BottomNavProvider>
        <NavigationProvider>
          <LanguageProvider>
            <CurrencyProvider 
              brandId={brand?.id} 
              defaultCurrency={brand?.default_currency || undefined}
            >
              <ModalProvider>
                <TooltipProvider>
                  <SubscriptionGuard>
                    {children}
                  </SubscriptionGuard>
                  <Toaster />
                  <Sonner />
                  <NavigationLoaderWrapper />
                  {locked && (
                    <div className="fixed inset-0 z-[10000] bg-white flex items-center justify-center">
                      <div className="text-center">
                        <div className="animate-pulse text-gray-600">Authenticating…</div>
                      </div>
                    </div>
                  )}
                </TooltipProvider>
              </ModalProvider>
            </CurrencyProvider>
          </LanguageProvider>
        </NavigationProvider>
      </BottomNavProvider>
    </ThemeProvider>
  );
}

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  }));

  // Hide splash screen when providers are ready
  useEffect(() => {
    const hideSplash = async () => {
      try {
        if (typeof window !== 'undefined' && window.Capacitor) {
          const { SplashScreen } = await import('@capacitor/splash-screen');
          await SplashScreen.hide().catch(err => {
            console.log('Splash screen already hidden or not available:', err);
          });
        }
      } catch (error) {
        console.log('Could not hide splash screen:', error);
      }
    };

    // Wait for app to be ready
    const timer = setTimeout(() => {
      hideSplash();
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  // Override browser alerts with native iOS dialogs when running under Capacitor on iOS
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const Capacitor = window.Capacitor as
      | { isNativePlatform?: () => boolean; getPlatform?: () => string }
      | undefined;

    const isIOS = !!(Capacitor?.isNativePlatform?.() && Capacitor?.getPlatform?.() === 'ios');
    if (!isIOS) return;

    let restoreAlert: (() => void) | null = null;

    // Patch window.alert
    try {
      const originalAlert = window.alert.bind(window);
      restoreAlert = () => {
        window.alert = originalAlert;
      };
      window.alert = (message?: any) => {
        // Lazy import to keep web bundle light
        import('@capacitor/dialog')
          .then(({ Dialog }) => Dialog.alert({ title: 'Notification', message: String(message), buttonTitle: 'OK' }))
          .catch(() => originalAlert(message));
      };
    } catch {}

    return () => {
      try { restoreAlert?.(); } catch {}
    };
  }, []);

  return (
    <>
      <ClientOnlyHydrationFix />
      <ErrorBoundary componentName="Application Root" retryAttempts={3}>
        <Suspense fallback={<LoadingFallback />}>
          <QueryClientProvider client={queryClient}>
            <UnifiedAuthProvider>
              <ProvidersInner>
                {children}
              </ProvidersInner>
            </UnifiedAuthProvider>
          </QueryClientProvider>
        </Suspense>
      </ErrorBoundary>
    </>
  );
} 