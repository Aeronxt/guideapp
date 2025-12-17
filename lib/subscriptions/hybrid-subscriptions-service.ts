/**
 * Hybrid Subscriptions Service
 * 
 * Platform-specific IAP implementation:
 * - iOS: Uses @squareetlabs/capacitor-subscriptions (StoreKit 2)
 * - Android: Uses RevenueCat
 * 
 * This provides a unified API regardless of platform.
 */

import { Capacitor } from '@capacitor/core'
import { Purchases } from '@revenuecat/purchases-capacitor'
import type { CustomerInfo, PurchasesPackage } from '@revenuecat/purchases-capacitor'
import { subscriptionsService as iosSubscriptionsService } from './capacitor-subscriptions-service'
import type { Product as IOSProduct } from '@squareetlabs/capacitor-subscriptions'

// RevenueCat configuration for Android
const REVENUECAT_ANDROID_CONFIG = {
  apiKey: 'goog_WeUeWuvTSZkXhAHbgQRhOsJXajb', // Android RevenueCat API key
  entitlementId: 'spensit_pro', // Entitlement ID from RevenueCat dashboard
  products: {
    starter: 'com.spensitmobile.app.starter', // Android product ID
    pro: 'com.spensitmobile.app.pro', // Android product ID
  },
}

interface UnifiedProduct {
  id: string
  title: string
  description: string
  price: string
  priceAmount: number
  currency: string
}

interface PurchaseResult {
  success: boolean
  message: string
  userCancelled?: boolean
  planType?: 'Starter' | 'Professional'
}

export class HybridSubscriptionsService {
  private platform: 'ios' | 'android' | 'web'
  private isInitialized = false
  private revenueCatCustomerInfo: CustomerInfo | null = null

  constructor() {
    this.platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web'
  }

  /**
   * Initialize the appropriate subscription service based on platform
   */
  async initialize(userId?: string): Promise<void> {
    if (this.isInitialized) {
      console.log('📱 [HybridSubs] Already initialized')
      return
    }

    console.log('📱 [HybridSubs] Initializing for platform:', this.platform)

    if (this.platform === 'ios') {
      // Initialize iOS Capacitor Subscriptions (no additional config needed)
      await iosSubscriptionsService.initialize()
      console.log('✅ [HybridSubs] iOS Capacitor Subscriptions initialized')
    } else if (this.platform === 'android') {
      // Initialize RevenueCat for Android
      try {
        await Purchases.configure({
          apiKey: REVENUECAT_ANDROID_CONFIG.apiKey,
          appUserID: userId,
        })
        console.log('✅ [HybridSubs] RevenueCat initialized for Android')

        // Get initial customer info
        const result = await Purchases.getCustomerInfo()
        this.revenueCatCustomerInfo = result.customerInfo
        console.log('📊 [HybridSubs] RevenueCat customer info loaded')
      } catch (error) {
        console.error('❌ [HybridSubs] RevenueCat initialization failed:', error)
        throw error
      }
    }

    this.isInitialized = true
  }

  /**
   * Check if user has an active subscription
   */
  async hasActiveSubscription(): Promise<boolean> {
    if (this.platform === 'web') {
      return false
    }

    if (this.platform === 'ios') {
      return await iosSubscriptionsService.hasActiveSubscription()
    } else {
      // Android: Check RevenueCat entitlements
      try {
        const result = await Purchases.getCustomerInfo()
        this.revenueCatCustomerInfo = result.customerInfo
        return result.customerInfo.entitlements.active[REVENUECAT_ANDROID_CONFIG.entitlementId] !== undefined
      } catch (error) {
        console.error('❌ [HybridSubs] Error checking Android subscription:', error)
        return false
      }
    }
  }

  /**
   * Get product details for a specific plan
   */
  async getProductDetails(planType: 'Starter' | 'Professional' = 'Professional'): Promise<UnifiedProduct | null> {
    if (this.platform === 'web') {
      return null
    }

    if (this.platform === 'ios') {
      // iOS: Use Capacitor Subscriptions
      const iosProduct = await iosSubscriptionsService.getProductDetails(planType)
      if (!iosProduct) return null

      return {
        id: iosProduct.productIdentifier,
        title: iosProduct.displayName || 'Spensit ' + planType,
        description: iosProduct.description || '',
        price: iosProduct.price || '',
        priceAmount: parseFloat(iosProduct.price) || 0,
        currency: 'USD', // iOS Product doesn't include currency, defaulting to USD
      }
    } else {
      // Android: Use RevenueCat
      try {
        const offerings = await Purchases.getOfferings()
        const currentOffering = offerings.current

        if (!currentOffering) {
          console.warn('⚠️ [HybridSubs] No current offering found in RevenueCat')
          return null
        }

        // Find the package for the requested plan type
        const productId = planType === 'Starter' 
          ? REVENUECAT_ANDROID_CONFIG.products.starter 
          : REVENUECAT_ANDROID_CONFIG.products.pro

        const pkg = currentOffering.availablePackages.find(
          (p: PurchasesPackage) => p.product.identifier === productId
        )

        if (!pkg) {
          console.warn('⚠️ [HybridSubs] Product not found:', productId)
          return null
        }

        return {
          id: pkg.product.identifier,
          title: pkg.product.title,
          description: pkg.product.description,
          price: pkg.product.priceString,
          priceAmount: pkg.product.price,
          currency: pkg.product.currencyCode,
        }
      } catch (error) {
        console.error('❌ [HybridSubs] Error getting Android product details:', error)
        return null
      }
    }
  }

  /**
   * Purchase a subscription
   */
  async purchaseSubscription(planType: 'Starter' | 'Professional' = 'Professional'): Promise<PurchaseResult> {
    if (this.platform === 'web') {
      return {
        success: false,
        message: 'Subscriptions not available on web',
      }
    }

    console.log('🛒 [HybridSubs] Initiating purchase for:', planType, 'on', this.platform)

    if (this.platform === 'ios') {
      // iOS: Use Capacitor Subscriptions
      return await iosSubscriptionsService.purchaseSubscription(planType)
    } else {
      // Android: Use RevenueCat
      try {
        const offerings = await Purchases.getOfferings()
        const currentOffering = offerings.current

        if (!currentOffering) {
          return {
            success: false,
            message: 'No subscription offerings available',
          }
        }

        // Find the package for the requested plan type
        const productId = planType === 'Starter' 
          ? REVENUECAT_ANDROID_CONFIG.products.starter 
          : REVENUECAT_ANDROID_CONFIG.products.pro

        const pkg = currentOffering.availablePackages.find(
          (p: PurchasesPackage) => p.product.identifier === productId
        )

        if (!pkg) {
          return {
            success: false,
            message: 'Product not found: ' + productId,
          }
        }

        // Make the purchase
        const result = await Purchases.purchasePackage({ aPackage: pkg })
        this.revenueCatCustomerInfo = result.customerInfo

        // Check if the entitlement is now active
        const hasAccess = result.customerInfo.entitlements.active[REVENUECAT_ANDROID_CONFIG.entitlementId] !== undefined

        if (hasAccess) {
          console.log('✅ [HybridSubs] Android purchase successful!')
          return {
            success: true,
            message: 'Purchase successful!',
            planType: planType,
          }
        } else {
          return {
            success: false,
            message: 'Purchase completed but entitlement not active',
          }
        }
      } catch (error: any) {
        console.error('❌ [HybridSubs] Android purchase error:', error)

        // Check if user cancelled
        if (error?.code === 1) {
          return {
            success: false,
            message: 'Purchase cancelled',
            userCancelled: true,
          }
        }

        return {
          success: false,
          message: error?.message || 'Purchase failed',
        }
      }
    }
  }

  /**
   * Restore purchases
   */
  async restorePurchases(): Promise<PurchaseResult> {
    if (this.platform === 'web') {
      return {
        success: false,
        message: 'Restore not available on web',
        planType: undefined,
      }
    }

    console.log('🔄 [HybridSubs] Restoring purchases on', this.platform)

    if (this.platform === 'ios') {
      // iOS: Use Capacitor Subscriptions
      return await iosSubscriptionsService.restorePurchases()
    } else {
      // Android: Use RevenueCat
      try {
        const result = await Purchases.restorePurchases()
        this.revenueCatCustomerInfo = result.customerInfo

        // Check if any entitlements are active
        const hasAccess = result.customerInfo.entitlements.active[REVENUECAT_ANDROID_CONFIG.entitlementId] !== undefined

        if (hasAccess) {
          console.log('✅ [HybridSubs] Android purchases restored!')
          
          // Determine which plan type based on product identifier
          const activeEntitlement = result.customerInfo.entitlements.active[REVENUECAT_ANDROID_CONFIG.entitlementId]
          const productId = activeEntitlement?.productIdentifier
          
          let planType: 'Starter' | 'Professional' = 'Professional'
          if (productId === REVENUECAT_ANDROID_CONFIG.products.starter) {
            planType = 'Starter'
          }

          return {
            success: true,
            message: 'Purchases restored successfully',
            planType: planType,
          }
        } else {
          return {
            success: false,
            message: 'No active subscriptions found',
          }
        }
      } catch (error: any) {
        console.error('❌ [HybridSubs] Android restore error:', error)
        return {
          success: false,
          message: error?.message || 'Failed to restore purchases',
        }
      }
    }
  }

  /**
   * Manage subscriptions (open native subscription management)
   */
  async manageSubscriptions(): Promise<void> {
    if (this.platform === 'ios') {
      await iosSubscriptionsService.manageSubscriptions()
    } else if (this.platform === 'android') {
      // For RevenueCat on Android, we can open Google Play subscriptions
      // Or use RevenueCat's customer center if you have the UI package
      await iosSubscriptionsService.manageSubscriptions() // This will open Google Play
    }
  }

  /**
   * Set up Android purchase listener (for RevenueCat, this is handled automatically)
   */
  setupAndroidPurchaseListener(callback: () => void): void {
    if (this.platform === 'android') {
      // RevenueCat handles this automatically through customer info updates
      console.log('📱 [HybridSubs] RevenueCat handles purchase updates automatically')
      
      // Set up customer info listener
      Purchases.addCustomerInfoUpdateListener((customerInfo: CustomerInfo) => {
        console.log('🔔 [HybridSubs] RevenueCat customer info updated')
        this.revenueCatCustomerInfo = customerInfo
        callback()
      })
    } else if (this.platform === 'ios') {
      // iOS uses Capacitor Subscriptions listener (not needed, purchase is blocking)
      console.log('📱 [HybridSubs] iOS purchases are blocking, no listener needed')
    }
  }

  /**
   * Get platform information
   */
  getPlatform(): 'ios' | 'android' | 'web' {
    return this.platform
  }

  /**
   * Check if platform supports subscriptions
   */
  isSupported(): boolean {
    return this.platform === 'ios' || this.platform === 'android'
  }

  /**
   * Get RevenueCat customer info (Android only)
   */
  getRevenueCatCustomerInfo(): CustomerInfo | null {
    return this.revenueCatCustomerInfo
  }
}

// Export singleton instance
export const hybridSubscriptionsService = new HybridSubscriptionsService()
