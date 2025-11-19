"use client"

import { useEffect, useState } from 'react'
import { Device } from '@capacitor/device'
import { Capacitor } from '@capacitor/core'

export interface IOSDeviceInfo {
  isIOS: boolean
  isCapacitor: boolean
  iosVersion: number | null
  hasLiquidGlassSupport: boolean
  deviceModel: string | null
  platform: string
}

export function useIOSDeviceInfo() {
  const [deviceInfo, setDeviceInfo] = useState<IOSDeviceInfo>({
    isIOS: false,
    isCapacitor: false,
    iosVersion: null,
    hasLiquidGlassSupport: false,
    deviceModel: null,
    platform: 'web'
  })

  useEffect(() => {
    const checkDeviceInfo = async () => {
      if (typeof window === 'undefined') return

      try {
        const isCapacitor = Capacitor.isNativePlatform()
        const platform = Capacitor.getPlatform()
        const isIOS = isCapacitor && platform === 'ios'

        let iosVersion: number | null = null
        let deviceModel: string | null = null
        let hasLiquidGlassSupport = false

        if (isIOS && isCapacitor) {
          try {
            const deviceInfo = await Device.getInfo()
            deviceModel = deviceInfo.model

            // Extract iOS version from OS version string
            if (deviceInfo.osVersion) {
              const versionMatch = deviceInfo.osVersion.match(/^(\d+)/)
              if (versionMatch) {
                iosVersion = parseInt(versionMatch[1], 10)
              }
            }

            // iOS 18+ has liquid glass (glassmorphic) support
            // iOS 15-17 has modern translucent blur
            // iOS 14 and below has traditional translucent
            hasLiquidGlassSupport = iosVersion !== null && iosVersion >= 18
          } catch (error) {
            console.warn('Could not get device info:', error)
          }
        }

        setDeviceInfo({
          isIOS,
          isCapacitor,
          iosVersion,
          hasLiquidGlassSupport,
          deviceModel,
          platform: isCapacitor ? platform : 'web'
        })
      } catch (error) {
        console.error('Error detecting device info:', error)
      }
    }

    checkDeviceInfo()
  }, [])

  return deviceInfo
}
