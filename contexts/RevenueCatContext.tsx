import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { Purchases } from '@revenuecat/purchases-capacitor'
import type {
  CustomerInfo,
  PurchasesOfferings,
  PurchasesPackage,
  PURCHASES_ERROR_CODE,
} from '@revenuecat/purchases-capacitor'
import { Capacitor } from '@capacitor/core'
import { REVENUECAT_CONFIG, initializeRevenueCat } from '../lib/revenuecat/config'

interface RevenueCatContextType {
  isInitialized: boolean
  isLoading: boolean
  customerInfo: CustomerInfo | null
  offerings: PurchasesOfferings | null
  hasProAccess: boolean
  error: string | null
  
  purchasePackage: (pkg: PurchasesPackage) => Promise<boolean>
  restorePurchases: () => Promise<boolean>
  refreshCustomerInfo: () => Promise<void>
  showPaywall: () => void
  showCustomerCenter: () => void
}

const RevenueCatContext = createContext<RevenueCatContextType | undefined>(undefined)

export const useRevenueCat = () => {
  const context = useContext(RevenueCatContext)
  if (!context) {
    throw new Error('useRevenueCat must be used within RevenueCatProvider')
  }
  return context
}

interface RevenueCatProviderProps {
  children: React.ReactNode
  userId?: string
}

export const RevenueCatProvider: React.FC<RevenueCatProviderProps> = ({ children, userId }) => {
  const [isInitialized, setIsInitialized] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null)
  const [offerings, setOfferings] = useState<PurchasesOfferings | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Check both new and legacy entitlement IDs for backward compatibility
  const hasProAccess = 
    customerInfo?.entitlements.active[REVENUECAT_CONFIG.entitlementId] !== undefined ||
    customerInfo?.entitlements.active[REVENUECAT_CONFIG.legacyEntitlementId] !== undefined

  const refreshCustomerInfo = useCallback(async () => {
    try {
      const result = await Purchases.getCustomerInfo()
      setCustomerInfo(result.customerInfo)
      setError(null)
    } catch (err) {
      console.error('RevenueCat: Failed to refresh customer info', err)
      setError('Failed to refresh customer info')
    }
  }, [])

  const loadOfferings = useCallback(async () => {
    try {
      console.log('🔄 RevenueCat: Loading offerings...')
      const result = await Purchases.getOfferings()
      console.log('✅ RevenueCat: Offerings loaded successfully:', {
        current: result.current?.identifier,
        allKeys: result.all ? Object.keys(result.all) : [],
        hasOfferings: !!result.current || (result.all && Object.keys(result.all).length > 0)
      })
      setOfferings(result as any)
      setError(null)
    } catch (err) {
      console.error('❌ RevenueCat: Failed to load offerings', err)
      setError('Failed to load offerings')
    }
  }, [])

  const purchasePackage = useCallback(async (pkg: PurchasesPackage): Promise<boolean> => {
    try {
      setIsLoading(true)
      const result = await Purchases.purchasePackage({ aPackage: pkg })
      setCustomerInfo(result.customerInfo)
      setError(null)
      
      // Check both new and legacy entitlement IDs
      const hasAccess = 
        result.customerInfo.entitlements.active[REVENUECAT_CONFIG.entitlementId] !== undefined ||
        result.customerInfo.entitlements.active[REVENUECAT_CONFIG.legacyEntitlementId] !== undefined
      return hasAccess
    } catch (err: any) {
      if (err?.code === 1) {
        console.log('RevenueCat: Purchase cancelled by user')
        setError('Purchase cancelled')
        return false
      }
      
      console.error('RevenueCat: Purchase failed', err)
      setError(err?.message || 'Purchase failed')
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const restorePurchases = useCallback(async (): Promise<boolean> => {
    try {
      setIsLoading(true)
      const result = await Purchases.restorePurchases()
      setCustomerInfo(result.customerInfo)
      setError(null)
      
      // Check both new and legacy entitlement IDs
      const hasAccess = 
        result.customerInfo.entitlements.active[REVENUECAT_CONFIG.entitlementId] !== undefined ||
        result.customerInfo.entitlements.active[REVENUECAT_CONFIG.legacyEntitlementId] !== undefined
      return hasAccess
    } catch (err: any) {
      console.error('RevenueCat: Restore failed', err)
      setError(err?.message || 'Restore failed')
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  const showPaywall = useCallback(() => {
    console.log('RevenueCat: Showing paywall (implement with PaywallComponent)')
  }, [])

  const showCustomerCenter = useCallback(() => {
    console.log('RevenueCat: Showing customer center (implement with CustomerCenterComponent)')
  }, [])

  useEffect(() => {
    const initialize = async () => {
      if (!Capacitor.isNativePlatform()) {
        console.warn('RevenueCat: Not on native platform')
        setIsLoading(false)
        return
      }

      try {
        const success = await initializeRevenueCat(userId)
        setIsInitialized(success)

        if (success) {
          await Promise.all([
            refreshCustomerInfo(),
            loadOfferings(),
          ])
        }
      } catch (err) {
        console.error('RevenueCat: Initialization error', err)
        setError('Failed to initialize RevenueCat')
      } finally {
        setIsLoading(false)
      }
    }

    initialize()
  }, [userId, refreshCustomerInfo, loadOfferings])

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !isInitialized) return

    const setupListener = async () => {
      try {
        await Purchases.addCustomerInfoUpdateListener((customerInfo: CustomerInfo) => {
          console.log('RevenueCat: Customer info updated', customerInfo)
          setCustomerInfo(customerInfo)
        })
      } catch (err) {
        console.error('RevenueCat: Failed to setup listener', err)
      }
    }

    setupListener()
  }, [isInitialized])

  const value: RevenueCatContextType = {
    isInitialized,
    isLoading,
    customerInfo,
    offerings,
    hasProAccess,
    error,
    purchasePackage,
    restorePurchases,
    refreshCustomerInfo,
    showPaywall,
    showCustomerCenter,
  }

  return (
    <RevenueCatContext.Provider value={value}>
      {children}
    </RevenueCatContext.Provider>
  )
}
