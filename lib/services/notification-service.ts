import { LocalNotifications } from '@capacitor/local-notifications';

export interface NotificationOptions {
  title: string;
  body: string;
  id?: number;
  schedule?: {
    at: Date;
    every?: 'year' | 'month' | 'two-weeks' | 'week' | 'day' | 'hour' | 'minute' | 'second';
    count?: number;
  };
  sound?: string | null;
  actionTypeId?: string;
  attachments?: any[] | null;
  extra?: any;
}

export class NotificationService {
  /**
   * Request permission to send local notifications
   */
  static async requestPermission(): Promise<{ display: string }> {
    try {
      const result = await LocalNotifications.requestPermissions();
      return result;
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      return { display: 'denied' };
    }
  }

  /**
   * Check if notifications are enabled
   */
  static async checkPermission(): Promise<{ display: string }> {
    try {
      const result = await LocalNotifications.checkPermissions();
      return result;
    } catch (error) {
      console.error('Error checking notification permission:', error);
      return { display: 'denied' };
    }
  }

  /**
   * Schedule a local notification
   */
  static async schedule(options: NotificationOptions): Promise<void> {
    try {
      const notification: any = {
        title: options.title,
        body: options.body,
        id: options.id || Date.now(),
        // Default to iOS system sound and vibration
        sound: options.sound !== undefined ? options.sound : 'default',
      };

      if (options.schedule) {
        notification.schedule = options.schedule;
      }
      if (options.actionTypeId) {
        notification.actionTypeId = options.actionTypeId;
      }
      if (options.attachments) {
        notification.attachments = options.attachments;
      }
      if (options.extra) {
        notification.extra = options.extra;
      }

      await LocalNotifications.schedule({
        notifications: [notification],
      });
    } catch (error) {
      console.error('Error scheduling notification:', error);
    }
  }

  /**
   * Schedule multiple local notifications
   */
  static async scheduleMultiple(notifications: NotificationOptions[]): Promise<void> {
    try {
      const formattedNotifications = notifications.map((notif) => {
        const notification: any = {
          title: notif.title,
          body: notif.body,
          id: notif.id || Date.now() + Math.random(),
          // Default to iOS system sound and vibration
          sound: notif.sound !== undefined ? notif.sound : 'default',
        };

        if (notif.schedule) {
          notification.schedule = notif.schedule;
        }
        if (notif.actionTypeId) {
          notification.actionTypeId = notif.actionTypeId;
        }
        if (notif.attachments) {
          notification.attachments = notif.attachments;
        }
        if (notif.extra) {
          notification.extra = notif.extra;
        }

        return notification;
      });

      await LocalNotifications.schedule({
        notifications: formattedNotifications,
      });
    } catch (error) {
      console.error('Error scheduling multiple notifications:', error);
    }
  }

  /**
   * Cancel a notification by ID
   */
  static async cancel(notificationId: number): Promise<void> {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: notificationId }] });
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  /**
   * Cancel multiple notifications by IDs
   */
  static async cancelMultiple(notificationIds: number[]): Promise<void> {
    try {
      await LocalNotifications.cancel({
        notifications: notificationIds.map((id) => ({ id })),
      });
    } catch (error) {
      console.error('Error canceling multiple notifications:', error);
    }
  }

  /**
   * Cancel all notifications
   */
  static async cancelAll(): Promise<void> {
    try {
      const { notifications } = await this.getPending();
      if (notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: notifications.map((n: any) => ({ id: n.id })),
        });
      }
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  /**
   * Get pending notifications
   */
  static async getPending(): Promise<{ notifications: any[] }> {
    try {
      const result = await LocalNotifications.getPending();
      return result;
    } catch (error) {
      console.error('Error getting pending notifications:', error);
      return { notifications: [] };
    }
  }

  /**
   * Get delivered notifications
   */
  static async getDelivered(): Promise<{ notifications: any[] }> {
    // Not available in Capacitor Local Notifications
    return { notifications: [] };
  }

  /**
   * Remove delivered notifications
   */
  static async removeDelivered(notificationIds: number[]): Promise<void> {
    // Not available in Capacitor Local Notifications
    console.log('removeDelivered is not available in Capacitor');
  }

  /**
   * Remove all delivered notifications
   */
  static async removeAllDelivered(): Promise<void> {
    // Not available in Capacitor Local Notifications
    console.log('removeAllDelivered is not available in Capacitor');
  }

  /**
   * Add listener for when notification is displayed
   */
  static addReceivedListener(callback: (notification: any) => void) {
    return LocalNotifications.addListener('localNotificationReceived', callback);
  }

  /**
   * Add listener for when notification action is performed (user taps on it)
   */
  static addActionPerformedListener(callback: (notification: any) => void) {
    return LocalNotifications.addListener('localNotificationActionPerformed', callback);
  }

  /**
   * Remove all listeners
   */
  static removeAllListeners() {
    LocalNotifications.removeAllListeners();
  }
}

// Convenience functions for common use cases
export class NotificationHelpers {
  /**
   * Schedule a notification for x minutes from now
   */
  static async scheduleAfterMinutes(
    title: string,
    body: string,
    minutes: number,
    id?: number
  ): Promise<void> {
    await NotificationService.schedule({
      title,
      body,
      id,
      schedule: {
        at: new Date(Date.now() + minutes * 60 * 1000),
      },
    });
  }

  /**
   * Schedule a notification for a specific date/time
   */
  static async scheduleAtTime(
    title: string,
    body: string,
    date: Date,
    id?: number
  ): Promise<void> {
    await NotificationService.schedule({
      title,
      body,
      id,
      schedule: {
        at: date,
      },
    });
  }

  /**
   * Schedule a daily recurring notification
   */
  static async scheduleDaily(
    title: string,
    body: string,
    atTime: Date,
    id?: number
  ): Promise<void> {
    await NotificationService.schedule({
      title,
      body,
      id,
      schedule: {
        at: atTime,
        every: 'day',
      },
    });
  }

  /**
   * Schedule a weekly recurring notification
   */
  static async scheduleWeekly(
    title: string,
    body: string,
    atTime: Date,
    id?: number
  ): Promise<void> {
    await NotificationService.schedule({
      title,
      body,
      id,
      schedule: {
        at: atTime,
        every: 'week',
      },
    });
  }

  /**
   * Send an immediate notification (requires app to be in background or closed)
   */
  static async sendNow(title: string, body: string, id?: number): Promise<void> {
    await NotificationService.schedule({
      title,
      body,
      id: id || Date.now(),
      schedule: {
        at: new Date(Date.now() + 100), // 100ms from now
      },
    });
  }
}
