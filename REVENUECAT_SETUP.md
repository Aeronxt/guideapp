# RevenueCat Quick Setup Guide

## ✅ Installation Complete

The RevenueCat SDK has been successfully installed and configured in your Spensit app.

## 📦 Installed Packages

```json
{
  "@revenuecat/purchases-capacitor": "latest",
  "@revenuecat/purchases-capacitor-ui": "latest"
}
```

## 🔧 Configuration

### API Key
- **Test Key**: `test_ZGlBSlrnWhyjBjPDBbzuKEVTUtd`
- **Location**: `/lib/revenuecat/config.ts`

### Entitlement
- **ID**: `Spensit Pro`

### Products
1. `monthly` - Monthly subscription
2. `yearly` - Yearly subscription
3. `lifetime` - Lifetime purchase

## 📁 Created Files

### Core Configuration
- `/lib/revenuecat/config.ts` - SDK configuration and initialization

### Context & Hooks
- `/contexts/RevenueCatContext.tsx` - React context provider
- `/hooks/use-revenuecat-entitlement.ts` - Entitlement checking hook

### UI Components
- `/components/revenuecat/PaywallComponent.tsx` - Paywall UI
- `/components/revenuecat/CustomerCenterComponent.tsx` - Subscription management

### Demo Page
- `/app/appleinapp/page.tsx` - Updated with full RevenueCat integration

### Documentation
- `/REVENUECAT_INTEGRATION.md` - Complete integration guide
- `/REVENUECAT_SETUP.md` - This file

## 🚀 Next Steps

### 1. Configure RevenueCat Dashboard

1. Go to [RevenueCat Dashboard](https://app.revenuecat.com)
2. Create/configure your products:
   - Monthly subscription
   - Yearly subscription
   - Lifetime purchase
3. Create an entitlement called "Spensit Pro"
4. Attach all products to the "Spensit Pro" entitlement
5. Configure your paywall in the dashboard

### 2. Configure App Store Connect (iOS)

1. Create in-app purchase products with IDs:
   - `monthly`
   - `yearly`
   - `lifetime`
2. Link products to RevenueCat
3. Create sandbox test accounts

### 3. Configure Google Play Console (Android)

1. Create subscription products with IDs:
   - `monthly`
   - `yearly`
   - `lifetime`
2. Link products to RevenueCat
3. Add test accounts

### 4. Test the Integration

1. Build your app for iOS/Android
2. Navigate to `/appleinapp` in your app
3. Test the following:
   - SDK initialization
   - Offerings loading
   - Purchase flow
   - Entitlement checking
   - Restore purchases
   - Customer center

### 5. Replace Test API Key

When ready for production:

1. Get your production API key from RevenueCat
2. Update `/lib/revenuecat/config.ts`:
   ```typescript
   export const REVENUECAT_CONFIG = {
     apiKey: 'your_production_api_key_here',
     // ...
   }
   ```

## 🎯 Quick Usage Examples

### Check if User Has Pro Access

```typescript
import { useRevenueCat } from '@/contexts/RevenueCat Context'

function MyFeature() {
  const { hasProAccess } = useRevenueCat()
  
  if (!hasProAccess) {
    return <UpgradePrompt />
  }
  
  return <PremiumFeature />
}
```

### Show Paywall

```typescript
import { PaywallComponent } from '@/components/revenuecat/PaywallComponent'

function UpgradePage() {
  return <PaywallComponent />
}
```

### Show Customer Center

```typescript
import { CustomerCenterComponent } from '@/components/revenuecat/CustomerCenterComponent'

function SettingsPage() {
  return <CustomerCenterComponent />
}
```

## 🧪 Testing Playground

Visit `/appleinapp` in your app to access the full testing playground with:
- Real-time event logging
- System status indicators
- Direct purchase testing
- Customer info display
- Paywall integration
- Customer center access

## 📚 Documentation

For detailed usage instructions, see:
- `/REVENUECAT_INTEGRATION.md` - Complete integration guide
- [RevenueCat Docs](https://www.revenuecat.com/docs)

## ⚠️ Important Notes

1. **Native Platform Required**: In-app purchases only work on native iOS/Android builds, not in web browsers
2. **Test Mode**: Currently using test API key - replace with production key before release
3. **Product Configuration**: Ensure products are configured in both RevenueCat dashboard and platform stores
4. **Entitlement Name**: Must match exactly: "Spensit Pro"

## ✨ Features Implemented

- ✅ SDK initialization with error handling
- ✅ Automatic customer info updates
- ✅ Purchase flow with loading states
- ✅ Restore purchases functionality
- ✅ Entitlement checking hook
- ✅ Native paywall UI integration
- ✅ Customer center for subscription management
- ✅ Real-time event logging
- ✅ Comprehensive error handling
- ✅ TypeScript types throughout
- ✅ React context for app-wide access
- ✅ Mobile-first responsive design

## 🎉 You're All Set!

The RevenueCat integration is complete and ready to use. Start by testing in the playground at `/appleinapp`, then integrate the components throughout your app where you need subscription checks or upgrade prompts.

For questions or issues, refer to the comprehensive guide in `REVENUECAT_INTEGRATION.md`.
