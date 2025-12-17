'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Settings, 
  CreditCard, 
  Users, 
  MessageSquare, 
  Code, 
  ChevronRight,
  Loader2 
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useCurrency, CURRENCY_OPTIONS, Currency } from '@/contexts/CurrencyContext';
import { SSLCommerceModal } from '@/app/components/ssl-commerce/SSLCommerceModal';
import { BkashModal } from '@/app/components/payment-methods/BkashModal';
import { NagadModal } from '@/app/components/payment-methods/NagadModal';
import { PathaoPayModal } from '@/app/components/payment-methods/PathaoPayModal';
import { BankTransferModal } from '@/app/components/payment-methods/BankTransferModal';
import { PayidModal } from '@/app/components/payment-methods/PayidModal';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useOnboarding } from '@/hooks/use-onboarding';
import { Switch } from '@/app/components/ui/switch';
import { BiometricAuthService } from '@/lib/services/biometric-auth-service';
import { Capacitor } from '@capacitor/core';
import { PathaoShippingModal } from '@/app/components/pathao-shipping/PathaoShippingModal';
import { SteadfastModal } from '@/app/components/steadfast/SteadfastModal';
import { useIsMobile } from '@/hooks/use-mobile';
import { MobileToolsView } from '@/app/components/settings/MobileToolsView';
import { MobileGeneralSettings } from '@/app/components/settings/MobileGeneralSettings';
import { ThemeSelector } from '@/app/components/settings/ThemeSelector';
import { AnimatePresence } from 'framer-motion';
import { useBottomNav } from '@/contexts/BottomNavContext';

interface Tagline {
  id: string;
  tagline: string | null;
}

export default function SettingsClient() {
  const { toast } = useToast();
  const { updateStep } = useOnboarding();
  const { currency, setCurrency } = useCurrency();
  const { profile } = useAuth();
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const { setHideBottomNav } = useBottomNav();
  const [tagline1, setTagline1] = useState<Tagline[]>([]);
  const [tagline2, setTagline2] = useState<Tagline[]>([]);
  const [loading, setLoading] = useState(false);
  const [sslCommerceStatus, setSslCommerceStatus] = useState(false);
  const [showSSLCommerceModal, setShowSSLCommerceModal] = useState(false);
  const [showBkashModal, setShowBkashModal] = useState(false);
  const [bkashStatus, setBkashStatus] = useState(false);
  const [bkashNumber, setBkashNumber] = useState<string | null>(null);
  const [showNagadModal, setShowNagadModal] = useState(false);
  const [nagadStatus, setNagadStatus] = useState(false);
  const [nagadNumber, setNagadNumber] = useState<string | null>(null);
  const [showPathaoPayModal, setShowPathaoPayModal] = useState(false);
  const [pathaoPayStatus, setPathaoPayStatus] = useState(false);
  const [pathaoPayNumber, setPathaoPayNumber] = useState<string | null>(null);
  const [cashStatus, setCashStatus] = useState(false);
  const [pathaoShippingStatus, setPathaoShippingStatus] = useState(false);
  const [showPathaoShippingModal, setShowPathaoShippingModal] = useState(false);
  const [steadfastApiStatus, setSteadfastApiStatus] = useState(false);
  const [showSteadfastModal, setShowSteadfastModal] = useState(false);
  const [bankTransferStatus, setBankTransferStatus] = useState(false);
  const [showBankTransferModal, setShowBankTransferModal] = useState(false);
  const [bankTransferDetails, setBankTransferDetails] = useState<any>(null);
  const [payidStatus, setPayidStatus] = useState(false);
  const [showPayidModal, setShowPayidModal] = useState(false);
  const [payidDetails, setPayidDetails] = useState<any>(null);
  const [showMobileGeneralSettings, setShowMobileGeneralSettings] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  // Fetch taglines on component mount
  useEffect(() => {
    fetchTaglines();
  }, []);

  useEffect(() => {
    const initBio = async () => {
      const isNativeIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
      if (!isNativeIOS) return;
      const { available } = await BiometricAuthService.isAvailable();
      setBiometricAvailable(available);
      const enabled = await BiometricAuthService.isEnabled();
      setBiometricEnabled(enabled);
    };
    initBio();
  }, []);

  // Fetch SSL Commerce status when profile is loaded
  useEffect(() => {
    if (profile?.brand_id) {
      fetchSSLCommerceStatus();
      fetchBkashStatus();
      fetchNagadStatus();
      fetchPathaoPayStatus();
      fetchCashStatus();
      fetchPathaoShippingStatus();
      fetchSteadfastApiStatus();
      fetchBankTransferStatus();
      fetchPayidStatus();
    }
  }, [profile?.brand_id]);

  // Hide bottom nav when modals are open
  useEffect(() => {
    if (showBkashModal || showNagadModal || showPathaoPayModal || showBankTransferModal || showPayidModal || showPathaoShippingModal || showSteadfastModal || showMobileGeneralSettings || showSSLCommerceModal) {
      setHideBottomNav(true);
    } else {
      setHideBottomNav(false);
    }
  }, [showBkashModal, showNagadModal, showPathaoPayModal, showBankTransferModal, showPayidModal, showPathaoShippingModal, showSteadfastModal, showMobileGeneralSettings, showSSLCommerceModal, setHideBottomNav]);

  const fetchSSLCommerceStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('ssl_commerce')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching SSL Commerce status:', error);
        return;
      }

      setSslCommerceStatus(paymentMethods?.ssl_commerce || false);
    } catch (error) {
      console.error('Error fetching SSL Commerce status:', error);
    }
  };

  const fetchBkashStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('bkash, bkashsendmoneyno')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Bkash status:', error);
        return;
      }

      setBkashStatus(paymentMethods?.bkash || false);
      setBkashNumber(paymentMethods?.bkashsendmoneyno || null);
    } catch (error) {
      console.error('Error fetching Bkash status:', error);
    }
  };

  const fetchNagadStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('nagad, nagadsendmoneyno')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Nagad status:', error);
        return;
      }

      setNagadStatus(paymentMethods?.nagad || false);
      setNagadNumber(paymentMethods?.nagadsendmoneyno || null);
    } catch (error) {
      console.error('Error fetching Nagad status:', error);
    }
  };

  const fetchPathaoPayStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('pathaopay, pathaopaysendmoneyno')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching PathaoPay status:', error);
        return;
      }

      setPathaoPayStatus(paymentMethods?.pathaopay || false);
      setPathaoPayNumber(paymentMethods?.pathaopaysendmoneyno || null);
    } catch (error) {
      console.error('Error fetching PathaoPay status:', error);
    }
  };

  const fetchCashStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('cash')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Cash status:', error);
        return;
      }

      setCashStatus(paymentMethods?.cash || false);
    } catch (error) {
      console.error('Error fetching Cash status:', error);
    }
  };

  const fetchBankTransferStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('bank_transfer, bank_details')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Bank Transfer status:', error);
        return;
      }

      setBankTransferStatus(paymentMethods?.bank_transfer || false);
      setBankTransferDetails(paymentMethods?.bank_details || null);
    } catch (error) {
      console.error('Error fetching Bank Transfer status:', error);
    }
  };

  const fetchPayidStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      // Use type assertion since payment_methods table is not in the generated types
      const { data: paymentMethods, error } = await (supabase as any)
        .from('payment_methods')
        .select('payid, payiddetails')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching PayID status:', error);
        return;
      }

      setPayidStatus(paymentMethods?.payid || false);
      setPayidDetails(paymentMethods?.payiddetails || null);
    } catch (error) {
      console.error('Error fetching PayID status:', error);
    }
  };

  const fetchPathaoShippingStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      const { data: shippingData, error } = await (supabase as any)
        .from('shipping')
        .select('pathao_courier')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Pathao Shipping status:', error);
        return;
      }

      setPathaoShippingStatus(shippingData?.pathao_courier || false);
    } catch (error) {
      console.error('Error fetching Pathao Shipping status:', error);
    }
  };

  const fetchSteadfastApiStatus = async () => {
    if (!profile?.brand_id) return;
    
    try {
      const { data: shippingData, error } = await (supabase as any)
        .from('shipping')
        .select('steadfastapi')
        .eq('brand_id', profile.brand_id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching Steadfast Courier status:', error);
        return;
      }

      setSteadfastApiStatus(shippingData?.steadfastapi || false);
    } catch (error) {
      console.error('Error fetching Steadfast Courier status:', error);
    }
  };

  const handlePaymentMethodToggle = async (method: string, currentStatus: boolean) => {
    if (!profile?.brand_id) return;
    
    try {
      // Get existing payment methods record
      const { data: existing, error: fetchError } = await (supabase as any)
        .from('payment_methods')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      // Prepare update data
      const updateData: any = {
        [method]: !currentStatus
      };

      // Clear related phone numbers when disabling mobile payment methods
      if (!currentStatus === false) {
        if (method === 'bkash') {
          updateData.bkashsendmoneyno = null;
        } else if (method === 'nagad') {
          updateData.nagadsendmoneyno = null;
        } else if (method === 'pathaopay') {
          updateData.pathaopaysendmoneyno = null;
        } else if (method === 'bank_transfer') {
          updateData.bank_details = null;
        } else if (method === 'payid') {
          updateData.payiddetails = null;
        }
      }

      let result;
      if (existing) {
        // Update existing record
        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .update(updateData)
          .eq('brand_id', profile.brand_id)
          .select()
          .single();
        
        if (error) throw error;
        result = data;
      } else {
        // Create new record
        const { data, error } = await (supabase as any)
          .from('payment_methods')
          .insert({
            brand_id: profile.brand_id,
            ...updateData
          })
          .select()
          .single();
        
        if (error) throw error;
        result = data;
      }

      // Refresh all statuses
      fetchCashStatus();
      fetchBkashStatus();
      fetchNagadStatus();
      fetchPathaoPayStatus();
      fetchSSLCommerceStatus();
      fetchPathaoShippingStatus();
      fetchSteadfastApiStatus();
      fetchBankTransferStatus();
      fetchPayidStatus();

      // Mark onboarding step 2 as complete when a payment method is enabled
      if (!currentStatus && result) {
        // Check if any payment method is now enabled
        const hasAnyPaymentMethod = 
          result.cash ||
          result.bkash ||
          result.nagad ||
          result.pathaopay ||
          result.ssl_commerce ||
          result.bank_transfer ||
          result.payid ||
          result.stripe ||
          result.paypal;

        if (hasAnyPaymentMethod) {
          await updateStep(2, true);
        }
      }

      toast({
        title: "Success",
        description: `${method.charAt(0).toUpperCase() + method.slice(1)} has been ${!currentStatus ? 'enabled' : 'disabled'} successfully!`,
        variant: "default"
      });

    } catch (error) {
      console.error('Error toggling payment method:', error);
      toast({
        title: "Error",
        description: "Failed to update payment method. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handleShippingMethodToggle = async (method: string, currentStatus: boolean) => {
    if (!profile?.brand_id) return;
    
    try {
      // Get existing shipping record
      const { data: existing, error: fetchError } = await (supabase as any)
        .from('shipping')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .single();

      // Prepare update data
      const updateData: any = {
        [method]: !currentStatus
      };

      let result;
      if (existing) {
        // Update existing record
        const { data, error } = await (supabase as any)
          .from('shipping')
          .update(updateData)
          .eq('brand_id', profile.brand_id)
          .select()
          .single();
        
        if (error) throw error;
        result = data;
      } else {
        // Create new record
        const { data, error } = await (supabase as any)
          .from('shipping')
          .insert({
            brand_id: profile.brand_id,
            ...updateData
          })
          .select()
          .single();
        
        if (error) throw error;
        result = data;
      }

      // Refresh all statuses
      fetchPathaoShippingStatus();
      fetchSteadfastApiStatus();

      toast({
        title: "Success",
        description: `${method.replace('_', ' ').charAt(0).toUpperCase() + method.replace('_', ' ').slice(1)} has been ${!currentStatus ? 'enabled' : 'disabled'} successfully!`,
        variant: "default"
      });

    } catch (error) {
      console.error('Error toggling shipping method:', error);
      toast({
        title: "Error",
        description: "Failed to update shipping method. Please try again.",
        variant: "destructive"
      });
    }
  };

  const fetchTaglines = async () => {
    try {
      setLoading(true);
      // Fetch tagline1 (table not defined in types)
      const { data: data1, error: error1 } = await supabase
        .from('tagline1' as any)
        .select('*')
        .order('id', { ascending: true });

      if (error1) throw error1;
      setTagline1((data1 || []) as unknown as Tagline[]);

      // Fetch tagline2
      const { data: data2, error: error2 } = await supabase
        .from('tagline2' as any)
        .select('*')
        .order('id', { ascending: true });

      if (error2) throw error2;
      setTagline2((data2 || []) as unknown as Tagline[]);
    } catch (error) {
      console.error('Error fetching taglines:', error);
      toast({
        title: "Error",
        description: "Failed to fetch taglines",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTagline = async (table: 'tagline1' | 'tagline2', id: string, newTagline: string) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from(table as any)
        .update({ tagline: newTagline.trim() })
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Tagline updated successfully"
      });
      
      // Refresh taglines
      await fetchTaglines();
    } catch (error) {
      console.error('Error updating tagline:', error);
      toast({
        title: "Error",
        description: "Failed to update tagline",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddTagline = async (table: 'tagline1' | 'tagline2', tagline: string) => {
    if (!tagline.trim()) {
      toast({
        title: "Error",
        description: "Please enter a tagline",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);
      const { error } = await supabase
        .from(table as any)
        .insert([{ tagline: tagline.trim() }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Tagline added successfully"
      });
      
      // Refresh taglines
      await fetchTaglines();
    } catch (error) {
      console.error('Error adding tagline:', error);
      toast({
        title: "Error",
        description: "Failed to add tagline",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTagline = async (table: 'tagline1' | 'tagline2', id: string) => {
    try {
      setLoading(true);
      const { error } = await supabase
        .from(table as any)
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Tagline deleted successfully"
      });
      
      // Refresh taglines
      await fetchTaglines();
    } catch (error) {
      console.error('Error deleting tagline:', error);
      toast({
        title: "Error",
        description: "Failed to delete tagline",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const TaglineSection = ({ title, description, table, taglines }: { 
    title: string; 
    description: string; 
    table: 'tagline1' | 'tagline2';
    taglines: Tagline[];
  }) => (
    <Card className="rounded-xl">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Add new tagline */}
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <Label htmlFor={`new-${table}`}>New Tagline</Label>
            <div className="flex gap-2">
              <Input
                id={`new-${table}`}
                placeholder="Enter new tagline..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleAddTagline(table, (e.target as HTMLInputElement).value);
                    (e.target as HTMLInputElement).value = '';
                  }
                }}
              />
              <Button
                onClick={(e) => {
                  const input = document.getElementById(`new-${table}`) as HTMLInputElement;
                  handleAddTagline(table, input.value);
                  input.value = '';
                }}
                disabled={loading}
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
          </div>
        </div>

        {/* Existing taglines */}
        <div className="space-y-4">
          {taglines.map((item) => (
            <div key={item.id} className="flex gap-2">
              <Input
                defaultValue={item.tagline || ''}
                onBlur={(e) => {
                  if (e.target.value !== (item.tagline || '')) {
                    handleUpdateTagline(table, item.id, e.target.value);
                  }
                }}
              />
              <Button
                variant="destructive"
                onClick={() => handleDeleteTagline(table, item.id)}
                disabled={loading}
              >
                Delete
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const SettingCard = ({ 
    icon: Icon, 
    title, 
    description, 
    onClick,
    className
  }: {
    icon: React.ElementType;
    title: string;
    description: string;
    onClick?: () => void;
    className?: string;
  }) => (
    <Card className={`cursor-pointer hover:bg-gray-50 transition-colors rounded-xl ${className || ''}`} onClick={onClick}>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="p-2 bg-gray-100 rounded-lg">
          <Icon className="h-5 w-5 text-gray-600" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{title}</h3>
          <p className="text-sm text-gray-500">{description}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-gray-400" />
      </CardContent>
    </Card>
  );

  const IntegrationCard = ({
    icon,
    name,
    description,
    isConnected = false,
    onConnect,
    className
  }: {
    icon: string;
    name: string;
    description: string;
    isConnected?: boolean;
    onConnect?: () => void;
    className?: string;
  }) => (
    <Card className={`rounded-xl ${className || ''}`}>
      <CardContent className="p-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-12 h-12 flex items-center justify-center">
            <img src={icon} alt={name} className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold text-gray-900">{name}</h3>
            <p className="text-sm text-gray-500">{description}</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            {isConnected && (
              <Badge variant="secondary" className="bg-green-100 text-green-800 border-green-200">
                ✓ Connected
              </Badge>
            )}
            <Button 
              variant={isConnected ? "destructive" : "default"} 
              size="sm"
              onClick={onConnect}
              className="w-20 rounded-full"
            >
              {isConnected ? <span className="text-xs">Disconnect</span> : "Connect"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Handler for currency change
  const handleCurrencyChange = async (value: Currency) => {
    try {
      setCurrency(value);
      
      // Get brand ID from user's profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('brand_id')
        .single();

      if (profile?.brand_id) {
        // Update brand's default currency
        const { error } = await supabase
          .from('brands')
          .update({ default_currency: value })
          .eq('id', profile.brand_id);

        if (error) {
          throw error;
        }
      }

      toast({
        title: "Currency Updated",
        description: `Currency changed to ${CURRENCY_OPTIONS.find(opt => opt.value === value)?.label}`,
      });
    } catch (error: any) {
      console.error('Error updating currency:', error);
      toast({
        title: "Error",
        description: `Failed to update currency: ${error.message}`,
        variant: "destructive"
      });
    }
  };

  // Create integrations array for mobile view
  const integrations = [
    {
      icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//dollars.png",
      name: "Cash",
      description: "Accept cash payments for in-person transactions",
      isConnected: cashStatus,
      onConnect: () => handlePaymentMethodToggle('cash', cashStatus)
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//BKash_Logo_icon-700x662%20(1).png",
      name: "Bkash",
      description: bkashStatus && bkashNumber ? `Send Money: ${bkashNumber}` : "Mobile payment solution for Bangladesh",
      isConnected: bkashStatus,
      onConnect: () => bkashStatus ? handlePaymentMethodToggle('bkash', bkashStatus) : setShowBkashModal(true)
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//nagad.png",
      name: "Nagad",
      description: nagadStatus && nagadNumber ? `Send Money: ${nagadNumber}` : "Mobile payment solution for Bangladesh",
      isConnected: nagadStatus,
      onConnect: () => nagadStatus ? handlePaymentMethodToggle('nagad', nagadStatus) : setShowNagadModal(true)
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//pathaopay.png",
      name: "PathaoPay",
      description: pathaoPayStatus && pathaoPayNumber ? `Send Money: ${pathaoPayNumber}` : "Mobile payment solution for Bangladesh",
      isConnected: pathaoPayStatus,
      onConnect: () => pathaoPayStatus ? handlePaymentMethodToggle('pathaopay', pathaoPayStatus) : setShowPathaoPayModal(true)
    },
    // SSL Commerce temporarily hidden - will be added later
    // {
    //   icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//images.jfif",
    //   name: "SSL Commerce",
    //   description: "Secure payment gateway for Bangladesh",
    //   isConnected: sslCommerceStatus,
    //   onConnect: () => sslCommerceStatus ? handlePaymentMethodToggle('ssl_commerce', sslCommerceStatus) : setShowSSLCommerceModal(true)
    // },
    {
      icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//symbols.png",
      name: "Bank Transfer",
      description: bankTransferStatus && bankTransferDetails ? `Bank Account: ${bankTransferDetails.accountName || 'Configured'}` : "Accept direct bank transfers from customers",
      isConnected: bankTransferStatus,
      onConnect: () => bankTransferStatus ? handlePaymentMethodToggle('bank_transfer', bankTransferStatus) : setShowBankTransferModal(true)
    },
    {
      icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//pay-id-logo-png_seeklogo-450734.png",
      name: "PayID",
      description: payidStatus && payidDetails ? `PayID: ${payidDetails.value || 'Configured'}` : "Instant payments using phone or email (Australia only)",
      isConnected: payidStatus,
      onConnect: () => payidStatus ? handlePaymentMethodToggle('payid', payidStatus) : setShowPayidModal(true)
    },
    {
      icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png",
      name: "Pathao Courier",
      description: "Delivery service integration for shipping",
      isConnected: pathaoShippingStatus,
      onConnect: () => pathaoShippingStatus ? handleShippingMethodToggle('pathao_courier', pathaoShippingStatus) : setShowPathaoShippingModal(true)
    },
    {
      icon: "https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png",
      name: "Steadfast Courier",
      description: "Advanced Steadfast integration with balance tracking and automated shipping",
      isConnected: steadfastApiStatus,
      onConnect: () => steadfastApiStatus ? handleShippingMethodToggle('steadfastapi', steadfastApiStatus) : setShowSteadfastModal(true)
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Stripe-Emblem.png",
      name: "Stripe",
      description: "Secure online payments",
      isConnected: false,
      onConnect: () => toast({ title: "Stripe integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//shopify-logo-svg-vector.svg",
      name: "Shopify",
      description: "E-commerce platform integration",
      isConnected: false,
      onConnect: () => toast({ title: "Shopify integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Paypal_2014_logo%20(1).png",
      name: "Paypal",
      description: "Online payment processing",
      isConnected: false,
      onConnect: () => toast({ title: "Paypal integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Instagram_icon.png",
      name: "Instagram",
      description: "View Analytics data inside Sales Hub",
      isConnected: false,
      onConnect: () => toast({ title: "Instagram integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Facebook_Logo_2023.png",
      name: "Facebook",
      description: "View Analytics data inside Sales Hub",
      isConnected: false,
      onConnect: () => toast({ title: "Facebook integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    },
    {
      icon: "https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Google__G__logo.svg.webp",
      name: "Google",
      description: "View Analytics data inside Sales Hub",
      isConnected: false,
      onConnect: () => toast({ title: "Google integration coming soon!" }),
      className: "opacity-50 grayscale cursor-not-allowed"
    }
  ];

  // Mobile View
  if (isMobile) {
    return (
      <>
        <MobileToolsView
          onGeneralSettings={() => setShowMobileGeneralSettings(true)}
          integrations={integrations}
          currency={currency}
        />
        
        <AnimatePresence>
          {showMobileGeneralSettings && (
            <MobileGeneralSettings
              isOpen={showMobileGeneralSettings}
              onClose={() => setShowMobileGeneralSettings(false)}
              currency={currency}
              onCurrencyChange={handleCurrencyChange}
            />
          )}
        </AnimatePresence>

        {/* All existing modals remain the same */}
        <SSLCommerceModal
          isOpen={showSSLCommerceModal}
          onClose={() => setShowSSLCommerceModal(false)}
          currentStatus={sslCommerceStatus}
          onStatusChange={(enabled) => {
            setSslCommerceStatus(enabled);
            fetchSSLCommerceStatus();
          }}
        />

        {showBkashModal && (
          <BkashModal
            slideUp={true}
            onClose={() => setShowBkashModal(false)}
            onSuccess={() => {
              setShowBkashModal(false);
              fetchBkashStatus();
            }}
          />
        )}

        {showNagadModal && (
          <NagadModal
            slideUp={true}
            onClose={() => setShowNagadModal(false)}
            onSuccess={() => {
              setShowNagadModal(false);
              fetchNagadStatus();
            }}
          />
        )}

        {showPathaoPayModal && (
          <PathaoPayModal
            slideUp={true}
            onClose={() => setShowPathaoPayModal(false)}
            onSuccess={() => {
              setShowPathaoPayModal(false);
              fetchPathaoPayStatus();
            }}
          />
        )}

        {showPathaoShippingModal && (
          <PathaoShippingModal
            slideUp={true}
            onClose={() => setShowPathaoShippingModal(false)}
            onSuccess={() => {
              setShowPathaoShippingModal(false);
              fetchPathaoShippingStatus();
            }}
          />
        )}

        {showSteadfastModal && (
          <SteadfastModal
            slideUp={true}
            onClose={() => setShowSteadfastModal(false)}
            onSuccess={() => {
              setShowSteadfastModal(false);
              fetchSteadfastApiStatus();
            }}
          />
        )}

        {showBankTransferModal && (
          <BankTransferModal
            slideUp={true}
            onClose={() => setShowBankTransferModal(false)}
            onSuccess={() => {
              setShowBankTransferModal(false);
              fetchBankTransferStatus();
            }}
          />
        )}

        {showPayidModal && (
          <PayidModal
            slideUp={true}
            onClose={() => setShowPayidModal(false)}
            onSuccess={() => {
              setShowPayidModal(false);
              fetchPayidStatus();
            }}
          />
        )}
      </>
    );
  }

  // Desktop View
  return (
    <div className="container mx-auto py-6 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('tools.title')}</h1>
        <p className="text-gray-500 mt-1">
          {t('tools.subtitle')}.
          <span className="text-blue-600 cursor-pointer hover:underline ml-1">
            {t('tools.profileSettings')}
          </span>
        </p>
      </div>

      {/* General Settings */}
      <div className="space-y-4">
        <Dialog>
          <DialogTrigger asChild>
            <div>
              <SettingCard
                icon={Settings}
                title={t('tools.general')}
                description={t('tools.viewAndUpdateStoreDetails')}
              />
            </div>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t('tools.generalSettings')}</DialogTitle>
              <DialogDescription>
                {t('tools.generalDescription')}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-6">
              {/* Currency Option */}
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle>{t('tools.currency')}</CardTitle>
                  <CardDescription>{t('tools.currencyDescription')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="currency-select">{t('tools.currency')}</Label>
                    <Select value={currency} onValueChange={async (value: Currency) => {
                      try {
                        setCurrency(value);
                        
                        // Get brand ID from user's profile
                        const { data: profile } = await supabase
                          .from('profiles')
                          .select('brand_id')
                          .single();

                        if (profile?.brand_id) {
                          // Update brand's default currency
                          const { error } = await supabase
                            .from('brands')
                            .update({ default_currency: value })
                            .eq('id', profile.brand_id);

                          if (error) {
                            throw error;
                          }
                        }

                        toast({
                          title: "Currency Updated",
                          description: `Currency changed to ${CURRENCY_OPTIONS.find(opt => opt.value === value)?.label}`,
                        });
                      } catch (error: any) {
                        console.error('Error updating currency:', error);
                        toast({
                          title: "Error",
                          description: `Failed to update currency: ${error.message}`,
                          variant: "destructive"
                        });
                      }
                    }}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select currency" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60 overflow-y-auto">
                        {/* Group currencies by category */}
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">Major Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'Major').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">Asian Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'Asian').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">European Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'European').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">Middle Eastern Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'Middle East').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">African Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'African').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">American Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'American').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                        
                        <div className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider mt-2">Other Currencies</div>
                        {CURRENCY_OPTIONS.filter(option => option.category === 'Other').map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center space-x-2">
                              <span className="font-mono text-lg">{option.symbol}</span>
                              <span>{option.label}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="text-sm text-gray-500">
                    Currently selected: <span className="font-mono font-semibold">{CURRENCY_OPTIONS.find(opt => opt.value === currency)?.symbol}</span> {CURRENCY_OPTIONS.find(opt => opt.value === currency)?.label}
                  </div>
                </CardContent>
              </Card>

              {/* Appearance / Theme */}
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle>{t('settings.appearance')}</CardTitle>
                  <CardDescription>Customize your dashboard appearance and background theme</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ThemeSelector />
                </CardContent>
              </Card>

              {/* Biometric Login */}
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle>Biometric Login</CardTitle>
                  <CardDescription>Use Face ID / Touch ID to unlock the app on iOS.</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-gray-600">
                      {biometricAvailable ? 'Available on this device' : 'Not available on this device'}
                    </div>
                  </div>
                  <Switch
                    checked={biometricEnabled}
                    disabled={!biometricAvailable}
                    onCheckedChange={async (checked) => {
                      try {
                        if (checked) {
                          const ok = await BiometricAuthService.verify('Enable biometric login');
                          if (!ok) {
                            toast({ title: 'Authentication failed', description: 'Could not enable biometric login', variant: 'destructive' });
                            setBiometricEnabled(false);
                            return;
                          }
                        }
                        await BiometricAuthService.setEnabled(checked);
                        setBiometricEnabled(checked);
                        toast({ title: 'Updated', description: `Biometric login ${checked ? 'enabled' : 'disabled'}` });
                      } catch (e: any) {
                        console.error(e);
                        toast({ title: 'Error', description: 'Failed to update biometric setting', variant: 'destructive' });
                      }
                    }}
                  />
                </CardContent>
              </Card>

              {/* Language Option */}
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle>Language</CardTitle>
                  <CardDescription>Select your preferred language for the dashboard.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Label htmlFor="language-select">Language</Label>
                  {/* Placeholder for language select or input */}
                  <Input id="language-select" placeholder="e.g., English, Spanish, Bengali" />
                </CardContent>
              </Card>

              {/* SMS Settings Option */}
              <Card className="rounded-xl">
                <CardHeader>
                  <CardTitle>SMS Settings</CardTitle>
                  <CardDescription>View and update your SMS Settings.</CardDescription>
                </CardHeader>
                <CardContent>
                  {/* You can add SMS settings content here, e.g., input fields for Twilio SID, Auth Token */}
                  <p className="text-sm text-muted-foreground">SMS settings management coming soon.</p>
                </CardContent>
              </Card>

              {/* Other General Settings can go here later */}
            </div>
          </DialogContent>
        </Dialog>

        {/* Tagline Settings Dialog */}
        <Dialog>
          <DialogTrigger asChild>
            <div>
              <SettingCard
                icon={Settings}
                title="Tagline Settings"
                description="Manage your store taglines"
              />
            </div>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Tagline Settings</DialogTitle>
              <DialogDescription>
                Manage your store's taglines that appear on your storefront
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-6">
              <TaglineSection
                title="Primary Taglines"
                description="Manage your store's primary taglines. These will be displayed prominently on your storefront."
                table="tagline1"
                taglines={tagline1}
              />

              <TaglineSection
                title="Secondary Taglines"
                description="Manage your store's secondary taglines. These will be displayed below the primary taglines."
                table="tagline2"
                taglines={tagline2}
              />
            </div>
          </DialogContent>
        </Dialog>

        <SettingCard
          icon={Users}
          title="Team"
          description="View and add teammates"
          onClick={() => window.location.href = '/team'}
        />

        <SettingCard
          icon={Code}
          title="Web Tracking Installation"
          description="Insert code across <head>"
          className="opacity-50 grayscale"
        />
      </div>

      {/* Integrations */}
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Integrations</h2>
          <p className="text-gray-500 mt-1">
            Layer in connections. 
            <span className="text-blue-600 cursor-pointer hover:underline ml-1">
              See More
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Priority Payment Methods */}
          <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//dollars.png"
            name="Cash"
            description="Accept cash payments for in-person transactions"
            isConnected={cashStatus}
            onConnect={() => handlePaymentMethodToggle('cash', cashStatus)}
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//BKash_Logo_icon-700x662%20(1).png"
            name="Bkash"
            description={bkashStatus && bkashNumber ? `Send Money: ${bkashNumber}` : "Mobile payment solution for Bangladesh"}
            isConnected={bkashStatus}
            onConnect={() => bkashStatus ? handlePaymentMethodToggle('bkash', bkashStatus) : setShowBkashModal(true)}
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//nagad.png"
            name="Nagad"
            description={nagadStatus && nagadNumber ? `Send Money: ${nagadNumber}` : "Mobile payment solution for Bangladesh"}
            isConnected={nagadStatus}
            onConnect={() => nagadStatus ? handlePaymentMethodToggle('nagad', nagadStatus) : setShowNagadModal(true)}
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//pathaopay.png"
            name="PathaoPay"
            description={pathaoPayStatus && pathaoPayNumber ? `Send Money: ${pathaoPayNumber}` : "Mobile payment solution for Bangladesh"}
            isConnected={pathaoPayStatus}
            onConnect={() => pathaoPayStatus ? handlePaymentMethodToggle('pathaopay', pathaoPayStatus) : setShowPathaoPayModal(true)}
          />

          {/* SSL Commerce temporarily hidden - will be added later */}
          {/* <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//images.jfif"
            name="SSL Commerce"
            description="Secure payment gateway for Bangladesh"
            isConnected={sslCommerceStatus}
            onConnect={() => sslCommerceStatus ? handlePaymentMethodToggle('ssl_commerce', sslCommerceStatus) : setShowSSLCommerceModal(true)}
          /> */}

          <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//symbols.png"
            name="Bank Transfer"
            description={bankTransferStatus && bankTransferDetails ? 
              `Bank Account: ${bankTransferDetails.accountName || 'Configured'}` : 
              "Accept direct bank transfers from customers"
            }
            isConnected={bankTransferStatus}
            onConnect={() => bankTransferStatus ? handlePaymentMethodToggle('bank_transfer', bankTransferStatus) : setShowBankTransferModal(true)}
          />

          <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//pay-id-logo-png_seeklogo-450734.png"
            name="PayID"
            description={payidStatus && payidDetails ? 
              `PayID: ${payidDetails.value || 'Configured'}` : 
              "Instant payments using phone or email (Australia only)"
            }
            isConnected={payidStatus}
            onConnect={() => payidStatus ? handlePaymentMethodToggle('payid', payidStatus) : setShowPayidModal(true)}
          />

          {/* Courier Services */}
          <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//unnamed.png"
            name="Pathao Courier"
            description="Delivery service integration for shipping"
            isConnected={pathaoShippingStatus}
            onConnect={() => pathaoShippingStatus ? handleShippingMethodToggle('pathao_courier', pathaoShippingStatus) : setShowPathaoShippingModal(true)}
          />

          <IntegrationCard
            icon="https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos//0737-steadfast-courier.png"
            name="Steadfast Courier"
            description="Advanced Steadfast integration with balance tracking and automated shipping"
            isConnected={steadfastApiStatus}
            onConnect={() => steadfastApiStatus ? handleShippingMethodToggle('steadfastapi', steadfastApiStatus) : setShowSteadfastModal(true)}
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Stripe-Emblem.png"
            name="Stripe"
            description="Secure online payments"
            isConnected={false}
            onConnect={() => toast({ title: "Stripe integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />

          {/* Other Integrations */}
          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//shopify-logo-svg-vector.svg"
            name="Shopify"
            description="E-commerce platform integration"
            isConnected={false}
            onConnect={() => toast({ title: "Shopify integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Paypal_2014_logo%20(1).png"
            name="Paypal"
            description="Online payment processing"
            isConnected={false}
            onConnect={() => toast({ title: "Paypal integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Instagram_icon.png"
            name="Instagram"
            description="View Analytics data inside Sales Hub"
            isConnected={false}
            onConnect={() => toast({ title: "Instagram integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Facebook_Logo_2023.png"
            name="Facebook"
            description="View Analytics data inside Sales Hub"
            isConnected={false}
            onConnect={() => toast({ title: "Facebook integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />

          <IntegrationCard
            icon="https://cpwowrsesrefnugctpos.supabase.co/storage/v1/object/public/logossingle//Google__G__logo.svg.webp"
            name="Google"
            description="View Analytics data inside Sales Hub"
            isConnected={false}
            onConnect={() => toast({ title: "Google integration coming soon!" })}
            className="opacity-50 grayscale cursor-not-allowed"
          />
        </div>
      </div>

      {/* SSL Commerce Modal */}
      <SSLCommerceModal
        isOpen={showSSLCommerceModal}
        onClose={() => setShowSSLCommerceModal(false)}
        currentStatus={sslCommerceStatus}
        onStatusChange={(enabled) => {
          setSslCommerceStatus(enabled);
          fetchSSLCommerceStatus(); // Refresh status
        }}
      />

      {/* Bkash Modal */}
      {showBkashModal && (
        <BkashModal
          onClose={() => setShowBkashModal(false)}
          onSuccess={() => {
            setShowBkashModal(false);
            fetchBkashStatus(); // Refresh status
          }}
        />
      )}

      {/* Nagad Modal */}
      {showNagadModal && (
        <NagadModal
          onClose={() => setShowNagadModal(false)}
          onSuccess={() => {
            setShowNagadModal(false);
            fetchNagadStatus(); // Refresh status
          }}
        />
      )}

      {/* PathaoPay Modal */}
      {showPathaoPayModal && (
        <PathaoPayModal
          onClose={() => setShowPathaoPayModal(false)}
          onSuccess={() => {
            setShowPathaoPayModal(false);
            fetchPathaoPayStatus(); // Refresh status
          }}
        />
      )}

      {/* Pathao Shipping Modal */}
      {showPathaoShippingModal && (
        <PathaoShippingModal
          onClose={() => setShowPathaoShippingModal(false)}
          onSuccess={() => {
            setShowPathaoShippingModal(false);
            fetchPathaoShippingStatus(); // Refresh status
          }}
        />
      )}

      {/* Steadfast Modal */}
      {showSteadfastModal && (
        <SteadfastModal
          onClose={() => setShowSteadfastModal(false)}
          onSuccess={() => {
            setShowSteadfastModal(false);
            fetchSteadfastApiStatus(); // Refresh status
          }}
        />
      )}

      {/* Bank Transfer Modal */}
      {showBankTransferModal && (
        <BankTransferModal
          onClose={() => setShowBankTransferModal(false)}
          onSuccess={() => {
            setShowBankTransferModal(false);
            fetchBankTransferStatus(); // Refresh status
          }}
        />
      )}

      {/* PayID Modal */}
      {showPayidModal && (
        <PayidModal
          onClose={() => setShowPayidModal(false)}
          onSuccess={() => {
            setShowPayidModal(false);
            fetchPayidStatus(); // Refresh status
          }}
        />
      )}
    </div>
  );
} 