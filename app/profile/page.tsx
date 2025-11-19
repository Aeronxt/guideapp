'use client'

import React, { useState, useEffect, Suspense } from 'react';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useRouter, useSearchParams } from 'next/navigation';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Badge } from '@/app/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useOnboarding } from '@/hooks/use-onboarding';
import { 
  User, 
  Building2, 
  Mail, 
  Calendar, 
  Save, 
  Shield,
  Globe,
  Loader2,
  Edit3,
  CreditCard,
  Settings,
  BarChart3,
  Lock,
  CheckCircle2,
  Clock,
  X,
  HelpCircle,
  FileText,
  Lightbulb,
  Bell,
  Palette,
  Users,
  TestTube,
  Info,
  LogOut,
  Package,
  ShoppingCart,
  TrendingUp,
  Receipt,
  Eye,
  Star,
  ArrowLeft,
  ChevronRight,
  Trash2,
  Languages
} from 'lucide-react';

function ProfilePageContent() {
  const { user, profile, brand, updateProfile, signOut, refreshUserData } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const { updateStep, refresh: refreshOnboarding } = useOnboarding();
  
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showAccountDetails, setShowAccountDetails] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLanguageSelection, setShowLanguageSelection] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBrandLogo, setUploadingBrandLogo] = useState(false);
  const [logoLoading, setLogoLoading] = useState(true);
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
  });
  const [editFormData, setEditFormData] = useState({
    full_name: '',
  });

  useEffect(() => {
    if (profile && user) {
      setFormData({
        full_name: profile.full_name || '',
        email: user.email || '',
      });
      setEditFormData({
        full_name: profile.full_name || '',
      });
    }
  }, [profile, user]);

  // Check URL params to auto-open account details (e.g., from onboarding modal)
  useEffect(() => {
    const openParam = searchParams?.get('open');
    if (openParam === 'account-details' && isMobile && !showAccountDetails) {
      setShowAccountDetails(true);
      // Clean up URL by removing the query parameter
      router.replace('/profile', { scroll: false });
    }
  }, [searchParams, isMobile, showAccountDetails, router]);

  // Reset logo loading when brand changes or logo URL updates
  useEffect(() => {
    if (brand?.logo_url) {
      // Set loading to true when logo URL exists, will be set to false when image loads
      setLogoLoading(true);
    } else {
      // No logo URL, no loading needed
      setLogoLoading(false);
    }
  }, [brand?.logo_url]);

  // Fetch notifications when notifications screen is opened
  useEffect(() => {
    if (showNotifications && user?.id) {
      fetchNotifications();
    }
  }, [showNotifications, user?.id]);

  // Fetch notification count on mobile profile load
  useEffect(() => {
    if (isMobile && user?.id && !showAccountDetails && !showNotifications) {
      const fetchNotificationCount = async () => {
        const { data } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (data) setNotifications(data);
      };
      fetchNotificationCount();
    }
  }, [isMobile, user?.id, showAccountDetails, showNotifications]);

  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    try {
      setLoadingNotifications(true);
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching notifications:', error);
        toast({
          title: "Error",
          description: "Failed to load notifications",
          variant: "destructive",
        });
      } else {
        setNotifications(data || []);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoadingNotifications(false);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) {
        toast({
          title: "Error",
          description: "Failed to delete notification",
          variant: "destructive",
        });
      } else {
        // Remove from local state
        setNotifications(prev => prev.filter(n => n.id !== notificationId));
        toast({
          title: "Success",
          description: "Notification deleted",
        });
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { error } = await updateProfile({
        full_name: formData.full_name.trim(),
      });

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Profile updated successfully",
        });
        setIsEditing(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async () => {
    setSaving(true);
    try {
      const { error } = await updateProfile({
        full_name: editFormData.full_name.trim(),
      });

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Success",
          description: "Profile updated successfully",
        });
        setShowAccountDetails(false);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      full_name: profile?.full_name || '',
      email: user?.email || '',
    });
    setIsEditing(false);
  };

  const handleLogout = async () => {
    try {
      const { error } = await signOut();
      if (error) {
        toast({
          title: "Error",
          description: "Failed to log out",
          variant: "destructive",
        });
      } else {
        router.push('/auth/signin');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out",
        variant: "destructive",
      });
    }
  };

  const handleLanguageChange = async (language: string) => {
    setSavingLanguage(true);
    try {
      const { error } = await updateProfile({
        language: language,
      });

      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: t('common.success'),
          description: t('profile.languageChanged', { language: language === 'english' ? 'English' : 'বাংলা' }),
        });
        setShowLanguageSelection(false);
        // Refresh user data to get updated profile
        await refreshUserData();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update language",
        variant: "destructive",
      });
    } finally {
      setSavingLanguage(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (150KB max)
    const maxSize = 150 * 1024; // 150KB in bytes
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 150KB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setUploadingAvatar(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload to Supabase storage
      const { data, error: uploadError } = await supabase.storage
        .from('brandlogos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('brandlogos')
        .getPublicUrl(filePath);

      if (urlData?.publicUrl) {
        // Update profile with avatar URL
        const { error: updateError } = await updateProfile({
          avatar_url: urlData.publicUrl
        });

        if (updateError) {
          throw updateError;
        }

        toast({
          title: "Success",
          description: "Profile picture updated successfully",
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload profile picture. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingAvatar(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleBrandLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (150KB max)
    const maxSize = 150 * 1024; // 150KB in bytes
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 150KB",
        variant: "destructive",
      });
      return;
    }

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    if (!brand?.id) {
      toast({
        title: "Error",
        description: "Brand not found",
        variant: "destructive",
      });
      return;
    }

    setUploadingBrandLogo(true);

    try {
      // Delete existing logo if it exists
      if (brand.logo_url) {
        try {
          // Extract path from URL - handle both old and new paths
          const urlParts = brand.logo_url.split('/storage/v1/object/public/brandlogos/');
          if (urlParts.length === 2) {
            const oldFilePath = urlParts[1];
            await supabase.storage
              .from('brandlogos')
              .remove([oldFilePath]);
          }
        } catch (error) {
          console.log('Error deleting old logo:', error);
          // Continue with upload even if deletion fails
        }
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `brand-${brand.id}-${Date.now()}.${fileExt}`;
      // Save to brandlogos/avatars folder as requested
      const filePath = `avatars/${fileName}`;

      // Upload to Supabase storage - brandlogos bucket
      const { data, error: uploadError } = await supabase.storage
        .from('brandlogos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('brandlogos')
        .getPublicUrl(filePath);

      if (urlData?.publicUrl) {
        // Update brand with logo URL in database
        const { error: updateError } = await supabase
          .from('brands')
          .update({ logo_url: urlData.publicUrl })
          .eq('id', brand.id);

        if (updateError) {
          throw updateError;
        }

        // Refresh brand data in context
        await refreshUserData();
        
        // Reset logo loading state to show the new image
        setLogoLoading(true);

        // Mark onboarding step 1 as complete
        const stepResult = await updateStep(1, true);
        
        // If step was successfully updated, refresh onboarding data to trigger modal reopening
        if (stepResult?.success) {
          // Give the database a moment to update, then refresh onboarding data
          // This ensures the modal detects the change and reopens
          setTimeout(async () => {
            await refreshOnboarding();
          }, 300);
        }

        toast({
          title: "Success",
          description: "Brand logo updated successfully",
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload brand logo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingBrandLogo(false);
      // Reset input
      e.target.value = '';
    }
  };

  const handleBrandLogoRemove = async () => {
    if (!brand?.id || !brand.logo_url) return;

    try {
      // Delete logo from storage - extract path from URL
      const urlParts = brand.logo_url.split('/storage/v1/object/public/brandlogos/');
      if (urlParts.length === 2) {
        const filePath = urlParts[1];
        
        const { error: deleteError } = await supabase.storage
          .from('brandlogos')
          .remove([filePath]);

        if (deleteError) {
          console.error('Error deleting from storage:', deleteError);
          // Continue to remove from database even if storage deletion fails
        }
      }

      // Update brand to remove logo URL
      const { error: updateError } = await supabase
        .from('brands')
        .update({ logo_url: null })
        .eq('id', brand.id);

      if (updateError) {
        throw updateError;
      }

      // Refresh brand data in context
      await refreshUserData();
      
      // Reset logo loading state
      setLogoLoading(false);

      toast({
        title: "Success",
        description: "Brand logo removed successfully",
      });
    } catch (error) {
      console.error('Remove error:', error);
      toast({
        title: "Remove failed",
        description: "Failed to remove brand logo. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Mobile Revolut-style UI
  if (isMobile) {
    // Language Selection Screen
    if (showLanguageSelection) {
      return (
        <motion.div 
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
          className="min-h-screen bg-gradient-to-br from-purple-50 to-gray-50 font-sans pb-24"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-6 border-b bg-white">
            <button
              onClick={() => setShowLanguageSelection(false)}
              className="w-8 h-8 flex items-center justify-center"
            >
              <ArrowLeft className="w-6 h-6 text-black" />
            </button>
            <h1 className="text-lg font-bold text-black">{t('profile.language')}</h1>
            <div className="w-8"></div>
          </div>

          <div className="px-6 py-6 space-y-4">
            {/* Current Language Display */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('profile.selectLanguage')}</h2>
              <p className="text-sm text-gray-500 mb-6">{t('profile.chooseLanguage')}</p>
              
              <div className="space-y-3">
                {/* English Option */}
                <button
                  onClick={() => handleLanguageChange('english')}
                  disabled={savingLanguage}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                    profile?.language === 'english' 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      profile?.language === 'english' 
                        ? 'border-blue-500 bg-blue-500' 
                        : 'border-gray-300'
                    }`}>
                      {profile?.language === 'english' && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-gray-900">English</p>
                      <p className="text-sm text-gray-500">{t('profile.defaultLanguage')}</p>
                    </div>
                  </div>
                  {savingLanguage && profile?.language === 'english' && (
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                  )}
                </button>

                {/* Bengali Option */}
                <button
                  onClick={() => handleLanguageChange('bengali')}
                  disabled={savingLanguage}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                    profile?.language === 'bengali' 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 bg-white hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center space-x-4">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      profile?.language === 'bengali' 
                        ? 'border-blue-500 bg-blue-500' 
                        : 'border-gray-300'
                    }`}>
                      {profile?.language === 'bengali' && (
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      )}
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-gray-900">বাংলা (Bengali)</p>
                      <p className="text-sm text-gray-500">{t('profile.bengaliLanguage')}</p>
                    </div>
                  </div>
                  {savingLanguage && profile?.language === 'bengali' && (
                    <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
                  )}
                </button>
              </div>
            </div>

            {/* Info Card */}
            <div className="bg-blue-50 rounded-2xl p-6">
              <div className="flex items-start space-x-3">
                <Info className="w-5 h-5 text-blue-600 mt-0.5" />
                <div>
                  <h3 className="font-medium text-blue-900 mb-1">{t('profile.languageSettings')}</h3>
                  <p className="text-sm text-blue-700">
                    {t('profile.languageDescription')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      );
    }

    // Account Details Screen
    if (showAccountDetails) {
      return (
        <motion.div 
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
          className="min-h-screen bg-gradient-to-br from-purple-50 to-gray-50 font-sans pb-24"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-6 border-b bg-white">
            <button
              onClick={() => {
                setShowAccountDetails(false);
                setIsEditing(false);
              }}
              className="w-8 h-8 flex items-center justify-center"
            >
              <ArrowLeft className="w-6 h-6 text-black" />
            </button>
            <h1 className="text-lg font-bold text-black">Account Details</h1>
            <div className="w-8"></div>
          </div>

          <div className="px-6 py-6 space-y-6">
            {/* Brand Logo Section */}
            {brand && (
              <div key={`brand-logo-${brand.logo_url || 'no-logo'}`} className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Brand Logo</h2>
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative group">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                      {brand.logo_url ? (
                        <>
                          {logoLoading && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500">
                              <Loader2 className="w-6 h-6 text-white animate-spin" />
                            </div>
                          )}
                          <img 
                            src={brand.logo_url} 
                            alt="Brand Logo" 
                            className={`w-full h-full object-cover rounded-full ${logoLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-200`}
                            onLoad={() => {
                              setLogoLoading(false);
                            }}
                            onError={(e) => {
                              // Hide image on error and show fallback
                              e.currentTarget.style.display = 'none';
                              setLogoLoading(false);
                            }}
                          />
                          {!logoLoading && (
                            <span className="sr-only">Brand Logo</span>
                          )}
                        </>
                      ) : (
                        <span className="text-white font-bold text-3xl">
                          {brand.name?.charAt(0).toUpperCase() || 'B'}
                        </span>
                      )}
                    </div>
                    
                    {/* Hidden file input */}
                    <input
                      type="file"
                      id="brand-logo-upload"
                      accept="image/*"
                      onChange={handleBrandLogoUpload}
                      className="hidden"
                      disabled={uploadingBrandLogo}
                    />
                    
                    {/* Edit icon on hover */}
                    <label
                      htmlFor="brand-logo-upload"
                      className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      {uploadingBrandLogo ? (
                        <Loader2 className="w-6 h-6 text-white animate-spin" />
                      ) : (
                        <Edit3 className="w-6 h-6 text-white" />
                      )}
                    </label>
                  </div>
                  
                  {/* Remove button */}
                  {brand.logo_url && (
                    <button
                      onClick={handleBrandLogoRemove}
                      className="text-red-600 text-sm font-medium hover:text-red-700"
                    >
                      Remove Logo
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Personal Information */}
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h2>
              <div className="space-y-4">
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">Full Name</Label>
                  {isEditing ? (
                    <Input
                      value={editFormData.full_name}
                      onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })}
                      placeholder="Enter your full name"
                      className="rounded-full"
                    />
                  ) : (
                    <p className="text-base font-medium text-gray-900">{profile?.full_name || 'Not set'}</p>
                  )}
                </div>
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">Email</Label>
                  <p className="text-base font-medium text-gray-600">{user?.email}</p>
                  <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
                </div>
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">Role</Label>
                  <Badge className="bg-purple-100 text-purple-700 border-purple-200 rounded-full">
                    {profile?.role?.toUpperCase() || 'OWNER'}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm text-gray-500 mb-2 block">Member Since</Label>
                  <p className="text-base font-medium text-gray-900">
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { 
                      month: 'long', 
                      day: 'numeric', 
                      year: 'numeric' 
                    }) : 'Unknown'}
                  </p>
                </div>
              </div>
            </div>

            {/* Brand Information */}
            {brand && (
              <div className="bg-white rounded-2xl shadow-sm p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Brand Information</h2>
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm text-gray-500 mb-2 block">Brand Name</Label>
                    <p className="text-base font-medium text-gray-900">{brand.name}</p>
                  </div>
                  {brand.description && (
                    <div>
                      <Label className="text-sm text-gray-500 mb-2 block">Description</Label>
                      <p className="text-base text-gray-700">{brand.description}</p>
                    </div>
                  )}
                  {brand.website_url && (
                    <div>
                      <Label className="text-sm text-gray-500 mb-2 block">Website</Label>
                      <a 
                        href={brand.website_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-base text-blue-600 hover:underline"
                      >
                        {brand.website_url}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {isEditing ? (
              <div className="space-y-3">
                <button
                  onClick={handleEditSave}
                  disabled={saving}
                  className="w-full bg-black text-white py-4 rounded-full font-medium hover:bg-gray-900 disabled:opacity-50 flex items-center justify-center"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </button>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditFormData({ full_name: profile?.full_name || '' });
                  }}
                  disabled={saving}
                  className="w-full border border-gray-300 text-black py-4 rounded-full font-medium hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="w-full bg-black text-white py-4 rounded-full font-medium hover:bg-gray-900"
              >
                Edit Profile
              </button>
            )}
          </div>
        </motion.div>
      );
    }

    // Notifications Screen
    if (showNotifications) {
      const getTimeAgo = (dateString: string | null) => {
        if (!dateString) return 'Recently';
        const date = new Date(dateString);
        const now = new Date();
        const diffInMs = now.getTime() - date.getTime();
        const diffInMins = Math.floor(diffInMs / 60000);
        const diffInHours = Math.floor(diffInMs / 3600000);
        const diffInDays = Math.floor(diffInMs / 86400000);

        if (diffInMins < 1) return 'Just now';
        if (diffInMins < 60) return `${diffInMins} ${diffInMins === 1 ? 'minute' : 'minutes'} ago`;
        if (diffInHours < 24) return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
        if (diffInDays < 7) return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      };

      const getPriorityColor = (priority: boolean | null) => {
        return priority ? 'bg-red-500' : 'bg-blue-500';
      };

  return (
        <motion.div 
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'tween', duration: 0.3, ease: 'easeInOut' }}
          className="min-h-screen bg-gradient-to-br from-purple-50 to-gray-50 font-sans pb-24"
        >
        {/* Header */}
          <div className="flex items-center justify-between px-6 py-6 border-b bg-white">
            <button
              onClick={() => setShowNotifications(false)}
              className="w-8 h-8 flex items-center justify-center"
            >
              <ArrowLeft className="w-6 h-6 text-black" />
            </button>
            <h1 className="text-lg font-bold text-black">Notifications</h1>
            <div className="w-8"></div>
          </div>

          <div className="px-6 py-6 space-y-4">
            {loadingNotifications ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
              </div>
            ) : notifications.length > 0 ? (
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden divide-y divide-gray-100">
                {notifications.map((notification, index) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="p-4"
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`w-2 h-2 ${getPriorityColor(notification.priority)} rounded-full mt-2 flex-shrink-0`}></div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 mb-2 break-words">{notification.notification_text}</p>
                        <p className="text-xs text-gray-400">{getTimeAgo(notification.created_at)}</p>
                      </div>
                      <button
                        onClick={() => deleteNotification(notification.id)}
                        className="flex-shrink-0 w-6 h-6 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Bell className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No notifications</h3>
                <p className="text-gray-500">You're all caught up!</p>
              </div>
            )}
          </div>
        </motion.div>
      );
    }

    // Main Profile Screen
    return (
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="min-h-screen bg-gradient-to-br from-purple-50 to-gray-50 font-sans pb-24"
      >
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-6 py-6">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 flex items-center justify-center"
          >
            <X className="w-6 h-6 text-black" />
          </button>
            <h1 className="text-lg font-bold text-black">
            {profile?.full_name || user?.email?.split('@')[0] || t('profile.title')}
          </h1>
          <div className="w-8"></div>
        </div>

        <div className="px-6 space-y-4">
          {/* First Card - Account & Help */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="space-y-0">
              <button
                onClick={() => window.location.href = 'https://spensit.com/contactus'}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <HelpCircle className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.helpSupport')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => setShowAccountDetails(true)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <User className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.accountDetails')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/invoicing')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <FileText className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('navigation.invoicing')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/reports')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Lightbulb className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.businessAnalytics')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={async () => {
                  setShowNotifications(true);
                  // Fetch notifications in the background
                  if (user?.id) {
                    const { data } = await supabase
                      .from('notifications')
                      .select('*')
                      .eq('user_id', user.id)
                      .order('created_at', { ascending: false });
                    if (data) setNotifications(data);
                  }
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Bell className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.notifications')}</span>
                </div>
                <div className="flex items-center space-x-2">
                  {notifications.length > 0 && (
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">{notifications.length}</span>
                    </div>
                  )}
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              </button>
            </div>
          </div>

          {/* Second Card - Settings & Preferences */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="space-y-0">
              <button
                onClick={() => router.push('/settings')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Settings className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('navigation.settings')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => window.open('https://my.spensit.com/manageaccount', '_system')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <User className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.manageAccount')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/theme')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Palette className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.appearance')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => setShowLanguageSelection(true)}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Languages className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.language')}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500 capitalize">
                    {profile?.language === 'bengali' ? 'বাংলা' : 'English'}
                  </span>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
              </button>
              
              <button
                onClick={() => router.push('/team')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Users className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.teamManagement')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/features')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <TestTube className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.newFeatures')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
            </div>
          </div>

          {/* Third Card - Business */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="space-y-0">
              <button
                onClick={() => router.push('/items')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Package className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.manageProducts')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/orders')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <ShoppingCart className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.orderManagement')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={() => router.push('/reports')}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <TrendingUp className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.businessAnalytics')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
            </div>
          </div>

          {/* Fourth Card - About & Logout */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="space-y-0">
              <button
                onClick={() => window.location.href = 'https://spensit.com/aboutus'}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <Info className="w-5 h-5 text-black" />
                  <span className="text-black font-medium">{t('profile.aboutUs')}</span>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-400" />
              </button>
              
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div className="flex items-center space-x-4">
                  <LogOut className="w-5 h-5 text-red-600" />
                  <span className="text-red-600 font-medium">{t('profile.logOut')}</span>
                </div>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // Desktop Layout (unchanged)
  return (
    <AdminLayout>
      <div className="p-4 sm:p-6 lg:p-8 min-h-screen font-sans bg-gray-50">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="mb-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Profile Settings</h1>
                <p className="text-sm text-gray-500 mt-1">Manage your account information and preferences</p>
              </div>
              <div className="mt-4 sm:mt-0">
                <Badge className="bg-green-100 text-green-700 border-green-200 px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
            Verified Account
          </Badge>
        </div>
            </div>
          </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content - Left Side */}
          <div className="lg:col-span-2 space-y-6">
              {/* Profile Information Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b flex justify-between items-center">
                  <div className="flex items-center space-x-3">
                    <User className="w-5 h-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-800">Personal Information</h2>
                  </div>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center px-4 py-2 bg-blue-50 text-blue-600 rounded-full hover:bg-blue-100 transition-colors text-sm font-medium"
                    >
                      <Edit3 className="w-4 h-4 mr-2" />
                      Edit
                    </button>
                  )}
                </div>
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                      <Label htmlFor="full_name" className="text-sm font-medium text-gray-700 mb-2 block">
                        Full Name
                      </Label>
                    {isEditing ? (
                      <Input
                        id="full_name"
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        placeholder="Enter your full name"
                          className="rounded-full"
                      />
                    ) : (
                        <div className="p-3 bg-gray-50 rounded-full text-gray-900">
                        {profile?.full_name || 'Not set'}
                      </div>
                    )}
                  </div>
                  
                  <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Email Address
                      </Label>
                      <div className="p-3 bg-gray-50 rounded-full text-gray-600 flex items-center justify-between">
                        <span className="flex items-center">
                          <Mail className="w-4 h-4 mr-2 text-gray-400" />
                      {user?.email}
                        </span>
                      </div>
                  </div>
                </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Account Role
                      </Label>
                      <div className="p-3 bg-gray-50 rounded-full">
                        <Badge className="bg-purple-100 text-purple-700 border-purple-200 rounded-full">
                          <Shield className="w-3 h-3 mr-1" />
                          {profile?.role?.toUpperCase() || 'OWNER'}
                    </Badge>
                  </div>
                </div>

                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Member Since
                      </Label>
                      <div className="p-3 bg-gray-50 rounded-full flex items-center text-gray-600">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric', 
                          year: 'numeric' 
                        }) : 'Unknown'}
                      </div>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex space-x-3 pt-4 border-t">
                      <Button 
                        onClick={handleSave} 
                        disabled={saving}
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-full"
                      >
                        {saving ? (
                          <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                          <Save className="w-4 h-4 mr-2" />
                            Save Changes
                          </>
                        )}
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={handleCancel} 
                        disabled={saving}
                        className="rounded-full"
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Brand Information Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b">
                  <div className="flex items-center space-x-3">
                    <Building2 className="w-5 h-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-800">Brand Information</h2>
                  </div>
                </div>
                <div className="p-6 space-y-6">
                  <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Brand Name
                      </Label>
                      <div className="p-3 bg-gray-50 rounded-full text-gray-900 font-medium">
                      {brand?.name || 'No brand set'}
                    </div>
                  </div>

                {brand?.description && (
                  <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Brand Description
                      </Label>
                      <div className="p-4 bg-gray-50 rounded-2xl text-gray-700">
                      {brand.description}
                    </div>
                  </div>
                )}

                {brand?.website_url && (
                  <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">
                        Website
                      </Label>
                      <div className="p-3 bg-gray-50 rounded-full flex items-center">
                        <Globe className="w-4 h-4 mr-2 text-gray-400" />
                      <a 
                        href={brand.website_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {brand.website_url}
                      </a>
                    </div>
                  </div>
                )}

                  <div className="pt-4 border-t">
                    <Button 
                      variant="outline" 
                      onClick={() => router.push('/settings')}
                      className="rounded-full"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                    Manage Brand Settings
                  </Button>
                  </div>
                </div>
              </div>

              {/* Security Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b">
                  <div className="flex items-center space-x-3">
                    <Lock className="w-5 h-5 text-gray-600" />
                    <h2 className="text-lg font-semibold text-gray-800">Security</h2>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center space-x-3">
                      <CheckCircle2 className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="font-medium text-gray-900">Email Verified</p>
                        <p className="text-sm text-gray-500">Your email has been verified</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                    <div className="flex items-center space-x-3">
                      <Lock className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="font-medium text-gray-900">Password</p>
                        <p className="text-sm text-gray-500">Last updated {profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString() : 'Never'}</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-blue-600 hover:bg-blue-50 rounded-full"
                    >
                      Change
                    </Button>
                  </div>
                </div>
              </div>
          </div>

            {/* Sidebar - Right Side */}
          <div className="space-y-6">
              {/* Profile Avatar Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6">
                  <div className="flex flex-col items-center text-center space-y-4">
                    <div className="relative group">
                      <div className="w-24 h-24 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                        {profile?.avatar_url ? (
                          <img 
                            src={profile.avatar_url} 
                            alt="Profile" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-white font-bold text-3xl">
                            {brand?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-0 right-0 w-6 h-6 bg-green-500 rounded-full border-4 border-white"></div>
                      
                      {/* Hidden file input */}
                      <input
                        type="file"
                        id="avatar-upload"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                        disabled={uploadingAvatar}
                      />
                      
                      {/* Pen icon on hover */}
                      <label
                        htmlFor="avatar-upload"
                        className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        {uploadingAvatar ? (
                          <Loader2 className="w-6 h-6 text-white animate-spin" />
                        ) : (
                          <Edit3 className="w-6 h-6 text-white" />
                        )}
                      </label>
                    </div>
                
                    <div>
                      <h3 className="font-bold text-xl text-gray-900">
                        {profile?.full_name || 'User'}
                      </h3>
                      <p className="text-gray-500 text-sm mt-1">{user?.email}</p>
                      <Badge className="mt-3 bg-blue-100 text-blue-700 border-blue-200 rounded-full px-3 py-1">
                        {brand?.name || 'No Brand'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Account Stats Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b">
                  <h3 className="font-semibold text-gray-800">Account Overview</h3>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="text-xs text-gray-500">Member Since</p>
                        <p className="text-sm font-medium text-gray-900">
                          {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { 
                            month: 'short', 
                            year: 'numeric' 
                          }) : 'Unknown'}
                        </p>
                      </div>
                    </div>
                </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Clock className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="text-xs text-gray-500">Last Updated</p>
                        <p className="text-sm font-medium text-gray-900">
                          {profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          }) : 'Never'}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Shield className="w-5 h-5 text-gray-600" />
                      <div>
                        <p className="text-xs text-gray-500">Role</p>
                        <p className="text-sm font-medium text-gray-900">
                          {profile?.role?.charAt(0).toUpperCase()}{profile?.role?.slice(1) || 'Owner'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b">
                  <h3 className="font-semibold text-gray-800">Quick Actions</h3>
                </div>
                <div className="p-6 space-y-3">
                  <button
                  onClick={() => router.push('/settings')}
                    className="w-full flex items-center justify-between p-3 rounded-full bg-gray-50 hover:bg-gray-100 transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <Settings className="w-5 h-5 text-gray-600 group-hover:text-gray-900 transition-colors" />
                      <span className="font-medium text-gray-700">Brand Settings</span>
                    </div>
                  </button>


                  <button
                    onClick={() => router.push('/reports')}
                    className="w-full flex items-center justify-between p-3 rounded-full bg-gray-50 hover:bg-gray-100 transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <BarChart3 className="w-5 h-5 text-gray-600 group-hover:text-gray-900 transition-colors" />
                      <span className="font-medium text-gray-700">View Reports</span>
                    </div>
                  </button>

                  <button
                  onClick={() => router.push('/dashboard')}
                    className="w-full flex items-center justify-between p-3 rounded-full bg-gray-50 hover:bg-gray-100 transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <BarChart3 className="w-5 h-5 text-gray-600 group-hover:text-gray-900 transition-colors" />
                      <span className="font-medium text-gray-700">Dashboard</span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProfilePageContent />
    </Suspense>
  );
}
