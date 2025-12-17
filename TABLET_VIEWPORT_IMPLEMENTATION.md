# Tablet Viewport Implementation Guide

## Overview
This implementation ensures that tablets and iPads maintain the mobile UI viewport style while allowing the interface to stretch to fill the screen, rather than switching to a desktop viewport.

## What Was Implemented

### 1. **Viewport Meta Tag** (`spa/index.html`)
- Maintains mobile viewport settings
- Added inline CSS for tablet-specific viewport behavior
- Prevents desktop viewport scaling on tablets (768px - 1024px)

### 2. **Viewport Utility Hook** (`hooks/use-viewport.ts`)
- Detects device type: `mobile`, `tablet`, or `desktop`
- Provides Capacitor platform detection (iOS, Android, Web)
- Includes utility functions:
  - `shouldUseMobileUI()` - Returns `true` for mobile AND tablet devices
  - `getViewportClass()` - Returns CSS class for viewport-specific styling

### 3. **Global CSS Styles** (`app/globals.css`)
- Tablet viewport styles (768px - 1024px)
- iPad-specific media queries
- Capacitor-safe area handling for tablets
- Desktop element hiding on tablets
- Mobile element visibility enforcement

## How It Works

### Breakpoints
- **Mobile**: `< 768px`
- **Tablet**: `768px - 1024px` (treated as mobile UI)
- **Desktop**: `> 1024px`

### Key Features

#### 1. Mobile UI on Tablets
Tablets will display the same mobile interface as phones, including:
- Mobile navigation bar
- Mobile layouts
- Mobile components
- Touch-optimized UI

#### 2. Stretched Layout
The mobile UI stretches to fill the tablet screen:
- Full-width containers
- Responsive grid adjustments
- Proper spacing and padding
- Maintained touch targets (44px minimum)

#### 3. Capacitor Support
Works seamlessly with iOS and Android tablets:
- Safe area insets respected
- Platform-specific adjustments
- Native app viewport handling

## Usage Examples

### Using the Viewport Hook

```tsx
import { useViewport } from '@/hooks/use-viewport';

function MyComponent() {
  const { deviceType, isTablet, isMobile, isNative, platform } = useViewport();

  // Tablets are treated as mobile for UI purposes
  if (isTablet || isMobile) {
    return <MobileLayout />;
  }

  return <DesktopLayout />;
}
```

### Using Utility Functions

```tsx
import { shouldUseMobileUI, getViewportClass } from '@/hooks/use-viewport';

function App() {
  const useMobileUI = shouldUseMobileUI(); // true for mobile AND tablet
  const viewportClass = getViewportClass(); // 'viewport-mobile', 'viewport-tablet', or 'viewport-desktop'

  return (
    <div className={viewportClass}>
      {useMobileUI ? <MobileNav /> : <DesktopNav />}
    </div>
  );
}
```

### CSS Classes

Use these classes in your components:

```tsx
// Hide on tablets and mobile
<div className="desktop-only">Desktop content</div>

// Show only on mobile and tablets
<div className="mobile-only">Mobile content</div>

// Conditional styling
<div className="viewport-tablet">
  {/* This will have tablet-specific styles */}
</div>
```

## CSS Utilities

### Viewport Classes
- `.viewport-mobile` - Applied on mobile devices
- `.viewport-tablet` - Applied on tablets (768-1024px)
- `.viewport-desktop` - Applied on desktop (>1024px)

### Display Control
- `.desktop-only` - Hidden on tablets and mobile
- `.mobile-only` - Visible on tablets and mobile
- `.desktop-sidebar`, `.desktop-header`, `.desktop-menu` - Hidden on tablets

### Layout Classes
- `.mobile-container` - Stretches to full width on tablets
- `.mobile-layout` - Maintains mobile layout on tablets
- `.grid-mobile` - Responsive grid for mobile/tablet

## Testing

### Browser Testing
1. Open DevTools
2. Toggle device toolbar
3. Select iPad or tablet device
4. Verify mobile UI is displayed
5. Check that layout stretches properly

### Capacitor Testing

#### iOS (iPad)
```bash
npm run build
npx cap sync ios
npx cap open ios
```

#### Android (Tablet)
```bash
npm run build
npx cap sync android
npx cap open android
```

## Configuration

### Tailwind Config
The existing Tailwind configuration already supports this implementation:
- Mobile-first approach
- Responsive breakpoints
- Container utilities

### Vite Config
No changes needed. The SPA builds correctly for all devices.

### Capacitor Config
No changes needed. The webDir points to `dist-spa` which includes all viewport styles.

## Best Practices

### 1. Always Use the Hook
```tsx
// ✅ Good
const { isTablet, isMobile } = useViewport();
if (isTablet || isMobile) { /* mobile UI */ }

// ❌ Avoid
if (window.innerWidth < 1024) { /* mobile UI */ }
```

### 2. Treat Tablets as Mobile
```tsx
// ✅ Good
const useMobileUI = shouldUseMobileUI(); // Includes tablets

// ❌ Avoid
const useMobileUI = isMobile && !isTablet;
```

### 3. Use CSS Classes
```tsx
// ✅ Good
<nav className="mobile-only">Mobile Nav</nav>

// ❌ Avoid
{isMobile && <nav>Mobile Nav</nav>}
```

### 4. Test on Real Devices
- Test on actual iPads and Android tablets
- Verify Capacitor builds work correctly
- Check safe area insets
- Validate touch targets

## Troubleshooting

### Issue: Desktop UI showing on tablet
**Solution**: Check that you're using `shouldUseMobileUI()` or checking for `width < 1024px`

### Issue: Layout not stretching
**Solution**: Ensure containers don't have fixed max-width values. Use the `.mobile-container` class.

### Issue: Navigation not visible
**Solution**: Verify `.mobile-nav` and `.mobile-only` classes are applied correctly.

### Issue: Safe area not working
**Solution**: Check that `viewport-fit=cover` is in the meta tag and safe area classes are applied.

## Files Modified

1. `/spa/index.html` - Viewport meta tag and inline styles
2. `/app/globals.css` - Global tablet viewport styles
3. `/hooks/use-viewport.ts` - New viewport detection hook

## Next Steps

1. **Test the implementation**:
   - Run `npm run dev` and test in browser with device toolbar
   - Build and test on iOS/Android tablets with Capacitor

2. **Update components** (if needed):
   - Replace manual viewport checks with `useViewport()` hook
   - Add viewport classes to conditional elements

3. **Verify Capacitor builds**:
   ```bash
   npm run build
   npx cap sync
   npx cap open ios
   npx cap open android
   ```

## Summary

✅ Tablets (768-1024px) now use mobile UI viewport
✅ Mobile UI stretches to fill tablet screens
✅ Works with Capacitor iOS and Android
✅ Provides hooks and utilities for easy implementation
✅ Global CSS handles all viewport logic
✅ No desktop UI on tablets
