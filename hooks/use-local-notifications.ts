import { useEffect, useState, useCallback } from 'react';
import {
  NotificationService,
  NotificationOptions,
  NotificationHelpers,
} from '@/lib/services/notification-service';

interface PermissionState {
  granted: boolean;
  checked: boolean;
}

interface UseNotificationsReturn {
  permission: PermissionState;
  requestPermission: () => Promise<void>;
  schedule: (options: NotificationOptions) => Promise<void>;
  cancel: (id: number) => Promise<void>;
  cancelAll: () => Promise<void>;
  scheduleAfterMinutes: (
    title: string,
    body: string,
    minutes: number
  ) => Promise<void>;
  scheduleAtTime: (
    title: string,
    body: string,
    date: Date
  ) => Promise<void>;
  sendNow: (title: string, body: string) => Promise<void>;
  pendingNotifications: any[];
  isLoading: boolean;
}

/**
 * React hook for managing local notifications
 */
export function useLocalNotifications(): UseNotificationsReturn {
  const [permission, setPermission] = useState<PermissionState>({
    granted: false,
    checked: false,
  });
  const [pendingNotifications, setPendingNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Check permission status on mount
  useEffect(() => {
    checkPermission();
    loadPendingNotifications();

    // Set up listeners
    let receivedListener: any;
    let actionListener: any;

    Promise.all([
      NotificationService.addReceivedListener((notification) => {
        console.log('Notification received:', notification);
      }),
      NotificationService.addActionPerformedListener((notification) => {
        console.log('Notification action performed:', notification);
      })
    ]).then(([received, action]) => {
      receivedListener = received;
      actionListener = action;
    });

    // Cleanup listeners on unmount
    return () => {
      if (receivedListener && typeof receivedListener.remove === 'function') {
        receivedListener.remove();
      }
      if (actionListener && typeof actionListener.remove === 'function') {
        actionListener.remove();
      }
    };
  }, []);

  const checkPermission = async () => {
    try {
      const result = await NotificationService.checkPermission();
      setPermission({
        granted: result.display === 'granted',
        checked: true,
      });
    } catch (error) {
      console.error('Error checking permission:', error);
      setPermission({ granted: false, checked: true });
    }
  };

  const requestPermission = async () => {
    setIsLoading(true);
    try {
      const result = await NotificationService.requestPermission();
      setPermission({
        granted: result.display === 'granted',
        checked: true,
      });
    } catch (error) {
      console.error('Error requesting permission:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const schedule = useCallback(async (options: NotificationOptions) => {
    if (!permission.granted && permission.checked) {
      await requestPermission();
    }

    try {
      await NotificationService.schedule(options);
      loadPendingNotifications();
    } catch (error) {
      console.error('Error scheduling notification:', error);
    }
  }, [permission]);

  const cancel = useCallback(async (id: number) => {
    try {
      await NotificationService.cancel(id);
      loadPendingNotifications();
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }, []);

  const cancelAll = useCallback(async () => {
    try {
      await NotificationService.cancelAll();
      setPendingNotifications([]);
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }, []);

  const scheduleAfterMinutes = useCallback(
    async (title: string, body: string, minutes: number) => {
      if (!permission.granted && permission.checked) {
        await requestPermission();
      }

      try {
        await NotificationHelpers.scheduleAfterMinutes(title, body, minutes);
        loadPendingNotifications();
      } catch (error) {
        console.error('Error scheduling notification:', error);
      }
    },
    [permission]
  );

  const scheduleAtTime = useCallback(
    async (title: string, body: string, date: Date) => {
      if (!permission.granted && permission.checked) {
        await requestPermission();
      }

      try {
        await NotificationHelpers.scheduleAtTime(title, body, date);
        loadPendingNotifications();
      } catch (error) {
        console.error('Error scheduling notification:', error);
      }
    },
    [permission]
  );

  const sendNow = useCallback(
    async (title: string, body: string) => {
      if (!permission.granted && permission.checked) {
        await requestPermission();
      }

      try {
        await NotificationHelpers.sendNow(title, body);
        loadPendingNotifications();
      } catch (error) {
        console.error('Error sending notification:', error);
      }
    },
    [permission]
  );

  const loadPendingNotifications = async () => {
    try {
      const result = await NotificationService.getPending();
      setPendingNotifications(result.notifications);
    } catch (error) {
      console.error('Error loading pending notifications:', error);
    }
  };

  return {
    permission,
    requestPermission,
    schedule,
    cancel,
    cancelAll,
    scheduleAfterMinutes,
    scheduleAtTime,
    sendNow,
    pendingNotifications,
    isLoading,
  };
}

/**
 * Simplified hook for basic notification operations
 */
export function useSimpleNotifications() {
  const notifications = useLocalNotifications();

  const notify = useCallback(
    async (title: string, body: string, minutes?: number) => {
      if (minutes !== undefined) {
        await notifications.scheduleAfterMinutes(title, body, minutes);
      } else {
        await notifications.sendNow(title, body);
      }
    },
    [notifications]
  );

  return {
    ...notifications,
    notify,
  };
}
