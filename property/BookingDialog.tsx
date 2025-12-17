'use client'

import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/app/components/ui/dialog';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Switch } from '@/app/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Separator } from '@/app/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/app/components/ui/tabs";
import { Badge } from '@/app/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Tables } from '@/integrations/supabase/types';
import { 
  Home, 
  MapPin, 
  DollarSign, 
  Users,
  Calendar,
  FileText, 
  Shield,
  Search,
  X,
  CheckCircle2,
  ArrowLeft,
  ChevronDown,
  Phone,
  Mail,
  Clock,
  KeyRound
} from 'lucide-react';
import Image from 'next/image';

// Property type - using any since 'properties' table may not be in generated types yet
type Property = any;
// Booking type - using any since 'property_bookings' table may not be in generated types yet
type Booking = any;

interface BookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  booking?: Booking | null;
}

// Modern UI Components matching create order style
const ModernCardHeader = ({ icon: Icon, title, children }: { icon: React.ComponentType<any>; title: string; children?: React.ReactNode }) => (
  <div className="flex items-center gap-3 mb-6">
    <Icon className="w-6 h-6 text-indigo-600" />
    <h3 className="text-xl font-bold text-gray-900">{title}</h3>
    <div>{children}</div>
  </div>
);

const ModernInput = ({ 
  label, 
  name, 
  type = "text", 
  placeholder, 
  value, 
  onChange, 
  required = false, 
  icon: Icon,
  readOnly = false
}: { 
  label: string; 
  name: string; 
  type?: string; 
  placeholder?: string; 
  value: string; 
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; 
  required?: boolean; 
  icon?: React.ComponentType<any>;
  readOnly?: boolean;
}) => (
  <div>
    <label htmlFor={name} className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <div className="relative">
       {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"/>}
       <input
        type={type}
        id={name}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        className={`w-full ${Icon ? 'pl-11' : 'pl-6'} pr-6 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out ${readOnly ? 'bg-gray-50' : ''}`}
      />
    </div>
  </div>
);

const ModernSelect = ({ 
  label, 
  options, 
  value, 
  onValueChange,
  searchable = false,
  searchPlaceholder = "Type to search...",
  placeholder = "Select an option"
}: { 
  label: string; 
  options: { value: string; label: string }[]; 
  value: string;
  onValueChange: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  placeholder?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm('');
    }
  }, [isOpen]);

  const selectedOption = options.find(option => option.value === value);
  const filteredOptions = searchable
    ? options.filter(option => option.label.toLowerCase().includes(searchTerm.toLowerCase()))
    : options;

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full pl-6 pr-11 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out text-left"
      >
        <span className="block truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
      </button>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-2xl shadow-lg max-h-64 overflow-auto overscroll-contain">
          {searchable && (
            <div className="p-3 border-b border-gray-100">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </div>
          )}
          <ul className="py-2">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <li key={option.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onValueChange(option.value);
                      setIsOpen(false);
                    }}
                    className="w-full px-6 py-3 text-left hover:bg-indigo-50 focus:bg-indigo-50 transition-colors"
                  >
                    {option.label}
                  </button>
                </li>
              ))
            ) : (
              <li className="px-6 py-3 text-sm text-gray-500">No options found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

const ModernButton = ({ 
  children, 
  variant = "primary", 
  className = "", 
  icon: Icon,
  onClick,
  disabled = false,
  type = "button"
}: { 
  children: React.ReactNode; 
  variant?: "primary" | "secondary" | "outline"; 
  className?: string; 
  icon?: React.ComponentType<any>;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}) => {
  const baseStyles = "inline-flex items-center justify-center px-6 py-3 rounded-full font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-300 ease-in-out transform hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none";
  const variants = {
    primary: "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500 disabled:hover:bg-indigo-600",
    secondary: "bg-indigo-100 text-indigo-800 hover:bg-indigo-200 focus:ring-indigo-300 disabled:hover:bg-indigo-100",
    outline: "bg-white/80 border border-gray-300 text-gray-800 hover:bg-white hover:border-gray-400 focus:ring-indigo-500 disabled:hover:bg-white/80",
  };
  return (
    <button 
      type={type}
      className={`${baseStyles} ${variants[variant]} ${className}`} 
      onClick={onClick}
      disabled={disabled}
    >
      {Icon && <Icon className="w-5 h-5 mr-2 -ml-1" />}
      {children}
    </button>
  );
};

export const BookingDialog: React.FC<BookingDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
  booking
}) => {
  const { toast } = useToast();
  const { profile, brand } = useAuth();
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('property');
  const [step, setStep] = useState<'select-property' | 'booking-form'>('select-property');
  
  // Property selection state
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);

  // Booking form state
  const [formData, setFormData] = useState({
    // Property (already selected)
    property_id: '',
    
    // Guest Information
    guest_first_name: '',
    guest_last_name: '',
    guest_full_name: '',
    guest_email: '',
    guest_phone: '',
    guest_country_code: '+44',
    guest_language: 'en',
    guest_notes: '',
    special_requests: '',
    arrival_notes: '',
    
    // Dates & Times
    check_in_date: '',
    check_out_date: '',
    arrival_time_estimated: '',
    arrival_time_confirmed: '',
    
    // Guest Counts
    guests_adults: '1',
    guests_children: '0',
    guests_infants: '0',
    guests_pets: '0',
    
    // Check-in Details
    check_in_method: '',
    self_check_in_code: '',
    
    // Pricing
    currency: 'GBP',
    subtotal_nightly: '0',
    cleaning_fee: '0',
    service_fee: '0',
    extra_guest_fee_total: '0',
    security_deposit_amount: '0',
    vat_paid: '0',
    ratepaid: '0',
    payment_method: '',
    
    // Status
    status: 'requested',
    payment_status: 'pending',
    check_in_status: 'pending',
    check_out_status: 'pending',
    
    // Housekeeping
    housekeeping_status: 'pending',
    housekeeping_notes: '',
    
    // Reviews
    review_deadline: '',
    
    // Management
    internal_notes: '',
    manager_notes: '',
    tags: [] as string[],
    marketing_consent: false
  });

  const [tagInput, setTagInput] = useState('');

  // Fetch properties when dialog opens
  useEffect(() => {
    if (isOpen && profile?.brand_id) {
      fetchProperties();
    }
  }, [isOpen, profile?.brand_id]);

  // Filter properties based on search
  useEffect(() => {
    if (searchTerm.trim()) {
      const filtered = properties.filter(property =>
        property.property_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        property.full_address_display?.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProperties(filtered);
    } else {
      setFilteredProperties(properties);
    }
  }, [searchTerm, properties]);

  // Populate form when editing a booking
  useEffect(() => {
    if (booking && isOpen) {
      // When editing, skip property selection and go directly to form
      // Fetch property details if property_id exists
      if (booking.property_id) {
        (supabase as any)
          .from('properties')
          .select('*')
          .eq('id', booking.property_id)
          .single()
          .then(({ data, error }: any) => {
            if (!error && data) {
              setSelectedProperty(data);
            }
            // Always go to booking form when editing
            setStep('booking-form');
          });
      } else {
        // No property assigned, still go to form
        setStep('booking-form');
      }

      // Populate form with booking data
      setFormData({
        property_id: booking.property_id || '',
        guest_first_name: booking.guest_first_name || '',
        guest_last_name: booking.guest_last_name || '',
        guest_full_name: booking.guest_full_name || '',
        guest_email: booking.guest_email || '',
        guest_phone: booking.guest_phone || '',
        guest_country_code: booking.guest_country_code || '+44',
        guest_language: booking.guest_language || 'en',
        guest_notes: booking.guest_notes || '',
        special_requests: booking.special_requests || '',
        arrival_notes: booking.arrival_notes || '',
        check_in_date: booking.check_in_date || '',
        check_out_date: booking.check_out_date || '',
        arrival_time_estimated: booking.arrival_time_estimated || '',
        arrival_time_confirmed: booking.arrival_time_confirmed || '',
        guests_adults: booking.guests_adults?.toString() || '1',
        guests_children: booking.guests_children?.toString() || '0',
        guests_infants: booking.guests_infants?.toString() || '0',
        guests_pets: booking.guests_pets?.toString() || '0',
        check_in_method: booking.check_in_method || '',
        self_check_in_code: booking.self_check_in_code || '',
        currency: booking.currency || 'GBP',
        subtotal_nightly: booking.subtotal_nightly?.toString() || '0',
        cleaning_fee: booking.cleaning_fee?.toString() || '0',
        service_fee: booking.service_fee?.toString() || '0',
        extra_guest_fee_total: booking.extra_guest_fee_total?.toString() || '0',
        security_deposit_amount: booking.security_deposit_amount?.toString() || '0',
        vat_paid: booking.vat_paid?.toString() || '0',
        ratepaid: booking.ratepaid?.toString() || '0',
        payment_method: booking.payment_method || '',
        status: booking.status || 'requested',
        payment_status: booking.payment_status || 'pending',
        check_in_status: booking.check_in_status || 'pending',
        check_out_status: booking.check_out_status || 'pending',
        housekeeping_status: booking.housekeeping_status || 'pending',
        housekeeping_notes: booking.housekeeping_notes || '',
        review_deadline: booking.review_deadline || '',
        internal_notes: booking.internal_notes || '',
        manager_notes: booking.manager_notes || '',
        tags: (booking.tags as string[]) || [],
        marketing_consent: booking.marketing_consent || false
      });
    } else if (!booking && isOpen) {
      // Reset form for new booking
      setStep('select-property');
      setSelectedProperty(null);
      setFormData({
        property_id: '',
        guest_first_name: '',
        guest_last_name: '',
        guest_full_name: '',
        guest_email: '',
        guest_phone: '',
        guest_country_code: '+44',
        guest_language: 'en',
        guest_notes: '',
        special_requests: '',
        arrival_notes: '',
        check_in_date: '',
        check_out_date: '',
        arrival_time_estimated: '',
        arrival_time_confirmed: '',
        guests_adults: '1',
        guests_children: '0',
        guests_infants: '0',
        guests_pets: '0',
        check_in_method: '',
        self_check_in_code: '',
        currency: 'GBP',
        subtotal_nightly: '0',
        cleaning_fee: '0',
        service_fee: '0',
        extra_guest_fee_total: '0',
        security_deposit_amount: '0',
        vat_paid: '0',
        ratepaid: '0',
        payment_method: '',
        status: 'requested',
        payment_status: 'pending',
        check_in_status: 'pending',
        check_out_status: 'pending',
        housekeeping_status: 'pending',
        housekeeping_notes: '',
        review_deadline: '',
        internal_notes: '',
        manager_notes: '',
        tags: [],
        marketing_consent: false
      });
      setSearchTerm('');
      setTagInput('');
    }
  }, [booking, isOpen]);

  const fetchProperties = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoadingProperties(true);
      let query = (supabase as any)
        .from('properties')
        .select('*')
        .order('property_name', { ascending: true });

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching properties:', error);
        toast({
          title: 'Error',
          description: 'Failed to load properties',
          variant: 'destructive'
        });
        return;
      }

      setProperties(data || []);
      setFilteredProperties(data || []);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoadingProperties(false);
    }
  };

  const handleSelectProperty = (property: Property) => {
    setSelectedProperty(property);
    setFormData(prev => ({
      ...prev,
      property_id: property.id,
      currency: property.currency || 'GBP',
      cleaning_fee: property.cleaning_fee?.toString() || '0',
      service_fee: property.service_fee?.toString() || '0',
      security_deposit_amount: property.security_deposit_amount?.toString() || '0'
    }));
    setStep('booking-form');
    setActiveTab('guest');
  };

  const handleBackToPropertySelection = () => {
    setStep('select-property');
    setSelectedProperty(null);
    setFormData(prev => ({
      ...prev,
      property_id: ''
    }));
  };

  // Calculate nights and total when dates change
  useEffect(() => {
    if (formData.check_in_date && formData.check_out_date && selectedProperty) {
      const checkIn = new Date(formData.check_in_date);
      const checkOut = new Date(formData.check_out_date);
      
      if (checkOut > checkIn) {
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
        const baseRate = selectedProperty.base_nightly_rate || 0;
        const subtotal = baseRate * nights;
        
        // Calculate extra guest fees
        const totalGuests = parseInt(formData.guests_adults) + parseInt(formData.guests_children) + parseInt(formData.guests_infants);
        const extraGuestThreshold = selectedProperty.extra_guest_threshold || 0;
        const extraGuestFee = totalGuests > extraGuestThreshold 
          ? (totalGuests - extraGuestThreshold) * (selectedProperty.extra_guest_fee || 0)
          : 0;

        setFormData(prev => ({
          ...prev,
          subtotal_nightly: subtotal.toFixed(2),
          extra_guest_fee_total: extraGuestFee.toFixed(2)
        }));
      }
    }
  }, [formData.check_in_date, formData.check_out_date, formData.guests_adults, formData.guests_children, formData.guests_infants, selectedProperty]);

  // Auto-generate full name
  useEffect(() => {
    if (formData.guest_first_name || formData.guest_last_name) {
      const fullName = [formData.guest_first_name, formData.guest_last_name].filter(Boolean).join(' ');
      setFormData(prev => ({ ...prev, guest_full_name: fullName }));
    }
  }, [formData.guest_first_name, formData.guest_last_name]);

  // Calculate total amount
  const calculateTotal = () => {
    const subtotal = parseFloat(formData.subtotal_nightly) || 0;
    const cleaning = parseFloat(formData.cleaning_fee) || 0;
    const service = parseFloat(formData.service_fee) || 0;
    const extraGuests = parseFloat(formData.extra_guest_fee_total) || 0;
    const vat = parseFloat(formData.vat_paid) || 0;
    return subtotal + cleaning + service + extraGuests + vat;
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(t => t !== tag)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Only require property_id for new bookings
    if (!booking && !formData.property_id) {
      toast({
        title: 'Validation Error',
        description: 'Please select a property',
        variant: 'destructive'
      });
      return;
    }

    if (!formData.guest_first_name || !formData.guest_last_name) {
      toast({
        title: 'Validation Error',
        description: 'Guest first and last name are required',
        variant: 'destructive'
      });
      return;
    }

    if (!formData.check_in_date || !formData.check_out_date) {
      toast({
        title: 'Validation Error',
        description: 'Check-in and check-out dates are required',
        variant: 'destructive'
      });
      return;
    }

    if (!profile?.brand_id || !profile?.id) {
      toast({
        title: 'Error',
        description: 'User authentication required',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);

    try {
      const bookingData: any = {
        // Don't update brand_id or user_id when editing
        ...(booking ? {} : { brand_id: profile.brand_id, user_id: profile.id }),
        property_id: formData.property_id || null,
        
        // Guest Information
        guest_first_name: formData.guest_first_name,
        guest_last_name: formData.guest_last_name,
        guest_full_name: formData.guest_full_name || null,
        guest_email: formData.guest_email || null,
        guest_phone: formData.guest_phone || null,
        guest_country_code: formData.guest_country_code || null,
        guest_language: formData.guest_language || 'en',
        guest_notes: formData.guest_notes || null,
        special_requests: formData.special_requests || null,
        arrival_notes: formData.arrival_notes || null,
        
        // Dates & Times
        check_in_date: formData.check_in_date,
        check_out_date: formData.check_out_date,
        arrival_time_estimated: formData.arrival_time_estimated || null,
        arrival_time_confirmed: formData.arrival_time_confirmed || null,
        
        // Guest Counts
        guests_adults: parseInt(formData.guests_adults) || 0,
        guests_children: parseInt(formData.guests_children) || 0,
        guests_infants: parseInt(formData.guests_infants) || 0,
        guests_pets: parseInt(formData.guests_pets) || 0,
        
        // Check-in Details
        check_in_method: formData.check_in_method || null,
        self_check_in_code: formData.self_check_in_code || null,
        
        // Pricing
        currency: formData.currency,
        subtotal_nightly: parseFloat(formData.subtotal_nightly) || 0,
        cleaning_fee: parseFloat(formData.cleaning_fee) || 0,
        service_fee: parseFloat(formData.service_fee) || 0,
        extra_guest_fee_total: parseFloat(formData.extra_guest_fee_total) || 0,
        security_deposit_amount: parseFloat(formData.security_deposit_amount) || 0,
        vat_paid: parseFloat(formData.vat_paid) || 0,
        ratepaid: parseFloat(formData.ratepaid) || 0,
        payment_method: formData.payment_method || null,
        
        // Status
        status: formData.status,
        payment_status: formData.payment_status,
        check_in_status: formData.check_in_status,
        check_out_status: formData.check_out_status,
        
        // Housekeeping
        housekeeping_status: formData.housekeeping_status,
        housekeeping_notes: formData.housekeeping_notes || null,
        
        // Reviews
        review_deadline: formData.review_deadline || null,
        
        // Management
        internal_notes: formData.internal_notes || null,
        manager_notes: formData.manager_notes || null,
        tags: formData.tags,
        marketing_consent: formData.marketing_consent
      };

      let data, error;
      
      if (booking) {
        // Update existing booking
        const result = await (supabase as any)
          .from('property_bookings')
          .update(bookingData)
          .eq('id', booking.id)
          .select()
          .single();
        data = result.data;
        error = result.error;
      } else {
        // Insert new booking
        const result = await (supabase as any)
          .from('property_bookings')
          .insert([bookingData])
          .select()
          .single();
        data = result.data;
        error = result.error;
      }

      if (error) {
        console.error(`Error ${booking ? 'updating' : 'creating'} booking:`, error);
        toast({
          title: 'Error',
          description: error.message || `Failed to ${booking ? 'update' : 'create'} booking`,
          variant: 'destructive'
        });
        return;
      }

      toast({
        title: 'Success',
        description: `Booking ${booking ? 'updated' : 'created'} successfully`,
      });

      onSuccess();
      onClose();
      
      // Reset form
      setStep('select-property');
      setSelectedProperty(null);
      setFormData({
        property_id: '',
        guest_first_name: '',
        guest_last_name: '',
        guest_full_name: '',
        guest_email: '',
        guest_phone: '',
        guest_country_code: '+44',
        guest_language: 'en',
        guest_notes: '',
        special_requests: '',
        arrival_notes: '',
        check_in_date: '',
        check_out_date: '',
        arrival_time_estimated: '',
        arrival_time_confirmed: '',
        guests_adults: '1',
        guests_children: '0',
        guests_infants: '0',
        guests_pets: '0',
        check_in_method: '',
        self_check_in_code: '',
        currency: 'GBP',
        subtotal_nightly: '0',
        cleaning_fee: '0',
        service_fee: '0',
        extra_guest_fee_total: '0',
        security_deposit_amount: '0',
        vat_paid: '0',
        ratepaid: '0',
        payment_method: '',
        status: 'requested',
        payment_status: 'pending',
        check_in_status: 'pending',
        check_out_status: 'pending',
        housekeeping_status: 'pending',
        housekeeping_notes: '',
        review_deadline: '',
        internal_notes: '',
        manager_notes: '',
        tags: [],
        marketing_consent: false
      });
      setSearchTerm('');
      setActiveTab('property');
    } catch (error: any) {
      console.error('Unexpected error:', error);
      toast({
        title: 'Error',
        description: error.message || 'An unexpected error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = calculateTotal();
  const nights = formData.check_in_date && formData.check_out_date
    ? Math.ceil((new Date(formData.check_out_date).getTime() - new Date(formData.check_in_date).getTime()) / (1000 * 60 * 60 * 24))
    : 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent 
        className={isMobile 
          ? "fixed inset-0 !top-0 !left-0 !right-0 !bottom-0 !translate-x-0 !translate-y-0 max-w-none h-screen w-screen m-0 p-0 rounded-none overflow-y-auto bg-gray-50 border-none" 
          : "max-w-5xl max-h-[90vh] overflow-y-auto"
        }
      >
        <DialogHeader className={isMobile ? "px-4 pt-6 pb-4 bg-transparent" : ""}>
          <div className={isMobile ? "flex justify-center mb-3" : ""}>
            {isMobile && <div className="w-10 h-1 bg-gray-300 rounded-full" />}
          </div>
          <DialogTitle className={isMobile ? "text-center text-xl" : "text-2xl"}>
            {step === 'select-property' 
              ? 'Select Property' 
              : booking 
                ? 'Edit Booking' 
                : 'Create New Booking'
            }
          </DialogTitle>
          {!isMobile && (
            <DialogDescription>
              {step === 'select-property' 
                ? 'Browse and select a property for this booking'
                : `Booking for: ${selectedProperty?.property_name || (booking ? 'General Booking' : '')}`
              }
            </DialogDescription>
          )}
        </DialogHeader>

        {step === 'select-property' ? (
          // Property Selection View
          <div className={isMobile ? "px-4 pb-6 space-y-4" : "space-y-4"}>
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search properties by name, city, or address..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Properties List */}
            {loadingProperties ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="border-0 shadow-sm">
                    <CardContent className="p-4">
                      <div className="animate-pulse space-y-3">
                        <div className="h-32 bg-gray-200 rounded-lg"></div>
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : filteredProperties.length === 0 ? (
              <Card className="border-0 shadow-sm">
                <CardContent className="p-8 text-center">
                  <Home className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">
                    {searchTerm ? 'No properties found matching your search' : 'No properties available'}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto">
                {filteredProperties.map((property) => {
                  const propertyImage = property.primary_image || 
                    (Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null);
                  const locationDisplay = property.city || property.full_address_display || 'Location not specified';
                  
                  return (
                    <Card 
                      key={property.id} 
                      className="border-0 shadow-sm bg-white rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleSelectProperty(property)}
                    >
                      <div className="relative h-40 bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50 flex items-center justify-center overflow-hidden">
                        {propertyImage ? (
                          <Image
                            src={propertyImage}
                            alt={property.property_name}
                            fill
                            className="object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <Home className="h-12 w-12 text-teal-400" />
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-semibold text-gray-900 mb-1 text-base truncate">
                          {property.property_name}
                        </h3>
                        <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                          <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                          <span className="truncate">{locationDisplay}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">Rate per night</span>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5 text-teal-600" />
                            <span className="text-sm font-semibold text-gray-900">
                              {property.base_nightly_rate ? `${property.currency || 'GBP'} ${property.base_nightly_rate.toFixed(2)}` : 'Not set'}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          // Booking Form View
          <form onSubmit={handleSubmit} className={isMobile ? "space-y-6 px-4 pb-6" : "space-y-6"}>
            {/* Selected Property Banner */}
            {selectedProperty && (
              <Card className="border-0 shadow-sm bg-teal-50">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={handleBackToPropertySelection}
                        className="h-8 w-8"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </Button>
                      <div>
                        <h3 className="font-semibold text-gray-900">{selectedProperty.property_name}</h3>
                        <p className="text-sm text-gray-600">{selectedProperty.city || selectedProperty.full_address_display}</p>
                      </div>
                    </div>
                    <Badge className="bg-teal-600 text-white">Selected</Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className={isMobile ? "grid w-full grid-cols-3" : "grid w-full grid-cols-4"}>
                <TabsTrigger value="guest" className="text-xs">
                  <Users className="w-3 h-3 mr-1" />
                  Guest
                </TabsTrigger>
                <TabsTrigger value="dates" className="text-xs">
                  <Calendar className="w-3 h-3 mr-1" />
                  Dates
                </TabsTrigger>
                <TabsTrigger value="pricing" className="text-xs">
                  <DollarSign className="w-3 h-3 mr-1" />
                  Pricing
                </TabsTrigger>
                <TabsTrigger value="details" className="text-xs">
                  <FileText className="w-3 h-3 mr-1" />
                  Details
                </TabsTrigger>
              </TabsList>

              {/* Guest Information Tab */}
              <TabsContent value="guest" className="space-y-4 mt-4">
                <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                  <ModernCardHeader icon={Users} title="Guest Information" />
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ModernInput
                        label="First Name"
                        name="guest_first_name"
                        value={formData.guest_first_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, guest_first_name: e.target.value }))}
                        required
                        placeholder="Guest first name"
                        icon={Users}
                      />
                      <ModernInput
                        label="Last Name"
                        name="guest_last_name"
                        value={formData.guest_last_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, guest_last_name: e.target.value }))}
                        required
                        placeholder="Guest last name"
                        icon={Users}
                      />
                    </div>

                    <ModernInput
                      label="Full Name"
                      name="guest_full_name"
                      value={formData.guest_full_name}
                      onChange={() => {}}
                      readOnly
                      placeholder="Auto-generated"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ModernInput
                        label="Email"
                        name="guest_email"
                        type="email"
                        value={formData.guest_email}
                        onChange={(e) => setFormData(prev => ({ ...prev, guest_email: e.target.value }))}
                        placeholder="guest@example.com"
                        icon={Mail}
                      />
                      <div>
                        <label className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                          Phone
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="guest_country_code"
                            value={formData.guest_country_code}
                            onChange={(e) => setFormData(prev => ({ ...prev, guest_country_code: e.target.value }))}
                            className="w-20 pl-4 pr-4 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out"
                            placeholder="+44"
                          />
                          <div className="flex-1 relative">
                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"/>
                            <input
                              id="guest_phone"
                              type="tel"
                              value={formData.guest_phone}
                              onChange={(e) => setFormData(prev => ({ ...prev, guest_phone: e.target.value }))}
                              placeholder="Phone number"
                              className="w-full pl-11 pr-6 py-3 bg-white border border-gray-200 rounded-full shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-transparent transition-all duration-300 ease-in-out"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <ModernSelect
                      label="Language"
                      options={[
                        { value: 'en', label: 'English' },
                        { value: 'es', label: 'Spanish' },
                        { value: 'fr', label: 'French' },
                        { value: 'de', label: 'German' },
                        { value: 'it', label: 'Italian' },
                        { value: 'pt', label: 'Portuguese' }
                      ]}
                      value={formData.guest_language}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, guest_language: value }))}
                      placeholder="Select language"
                    />

                    <Separator />

                    <div>
                      <label htmlFor="guest_notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                        Guest Notes
                      </label>
                      <Textarea
                        id="guest_notes"
                        value={formData.guest_notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, guest_notes: e.target.value }))}
                        rows={3}
                        placeholder="Additional notes about the guest..."
                        className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="special_requests" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                        Special Requests
                      </label>
                      <Textarea
                        id="special_requests"
                        value={formData.special_requests}
                        onChange={(e) => setFormData(prev => ({ ...prev, special_requests: e.target.value }))}
                        rows={3}
                        placeholder="Any special requests from the guest..."
                        className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="arrival_notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                        Arrival Notes
                      </label>
                      <Textarea
                        id="arrival_notes"
                        value={formData.arrival_notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, arrival_notes: e.target.value }))}
                        rows={2}
                        placeholder="Notes about guest arrival..."
                        className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                      />
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Dates & Guests Tab */}
              <TabsContent value="dates" className="space-y-4 mt-4">
                <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                  <ModernCardHeader icon={Calendar} title="Booking Dates" />
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ModernInput
                        label="Check-in Date"
                        name="check_in_date"
                        type="date"
                        value={formData.check_in_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, check_in_date: e.target.value }))}
                        required
                        icon={Calendar}
                      />
                      <ModernInput
                        label="Check-out Date"
                        name="check_out_date"
                        type="date"
                        value={formData.check_out_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, check_out_date: e.target.value }))}
                        required
                        icon={Calendar}
                      />
                    </div>

                    {nights > 0 && (
                      <div className="bg-teal-50 p-3 rounded-lg">
                        <p className="text-sm text-teal-700">
                          <strong>{nights}</strong> {nights === 1 ? 'night' : 'nights'}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ModernInput
                        label="Estimated Arrival Time"
                        name="arrival_time_estimated"
                        type="time"
                        value={formData.arrival_time_estimated}
                        onChange={(e) => setFormData(prev => ({ ...prev, arrival_time_estimated: e.target.value }))}
                        icon={Clock}
                      />
                      <ModernInput
                        label="Confirmed Arrival Time"
                        name="arrival_time_confirmed"
                        type="time"
                        value={formData.arrival_time_confirmed}
                        onChange={(e) => setFormData(prev => ({ ...prev, arrival_time_confirmed: e.target.value }))}
                        icon={Clock}
                      />
                    </div>

                    <Separator />

                    <div>
                      <label className="block text-sm font-semibold text-gray-600 mb-3 ml-4">Guest Counts</label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <ModernInput
                          label="Adults"
                          name="guests_adults"
                          type="number"
                          value={formData.guests_adults}
                          onChange={(e) => setFormData(prev => ({ ...prev, guests_adults: e.target.value }))}
                          icon={Users}
                        />
                        <ModernInput
                          label="Children"
                          name="guests_children"
                          type="number"
                          value={formData.guests_children}
                          onChange={(e) => setFormData(prev => ({ ...prev, guests_children: e.target.value }))}
                          icon={Users}
                        />
                        <ModernInput
                          label="Infants"
                          name="guests_infants"
                          type="number"
                          value={formData.guests_infants}
                          onChange={(e) => setFormData(prev => ({ ...prev, guests_infants: e.target.value }))}
                          icon={Users}
                        />
                        <ModernInput
                          label="Pets"
                          name="guests_pets"
                          type="number"
                          value={formData.guests_pets}
                          onChange={(e) => setFormData(prev => ({ ...prev, guests_pets: e.target.value }))}
                          icon={Users}
                        />
                      </div>
                    </div>

                    <Separator />

                    <ModernSelect
                      label="Check-in Method"
                      options={[
                        { value: 'self_checkin', label: 'Self Check-in' },
                        { value: 'host', label: 'Host' },
                        { value: 'concierge', label: 'Concierge' },
                        { value: 'key_exchange', label: 'Key Exchange' },
                        { value: 'other', label: 'Other' }
                      ]}
                      value={formData.check_in_method}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, check_in_method: value }))}
                      placeholder="Select check-in method"
                    />

                    {formData.check_in_method === 'self_checkin' && (
                      <ModernInput
                        label="Self Check-in Code"
                        name="self_check_in_code"
                        value={formData.self_check_in_code}
                        onChange={(e) => setFormData(prev => ({ ...prev, self_check_in_code: e.target.value }))}
                        placeholder="Enter check-in code"
                        icon={KeyRound}
                      />
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Pricing Tab */}
              <TabsContent value="pricing" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Pricing & Payment</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="currency">Currency</Label>
                      <Select 
                        value={formData.currency} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="GBP">GBP (£)</SelectItem>
                          <SelectItem value="USD">USD ($)</SelectItem>
                          <SelectItem value="EUR">EUR (€)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="subtotal_nightly">Subtotal (Nightly Rate × Nights)</Label>
                        <Input
                          id="subtotal_nightly"
                          type="number"
                          step="0.01"
                          value={formData.subtotal_nightly}
                          onChange={(e) => setFormData(prev => ({ ...prev, subtotal_nightly: e.target.value }))}
                          placeholder="0.00"
                          readOnly
                          className="bg-gray-50"
                        />
                      </div>
                      <div>
                        <Label htmlFor="cleaning_fee">Cleaning Fee</Label>
                        <Input
                          id="cleaning_fee"
                          type="number"
                          step="0.01"
                          value={formData.cleaning_fee}
                          onChange={(e) => setFormData(prev => ({ ...prev, cleaning_fee: e.target.value }))}
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="service_fee">Service Fee</Label>
                        <Input
                          id="service_fee"
                          type="number"
                          step="0.01"
                          value={formData.service_fee}
                          onChange={(e) => setFormData(prev => ({ ...prev, service_fee: e.target.value }))}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <Label htmlFor="extra_guest_fee_total">Extra Guest Fee</Label>
                        <Input
                          id="extra_guest_fee_total"
                          type="number"
                          step="0.01"
                          value={formData.extra_guest_fee_total}
                          onChange={(e) => setFormData(prev => ({ ...prev, extra_guest_fee_total: e.target.value }))}
                          placeholder="0.00"
                          readOnly
                          className="bg-gray-50"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="security_deposit_amount">Security Deposit</Label>
                        <Input
                          id="security_deposit_amount"
                          type="number"
                          step="0.01"
                          value={formData.security_deposit_amount}
                          onChange={(e) => setFormData(prev => ({ ...prev, security_deposit_amount: e.target.value }))}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <Label htmlFor="vat_paid">VAT</Label>
                        <Input
                          id="vat_paid"
                          type="number"
                          step="0.01"
                          value={formData.vat_paid}
                          onChange={(e) => setFormData(prev => ({ ...prev, vat_paid: e.target.value }))}
                          placeholder="0.00"
                        />
                      </div>
                    </div>

                    <Separator />

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">Total Amount</span>
                        <span className="text-xl font-bold text-teal-600">
                          {formData.currency} {totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="ratepaid">Amount Paid</Label>
                        <Input
                          id="ratepaid"
                          type="number"
                          step="0.01"
                          value={formData.ratepaid}
                          onChange={(e) => setFormData(prev => ({ ...prev, ratepaid: e.target.value }))}
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <Label htmlFor="payment_method">Payment Method</Label>
                        <Select 
                          value={formData.payment_method} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, payment_method: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="card">Credit/Debit Card</SelectItem>
                            <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                            <SelectItem value="cash">Cash</SelectItem>
                            <SelectItem value="paypal">PayPal</SelectItem>
                            <SelectItem value="stripe">Stripe</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="payment_status">Payment Status</Label>
                        <Select 
                          value={formData.payment_status} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, payment_status: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="refunded">Refunded</SelectItem>
                            <SelectItem value="failed">Failed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="status">Booking Status</Label>
                        <Select 
                          value={formData.status} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, status: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="requested">Requested</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="checked_in">Checked In</SelectItem>
                            <SelectItem value="checked_out">Checked Out</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
                            <SelectItem value="refunded">Refunded</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Details Tab */}
              <TabsContent value="details" className="space-y-4 mt-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Check-in/Check-out Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="check_in_status">Check-in Status</Label>
                        <Select 
                          value={formData.check_in_status} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, check_in_status: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="no_show">No Show</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="check_out_status">Check-out Status</Label>
                        <Select 
                          value={formData.check_out_status} 
                          onValueChange={(value) => setFormData(prev => ({ ...prev, check_out_status: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="completed">Completed</SelectItem>
                            <SelectItem value="late_checkout">Late Checkout</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Housekeeping</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="housekeeping_status">Housekeeping Status</Label>
                      <Select 
                        value={formData.housekeeping_status} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, housekeeping_status: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="scheduled">Scheduled</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="skipped">Skipped</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="housekeeping_notes">Housekeeping Notes</Label>
                      <Textarea
                        id="housekeeping_notes"
                        value={formData.housekeeping_notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, housekeeping_notes: e.target.value }))}
                        rows={3}
                        placeholder="Notes for housekeeping team..."
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Management & Notes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="review_deadline">Review Deadline</Label>
                      <Input
                        id="review_deadline"
                        type="date"
                        value={formData.review_deadline}
                        onChange={(e) => setFormData(prev => ({ ...prev, review_deadline: e.target.value }))}
                      />
                    </div>

                    <div>
                      <Label htmlFor="internal_notes">Internal Notes</Label>
                      <Textarea
                        id="internal_notes"
                        value={formData.internal_notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, internal_notes: e.target.value }))}
                        rows={3}
                        placeholder="Internal notes (not visible to guest)..."
                      />
                    </div>

                    <div>
                      <Label htmlFor="manager_notes">Manager Notes</Label>
                      <Textarea
                        id="manager_notes"
                        value={formData.manager_notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, manager_notes: e.target.value }))}
                        rows={3}
                        placeholder="Manager-specific notes..."
                      />
                    </div>

                    <div>
                      <Label>Tags</Label>
                      <div className="flex gap-2 mb-2">
                        <Input
                          value={tagInput}
                          onChange={(e) => setTagInput(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                          placeholder="Add tag"
                        />
                        <Button type="button" onClick={addTag} size="sm">
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.tags.map((tag, idx) => (
                          <Badge key={idx} variant="secondary" className="flex items-center gap-1">
                            {tag}
                            <button
                              type="button"
                              onClick={() => removeTag(tag)}
                              className="ml-1 hover:text-red-500"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Switch
                        id="marketing_consent"
                        checked={formData.marketing_consent}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, marketing_consent: checked }))}
                      />
                      <Label htmlFor="marketing_consent">Marketing Consent</Label>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <DialogFooter className={isMobile ? "px-4 pb-4" : ""}>
              <ModernButton 
                type="button" 
                variant="outline" 
                onClick={onClose} 
                disabled={loading}
              >
                Cancel
              </ModernButton>
              <ModernButton 
                type="submit" 
                disabled={loading}
              >
                {loading ? (booking ? 'Updating...' : 'Creating...') : (booking ? 'Update Booking' : 'Create Booking')}
              </ModernButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

