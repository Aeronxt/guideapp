'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/UnifiedAuthContext'
import { supabase } from '@/integrations/supabase/client'

/**
 * SubscriptionGuard
 * 
 * Ensures users with no active plan can ONLY access the /subscriptions page.
 * All other pages will redirect to /subscriptions.
 * 
 * Allowed pages when no active plan:
 * - /subscriptions (subscription management)
 * - /auth/* (authentication pages)
 * - /pay/* (payment pages)
 * - /payment-success/* (payment success pages)
 * - /payment-error (payment error page)
 */

const ALLOWED_PATHS_WITHOUT_PLAN = [
  '/subscriptions',
  '/auth',
  '/pay',
  '/payment-success',
  '/payment-error',
]

export function SubscriptionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { profile, loading: authLoading } = useAuth()
  const [hasActivePlan, setHasActivePlan] = useState<boolean | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const checkActivePlan = async () => {
      // Wait for auth to load
      if (authLoading) {
        return
      }

      // If no profile, can't check plan
      if (!profile?.brand_id) {
        setChecking(false)
        return
      }

      try {
        console.log('🔒 [SUBSCRIPTION GUARD] Checking active plan for brand:', profile.brand_id)
        
        // Check if user has an active plan in newplanstatus table
        const { data, error } = await supabase
          .from('newplanstatus')
          .select('plan_type, active')
          .eq('brand_id', profile.brand_id)
          .eq('active', true)
          .maybeSingle()

        if (error) {
          console.error('❌ [SUBSCRIPTION GUARD] Error checking plan:', error)
          setHasActivePlan(false)
        } else if (data && data.active) {
          console.log('✅ [SUBSCRIPTION GUARD] Active plan found:', data.plan_type)
          setHasActivePlan(true)
        } else {
          console.log('⚠️ [SUBSCRIPTION GUARD] No active plan found')
          setHasActivePlan(false)
        }
      } catch (error) {
        console.error('❌ [SUBSCRIPTION GUARD] Error:', error)
        setHasActivePlan(false)
      } finally {
        setChecking(false)
      }
    }

    checkActivePlan()
  }, [profile?.brand_id, authLoading])

  useEffect(() => {
    // Don't redirect while checking
    if (checking || authLoading || hasActivePlan === null) {
      return
    }

    // If user has active plan, allow all pages
    if (hasActivePlan) {
      console.log('✅ [SUBSCRIPTION GUARD] User has active plan, allowing access')
      return
    }

    // Check if current path is allowed without a plan
    const isAllowedPath = ALLOWED_PATHS_WITHOUT_PLAN.some(allowedPath => 
      pathname.startsWith(allowedPath)
    )

    if (!isAllowedPath) {
      console.log('🚫 [SUBSCRIPTION GUARD] No active plan, redirecting to /subscriptions from:', pathname)
      router.push('/subscriptions')
    } else {
      console.log('✅ [SUBSCRIPTION GUARD] Allowed path without plan:', pathname)
    }
  }, [hasActivePlan, pathname, checking, authLoading, router])

  // Show loading state while checking
  if (checking || authLoading) {
    return (
      <div className="fixed inset-0 z-[9999] bg-white dark:bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-gray-600 dark:text-gray-400">Loading...</div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
