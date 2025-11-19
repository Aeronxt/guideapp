"use client"

import React from 'react'
import { useNativeToast } from '@/hooks/use-native-toast'
import { useToast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function ToastDemo() {
  const { toast, success, error, warning, info, isIOS, isCapacitor } = useNativeToast()
  const { toast: webToast } = useToast()

  const handleNativeToast = () => {
    toast({
      title: 'Native Toast',
      description: 'This will show as a native iOS alert on iOS devices!',
      variant: 'success'
    })
  }

  const handleNativeError = () => {
    error('This is an error message that will show as a native iOS alert!')
  }

  const handleNativeWarning = () => {
    warning('This is a warning message!')
  }

  const handleNativeInfo = () => {
    info('This is an info message!')
  }

  const handleNativeWithAction = () => {
    toast({
      title: 'Action Required',
      description: 'Do you want to proceed with this action?',
      variant: 'warning',
      action: {
        label: 'Proceed',
        onClick: () => {
          success('Action completed successfully!')
        }
      }
    })
  }

  const handleWebToast = () => {
    webToast({
      title: 'Web Toast',
      description: 'This will show as a regular web toast',
      variant: 'default'
    })
  }

  return (
    <div className="p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>iOS Native Toast Demo</CardTitle>
          <CardDescription>
            Platform: {isIOS ? 'iOS' : 'Web'} | Capacitor: {isCapacitor ? 'Yes' : 'No'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button onClick={handleNativeToast} variant="default">
              Native Success Toast
            </Button>
            
            <Button onClick={handleNativeError} variant="destructive">
              Native Error Toast
            </Button>
            
            <Button onClick={handleNativeWarning} variant="outline">
              Native Warning Toast
            </Button>
            
            <Button onClick={handleNativeInfo} variant="secondary">
              Native Info Toast
            </Button>
            
            <Button onClick={handleNativeWithAction} variant="outline">
              Native Toast with Action
            </Button>
            
            <Button onClick={handleWebToast} variant="ghost">
              Web Toast (Fallback)
            </Button>
          </div>
          
          <div className="mt-6 p-4 bg-muted rounded-lg">
            <h3 className="font-semibold mb-2">How it works:</h3>
            <ul className="text-sm space-y-1">
              <li>• On iOS devices: Uses native iOS alerts via Capacitor Dialog plugin</li>
              <li>• On web/other platforms: Falls back to web alerts</li>
              <li>• The existing toast system automatically detects the platform</li>
              <li>• No changes needed in existing code - it just works!</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
