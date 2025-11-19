import { useEffect, useRef, useState } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { BiometricAuthService } from '@/lib/services/biometric-auth-service';
import { useAuth } from '@/contexts/UnifiedAuthContext';

export function useBiometricLock() {
  const { user } = useAuth();
  const [locked, setLocked] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const verifyingRef = useRef(false);
  const authenticatedRef = useRef(false); // Track if user has authenticated in current session
  const wasInBackgroundRef = useRef(false); // Track if app was in background
  const setupCompleteRef = useRef(false); // Track if initial setup is complete
  const previousAppStateRef = useRef<'active' | 'background'>('active'); // Track previous app state

  const refreshEnabled = async () => {
    const e = await BiometricAuthService.isEnabled();
    setEnabled(e);
  };

  const tryUnlock = async () => {
    if (verifyingRef.current) return;
    if (authenticatedRef.current && !wasInBackgroundRef.current) {
      // Already authenticated in this session and app hasn't been in background
      setLocked(false);
      return;
    }
    verifyingRef.current = true;
    try {
      const ok = await BiometricAuthService.verify('Unlock with Face ID/Touch ID');
      if (ok) {
        authenticatedRef.current = true;
        wasInBackgroundRef.current = false;
        setLocked(false);
      } else {
        setLocked(true);
      }
    } catch (error) {
      console.log('Biometric unlock failed:', error);
      setLocked(true);
    } finally {
      verifyingRef.current = false;
    }
  };

  useEffect(() => {
    refreshEnabled();
  }, []);

  useEffect(() => {
    const isNativeIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
    // Disable biometric lock to prevent conflicts with tab navigation
    if (!isNativeIOS || true) return;

    const setup = async () => {
      const available = await BiometricAuthService.isAvailable();
      const on = await BiometricAuthService.isEnabled();
      setEnabled(on && available.available);
      
      if (!on || !available.available) {
        setLocked(false);
        authenticatedRef.current = true; // No biometric lock needed
        setupCompleteRef.current = true;
        return;
      }

      // Lock when coming to foreground if enabled and user exists
      const sub = await App.addListener('appStateChange', async (state) => {
        if (!user) {
          authenticatedRef.current = false;
          setLocked(false);
          previousAppStateRef.current = state.isActive ? 'active' : 'background';
          return;
        }

        const currentState = state.isActive ? 'active' : 'background';
        const previousState = previousAppStateRef.current;

        // Only lock when transitioning from background to active
        // Don't lock if already authenticated and staying active
        if (currentState === 'active' && previousState === 'background') {
          previousAppStateRef.current = 'active';
          if (on && available.available) {
            // Mark that we came from background, so next unlock attempt will verify
            wasInBackgroundRef.current = true;
            authenticatedRef.current = false;
            setLocked(true);
            await tryUnlock();
          }
        } else if (currentState === 'background') {
          previousAppStateRef.current = 'background';
          wasInBackgroundRef.current = true;
          authenticatedRef.current = false;
          // Lock when going to background
          if (on && available.available) {
            setLocked(true);
          }
        } else if (currentState === 'active' && previousState === 'active') {
          // App is already active and staying active, don't do anything
          // This prevents repeated prompts when the app state doesn't actually change
          previousAppStateRef.current = 'active';
        }
      });

      // Initial lock on mount if enabled and authenticated (only once)
      if (!setupCompleteRef.current && user && on && available.available) {
        setupCompleteRef.current = true;
        wasInBackgroundRef.current = false;
        setLocked(true);
        await tryUnlock();
      } else if (!setupCompleteRef.current) {
        setupCompleteRef.current = true;
        // No biometric lock needed
        if (user) {
          authenticatedRef.current = true;
          setLocked(false);
        }
      }

      return () => {
        try { sub.remove(); } catch {}
      };
    };

    let cleanup: (() => void) | undefined;
    setup().then((c) => {
      cleanup = c as unknown as () => void;
    });
    return () => {
      try { cleanup?.(); } catch {}
    };
  }, [user]);

  // Reset authentication when user logs out
  useEffect(() => {
    if (!user) {
      authenticatedRef.current = false;
      wasInBackgroundRef.current = false;
      previousAppStateRef.current = 'active';
      setupCompleteRef.current = false;
      setLocked(false);
    }
  }, [user]);

  return { locked, enabled, refreshEnabled, tryUnlock };
}


