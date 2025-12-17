'use client'

import { useCallback, useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useIsMobile } from '@/hooks/use-mobile'
import { ArrowLeft, Smartphone, CheckCircle2, XCircle, Info } from 'lucide-react'
import { RevenueCatProvider, useRevenueCat } from '@/contexts/RevenueCatContext'
import { useRevenueCatEntitlement } from '@/hooks/use-revenuecat-entitlement'
import { PaywallComponent } from '@/components/revenuecat/PaywallComponent'
import { CustomerCenterComponent } from '@/components/revenuecat/CustomerCenterComponent'
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor'

function RevenueCatPlaygroundContent() {
  const router = useRouter()
  const isMobile = useIsMobile()
  const [logs, setLogs] = useState<string[]>([])
  const [selectedPackage, setSelectedPackage] = useState<PurchasesPackage | null>(null)

  const {
    isInitialized,
    isLoading,
    customerInfo,
    offerings,
    hasProAccess,
    error,
    purchasePackage,
    restorePurchases,
    refreshCustomerInfo,
  } = useRevenueCat()

  const { expirationDate, willRenew, periodType, productIdentifier } = useRevenueCatEntitlement()

  const isNative = Capacitor.isNativePlatform()
  const platform = Capacitor.getPlatform()

  const addLog = useCallback((message: string) => {
    setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev].slice(0, 50))
  }, [])

  useEffect(() => {
    if (isInitialized) {
      addLog('RevenueCat initialized successfully')
    }
  }, [isInitialized, addLog])

  useEffect(() => {
    if (customerInfo) {
      addLog(`Customer info updated - Pro access: ${hasProAccess}`)
    }
  }, [customerInfo, hasProAccess, addLog])

  useEffect(() => {
    if (error) {
      addLog(`Error: ${error}`)
    }
  }, [error, addLog])

  const handlePurchase = useCallback(async (pkg: PurchasesPackage) => {
    addLog(`Initiating purchase for ${pkg.product.title}`)
    setSelectedPackage(pkg)
    const success = await purchasePackage(pkg)
    if (success) {
      addLog('Purchase successful! Pro access granted')
    } else {
      addLog('Purchase failed or cancelled')
    }
    setSelectedPackage(null)
  }, [purchasePackage, addLog])

  const handleRestore = useCallback(async () => {
    addLog('Restoring purchases...')
    const success = await restorePurchases()
    if (success) {
      addLog('Purchases restored successfully')
    } else {
      addLog('No purchases to restore')
    }
  }, [restorePurchases, addLog])

  const handleRefresh = useCallback(async () => {
    addLog('Refreshing customer info...')
    await refreshCustomerInfo()
    addLog('Customer info refreshed')
  }, [refreshCustomerInfo, addLog])

  const goToDashboard = useCallback(() => {
    router.push('/dashboard')
  }, [router])

  const renderDesktopGuard = () => (
    <Card className="max-w-xl mx-auto mt-8">
      <CardHeader>
        <CardTitle>Mobile-only playground</CardTitle>
        <CardDescription>
          Resize to a mobile viewport or run on an iOS/Android device to interact with RevenueCat subscriptions.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="text-sm text-muted-foreground">
          This page demonstrates RevenueCat SDK integration for in-app purchases. The flows work best in native iOS/Android Capacitor runtime.
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="px-4 py-6">
      <div className="max-w-xl mx-auto space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={goToDashboard} className="shrink-0">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Dashboard
              </Button>
              <h1 className="text-2xl font-semibold">RevenueCat Playground</h1>
            </div>
            <Badge variant={isNative ? 'default' : 'secondary'}>
              <Smartphone className="w-3 h-3 mr-1" />
              {isNative ? platform : 'Web'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Complete RevenueCat SDK integration with paywalls, customer center, and subscription management.
          </p>
        </div>

        {!isMobile ? (
          renderDesktopGuard()
        ) : (
          <>
          <Card>
            <CardHeader>
              <CardTitle>System Status</CardTitle>
              <CardDescription>RevenueCat SDK initialization and platform info</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  {isInitialized ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-gray-400" />
                  )}
                  <span className="text-sm">SDK Initialized</span>
                </div>
                <div className="flex items-center gap-2">
                  {isNative ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <Info className="w-4 h-4 text-yellow-600" />
                  )}
                  <span className="text-sm">Native Platform</span>
                </div>
                <div className="flex items-center gap-2">
                  {hasProAccess ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-gray-400" />
                  )}
                  <span className="text-sm">Pro Access</span>
                </div>
                <div className="flex items-center gap-2">
                  {offerings?.current ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-gray-400" />
                  )}
                  <span className="text-sm">Offerings Loaded</span>
                </div>
              </div>

              {hasProAccess && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm font-medium text-green-900">Active Subscription</p>
                  <div className="mt-2 space-y-1 text-xs text-green-700">
                    {productIdentifier && <p>Product: {productIdentifier}</p>}
                    {periodType && <p>Period: {periodType}</p>}
                    {expirationDate && (
                      <p>Expires: {new Date(expirationDate).toLocaleDateString()}</p>
                    )}
                    {willRenew !== undefined && (
                      <p>Auto-renew: {willRenew ? 'Yes' : 'No'}</p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button onClick={handleRefresh} variant="outline" size="sm" disabled={isLoading}>
                  Refresh Info
                </Button>
                <Button onClick={handleRestore} variant="outline" size="sm" disabled={isLoading}>
                  Restore Purchases
                </Button>
              </div>
            </CardContent>
          </Card>

          <PaywallComponent
            onPurchaseCompleted={() => {
              addLog('✅ Purchase completed via RevenueCat Paywall!')
              addLog('🎉 You now have Spensit Pro access!')
            }}
            onPurchaseCancelled={() => {
              addLog('❌ Paywall cancelled or closed')
            }}
            onRestoreCompleted={() => {
              addLog('✅ Purchases restored via RevenueCat Paywall!')
              addLog('🎉 Your subscription has been restored!')
            }}
          />

          {hasProAccess && <CustomerCenterComponent />}

          {offerings?.current && (
            <Card>
              <CardHeader>
                <CardTitle>Available Packages</CardTitle>
                <CardDescription>Direct purchase options (for testing)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {offerings.current.availablePackages.map((pkg: PurchasesPackage) => (
                  <div
                    key={pkg.identifier}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-sm">{pkg.product.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {pkg.product.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Type: {pkg.packageType}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <p className="font-bold">{pkg.product.priceString}</p>
                      <Button
                        onClick={() => handlePurchase(pkg)}
                        size="sm"
                        disabled={isLoading || selectedPackage?.identifier === pkg.identifier}
                      >
                        {selectedPackage?.identifier === pkg.identifier ? 'Processing...' : 'Buy'}
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Event Log</CardTitle>
              <CardDescription>Real-time SDK events and actions</CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events yet. Interact with the SDK to see logs.</p>
              ) : (
                <ul className="space-y-1 text-xs font-mono max-h-64 overflow-y-auto">
                  {logs.map((entry, index) => (
                    <li key={index} className="p-2 bg-gray-50 rounded border">
                      {entry}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Implementation Guide</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p><strong>1. SDK Initialization:</strong> RevenueCat is automatically initialized with your API key on app launch.</p>
              <p><strong>2. Offerings:</strong> Products are fetched from RevenueCat dashboard configuration (monthly, yearly, lifetime).</p>
              <p><strong>3. Paywall:</strong> Use the "View Subscription Options" button to show the native RevenueCat paywall UI.</p>
              <p><strong>4. Entitlements:</strong> Check "Spensit Pro" entitlement to grant premium features.</p>
              <p><strong>5. Customer Center:</strong> Users can manage subscriptions directly in-app once subscribed.</p>
              <p><strong>6. Restore:</strong> Users can restore purchases on new devices or after reinstalling.</p>
            </CardContent>
          </Card>
          </>
        )}
      </div>
    </div>
  )
}

export default function AppleInAppPlaygroundPage() {
  return (
    <RevenueCatProvider>
      <RevenueCatPlaygroundContent />
    </RevenueCatProvider>
  )
}
