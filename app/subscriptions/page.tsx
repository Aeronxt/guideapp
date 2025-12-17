'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Crown, Calendar, CreditCard, Sparkles, Check, Wallet, TrendingUp, Shield, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import Image from 'next/image'
import { useAuth } from '@/contexts/UnifiedAuthContext'
import { supabase } from '@/integrations/supabase/client'
import { useTheme } from '@/contexts/ThemeContext'
import { useIsMobile } from '@/hooks/use-mobile'
import { useBottomNav } from '@/contexts/BottomNavContext'
import { useToast } from '@/hooks/use-toast'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { hybridSubscriptionsService } from '@/lib/subscriptions/hybrid-subscriptions-service'

// Plan features based on actual pricing tiers
const PLAN_FEATURES = {
  starter: [
    {
      title: 'Up to 5,000 orders per month',
      included: true,
      showDash: true,
    },
    {
      title: 'Up to 50 Team Members',
      included: true,
      showDash: true,
    },
    {
      title: 'Unlimited Payment Links',
      included: true,
    },
    {
      title: 'Unlimited Products',
      included: true,
    },
    {
      title: 'Unlimited Integrations',
      included: true,
    },
    {
      title: 'Unlimited Inventory & Reporting',
      included: true,
    },
    {
      title: 'Online Store Website',
      included: true,
    },
    {
      title: 'Basic Support',
      included: true,
    },
  ],
  pro: [
    // Professional features (with Professional limits) - moved to top
    {
      title: 'Up to 50,000 orders per month',
      included: true,
    },
    {
      title: 'Up to 300 Team Members',
      included: true,
    },
    // Starter features (excluding orders and team members which have different limits in Pro)
    {
      title: 'Unlimited Payment Links',
      included: true,
    },
    {
      title: 'Unlimited Products',
      included: true,
    },
    {
      title: 'Unlimited Integrations',
      included: true,
    },
    {
      title: 'Unlimited Inventory & Reporting',
      included: true,
    },
    {
      title: 'Online Store Website',
      included: true,
    },
    {
      title: 'Basic Support',
      included: true,
    },
    {
      title: 'POS System access',
      included: true,
    },
    {
      title: 'Priority Chat Support',
      included: true,
    },
  ],
}

/**
 * ARCHITECTURE OVERVIEW:
 * 
 * 1. PLAN TYPE (Single Source of Truth):
 *    - Queried from Supabase `newplanstatus` table
 *    - Stored in `dbPlanType` state ('Starter' or 'Professional')
 *    - Determines both display AND access control
 * 
 * 2. CAPACITOR SUBSCRIPTIONS (Payment Gateway Only):
 *    - Uses @squareetlabs/capacitor-subscriptions for iOS StoreKit 2
 *    - Product ID: Spensit_pro (from App Store Connect)
 *    - Used ONLY for initiating purchases
 *    - After successful purchase, updates Supabase `newplanstatus`
 * 
 * 3. DATA FLOW:
 *    - User clicks upgrade → Capacitor Subscriptions handles payment
 *    - Payment success → Update Supabase `newplanstatus` to 'Professional'
 *    - UI reads from `newplanstatus` to display plan and features
 */
function SubscriptionContent() {
  const router = useRouter()
  const { mode } = useTheme()
  const isMobile = useIsMobile()
  const { setHideBottomNav } = useBottomNav()
  const { toast } = useToast()
  const { profile, planType: authPlanType } = useAuth() // Get planType from auth context
  const [billingRenewalDate, setBillingRenewalDate] = useState<string | null>(null)
  const [dbPlanType, setDbPlanType] = useState<'Starter' | 'Professional' | null>(null)
  const [previousPlanType, setPreviousPlanType] = useState<'Starter' | 'Professional' | null>(null)
  const [planLoading, setPlanLoading] = useState(true)
  const [isDowngradeMode, setIsDowngradeMode] = useState(false)
  const [showUpgradeFeatures, setShowUpgradeFeatures] = useState(false)
  
  // Hybrid Subscriptions: Used for payment processing (iOS: Capacitor, Android: RevenueCat)
  const [isLoading, setIsLoading] = useState(true)
  const [productDetails, setProductDetails] = useState<any | null>(null)

  const isDark = mode === 'dark'

  // Hide bottom navigation bar on this page (always hidden on subscriptions page)
  useEffect(() => {
    setHideBottomNav(true)
    
    // Cleanup: Show bottom nav when leaving the page
    return () => {
      setHideBottomNav(false)
    }
  }, [setHideBottomNav])

  // Initialize Capacitor Subscriptions for payment processing
  useEffect(() => {
    const initializeSubscriptions = async () => {
      setIsLoading(true)
      
      try {
        // Initialize the service (iOS: Capacitor, Android: RevenueCat)
        await hybridSubscriptionsService.initialize(profile?.id)
        console.log('✅ [SUBSCRIPTIONS] Hybrid Subscriptions initialized')
        
        // Get product details (price, etc.) for display
        const details = await hybridSubscriptionsService.getProductDetails()
        setProductDetails(details)
        console.log('📊 [SUBSCRIPTIONS] Product details:', details)
        
      } catch (error) {
        console.error('❌ [SUBSCRIPTIONS] Initialization error:', error)
      } finally {
        setIsLoading(false)
      }
    }

    initializeSubscriptions()
  }, [])

  // Set up Android purchase listener (if on Android)
  useEffect(() => {
    if (hybridSubscriptionsService.getPlatform() === 'android') {
      hybridSubscriptionsService.setupAndroidPurchaseListener(async () => {
        console.log('🔔 [SUBSCRIPTIONS] Android purchase completed, refreshing plan status...')
        
        // Reset UI states to show normal view after successful purchase
        setIsDowngradeMode(false)
        setShowUpgradeFeatures(false)
        
        // Refresh plan status from database after purchase
        if (profile?.brand_id) {
          const { data, error } = await (supabase as any)
            .from('newplanstatus')
            .select('plan_type, updated_at')
            .eq('brand_id', profile.brand_id)
            .eq('active', true)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle()
          
          if (!error && data?.plan_type) {
            const planType = data.plan_type?.trim()
            if (planType === 'Starter' || planType === 'Professional') {
              setDbPlanType(planType)
              console.log('✅ [SUBSCRIPTIONS] Plan status refreshed from Android purchase:', planType)
              
              // Calculate renewal date
              if (data.updated_at) {
                const updatedDate = new Date(data.updated_at)
                const renewalDate = new Date(updatedDate)
                renewalDate.setMonth(renewalDate.getMonth() + 1)
                setBillingRenewalDate(renewalDate.toISOString().split('T')[0])
              }
            }
          }
        }
      })
    }
  }, [profile?.brand_id])

  // Auto-scroll to top when page opens
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }, [])

  // Fetch plan type from Supabase newplanstatus table
  // This is the SINGLE SOURCE OF TRUTH for plan type display
  // FIRST: Try to use planType from auth context (already fetched from newplanstatus)
  useEffect(() => {
    const fetchPlanStatus = async () => {
      setPlanLoading(true)
      setPreviousPlanType(null) // Reset previous plan type
      
      if (!profile?.brand_id) {
        console.log('⚠️ [SUBSCRIPTIONS] No brand_id available yet')
        setDbPlanType(null)
        setBillingRenewalDate(null)
        setPlanLoading(false)
        return
      }

      // Use planType from auth context if available (it's already fetched from newplanstatus)
      if (authPlanType === 'Starter' || authPlanType === 'Professional') {
        console.log('✅ [SUBSCRIPTIONS] Using planType from auth context:', authPlanType)
        setDbPlanType(authPlanType)
        // Still need to fetch renewal date, so continue below
      } else {
        console.log('⚠️ [SUBSCRIPTIONS] No valid planType from auth context, will query directly')
      }

      try {
        const brandId = profile.brand_id
        console.log('🔍 [SUBSCRIPTIONS] Fetching plan type for brand_id:', brandId)
        console.log('🔍 [SUBSCRIPTIONS] Auth planType available:', authPlanType)
        
        // Query newplanstatus table for plan type
        // This determines what plan name is displayed to the user
        const { data, error } = await (supabase as any)
          .from('newplanstatus')
          .select('plan_type, updated_at, brand_id, active')
          .eq('brand_id', brandId)
          .eq('active', true)
          .order('updated_at', { ascending: false })
          .limit(1)
        
        console.log('📊 Query result - data:', JSON.stringify(data, null, 2), 'error:', error)
        console.log('📊 Query executed with brand_id:', brandId)

        if (error) {
          console.error('❌ [SUBSCRIPTIONS] Error fetching plan status:', error)
          // Don't override dbPlanType if it was already set from auth context
          if (!dbPlanType) {
            console.log('⚠️ [SUBSCRIPTIONS] Query error and no auth planType, setting to null')
            setDbPlanType(null)
          } else {
            console.log('✅ [SUBSCRIPTIONS] Query error but keeping dbPlanType from auth context:', dbPlanType)
          }
          setBillingRenewalDate(null)
          setPlanLoading(false)
          return
        }

        if (!data || data.length === 0 || !data[0].plan_type) {
          console.log('⚠️ [SUBSCRIPTIONS] No active plan status found in query for brand_id:', profile.brand_id)
          // Don't override dbPlanType if it was already set from auth context
          if (!dbPlanType) {
            console.log('⚠️ [SUBSCRIPTIONS] No query data and no auth planType, setting to null')
            setDbPlanType(null)
          } else {
            console.log('✅ [SUBSCRIPTIONS] No query data but keeping dbPlanType from auth context:', dbPlanType)
          }
          setBillingRenewalDate(null)
          
          // Fetch previous plan (most recent plan regardless of active status)
          try {
            const { data: previousPlanData, error: previousError } = await (supabase as any)
              .from('newplanstatus')
              .select('plan_type, updated_at')
              .eq('brand_id', brandId)
              .order('updated_at', { ascending: false })
              .limit(1)
              .maybeSingle()
            
            if (!previousError && previousPlanData && previousPlanData.plan_type) {
              const previousPlan = previousPlanData.plan_type?.trim()
              if (previousPlan === 'Starter' || previousPlan === 'Professional') {
                console.log('✅ [SUBSCRIPTIONS] Found previous plan:', previousPlan)
                setPreviousPlanType(previousPlan)
              }
            }
          } catch (prevErr) {
            console.error('❌ [SUBSCRIPTIONS] Error fetching previous plan:', prevErr)
          }
          
          setPlanLoading(false)
          return
        }

        // Extract and normalize plan_type from Supabase
        const rawPlanType = data[0].plan_type
        const planType = rawPlanType?.trim()
        
        console.log('✅ [SUPABASE] Plan type retrieved:', planType, 'for brand_id:', brandId)
        console.log('✅ [SUPABASE] Full record:', JSON.stringify(data[0], null, 2))
        
        // Set plan type state - only if not already set from auth context
        if (!dbPlanType) {
          if (planType === 'Starter') {
            console.log('✅ [SUBSCRIPTIONS] Setting dbPlanType to: Starter')
            setDbPlanType('Starter')
          } else if (planType === 'Professional') {
            console.log('✅ [SUBSCRIPTIONS] Setting dbPlanType to: Professional')
            setDbPlanType('Professional')
          } else {
            console.error('❌ [SUBSCRIPTIONS] Invalid plan type received:', JSON.stringify(planType), 'Expected "Starter" or "Professional"')
            console.error('❌ [SUBSCRIPTIONS] Raw value:', JSON.stringify(rawPlanType))
            setDbPlanType(null)
          }
        } else {
          console.log('✅ [SUBSCRIPTIONS] dbPlanType already set from auth context, not overriding')
        }
        
        // Clear previous plan type when active plan is found
        setPreviousPlanType(null)
        
        // Always calculate renewal date: updated_at + 1 month (monthly plan)
        if (data[0].updated_at) {
          const updatedDate = new Date(data[0].updated_at)
          const renewalDate = new Date(updatedDate)
          renewalDate.setMonth(renewalDate.getMonth() + 1)
          setBillingRenewalDate(renewalDate.toISOString().split('T')[0])
          console.log('📅 [SUBSCRIPTIONS] Calculated renewal date:', renewalDate.toISOString().split('T')[0])
        } else {
          setBillingRenewalDate(null)
        }
      } catch (err) {
        console.error('❌ [SUBSCRIPTIONS] Error fetching plan status from Supabase:', err)
        // Don't override dbPlanType if it was already set from auth context
        if (!dbPlanType) {
          console.log('⚠️ [SUBSCRIPTIONS] Catch error and no auth planType, setting to null')
          setDbPlanType(null)
        } else {
          console.log('✅ [SUBSCRIPTIONS] Catch error but keeping dbPlanType from auth context:', dbPlanType)
        }
        setBillingRenewalDate(null)
      } finally {
        setPlanLoading(false)
      }
    }

    fetchPlanStatus()
  }, [profile?.brand_id, authPlanType]) // Also depend on authPlanType

  // Debug: Log whenever dbPlanType changes
  useEffect(() => {
    console.log('🔄 dbPlanType state changed to:', dbPlanType, 'type:', typeof dbPlanType)
    if (dbPlanType) {
      console.log('🔄 dbPlanType === "Professional":', dbPlanType === 'Professional')
      console.log('🔄 dbPlanType === "Starter":', dbPlanType === 'Starter')
    }
  }, [dbPlanType])

  const handlePurchase = useCallback(async (planTypeOverride?: 'Starter' | 'Professional') => {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Native payment only available on native platforms')
      alert('In-app purchases are only available on iOS and Android devices.')
      return
    }

    // Determine which plan to purchase
    // Priority: planTypeOverride > showUpgradeFeatures (Pro) > isDowngradeMode (Starter) > current plan
    let targetPlanType: 'Starter' | 'Professional'
    
    if (planTypeOverride) {
      targetPlanType = planTypeOverride
    } else if (showUpgradeFeatures) {
      targetPlanType = 'Professional'
    } else if (isDowngradeMode) {
      targetPlanType = 'Starter'
    } else {
      targetPlanType = 'Professional' // Default to Professional for upgrades
    }

    try {
      console.log('🛒 [SUBSCRIPTIONS] Initiating purchase...')
      console.log('📱 [SUBSCRIPTIONS] Target Plan:', targetPlanType)
      console.log('📱 [SUBSCRIPTIONS] Platform:', hybridSubscriptionsService.getPlatform())
      console.log('📱 [SUBSCRIPTIONS] Product ID:', targetPlanType === 'Starter' ? 'starterplan' : 'Spensit_pro')
      
      // Initiate purchase with plan type
      const result = await hybridSubscriptionsService.purchaseSubscription(targetPlanType)
      
      console.log('📊 [SUBSCRIPTIONS] Purchase result:', result)
      
      // Handle user cancellation
      if (result.userCancelled) {
        console.log('ℹ️ [SUBSCRIPTIONS] User cancelled the purchase')
        return
      }
      
      // Handle purchase failure
      if (!result.success) {
        console.error('❌ [SUBSCRIPTIONS] Purchase failed:', result.message)
        alert(`Purchase failed: ${result.message}`)
        return
      }
      
      console.log('✅ [SUBSCRIPTIONS] Purchase successful!')
      
      // Update Supabase newplanstatus table with the purchased plan
      try {
        if (profile?.brand_id) {
          console.log(`📝 [SUBSCRIPTIONS] Updating newplanstatus table for ${targetPlanType} plan...`)
          
          // Update or insert into newplanstatus table
          const { data: existingPlan, error: checkError } = await (supabase as any)
            .from('newplanstatus')
            .select('id')
            .eq('brand_id', profile.brand_id)
            .maybeSingle()
          
          if (checkError && checkError.code !== 'PGRST116') {
            console.error('❌ [SUBSCRIPTIONS] Error checking existing plan:', checkError)
          } else {
            const updateData: any = {
              plan_type: targetPlanType,
              active: true,
              updated_at: new Date().toISOString(),
            }
            
            if (existingPlan) {
              // Update existing record
              const { error: updateError } = await (supabase as any)
                .from('newplanstatus')
                .update(updateData)
                .eq('brand_id', profile.brand_id)
              
              if (updateError) {
                console.error('❌ [SUBSCRIPTIONS] Error updating newplanstatus:', updateError)
              } else {
                console.log('✅ [SUBSCRIPTIONS] Successfully updated newplanstatus')
                // Refresh the plan status
                setDbPlanType(targetPlanType)
              }
            } else {
              // Insert new record
              const { error: insertError } = await (supabase as any)
                .from('newplanstatus')
                .insert({
                  brand_id: profile.brand_id,
                  plan_type: targetPlanType,
                  active: true,
                })
              
              if (insertError) {
                console.error('❌ [SUBSCRIPTIONS] Error inserting newplanstatus:', insertError)
              } else {
                console.log('✅ [SUBSCRIPTIONS] Successfully inserted newplanstatus')
                // Refresh the plan status
                setDbPlanType(targetPlanType)
              }
            }
          }
        }
      } catch (supabaseError) {
        // Don't fail the purchase flow if Supabase update fails
        console.error('❌ [SUBSCRIPTIONS] Error updating Supabase (non-blocking):', supabaseError)
      }
      
      // Reset UI states to show normal view after successful purchase
      console.log('🔄 [SUBSCRIPTIONS] Resetting UI states after successful purchase')
      setIsDowngradeMode(false)
      setShowUpgradeFeatures(false)
      
      // Refresh plan status from database to ensure UI is in sync
      try {
        if (profile?.brand_id) {
          const { data: refreshedData, error: refreshError } = await (supabase as any)
            .from('newplanstatus')
            .select('plan_type, updated_at')
            .eq('brand_id', profile.brand_id)
            .eq('active', true)
            .order('updated_at', { ascending: false })
            .limit(1)
            .maybeSingle()
          
          if (!refreshError && refreshedData?.plan_type) {
            const refreshedPlanType = refreshedData.plan_type?.trim()
            if (refreshedPlanType === 'Starter' || refreshedPlanType === 'Professional') {
              setDbPlanType(refreshedPlanType)
              console.log('✅ [SUBSCRIPTIONS] Plan status refreshed:', refreshedPlanType)
              
              // Calculate renewal date
              if (refreshedData.updated_at) {
                const updatedDate = new Date(refreshedData.updated_at)
                const renewalDate = new Date(updatedDate)
                renewalDate.setMonth(renewalDate.getMonth() + 1)
                setBillingRenewalDate(renewalDate.toISOString().split('T')[0])
              }
            }
          }
        }
      } catch (refreshErr) {
        console.error('❌ [SUBSCRIPTIONS] Error refreshing plan status:', refreshErr)
        // Non-blocking: we already set dbPlanType above
      }
      
      alert(`${targetPlanType} subscription activated successfully! 🎉`)
    } catch (error: any) {
      console.error('❌ [SUBSCRIPTIONS] Purchase error:', error)
      alert(`Purchase failed: ${error?.message || 'Unknown error'}`)
    }
  }, [profile?.brand_id, showUpgradeFeatures, isDowngradeMode])

  const handleRestore = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      console.warn('Restore purchases only available on native platforms')
      alert('Restore purchases is only available on iOS and Android devices.')
      return
    }

    try {
      console.log('🔄 [SUBSCRIPTIONS] Restoring purchases...')
      
      // Use Hybrid Subscriptions to restore purchases
      const result = await hybridSubscriptionsService.restorePurchases()
      
      console.log('📊 [SUBSCRIPTIONS] Restore result:', result)
      
      if (result.success && result.planType && profile?.brand_id) {
        // Update database with restored plan type
        const { error } = await (supabase as any)
          .from('newplanstatus')
          .upsert({
            brand_id: profile.brand_id,
            plan_type: result.planType,
            active: true,
            updated_at: new Date().toISOString(),
          })
        
        if (!error) {
          setDbPlanType(result.planType)
          
          // Reset UI states to show normal view after successful restore
          console.log('🔄 [SUBSCRIPTIONS] Resetting UI states after successful restore')
          setIsDowngradeMode(false)
          setShowUpgradeFeatures(false)
          
          // Refresh plan status from database to ensure UI is in sync
          try {
            const { data: refreshedData, error: refreshError } = await (supabase as any)
              .from('newplanstatus')
              .select('plan_type, updated_at')
              .eq('brand_id', profile.brand_id)
              .eq('active', true)
              .order('updated_at', { ascending: false })
              .limit(1)
              .maybeSingle()
            
            if (!refreshError && refreshedData?.plan_type) {
              const refreshedPlanType = refreshedData.plan_type?.trim()
              if (refreshedPlanType === 'Starter' || refreshedPlanType === 'Professional') {
                setDbPlanType(refreshedPlanType)
                console.log('✅ [SUBSCRIPTIONS] Plan status refreshed:', refreshedPlanType)
                
                // Calculate renewal date
                if (refreshedData.updated_at) {
                  const updatedDate = new Date(refreshedData.updated_at)
                  const renewalDate = new Date(updatedDate)
                  renewalDate.setMonth(renewalDate.getMonth() + 1)
                  setBillingRenewalDate(renewalDate.toISOString().split('T')[0])
                }
              }
            }
          } catch (refreshErr) {
            console.error('❌ [SUBSCRIPTIONS] Error refreshing plan status:', refreshErr)
            // Non-blocking: we already set dbPlanType above
          }
          
          console.log(`✅ [SUBSCRIPTIONS] ${result.planType} subscription restored successfully`)
          alert(`${result.planType} subscription restored successfully! 🎉`)
        } else {
          console.error('❌ [SUBSCRIPTIONS] Error updating database:', error)
          alert('Found subscription but failed to update account. Please contact support.')
        }
      } else {
        console.log('ℹ️ [SUBSCRIPTIONS] No purchases to restore')
        alert(result.message || 'No purchases found to restore.')
      }
    } catch (error) {
      console.error('❌ [SUBSCRIPTIONS] Error restoring purchases:', error)
      alert('Failed to restore purchases. Please try again.')
    }
  }, [profile?.brand_id])

  const handleManageSubscription = useCallback(async () => {
    if (!Capacitor.isNativePlatform()) {
      console.warn('⚠️ [SUBSCRIPTIONS] Manage subscription only available on native platforms')
      toast({
        title: "Not Available",
        description: "Subscription management is only available on iOS and Android devices.",
        variant: "destructive",
      })
      return
    }

    try {
      console.log('⚙️ [SUBSCRIPTIONS] Opening native subscription management...')
      await hybridSubscriptionsService.manageSubscriptions()
      console.log('✅ [SUBSCRIPTIONS] Subscription management opened')
    } catch (error) {
      console.error('❌ [SUBSCRIPTIONS] Error opening subscription management:', error)
      toast({
        title: "Error",
        description: "Failed to open subscription management. Please try again.",
        variant: "destructive",
      })
    }
  }, [toast])

  const handleViewAccount = useCallback(async () => {
    try {
      if (!profile?.id || !profile?.brand_id) {
        toast({
          title: "Error",
          description: "User ID or Brand ID is missing",
          variant: "destructive",
        })
        return
      }

      // Create device token entry (similar to team member flow)
      const { data, error } = await supabase
        .from('device_tokens')
        .insert({
          user_id: profile.id,
          brand_id: profile.brand_id,
        })
        .select()
        .single()

      if (error) {
        toast({
          title: "Error",
          description: error.message || "Failed to create device token entry",
          variant: "destructive",
        })
        return
      }

      // Open the link with brand_id, user_id, and the new entry's id
      if (data?.id) {
        const link = `https://my.spensit.com/myplan/${profile.brand_id}/${profile.id}/${data.id}`
        
        // Use Capacitor Browser for native platforms (iOS/Android) with slide-up style
        if (Capacitor.isNativePlatform()) {
          await Browser.open({
            url: link,
            presentationStyle: 'popover',
            toolbarColor: '#ffffff',
          })
        } else {
          // Fallback for web - open in new tab
          if (typeof window !== 'undefined') {
            window.open(link, '_blank')
          }
        }
      } else {
        toast({
          title: "Error",
          description: "Failed to get device token ID",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error('Error in handleViewAccount:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to open account page",
        variant: "destructive",
      })
    }
  }, [profile?.id, profile?.brand_id, toast])

  const handleViewPricing = useCallback(async () => {
    const pricingUrl = 'https://spensit.com/pricing'
    
    try {
      if (Capacitor.isNativePlatform()) {
        await Browser.open({
          url: pricingUrl,
          presentationStyle: 'popover',
          toolbarColor: '#ffffff',
        })
      } else {
        if (typeof window !== 'undefined') {
          window.open(pricingUrl, '_blank')
        }
      }
    } catch (error) {
      console.error('Error opening pricing page:', error)
      if (typeof window !== 'undefined') {
        window.open(pricingUrl, '_blank')
      }
    }
  }, [])

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })
  }

  // Wait for plan data to load
    if (planLoading) {
      return (
      <div className={`min-h-screen ${isDark ? 'bg-black' : 'bg-gradient-to-b from-slate-100 to-slate-200'}`}>
        <div className={`sticky top-0 z-50 backdrop-blur-xl ${isMobile ? 'bg-transparent' : 'bg-white/70 dark:bg-slate-900/70'}`}>
            <div className="flex items-center justify-between px-4 py-3">
              {/* Back button hidden during loading - will show/hide based on plan status after load */}
            </div>
          </div>
          <motion.div 
            className="flex items-center justify-center min-h-[60vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <div className="text-center">
              <motion.div
                animate={{ 
                  scale: [1, 1.1, 1],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{ 
                  duration: 1.5,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
              >
                <p className="text-gray-600 dark:text-gray-400">Loading plan information...</p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      )
    }
    
  // Determine current plan type and features
  // Show "No Active Plan" if there's no plan in the database
  // If downgrade mode is active and previous plan was Professional, show "Starter" instead
  let currentPlanType = dbPlanType || authPlanType || 'No Active Plan'
  if (isDowngradeMode && previousPlanType === 'Professional' && currentPlanType === 'No Active Plan') {
    currentPlanType = 'Starter'
  }
  
  // Determine which features to show
  // Priority order:
  // 1. If downgrade mode is active → show Starter features
  // 2. If upgrade is clicked from Starter → show Professional features
  // 3. If current plan is Professional → show Professional features
  // 4. If current plan is Starter → show Starter features
  // 5. If no active plan → show features based on previous plan type
    let planType: 'starter' | 'pro'
  if (isDowngradeMode && previousPlanType === 'Professional') {
    // Downgrade mode: show Starter features
    planType = 'starter'
  } else if (showUpgradeFeatures && (currentPlanType === 'Starter' || dbPlanType === 'Starter' || authPlanType === 'Starter')) {
    // Upgrade clicked: show Professional features
      planType = 'pro'
  } else if (currentPlanType === 'Professional') {
    // Active Professional plan: show Professional features
    planType = 'pro'
  } else if (currentPlanType === 'Starter') {
    // Active Starter plan: show Starter features
      planType = 'starter'
  } else if (currentPlanType === 'No Active Plan') {
    // No active plan: show features based on previous plan type
    if (previousPlanType === 'Professional') {
      planType = 'pro'
    } else if (previousPlanType === 'Starter') {
      planType = 'starter'
    } else {
      planType = 'starter' // Default to starter if no previous plan
    }
  } else {
    planType = 'starter' // Default fallback
  }
  const planFeatures = PLAN_FEATURES[planType]

  console.log('🎯 [SUBSCRIPTIONS] Rendering:')
  console.log('  - dbPlanType:', dbPlanType)
  console.log('  - currentPlanType:', currentPlanType)
    console.log('  - planType for features:', planType)

  // Single unified UI for all plan types
  return (
    <motion.div 
      className={`min-h-screen ${isDark ? 'bg-black' : 'bg-gradient-to-b from-slate-100 to-slate-200'}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Header */}
      <motion.div 
        className={`sticky top-0 z-50 backdrop-blur-xl ${isMobile ? 'bg-transparent' : 'bg-white/70 dark:bg-slate-900/70'}`}
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          {/* Only show back button if user has an active plan */}
          {currentPlanType !== 'No Active Plan' ? (
            <button
              onClick={() => router.back()}
              className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-900 dark:text-white" />
            </button>
          ) : (
            <div></div>
          )}
          {dbPlanType !== 'Professional' && !showUpgradeFeatures && !isDowngradeMode && (
            <button
              onClick={() => {
                if (previousPlanType === 'Professional') {
                  // Just change UI to show Starter plan, don't initiate payment yet
                  setIsDowngradeMode(true)
                  console.log('🔽 [SUBSCRIPTIONS] Downgrade mode activated - showing Starter plan')
                } else if (dbPlanType === 'Starter' || authPlanType === 'Starter') {
                  // Just change UI to show Professional features, don't initiate payment yet
                  setShowUpgradeFeatures(true)
                  console.log('🔼 [SUBSCRIPTIONS] Upgrade mode activated - showing Professional plan')
                } else {
                  // Default: show upgrade features
                  setShowUpgradeFeatures(true)
                  console.log('🔼 [SUBSCRIPTIONS] Upgrade mode activated - showing Professional plan')
                }
              }}
              className="px-4 py-2 rounded-full bg-white/30 dark:bg-white/10 backdrop-blur-md hover:bg-white/40 dark:hover:bg-white/20 transition-colors text-gray-900 dark:text-white text-sm font-medium"
            >
              {previousPlanType === 'Professional' ? 'Downgrade' : 'Upgrade'}
            </button>
          )}
        </div>
      </motion.div>

      {/* Plan Card */}
      <motion.div 
        className="px-4 pt-16 pb-24"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <motion.div 
          className="text-center mb-[7.5rem]"
          key={currentPlanType}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          {/* Previous Plan - Only show when no active plan or in downgrade mode */}
          {(currentPlanType === 'No Active Plan' || (isDowngradeMode && currentPlanType === 'Starter')) && previousPlanType && (
            <p className="text-gray-400 dark:text-gray-500 text-sm mb-2">
              Previous Plan: {previousPlanType}
            </p>
          )}
          <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
            {currentPlanType}
          </h2>
          {currentPlanType !== 'No Active Plan' && (
          <p className="text-gray-600 dark:text-gray-400 text-sm">
              {isDowngradeMode && currentPlanType === 'Starter' 
                ? 'Monthly' 
                : `Renews on ${billingRenewalDate ? formatDate(billingRenewalDate) : 'N/A'}`}
          </p>
          )}
        </motion.div>

        {/* Action Buttons */}
        <motion.div 
          className="flex justify-center gap-6 mb-6 mt-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <button
            onClick={handleManageSubscription}
            className="flex flex-col items-center gap-2"
          >
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800/50 dark:backdrop-blur-xl flex items-center justify-center shadow-sm hover:shadow-md transition-shadow">
              <img src="/receipt.png" alt="Manage Plan" className="w-5 h-5 object-contain dark:brightness-0 dark:invert" />
            </div>
            <span className="text-xs font-medium text-gray-900 dark:text-white">Manage Plan</span>
          </button>
          <button
            onClick={handleViewAccount}
            className="flex flex-col items-center gap-2"
          >
            <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800/50 dark:backdrop-blur-xl flex items-center justify-center shadow-sm hover:shadow-md transition-shadow">
              <img src="/user.png" alt="View account" className="w-5 h-5 object-contain dark:brightness-0 dark:invert" />
            </div>
            <span className="text-xs font-medium text-gray-900 dark:text-white">View account</span>
          </button>
        </motion.div>

        {/* Reactivate Plan Button - Only show when no active plan AND NOT in upgrade/downgrade mode */}
        {currentPlanType === 'No Active Plan' && !isDowngradeMode && !showUpgradeFeatures && (
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            {/* Show pricing above reactivate button */}
            <p className="text-center text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {previousPlanType === 'Professional' || (!previousPlanType && false) 
                ? '$4.99 USD' 
                : '$1.99 USD'} <span className="font-normal text-gray-500 dark:text-gray-400 text-sm">per month</span>
            </p>
            <Button
              onClick={() => {
                // Determine which plan to reactivate
                let reactivatePlanType: 'Starter' | 'Professional'
                
                if (previousPlanType === 'Professional') {
                  // Reactivate previous Professional plan
                  reactivatePlanType = 'Professional'
                } else if (previousPlanType === 'Starter') {
                  // Reactivate previous Starter plan
                  reactivatePlanType = 'Starter'
                } else {
                  // Default to Starter for new users
                  reactivatePlanType = 'Starter'
                }
                
                console.log('🔄 [SUBSCRIPTIONS] Reactivating plan:', reactivatePlanType)
                handlePurchase(reactivatePlanType)
              }}
              disabled={isLoading}
              className="w-full py-4 rounded-full bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 text-base font-medium transition-colors"
            >
              {isLoading ? 'Loading...' : `Reactivate ${previousPlanType || 'Starter'} Plan`}
            </Button>
          </motion.div>
        )}

        {/* Subscribe to Starter Button - Only show when in downgrade mode */}
        {isDowngradeMode && (
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <p className="text-center text-2xl font-bold text-gray-900 dark:text-white mb-2">
              $1.99 USD <span className="font-normal text-gray-500 dark:text-gray-400 text-sm">per month</span>
            </p>
            <Button
              onClick={() => {
                console.log('📥 [SUBSCRIPTIONS] Subscribing to Starter plan')
                handlePurchase('Starter')
              }}
              disabled={isLoading}
              className="w-full py-4 rounded-full bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 text-base font-medium transition-colors"
            >
              {isLoading ? 'Loading...' : 'Subscribe to Starter'}
            </Button>
          </motion.div>
        )}

        {/* Subscribe to Professional Button - Only show when in upgrade mode */}
        {showUpgradeFeatures && (
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4 }}
          >
            <p className="text-center text-2xl font-bold text-gray-900 dark:text-white mb-2">
              $4.99 USD <span className="font-normal text-gray-500 dark:text-gray-400 text-sm">per month</span>
            </p>
            <Button
              onClick={() => {
                console.log('📥 [SUBSCRIPTIONS] Subscribing to Professional plan')
                handlePurchase('Professional')
              }}
              disabled={isLoading}
              className="w-full py-4 rounded-full bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 text-base font-medium transition-colors"
            >
              {isLoading ? 'Loading...' : 'Subscribe to Professional'}
            </Button>
          </motion.div>
        )}

        {/* Change Plan Button - Show when in downgrade OR upgrade mode */}
        {(isDowngradeMode || showUpgradeFeatures) && (
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <Button
              onClick={() => {
                console.log('🔄 [SUBSCRIPTIONS] Exiting plan change mode')
                setIsDowngradeMode(false)
                setShowUpgradeFeatures(false)
              }}
              className="w-full py-4 rounded-full bg-white dark:bg-black border-2 border-black dark:border-white text-black dark:text-white hover:bg-gray-100 dark:hover:bg-gray-900 text-base font-medium transition-colors"
            >
              Change Plan
            </Button>
          </motion.div>
        )}

        {/* Features List */}
        <motion.div 
          className="rounded-3xl bg-white dark:bg-slate-800/50 dark:backdrop-blur-xl p-6 mb-6"
          key={planType}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <Image 
              src="/application.png" 
              alt="Plan features" 
              width={24} 
              height={24} 
              className="w-6 h-6 object-contain dark:brightness-0 dark:invert"
            />
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Plan features
            </h3>
          </div>

          <div className="space-y-3">
            {planFeatures.map((feature, index) => (
              <div
                key={index}
                className="flex items-start gap-3"
              >
                {feature.included ? (
                  feature.showDash ? (
                    <span className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5 text-gray-600 dark:text-gray-400 font-medium">
                      -
                    </span>
                  ) : (
                  <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  )
                ) : (
                  <span className="w-5 h-5 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="w-3 h-0.5 bg-gray-400 dark:bg-gray-600 rounded-full" />
                  </span>
                )}
                <p className={`text-sm leading-relaxed ${
                  feature.included 
                    ? 'text-gray-900 dark:text-white font-medium' 
                    : 'text-gray-400 dark:text-gray-600 line-through'
                }`}>
                  {feature.title}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Restore Purchases Button */}
        <motion.div 
          className="mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          {currentPlanType !== 'No Active Plan' && (
          <div className="space-y-3">
            <Button
              onClick={handleRestore}
              variant="ghost"
              className="w-full text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              Restore Purchases
            </Button>
          </div>
          )}
        </motion.div>

        {/* Terms and Privacy Policy Footer */}
        <motion.div 
          className="text-center mt-8 px-4 pb-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.6 }}
        >
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            By continuing, you are agreeing to the{' '}
            <a
              href="https://spensit.com/termsandconditions"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 underline"
            >
              Terms and Conditions
            </a>
            {' '}and{' '}
            <a
              href="https://spensit.com/privacypolicy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 underline"
            >
              Privacy Policy
            </a>
            {' '}of Spensit
          </p>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

export default function SubscriptionsPage() {
  return <SubscriptionContent />
}
