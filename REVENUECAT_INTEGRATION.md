# RevenueCat Integration Guide for Spensit

## Overview

This document provides a comprehensive guide to the RevenueCat SDK integration in the Spensit Capacitor app. RevenueCat handles all subscription management, in-app purchases, and entitlement checking across iOS and Android platforms.

## 📦 Installation

The following packages have been installed:

```bash
npm install @revenuecat/purchases-capacitor @revenuecat/purchases-capacitor-ui
```

## 🔑 Configuration

### API Key
- **Test API Key**: `test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd`
- **Location**: `/lib/revenuecat/config.ts`

### Entitlement
- **Entitlement ID**: `Spensit Pro`
- This is the main entitlement that grants access to premium features

### Products
Three subscription products are configured:
1. **Monthly** - `monthly`
2. **Yearly** - `yearly`
3. **Lifetime** - `lifetime`

## 📁 File Structure

```
/lib/revenuecat/
  └── config.ts                          # RevenueCat configuration and initialization

/contexts/
  └── RevenueCatContext.tsx              # React context for app-wide RevenueCat access

/hooks/
  └── use-revenuecat-entitlement.ts      # Custom hook for entitlement checking

/components/revenuecat/
  ├── PaywallComponent.tsx               # Paywall UI component
  └── CustomerCenterComponent.tsx        # Customer center for subscription management

/app/appleinapp/
  └── page.tsx                           # Demo/playground page
```

## 🚀 Usage

### 1. Initialize RevenueCat (App-wide)

Wrap your app with the `RevenueCatProvider`:

```typescript
import { RevenueCatProvider } from '@/contexts/RevenueCatContext'

export default function App() {
  return (
    <RevenueCatProvider userId="optional-user-id">
      {/* Your app components */}
    </RevenueCatProvider>
  )
}
```

### 2. Check Entitlements

Use the `useRevenueCat` hook to check if a user has Pro access:

```typescript
import { useRevenueCat } from '@/contexts/RevenueCatContext'

function MyComponent() {
  const { hasProAccess, isLoading } = useRevenueCat()

  if (isLoading) return <div>Loading...</div>
  
  if (!hasProAccess) {
    return <div>Please upgrade to Pro</div>
  }

  return <div>Premium content here</div>
}
```

### 3. Show Paywall

Display the native RevenueCat paywall:

```typescript
import { PaywallComponent } from '@/components/revenuecat/PaywallComponent'

function UpgradePage() {
  return (
    <PaywallComponent
      onPurchaseCompleted={() => console.log('Purchase completed!')}
      onPurchaseCancelled={() => console.log('Purchase cancelled')}
      onRestoreCompleted={() => console.log('Purchases restored')}
    />
  )
}
```

### 4. Customer Center

Allow users to manage their subscriptions:

```typescript
import { CustomerCenterComponent } from '@/components/revenuecat/CustomerCenterComponent'

function SettingsPage() {
  const { hasProAccess } = useRevenueCat()
  
  return (
    <div>
      {hasProAccess && <CustomerCenterComponent />}
    </div>
  )
}
```

### 5. Advanced Entitlement Checking

Get detailed entitlement information:

```typescript
import { useRevenueCatEntitlement } from '@/hooks/use-revenuecat-entitlement'

function SubscriptionInfo() {
  const {
    hasProAccess,
    expirationDate,
    willRenew,
    periodType,
    productIdentifier,
    isActive,
  } = useRevenueCatEntitlement()

  return (
    <div>
      <p>Pro Access: {hasProAccess ? 'Yes' : 'No'}</p>
      <p>Expires: {expirationDate ? new Date(expirationDate).toLocaleDateString() : 'N/A'}</p>
      <p>Auto-renew: {willRenew ? 'Yes' : 'No'}</p>
      <p>Period: {periodType}</p>
      <p>Product: {productIdentifier}</p>
    </div>
  )
}
```

### 6. Manual Purchase Flow

Purchase a specific package programmatically:

```typescript
import { useRevenueCat } from '@/contexts/RevenueCatContext'

function CustomPurchaseButton() {
  const { offerings, purchasePackage, isLoading } = useRevenueCat()

  const handlePurchase = async () => {
    const monthlyPackage = offerings?.current?.monthly
    if (monthlyPackage) {
      const success = await purchasePackage(monthlyPackage)
      if (success) {
        console.log('Purchase successful!')
      }
    }
  }

  return (
    <button onClick={handlePurchase} disabled={isLoading}>
      Subscribe Monthly
    </button>
  )
}
```

### 7. Restore Purchases

Allow users to restore previous purchases:

```typescript
import { useRevenueCat } from '@/contexts/RevenueCatContext'

function RestoreButton() {
  const { restorePurchases, isLoading } = useRevenueCat()

  const handleRestore = async () => {
    const success = await restorePurchases()
    if (success) {
      alert('Purchases restored!')
    } else {
      alert('No purchases to restore')
    }
  }

  return (
    <button onClick={handleRestore} disabled={isLoading}>
      Restore Purchases
    </button>
  )
}
```

## 🎨 Components

### PaywallComponent

Displays subscription options and handles purchases.

**Props:**
- `onPurchaseCompleted?: () => void` - Called when purchase succeeds
- `onPurchaseCancelled?: () => void` - Called when purchase is cancelled
- `onRestoreCompleted?: () => void` - Called when restore succeeds

**Features:**
- Shows all available subscription packages
- Displays pricing and descriptions
- Native RevenueCat paywall UI
- Restore purchases button
- Auto-hides when user has Pro access

### CustomerCenterComponent

Manages active subscriptions.

**Features:**
- Shows subscription details (renewal date, status)
- Opens native customer center for management
- Displays product and period information
- Only visible to Pro subscribers

## 🔧 Context API

### RevenueCatContext

Provides app-wide access to RevenueCat functionality.

**State:**
- `isInitialized: boolean` - SDK initialization status
- `isLoading: boolean` - Loading state for operations
- `customerInfo: CustomerInfo | null` - Current customer information
- `offerings: PurchasesOfferings | null` - Available subscription offerings
- `hasProAccess: boolean` - Whether user has Pro entitlement
- `error: string | null` - Last error message

**Methods:**
- `purchasePackage(pkg: PurchasesPackage): Promise<boolean>` - Purchase a package
- `restorePurchases(): Promise<boolean>` - Restore previous purchases
- `refreshCustomerInfo(): Promise<void>` - Refresh customer data
- `showPaywall(): void` - Show paywall (placeholder)
- `showCustomerCenter(): void` - Show customer center (placeholder)

## 🎯 Best Practices

### 1. Error Handling

Always handle errors gracefully:

```typescript
const { error } = useRevenueCat()

useEffect(() => {
  if (error) {
    // Show user-friendly error message
    toast.error(`Subscription error: ${error}`)
  }
}, [error])
```

### 2. Loading States

Show loading indicators during operations:

```typescript
const { isLoading, purchasePackage } = useRevenueCat()

return (
  <button disabled={isLoading}>
    {isLoading ? 'Processing...' : 'Subscribe'}
  </button>
)
```

### 3. Platform Checks

Check if running on native platform before showing purchase UI:

```typescript
import { Capacitor } from '@capacitor/core'

function PurchaseSection() {
  if (!Capacitor.isNativePlatform()) {
    return <div>In-app purchases only available on mobile</div>
  }

  return <PaywallComponent />
}
```

### 4. User Identification

Identify users for cross-device subscription sync:

```typescript
import { identifyUser } from '@/lib/revenuecat/config'

// After user signs in
await identifyUser(user.id)
```

### 5. Logout Handling

Clear RevenueCat user data on logout:

```typescript
import { logoutUser } from '@/lib/revenuecat/config'

// When user logs out
await logoutUser()
```

## 🧪 Testing

### Playground Page

Visit `/appleinapp` to access the RevenueCat playground with:
- System status indicators
- Live event logging
- Direct package purchase buttons
- Customer info display
- Paywall and customer center integration

### Test Environment

The integration uses the **test API key** which works with:
- iOS Sandbox environment
- Android test purchases
- RevenueCat test mode

### Testing Checklist

- [ ] SDK initializes successfully
- [ ] Offerings load correctly
- [ ] Purchase flow completes
- [ ] Entitlements are granted immediately
- [ ] Restore purchases works
- [ ] Customer center opens
- [ ] Subscription info displays correctly
- [ ] Error handling works properly

## 📱 Platform-Specific Notes

### iOS

- Requires App Store Connect configuration
- Products must be created in App Store Connect
- Test with sandbox accounts
- Paywall uses native StoreKit UI

### Android

- Requires Google Play Console configuration
- Products must be created in Play Console
- Test with test accounts
- Paywall uses native Google Play Billing UI

## 🔐 Security

- API keys are stored in configuration files (consider environment variables for production)
- Receipt validation happens server-side via RevenueCat
- Never trust client-side entitlement checks for critical features
- Always verify entitlements server-side for sensitive operations

## 📊 Analytics & Monitoring

RevenueCat automatically tracks:
- Purchase events
- Subscription renewals
- Cancellations
- Trial conversions
- Revenue metrics

Access these in the RevenueCat dashboard.

## 🆘 Troubleshooting

### SDK Not Initializing

- Check that you're running on a native platform
- Verify API key is correct
- Check console for error messages

### Offerings Not Loading

- Ensure products are configured in RevenueCat dashboard
- Check product IDs match exactly
- Verify offerings are published

### Purchases Failing

- Check platform-specific store configuration
- Verify test accounts are set up correctly
- Review error messages in event log

### Entitlements Not Granted

- Check entitlement ID matches exactly (`Spensit Pro`)
- Verify product is attached to entitlement in RevenueCat dashboard
- Try refreshing customer info

## 📚 Additional Resources

- [RevenueCat Documentation](https://www.revenuecat.com/docs)
- [Capacitor Plugin Docs](https://www.revenuecat.com/docs/getting-started/installation/capacitor)
- [Paywall Configuration](https://www.revenuecat.com/docs/tools/paywalls)
- [Customer Center](https://www.revenuecat.com/docs/tools/customer-center)
- [Testing Guide](https://www.revenuecat.com/docs/test-and-launch/testing)

## 🎉 Summary

The RevenueCat integration provides:
- ✅ Complete subscription management
- ✅ Cross-platform support (iOS & Android)
- ✅ Native paywall UI
- ✅ Customer center for self-service
- ✅ Entitlement checking
- ✅ Purchase restoration
- ✅ Real-time customer info updates
- ✅ Comprehensive error handling
- ✅ Testing playground

All configured with your API key and ready to use throughout the Spensit app!
