import { useEffect, useState, useCallback, useRef } from 'react';
import { PushNotificationService, PushNotificationToken, PushNotificationData } from '@/lib/services/push-notification-service';
import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';
import type { Device } from '@capacitor/device';

interface PermissionState {
  receive: 'granted' | 'denied' | 'prompt';
  checked: boolean;
}

interface UsePushNotificationsReturn {
  permission: PermissionState;
  token: string | null;
  requestPermission: () => Promise<void>;
  register: () => Promise<void>;
  initialize: () => Promise<void>;
  latestNotification: PushNotificationData | null;
  addListeners: () => Promise<void>;
  removeListeners: () => void;
  clearDeliveredNotifications: () => Promise<void>;
}

/**
 * React hook for managing push notifications
 */
export function usePushNotifications(): UsePushNotificationsReturn {
  const [permission, setPermission] = useState<PermissionState>({
    receive: 'prompt',
    checked: false,
  });
  const [token, setToken] = useState<string | null>(null);
  const [latestNotification, setLatestNotification] = useState<PushNotificationData | null>(null);
  const listenersRef = useRef<any[]>([]);
  const [hasInitialized, setHasInitialized] = useState(false);

  // DON'T auto-initialize on mount anymore - only initialize after login
  // Cleanup listeners on unmount
  useEffect(() => {
    return () => {
      listenersRef.current.forEach(listener => {
        if (listener && typeof listener.remove === 'function') {
          listener.remove();
        }
      });
      listenersRef.current = [];
    };
  }, []);

  const initializePushNotifications = async () => {
    try {
      // Only initialize if user is logged in
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.log('User not logged in, skipping push notification initialization');
        return;
      }

      // Check permission
      const result = await PushNotificationService.checkPermission();
      setPermission({
        receive: result.receive,
        checked: true,
      });

      // If granted, register for push
      if (result.receive === 'granted') {
        await PushNotificationService.register();
        await addListeners();
      }
    } catch (error) {
      console.error('Error initializing push notifications:', error);
      setPermission({
        receive: 'denied',
        checked: true,
      });
    }
  };

  const addListeners = async () => {
    try {
      // Registration listener
      const regListener = await PushNotificationService.addRegistrationListener(
        async (deviceToken) => {
          console.log('Device token received:', deviceToken.value);
          setToken(deviceToken.value);
          
          // Automatically save token to Supabase
          await saveDeviceToken(deviceToken.value);
        }
      );
      listenersRef.current.push(regListener);

      // Registration error listener
      const errorListener = await PushNotificationService.addRegistrationErrorListener(
        (error) => {
          console.error('Registration error:', error);
        }
      );
      listenersRef.current.push(errorListener);

      // Received notification listener
      const receivedListener = await PushNotificationService.addReceivedListener(
        (notification) => {
          console.log('Notification received:', notification);
          setLatestNotification(notification);
        }
      );
      listenersRef.current.push(receivedListener);

      // Action performed listener
      const actionListener = await PushNotificationService.addActionPerformedListener(
        (notification) => {
          console.log('Notification action performed:', notification);
          setLatestNotification(notification);
          
          // Handle navigation or other actions based on notification data
          // Example: navigateToPage(notification.data?.page);
        }
      );
      listenersRef.current.push(actionListener);
    } catch (error) {
      console.error('Error adding listeners:', error);
    }
  };

  const removeListeners = () => {
    PushNotificationService.removeAllListeners();
    listenersRef.current = [];
  };

  const requestPermission = async () => {
    if (!Capacitor.isNativePlatform()) {
      console.log('Push notifications are only available on native platforms');
      return;
    }

    try {
      // Check if user is logged in
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.log('User must be logged in to request notification permissions');
        return;
      }

      const result = await PushNotificationService.requestPermission();
      setPermission({
        receive: result.receive,
        checked: true,
      });

      if (result.receive === 'granted') {
        await PushNotificationService.register();
        await addListeners();
      }
    } catch (error) {
      console.error('Error requesting push notification permission:', error);
    }
  };

  const register = async () => {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await PushNotificationService.register();
    } catch (error) {
      console.error('Error registering for push notifications:', error);
    }
  };

  const clearDeliveredNotifications = async () => {
    try {
      await PushNotificationService.removeAllDeliveredNotifications();
    } catch (error) {
      console.error('Error clearing delivered notifications:', error);
    }
  };

  // Function to save device token to Supabase
  const saveDeviceToken = async (tokenValue: string) => {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        console.log('No user logged in, skipping token save');
        return;
      }

      // Get device info
      const deviceInfo: any = {
        value: tokenValue,
        timestamp: new Date().toISOString(),
      };

      // Try to get device info if available
      if (Capacitor.isNativePlatform()) {
        try {
          const { Device } = await import('@capacitor/device');
          const deviceId = await Device.getId();
          const platformInfo = await Device.getInfo();
          
          deviceInfo.device_id = deviceId.identifier;
          deviceInfo.platform_name = platformInfo.name;
          deviceInfo.model = platformInfo.model;
          deviceInfo.operating_system = platformInfo.operatingSystem;
          deviceInfo.os_version = platformInfo.osVersion;
        } catch (deviceError) {
          console.warn('Could not fetch device info:', deviceError);
        }
      }

      // Determine platform
      const platform = Capacitor.getPlatform() === 'ios' ? 'ios' : 
                      Capacitor.getPlatform() === 'android' ? 'android' : 'web';

      // Save to Supabase
      const { data, error } = await supabase
        .from('device_tokens' as any)
        .upsert({
          user_id: user.id,
          device_token: tokenValue,
          platform,
          device_info: deviceInfo,
          is_active: true,
        }, {
          onConflict: 'user_id,device_token',
        });

      if (error) {
        console.error('Error saving device token to Supabase:', error);
      } else {
        console.log('Device token saved successfully:', data);
      }

      // Also send to API for consistency
      try {
        await fetch('/api/push-notifications/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            device_token: tokenValue,
            platform,
            device_info: deviceInfo,
            user_id: user.id,
          }),
        });
      } catch (apiError) {
        console.warn('Could not send token to API:', apiError);
      }
    } catch (error) {
      console.error('Error in saveDeviceToken:', error);
    }
  };

  return {
    permission,
    token,
    requestPermission,
    register,
    initialize: initializePushNotifications,
    latestNotification,
    addListeners,
    removeListeners,
    clearDeliveredNotifications,
  };
}

/**
 * Simplified hook for basic push notification operations
 */
export function useSimplePushNotifications() {
  const {
    permission,
    token,
    requestPermission,
    initialize,
    latestNotification,
  } = usePushNotifications();

  const isReady = permission.receive === 'granted' && token !== null;

  return {
    isReady,
    permission,
    token,
    requestPermission,
    initialize,
    latestNotification,
  };
}

/**
 * Hook that automatically initializes after login
 * Use this in protected pages (like dashboard) to auto-setup notifications
 */
export function usePushNotificationsAfterLogin() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  
  useEffect(() => {
    // Check login status
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsLoggedIn(!!user);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session?.user);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const pushNotif = usePushNotifications();

  // Auto-initialize when user logs in
  useEffect(() => {
    if (isLoggedIn && Capacitor.isNativePlatform() && !pushNotif.permission.checked) {
      console.log('User logged in, initializing push notifications...');
      pushNotif.initialize();
    }
  }, [isLoggedIn, pushNotif.permission.checked]);

  return pushNotif;
}

