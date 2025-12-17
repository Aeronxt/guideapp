'use client'

import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback, useRef } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

type Profile = Tables<'profiles'>;
type Brand = Tables<'brands'>;

interface AuthData {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  brand: Brand | null;
  planType: 'Starter' | 'Professional' | null;
  permissions: {
    canAccessDashboard: boolean;
    canAccessReports: boolean;
    canAccessOrders: boolean;
    canAccessInvoicing: boolean;
    canAccessCustomers: boolean;
    canAccessItems: boolean;
    canAccessTeam: boolean;
    canAccessSettings: boolean;
  };
}

interface AuthContextType extends AuthData {
  loading: boolean;
  initialized: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: any }>;
  signUpWithInvitation: (email: string, password: string, fullName: string, brandId: string, role?: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<{ error: any }>;
  createBrand: (name: string, slug: string, description?: string, currency?: string) => Promise<{ data: Brand | null; error: any }>;
  updateProfile: (updates: Partial<Profile>) => Promise<{ error: any }>;
  updateSubscription: (subscriptionType: string, subscriptionActive: boolean, freeTrial: boolean) => Promise<{ error: any }>;
  refreshUserData: () => Promise<void>;
  inviteUserToBrand: (email: string, role?: string) => Promise<{ data: any; error: any }>;
  getTeamMembers: () => Promise<{ data: Partial<Profile>[] | null; error: any }>;
  removeUserFromBrand: (userId: string) => Promise<{ error: any }>;
  joinBrand: (brandId: string, role?: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// SessionStorage keys for caching
const CACHE_KEYS = {
  PROFILE: 'auth_profile_cache',
  BRAND: 'auth_brand_cache',
  PLAN_TYPE: 'auth_plan_type_cache',
};

// Cache TTL: No limit - persists until manually cleared

// Calculate permissions based on role
const calculatePermissions = (profile: Profile | null, brand: Brand | null) => {
  if (!profile || !profile.brand_id) {
    return {
      canAccessDashboard: false,
      canAccessReports: false,
      canAccessOrders: false,
      canAccessInvoicing: false,
      canAccessCustomers: false,
      canAccessItems: false,
      canAccessTeam: false,
      canAccessSettings: false,
    };
  }

  const role = profile.role;
  const isOwner = role === 'owner';
  const isAdmin = role === 'admin';
  const isManager = role === 'manager';

  return {
    canAccessDashboard: true,
    canAccessReports: isOwner || isAdmin || isManager,
    canAccessOrders: true,
    canAccessInvoicing: isOwner || isAdmin || isManager,
    canAccessCustomers: true,
    canAccessItems: true,
    canAccessTeam: isOwner || isAdmin,
    canAccessSettings: isOwner || isAdmin,
  };
};

// Cache management utilities
const getCachedData = () => {
  if (typeof window === 'undefined') return null;
  
  try {
    // No time limit - cache persists until manually cleared
    const profile = sessionStorage.getItem(CACHE_KEYS.PROFILE);
    const brand = sessionStorage.getItem(CACHE_KEYS.BRAND);
    const planType = sessionStorage.getItem(CACHE_KEYS.PLAN_TYPE);
    
    if (!profile && !brand && !planType) return null;
    
    return {
      profile: profile ? JSON.parse(profile) : null,
      brand: brand ? JSON.parse(brand) : null,
      planType: planType ? JSON.parse(planType) : null,
    };
  } catch (error) {
    console.error('Error reading cache:', error);
    return null;
  }
};

const setCachedData = (profile: Profile | null, brand: Brand | null, planType: 'Starter' | 'Professional' | null = null) => {
  if (typeof window === 'undefined') return;
  
  try {
    if (profile) {
      sessionStorage.setItem(CACHE_KEYS.PROFILE, JSON.stringify(profile));
    }
    if (brand) {
      sessionStorage.setItem(CACHE_KEYS.BRAND, JSON.stringify(brand));
    }
    if (planType) {
      sessionStorage.setItem(CACHE_KEYS.PLAN_TYPE, JSON.stringify(planType));
    }
  } catch (error) {
    console.error('Error setting cache:', error);
  }
};

const clearCache = () => {
  if (typeof window === 'undefined') return;
  
  try {
    sessionStorage.removeItem(CACHE_KEYS.PROFILE);
    sessionStorage.removeItem(CACHE_KEYS.BRAND);
    sessionStorage.removeItem(CACHE_KEYS.PLAN_TYPE);
  } catch (error) {
    console.error('Error clearing cache:', error);
  }
};

export function UnifiedAuthProvider({ children }: { children: ReactNode }) {
  const [authData, setAuthData] = useState<AuthData>({
    user: null,
    session: null,
    profile: null,
    brand: null,
    planType: null,
    permissions: calculatePermissions(null, null),
  });
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  const authDataRef = useRef(authData);
  const initializedRef = useRef(initialized);
  
  useEffect(() => {
    authDataRef.current = authData;
  }, [authData]);

  useEffect(() => {
    initializedRef.current = initialized;
  }, [initialized]);
  
  // Prevent concurrent fetches and unnecessary tab switches
  const fetchLockRef = useRef(false);
  const lastVisibleTimeRef = useRef(0);
  const visibilityTimeoutRef = useRef<NodeJS.Timeout>();

  const isAuthenticated = Boolean(authData.user && authData.profile?.brand_id);

  const updateAuthData = useCallback((newData: Partial<AuthData>) => {
    setAuthData(prev => {
      const updated = { ...prev, ...newData };
      if (newData.profile !== undefined || newData.brand !== undefined) {
        updated.permissions = calculatePermissions(updated.profile, updated.brand);
      }
      return updated;
    });
  }, []);

  const fetchUserData = useCallback(async (userId: string, currentUser?: User, forceRefresh: boolean = false): Promise<void> => {
    // Prevent concurrent fetches
    if (fetchLockRef.current && !forceRefresh) {
      console.log('⏭️ Fetch already in progress, skipping...');
      return;
    }
    
    fetchLockRef.current = true;
    
    try {
      // Try cache first (unless force refresh)
      // Always use cache if available to prevent null states during navigation
      if (!forceRefresh) {
        const cached = getCachedData();
        if (cached && cached.profile) {
          console.log('✅ Using cached auth data (no time limit)');
          updateAuthData({ 
            profile: cached.profile, 
            brand: cached.brand,
            planType: cached.planType || null
          });
          // Release lock immediately so UI can render with cached data
          fetchLockRef.current = false;
          // Note: We don't do background refresh here to avoid recursion
          // Cache is used to prevent null states, fresh data will be fetched on next navigation
          return;
        }
      }
      
      console.log('🔍 Fetching fresh profile data for user:', userId);
      
      // Fetch profile with improved retry logic and exponential backoff
      let profileData: Profile | null = null;
      let retries = 5; // Increased retries
      let attempt = 0;
      
      while (retries > 0 && !profileData) {
        attempt++;
        try {
          // Add timeout wrapper for the query
          const queryPromise = supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();
          
          // Race between query and timeout (8 seconds)
          const timeoutPromise = new Promise<never>((_, reject) => {
            setTimeout(() => reject(new Error('Query timeout')), 8000);
          });
          
          const { data, error } = await Promise.race([queryPromise, timeoutPromise]);
          
          if (error) {
            // Check if it's a "not found" error (profile doesn't exist)
            if (error.code === 'PGRST116') {
              console.log('ℹ️ Profile not found - user may be new');
              // Create a minimal profile entry
              const { data: newProfile, error: createError } = await supabase
                .from('profiles')
                .insert([{
                  id: userId,
                  email: currentUser?.email || '',
                  full_name: currentUser?.user_metadata?.full_name || currentUser?.email?.split('@')[0] || 'User',
                }])
                .select()
                .single();
              
              if (!createError && newProfile) {
                profileData = newProfile;
                break;
              }
            }
            
            console.error(`❌ Error fetching profile (attempt ${attempt}):`, error);
            retries--;
            if (retries > 0) {
              // Exponential backoff: 500ms, 1s, 2s, 4s, 8s
              const delay = Math.min(500 * Math.pow(2, 5 - retries - 1), 8000);
              console.log(`🔄 Retrying in ${delay}ms... (${5 - retries}/5)`);
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          } else {
            profileData = data;
          }
        } catch (timeoutError) {
          console.error(`❌ Profile fetch timeout (attempt ${attempt})`);
          retries--;
          if (retries > 0) {
            const delay = Math.min(500 * Math.pow(2, 5 - retries - 1), 8000);
            console.log(`🔄 Retrying after timeout in ${delay}ms... (${5 - retries}/5)`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
      
      if (!profileData) {
        console.error('❌ Failed to fetch profile after all retries');
        // Don't set profile to null - keep previous state if available
        // This prevents breaking the UI if there's a temporary network issue
        fetchLockRef.current = false;
        return;
      }
      
      console.log('✅ Profile fetched:', { 
        email: profileData.email,
        brandId: profileData.brand_id,
        role: profileData.role
      });
      
      // Handle invitation metadata
      const userToCheck = currentUser || authData.user;
      if (userToCheck?.user_metadata?.invitation_brand_id && !profileData.brand_id) {
        const invitationBrandId = userToCheck.user_metadata.invitation_brand_id;
        const invitationRole = userToCheck.user_metadata.invitation_role || 'member';
        
        try {
          const { error: joinError } = await supabase
            .from('profiles')
            .update({ 
              brand_id: invitationBrandId, 
              role: invitationRole 
            })
            .eq('id', userId);
          
          if (!joinError) {
            profileData.brand_id = invitationBrandId;
            profileData.role = invitationRole;
            console.log('✅ Invitation processed');
          }
        } catch (error) {
          console.error('❌ Error processing invitation:', error);
        }
      }
      
      // Fetch brand data if available (with timeout protection)
      let brandData: Brand | null = null;
      if (profileData.brand_id) {
        console.log('🔍 Fetching brand data for:', profileData.brand_id);
        
        let brandRetries = 3;
        let brandAttempt = 0;
        while (brandRetries > 0 && !brandData) {
          brandAttempt++;
          try {
            const queryPromise = supabase
              .from('brands')
              .select('*')
              .eq('id', profileData.brand_id)
              .single();
            
            const timeoutPromise = new Promise<never>((_, reject) => {
              setTimeout(() => reject(new Error('Brand query timeout')), 5000);
            });
            
            const { data, error } = await Promise.race([queryPromise, timeoutPromise]);
            
            if (error) {
              console.error(`❌ Error fetching brand (attempt ${brandAttempt}):`, error);
              brandRetries--;
              if (brandRetries > 0) {
                const delay = Math.min(500 * Math.pow(2, 3 - brandRetries - 1), 4000);
                console.log(`🔄 Retrying brand fetch in ${delay}ms... (${3 - brandRetries}/3)`);
                await new Promise(resolve => setTimeout(resolve, delay));
              }
            } else {
              brandData = data;
            }
          } catch (timeoutError) {
            console.error(`❌ Brand fetch timeout (attempt ${brandAttempt})`);
            brandRetries--;
            if (brandRetries > 0) {
              const delay = Math.min(500 * Math.pow(2, 3 - brandRetries - 1), 4000);
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          }
        }
        
        if (brandData) {
          console.log('✅ Brand fetched:', brandData.name);
        } else {
          console.warn('⚠️ Brand fetch failed, but continuing with profile');
        }
      }
      
      // Fetch plan type from newplanstatus table (ONLY source of truth for plan)
      let planTypeData: 'Starter' | 'Professional' | null = null;
      if (profileData.brand_id) {
        try {
          console.log('🔍 [AUTH] Fetching plan type from newplanstatus for brand_id:', profileData.brand_id);
          // Use limit(1) instead of single() to avoid errors if multiple rows exist
          const { data: planData, error: planError } = await (supabase as any)
            .from('newplanstatus')
            .select('plan_type')
            .eq('brand_id', profileData.brand_id)
            .eq('active', true)
            .order('updated_at', { ascending: false })
            .limit(1);
          
          if (!planError && planData && planData.length > 0 && planData[0].plan_type) {
            const planType = planData[0].plan_type.trim();
            if (planType === 'Starter') {
              planTypeData = 'Starter';
              console.log('✅ [AUTH] Plan type fetched from newplanstatus: Starter');
            } else if (planType === 'Professional') {
              planTypeData = 'Professional';
              console.log('✅ [AUTH] Plan type fetched from newplanstatus: Professional');
            } else {
              console.warn('⚠️ [AUTH] Invalid plan type in database:', planType);
            }
          } else {
            console.log('ℹ️ [AUTH] No active plan found in newplanstatus for brand_id:', profileData.brand_id, 'error:', planError);
          }
        } catch (planErr) {
          console.error('❌ [AUTH] Error fetching plan type:', planErr);
        }
      }
      
      // Update state and cache
      updateAuthData({ 
        profile: profileData, 
        brand: brandData,
        planType: planTypeData
      });
      setCachedData(profileData, brandData, planTypeData);
      
      console.log('✅ Auth data updated and cached (including plan type)');
      
    } catch (error) {
      console.error('❌ Critical error in fetchUserData:', error);
      updateAuthData({ profile: null, brand: null, planType: null });
    } finally {
      fetchLockRef.current = false;
    }
  }, [updateAuthData, authData.user]);

  // Initial auth setup
  useEffect(() => {
    let mounted = true;
    let timeoutId: NodeJS.Timeout;
    let appListener: any;

    const initializeAuth = async () => {
      try {
        setLoading(true);
        console.log('🔐 Initializing auth...');
        
        // Timeout protection
        timeoutId = setTimeout(() => {
          if (mounted) {
            console.warn('⚠️ Auth timeout');
            setLoading(false);
            setInitialized(true);
          }
        }, 5000);
        
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (!mounted) return;
        clearTimeout(timeoutId);
        
        if (error) {
          console.error('❌ Session error:', error);
          setLoading(false);
          setInitialized(true);
          return;
        }
        
        if (session) {
          console.log('✅ Session found:', session.user.id);
          updateAuthData({
            session,
            user: session.user,
          });
          
          // Small delay for session stability
          await new Promise(resolve => setTimeout(resolve, 100));
          await fetchUserData(session.user.id, session.user);
        } else {
          console.log('ℹ️ No session');
          updateAuthData({ profile: null, brand: null, planType: null });
          clearCache();
        }
        
        setLoading(false);
        setInitialized(true);
        console.log('✅ Auth initialized');
        
      } catch (error) {
        console.error('❌ Init error:', error);
        if (mounted) {
          clearTimeout(timeoutId);
          setLoading(false);
          setInitialized(true);
        }
      }
    };

    initializeAuth();

    // Auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        console.log('🔄 Auth event:', event);
        
        // Don't trigger loading or refetch on TOKEN_REFRESHED or SIGNED_OUT
        if (event === 'TOKEN_REFRESHED') {
          console.log('♻️ Token refreshed (no action needed)');
          updateAuthData({ session, user: session?.user ?? null });
          return;
        }
        
        // Handle SIGNED_OUT gracefully
        if (event === 'SIGNED_OUT') {
          console.log('🚪 Signed out');
          updateAuthData({ 
            session: null,
            user: null,
            profile: null, 
            brand: null,
            planType: null
          });
          clearCache();
          if (isInitialized) {
            setLoading(false);
          }
          return;
        }
        
        const isInitialized = initializedRef.current;

        // Only show loading for significant auth changes
        if (isInitialized && (event === 'SIGNED_IN' || event === 'SIGNED_OUT')) {
          setLoading(true);
        }
        
        updateAuthData({
          session,
          user: session?.user ?? null,
        });
        
        if (session?.user) {
        // Only refetch on SIGNED_IN, not on token refresh
        if (event === 'SIGNED_IN') {
          // Small delay to ensure session is stable
          await new Promise(resolve => setTimeout(resolve, 300));
          
          // Force refresh to ensure fresh data after sign-in
          await fetchUserData(session.user.id, session.user, true);
            
          // Ensure splash screen is hidden after successful sign-in (important for iOS)
          try {
            if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
              const { SplashScreen } = await import('@capacitor/splash-screen');
              setTimeout(async () => {
                await SplashScreen.hide().catch(() => {
                  // Ignore errors - splash might already be hidden
                });
              }, 500);
            }
          } catch (error) {
            // Ignore errors
          }
        }
        } else {
          console.log('🚪 Signed out');
          updateAuthData({ profile: null, brand: null, planType: null });
          clearCache();
        }
        
        if (isInitialized) {
          setLoading(false);
        }
      }
    );

    // Smart visibility change handler - DEBOUNCED
    const handleVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      
      if (document.visibilityState === 'visible') {
        // Clear any existing timeout
        if (visibilityTimeoutRef.current) {
          clearTimeout(visibilityTimeoutRef.current);
        }
        
        // Only fetch if it's been more than 2 seconds since last visible event
        const now = Date.now();
        if (now - lastVisibleTimeRef.current > 2000) {
          console.log('👁️ Tab became visible, checking session...');
          lastVisibleTimeRef.current = now;
          
          // Debounce the fetch to avoid rapid tab switches
          visibilityTimeoutRef.current = setTimeout(() => {
            const currentSession = authDataRef.current.session;
            if (mounted && currentSession) {
              // Silent refresh without loading state
              fetchUserData(currentSession.user.id, currentSession.user, false);
            }
          }, 500);
        }
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    // App state change for mobile
    const registerAppListener = async () => {
      try {
        if (!Capacitor.isNativePlatform()) return;
        appListener = await App.addListener('appStateChange', ({ isActive }) => {
          if (isActive && mounted && authDataRef.current.session) {
            // Debounce app state changes too
            if (visibilityTimeoutRef.current) {
              clearTimeout(visibilityTimeoutRef.current);
            }
            
            visibilityTimeoutRef.current = setTimeout(() => {
              console.log('📱 App became active, checking session...');
              const currentSession = authDataRef.current.session;
              if (currentSession) {
                fetchUserData(currentSession.user.id, currentSession.user, false);
              }
            }, 1000);
          }
        });
      } catch (error) {
        console.warn('Failed to register Capacitor app state listener:', error);
      }
    };

    registerAppListener();

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      if (visibilityTimeoutRef.current) {
        clearTimeout(visibilityTimeoutRef.current);
      }
      subscription.unsubscribe();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      appListener?.remove();
    };
  }, []); // No dependencies to prevent loops

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    return { error };
  };

  const signUpWithInvitation = async (email: string, password: string, fullName: string, brandId: string, role: string = 'member') => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          invitation_brand_id: brandId,
          invitation_role: role,
        },
      },
    });
    return { data, error };
  };

  const signOut = async () => {
    // Clear any stored credentials from localStorage
    try {
      localStorage.removeItem('spensit_remember_me');
    } catch (e) {
      console.error('Failed to clear stored credentials:', e);
    }
    
    const { error } = await supabase.auth.signOut();
    
    if (!error) {
      updateAuthData({
        user: null,
        profile: null,
        brand: null,
        planType: null,
        session: null,
      });
      clearCache();
    }
    
    return { error };
  };

  const createBrand = async (name: string, slug: string, description?: string, currency?: string) => {
    if (!authData.user) {
      return { data: null, error: { message: 'User not authenticated' } };
    }

    if (authData.profile?.brand_id) {
      return { data: null, error: { message: 'User already has a brand' } };
    }

    const { data: brandData, error: brandError } = await supabase
      .from('brands')
      .insert({
        name,
        slug,
        description,
        owner_user_id: authData.user.id,
        default_currency: currency || 'USD',
      })
      .select()
      .single();

    if (brandError) {
      return { data: null, error: brandError };
    }

    const { error: profileError } = await supabase
      .from('profiles')
      .update({ brand_id: brandData.id })
      .eq('id', authData.user.id);

    if (profileError) {
      return { data: null, error: profileError };
    }

    await fetchUserData(authData.user.id, undefined, true);
    return { data: brandData, error: null };
  };

  const updateProfile = async (updates: Partial<Profile>) => {
    if (!authData.user) {
      return { error: { message: 'User not authenticated' } };
    }

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', authData.user.id);

    if (!error) {
      await fetchUserData(authData.user.id, undefined, true);
    }

    return { error };
  };

  const updateSubscription = async (subscriptionType: string, subscriptionActive: boolean, freeTrial: boolean) => {
    if (!authData.user) {
      return { error: { message: 'User not authenticated' } };
    }

    const { error } = await supabase
      .from('profiles')
      .update({
        subscription_type: subscriptionType,
        subscription_active: subscriptionActive,
        free_trial: freeTrial,
      })
      .eq('id', authData.user.id);

    if (!error) {
      await fetchUserData(authData.user.id, undefined, true);
    }

    return { error };
  };

  const refreshUserData = async () => {
    if (authData.user) {
      await fetchUserData(authData.user.id, undefined, true);
    }
  };

  const inviteUserToBrand = async (email: string, role: string = 'member') => {
    if (!authData.user || !authData.profile?.brand_id) {
      return { data: null, error: { message: 'User not authenticated or no brand associated' } };
    }

    if (authData.profile.role !== 'owner' && authData.profile.role !== 'admin') {
      return { data: null, error: { message: 'Only brand owners and admins can invite users' } };
    }

    try {
      const response = await fetch('/api/team/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          brandId: authData.profile.brand_id,
          role,
          inviterName: authData.profile.full_name || authData.user.email,
          brandName: authData.brand?.name
        }),
      });

      const result = await response.json();
      
      if (!response.ok) {
        return { data: null, error: result.error || { message: 'Failed to send invitation' } };
      }

      return { data: result, error: null };
    } catch (error) {
      return { data: null, error: { message: 'Network error while sending invitation' } };
    }
  };

  const getTeamMembers = async () => {
    if (!authData.user || !authData.profile?.brand_id) {
      return { data: null, error: { message: 'User not authenticated or no brand associated' } };
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, full_name, role, avatar_url, created_at')
        .eq('brand_id', authData.profile.brand_id)
        .order('created_at', { ascending: true });

      return { data, error };
    } catch (error) {
      return { data: null, error: { message: 'Failed to fetch team members' } };
    }
  };

  const removeUserFromBrand = async (userId: string) => {
    if (!authData.user || !authData.profile?.brand_id) {
      return { error: { message: 'User not authenticated or no brand associated' } };
    }

    if (authData.profile.role !== 'owner' && authData.profile.role !== 'admin') {
      return { error: { message: 'Only brand owners and admins can remove users' } };
    }

    if (authData.brand?.owner_user_id === userId) {
      return { error: { message: 'Cannot remove the brand owner' } };
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ brand_id: null, role: 'owner' })
        .eq('id', userId)
        .eq('brand_id', authData.profile.brand_id);

      return { error };
    } catch (error) {
      return { error: { message: 'Failed to remove user from brand' } };
    }
  };

  const joinBrand = async (brandId: string, role: string = 'member') => {
    if (!authData.user) {
      return { error: { message: 'User not authenticated' } };
    }

    if (authData.profile?.brand_id) {
      return { error: { message: 'User already belongs to a brand' } };
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ brand_id: brandId, role })
        .eq('id', authData.user.id);

      if (!error) {
        await fetchUserData(authData.user.id, undefined, true);
      }

      return { error };
    } catch (error) {
      return { error: { message: 'Failed to join brand' } };
    }
  };

  const value = {
    ...authData,
    loading,
    initialized,
    isAuthenticated,
    signIn,
    signUp,
    signUpWithInvitation,
    signOut,
    createBrand,
    updateProfile,
    updateSubscription,
    refreshUserData,
    inviteUserToBrand,
    getTeamMembers,
    removeUserFromBrand,
    joinBrand,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Main hook - useAuth for consistency
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within a UnifiedAuthProvider');
  }
  return context;
}

// Utility hooks for convenience
export function useUser() {
  const { user } = useAuth();
  return user;
}

export function useProfile() {
  const { profile } = useAuth();
  return profile;
}

export function useBrand() {
  const { brand } = useAuth();
  return brand;
}

export function useAuthStatus() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthStatus must be used within a UnifiedAuthProvider');
  }
  
  return {
    isAuthenticated: context.isAuthenticated,
    loading: context.loading,
    initialized: context.initialized,
    hasProfile: Boolean(context.profile),
    hasBrand: Boolean(context.brand),
  };
}

export function useAuthData() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthData must be used within a UnifiedAuthProvider');
  }
  
  return {
    user: context.user,
    profile: context.profile,
    brand: context.brand,
    permissions: context.permissions,
  };
}

// Backward compatibility exports
export { useAuth as useEnhancedAuth };
export { useAuth as useOptimizedAuth };
export { useAuth as useSimpleAuth };
