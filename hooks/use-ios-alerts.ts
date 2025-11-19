"use client"

import { useEffect, useState } from 'react'
import { Dialog } from '@capacitor/dialog'
import { Capacitor } from '@capacitor/core'

export interface IOSAlertOptions {
  title?: string
  message: string
  buttonTitle?: string
  type?: 'success' | 'error' | 'warning' | 'info'
}

export function useIOSAlerts() {
  const [isIOS, setIsIOS] = useState(false)
  const [isCapacitor, setIsCapacitor] = useState(false)

  useEffect(() => {
    // Check if running on iOS in Capacitor
    const checkPlatform = async () => {
      if (typeof window !== 'undefined') {
        const capacitor = Capacitor.isNativePlatform()
        const platform = Capacitor.getPlatform()
        
        setIsCapacitor(capacitor)
        setIsIOS(capacitor && platform === 'ios')
      }
    }

    checkPlatform()
  }, [])

  const showAlert = async (options: IOSAlertOptions) => {
    if (isIOS && isCapacitor) {
      // Use native iOS alert
      try {
        await Dialog.alert({
          title: options.title || getDefaultTitle(options.type),
          message: options.message,
          buttonTitle: options.buttonTitle || 'OK'
        })
      } catch (error) {
        console.error('Failed to show native alert:', error)
        // Fallback to web alert
        window.alert(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`)
      }
    } else {
      // Fallback to web alert for non-iOS or web environments
      window.alert(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`)
    }
  }

  const showConfirm = async (options: IOSAlertOptions & { 
    confirmButtonTitle?: string
    cancelButtonTitle?: string 
  }) => {
    if (isIOS && isCapacitor) {
      // Use native iOS confirm dialog
      try {
        const result = await Dialog.confirm({
          title: options.title || getDefaultTitle(options.type),
          message: options.message,
          okButtonTitle: options.confirmButtonTitle || 'OK',
          cancelButtonTitle: options.cancelButtonTitle || 'Cancel'
        })
        return result.value
      } catch (error) {
        console.error('Failed to show native confirm:', error)
        // Fallback to web confirm
        return window.confirm(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`)
      }
    } else {
      // Fallback to web confirm
      return window.confirm(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`)
    }
  }

  const showPrompt = async (options: IOSAlertOptions & { 
    inputPlaceholder?: string
    inputText?: string
    okButtonTitle?: string
    cancelButtonTitle?: string 
  }) => {
    if (isIOS && isCapacitor) {
      // Use native iOS prompt dialog
      try {
        const result = await Dialog.prompt({
          title: options.title || getDefaultTitle(options.type),
          message: options.message,
          okButtonTitle: options.okButtonTitle || 'OK',
          cancelButtonTitle: options.cancelButtonTitle || 'Cancel',
          inputPlaceholder: options.inputPlaceholder || '',
          inputText: options.inputText || ''
        })
        return result
      } catch (error) {
        console.error('Failed to show native prompt:', error)
        // Fallback to web prompt
        const result = window.prompt(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`, options.inputText || '')
        return { value: result !== null, text: result || '' }
      }
    } else {
      // Fallback to web prompt
      const result = window.prompt(`${options.title || getDefaultTitle(options.type)}\n\n${options.message}`, options.inputText || '')
      return { value: result !== null, text: result || '' }
    }
  }

  return {
    isIOS,
    isCapacitor,
    showAlert,
    showConfirm,
    showPrompt
  }
}

function getDefaultTitle(type?: string): string {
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
