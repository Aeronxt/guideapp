'use client'

import React, { useState } from 'react';
import { Button } from '@/app/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { useLocalNotifications } from '@/hooks/use-local-notifications';
import { Bell, Clock, CheckCircle, XCircle } from 'lucide-react';

export function NotificationTestPanel() {
  const [title, setTitle] = useState('New Order');
  const [body, setBody] = useState('You have received a new order!');
  const [minutes, setMinutes] = useState('1');
  const [showSuccess, setShowSuccess] = useState(false);

  const {
    permission,
    requestPermission,
    sendNow,
    scheduleAfterMinutes,
    cancelAll,
    pendingNotifications,
  } = useLocalNotifications();

  const handleSendNow = async () => {
    try {
      await sendNow(title, body);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  };

  const handleSchedule = async () => {
    try {
      const mins = parseInt(minutes);
      if (isNaN(mins) || mins <= 0) {
        alert('Please enter a valid number of minutes');
        return;
      }
      await scheduleAfterMinutes(title, body, mins);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to schedule notification:', error);
    }
  };

  const handleRequestPermission = async () => {
    try {
      await requestPermission();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to request permission:', error);
    }
  };

  const handleCancelAll = async () => {
    try {
      await cancelAll();
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (error) {
      console.error('Failed to cancel notifications:', error);
    }
  };

  return (
    <Card className="rounded-3xl border-gray-200">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Local Notifications Test
          </CardTitle>
          <Badge
            className={
              permission.granted
                ? 'bg-green-100 text-green-700'
                : 'bg-red-100 text-red-700'
            }
          >
            {permission.granted ? (
              <span className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Enabled
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <XCircle className="w-3 h-3" />
                Disabled
              </span>
            )}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!permission.granted && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-4">
            <p className="text-sm text-yellow-800 mb-3">
              Notifications are disabled. Request permission to enable.
            </p>
            <Button
              onClick={handleRequestPermission}
              className="w-full bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              Request Permission
            </Button>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <Label htmlFor="notification-title">Title</Label>
            <Input
              id="notification-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Notification title"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="notification-body">Body</Label>
            <Input
              id="notification-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Notification body"
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="notification-minutes">Schedule (minutes)</Label>
            <Input
              id="notification-minutes"
              type="number"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="Minutes"
              min="0"
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button
            onClick={handleSendNow}
            disabled={!permission.granted}
            className="bg-blue-600 hover:bg-blue-700"
          >
            Send Now
          </Button>
          <Button
            onClick={handleSchedule}
            disabled={!permission.granted}
            className="bg-purple-600 hover:bg-purple-700"
          >
            Schedule
          </Button>
        </div>

        <Button
          onClick={handleCancelAll}
          variant="outline"
          className="w-full border-red-300 text-red-700 hover:bg-red-50"
          disabled={pendingNotifications.length === 0}
        >
          Cancel All ({pendingNotifications.length})
        </Button>

        {showSuccess && (
          <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 bg-green-500 text-white px-6 py-3 rounded-full shadow-lg z-50">
            Action completed successfully!
          </div>
        )}

        {pendingNotifications.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <p className="text-sm font-medium text-gray-700">
                Pending Notifications ({pendingNotifications.length})
              </p>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {pendingNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className="bg-gray-50 p-3 rounded-lg text-sm"
                >
                  <p className="font-medium text-gray-900">{notif.title}</p>
                  <p className="text-gray-600">{notif.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
