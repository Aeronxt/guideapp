/**
 * Capacitor Subscriptions Service
 * 
 * This service wraps @squareetlabs/capacitor-subscriptions for iOS in-app purchases
 * using StoreKit 2. It provides a clean API for subscription management.
 * 
 * Product ID from App Store Connect: Spensit_pro
 * Reference Name: Spensit Pro
 * Subscription Group ID: 21860195
 */

import { Subscriptions } from '@squareetlabs/capacitor-subscriptions'
import type {
  Product,
  Transaction,
  ProductDetailsResponse,
  PurchaseProductResponse,
  CurrentEntitlementsResponse,
  LatestTransactionResponse,
  AndroidPurchasedTrigger,
} from '@squareetlabs/capacitor-subscriptions'
import { Capacitor } from '@capacitor/core'

// Product identifiers for iOS and Android
const PRODUCT_IDS = {
  ios: {
    starter: 'starterplan', // Spensit Starter - App Store Connect product ID
    pro: 'Spensit_pro', // Spensit Pro - App Store Connect product ID
  },
  android: {
    starter: 'com.spensitmobile.app.starter', // You'll need to set this up in Google Play Console
    pro: 'com.spensitmobile.app.pro', // You'll need to set this up in Google Play Console
  },
}

// Subscription Group ID: 21860195 (both products are in the same group)

export class CapacitorSubscriptionsService {
  private platform: 'ios' | 'android' | 'web'
  private isInitialized = false

  constructor() {
    this.platform = Capacitor.getPlatform() as 'ios' | 'android' | 'web'
  }

  /**
   * Initialize the service
   * For Android, you must call setGoogleVerificationDetails before using other methods
   */
  async initialize(googleVerifyEndpoint?: string, bundleId?: string) {
    if (this.isInitialized) {
      console.log('📱 [CapSubscriptions] Already initialized')
      return
    }

    console.log('📱 [CapSubscriptions] Initializing on platform:', this.platform)

    // For Android, set up Google verification details
    if (this.platform === 'android' && googleVerifyEndpoint && bundleId) {
      try {
        await Subscriptions.setGoogleVerificationDetails({
          googleVerifyEndpoint,
          bid: bundleId,
        })
        console.log('✅ [CapSubscriptions] Google verification details set')
      } catch (error) {
        console.error('❌ [CapSubscriptions] Failed to set Google verification details:', error)
        throw error
      }
    }

    this.isInitialized = true
    console.log('✅ [CapSubscriptions] Initialized successfully')
  }

  /**
   * Get the product ID for the current platform and plan type
   */
  private getProductId(planType: 'Starter' | 'Professional' = 'Professional'): string {
    if (this.platform === 'ios') {
      return planType === 'Starter' ? PRODUCT_IDS.ios.starter : PRODUCT_IDS.ios.pro
    } else if (this.platform === 'android') {
      return planType === 'Starter' ? PRODUCT_IDS.android.starter : PRODUCT_IDS.android.pro
    }
    throw new Error('Subscriptions not supported on web platform')
  }

  /**
   * Check if the user has an active subscription
   */
  async hasActiveSubscription(): Promise<boolean> {
    if (this.platform === 'web') {
      console.warn('⚠️ [CapSubscriptions] Not available on web')
      return false
    }

    try {
      console.log('🔍 [CapSubscriptions] Checking for active subscriptions...')
      const response: CurrentEntitlementsResponse = await Subscriptions.getCurrentEntitlements()
      
      console.log('📊 [CapSubscriptions] Entitlements response:', {
        code: response.responseCode,
        message: response.responseMessage,
        hasData: !!response.data,
        count: response.data?.length || 0,
      })

      if (response.responseCode === 0 && response.data && response.data.length > 0) {
        console.log('✅ [CapSubscriptions] Active subscription found:', response.data[0])
        return true
      }

      console.log('ℹ️ [CapSubscriptions] No active subscriptions')
      return false
    } catch (error) {
      console.error('❌ [CapSubscriptions] Error checking entitlements:', error)
      return false
    }
  }

  /**
   * Get all active subscriptions
   */
  async getActiveSubscriptions(): Promise<Transaction[]> {
    if (this.platform === 'web') {
      return []
    }

    try {
      const response: CurrentEntitlementsResponse = await Subscriptions.getCurrentEntitlements()
      
      if (response.responseCode === 0 && response.data) {
        return response.data
      }

      return []
    } catch (error) {
      console.error('❌ [CapSubscriptions] Error getting active subscriptions:', error)
      return []
    }
  }

  /**
   * Get the latest transaction for a subscription
   */
  async getLatestTransaction(planType: 'Starter' | 'Professional' = 'Professional'): Promise<Transaction | null> {
    if (this.platform === 'web') {
      return null
    }

    try {
      const productId = this.getProductId(planType)
      console.log('🔍 [CapSubscriptions] Getting latest transaction for:', productId, 'Plan:', planType)
      
      const response: LatestTransactionResponse = await Subscriptions.getLatestTransaction({
        productIdentifier: productId,
      })

      console.log('📊 [CapSubscriptions] Latest transaction response:', {
        code: response.responseCode,
        message: response.responseMessage,
        hasData: !!response.data,
      })

      if (response.responseCode === 0 && response.data) {
        console.log('✅ [CapSubscriptions] Latest transaction:', response.data)
        return response.data
      }

      return null
    } catch (error) {
      console.error('❌ [CapSubscriptions] Error getting latest transaction:', error)
      return null
    }
  }

  /**
   * Get product details (price, description, etc.)
   */
  async getProductDetails(planType: 'Starter' | 'Professional' = 'Professional'): Promise<Product | null> {
    if (this.platform === 'web') {
      return null
    }

    try {
      const productId = this.getProductId(planType)
      console.log('🔍 [CapSubscriptions] Getting product details for:', productId, 'Plan:', planType)
      
      const response: ProductDetailsResponse = await Subscriptions.getProductDetails({
        productIdentifier: productId,
      })

      console.log('📊 [CapSubscriptions] Product details response:', {
        code: response.responseCode,
        message: response.responseMessage,
        hasData: !!response.data,
      })

      if (response.responseCode === 0 && response.data) {
        console.log('✅ [CapSubscriptions] Product details:', response.data)
        return response.data
      }

      return null
    } catch (error) {
      console.error('❌ [CapSubscriptions] Error getting product details:', error)
      return null
    }
  }

  /**
   * Purchase a subscription (Starter or Professional)
   * 
   * iOS: This method will block until the user completes or cancels the purchase
   * Android: This method returns immediately after opening the native dialog
   */
  async purchaseSubscription(planType: 'Starter' | 'Professional' = 'Professional'): Promise<{
    success: boolean
    message: string
    userCancelled?: boolean
  }> {
    if (this.platform === 'web') {
      return {
        success: false,
        message: 'Subscriptions not available on web',
      }
    }

    try {
      const productId = this.getProductId(planType)
      console.log('💳 [CapSubscriptions] Initiating purchase for:', productId, 'Plan:', planType)
      console.log('💳 [CapSubscriptions] Platform:', this.platform)
      
      const response: PurchaseProductResponse = await Subscriptions.purchaseProduct({
        productIdentifier: productId,
      })

      console.log('📊 [CapSubscriptions] Purchase response:', {
        code: response.responseCode,
        message: response.responseMessage,
      })

      // iOS response codes
      if (this.platform === 'ios') {
        switch (response.responseCode) {
          case 0:
            console.log('✅ [CapSubscriptions] Purchase successful!')
            return { success: true, message: 'Purchase successful!' }
          case 1:
            return { success: false, message: 'Product not found' }
          case 2:
            return { success: false, message: 'Transaction verification failed' }
          case 3:
            console.log('ℹ️ [CapSubscriptions] User cancelled purchase')
            return { success: false, message: 'Purchase cancelled', userCancelled: true }
          case 4:
            return { success: false, message: 'Purchase pending (parental approval required)' }
          case 5:
            return { success: false, message: 'Unknown error occurred' }
          default:
            return { success: false, message: response.responseMessage as string }
        }
      }

      // Android response codes
      if (this.platform === 'android') {
        switch (response.responseCode) {
          case 0:
            console.log('✅ [CapSubscriptions] Native dialog opened')
            return { success: true, message: 'Purchase dialog opened' }
          case 1:
            return { success: false, message: 'Failed to open purchase dialog' }
          default:
            return { success: false, message: response.responseMessage as string }
        }
      }

      return { success: false, message: 'Unknown platform' }
    } catch (error: any) {
      console.error('❌ [CapSubscriptions] Purchase error:', error)
      return {
        success: false,
        message: error?.message || 'Purchase failed',
      }
    }
  }

  /**
   * Restore purchases
   * Checks for active subscriptions for both Starter and Professional plans
   * Returns the active plan type if found
   */
  async restorePurchases(): Promise<{
    success: boolean
    planType?: 'Starter' | 'Professional'
    message: string
  }> {
    if (this.platform === 'web') {
      return {
        success: false,
        planType: undefined,
        message: 'Restore not available on web',
      }
    }

    try {
      console.log('🔄 [CapSubscriptions] Restoring purchases...')
      
      // Get all active subscriptions
      const activeSubscriptions = await this.getActiveSubscriptions()
      
      if (activeSubscriptions.length === 0) {
        console.log('ℹ️ [CapSubscriptions] No active subscriptions found')
        return {
          success: false,
          planType: undefined,
          message: 'No active subscriptions found',
        }
      }
      
      // Check which product IDs are active
      const proProductId = this.getProductId('Professional')
      const starterProductId = this.getProductId('Starter')
      
      // Check for Professional subscription first (higher priority)
      const hasPro = activeSubscriptions.some(sub => sub.productIdentifier === proProductId)
      if (hasPro) {
        console.log('✅ [CapSubscriptions] Found active Professional subscription')
        return {
          success: true,
          planType: 'Professional',
          message: 'Professional subscription restored',
        }
      }
      
      // Check for Starter subscription
      const hasStarter = activeSubscriptions.some(sub => sub.productIdentifier === starterProductId)
      if (hasStarter) {
        console.log('✅ [CapSubscriptions] Found active Starter subscription')
        return {
          success: true,
          planType: 'Starter',
          message: 'Starter subscription restored',
        }
      }
      
      console.log('ℹ️ [CapSubscriptions] No matching subscriptions found')
      return {
        success: false,
        planType: undefined,
        message: 'No matching subscriptions found',
      }
    } catch (error: any) {
      console.error('❌ [CapSubscriptions] Restore error:', error)
      return {
        success: false,
        planType: undefined,
        message: error?.message || 'Failed to restore purchases',
      }
    }
  }

  /**
   * Open native subscription management
   * iOS: Opens App Store subscriptions page
   * Android: Opens Google Play subscriptions page
   */
  async manageSubscriptions(): Promise<void> {
    try {
      console.log('⚙️ [CapSubscriptions] Opening subscription management...')
      await Subscriptions.manageSubscriptions()
      console.log('✅ [CapSubscriptions] Subscription management opened')
    } catch (error) {
      console.error('❌ [CapSubscriptions] Error opening subscription management:', error)
      throw error
    }
  }

  /**
   * Set up listener for Android purchase completion
   * This should be called early in the app lifecycle
   */
  setupAndroidPurchaseListener(callback: () => void): void {
    if (this.platform !== 'android') {
      console.log('ℹ️ [CapSubscriptions] Android listener not needed on', this.platform)
      return
    }

    console.log('📱 [CapSubscriptions] Setting up Android purchase listener...')
    
    Subscriptions.addListener('ANDROID-PURCHASE-RESPONSE', (response: AndroidPurchasedTrigger) => {
      console.log('🔔 [CapSubscriptions] Android purchase completed:', response)
      if (response.fired) {
        callback()
      }
    })

    console.log('✅ [CapSubscriptions] Android purchase listener registered')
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
}

// Export singleton instance
export const subscriptionsService = new CapacitorSubscriptionsService()
