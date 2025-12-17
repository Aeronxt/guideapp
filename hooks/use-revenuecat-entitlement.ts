import { useRevenueCat } from '@/contexts/RevenueCatContext'
import { REVENUECAT_CONFIG } from '@/lib/revenuecat/config'

export function useRevenueCatEntitlement() {
  const { customerInfo, hasProAccess, isLoading } = useRevenueCat()

  // Check new entitlement first, fallback to legacy
  const entitlement = 
    customerInfo?.entitlements.active[REVENUECAT_CONFIG.entitlementId] ||
    customerInfo?.entitlements.active[REVENUECAT_CONFIG.legacyEntitlementId]

  return {
    hasProAccess,
    isLoading,
    entitlement,
    expirationDate: entitlement?.expirationDate,
    willRenew: entitlement?.willRenew,
    periodType: entitlement?.periodType,
    productIdentifier: entitlement?.productIdentifier,
    isSandbox: entitlement?.isSandbox,
    isActive: entitlement?.isActive,
  }
}
