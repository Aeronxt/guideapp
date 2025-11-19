'use client'

import React, { useState, useEffect } from 'react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { usePushNotificationsAfterLogin } from '@/hooks/use-push-notifications';
import { Bell, CheckCircle, XCircle, Copy, Trash2 } from 'lucide-react';
import { Capacitor } from '@capacitor/core';

export function PushNotificationTestPanel() {
  const {
    permission,
    token,
    requestPermission,
    latestNotification,
    clearDeliveredNotifications,
  } = usePushNotificationsAfterLogin();

  const [copied, setCopied] = useState(false);

  const handleRequestPermission = async () => {
    await requestPermission();
  };

  const handleCopyToken = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClearNotifications = async () => {
    await clearDeliveredNotifications();
  };

  // Check if we're on a native platform
  const isNative = Capacitor.isNativePlatform();

  return (
    <Card className="rounded-3xl border-gray-200">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Push Notifications Test
          </CardTitle>
          <Badge
            className={
              permission.receive === 'granted'
                ? 'bg-green-100 text-green-700'
                : permission.receive === 'denied'
                ? 'bg-red-100 text-red-700'
                : 'bg-yellow-100 text-yellow-700'
            }
          >
            {permission.receive === 'granted' ? (
              <span className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Granted
              </span>
            ) : permission.receive === 'denied' ? (
              <span className="flex items-center gap-1">
                <XCircle className="w-3 h-3" />
                Denied
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <XCircle className="w-3 h-3" />
                Not Requested
              </span>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isNative && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
            <p className="text-sm text-blue-800">
              Push notifications are only available on native iOS/Android platforms. 
              This panel works on the mobile app.
            </p>
          </div>
        )}

        {isNative && !permission.checked && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
            <p className="text-sm text-yellow-800 mb-3">
              Checking push notification status...
            </p>
          </div>
        )}

        {isNative && permission.checked && permission.receive !== 'granted' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
            <p className="text-sm text-yellow-800 mb-3">
              Push notifications are not enabled. Request permission to enable.
            </p>
            <Button
              onClick={handleRequestPermission}
              className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              Request Permission
            </Button>
          </div>
        )}

        {isNative && permission.receive === 'granted' && (
          <>
            {!token && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                <p className="text-sm text-blue-800">
                  Waiting for device token registration...
                </p>
              </div>
            )}

            {token && (
              <div className="space-y-3">
                <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-medium text-gray-700">Device Token</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleCopyToken}
                      className="h-8"
                    >
                      {copied ? (
                        'Copied!'
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs font-mono text-gray-600 break-all">
                    {token}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    Send this token to your server to enable push notifications for this device.
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {latestNotification && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <Bell className="w-4 h-4 text-gray-500" />
              <p className="text-sm font-medium text-gray-700">
                Latest Notification
              </p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg text-sm">
              <p className="font-medium text-gray-900">
                {latestNotification.title || 'No title'}
              </p>
              <p className="text-gray-600 mt-1">
                {latestNotification.body || 'No body'}
              </p>
              {latestNotification.data && (
                <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto">
                  {JSON.stringify(latestNotification.data, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}

        {permission.receive === 'granted' && (
          <Button
            onClick={handleClearNotifications}
            variant="outline"
            className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear Delivered Notifications
          </Button>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-500">
            <strong>Next Steps:</strong>
          </p>
          <ul className="text-xs text-gray-500 mt-2 space-y-1 ml-4 list-disc">
            <li>Copy your device token</li>
            <li>Configure Firebase Cloud Messaging (FCM)</li>
            <li>Upload APNs key to Firebase</li>
            <li>Send token to your server</li>
            <li>Test push notifications from your server</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

