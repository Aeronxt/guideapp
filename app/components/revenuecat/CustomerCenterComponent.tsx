import React, { useCallback } from 'react'
import { RevenueCatUI } from '@revenuecat/purchases-capacitor-ui'
import { Capacitor } from '@capacitor/core'
import { useRevenueCat } from '@/contexts/RevenueCatContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Settings, Calendar, CreditCard, RefreshCw } from 'lucide-react'

export const CustomerCenterComponent: React.FC = () => {
  const { customerInfo, hasProAccess, isLoading } = useRevenueCat()

  const showCustomerCenter = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Customer Center only available on native platforms')
      return
    }

    try {
      await RevenueCatUI.presentCustomerCenter()
      console.log('Customer Center: Presented successfully')
    } catch (error) {
      console.error('Customer Center: Error showing', error)
    }
  }, [])

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Loading subscription info...</p>
        </CardContent>
      </Card>
    )
  }

  if (!hasProAccess) {
    return null
  }

  const entitlement = customerInfo?.entitlements.active['Spensit Pro']
  const expirationDate = entitlement?.expirationDate
    ? new Date(entitlement.expirationDate).toLocaleDateString()
    : 'N/A'

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Subscription Management</CardTitle>
            <CardDescription>Manage your Spensit Pro subscription</CardDescription>
          </div>
          <Badge variant="default">Active</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>Renewal Date</span>
            </div>
            <p className="font-medium">{expirationDate}</p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CreditCard className="w-4 h-4" />
              <span>Status</span>
            </div>
            <p className="font-medium">
              {entitlement?.willRenew ? 'Auto-renewing' : 'Expires'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <Button onClick={showCustomerCenter} className="w-full" variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Manage Subscription
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            Cancel, change plans, or update billing information
          </p>
        </div>

        {entitlement?.productIdentifier && (
          <div className="pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              Plan: <span className="font-medium">{entitlement.productIdentifier}</span>
            </p>
            {entitlement.periodType && (
              <p className="text-xs text-muted-foreground">
                Period: <span className="font-medium">{entitlement.periodType}</span>
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
