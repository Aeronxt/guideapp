/**
 * Notification Manager Service
 * Provides high-level functions for sending push notifications
 */

interface SendNotificationOptions {
  user_ids?: string[];
  all_users?: boolean;
  title: string;
  body: string;
  data?: Record<string, string>;
}

interface SendToTokenOptions {
  device_token: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Send push notifications to specific users or all users
 */
export async function sendPushNotification(options: SendNotificationOptions): Promise<{
  success: boolean;
  sent?: number;
  failed?: number;
  message?: string;
  error?: string;
}> {
  try {
    const response = await fetch('/api/push-notifications/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(options),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || 'Failed to send notification',
      };
    }

    return result;
  } catch (error) {
    console.error('Error sending push notification:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send push notification to a specific device token (for testing)
 */
export async function sendPushToToken(options: SendToTokenOptions): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  try {
    const response = await fetch('/api/push-notifications/send', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(options),
    });

    const result = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: result.error || 'Failed to send notification',
      };
    }

    return result;
  } catch (error) {
    console.error('Error sending push notification to token:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send order notification when a new order is created
 */
export async function sendOrderNotification(params: {
  user_id: string;
  order_id: string;
  customer_name: string;
  amount: number;
  currency?: string;
}) {
  return await sendPushNotification({
    user_ids: [params.user_id],
    title: 'New Order Received',
    body: `${params.customer_name} placed an order for ${params.currency || 'USD'} ${params.amount}`,
    data: {
      type: 'order',
      order_id: params.order_id,
      customer_name: params.customer_name,
    },
  });
}

/**
 * Send payment notification when payment is received
 */
export async function sendPaymentNotification(params: {
  user_id: string;
  transaction_id: string;
  amount: number;
  currency?: string;
}) {
  return await sendPushNotification({
    user_ids: [params.user_id],
    title: 'Payment Received',
    body: `You received a payment of ${params.currency || 'USD'} ${params.amount}`,
    data: {
      type: 'payment',
      transaction_id: params.transaction_id,
    },
  });
}

/**
 * Send low stock notification
 */
export async function sendLowStockNotification(params: {
  user_id: string;
  product_name: string;
  stock_count: number;
}) {
  return await sendPushNotification({
    user_ids: [params.user_id],
    title: 'Low Stock Alert',
    body: `${params.product_name} is running low (${params.stock_count} remaining)`,
    data: {
      type: 'inventory',
      product_name: params.product_name,
      stock_count: params.stock_count.toString(),
    },
  });
}

/**
 * Send custom notification to specific user
 */
export async function sendCustomNotification(params: {
  user_id: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}) {
  return await sendPushNotification({
    user_ids: [params.user_id],
    title: params.title,
    body: params.body,
    data: params.data,
  });
}

/**
 * Broadcast notification to all users
 */
export async function broadcastNotification(params: {
  title: string;
  body: string;
  data?: Record<string, string>;
}) {
  return await sendPushNotification({
    all_users: true,
    title: params.title,
    body: params.body,
    data: params.data,
  });
}

