"use client"

import * as React from "react"
import { useIOSAlerts } from "./use-ios-alerts"

export interface NativeToastOptions {
  title?: string
  description?: string
  variant?: 'default' | 'destructive' | 'success' | 'warning'
  duration?: number
  action?: {
    label: string
    onClick: () => void
  }
}

export function useNativeToast() {
  const { isIOS, isCapacitor, showAlert, showConfirm } = useIOSAlerts()

  const toast = React.useCallback((options: NativeToastOptions) => {
    const { title, description, variant = 'default', action } = options

    if (isIOS && isCapacitor) {
      // Use native iOS alert
      const alertType = variant === 'destructive' ? 'error' : 
                       variant === 'success' ? 'success' : 
                       variant === 'warning' ? 'warning' : 'info'

      if (action) {
        // Use confirm dialog for actions
        showConfirm({
          title: title || getDefaultTitle(alertType),
          message: description || '',
          type: alertType,
          confirmButtonTitle: action.label,
          cancelButtonTitle: 'Cancel'
        }).then((confirmed) => {
          if (confirmed) {
            action.onClick()
          }
        })
      } else {
        // Simple alert
        showAlert({
          title: title || getDefaultTitle(alertType),
          message: description || '',
          type: alertType
        })
      }
    } else {
      // Fallback to web alerts for non-iOS or web environments
      const message = `${title || getDefaultTitle('info')}\n\n${description || ''}`
      
      if (action) {
        const confirmed = window.confirm(`${message}\n\n${action.label}?`)
        if (confirmed) {
          action.onClick()
        }
      } else {
        window.alert(message)
      }
    }
  }, [isIOS, isCapacitor, showAlert, showConfirm])

  const success = React.useCallback((message: string, title?: string) => {
    toast({ title, description: message, variant: 'success' })
  }, [toast])

  const error = React.useCallback((message: string, title?: string) => {
    toast({ title, description: message, variant: 'destructive' })
  }, [toast])

  const warning = React.useCallback((message: string, title?: string) => {
    toast({ title, description: message, variant: 'warning' })
  }, [toast])

  const info = React.useCallback((message: string, title?: string) => {
    toast({ title, description: message, variant: 'default' })
  }, [toast])

  return {
    toast,
    success,
    error,
    warning,
    info,
    isIOS,
    isCapacitor
  }
}

function getDefaultTitle(type: string): string {
  switch (type) {
    case 'success':
      return 'Success'
    case 'error':
      return 'Error'
    case 'warning':
      return 'Warning'
    case 'info':
      return 'Information'
    default:
      return 'Notification'
  }
}
