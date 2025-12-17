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
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { 
  Home, 
  MapPin, 
  DollarSign, 
  Settings, 
  FileText, 
  Shield,
  Image as ImageIcon,
  Plus,
  X,
  ChevronDown,
  Search
} from 'lucide-react';
import { Tables } from '@/integrations/supabase/types';

// Property type - using any since 'properties' table may not be in generated types yet
type Property = any;

interface PropertyDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  property?: Property | null;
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

export const PropertyDialog: React.FC<PropertyDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
  property
}) => {
  const { toast } = useToast();
  const { profile, brand } = useAuth();
  const isMobile = useIsMobile();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('basic');
  const isEditMode = !!property;

  // Form state organized by sections
  const [formData, setFormData] = useState({
    // Basic Information
    property_name: '',
    title: '',
    description: '',
    property_type: '',
    rental_type: '',
    is_featured: false,
    internal_notes: '',
    
    // Location
    country: 'UK',
    state: '',
    city: '',
    suburb: '',
    postcode: '',
    street_line_1: '',
    street_line_2: '',
    building_name: '',
    floor_number: '',
    unit_number: '',
    full_address_display: '',
    is_exact_location_hidden: false,
    
    // Property Details
    max_guests: '',
    bedrooms: '',
    beds: '',
    bathrooms: '',
    property_size: '',
    property_size_unit: 'sqft',
    floor_count: '',
    has_elevator: false,
    layout_details: '',
    
    // Pricing
    currency: 'GBP',
    base_nightly_rate: '',
    weekend_nightly_rate: '',
    weekly_discount_percent: '0',
    monthly_discount_percent: '0',
    cleaning_fee: '0',
    service_fee: '0',
    extra_guest_fee: '0',
    extra_guest_threshold: '0',
    security_deposit_amount: '0',
    vat_inclusive_exclusive: 'exclusive',
    vat_percentage: '0',
    
    // Booking Settings
    is_instant_book: false,
    instant_book_criteria: '',
    min_nights: '1',
    max_nights: '',
    preparation_time_days: '0',
    check_in_from: '14:00',
    check_in_until: '23:00',
    check_out_by: '11:00',
    blackout_dates: [] as string[],
    
    // Guest Policies
    allow_children: true,
    allow_infants: true,
    allow_pets: false,
    allow_smoking: false,
    allow_events: false,
    quiet_hours_start: '',
    quiet_hours_end: '',
    max_guests_for_events: '',
    
    // Policies & Rules
    house_rules: '',
    cancellation_policy: '',
    check_in_policy: '',
    damage_policy: '',
    additional_fees_description: '',
    
    // Amenities
    amenities: [] as string[],
    has_wifi: false,
    has_parking: false,
    has_air_conditioning: false,
    has_heating: false,
    has_kitchen: false,
    has_pool: false,
    has_gym: false,
    
    // Safety Features
    smoke_detector_present: false,
    carbon_monoxide_detector_present: false,
    fire_extinguisher_present: false,
    first_aid_kit_present: false,
    emergency_exit_info: '',
    local_emergency_numbers: [] as string[],
    safety_notes: '',
    
    // Compliance
    registration_number: '',
    business_license_number: '',
    compliance_notes: '',
    
    // Media
    images: [] as string[],
    primary_image: '',
    
    // Check-in Instructions
    check_in_instructions: '',
    check_out_instructions: '',
    direction_notes: '',
    self_check_in_type: '',
    self_check_in_instructions: '',
    
    // Management
    manager_name: '',
    manager_reference_code: '',
    contact_phone: '',
    contact_email: '',
    on_site_contact_name: '',
    on_site_contact_phone: '',
    cleaning_company_id: '',
    cleaning_schedule_notes: '',
    notes_for_internal_review: ''
  });

  const [amenityInput, setAmenityInput] = useState('');

  // Populate form when property is provided (edit mode)
  useEffect(() => {
    if (property && isOpen) {
      setFormData({
        property_name: property.property_name || '',
        title: property.title || '',
        description: property.description || '',
        property_type: property.property_type || '',
        rental_type: property.rental_type || '',
        is_featured: property.is_featured || false,
        internal_notes: property.internal_notes || '',
        country: property.country || 'UK',
        state: property.state || '',
        city: property.city || '',
        suburb: property.suburb || '',
        postcode: property.postcode || '',
        street_line_1: property.street_line_1 || '',
        street_line_2: property.street_line_2 || '',
        building_name: property.building_name || '',
        floor_number: property.floor_number || '',
        unit_number: property.unit_number || '',
        full_address_display: property.full_address_display || '',
        is_exact_location_hidden: property.is_exact_location_hidden || false,
        max_guests: property.max_guests?.toString() || '',
        bedrooms: property.bedrooms?.toString() || '',
        beds: property.beds?.toString() || '',
        bathrooms: property.bathrooms?.toString() || '',
        property_size: property.property_size?.toString() || '',
        property_size_unit: property.property_size_unit || 'sqft',
        floor_count: property.floor_count?.toString() || '',
        has_elevator: property.has_elevator || false,
        layout_details: property.layout_details || '',
        currency: property.currency || 'GBP',
        base_nightly_rate: property.base_nightly_rate?.toString() || '',
        weekend_nightly_rate: property.weekend_nightly_rate?.toString() || '',
        weekly_discount_percent: property.weekly_discount_percent?.toString() || '0',
        monthly_discount_percent: property.monthly_discount_percent?.toString() || '0',
        cleaning_fee: property.cleaning_fee?.toString() || '0',
        service_fee: property.service_fee?.toString() || '0',
        extra_guest_fee: property.extra_guest_fee?.toString() || '0',
        extra_guest_threshold: property.extra_guest_threshold?.toString() || '0',
        security_deposit_amount: property.security_deposit_amount?.toString() || '0',
        vat_inclusive_exclusive: property.vat_inclusive_exclusive || 'exclusive',
        vat_percentage: property.vat_percentage?.toString() || '0',
        is_instant_book: property.is_instant_book || false,
        instant_book_criteria: property.instant_book_criteria || '',
        min_nights: property.min_nights?.toString() || '1',
        max_nights: property.max_nights?.toString() || '',
        preparation_time_days: property.preparation_time_days?.toString() || '0',
        check_in_from: property.check_in_from || '14:00',
        check_in_until: property.check_in_until || '23:00',
        check_out_by: property.check_out_by || '11:00',
        blackout_dates: Array.isArray(property.blackout_dates) ? property.blackout_dates : [],
        allow_children: property.allow_children ?? true,
        allow_infants: property.allow_infants ?? true,
        allow_pets: property.allow_pets || false,
        allow_smoking: property.allow_smoking || false,
        allow_events: property.allow_events || false,
        quiet_hours_start: property.quiet_hours_start || '',
        quiet_hours_end: property.quiet_hours_end || '',
        max_guests_for_events: property.max_guests_for_events?.toString() || '',
        house_rules: property.house_rules || '',
        cancellation_policy: property.cancellation_policy || '',
        check_in_policy: property.check_in_policy || '',
        damage_policy: property.damage_policy || '',
        additional_fees_description: property.additional_fees_description || '',
        amenities: Array.isArray(property.amenities) ? property.amenities : [],
        has_wifi: property.has_wifi || false,
        has_parking: property.has_parking || false,
        has_air_conditioning: property.has_air_conditioning || false,
        has_heating: property.has_heating || false,
        has_kitchen: property.has_kitchen || false,
        has_pool: property.has_pool || false,
        has_gym: property.has_gym || false,
        smoke_detector_present: property.smoke_detector_present || false,
        carbon_monoxide_detector_present: property.carbon_monoxide_detector_present || false,
        fire_extinguisher_present: property.fire_extinguisher_present || false,
        first_aid_kit_present: property.first_aid_kit_present || false,
        emergency_exit_info: property.emergency_exit_info || '',
        local_emergency_numbers: Array.isArray(property.local_emergency_numbers) ? property.local_emergency_numbers : [],
        safety_notes: property.safety_notes || '',
        registration_number: property.registration_number || '',
        business_license_number: property.business_license_number || '',
        compliance_notes: property.compliance_notes || '',
        images: Array.isArray(property.images) ? property.images : [],
        primary_image: property.primary_image || '',
        check_in_instructions: property.check_in_instructions || '',
        check_out_instructions: property.check_out_instructions || '',
        direction_notes: property.direction_notes || '',
        self_check_in_type: property.self_check_in_type || '',
        self_check_in_instructions: property.self_check_in_instructions || '',
        manager_name: property.manager_name || '',
        manager_reference_code: property.manager_reference_code || '',
        contact_phone: property.contact_phone || '',
        contact_email: property.contact_email || '',
        on_site_contact_name: property.on_site_contact_name || '',
        on_site_contact_phone: property.on_site_contact_phone || '',
        cleaning_company_id: property.cleaning_company_id || '',
        cleaning_schedule_notes: property.cleaning_schedule_notes || '',
        notes_for_internal_review: property.notes_for_internal_review || ''
      });
    } else if (!property && isOpen) {
      // Reset form when opening in create mode
      setFormData({
        property_name: '',
        title: '',
        description: '',
        property_type: '',
        rental_type: '',
        is_featured: false,
        internal_notes: '',
        country: 'UK',
        state: '',
        city: '',
        suburb: '',
        postcode: '',
        street_line_1: '',
        street_line_2: '',
        building_name: '',
        floor_number: '',
        unit_number: '',
        full_address_display: '',
        is_exact_location_hidden: false,
        max_guests: '',
        bedrooms: '',
        beds: '',
        bathrooms: '',
        property_size: '',
        property_size_unit: 'sqft',
        floor_count: '',
        has_elevator: false,
        layout_details: '',
        currency: 'GBP',
        base_nightly_rate: '',
        weekend_nightly_rate: '',
        weekly_discount_percent: '0',
        monthly_discount_percent: '0',
        cleaning_fee: '0',
        service_fee: '0',
        extra_guest_fee: '0',
        extra_guest_threshold: '0',
        security_deposit_amount: '0',
        vat_inclusive_exclusive: 'exclusive',
        vat_percentage: '0',
        is_instant_book: false,
        instant_book_criteria: '',
        min_nights: '1',
        max_nights: '',
        preparation_time_days: '0',
        check_in_from: '14:00',
        check_in_until: '23:00',
        check_out_by: '11:00',
        blackout_dates: [],
        allow_children: true,
        allow_infants: true,
        allow_pets: false,
        allow_smoking: false,
        allow_events: false,
        quiet_hours_start: '',
        quiet_hours_end: '',
        max_guests_for_events: '',
        house_rules: '',
        cancellation_policy: '',
        check_in_policy: '',
        damage_policy: '',
        additional_fees_description: '',
        amenities: [],
        has_wifi: false,
        has_parking: false,
        has_air_conditioning: false,
        has_heating: false,
        has_kitchen: false,
        has_pool: false,
        has_gym: false,
        smoke_detector_present: false,
        carbon_monoxide_detector_present: false,
        fire_extinguisher_present: false,
        first_aid_kit_present: false,
        emergency_exit_info: '',
        local_emergency_numbers: [],
        safety_notes: '',
        registration_number: '',
        business_license_number: '',
        compliance_notes: '',
        images: [],
        primary_image: '',
        check_in_instructions: '',
        check_out_instructions: '',
        direction_notes: '',
        self_check_in_type: '',
        self_check_in_instructions: '',
        manager_name: '',
        manager_reference_code: '',
        contact_phone: '',
        contact_email: '',
        on_site_contact_name: '',
        on_site_contact_phone: '',
        cleaning_company_id: '',
        cleaning_schedule_notes: '',
        notes_for_internal_review: ''
      });
      setActiveTab('basic');
    }
  }, [property, isOpen]);

  // Common property types
  const propertyTypes = [
    'Apartment', 'House', 'Cabin', 'Hut', 'Villa', 'Cottage', 
    'Studio', 'Loft', 'Townhouse', 'Condominium', 'Bungalow', 'Other'
  ];

  const rentalTypes = [
    'Entire Place', 'Private Room', 'Shared Room', 'Hotel Room', 'Other'
  ];

  const sizeUnits = ['sqft', 'sqm', 'acres'];

  const selfCheckInTypes = [
    'keypad', 'lockbox', 'smart_lock', 'host', 'concierge', 'other'
  ];

  // Update full address display when location fields change
  useEffect(() => {
    const addressParts = [
      formData.street_line_1,
      formData.street_line_2,
      formData.building_name,
      formData.unit_number,
      formData.suburb,
      formData.city,
      formData.state,
      formData.postcode,
      formData.country
    ].filter(Boolean);
    
    if (addressParts.length > 0) {
      setFormData(prev => ({
        ...prev,
        full_address_display: addressParts.join(', ')
      }));
    }
  }, [
    formData.street_line_1, formData.street_line_2, formData.building_name,
    formData.unit_number, formData.suburb, formData.city, formData.state,
    formData.postcode, formData.country
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.property_name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Property name is required',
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
      // Prepare data for insertion
      const propertyData: any = {
        brand_id: profile.brand_id,
        user_id: profile.id,
        property_name: formData.property_name,
        title: formData.title || null,
        description: formData.description || null,
        property_type: formData.property_type || null,
        rental_type: formData.rental_type || null,
        is_featured: formData.is_featured,
        internal_notes: formData.internal_notes || null,
        
        // Location
        country: formData.country || null,
        state: formData.state || null,
        city: formData.city || null,
        suburb: formData.suburb || null,
        postcode: formData.postcode || null,
        street_line_1: formData.street_line_1 || null,
        street_line_2: formData.street_line_2 || null,
        building_name: formData.building_name || null,
        floor_number: formData.floor_number || null,
        unit_number: formData.unit_number || null,
        full_address_display: formData.full_address_display || null,
        is_exact_location_hidden: formData.is_exact_location_hidden,
        
        // Property Details
        max_guests: formData.max_guests ? parseInt(formData.max_guests) : null,
        bedrooms: formData.bedrooms ? parseInt(formData.bedrooms) : null,
        beds: formData.beds ? parseInt(formData.beds) : null,
        bathrooms: formData.bathrooms ? parseFloat(formData.bathrooms) : null,
        property_size: formData.property_size ? parseFloat(formData.property_size) : null,
        property_size_unit: formData.property_size_unit || null,
        floor_count: formData.floor_count ? parseInt(formData.floor_count) : null,
        has_elevator: formData.has_elevator,
        layout_details: formData.layout_details || null,
        
        // Pricing
        currency: formData.currency,
        base_nightly_rate: formData.base_nightly_rate ? parseFloat(formData.base_nightly_rate) : null,
        weekend_nightly_rate: formData.weekend_nightly_rate ? parseFloat(formData.weekend_nightly_rate) : null,
        weekly_discount_percent: parseFloat(formData.weekly_discount_percent) || 0,
        monthly_discount_percent: parseFloat(formData.monthly_discount_percent) || 0,
        cleaning_fee: parseFloat(formData.cleaning_fee) || 0,
        service_fee: parseFloat(formData.service_fee) || 0,
        extra_guest_fee: parseFloat(formData.extra_guest_fee) || 0,
        extra_guest_threshold: parseInt(formData.extra_guest_threshold) || 0,
        security_deposit_amount: parseFloat(formData.security_deposit_amount) || 0,
        vat_inclusive_exclusive: formData.vat_inclusive_exclusive || null,
        vat_percentage: parseFloat(formData.vat_percentage) || 0,
        
        // Booking Settings
        is_instant_book: formData.is_instant_book,
        instant_book_criteria: formData.instant_book_criteria || null,
        min_nights: parseInt(formData.min_nights) || 1,
        max_nights: formData.max_nights ? parseInt(formData.max_nights) : null,
        preparation_time_days: parseInt(formData.preparation_time_days) || 0,
        check_in_from: formData.check_in_from || null,
        check_in_until: formData.check_in_until || null,
        check_out_by: formData.check_out_by || null,
        blackout_dates: formData.blackout_dates.length > 0 ? formData.blackout_dates : [],
        
        // Guest Policies
        allow_children: formData.allow_children,
        allow_infants: formData.allow_infants,
        allow_pets: formData.allow_pets,
        allow_smoking: formData.allow_smoking,
        allow_events: formData.allow_events,
        quiet_hours_start: formData.quiet_hours_start || null,
        quiet_hours_end: formData.quiet_hours_end || null,
        max_guests_for_events: formData.max_guests_for_events ? parseInt(formData.max_guests_for_events) : null,
        
        // Policies
        house_rules: formData.house_rules || null,
        cancellation_policy: formData.cancellation_policy || null,
        check_in_policy: formData.check_in_policy || null,
        damage_policy: formData.damage_policy || null,
        additional_fees_description: formData.additional_fees_description || null,
        
        // Amenities
        amenities: formData.amenities,
        has_wifi: formData.has_wifi,
        has_parking: formData.has_parking,
        has_air_conditioning: formData.has_air_conditioning,
        has_heating: formData.has_heating,
        has_kitchen: formData.has_kitchen,
        has_pool: formData.has_pool,
        has_gym: formData.has_gym,
        
        // Safety
        smoke_detector_present: formData.smoke_detector_present,
        carbon_monoxide_detector_present: formData.carbon_monoxide_detector_present,
        fire_extinguisher_present: formData.fire_extinguisher_present,
        first_aid_kit_present: formData.first_aid_kit_present,
        emergency_exit_info: formData.emergency_exit_info || null,
        local_emergency_numbers: formData.local_emergency_numbers,
        safety_notes: formData.safety_notes || null,
        
        // Compliance
        registration_number: formData.registration_number || null,
        business_license_number: formData.business_license_number || null,
        compliance_notes: formData.compliance_notes || null,
        
        // Media
        images: formData.images,
        primary_image: formData.primary_image || null,
        
        // Check-in
        check_in_instructions: formData.check_in_instructions || null,
        check_out_instructions: formData.check_out_instructions || null,
        direction_notes: formData.direction_notes || null,
        self_check_in_type: formData.self_check_in_type || null,
        self_check_in_instructions: formData.self_check_in_instructions || null,
        
        // Management
        manager_name: formData.manager_name || null,
        manager_reference_code: formData.manager_reference_code || null,
        contact_phone: formData.contact_phone || null,
        contact_email: formData.contact_email || null,
        on_site_contact_name: formData.on_site_contact_name || null,
        on_site_contact_phone: formData.on_site_contact_phone || null,
        cleaning_company_id: formData.cleaning_company_id || null,
        cleaning_schedule_notes: formData.cleaning_schedule_notes || null,
        notes_for_internal_review: formData.notes_for_internal_review || null
      };

      let data, error;

      if (isEditMode && property?.id) {
        // Update existing property
        const { data: updateData, error: updateError } = await (supabase as any)
          .from('properties')
          .update(propertyData)
          .eq('id', property.id)
          .select()
          .single();

        data = updateData;
        error = updateError;

        if (error) {
          console.error('Error updating property:', error);
          toast({
            title: 'Error',
            description: error.message || 'Failed to update property',
            variant: 'destructive'
          });
          return;
        }

        toast({
          title: 'Success',
          description: 'Property updated successfully',
        });
      } else {
        // Create new property
        const { data: insertData, error: insertError } = await (supabase as any)
          .from('properties')
          .insert([propertyData])
          .select()
          .single();

        data = insertData;
        error = insertError;

        if (error) {
          console.error('Error creating property:', error);
          toast({
            title: 'Error',
            description: error.message || 'Failed to create property',
            variant: 'destructive'
          });
          return;
        }

        toast({
          title: 'Success',
          description: 'Property created successfully',
        });
      }

      onSuccess();
      onClose();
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

  const addAmenity = () => {
    if (amenityInput.trim() && !formData.amenities.includes(amenityInput.trim())) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, amenityInput.trim()]
      }));
      setAmenityInput('');
    }
  };

  const removeAmenity = (amenity: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter(a => a !== amenity)
    }));
  };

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
            {isEditMode ? 'Edit Property' : 'Add New Property'}
          </DialogTitle>
          {!isMobile && (
            <DialogDescription>
              {isEditMode 
                ? 'Update the property details below. Fields marked with * are required.'
                : 'Fill in the property details below. Fields marked with * are required.'
              }
            </DialogDescription>
          )}
        </DialogHeader>

        <form onSubmit={handleSubmit} className={isMobile ? "space-y-6 px-4 pb-6" : "space-y-6"}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className={isMobile ? "grid w-full grid-cols-3" : "grid w-full grid-cols-6"}>
              <TabsTrigger value="basic" className="text-xs">
                <Home className="w-3 h-3 mr-1" />
                Basic
              </TabsTrigger>
              <TabsTrigger value="location" className="text-xs">
                <MapPin className="w-3 h-3 mr-1" />
                Location
              </TabsTrigger>
              <TabsTrigger value="pricing" className="text-xs">
                <DollarSign className="w-3 h-3 mr-1" />
                Pricing
              </TabsTrigger>
              <TabsTrigger value="details" className="text-xs">
                <Settings className="w-3 h-3 mr-1" />
                Details
              </TabsTrigger>
              <TabsTrigger value="policies" className="text-xs">
                <FileText className="w-3 h-3 mr-1" />
                Policies
              </TabsTrigger>
              <TabsTrigger value="management" className="text-xs">
                <Shield className="w-3 h-3 mr-1" />
                Management
              </TabsTrigger>
            </TabsList>

            {/* Basic Information Tab */}
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={Home} title="Basic Information" />
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Property Name"
                      name="property_name"
                      value={formData.property_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, property_name: e.target.value }))}
                      required
                      placeholder="e.g., Single bedroom hut"
                      icon={Home}
                    />
                    <ModernInput
                      label="Title"
                      name="title"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Short title for listings"
                    />
                  </div>

                  <div>
                    <label htmlFor="description" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                      Description
                    </label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      rows={4}
                      placeholder="Describe your property..."
                      className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernSelect
                      label="Property Type"
                      options={propertyTypes.map(type => ({ value: type, label: type }))}
                      value={formData.property_type}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, property_type: value }))}
                      placeholder="Select property type"
                    />
                    <ModernSelect
                      label="Rental Type"
                      options={rentalTypes.map(type => ({ value: type, label: type }))}
                      value={formData.rental_type}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, rental_type: value }))}
                      placeholder="Select rental type"
                    />
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    <Switch
                      id="is_featured"
                      checked={formData.is_featured}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_featured: checked }))}
                    />
                    <Label htmlFor="is_featured" className="text-sm font-semibold text-gray-600">Feature this property</Label>
                  </div>

                  <div>
                    <label htmlFor="internal_notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                      Internal Notes
                    </label>
                    <Textarea
                      id="internal_notes"
                      value={formData.internal_notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, internal_notes: e.target.value }))}
                      rows={2}
                      placeholder="Private notes (not visible to guests)"
                      className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Location Tab */}
            <TabsContent value="location" className="space-y-4 mt-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={MapPin} title="Location Details" />
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Country"
                      name="country"
                      value={formData.country}
                      onChange={(e) => setFormData(prev => ({ ...prev, country: e.target.value }))}
                      placeholder="UK"
                      icon={MapPin}
                    />
                    <ModernInput
                      label="State/Province"
                      name="state"
                      value={formData.state}
                      onChange={(e) => setFormData(prev => ({ ...prev, state: e.target.value }))}
                      placeholder="e.g., Wales"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="City"
                      name="city"
                      value={formData.city}
                      onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                      placeholder="e.g., Pencararn"
                      icon={MapPin}
                    />
                    <ModernInput
                      label="Suburb/Area"
                      name="suburb"
                      value={formData.suburb}
                      onChange={(e) => setFormData(prev => ({ ...prev, suburb: e.target.value }))}
                      placeholder="Suburb or area name"
                    />
                  </div>

                  <ModernInput
                    label="Street Address Line 1"
                    name="street_line_1"
                    value={formData.street_line_1}
                    onChange={(e) => setFormData(prev => ({ ...prev, street_line_1: e.target.value }))}
                    placeholder="Street address"
                    icon={MapPin}
                  />

                  <ModernInput
                    label="Street Address Line 2"
                    name="street_line_2"
                    value={formData.street_line_2}
                    onChange={(e) => setFormData(prev => ({ ...prev, street_line_2: e.target.value }))}
                    placeholder="Apartment, suite, etc. (optional)"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <ModernInput
                      label="Building Name"
                      name="building_name"
                      value={formData.building_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, building_name: e.target.value }))}
                      placeholder="Building name"
                    />
                    <ModernInput
                      label="Floor Number"
                      name="floor_number"
                      value={formData.floor_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, floor_number: e.target.value }))}
                      placeholder="Floor"
                    />
                    <ModernInput
                      label="Unit Number"
                      name="unit_number"
                      value={formData.unit_number}
                      onChange={(e) => setFormData(prev => ({ ...prev, unit_number: e.target.value }))}
                      placeholder="Unit/Apt number"
                    />
                  </div>

                  <ModernInput
                    label="Postal Code"
                    name="postcode"
                    value={formData.postcode}
                    onChange={(e) => setFormData(prev => ({ ...prev, postcode: e.target.value }))}
                    placeholder="Postal/ZIP code"
                  />

                  <ModernInput
                    label="Full Address Display"
                    name="full_address_display"
                    value={formData.full_address_display}
                    onChange={() => {}}
                    readOnly
                    placeholder="Auto-generated from address fields"
                  />

                  <div className="flex items-center space-x-2 ml-4">
                    <Switch
                      id="is_exact_location_hidden"
                      checked={formData.is_exact_location_hidden}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_exact_location_hidden: checked }))}
                    />
                    <Label htmlFor="is_exact_location_hidden" className="text-sm font-semibold text-gray-600">Hide exact location from guests</Label>
                  </div>

                  <Separator />

                  <div>
                    <label htmlFor="direction_notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                      Direction Notes
                    </label>
                    <Textarea
                      id="direction_notes"
                      value={formData.direction_notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, direction_notes: e.target.value }))}
                      rows={3}
                      placeholder="Additional directions or landmarks to help guests find the property"
                      className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing" className="space-y-4 mt-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={DollarSign} title="Pricing & Fees" />
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernSelect
                      label="Currency"
                      options={[
                        { value: 'GBP', label: 'GBP (£)' },
                        { value: 'USD', label: 'USD ($)' },
                        { value: 'EUR', label: 'EUR (€)' }
                      ]}
                      value={formData.currency}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, currency: value }))}
                      placeholder="Select currency"
                    />
                    <ModernInput
                      label="Base Nightly Rate"
                      name="base_nightly_rate"
                      type="number"
                      value={formData.base_nightly_rate}
                      onChange={(e) => setFormData(prev => ({ ...prev, base_nightly_rate: e.target.value }))}
                      placeholder="0.00"
                      required
                      icon={DollarSign}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Weekend Nightly Rate"
                      name="weekend_nightly_rate"
                      type="number"
                      value={formData.weekend_nightly_rate}
                      onChange={(e) => setFormData(prev => ({ ...prev, weekend_nightly_rate: e.target.value }))}
                      placeholder="Leave empty to use base rate"
                      icon={DollarSign}
                    />
                    <ModernInput
                      label="Security Deposit"
                      name="security_deposit_amount"
                      type="number"
                      value={formData.security_deposit_amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, security_deposit_amount: e.target.value }))}
                      placeholder="0.00"
                      icon={DollarSign}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Cleaning Fee"
                      name="cleaning_fee"
                      type="number"
                      value={formData.cleaning_fee}
                      onChange={(e) => setFormData(prev => ({ ...prev, cleaning_fee: e.target.value }))}
                      placeholder="0.00"
                      icon={DollarSign}
                    />
                    <ModernInput
                      label="Service Fee"
                      name="service_fee"
                      type="number"
                      value={formData.service_fee}
                      onChange={(e) => setFormData(prev => ({ ...prev, service_fee: e.target.value }))}
                      placeholder="0.00"
                      icon={DollarSign}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Extra Guest Fee"
                      name="extra_guest_fee"
                      type="number"
                      value={formData.extra_guest_fee}
                      onChange={(e) => setFormData(prev => ({ ...prev, extra_guest_fee: e.target.value }))}
                      placeholder="0.00"
                      icon={DollarSign}
                    />
                    <ModernInput
                      label="Extra Guest Threshold"
                      name="extra_guest_threshold"
                      type="number"
                      value={formData.extra_guest_threshold}
                      onChange={(e) => setFormData(prev => ({ ...prev, extra_guest_threshold: e.target.value }))}
                      placeholder="Number of guests included"
                    />
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernInput
                      label="Weekly Discount (%)"
                      name="weekly_discount_percent"
                      type="number"
                      value={formData.weekly_discount_percent}
                      onChange={(e) => setFormData(prev => ({ ...prev, weekly_discount_percent: e.target.value }))}
                      placeholder="0"
                      icon={DollarSign}
                    />
                    <ModernInput
                      label="Monthly Discount (%)"
                      name="monthly_discount_percent"
                      type="number"
                      value={formData.monthly_discount_percent}
                      onChange={(e) => setFormData(prev => ({ ...prev, monthly_discount_percent: e.target.value }))}
                      placeholder="0"
                      icon={DollarSign}
                    />
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModernSelect
                      label="VAT Type"
                      options={[
                        { value: 'inclusive', label: 'Inclusive' },
                        { value: 'exclusive', label: 'Exclusive' }
                      ]}
                      value={formData.vat_inclusive_exclusive}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, vat_inclusive_exclusive: value }))}
                      placeholder="Select VAT type"
                    />
                    <ModernInput
                      label="VAT Percentage"
                      name="vat_percentage"
                      type="number"
                      value={formData.vat_percentage}
                      onChange={(e) => setFormData(prev => ({ ...prev, vat_percentage: e.target.value }))}
                      placeholder="0"
                      icon={DollarSign}
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Details Tab */}
            <TabsContent value="details" className="space-y-4 mt-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-lg border border-gray-200 p-6">
                <ModernCardHeader icon={Settings} title="Property Details" />
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <ModernInput
                      label="Max Guests"
                      name="max_guests"
                      type="number"
                      value={formData.max_guests}
                      onChange={(e) => setFormData(prev => ({ ...prev, max_guests: e.target.value }))}
                      placeholder="0"
                    />
                    <ModernInput
                      label="Bedrooms"
                      name="bedrooms"
                      type="number"
                      value={formData.bedrooms}
                      onChange={(e) => setFormData(prev => ({ ...prev, bedrooms: e.target.value }))}
                      placeholder="0"
                    />
                    <ModernInput
                      label="Beds"
                      name="beds"
                      type="number"
                      value={formData.beds}
                      onChange={(e) => setFormData(prev => ({ ...prev, beds: e.target.value }))}
                      placeholder="0"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <ModernInput
                      label="Bathrooms"
                      name="bathrooms"
                      type="number"
                      value={formData.bathrooms}
                      onChange={(e) => setFormData(prev => ({ ...prev, bathrooms: e.target.value }))}
                      placeholder="0"
                    />
                    <ModernInput
                      label="Property Size"
                      name="property_size"
                      type="number"
                      value={formData.property_size}
                      onChange={(e) => setFormData(prev => ({ ...prev, property_size: e.target.value }))}
                      placeholder="0"
                    />
                    <ModernSelect
                      label="Size Unit"
                      options={sizeUnits.map(unit => ({ value: unit, label: unit }))}
                      value={formData.property_size_unit}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, property_size_unit: value }))}
                      placeholder="Select size unit"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="floor_count">Floor Count</Label>
                      <Input
                        id="floor_count"
                        type="number"
                        value={formData.floor_count}
                        onChange={(e) => setFormData(prev => ({ ...prev, floor_count: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                    <div className="flex items-center space-x-2 pt-8">
                      <Switch
                        id="has_elevator"
                        checked={formData.has_elevator}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_elevator: checked }))}
                      />
                      <Label htmlFor="has_elevator">Has Elevator</Label>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="layout_details">Layout Details</Label>
                    <Textarea
                      id="layout_details"
                      value={formData.layout_details}
                      onChange={(e) => setFormData(prev => ({ ...prev, layout_details: e.target.value }))}
                      rows={3}
                      placeholder="Describe the layout, room arrangement, etc."
                    />
                  </div>

                  <Separator />

                  <div>
                    <Label>Amenities</Label>
                    <div className="flex gap-2 mb-2">
                      <Input
                        value={amenityInput}
                        onChange={(e) => setAmenityInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAmenity())}
                        placeholder="Add amenity"
                      />
                      <Button type="button" onClick={addAmenity} size="sm">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.amenities.map((amenity, idx) => (
                        <div key={idx} className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-md">
                          <span className="text-sm">{amenity}</span>
                          <button
                            type="button"
                            onClick={() => removeAmenity(amenity)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_wifi"
                        checked={formData.has_wifi}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_wifi: checked }))}
                      />
                      <Label htmlFor="has_wifi">WiFi</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_parking"
                        checked={formData.has_parking}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_parking: checked }))}
                      />
                      <Label htmlFor="has_parking">Parking</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_air_conditioning"
                        checked={formData.has_air_conditioning}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_air_conditioning: checked }))}
                      />
                      <Label htmlFor="has_air_conditioning">Air Conditioning</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_heating"
                        checked={formData.has_heating}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_heating: checked }))}
                      />
                      <Label htmlFor="has_heating">Heating</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_kitchen"
                        checked={formData.has_kitchen}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_kitchen: checked }))}
                      />
                      <Label htmlFor="has_kitchen">Kitchen</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_pool"
                        checked={formData.has_pool}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_pool: checked }))}
                      />
                      <Label htmlFor="has_pool">Pool</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="has_gym"
                        checked={formData.has_gym}
                        onCheckedChange={(checked) => setFormData(prev => ({ ...prev, has_gym: checked }))}
                      />
                      <Label htmlFor="has_gym">Gym</Label>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <Label>Safety Features</Label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="smoke_detector_present"
                          checked={formData.smoke_detector_present}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, smoke_detector_present: checked }))}
                        />
                        <Label htmlFor="smoke_detector_present">Smoke Detector</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="carbon_monoxide_detector_present"
                          checked={formData.carbon_monoxide_detector_present}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, carbon_monoxide_detector_present: checked }))}
                        />
                        <Label htmlFor="carbon_monoxide_detector_present">CO Detector</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="fire_extinguisher_present"
                          checked={formData.fire_extinguisher_present}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, fire_extinguisher_present: checked }))}
                        />
                        <Label htmlFor="fire_extinguisher_present">Fire Extinguisher</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="first_aid_kit_present"
                          checked={formData.first_aid_kit_present}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, first_aid_kit_present: checked }))}
                        />
                        <Label htmlFor="first_aid_kit_present">First Aid Kit</Label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="emergency_exit_info">Emergency Exit Information</Label>
                    <Textarea
                      id="emergency_exit_info"
                      value={formData.emergency_exit_info}
                      onChange={(e) => setFormData(prev => ({ ...prev, emergency_exit_info: e.target.value }))}
                      rows={2}
                      placeholder="Emergency exit locations and procedures"
                    />
                  </div>

                  <div>
                    <label htmlFor="safety_notes" className="block text-sm font-semibold text-gray-600 mb-2 ml-4">
                      Safety Notes
                    </label>
                    <Textarea
                      id="safety_notes"
                      value={formData.safety_notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, safety_notes: e.target.value }))}
                      rows={2}
                      placeholder="Additional safety information"
                      className="w-full p-4 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-400 focus:border-transparent resize-none"
                    />
                  </div>
                </div>
              </div>

              <Card className="mt-4">
                <CardHeader>
                  <CardTitle className="text-lg">Booking Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_instant_book"
                      checked={formData.is_instant_book}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_instant_book: checked }))}
                    />
                    <Label htmlFor="is_instant_book">Enable Instant Booking</Label>
                  </div>

                  {formData.is_instant_book && (
                    <div>
                      <Label htmlFor="instant_book_criteria">Instant Book Criteria</Label>
                      <Textarea
                        id="instant_book_criteria"
                        value={formData.instant_book_criteria}
                        onChange={(e) => setFormData(prev => ({ ...prev, instant_book_criteria: e.target.value }))}
                        rows={2}
                        placeholder="Criteria for instant booking approval"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="min_nights">Minimum Nights</Label>
                      <Input
                        id="min_nights"
                        type="number"
                        value={formData.min_nights}
                        onChange={(e) => setFormData(prev => ({ ...prev, min_nights: e.target.value }))}
                        placeholder="1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="max_nights">Maximum Nights</Label>
                      <Input
                        id="max_nights"
                        type="number"
                        value={formData.max_nights}
                        onChange={(e) => setFormData(prev => ({ ...prev, max_nights: e.target.value }))}
                        placeholder="No limit"
                      />
                    </div>
                    <div>
                      <Label htmlFor="preparation_time_days">Preparation Time (Days)</Label>
                      <Input
                        id="preparation_time_days"
                        type="number"
                        value={formData.preparation_time_days}
                        onChange={(e) => setFormData(prev => ({ ...prev, preparation_time_days: e.target.value }))}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="check_in_from">Check-in From</Label>
                      <Input
                        id="check_in_from"
                        type="time"
                        value={formData.check_in_from}
                        onChange={(e) => setFormData(prev => ({ ...prev, check_in_from: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="check_in_until">Check-in Until</Label>
                      <Input
                        id="check_in_until"
                        type="time"
                        value={formData.check_in_until}
                        onChange={(e) => setFormData(prev => ({ ...prev, check_in_until: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="check_out_by">Check-out By</Label>
                      <Input
                        id="check_out_by"
                        type="time"
                        value={formData.check_out_by}
                        onChange={(e) => setFormData(prev => ({ ...prev, check_out_by: e.target.value }))}
                      />
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <Label>Guest Policies</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allow_children"
                          checked={formData.allow_children}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_children: checked }))}
                        />
                        <Label htmlFor="allow_children">Allow Children</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allow_infants"
                          checked={formData.allow_infants}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_infants: checked }))}
                        />
                        <Label htmlFor="allow_infants">Allow Infants</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allow_pets"
                          checked={formData.allow_pets}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_pets: checked }))}
                        />
                        <Label htmlFor="allow_pets">Allow Pets</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allow_smoking"
                          checked={formData.allow_smoking}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_smoking: checked }))}
                        />
                        <Label htmlFor="allow_smoking">Allow Smoking</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="allow_events"
                          checked={formData.allow_events}
                          onCheckedChange={(checked) => setFormData(prev => ({ ...prev, allow_events: checked }))}
                        />
                        <Label htmlFor="allow_events">Allow Events</Label>
                      </div>
                    </div>
                  </div>

                  {formData.allow_events && (
                    <div>
                      <Label htmlFor="max_guests_for_events">Max Guests for Events</Label>
                      <Input
                        id="max_guests_for_events"
                        type="number"
                        value={formData.max_guests_for_events}
                        onChange={(e) => setFormData(prev => ({ ...prev, max_guests_for_events: e.target.value }))}
                        placeholder="Maximum event capacity"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="quiet_hours_start">Quiet Hours Start</Label>
                      <Input
                        id="quiet_hours_start"
                        type="time"
                        value={formData.quiet_hours_start}
                        onChange={(e) => setFormData(prev => ({ ...prev, quiet_hours_start: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="quiet_hours_end">Quiet Hours End</Label>
                      <Input
                        id="quiet_hours_end"
                        type="time"
                        value={formData.quiet_hours_end}
                        onChange={(e) => setFormData(prev => ({ ...prev, quiet_hours_end: e.target.value }))}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Policies Tab */}
            <TabsContent value="policies" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Policies & Rules</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="house_rules">House Rules</Label>
                    <Textarea
                      id="house_rules"
                      value={formData.house_rules}
                      onChange={(e) => setFormData(prev => ({ ...prev, house_rules: e.target.value }))}
                      rows={4}
                      placeholder="List the house rules for guests..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="cancellation_policy">Cancellation Policy</Label>
                    <Textarea
                      id="cancellation_policy"
                      value={formData.cancellation_policy}
                      onChange={(e) => setFormData(prev => ({ ...prev, cancellation_policy: e.target.value }))}
                      rows={4}
                      placeholder="Describe your cancellation policy..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="check_in_policy">Check-in Policy</Label>
                    <Textarea
                      id="check_in_policy"
                      value={formData.check_in_policy}
                      onChange={(e) => setFormData(prev => ({ ...prev, check_in_policy: e.target.value }))}
                      rows={3}
                      placeholder="Check-in requirements and procedures..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="damage_policy">Damage Policy</Label>
                    <Textarea
                      id="damage_policy"
                      value={formData.damage_policy}
                      onChange={(e) => setFormData(prev => ({ ...prev, damage_policy: e.target.value }))}
                      rows={3}
                      placeholder="Policy regarding damages and security deposits..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="additional_fees_description">Additional Fees Description</Label>
                    <Textarea
                      id="additional_fees_description"
                      value={formData.additional_fees_description}
                      onChange={(e) => setFormData(prev => ({ ...prev, additional_fees_description: e.target.value }))}
                      rows={2}
                      placeholder="Describe any additional fees that may apply..."
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Check-in Instructions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="check_in_instructions">Check-in Instructions</Label>
                    <Textarea
                      id="check_in_instructions"
                      value={formData.check_in_instructions}
                      onChange={(e) => setFormData(prev => ({ ...prev, check_in_instructions: e.target.value }))}
                      rows={4}
                      placeholder="Detailed check-in instructions for guests..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="check_out_instructions">Check-out Instructions</Label>
                    <Textarea
                      id="check_out_instructions"
                      value={formData.check_out_instructions}
                      onChange={(e) => setFormData(prev => ({ ...prev, check_out_instructions: e.target.value }))}
                      rows={4}
                      placeholder="Check-out procedures and requirements..."
                    />
                  </div>

                  <div>
                    <Label htmlFor="self_check_in_type">Self Check-in Type</Label>
                    <Select 
                      value={formData.self_check_in_type} 
                      onValueChange={(value) => setFormData(prev => ({ ...prev, self_check_in_type: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select check-in type" />
                      </SelectTrigger>
                      <SelectContent>
                        {selfCheckInTypes.map(type => (
                          <SelectItem key={type} value={type}>
                            {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {formData.self_check_in_type && (
                    <div>
                      <Label htmlFor="self_check_in_instructions">Self Check-in Instructions</Label>
                      <Textarea
                        id="self_check_in_instructions"
                        value={formData.self_check_in_instructions}
                        onChange={(e) => setFormData(prev => ({ ...prev, self_check_in_instructions: e.target.value }))}
                        rows={4}
                        placeholder="Instructions for self check-in (keypad code, lockbox location, etc.)..."
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Compliance & Registration</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="registration_number">Registration Number</Label>
                      <Input
                        id="registration_number"
                        value={formData.registration_number}
                        onChange={(e) => setFormData(prev => ({ ...prev, registration_number: e.target.value }))}
                        placeholder="Property registration number"
                      />
                    </div>
                    <div>
                      <Label htmlFor="business_license_number">Business License Number</Label>
                      <Input
                        id="business_license_number"
                        value={formData.business_license_number}
                        onChange={(e) => setFormData(prev => ({ ...prev, business_license_number: e.target.value }))}
                        placeholder="Business license number"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="compliance_notes">Compliance Notes</Label>
                    <Textarea
                      id="compliance_notes"
                      value={formData.compliance_notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, compliance_notes: e.target.value }))}
                      rows={3}
                      placeholder="Compliance and regulatory notes..."
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Management Tab */}
            <TabsContent value="management" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Contact Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="manager_name">Manager Name</Label>
                      <Input
                        id="manager_name"
                        value={formData.manager_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, manager_name: e.target.value }))}
                        placeholder="Property manager name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="manager_reference_code">Manager Reference Code</Label>
                      <Input
                        id="manager_reference_code"
                        value={formData.manager_reference_code}
                        onChange={(e) => setFormData(prev => ({ ...prev, manager_reference_code: e.target.value }))}
                        placeholder="Reference code"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="contact_phone">Contact Phone</Label>
                      <Input
                        id="contact_phone"
                        type="tel"
                        value={formData.contact_phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                        placeholder="+44 123 456 7890"
                      />
                    </div>
                    <div>
                      <Label htmlFor="contact_email">Contact Email</Label>
                      <Input
                        id="contact_email"
                        type="email"
                        value={formData.contact_email}
                        onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                        placeholder="contact@example.com"
                      />
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="on_site_contact_name">On-Site Contact Name</Label>
                      <Input
                        id="on_site_contact_name"
                        value={formData.on_site_contact_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, on_site_contact_name: e.target.value }))}
                        placeholder="On-site contact person"
                      />
                    </div>
                    <div>
                      <Label htmlFor="on_site_contact_phone">On-Site Contact Phone</Label>
                      <Input
                        id="on_site_contact_phone"
                        type="tel"
                        value={formData.on_site_contact_phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, on_site_contact_phone: e.target.value }))}
                        placeholder="+44 123 456 7890"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Cleaning Management</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="cleaning_company_id">Cleaning Company ID</Label>
                    <Input
                      id="cleaning_company_id"
                      value={formData.cleaning_company_id}
                      onChange={(e) => setFormData(prev => ({ ...prev, cleaning_company_id: e.target.value }))}
                      placeholder="Cleaning company reference"
                    />
                  </div>

                  <div>
                    <Label htmlFor="cleaning_schedule_notes">Cleaning Schedule Notes</Label>
                    <Textarea
                      id="cleaning_schedule_notes"
                      value={formData.cleaning_schedule_notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, cleaning_schedule_notes: e.target.value }))}
                      rows={3}
                      placeholder="Notes about cleaning schedule and requirements..."
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Internal Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>
                    <Label htmlFor="notes_for_internal_review">Notes for Internal Review</Label>
                    <Textarea
                      id="notes_for_internal_review"
                      value={formData.notes_for_internal_review}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes_for_internal_review: e.target.value }))}
                      rows={4}
                      placeholder="Internal notes and review comments..."
                    />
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
              {loading 
                ? (isEditMode ? 'Updating...' : 'Creating...') 
                : (isEditMode ? 'Update Property' : 'Create Property')
              }
            </ModernButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

