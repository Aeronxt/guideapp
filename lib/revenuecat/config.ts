import { Purchases, LOG_LEVEL } from '@revenuecat/purchases-capacitor'
import { Capacitor } from '@capacitor/core'

export const REVENUECAT_CONFIG = {
  apiKey: 'test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd',
  entitlementId: 'entl7912185e4f', // Main entitlement ID for Spensit Plans
  legacyEntitlementId: 'Spensit Pro', // Legacy entitlement ID for backward compatibility
  offeringId: 'Spensit Plans', // Offering identifier
  products: {
    monthly: 'monthly',
    yearly: 'yearly',
    lifetime: 'lifetime',
  },
} as const

export async function initializeRevenueCat(userId?: string): Promise<boolean> {
  try {
    if (!Capacitor.isNativePlatform()) {
      console.warn('RevenueCat: Not running on native platform, skipping initialization')
      return false
    }

    await Purchases.configure({
      apiKey: REVENUECAT_CONFIG.apiKey,
      appUserID: userId,
    })

    if (__DEV__) {
      await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG })
    }

    console.log('RevenueCat: Successfully initialized')
    return true
  } catch (error) {
    console.error('RevenueCat: Initialization failed', error)
    return false
  }
}

export async function identifyUser(userId: string): Promise<void> {
  try {
    await Purchases.logIn({ appUserID: userId })
    console.log('RevenueCat: User identified', userId)
  } catch (error) {
    console.error('RevenueCat: Failed to identify user', error)
    throw error
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await Purchases.logOut()
    console.log('RevenueCat: User logged out')
  } catch (error) {
    console.error('RevenueCat: Failed to logout user', error)
    throw error
  }
}

declare const __DEV__: boolean | undefined
