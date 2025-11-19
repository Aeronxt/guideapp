import { PushNotifications, PermissionStatus } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

export interface PushNotificationToken {
  value: string;
}

export interface PushNotificationData {
  title?: string;
  body?: string;
  data?: any;
  id?: string;
}

export interface PushNotificationPermission {
  receive: 'granted' | 'denied' | 'prompt';
}

export class PushNotificationService {
  /**
   * Request permission to receive push notifications
   */
  static async requestPermission(): Promise<PushNotificationPermission> {
    try {
      const result = await PushNotifications.requestPermissions();
      const mappedResult: PushNotificationPermission = {
        receive: result.receive === 'granted' ? 'granted' : 'denied'
      };
      
      if (result.receive === 'granted') {
        await PushNotifications.register();
      }
      return mappedResult;
    } catch (error) {
      console.error('Error requesting push notification permission:', error);
      return { receive: 'denied' };
    }
  }

  /**
   * Check current push notification permission status
   */
  static async checkPermission(): Promise<PushNotificationPermission> {
    try {
      const result = await PushNotifications.checkPermissions();
      const mappedResult: PushNotificationPermission = {
        receive: result.receive === 'granted' ? 'granted' : 'denied'
      };
      return mappedResult;
    } catch (error) {
      console.error('Error checking push notification permission:', error);
      return { receive: 'denied' };
    }
  }

  /**
   * Register for push notifications
   */
  static async register(): Promise<void> {
    try {
      await PushNotifications.register();
    } catch (error) {
      console.error('Error registering for push notifications:', error);
    }
  }

  /**
   * Add listener for device registration events
   */
  static async addRegistrationListener(
    callback: (token: PushNotificationToken) => void
  ) {
    return await PushNotifications.addListener('registration', token => {
      console.log('Push registration success, token:', token.value);
      callback(token);
    });
  }

  /**
   * Add listener for registration errors
   */
  static async addRegistrationErrorListener(
    callback: (error: any) => void
  ) {
    return await PushNotifications.addListener('registrationError', error => {
      console.error('Push registration error:', error);
      callback(error);
    });
  }

  /**
   * Add listener for when a push notification is received
   */
  static async addReceivedListener(
    callback: (notification: any) => void
  ) {
    return await PushNotifications.addListener('pushNotificationReceived', notification => {
      console.log('Push received:', notification);
      callback(notification);
    });
  }

  /**
   * Add listener for when user performs an action on a notification
   */
  static async addActionPerformedListener(
    callback: (notification: any) => void
  ) {
    return await PushNotifications.addListener('pushNotificationActionPerformed', notification => {
      console.log('Push action performed:', notification);
      callback(notification);
    });
  }

  /**
   * Get all delivered notifications
   */
  static async getDeliveredNotifications() {
    try {
      return await PushNotifications.getDeliveredNotifications();
    } catch (error) {
      console.error('Error getting delivered notifications:', error);
      return { notifications: [] };
    }
  }

  /**
   * Remove delivered notifications
   */
  static async removeDeliveredNotifications(
    notifications: any[]
  ) {
    try {
      return await PushNotifications.removeDeliveredNotifications({
        notifications,
      });
    } catch (error) {
      console.error('Error removing delivered notifications:', error);
    }
  }

  /**
   * Remove all delivered notifications
   */
  static async removeAllDeliveredNotifications() {
    try {
      const delivered = await this.getDeliveredNotifications();
      if (delivered.notifications.length > 0) {
        await this.removeDeliveredNotifications(
          delivered.notifications.map((n: any) => n)
        );
      }
    } catch (error) {
      console.error('Error removing all delivered notifications:', error);
    }
  }

  /**
   * Initialize push notifications with all listeners
   */
  static async initialize(onTokenReceived?: (token: string) => void) {
    if (!Capacitor.isNativePlatform()) {
      console.log('Push notifications are only available on native platforms');
      return;
    }

    try {
      // Request permission
      const result = await this.requestPermission();
      
      if (result.receive === 'granted') {
        // Register for push notifications
        await this.register();

        // Add registration listener
        await this.addRegistrationListener(token => {
          if (onTokenReceived) {
            onTokenReceived(token.value);
          }
        });

        // Add registration error listener
        await this.addRegistrationErrorListener(error => {
          console.error('Registration error:', error);
        });

        // Add notification received listener
        await this.addReceivedListener(notification => {
          console.log('Notification received in foreground:', notification);
        });

        // Add action performed listener
        await this.addActionPerformedListener(notification => {
          console.log('Notification action performed:', notification);
        });

        console.log('Push notifications initialized successfully');
      }
    } catch (error) {
      console.error('Error initializing push notifications:', error);
    }
  }

  /**
   * Remove all listeners
   */
  static removeAllListeners() {
    PushNotifications.removeAllListeners();
  }
}

/**
 * Helper functions for common push notification operations
 */
export class PushNotificationHelpers {
  /**
   * Setup push notifications with token callback
   */
  static setup(onTokenReceived: (token: string) => void) {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    PushNotificationService.initialize(onTokenReceived);
  }

  /**
   * Setup push notifications and save token to database
   */
  static async setupAndSave(
    onTokenReceived: (token: string) => Promise<void>
  ) {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    await PushNotificationService.initialize(async (token: string) => {
      await onTokenReceived(token);
    });
  }
}

