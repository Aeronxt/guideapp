"use client"

import * as React from "react"

// Increased breakpoint to include tablets (iPad, Android tablets)
// Tablets will use mobile UI but can be stretched
const MOBILE_BREAKPOINT = 1024

/**
 * Detects if the device is a tablet (iPad, Android tablet, etc.)
 * Tablets should use mobile UI but with stretched layout
 */
function isTabletDevice(): boolean {
  if (typeof window === 'undefined') return false

  const userAgent = navigator.userAgent.toLowerCase()
  const width = window.innerWidth
  
  // Check for iPad (all models including iPad Pro)
  const isIPad = /ipad/.test(userAgent) || 
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  
  // Check for Android tablets
  const isAndroidTablet = /android/.test(userAgent) && !/mobile/.test(userAgent)
  
  // Check if device has touch capability and is in tablet size range
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
  const isTabletSize = width >= 768 && width < 1024
  
  // Device is a tablet if:
  // 1. It's explicitly an iPad or Android tablet, OR
  // 2. It has touch capability and is in tablet size range (but not desktop)
  return isIPad || isAndroidTablet || (hasTouch && isTabletSize && width < 1400)
}

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean | undefined>(undefined)

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    
    const checkMobile = () => {
      const width = window.innerWidth
      const isTablet = isTabletDevice()
      
      // Treat as mobile if:
      // 1. Width is below mobile breakpoint, OR
      // 2. It's a tablet device (tablets use mobile UI but stretched)
      setIsMobile(width < MOBILE_BREAKPOINT || isTablet)
    }
    
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`)
    const onChange = () => {
      checkMobile()
    }
    
    // Also listen for orientation changes (important for tablets)
    window.addEventListener('resize', checkMobile)
    window.addEventListener('orientationchange', checkMobile)
    mql.addEventListener("change", onChange)
    
    // Initial check
    checkMobile()
    
    return () => {
      mql.removeEventListener("change", onChange)
      window.removeEventListener('resize', checkMobile)
      window.removeEventListener('orientationchange', checkMobile)
    }
  }, [])

  return !!isMobile
}
