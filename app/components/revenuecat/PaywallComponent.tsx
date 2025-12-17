import React, { useCallback } from 'react'
import { RevenueCatUI } from '@revenuecat/purchases-capacitor-ui'
import { PAYWALL_RESULT } from '@revenuecat/purchases-capacitor'
import { Capacitor } from '@capacitor/core'
import { useRevenueCat } from '@/contexts/RevenueCatContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Sparkles, Check } from 'lucide-react'
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor'

interface PaywallComponentProps {
  onPurchaseCompleted?: () => void
  onPurchaseCancelled?: () => void
  onRestoreCompleted?: () => void
}

export const PaywallComponent: React.FC<PaywallComponentProps> = ({
  onPurchaseCompleted,
  onPurchaseCancelled,
  onRestoreCompleted,
}) => {
  const { offerings, isLoading, hasProAccess, restorePurchases, refreshCustomerInfo } = useRevenueCat()

  const showPaywall = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Paywall only available on native platforms')
      return
    }

    try {
      console.log('📱 Presenting RevenueCat Paywall...')
      
      // Present paywall with current offering (or undefined if not available)
      const paywallResult = await RevenueCatUI.presentPaywall(
        offerings?.current ? { offering: offerings.current } : undefined
      )
      
      console.log('📱 Paywall result:', paywallResult)
      
      // Handle the result based on PAYWALL_RESULT enum
      switch (paywallResult.result) {
        case PAYWALL_RESULT.PURCHASED:
          console.log('✅ Purchase successful!')
          await refreshCustomerInfo() // Refresh to get updated entitlements
          onPurchaseCompleted?.()
          break
          
        case PAYWALL_RESULT.RESTORED:
          console.log('✅ Purchases restored!')
          await refreshCustomerInfo()
          onRestoreCompleted?.()
          break
          
        case PAYWALL_RESULT.CANCELLED:
          console.log('❌ User cancelled the paywall')
          onPurchaseCancelled?.()
          break
          
        case PAYWALL_RESULT.NOT_PRESENTED:
          console.log('⚠️ Paywall was not presented')
          onPurchaseCancelled?.()
          break
          
        case PAYWALL_RESULT.ERROR:
          console.log('❌ Error presenting paywall')
          onPurchaseCancelled?.()
          break
          
        default:
          console.log('⚠️ Unknown paywall result:', paywallResult.result)
          break
      }
    } catch (error) {
      console.error('❌ Paywall error:', error)
      onPurchaseCancelled?.()
    }
  }, [offerings, onPurchaseCompleted, onPurchaseCancelled, onRestoreCompleted, refreshCustomerInfo])

  const handleRestore = useCallback(async () => {
    const success = await restorePurchases()
    if (success) {
      onRestoreCompleted?.()
    }
  }, [restorePurchases, onRestoreCompleted])

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Loading subscription options...</p>
        </CardContent>
      </Card>
    )
  }

  if (hasProAccess) {
    return (
      <Card className="border-green-200 bg-green-50/50">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Badge variant="default" className="bg-green-600">
              <Check className="w-3 h-3 mr-1" />
              Active
            </Badge>
            <CardTitle>Spensit Pro</CardTitle>
          </div>
          <CardDescription>
            You have access to all premium features
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const currentOffering = offerings?.current

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-yellow-500" />
          <CardTitle>Upgrade to Spensit Pro</CardTitle>
        </div>
        <CardDescription>
          Unlock premium features and take your business to the next level
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {currentOffering && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Available Plans:</h4>
            <div className="space-y-2">
              {currentOffering.availablePackages.map((pkg: PurchasesPackage) => (
                <div
                  key={pkg.identifier}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">{pkg.product.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {pkg.product.description}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">{pkg.product.priceString}</p>
                    <p className="text-xs text-muted-foreground">
                      {pkg.packageType}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Button onClick={showPaywall} size="lg" className="w-full">
            <Sparkles className="w-4 h-4 mr-2" />
            View Subscription Options
          </Button>
          <Button onClick={handleRestore} variant="outline" size="sm">
            Restore Purchases
          </Button>
        </div>

        <div className="text-xs text-muted-foreground text-center">
          Subscriptions auto-renew unless cancelled. Cancel anytime in your App Store settings.
        </div>
      </CardContent>
    </Card>
  )
}
