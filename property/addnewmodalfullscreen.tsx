"use client";

import React, { useState, useEffect, useRef } from 'react';
import { 
  X, ChevronLeft, ChevronRight, Home, Building, Warehouse, 
  Coffee, Anchor, Tent, Castle, Container, 
  Globe, BedDouble, Users, Bath, MapPin, 
  Wifi, Car, Wind, Snowflake, Utensils, Tv, 
  Camera, DollarSign, ShieldAlert, CheckCircle2,
  AlertCircle, FileText, Plus, Minus,
  DoorOpen, Building2, Ruler, Settings, Dumbbell, Waves,
  Shirt, Briefcase, Sun, Flame, Monitor,
  Accessibility, Baby, Trees, Key, Refrigerator,
  Zap, Droplets, ParkingCircle, Calendar, Clock,
  Cigarette, PartyPopper, Moon, Dog, Scale, 
  FileWarning, LogOut, Lock, Phone, Mail, User, Briefcase as BriefcaseIcon, ClipboardList,
  Check, Sparkles, Trash2
} from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { CURRENCY_OPTIONS, CURRENCY_SYMBOLS } from '@/contexts/CurrencyContext';

// --- Helper Components (Defined before constants to avoid ReferenceError) ---

// Mock Icons for Check-in (replacing placeholder components with robust versions)
const BoxIcon = ({ className, size = 24 }: { className?: string; size?: number }) => (
  <div 
    className={`border-2 border-current rounded flex items-center justify-center ${className}`} 
    style={{ width: size, height: size }}
  >
    <Key size={size * 0.5} />
  </div>
);

const UserIcon = (props: any) => <Users {...props} />;

const Counter = ({ label, subLabel = "", value, onChange, min = 0 }: { label: string; subLabel?: string; value: number; onChange: (v: number) => void; min?: number }) => (
  <div className="flex items-center justify-between py-6 border-b border-gray-100 last:border-0">
    <div className="flex flex-col">
      <span className="text-gray-900 text-lg font-medium">{label}</span>
      {subLabel && <span className="text-gray-500 text-sm">{subLabel}</span>}
    </div>
    <div className="flex items-center gap-4">
      <button 
        onClick={() => onChange(Math.max(min, value - 1))}
        className={`w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center transition-colors ${value <= min ? 'opacity-20 cursor-not-allowed' : 'hover:border-black text-gray-600'}`}
        disabled={value <= min}
      >
        <Minus size={14} />
      </button>
      <span className="w-6 text-center text-gray-900 font-medium">{value}</span>
      <button 
        onClick={() => onChange(value + 1)}
        className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black text-gray-600 transition-colors"
      >
        <Plus size={14} />
      </button>
    </div>
  </div>
);

const Input = ({ label, value, onChange, placeholder, type = "text", prefix = null }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; prefix?: React.ReactNode | null }) => (
  <div className="mb-6">
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{label}</label>
    <div className="relative">
      {prefix && (
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">{prefix}</span>
      )}
      <input 
        type={type}
        className={`w-full p-4 ${prefix ? 'pl-8' : ''} border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all`}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  </div>
);

const TextArea = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) => (
  <div className="mb-6">
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{label}</label>
    <textarea 
      className="w-full p-4 border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all h-32 resize-none"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const SmallInput = ({ label, value, onChange, placeholder, type = "number", suffix }: { label: string; value: string | number; onChange: (v: string) => void; placeholder?: string; type?: string; suffix?: string }) => (
  <div className="mb-4">
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{label}</label>
    <div className="relative">
      <input 
        type={type}
        className="w-full p-3 border border-gray-300 rounded-2xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-black transition-all"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {suffix && (
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-medium">{suffix}</span>
      )}
    </div>
  </div>
);

// --- Types & Data Structures ---

// MERGED LIST: Original Airbnb Categories + User Specific Categories
const PROPERTY_CATEGORIES = [
  { id: 'house', label: 'House', icon: Home },
  { id: 'apartment', label: 'Apartment', icon: Building2 },
  { id: 'barn', label: 'Barn', icon: Warehouse },
  { id: 'bnb', label: 'Bed & breakfast', icon: Coffee },
  { id: 'boat', label: 'Boat', icon: Anchor },
  { id: 'cabin', label: 'Cabin', icon: Tent }, 
  { id: 'campervan', label: 'Campervan/RV', icon: Car },
  { id: 'casa_particular', label: 'Casa particular', icon: Home },
  { id: 'castle', label: 'Castle', icon: Castle },
  { id: 'cave', label: 'Cave', icon:  Container }, 
  { id: 'container', label: 'Container', icon: Container },
  { id: 'cycladic', label: 'Cycladic home', icon: Home },
  { id: 'dammuso', label: 'Dammuso', icon: Home },
  { id: 'dome', label: 'Dome', icon: Globe },
  { id: 'earth_home', label: 'Earth home', icon: Home },
  { id: 'farm', label: 'Farm', icon: Warehouse },
  { id: 'guesthouse', label: 'Guesthouse', icon: Home },
  { id: 'hotel', label: 'Hotel', icon: Building },
  { id: 'hut', label: 'Hut', icon: Tent }, 
  { id: 'villa', label: 'Villa', icon: Castle }, 
  { id: 'cottage', label: 'Cottage', icon: Coffee },
  { id: 'studio', label: 'Studio', icon: Building },
  { id: 'loft', label: 'Loft', icon: Warehouse },
  { id: 'townhouse', label: 'Townhouse', icon: Building2 },
  { id: 'condominium', label: 'Condominium', icon: Building },
  { id: 'bungalow', label: 'Bungalow', icon: Home },
  { id: 'other', label: 'Other', icon: Globe },
];

const PRIVACY_TYPES = [
  { 
    id: 'entire_place', 
    title: 'Entire Property', 
    desc: 'Guests have exclusive access to the whole place.',
    icon: Home
  },
  { 
    id: 'private_room', 
    title: 'Private Room', 
    desc: 'Guests sleep in a private room but share common areas.',
    icon: DoorOpen
  },
  { 
    id: 'shared_room', 
    title: 'Shared Room', 
    desc: 'Guests share a sleeping space with others.',
    icon: Users
  },
];

const SELF_CHECK_IN_TYPES = [
  { id: 'smart_lock', label: 'Smart Lock', icon: Lock },
  { id: 'keypad', label: 'Keypad', icon: Key },
  { id: 'lockbox', label: 'Lockbox', icon: BoxIcon }, 
  { id: 'building_staff', label: 'Building Staff', icon: Users },
  { id: 'host_meet', label: 'Host Greeting', icon: UserIcon }, 
  { id: 'other', label: 'Other', icon: Globe },
];

// Currency options now come from CurrencyContext

// EXPANDED AMENITIES LIST
const AMENITY_GROUPS = [
  {
    title: "Essentials",
    items: [
      { id: 'wifi', label: 'Wifi', icon: Wifi, dbField: 'has_wifi' },
      { id: 'kitchen', label: 'Kitchen', icon: Utensils, dbField: 'has_kitchen' },
      { id: 'washer', label: 'Washer', icon: Shirt, dbField: null },
      { id: 'dryer', label: 'Dryer', icon: Wind, dbField: null },
      { id: 'ac', label: 'Air conditioning', icon: Snowflake, dbField: 'has_air_conditioning' },
      { id: 'heating', label: 'Heating', icon: Flame, dbField: 'has_heating' },
      { id: 'workspace', label: 'Dedicated workspace', icon: Briefcase, dbField: null },
      { id: 'tv', label: 'TV', icon: Tv, dbField: null },
      { id: 'hair_dryer', label: 'Hair dryer', icon: Wind, dbField: null },
      { id: 'iron', label: 'Iron', icon: Shirt, dbField: null },
    ]
  },
  {
    title: "Features",
    items: [
      { id: 'pool', label: 'Pool', icon: Waves, dbField: 'has_pool' },
      { id: 'hot_tub', label: 'Hot tub', icon: Bath, dbField: null },
      { id: 'gym', label: 'Gym', icon: Dumbbell, dbField: 'has_gym' },
      { id: 'bbq', label: 'BBQ grill', icon: Flame, dbField: null },
      { id: 'breakfast', label: 'Breakfast', icon: Coffee, dbField: null },
      { id: 'indoor_fireplace', label: 'Indoor fireplace', icon: Flame, dbField: null },
      { id: 'smoking_allowed', label: 'Smoking allowed', icon: AlertCircle, dbField: 'allow_smoking' }, 
      { id: 'parking', label: 'Free parking', icon: Car, dbField: 'has_parking' },
      { id: 'ev_charger', label: 'EV charger', icon: Zap, dbField: null },
      { id: 'crib', label: 'Crib', icon: Baby, dbField: null },
    ]
  },
  {
    title: "Location",
    items: [
      { id: 'beachfront', label: 'Beachfront', icon: Waves, dbField: null },
      { id: 'waterfront', label: 'Waterfront', icon: Anchor, dbField: null },
      { id: 'ski_in_out', label: 'Ski-in/ski-out', icon: Snowflake, dbField: null },
      { id: 'lake_access', label: 'Lake access', icon: Waves, dbField: null },
    ]
  },
  {
    title: "Safety",
    items: [
      { id: 'smoke_alarm', label: 'Smoke alarm', icon: ShieldAlert, dbField: 'smoke_detector_present' },
      { id: 'co_alarm', label: 'Carbon monoxide alarm', icon: AlertCircle, dbField: 'carbon_monoxide_detector_present' },
      { id: 'fire_extinguisher', label: 'Fire extinguisher', icon: Flame, dbField: 'fire_extinguisher_present' },
      { id: 'first_aid', label: 'First aid kit', icon: Droplets, dbField: 'first_aid_kit_present' },
    ]
  }
];

const INITIAL_DATA = {
  property_name: '',
  title: '',
  description: '',
  property_type: '',
  rental_type: 'entire_place',
  is_featured: false,
  internal_notes: '',
  country: '',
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
  check_in_instructions: '',
  check_out_instructions: '',
  direction_notes: '',
  max_guests: 4,
  bedrooms: 1,
  beds: 1,
  bathrooms: 1,
  property_size: 0,
  property_size_unit: 'sq_ft',
  floor_count: 1,
  has_elevator: false,
  layout_details: '',
  currency: '', // Will be set from brand's default_currency via useEffect, or user must select
  base_nightly_rate: 50,
  weekend_nightly_rate: 0,
  weekly_discount_percent: 0,
  monthly_discount_percent: 0,
  cleaning_fee: 0,
  service_fee: 0,
  extra_guest_fee: 0,
  extra_guest_threshold: 0,
  security_deposit_amount: 0,
  vat_inclusive_exclusive: 'exclusive',
  vat_percentage: 15,
  is_instant_book: false,
  instant_book_criteria: '',
  min_nights: 1,
  max_nights: 365,
  preparation_time_days: 0,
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
  max_guests_for_events: 0,
  house_rules: '',
  cancellation_policy: 'flexible',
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
  self_check_in_type: '',
  // Management Fields
  manager_name: '',
  manager_reference_code: '',
  contact_phone: '',
  contact_email: '',
  on_site_contact_name: '',
  on_site_contact_phone: '',
  cleaning_company_id: '',
  cleaning_schedule_notes: '',
  notes_for_internal_review: '',
  room_details: null as any, // JSONB: Array of room objects
};

// --- Main Modal Component ---

interface PropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  property?: any | null; // Optional property for editing
}

export default function PropertyModal({ isOpen, onClose, onSuccess, property }: PropertyModalProps) {
  const { user, profile, brand } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(0); 
  const [formData, setFormData] = useState(INITIAL_DATA);
  const [animDir, setAnimDir] = useState(1);
  const [isComplexPricing, setIsComplexPricing] = useState(false);
  const [customAmenityInput, setCustomAmenityInput] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [showBlockedDatesCalendar, setShowBlockedDatesCalendar] = useState(false);
  const [blockedDateRange, setBlockedDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({ from: undefined, to: undefined });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploadingRoomImages, setUploadingRoomImages] = useState<string | null>(null);
  const roomFileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  
  // Room management state
  const [hasMultipleRooms, setHasMultipleRooms] = useState(false);
  const [rooms, setRooms] = useState<Array<{
    id: string;
    room_type: string;
    room_count: number;
    amenities: string[];
    details: string;
    room_numbers: string[];
    images?: string[];
    pricing?: {
      base_nightly_rate: number;
      weekend_nightly_rate: number;
      cleaning_fee: number;
      service_fee: number;
      extra_guest_fee: number;
      security_deposit_amount: number;
    };
    capacity?: {
      max_adults: number;
      max_children: number;
      beds: number;
      bathrooms: number;
    };
  }>>([]);
  const [currentRoom, setCurrentRoom] = useState({
    room_type: '',
    room_count: 1,
    amenities: [] as string[],
    details: '',
    pricing: {
      base_nightly_rate: 0,
      weekend_nightly_rate: 0,
      cleaning_fee: 0,
      service_fee: 0,
      extra_guest_fee: 0,
      security_deposit_amount: 0,
    },
    capacity: {
      max_adults: 2,
      max_children: 0,
      beds: 1,
      bathrooms: 1,
    },
  });

  // Prevent background scroll when modal is open (lock body/html)
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      window.scrollTo(0, scrollY);
    };
  }, [isOpen]);
  const [activeTab, setActiveTab] = useState<'amenities' | 'details' | 'capacity'>('amenities');
  const [customRoomAmenityInput, setCustomRoomAmenityInput] = useState("");
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);

  // Updated total steps to 15 to accommodate Room Details step
  const totalSteps = 15;
  const progress = (step / totalSteps) * 100;

  // Initialize currency from brand's default_currency when modal opens or brand loads (for new properties)
  useEffect(() => {
    if (isOpen && !property && brand?.default_currency) {
      setFormData(prev => {
        // Always update currency for new properties when modal opens or brand loads
        // This ensures it uses the brand's currency even if brand loads after component mount
        if (!property) {
          return {
            ...prev,
            currency: brand.default_currency || ''
          };
        }
        return prev;
      });
    }
  }, [isOpen, property, brand?.default_currency]);

  // Load property data if editing
  useEffect(() => {
    if (property && isOpen) {
      // Helper function to safely convert values
      const safeString = (val: any) => (val != null ? String(val) : '');
      const safeNumber = (val: any, defaultVal: number = 0) => (val != null ? Number(val) : defaultVal);
      const safeBoolean = (val: any, defaultVal: boolean = false) => (val != null ? Boolean(val) : defaultVal);
      const safeArray = (val: any) => (Array.isArray(val) ? val : []);
      
      // Map property data to formData with proper type conversions
      const mappedData = {
        ...INITIAL_DATA,
        property_name: safeString(property.property_name),
        title: safeString(property.title),
        description: safeString(property.description),
        property_type: safeString(property.property_type),
        rental_type: safeString(property.rental_type) || 'entire_place',
        is_featured: safeBoolean(property.is_featured, false),
        internal_notes: safeString(property.internal_notes),
        country: safeString(property.country),
        state: safeString(property.state),
        city: safeString(property.city),
        suburb: safeString(property.suburb),
        postcode: safeString(property.postcode),
        street_line_1: safeString(property.street_line_1),
        street_line_2: safeString(property.street_line_2),
        building_name: safeString(property.building_name),
        floor_number: safeString(property.floor_number),
        unit_number: safeString(property.unit_number),
        full_address_display: safeString(property.full_address_display),
        is_exact_location_hidden: safeBoolean(property.is_exact_location_hidden, false),
        check_in_instructions: safeString(property.check_in_instructions || property.self_check_in_instructions),
        check_out_instructions: safeString(property.check_out_instructions),
        direction_notes: safeString(property.direction_notes),
        max_guests: safeNumber(property.max_guests, 4),
        bedrooms: safeNumber(property.bedrooms, 1),
        beds: safeNumber(property.beds, 1),
        bathrooms: safeNumber(property.bathrooms, 1),
        property_size: safeNumber(property.property_size, 0),
        property_size_unit: safeString(property.property_size_unit) || 'sq_ft',
        floor_count: safeNumber(property.floor_count, 1),
        has_elevator: safeBoolean(property.has_elevator, false),
        layout_details: safeString(property.layout_details),
        currency: safeString(property.currency) || brand?.default_currency || '',
        base_nightly_rate: safeNumber(property.base_nightly_rate, 50),
        weekend_nightly_rate: safeNumber(property.weekend_nightly_rate, 0),
        weekly_discount_percent: safeNumber(property.weekly_discount_percent, 0),
        monthly_discount_percent: safeNumber(property.monthly_discount_percent, 0),
        cleaning_fee: safeNumber(property.cleaning_fee, 0),
        service_fee: safeNumber(property.service_fee, 0),
        extra_guest_fee: safeNumber(property.extra_guest_fee, 0),
        extra_guest_threshold: safeNumber(property.extra_guest_threshold, 0),
        security_deposit_amount: safeNumber(property.security_deposit_amount, 0),
        vat_inclusive_exclusive: safeString(property.vat_inclusive_exclusive) || 'exclusive',
        vat_percentage: safeNumber(property.vat_percentage, 15),
        is_instant_book: safeBoolean(property.is_instant_book, false),
        instant_book_criteria: safeString(property.instant_book_criteria),
        min_nights: safeNumber(property.min_nights, 1),
        max_nights: safeNumber(property.max_nights, 365),
        preparation_time_days: safeNumber(property.preparation_time_days, 0),
        check_in_from: safeString(property.check_in_from) || '14:00',
        check_in_until: safeString(property.check_in_until) || '23:00',
        check_out_by: safeString(property.check_out_by) || '11:00',
        blackout_dates: safeArray(property.blackout_dates) as any[],
        allow_children: property.allow_children !== undefined ? safeBoolean(property.allow_children) : true,
        allow_infants: property.allow_infants !== undefined ? safeBoolean(property.allow_infants) : true,
        allow_pets: safeBoolean(property.allow_pets, false),
        allow_smoking: safeBoolean(property.allow_smoking, false),
        allow_events: safeBoolean(property.allow_events, false),
        quiet_hours_start: safeString(property.quiet_hours_start),
        quiet_hours_end: safeString(property.quiet_hours_end),
        max_guests_for_events: safeNumber(property.max_guests_for_events, 0),
        house_rules: safeString(property.house_rules),
        cancellation_policy: safeString(property.cancellation_policy) || 'flexible',
        check_in_policy: safeString(property.check_in_policy),
        damage_policy: safeString(property.damage_policy),
        additional_fees_description: safeString(property.additional_fees_description),
        amenities: safeArray(property.amenities) as string[],
        has_wifi: safeBoolean(property.has_wifi, false),
        has_parking: safeBoolean(property.has_parking, false),
        has_air_conditioning: safeBoolean(property.has_air_conditioning, false),
        has_heating: safeBoolean(property.has_heating, false),
        has_kitchen: safeBoolean(property.has_kitchen, false),
        has_pool: safeBoolean(property.has_pool, false),
        has_gym: safeBoolean(property.has_gym, false),
        smoke_detector_present: safeBoolean(property.smoke_detector_present, false),
        carbon_monoxide_detector_present: safeBoolean(property.carbon_monoxide_detector_present, false),
        fire_extinguisher_present: safeBoolean(property.fire_extinguisher_present, false),
        first_aid_kit_present: safeBoolean(property.first_aid_kit_present, false),
        emergency_exit_info: safeString(property.emergency_exit_info),
        local_emergency_numbers: safeArray(property.local_emergency_numbers) as any[],
        safety_notes: safeString(property.safety_notes),
        registration_number: safeString(property.registration_number),
        business_license_number: safeString(property.business_license_number),
        compliance_notes: safeString(property.compliance_notes),
        images: safeArray(property.images) as string[],
        primary_image: safeString(property.primary_image),
        self_check_in_type: safeString(property.self_check_in_type),
        manager_name: safeString(property.manager_name),
        manager_reference_code: safeString(property.manager_reference_code),
        contact_phone: safeString(property.contact_phone),
        contact_email: safeString(property.contact_email),
        on_site_contact_name: safeString(property.on_site_contact_name),
        on_site_contact_phone: safeString(property.on_site_contact_phone),
        cleaning_company_id: safeString(property.cleaning_company_id),
        cleaning_schedule_notes: safeString(property.cleaning_schedule_notes),
        notes_for_internal_review: safeString(property.notes_for_internal_review),
        room_details: property.room_details || null,
      };
      setFormData(mappedData as typeof INITIAL_DATA);
      
      // Load rooms if room_details exists
      if (property.room_details && Array.isArray(property.room_details)) {
        setRooms(property.room_details);
        setHasMultipleRooms(true);
      } else {
        setRooms([]);
        setHasMultipleRooms(false);
      }
      setStep(0);
      setIsSubmitted(false);
      setIsComplexPricing(
        safeNumber(property.weekend_nightly_rate) > 0 ||
        safeNumber(property.cleaning_fee) > 0 ||
        safeNumber(property.service_fee) > 0 ||
        safeNumber(property.extra_guest_fee) > 0 ||
        safeNumber(property.security_deposit_amount) > 0 ||
        safeNumber(property.weekly_discount_percent) > 0 ||
        safeNumber(property.monthly_discount_percent) > 0
      );
    } else if (!property && isOpen) {
      // Reset form when opening for new property
      setFormData(INITIAL_DATA);
      setStep(0);
      setIsSubmitted(false);
      setIsComplexPricing(false);
      setHasMultipleRooms(false);
      setRooms([]);
      setCurrentRoom({ 
        room_type: '', 
        room_count: 1, 
        amenities: [], 
        details: '',
        pricing: {
          base_nightly_rate: 0,
          weekend_nightly_rate: 0,
          cleaning_fee: 0,
          service_fee: 0,
          extra_guest_fee: 0,
          security_deposit_amount: 0,
        },
        capacity: {
          max_adults: 2,
          max_children: 0,
          beds: 1,
          bathrooms: 1,
        },
      });
      setCustomRoomAmenityInput("");
      setEditingRoomId(null);
    }
  }, [property, isOpen]);

  // Sync uploadedImages with formData.images
  useEffect(() => {
    if (Array.isArray(formData.images)) {
      setUploadedImages(formData.images as string[]);
    } else {
      setUploadedImages([]);
    }
  }, [formData.images]);
  
  const getCurrencySymbol = () => {
    return CURRENCY_SYMBOLS[formData.currency] || '$';
  };

  const getResolvedPropertyName = () => {
    return (formData.property_name?.trim() || formData.title?.trim() || '');
  };

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Sync rooms with formData when rooms change
  useEffect(() => {
    if (hasMultipleRooms && rooms.length > 0) {
      setFormData(prev => ({ ...prev, room_details: rooms }));
    } else if (!hasMultipleRooms) {
      setFormData(prev => ({ ...prev, room_details: null }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, hasMultipleRooms]);

  // Keep local uploadedImages in sync with formData.images
  useEffect(() => {
    if (Array.isArray(formData.images)) {
      setUploadedImages(formData.images as string[]);
    } else {
      setUploadedImages([]);
    }
  }, [formData.images]);

  // --- Image Upload to Supabase (propertyimage bucket) ---
  const handlePropertyImagesUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!profile?.brand_id && !profile?.id) {
      toast({
        title: 'Upload Error',
        description: 'You must be signed in to upload images.',
        variant: 'destructive'
      });
      return;
    }

    const maxImages = 10;
    const maxSize = 4 * 1024 * 1024; // 4MB
    const existing = Array.isArray(formData.images) ? formData.images : [];
    const files = Array.from(fileList);

    if (existing.length + files.length > maxImages) {
      toast({
        title: 'Upload limit',
        description: `You can upload up to ${maxImages} images.`,
        variant: 'destructive'
      });
      return;
    }

    const tooBig = files.find(f => f.size > maxSize);
    if (tooBig) {
      toast({
        title: 'File too large',
        description: `${tooBig.name} exceeds 4MB limit.`,
        variant: 'destructive'
      });
      return;
    }

    setUploadingImages(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const path = `${profile?.brand_id || profile?.id || 'public'}/${fileName}`;

        const { data, error } = await (supabase as any)
          .storage
          .from('propertyimage')
          .upload(path, file, { cacheControl: '3600', upsert: false });

        if (error) {
          toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
          continue;
        }

        const { data: publicData } = (supabase as any)
          .storage
          .from('propertyimage')
          .getPublicUrl(data.path);

        if (publicData?.publicUrl) {
          uploaded.push(publicData.publicUrl);
        }
      }

      if (uploaded.length) {
        updateField('images', [...existing, ...uploaded].slice(0, maxImages));
        toast({
          title: 'Images uploaded',
          description: `${uploaded.length} image(s) added.`
        });
      }
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // --- Amenities Logic ---
  const toggleAmenity = (item: any) => {
    if (item.dbField) {
      updateField(item.dbField, !(formData as any)[item.dbField]);
    } else {
      const amenities = (formData.amenities as string[]);
      const exists = amenities.includes(item.label);
      if (exists) {
        updateField('amenities', amenities.filter((a: string) => a !== item.label));
      } else {
        updateField('amenities', [...amenities, item.label]);
      }
    }
  };

  const isAmenityActive = (item: any) => {
    if (item.dbField) return !!(formData as any)[item.dbField];
    return (formData.amenities as string[]).includes(item.label);
  };

  const handleAddCustomAmenity = () => {
    if (!customAmenityInput.trim()) return;
    const amenities = (formData.amenities as string[]);
    if (amenities.includes(customAmenityInput.trim())) return;
    updateField('amenities', [...amenities, customAmenityInput.trim()]);
    setCustomAmenityInput("");
  };

  const handleRemoveCustomAmenity = (amenityToRemove: string) => {
    updateField('amenities', formData.amenities.filter((a: string) => a !== amenityToRemove));
  };

  const handleKeyDownAmenity = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomAmenity();
    }
  };

  // Room management functions
  const generateRoomNumbers = (count: number, startFrom: number = 100): string[] => {
    const numbers: string[] = [];
    for (let i = 0; i < count; i++) {
      const num = startFrom + i;
      if (num <= 99999) {
        numbers.push(num.toString());
      }
    }
    return numbers;
  };

  const addRoom = () => {
    if (!currentRoom.room_type.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a room type (e.g., Deluxe, Standard)",
        variant: "destructive"
      });
      return;
    }
    if (currentRoom.room_count < 1) {
      toast({
        title: "Validation Error",
        description: "Room count must be at least 1",
        variant: "destructive"
      });
      return;
    }

    const roomNumbers = generateRoomNumbers(currentRoom.room_count);
    const newRoom = {
      id: Date.now().toString(),
      room_type: currentRoom.room_type.trim(),
      room_count: currentRoom.room_count,
      amenities: [...currentRoom.amenities],
      details: currentRoom.details.trim(),
      room_numbers: roomNumbers,
      images: [],
      pricing: { ...currentRoom.pricing },
      capacity: { ...currentRoom.capacity },
    };

    setRooms([...rooms, newRoom]);
    setCurrentRoom({ 
      room_type: '', 
      room_count: 1, 
      amenities: [], 
      details: '',
      pricing: {
        base_nightly_rate: 0,
        weekend_nightly_rate: 0,
        cleaning_fee: 0,
        service_fee: 0,
        extra_guest_fee: 0,
        security_deposit_amount: 0,
      },
      capacity: {
        max_adults: 2,
        max_children: 0,
        beds: 1,
        bathrooms: 1,
      },
    });
    setActiveTab('amenities');
    setCustomRoomAmenityInput("");
    
    toast({
      title: "Room Added",
      description: `${newRoom.room_count} ${newRoom.room_type} room(s) added successfully.`,
    });
  };

  const startEditingRoom = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      setCurrentRoom({
        room_type: room.room_type,
        room_count: room.room_count,
        amenities: [...room.amenities],
        details: room.details,
        pricing: room.pricing || {
          base_nightly_rate: 0,
          weekend_nightly_rate: 0,
          cleaning_fee: 0,
          service_fee: 0,
          extra_guest_fee: 0,
          security_deposit_amount: 0,
        },
        capacity: room.capacity || {
          max_adults: 2,
          max_children: 0,
          beds: 1,
          bathrooms: 1,
        },
      });
      setEditingRoomId(roomId);
      setActiveTab('amenities');
      setCustomRoomAmenityInput("");
    }
  };

  const cancelEditingRoom = () => {
    setEditingRoomId(null);
    setCurrentRoom({ 
      room_type: '', 
      room_count: 1, 
      amenities: [], 
      details: '',
      pricing: {
        base_nightly_rate: 0,
        weekend_nightly_rate: 0,
        cleaning_fee: 0,
        service_fee: 0,
        extra_guest_fee: 0,
        security_deposit_amount: 0,
      },
      capacity: {
        max_adults: 2,
        max_children: 0,
        beds: 1,
        bathrooms: 1,
      },
    });
    setActiveTab('amenities');
    setCustomRoomAmenityInput("");
  };

  const updateRoom = () => {
    if (!editingRoomId) return;
    
    if (!currentRoom.room_type.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter a room type (e.g., Deluxe, Standard)",
        variant: "destructive"
      });
      return;
    }
    if (currentRoom.room_count < 1) {
      toast({
        title: "Validation Error",
        description: "Room count must be at least 1",
        variant: "destructive"
      });
      return;
    }

    const existingRoom = rooms.find(r => r.id === editingRoomId);
    if (!existingRoom) return;

    // Update room numbers if count changed
    let roomNumbers = existingRoom.room_numbers;
    if (currentRoom.room_count !== existingRoom.room_count) {
      // If count increased, add new numbers
      if (currentRoom.room_count > existingRoom.room_count) {
        const additionalCount = currentRoom.room_count - existingRoom.room_count;
        const lastNumber = existingRoom.room_numbers.length > 0 
          ? parseInt(existingRoom.room_numbers[existingRoom.room_numbers.length - 1]) || 100
          : 100;
        const newNumbers = generateRoomNumbers(additionalCount, lastNumber + 1);
        roomNumbers = [...existingRoom.room_numbers, ...newNumbers];
      } else {
        // If count decreased, remove excess numbers
        roomNumbers = existingRoom.room_numbers.slice(0, currentRoom.room_count);
      }
    }

      const updatedRoom = {
      ...existingRoom,
      room_type: currentRoom.room_type.trim(),
      room_count: currentRoom.room_count,
      amenities: [...currentRoom.amenities],
      details: currentRoom.details.trim(),
      room_numbers: roomNumbers,
      images: existingRoom.images || [],
      pricing: { ...currentRoom.pricing },
      capacity: { ...currentRoom.capacity },
    };

    setRooms(rooms.map(r => r.id === editingRoomId ? updatedRoom : r));
    setEditingRoomId(null);
    setCurrentRoom({ 
      room_type: '', 
      room_count: 1, 
      amenities: [], 
      details: '',
      pricing: {
        base_nightly_rate: 0,
        weekend_nightly_rate: 0,
        cleaning_fee: 0,
        service_fee: 0,
        extra_guest_fee: 0,
        security_deposit_amount: 0,
      },
      capacity: {
        max_adults: 2,
        max_children: 0,
        beds: 1,
        bathrooms: 1,
      },
    });
    setActiveTab('amenities');
    setCustomRoomAmenityInput("");
    
    toast({
      title: "Room Updated",
      description: `${updatedRoom.room_type} room updated successfully.`,
    });
  };

  const removeRoom = (roomId: string) => {
    setRooms(rooms.filter(r => r.id !== roomId));
  };

  const toggleRoomAmenity = (amenity: string) => {
    const isSelected = currentRoom.amenities.includes(amenity);
    if (isSelected) {
      setCurrentRoom({
        ...currentRoom,
        amenities: currentRoom.amenities.filter(a => a !== amenity)
      });
    } else {
      setCurrentRoom({
        ...currentRoom,
        amenities: [...currentRoom.amenities, amenity]
      });
    }
  };

  const updateRoomNumbers = (roomId: string, roomNumbers: string[]) => {
    setRooms(rooms.map(r => r.id === roomId ? { ...r, room_numbers: roomNumbers } : r));
  };

  const autoPopulateRoomNumbers = (roomId: string) => {
    const room = rooms.find(r => r.id === roomId);
    if (room) {
      const numbers = generateRoomNumbers(room.room_count);
      updateRoomNumbers(roomId, numbers);
    }
  };

  const handleAddCustomRoomAmenity = () => {
    if (!customRoomAmenityInput.trim()) return;
    if (currentRoom.amenities.includes(customRoomAmenityInput.trim())) {
      toast({
        title: "Already Added",
        description: "This amenity is already selected",
        variant: "default"
      });
      return;
    }
    setCurrentRoom({
      ...currentRoom,
      amenities: [...currentRoom.amenities, customRoomAmenityInput.trim()]
    });
    setCustomRoomAmenityInput("");
  };

  const handleRemoveCustomRoomAmenity = (amenityToRemove: string) => {
    setCurrentRoom({
      ...currentRoom,
      amenities: currentRoom.amenities.filter(a => a !== amenityToRemove)
    });
  };

  const handleKeyDownRoomAmenity = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustomRoomAmenity();
    }
  };

  // Room-specific image upload
  const handleRoomImagesUpload = async (roomId: string, fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!profile?.brand_id && !profile?.id) {
      toast({
        title: 'Upload Error',
        description: 'You must be signed in to upload images.',
        variant: 'destructive'
      });
      return;
    }

    const maxImages = 5;
    const maxSize = 4 * 1024 * 1024; // 4MB
    const room = rooms.find(r => r.id === roomId);
    if (!room) return;

    const existing = Array.isArray(room.images) ? room.images : [];
    const files = Array.from(fileList);

    if (existing.length + files.length > maxImages) {
      toast({
        title: 'Upload limit',
        description: `You can upload up to ${maxImages} images per room type.`,
        variant: 'destructive'
      });
      return;
    }

    const tooBig = files.find(f => f.size > maxSize);
    if (tooBig) {
      toast({
        title: 'File too large',
        description: `${tooBig.name} exceeds 4MB limit.`,
        variant: 'destructive'
      });
      return;
    }

    setUploadingRoomImages(roomId);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        const ext = file.name.split('.').pop() || 'jpg';
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const path = `${profile?.brand_id || profile?.id || 'public'}/rooms/${roomId}/${fileName}`;

        const { data, error } = await (supabase as any)
          .storage
          .from('propertyimage')
          .upload(path, file, { cacheControl: '3600', upsert: false });

        if (error) {
          toast({ title: 'Upload failed', description: error.message, variant: 'destructive' });
          continue;
        }

        const { data: publicData } = (supabase as any)
          .storage
          .from('propertyimage')
          .getPublicUrl(data.path);

        if (publicData?.publicUrl) {
          uploaded.push(publicData.publicUrl);
        }
      }

      if (uploaded.length) {
        const newRooms = rooms.map(r => 
          r.id === roomId 
            ? { ...r, images: [...existing, ...uploaded].slice(0, maxImages) }
            : r
        );
        setRooms(newRooms);
        toast({
          title: 'Images uploaded',
          description: `${uploaded.length} image(s) added to ${room.room_type}.`
        });
      }
    } finally {
      setUploadingRoomImages(null);
    }
  };

  const removeRoomImage = async (roomId: string, imageIndex: number) => {
    const room = rooms.find(r => r.id === roomId);
    if (!room || !room.images) return;

    const imageUrl = room.images[imageIndex];
    
    // Attempt to delete from storage
    const parts = imageUrl.split('/storage/v1/object/public/propertyimage/');
    if (parts.length === 2) {
      const filePath = parts[1];
      try {
        const { error } = await (supabase as any)
          .storage
          .from('propertyimage')
          .remove([filePath]);
        if (error) {
          console.warn('Delete failed', error);
        }
      } catch (err) {
        console.warn('Delete error', err);
      }
    }

    const newImages = room.images.filter((_, i) => i !== imageIndex);
    const newRooms = rooms.map(r => 
      r.id === roomId 
        ? { ...r, images: newImages }
        : r
    );
    setRooms(newRooms);
  };

  const validateStep = (currentStep: number): boolean => {
    // When editing, be more lenient with validation
    const isEditing = !!property?.id;
    
    switch (currentStep) {
      case 1:
        if (!formData.property_type) {
          toast({
            title: "Validation Error",
            description: "Please select a property type",
            variant: "destructive"
          });
          return false;
        }
        return true;
      case 3:
        // For editing, only require property name (fallback to title)
        if (isEditing) {
          if (!getResolvedPropertyName()) {
            toast({
              title: "Validation Error",
              description: "Property name or title is required",
              variant: "destructive"
            });
            return false;
          }
          return true;
        }
        // For new properties, require location fields
        if (!formData.country || !formData.city || !formData.street_line_1) {
          toast({
            title: "Validation Error",
            description: "Please fill in at least country, city, and street address",
            variant: "destructive"
          });
          return false;
        }
        return true;
      case 8:
        // For editing, title is optional but recommended
        if (!isEditing && (!formData.title || formData.title.length < 5)) {
          toast({
            title: "Validation Error",
            description: "Please enter a title (at least 5 characters)",
            variant: "destructive"
          });
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  const nextStep = () => {
    if (step === 0) { setStep(1); setAnimDir(1); return; }
    
    // Validate current step before proceeding
    if (!validateStep(step)) {
      return;
    }
    
    // Handle Submission at the final step
    if (step === totalSteps) {
      handleSubmit();
      return;
    }

    if (step < totalSteps) {
      setStep(s => s + 1);
      setAnimDir(1);
    }
  };

  const handleSubmit = async () => {
    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "You must have a brand to create properties",
        variant: "destructive"
      });
      return;
    }

    if (!getResolvedPropertyName()) {
      toast({
        title: "Validation Error",
        description: "Property name or title is required",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare data for database
      const propertyData: any = {
        brand_id: profile.brand_id,
        user_id: user?.id || null,
        property_name: getResolvedPropertyName(),
        title: formData.title || null,
        description: formData.description || null,
        property_type: formData.property_type || null,
        rental_type: formData.rental_type || null,
        is_featured: formData.is_featured || false,
        internal_notes: formData.internal_notes || null,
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
        is_exact_location_hidden: formData.is_exact_location_hidden || false,
        check_in_instructions: formData.check_in_instructions || null,
        check_out_instructions: formData.check_out_instructions || null,
        direction_notes: formData.direction_notes || null,
        max_guests: formData.max_guests ? parseInt(String(formData.max_guests)) : null,
        bedrooms: formData.bedrooms ? parseInt(String(formData.bedrooms)) : null,
        beds: formData.beds ? parseInt(String(formData.beds)) : null,
        bathrooms: formData.bathrooms ? parseFloat(String(formData.bathrooms)) : null,
        property_size: formData.property_size ? parseFloat(String(formData.property_size)) : null,
        property_size_unit: formData.property_size_unit || null,
        floor_count: formData.floor_count ? parseInt(String(formData.floor_count)) : null,
        has_elevator: formData.has_elevator || false,
        layout_details: formData.layout_details || null,
        currency: formData.currency || brand?.default_currency || '',
        base_nightly_rate: formData.base_nightly_rate ? parseFloat(String(formData.base_nightly_rate)) : null,
        weekend_nightly_rate: formData.weekend_nightly_rate ? parseFloat(String(formData.weekend_nightly_rate)) : null,
        weekly_discount_percent: formData.weekly_discount_percent ? parseFloat(String(formData.weekly_discount_percent)) : 0,
        monthly_discount_percent: formData.monthly_discount_percent ? parseFloat(String(formData.monthly_discount_percent)) : 0,
        cleaning_fee: formData.cleaning_fee ? parseFloat(String(formData.cleaning_fee)) : 0,
        service_fee: formData.service_fee ? parseFloat(String(formData.service_fee)) : 0,
        extra_guest_fee: formData.extra_guest_fee ? parseFloat(String(formData.extra_guest_fee)) : 0,
        extra_guest_threshold: formData.extra_guest_threshold ? parseInt(String(formData.extra_guest_threshold)) : 0,
        security_deposit_amount: formData.security_deposit_amount ? parseFloat(String(formData.security_deposit_amount)) : 0,
        vat_inclusive_exclusive: formData.vat_inclusive_exclusive || null,
        vat_percentage: formData.vat_percentage ? parseFloat(String(formData.vat_percentage)) : 0,
        is_instant_book: formData.is_instant_book || false,
        instant_book_criteria: formData.instant_book_criteria || null,
        min_nights: formData.min_nights ? parseInt(String(formData.min_nights)) : 1,
        max_nights: formData.max_nights ? parseInt(String(formData.max_nights)) : null,
        preparation_time_days: formData.preparation_time_days ? parseInt(String(formData.preparation_time_days)) : 0,
        check_in_from: formData.check_in_from || null,
        check_in_until: formData.check_in_until || null,
        check_out_by: formData.check_out_by || null,
        blackout_dates: Array.isArray(formData.blackout_dates) ? formData.blackout_dates : [],
        allow_children: formData.allow_children !== undefined ? formData.allow_children : true,
        allow_infants: formData.allow_infants !== undefined ? formData.allow_infants : true,
        allow_pets: formData.allow_pets || false,
        allow_smoking: formData.allow_smoking || false,
        allow_events: formData.allow_events || false,
        quiet_hours_start: formData.quiet_hours_start || null,
        quiet_hours_end: formData.quiet_hours_end || null,
        max_guests_for_events: formData.max_guests_for_events ? parseInt(String(formData.max_guests_for_events)) : null,
        house_rules: formData.house_rules || null,
        cancellation_policy: formData.cancellation_policy || null,
        check_in_policy: formData.check_in_policy || null,
        damage_policy: formData.damage_policy || null,
        additional_fees_description: formData.additional_fees_description || null,
        amenities: Array.isArray(formData.amenities) ? formData.amenities : [],
        has_wifi: formData.has_wifi || false,
        has_parking: formData.has_parking || false,
        has_air_conditioning: formData.has_air_conditioning || false,
        has_heating: formData.has_heating || false,
        has_kitchen: formData.has_kitchen || false,
        has_pool: formData.has_pool || false,
        has_gym: formData.has_gym || false,
        smoke_detector_present: formData.smoke_detector_present || false,
        carbon_monoxide_detector_present: formData.carbon_monoxide_detector_present || false,
        fire_extinguisher_present: formData.fire_extinguisher_present || false,
        first_aid_kit_present: formData.first_aid_kit_present || false,
        emergency_exit_info: formData.emergency_exit_info || null,
        local_emergency_numbers: Array.isArray(formData.local_emergency_numbers) ? formData.local_emergency_numbers : [],
        safety_notes: formData.safety_notes || null,
        registration_number: formData.registration_number || null,
        business_license_number: formData.business_license_number || null,
        compliance_notes: formData.compliance_notes || null,
        images: Array.isArray(formData.images) ? formData.images : [],
        primary_image: formData.primary_image || null,
        self_check_in_type: formData.self_check_in_type || null,
        self_check_in_instructions: formData.check_in_instructions || formData.self_check_in_type ? formData.check_in_instructions : null,
        manager_name: formData.manager_name || null,
        manager_reference_code: formData.manager_reference_code || null,
        contact_phone: formData.contact_phone || null,
        contact_email: formData.contact_email || null,
        on_site_contact_name: formData.on_site_contact_name || null,
        on_site_contact_phone: formData.on_site_contact_phone || null,
        cleaning_company_id: formData.cleaning_company_id || null,
        cleaning_schedule_notes: formData.cleaning_schedule_notes || null,
        notes_for_internal_review: formData.notes_for_internal_review || null,
        room_details: hasMultipleRooms && rooms.length > 0 ? rooms : null,
      };

      let result;
      if (property?.id) {
        // Update existing property
        result = await (supabase as any)
          .from('properties')
          .update(propertyData)
          .eq('id', property.id)
          .select();
      } else {
        // Insert new property
        result = await (supabase as any)
          .from('properties')
          .insert(propertyData)
          .select();
      }

      if (result.error) {
        throw result.error;
      }

      toast({
        title: "Success",
        description: property?.id ? "Property updated successfully" : "Property created successfully",
      });

      setIsSubmitted(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (error: any) {
      console.error('Error saving property:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save property. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const prevStep = () => {
    if (step > 0) {
      setStep(s => s - 1);
      setAnimDir(-1);
    }
  };

  const calculateTotal = () => {
    const base = parseFloat(String(formData.base_nightly_rate || 0)) || 0;
    const cleaning = parseFloat(String(formData.cleaning_fee || 0)) || 0;
    const service = parseFloat(String(formData.service_fee || 0)) || 0;
    
    let total = base + cleaning + service;

    if (formData.vat_inclusive_exclusive === 'inclusive') {
       const vatAmt = base * ((parseFloat(String(formData.vat_percentage || 0)) || 0) / 100);
       total += vatAmt;
    }

    return Math.round(total);
  };

  const calculateVATDisplay = () => {
    if (formData.vat_inclusive_exclusive === 'inclusive') {
        const base = parseFloat(String(formData.base_nightly_rate || 0)) || 0;
        return Math.round(base * ((parseFloat(String(formData.vat_percentage || 0)) || 0) / 100));
    }
    return 0;
  };


  if (!isOpen) return null;

  // Check if we're in edit mode
  const isEditMode = !!property?.id;

  // --- Success Screen Render ---
  if (isSubmitted) {
    return (
      <div className="fixed inset-0 bg-white dark:bg-black text-gray-900 dark:text-white z-50 flex flex-col items-center justify-center font-sans animate-fadeIn">
        <div className="text-center p-8 max-w-md">
          {/* Animated Checkmark Circle */}
          <div className="w-24 h-24 bg-rose-600 rounded-full flex items-center justify-center mx-auto mb-8 animate-scaleUp">
             <Check className="text-white w-12 h-12 animate-checkStroke" strokeWidth={4} />
          </div>
          
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-4 animate-slideUp">
            Congratulations!
          </h2>
          <p className="text-gray-500 dark:text-gray-300 text-lg mb-10 animate-slideUp" style={{ animationDelay: '0.1s' }}>
            Your property <strong>{formData.title || formData.property_name || "New Listing"}</strong> has been successfully {property?.id ? 'updated' : 'added'} and is ready to welcome guests.
          </p>
          
          <button 
            onClick={() => {
              onSuccess();
              onClose();
            }}
            className="w-full bg-black text-white py-4 rounded-full font-bold text-lg hover:bg-gray-800 transition-transform active:scale-95 animate-slideUp"
            style={{ animationDelay: '0.2s' }}
          >
            Go to Dashboard
          </button>
        </div>

        {/* Inline styles for specific success animations */}
        <style>{`
          @keyframes scaleUp {
            0% { transform: scale(0); opacity: 0; }
            60% { transform: scale(1.1); }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes checkStroke {
            0% { stroke-dasharray: 0 100; opacity: 0; }
            100% { stroke-dasharray: 100 0; opacity: 1; }
          }
          @keyframes slideUp {
            from { opacity: 0; transform: translateY(20px); }
            to { opacity: 1; transform: translateY(0); }
          }
          .animate-scaleUp { animation: scaleUp 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards; }
          .animate-slideUp { animation: slideUp 0.6s ease-out forwards; opacity: 0; }
          /* Checkmark animation often needs SVG manipulation, simple fade/scale here serves the purpose well */
        `}</style>
      </div>
    );
  }

  return (
    <div
      className="property-modal-dark fixed inset-0 w-screen h-screen min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white z-[9999] flex flex-col min-h-0 font-sans overflow-hidden overscroll-none pt-safe md:pt-0"
      role="dialog"
      aria-modal="true"
    >
      
      {/* --- Close Confirmation Dialog --- */}
      {showCloseConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center">
          <div className="bg-white dark:bg-black rounded-3xl p-6 max-w-md mx-4 shadow-xl text-gray-900 dark:text-white">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Discard changes?</h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              You have unsaved changes. Are you sure you want to close without saving?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowCloseConfirm(false)}
                className="px-6 py-2 rounded-full font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-black transition"
              >
                Continue Editing
              </button>
              <button
                onClick={() => {
                  setShowCloseConfirm(false);
                  onClose();
                }}
                className="px-6 py-2 rounded-full font-semibold bg-black text-white hover:bg-gray-900 transition"
              >
                Discard & Close
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* --- Main Content Area --- */}
      <main className="flex-1 min-h-0 overflow-y-auto relative bg-white dark:bg-black text-gray-900 dark:text-white pt-6 md:pt-10 pb-36">
        <div className="max-w-7xl mx-auto w-full flex flex-col items-center">
          
          {/* EDIT MODE: Single Page View with All Fields */}
          {isEditMode ? (
            <div className="w-full max-w-5xl p-6 md:p-12 space-y-8 pb-32">
              {/* Header */}
              <div className="mb-8">
                <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white mb-2">
                  Edit Property
                </h1>
                <p className="text-gray-500 dark:text-gray-300 text-lg">
                  {property.property_name || property.title || 'Property'}
                </p>
              </div>

              {/* Basic Information Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <FileText size={24} />
                  Basic Information
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Input label="Property Name *" value={formData.property_name} onChange={(v: string) => updateField('property_name', v)} placeholder="My Lake House 1" prefix={null} />
                  <Input label="Title" value={formData.title} onChange={(v: string) => updateField('title', v)} placeholder="Cozy Cottage near the Lake" prefix={null} />
                  <div className="md:col-span-2">
                    <TextArea label="Description" value={formData.description} onChange={(v: string) => updateField('description', v)} placeholder="Describe your property..." />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Property Type</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                      {PROPERTY_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => updateField('property_type', cat.id)}
                          className={`h-20 flex flex-col items-center justify-center p-3 rounded-2xl border-2 transition-all ${
                            formData.property_type === cat.id ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          <cat.icon size={20} className="mb-1 text-gray-800" />
                          <span className="font-semibold text-xs text-gray-800 text-center">{cat.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Rental Type</label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {PRIVACY_TYPES.map((type) => (
                        <button
                          key={type.id}
                          onClick={() => updateField('rental_type', type.id)}
                          className={`p-4 rounded-2xl border transition-all ${
                            formData.rental_type === type.id ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <type.icon size={20} className="text-gray-800" />
                            <div className="text-left">
                              <div className="font-semibold text-sm">{type.title}</div>
                              <div className="text-xs text-gray-500">{type.desc}</div>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Location Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <MapPin size={24} />
                  Location
                </h2>
                <div className="space-y-4">
                  <div className="relative">
                    <div className="absolute top-4 left-4"><MapPin className="text-gray-900" size={20}/></div>
                    <input 
                      type="text" 
                      placeholder="Enter your address" 
                      className="w-full pl-12 pr-4 py-4 border border-gray-400 rounded-full text-gray-900 font-medium shadow-sm"
                      value={formData.full_address_display}
                      onChange={(e) => updateField('full_address_display', e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input label="Country" value={formData.country} onChange={(v: string) => updateField('country', v)} placeholder="e.g. United Kingdom" prefix={null} />
                    <Input label="State" value={formData.state} onChange={(v: string) => updateField('state', v)} placeholder="State/Province" prefix={null} />
                    <Input label="City" value={formData.city} onChange={(v: string) => updateField('city', v)} placeholder="e.g. London" prefix={null} />
                    <Input label="Postcode" value={formData.postcode} onChange={(v: string) => updateField('postcode', v)} placeholder="e.g. W1 2AB" prefix={null} />
                    <Input label="Street Address" value={formData.street_line_1} onChange={(v: string) => updateField('street_line_1', v)} placeholder="House name / number + street" prefix={null} />
                    <Input label="Apartment, suite, etc." value={formData.unit_number} onChange={(v: string) => updateField('unit_number', v)} placeholder="Apt 1, Floor 2" prefix={null} />
                  </div>
                </div>
              </div>

              {/* Capacity & Details Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <BedDouble size={24} />
                  Capacity & Details
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Max Guests</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateField('max_guests', Math.max(1, formData.max_guests - 1))} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                      <span className="flex-1 text-center font-bold text-xl">{formData.max_guests}</span>
                      <button onClick={() => updateField('max_guests', formData.max_guests + 1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Bedrooms</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateField('bedrooms', Math.max(0, formData.bedrooms - 1))} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                      <span className="flex-1 text-center font-bold text-xl">{formData.bedrooms}</span>
                      <button onClick={() => updateField('bedrooms', formData.bedrooms + 1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Beds</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateField('beds', Math.max(1, formData.beds - 1))} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                      <span className="flex-1 text-center font-bold text-xl">{formData.beds}</span>
                      <button onClick={() => updateField('beds', formData.beds + 1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Bathrooms</label>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateField('bathrooms', Math.max(0.5, Number(formData.bathrooms) - 0.5))} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                      <span className="flex-1 text-center font-bold text-xl">{formData.bathrooms}</span>
                      <button onClick={() => updateField('bathrooms', Number(formData.bathrooms) + 0.5)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pricing Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <DollarSign size={24} />
                  Pricing
                </h2>
                <div className="space-y-6">
                  <div className="flex justify-center">
                    <select 
                      value={formData.currency}
                      onChange={(e) => updateField('currency', e.target.value)}
                      className="appearance-none bg-gray-100 border border-gray-300 text-gray-900 font-bold py-2 pl-4 pr-10 rounded-full focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                    >
                      {CURRENCY_OPTIONS.map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-center gap-4">
                    <button onClick={() => updateField('base_nightly_rate', Math.max(0, parseFloat(String(formData.base_nightly_rate || 0)) - 5))} className="p-3 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition">
                      <Minus size={20} />
                    </button>
                    <div className="text-center">
                      <span className="text-4xl font-bold text-gray-900">{getCurrencySymbol()}</span>
                      <input 
                        type="number" 
                        className="w-40 text-5xl font-bold text-gray-900 bg-transparent text-center focus:outline-none no-spinners inline-block"
                        value={String(formData.base_nightly_rate || 0)}
                        onChange={(e) => updateField('base_nightly_rate', e.target.value)}
                        style={{ MozAppearance: 'textfield' }}
                      />
                    </div>
                    <button onClick={() => updateField('base_nightly_rate', parseFloat(String(formData.base_nightly_rate || 0)) + 5)} className="p-3 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition">
                      <Plus size={20} />
                    </button>
                  </div>
                  <div className="flex justify-center">
                    <button 
                      onClick={() => setIsComplexPricing(!isComplexPricing)}
                      className={`flex items-center gap-2 px-6 py-2 rounded-full border transition-all ${isComplexPricing ? 'bg-black text-white border-black' : 'bg-white text-gray-700 border-gray-300 hover:border-black'}`}
                    >
                      <Settings size={16} />
                      <span className="font-semibold text-sm">Advanced Pricing & Fees</span>
                    </button>
                  </div>
                  {isComplexPricing && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                      <SmallInput label="Weekend Nightly Rate" placeholder="0" value={String(formData.weekend_nightly_rate || 0)} onChange={(v: string) => updateField('weekend_nightly_rate', v)} suffix={getCurrencySymbol()} />
                      <SmallInput label="Security Deposit" placeholder="0" value={String(formData.security_deposit_amount || 0)} onChange={(v: string) => updateField('security_deposit_amount', v)} suffix={getCurrencySymbol()} />
                      <SmallInput label="Cleaning Fee" placeholder="0" value={String(formData.cleaning_fee || 0)} onChange={(v: string) => updateField('cleaning_fee', v)} suffix={getCurrencySymbol()} />
                      <SmallInput label="Service Fee" placeholder="0" value={String(formData.service_fee || 0)} onChange={(v: string) => updateField('service_fee', v)} suffix={getCurrencySymbol()} />
                      <SmallInput label="Extra Guest Fee" placeholder="0" value={String(formData.extra_guest_fee || 0)} onChange={(v: string) => updateField('extra_guest_fee', v)} suffix={getCurrencySymbol()} />
                      <SmallInput label="Extra Guest Threshold" placeholder="1" value={String(formData.extra_guest_threshold || 0)} onChange={(v: string) => updateField('extra_guest_threshold', v)} suffix="Guests" />
                      <SmallInput label="Weekly Discount (%)" placeholder="0" value={String(formData.weekly_discount_percent || 0)} onChange={(v: string) => updateField('weekly_discount_percent', v)} suffix="%" />
                      <SmallInput label="Monthly Discount (%)" placeholder="0" value={String(formData.monthly_discount_percent || 0)} onChange={(v: string) => updateField('monthly_discount_percent', v)} suffix="%" />
                    </div>
                  )}
                </div>
              </div>

              {/* Amenities Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Sparkles size={24} />
                  Amenities
                </h2>
                {AMENITY_GROUPS.map((group, idx) => (
                  <div key={idx} className="mb-6">
                    <h3 className="text-lg font-bold mb-4 text-gray-900">{group.title}</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {group.items.map((item) => {
                        const active = isAmenityActive(item);
                        return (
                          <button
                            key={item.id}
                            onClick={() => toggleAmenity(item)}
                            className={`flex items-center justify-start p-3 rounded-2xl border transition-all ${
                              active ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'
                            }`}
                          >
                            <item.icon className="mr-3 text-gray-700" size={20}/>
                            <span className="font-medium text-sm text-gray-800">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Policies & Rules Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <ShieldAlert size={24} />
                  Policies & Rules
                </h2>
                <div className="space-y-6">
                  <TextArea label="House Rules" value={formData.house_rules} onChange={(v: string) => updateField('house_rules', v)} placeholder="e.g. No shoes in the house, quiet after 10 PM..." />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <TextArea label="Cancellation Policy" value={formData.cancellation_policy} onChange={(v: string) => updateField('cancellation_policy', v)} placeholder="Describe your cancellation policy..." />
                    <TextArea label="Damage Policy" value={formData.damage_policy} onChange={(v: string) => updateField('damage_policy', v)} placeholder="Policy regarding damages..." />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Min Nights</label>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateField('min_nights', Math.max(1, formData.min_nights - 1))} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                        <span className="flex-1 text-center font-bold text-xl">{formData.min_nights}</span>
                        <button onClick={() => updateField('min_nights', formData.min_nights + 1)} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Max Nights</label>
                      <input 
                        type="number" 
                        className="w-full bg-gray-50 p-3 rounded-2xl border border-gray-300 text-xl font-bold text-center focus:outline-none"
                        placeholder="No limit"
                        value={formData.max_nights || ''}
                        onChange={(e) => updateField('max_nights', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Prep Time (Days)</label>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateField('preparation_time_days', Math.max(0, formData.preparation_time_days - 1))} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                        <span className="flex-1 text-center font-bold text-xl">{formData.preparation_time_days}</span>
                        <button onClick={() => updateField('preparation_time_days', formData.preparation_time_days + 1)} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Booking Settings Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Calendar size={24} />
                  Booking Settings
                </h2>
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center ${formData.is_instant_book ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-400'}`}>
                        <Zap size={24} fill={formData.is_instant_book ? "currentColor" : "none"}/>
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-gray-900">Instant Confirmation</h3>
                        <p className="text-sm text-gray-500">Enable automatic booking confirmation</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked={formData.is_instant_book} onChange={(e) => updateField('is_instant_book', e.target.checked)} />
                      <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-rose-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-7 after:w-7 after:transition-all peer-checked:bg-black"></div>
                    </label>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Check-in From</label>
                      <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_in_from} onChange={(e) => updateField('check_in_from', e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Check-in Until</label>
                      <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_in_until} onChange={(e) => updateField('check_in_until', e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Check-out By</label>
                      <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_out_by} onChange={(e) => updateField('check_out_by', e.target.value)} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Self Check-in Type</label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {SELF_CHECK_IN_TYPES.map((type) => (
                        <button
                          key={type.id}
                          onClick={() => updateField('self_check_in_type', type.id)}
                          className={`h-20 flex flex-col items-center justify-center p-3 rounded-2xl border transition-all ${
                            formData.self_check_in_type === type.id ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          <type.icon className="mb-1 text-gray-700" size={20}/>
                          <span className="font-semibold text-xs text-center text-gray-800">{type.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <TextArea label="Check-in Instructions" value={formData.check_in_instructions} onChange={(v: string) => updateField('check_in_instructions', v)} placeholder="Detailed check-in instructions..." />
                  <TextArea label="Check-out Instructions" value={formData.check_out_instructions} onChange={(v: string) => updateField('check_out_instructions', v)} placeholder="Check-out procedures..." />

                  {/* Blocked Dates Section (Edit mode) */}
                  <div className="mt-4 bg-gray-50 border border-gray-200 rounded-3xl p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                          <AlertCircle size={18} className="text-amber-500" />
                          Blocked Dates
                        </h3>
                        <p className="text-sm text-gray-500">Add or remove blackout dates for this property.</p>
                      </div>
                      <button
                        onClick={() => setShowBlockedDatesCalendar(true)}
                        className="px-4 py-2 bg-black text-white rounded-full text-sm font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2"
                      >
                        <Plus size={14} /> Block Dates
                      </button>
                    </div>

                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {Array.isArray(formData.blackout_dates) && formData.blackout_dates.length > 0 ? (
                        formData.blackout_dates.map((blocked: any, index: number) => {
                          const startDate = blocked.start ? new Date(blocked.start) : null;
                          const endDate = blocked.end ? new Date(blocked.end) : null;
                          const isRange = startDate && endDate && startDate.getTime() !== endDate.getTime();

                          return (
                            <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-black rounded-xl border border-gray-200 dark:border-gray-700">
                              <div className="flex items-center gap-2">
                                <Calendar size={14} className="text-gray-500" />
                                <span className="text-sm font-medium text-gray-900">
                                  {startDate ? startDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                                  {isRange && endDate ? ` - ${endDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                                </span>
                              </div>
                              <button
                                onClick={() => {
                                  const updated = [...formData.blackout_dates];
                                  updated.splice(index, 1);
                                  updateField('blackout_dates', updated);
                                }}
                                className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 size={14} className="text-red-500" />
                              </button>
                            </div>
                          );
                        })
                      ) : (
                        <div className="text-center py-4 text-gray-400 text-sm">
                          No blocked dates set
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Photos Section (Edit Mode) */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Camera size={24} />
                  Photos
                </h2>
                <p className="text-gray-500 mb-4">Upload up to 10 images (max 4MB each).</p>

                <div className="space-y-4">
                  <div 
                    className="border-2 border-dashed border-gray-300 rounded-3xl bg-gray-50 h-48 flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-gray-100 transition"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={48} className="text-gray-400 mb-3" />
                    <div className="font-semibold text-lg mb-1">Drop your images here</div>
                    <span className="underline font-semibold text-gray-900">
                      {uploadingImages ? 'Uploading...' : 'Select from device'}
                    </span>
                    <input 
                      ref={fileInputRef}
                      type="file" 
                      className="hidden" 
                      multiple 
                      accept="image/*"
                      onChange={(e) => handlePropertyImagesUpload(e.target.files)}
                    />
                  </div>

                  {uploadedImages.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      {uploadedImages.map((url, idx) => (
                        <div key={idx} className="relative group">
                          <img 
                            src={url} 
                            alt={`Property ${idx + 1}`} 
                            className="w-full h-32 object-cover rounded-xl border border-gray-200"
                          />
                          <button
                            type="button"
                            onClick={async (e) => {
                              e.stopPropagation();
                              // attempt delete from storage
                              const parts = url.split('/storage/v1/object/public/propertyimage/');
                              if (parts.length === 2) {
                                const filePath = parts[1];
                                try {
                                  const { error } = await (supabase as any)
                                    .storage
                                    .from('propertyimage')
                                    .remove([filePath]);
                                  if (error) {
                                    console.warn('Delete failed', error);
                                  }
                                } catch (err) {
                                  console.warn('Delete error', err);
                                }
                              }
                              const remaining = uploadedImages.filter((_, i) => i !== idx);
                              setUploadedImages(remaining);
                              updateField('images', remaining);
                            }}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Guest Policies Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Users size={24} />
                  Guest Policies
                </h2>
                <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                  {[
                    { key: 'allow_children', label: 'Allow Children', icon: Users, sub: 'Ages 2-12' },
                    { key: 'allow_infants', label: 'Allow Infants', icon: Baby, sub: 'Under 2' },
                    { key: 'allow_pets', label: 'Allow Pets', icon: Dog, sub: 'Service animals are always allowed' },
                    { key: 'allow_smoking', label: 'Allow Smoking', icon: Cigarette, sub: 'In designated areas only' },
                    { key: 'allow_events', label: 'Allow Events', icon: PartyPopper, sub: 'Parties or gatherings' },
                  ].map((policy) => (
                    <div key={policy.key} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
                          <policy.icon size={20}/>
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">{policy.label}</div>
                          <div className="text-xs text-gray-500">{policy.sub}</div>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={(formData as any)[policy.key]} onChange={(e) => updateField(policy.key, e.target.checked)} />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Management Info Section */}
              <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 md:p-8">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <User size={24} />
                  Management Information
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input label="Manager Name" prefix={<User size={14}/>} value={formData.manager_name} onChange={(v: string) => updateField('manager_name', v)} placeholder="Full Name" />
                  <Input label="Manager Reference Code" prefix={<FileText size={14}/>} value={formData.manager_reference_code} onChange={(v: string) => updateField('manager_reference_code', v)} placeholder="REF-123" />
                  <Input label="Contact Phone" prefix={<Phone size={14}/>} value={formData.contact_phone} onChange={(v: string) => updateField('contact_phone', v)} placeholder="+44 123 456 7890" />
                  <Input label="Contact Email" prefix={<Mail size={14}/>} value={formData.contact_email} onChange={(v: string) => updateField('contact_email', v)} placeholder="contact@example.com" />
                  <Input label="On-Site Contact Name" prefix={<User size={14}/>} value={formData.on_site_contact_name} onChange={(v: string) => updateField('on_site_contact_name', v)} placeholder="Name" />
                  <Input label="On-Site Contact Phone" prefix={<Phone size={14}/>} value={formData.on_site_contact_phone} onChange={(v: string) => updateField('on_site_contact_phone', v)} placeholder="Phone" />
                </div>
                <div className="mt-6">
                  <TextArea label="Internal Notes" value={formData.notes_for_internal_review} onChange={(v: string) => updateField('notes_for_internal_review', v)} placeholder="Private notes for staff..." />
                </div>
              </div>

              {/* Save Button */}
              <div className="sticky bottom-0 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-700 py-6 -mx-6 md:-mx-12 px-6 md:px-12">
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !getResolvedPropertyName()}
                  className={`
                    w-full px-8 py-4 rounded-full font-semibold text-white transition-all transform active:scale-95
                    bg-black hover:bg-gray-900
                    ${isSubmitting || !getResolvedPropertyName() ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            /* ADD MODE: Step-based wizard */
            <div className="w-full h-full p-6 md:p-12 animate-fadeIn bg-white dark:bg-black" key={step}>
            
            {/* STEP 0: INTRO */}
            {step === 0 && (
              <div className="grid md:grid-cols-2 gap-12 h-full items-center">
                <div className="flex flex-col justify-center animate-slideInLeft">
                  <h1 className="text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white mb-6">
                    {property?.id ? 'Edit property' : 'Add a new property'}
                  </h1>
                  {property?.id && (
                    <p className="text-gray-500 dark:text-gray-300 text-lg mb-4">
                      Editing: {property.property_name || property.title || 'Property'}
                    </p>
                  )}
                </div>
                <div className="space-y-8 animate-slideInRight">
                  <div className="flex items-start gap-4 pb-8 border-b border-gray-100 dark:border-gray-700">
                    <div className="text-lg font-bold text-gray-900 dark:text-white">1</div>
                    <div>
                      <h3 className="text-xl font-semibold mb-1 text-gray-900 dark:text-white">Share your property details</h3>
                      <p className="text-gray-500 dark:text-gray-300">Provide location and capacity information to get started.</p>
                    </div>
                    <div className="ml-auto w-20 h-20 bg-gray-100 dark:bg-black rounded-2xl flex items-center justify-center border border-gray-200 dark:border-gray-700">
                      <BedDouble className="text-gray-400 dark:text-gray-500" />
                    </div>
                  </div>
                   <div className="flex items-start gap-4 pb-8 border-b border-gray-100 dark:border-gray-700">
                    <div className="text-lg font-bold text-gray-900 dark:text-white">2</div>
                    <div>
                      <h3 className="text-xl font-semibold mb-1 text-gray-900 dark:text-white">Highlight your property features</h3>
                      <p className="text-gray-500 dark:text-gray-300">Upload high-quality photos and write a compelling description.</p>
                    </div>
                    <div className="ml-auto w-20 h-20 bg-gray-100 dark:bg-black rounded-2xl flex items-center justify-center border border-gray-200 dark:border-gray-700">
                      <Camera className="text-gray-400 dark:text-gray-500" />
                    </div>
                  </div>
                   <div className="flex items-start gap-4">
                    <div className="text-lg font-bold text-gray-900 dark:text-white">3</div>
                    <div>
                      <h3 className="text-xl font-semibold mb-1 text-gray-900 dark:text-white">Finalize and go live</h3>
                      <p className="text-gray-500 dark:text-gray-300">Set your rates, review your settings, and launch your listing.</p>
                    </div>
                    <div className="ml-auto w-20 h-20 bg-gray-100 dark:bg-black rounded-2xl flex items-center justify-center border border-gray-200 dark:border-gray-700">
                      <CheckCircle2 className="text-gray-400 dark:text-gray-500" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 1: CATEGORY */}
            {step === 1 && (
              <div className="max-w-4xl mx-auto mt-8">
                <h2 className="text-3xl font-semibold mb-10 text-center animate-fadeIn text-gray-900 dark:text-white">Select the category that best fits your property</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pb-20">
                  {PROPERTY_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => updateField('property_type', cat.id)}
                      className={`
                        h-24 flex flex-col items-start justify-center pl-6 rounded-3xl border-2 transition-all duration-200 hover:border-black
                        ${formData.property_type === cat.id ? 'border-black bg-gray-50' : 'border-gray-200 bg-white'}
                      `}
                    >
                      <cat.icon size={28} className="mb-2 text-gray-800" />
                      <span className="font-semibold text-sm text-gray-800">{cat.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: PRIVACY TYPE */}
            {step === 2 && (
              <div className="max-w-2xl mx-auto mt-12">
                <h2 className="text-3xl font-semibold mb-10 text-center text-gray-900 dark:text-white">What kind of space are you renting?</h2>
                <div className="space-y-4">
                  {PRIVACY_TYPES.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => updateField('rental_type', type.id)}
                      className={`
                        w-full flex items-center justify-between p-6 rounded-3xl border transition-all
                        ${formData.rental_type === type.id ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'}
                      `}
                    >
                      <div className="text-left">
                        <h3 className="font-semibold text-lg">{type.title}</h3>
                        <p className="text-gray-500 text-sm mt-1">{type.desc}</p>
                      </div>
                      <type.icon size={28} className="text-gray-800 ml-4" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: LOCATION */}
            {step === 3 && (
              <div className="max-w-xl mx-auto mt-8">
                <h2 className="text-3xl font-semibold mb-2">Where is your property situated?</h2>
                <p className="text-gray-500 mb-8">The exact address is provided to guests only after booking confirmation.</p>
                
                <div className="space-y-4">
                   <div className="relative">
                     <div className="absolute top-4 left-4"><MapPin className="text-gray-900" size={20}/></div>
                     <input 
                      type="text" 
                      placeholder="Enter your address" 
                      className="w-full pl-12 pr-4 py-4 border border-gray-400 rounded-full text-gray-900 font-medium shadow-sm"
                      value={formData.full_address_display}
                      onChange={(e) => updateField('full_address_display', e.target.value)}
                     />
                   </div>
                   <div className="pt-4 space-y-4 animate-fadeIn">
                      <Input label="Country / Region" value={formData.country} onChange={(v: string)=>updateField('country', v)} placeholder="e.g. United Kingdom" />
                      <Input label="Street Address" value={formData.street_line_1} onChange={(v: string)=>updateField('street_line_1', v)} placeholder="House name / number + street" />
                      <Input label="Apartment, suite, etc. (Optional)" value={formData.unit_number} onChange={(v: string)=>updateField('unit_number', v)} placeholder="Apt 1, Floor 2" />
                      <div className="grid grid-cols-2 gap-4">
                        <Input label="City" value={formData.city} onChange={(v: string)=>updateField('city', v)} placeholder="e.g. London" />
                        <Input label="Postcode" value={formData.postcode} onChange={(v: string)=>updateField('postcode', v)} placeholder="e.g. W1 2AB" />
                      </div>
                   </div>
                </div>
              </div>
            )}

            {/* STEP 4: BASICS */}
            {step === 4 && (
              <div className="max-w-xl mx-auto mt-12">
                <h2 className="text-3xl font-semibold mb-2">Define the basic capacity of your space</h2>
                <p className="text-gray-500 mb-8">Let's start with the guest count and room breakdown.</p>
                
                <div className="bg-white">
                  <Counter label="Guests" subLabel="" value={formData.max_guests} onChange={(v) => updateField('max_guests', v)} min={1} />
                  <Counter label="Bedrooms" subLabel="" value={formData.bedrooms} onChange={(v) => updateField('bedrooms', v)} />
                  <Counter label="Beds" subLabel="" value={formData.beds} onChange={(v) => updateField('beds', v)} min={1} />
                  <Counter label="Bathrooms" subLabel="" value={formData.bathrooms} onChange={(v) => updateField('bathrooms', v)} min={0.5} />
                </div>
              </div>
            )}

            {/* STEP 5: ROOM DETAILS */}
            {step === 5 && (
              <div className="max-w-4xl mx-auto mt-12">
                <h2 className="text-3xl font-semibold mb-2">Room Details</h2>
                <p className="text-gray-500 mb-8">Does your property have multiple rooms that need individual management?</p>

                {/* Multiple Rooms Toggle */}
                <div className="bg-white dark:bg-black p-6 rounded-3xl border border-gray-200 dark:border-gray-700 mb-6">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-1">My property has multiple rooms</h3>
                      <p className="text-sm text-gray-500">Enable this if your property has multiple rooms that need individual management</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={hasMultipleRooms}
                        onChange={(e) => {
                          setHasMultipleRooms(e.target.checked);
                          if (!e.target.checked) {
                            setRooms([]);
                            updateField('room_details', null);
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-black"></div>
                    </label>
                  </div>

                  {/* Room Management Section - Only shown if toggle is enabled */}
                  {hasMultipleRooms && (
                    <div className="space-y-6 pt-6 border-t border-gray-200">
                      {/* Add/Edit Room Form */}
                      <div className="bg-gray-50 p-6 rounded-3xl border border-gray-200">
                        <h3 className="text-xl font-semibold mb-4 text-gray-900">
                          {editingRoomId ? 'Edit Room Type' : 'Add Room Type'}
                        </h3>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                          <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Room Type/Name *</label>
                            <input
                              type="text"
                              value={currentRoom.room_type}
                              onChange={(e) => setCurrentRoom({ ...currentRoom, room_type: e.target.value })}
                              placeholder="e.g., Deluxe, Standard, Suite"
                              className="w-full p-4 border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Number of Rooms *</label>
                            <div className="flex items-center gap-4">
                              <button
                                onClick={() => setCurrentRoom({ ...currentRoom, room_count: Math.max(1, currentRoom.room_count - 1) })}
                                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                              >
                                <Minus size={14} />
                              </button>
                              <input
                                type="number"
                                min="1"
                                value={currentRoom.room_count}
                                onChange={(e) => {
                                  const value = parseInt(e.target.value) || 1;
                                  setCurrentRoom({ ...currentRoom, room_count: Math.max(1, value) });
                                }}
                                className="flex-1 text-center font-bold text-xl border border-gray-300 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                              />
                              <button
                                onClick={() => setCurrentRoom({ ...currentRoom, room_count: currentRoom.room_count + 1 })}
                                className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Tabs for Amenities, Details, and Capacity */}
                        <div className="mb-4">
                          <div className="flex gap-2 border-b border-gray-200">
                            <button
                              onClick={() => setActiveTab('amenities')}
                              className={`px-4 py-2 font-medium transition-colors ${
                                activeTab === 'amenities'
                                  ? 'border-b-2 border-black text-black'
                                  : 'text-gray-500 hover:text-gray-700'
                              }`}
                            >
                              Amenities
                            </button>
                            <button
                              onClick={() => setActiveTab('details')}
                              className={`px-4 py-2 font-medium transition-colors ${
                                activeTab === 'details'
                                  ? 'border-b-2 border-black text-black'
                                  : 'text-gray-500 hover:text-gray-700'
                              }`}
                            >
                              Details
                            </button>
                            <button
                              onClick={() => setActiveTab('capacity')}
                              className={`px-4 py-2 font-medium transition-colors ${
                                activeTab === 'capacity'
                                  ? 'border-b-2 border-black text-black'
                                  : 'text-gray-500 hover:text-gray-700'
                              }`}
                            >
                              Capacity
                            </button>
                          </div>

                          {activeTab === 'amenities' && (
                            <div className="mt-4">
                              <p className="text-sm text-gray-500 mb-4">Select amenities for this room type</p>
                              
                              {/* All Amenity Groups */}
                              {AMENITY_GROUPS.map((group, groupIdx) => (
                                <div key={groupIdx} className="mb-6">
                                  <h4 className="text-md font-semibold mb-3 text-gray-900">{group.title}</h4>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                    {group.items.map((item) => {
                                      const isSelected = currentRoom.amenities.includes(item.label);
                                      return (
                                        <button
                                          key={item.id}
                                          onClick={() => toggleRoomAmenity(item.label)}
                                          className={`flex items-center p-3 rounded-2xl border transition-all ${
                                            isSelected
                                              ? 'border-black bg-gray-50 ring-1 ring-black'
                                              : 'border-gray-200 hover:border-gray-400'
                                          }`}
                                        >
                                          <item.icon className="mr-2 text-gray-700" size={20} />
                                          <span className="font-medium text-sm text-gray-800">{item.label}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ))}

                              {/* Custom Amenities Section */}
                              <div className="mt-6 pt-6 border-t border-gray-200">
                                <h4 className="text-md font-semibold mb-3 text-gray-900">Other Features</h4>
                                <p className="text-sm text-gray-500 mb-4">Add custom features like "Kayak", "Garden", "Piano", etc.</p>
                                
                                <div className="flex gap-2 mb-4">
                                  <input 
                                    type="text" 
                                    value={customRoomAmenityInput}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomRoomAmenityInput(e.target.value)}
                                    onKeyDown={handleKeyDownRoomAmenity}
                                    placeholder="Type feature name..."
                                    className="flex-1 p-4 border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                                  />
                                  <button 
                                    onClick={handleAddCustomRoomAmenity}
                                    className="bg-black text-white px-6 rounded-3xl font-semibold hover:bg-gray-800 transition"
                                  >
                                    Add
                                  </button>
                                </div>

                                {/* Display Custom Amenities */}
                                {currentRoom.amenities.length > 0 && (
                                  <div className="mt-4">
                                    <p className="text-sm font-medium text-gray-700 mb-2">Selected Amenities:</p>
                                    <div className="flex flex-wrap gap-2">
                                      {currentRoom.amenities.map((amenity, idx) => {
                                        const isPredefined = AMENITY_GROUPS.some(g => g.items.some(i => i.label === amenity));
                                        return (
                                          <div key={idx} className="flex items-center bg-gray-100 px-3 py-1 rounded-full border border-gray-200">
                                            <span className="font-medium text-sm text-gray-800 mr-2">{amenity}</span>
                                            {!isPredefined && (
                                              <button 
                                                onClick={() => handleRemoveCustomRoomAmenity(amenity)}
                                                className="text-gray-500 hover:text-red-500 transition"
                                              >
                                                <X size={16} />
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {activeTab === 'details' && (
                            <div className="mt-4">
                              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Room Details</label>
                              <textarea
                                value={currentRoom.details}
                                onChange={(e) => setCurrentRoom({ ...currentRoom, details: e.target.value })}
                                placeholder="Enter detailed information about this room type..."
                                className="w-full p-4 border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-transparent transition-all h-32 resize-none"
                              />
                            </div>
                          )}

                          {activeTab === 'capacity' && (
                            <div className="mt-4">
                              <p className="text-sm text-gray-500 mb-4">Set the capacity and accommodation details for this room type</p>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Max Adults *</label>
                                  <div className="flex items-center gap-4">
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          max_adults: Math.max(1, currentRoom.capacity.max_adults - 1) 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      min="1"
                                      value={currentRoom.capacity.max_adults}
                                      onChange={(e) => {
                                        const value = parseInt(e.target.value) || 1;
                                        setCurrentRoom({ 
                                          ...currentRoom, 
                                          capacity: { 
                                            ...currentRoom.capacity, 
                                            max_adults: Math.max(1, value) 
                                          } 
                                        });
                                      }}
                                      className="flex-1 text-center font-bold text-xl border border-gray-300 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          max_adults: currentRoom.capacity.max_adults + 1 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Max Children</label>
                                  <div className="flex items-center gap-4">
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          max_children: Math.max(0, currentRoom.capacity.max_children - 1) 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      min="0"
                                      value={currentRoom.capacity.max_children}
                                      onChange={(e) => {
                                        const value = parseInt(e.target.value) || 0;
                                        setCurrentRoom({ 
                                          ...currentRoom, 
                                          capacity: { 
                                            ...currentRoom.capacity, 
                                            max_children: Math.max(0, value) 
                                          } 
                                        });
                                      }}
                                      className="flex-1 text-center font-bold text-xl border border-gray-300 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          max_children: currentRoom.capacity.max_children + 1 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Beds *</label>
                                  <div className="flex items-center gap-4">
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          beds: Math.max(1, currentRoom.capacity.beds - 1) 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      min="1"
                                      value={currentRoom.capacity.beds}
                                      onChange={(e) => {
                                        const value = parseInt(e.target.value) || 1;
                                        setCurrentRoom({ 
                                          ...currentRoom, 
                                          capacity: { 
                                            ...currentRoom.capacity, 
                                            beds: Math.max(1, value) 
                                          } 
                                        });
                                      }}
                                      className="flex-1 text-center font-bold text-xl border border-gray-300 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          beds: currentRoom.capacity.beds + 1 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Bathrooms *</label>
                                  <div className="flex items-center gap-4">
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          bathrooms: Math.max(0.5, currentRoom.capacity.bathrooms - 0.5) 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Minus size={14} />
                                    </button>
                                    <input
                                      type="number"
                                      min="0.5"
                                      step="0.5"
                                      value={currentRoom.capacity.bathrooms}
                                      onChange={(e) => {
                                        const value = parseFloat(e.target.value) || 0.5;
                                        setCurrentRoom({ 
                                          ...currentRoom, 
                                          capacity: { 
                                            ...currentRoom.capacity, 
                                            bathrooms: Math.max(0.5, value) 
                                          } 
                                        });
                                      }}
                                      className="flex-1 text-center font-bold text-xl border border-gray-300 rounded-2xl p-2 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                    <button
                                      onClick={() => setCurrentRoom({ 
                                        ...currentRoom, 
                                        capacity: { 
                                          ...currentRoom.capacity, 
                                          bathrooms: currentRoom.capacity.bathrooms + 0.5 
                                        } 
                                      })}
                                      className="w-10 h-10 rounded-full border border-gray-300 flex items-center justify-center hover:border-black"
                                    >
                                      <Plus size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex gap-3">
                          {editingRoomId ? (
                            <>
                              <button
                                onClick={updateRoom}
                                className="flex-1 bg-black text-white font-semibold py-3 rounded-3xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                              >
                                <Check size={18} />
                                Update Room
                              </button>
                              <button
                                onClick={cancelEditingRoom}
                                className="px-6 bg-gray-200 text-gray-800 font-semibold py-3 rounded-3xl hover:bg-gray-300 transition-colors"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={addRoom}
                              className="w-full bg-black text-white font-semibold py-3 rounded-3xl hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                            >
                              <Plus size={18} />
                              Add Room Type
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Added Rooms List */}
                      {rooms.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-xl font-semibold text-gray-900">Added Rooms</h3>
                          {rooms.map((room) => (
                            <div key={room.id} className="bg-white dark:bg-black p-6 rounded-3xl border border-gray-200 dark:border-gray-700">
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex-1">
                                <h4 className="text-lg font-semibold text-gray-900">{room.room_type}</h4>
                                <p className="text-sm text-gray-500">{room.room_count} room(s)</p>
                                
                                {/* Capacity Information */}
                                {room.capacity && (
                                  <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-600">
                                    <span className="flex items-center gap-1">
                                      <Users size={14} />
                                      {room.capacity.max_adults} adult{room.capacity.max_adults !== 1 ? 's' : ''}
                                      {room.capacity.max_children > 0 && `, ${room.capacity.max_children} child${room.capacity.max_children !== 1 ? 'ren' : ''}`}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <BedDouble size={14} />
                                      {room.capacity.beds} bed{room.capacity.beds !== 1 ? 's' : ''}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Bath size={14} />
                                      {room.capacity.bathrooms} bathroom{room.capacity.bathrooms !== 1 ? 's' : ''}
                                    </span>
                                  </div>
                                )}
                                
                                {/* Room Images Preview */}
                                {room.images && room.images.length > 0 && (
                                  <div className="mt-3">
                                    <p className="text-xs text-gray-500 mb-2">{room.images.length} image(s) uploaded</p>
                                    <div className="flex gap-2">
                                      {room.images.slice(0, 3).map((imgUrl, imgIdx) => (
                                        <img
                                          key={imgIdx}
                                          src={imgUrl}
                                          alt={`${room.room_type} ${imgIdx + 1}`}
                                          className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                                        />
                                      ))}
                                      {room.images.length > 3 && (
                                        <div className="w-16 h-16 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center text-xs text-gray-500 font-medium">
                                          +{room.images.length - 3}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                                
                                {room.details && (
                                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{room.details}</p>
                                )}
                                {room.amenities.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-2">
                                    {room.amenities.slice(0, 5).map((amenity, idx) => (
                                      <span
                                        key={idx}
                                        className="bg-gray-100 px-2 py-1 rounded-full text-xs text-gray-700"
                                      >
                                        {amenity}
                                      </span>
                                    ))}
                                    {room.amenities.length > 5 && (
                                      <span className="text-xs text-gray-500">+{room.amenities.length - 5} more</span>
                                    )}
                                  </div>
                                )}
                              </div>
                                <div className="flex gap-2 ml-4">
                                  <button
                                    onClick={() => startEditingRoom(room.id)}
                                    className="text-blue-500 hover:text-blue-700 transition-colors p-2 hover:bg-blue-50 rounded-lg"
                                    title="Edit Room"
                                  >
                                    <Settings size={20} />
                                  </button>
                                  <button
                                    onClick={() => removeRoom(room.id)}
                                    className="text-red-500 hover:text-red-700 transition-colors p-2 hover:bg-red-50 rounded-lg"
                                    title="Delete Room"
                                  >
                                    <Trash2 size={20} />
                                  </button>
                                </div>
                              </div>

                              {/* Room Numbers Section */}
                              <div className="mt-4 pt-4 border-t border-gray-200">
                                <div className="flex items-center justify-between mb-3">
                                  <div>
                                    <h5 className="font-semibold text-gray-900 mb-1">Enter Room Numbers</h5>
                                    <p className="text-sm text-gray-500">Assign room numbers for each room of this type</p>
                                  </div>
                                  <button
                                    onClick={() => autoPopulateRoomNumbers(room.id)}
                                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-2xl text-sm font-medium text-gray-700 transition-colors"
                                  >
                                    Auto Populate
                                  </button>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                                  {room.room_numbers.map((num, idx) => (
                                    <input
                                      key={idx}
                                      type="text"
                                      value={num}
                                      onChange={(e) => {
                                        const newNumbers = [...room.room_numbers];
                                        newNumbers[idx] = e.target.value;
                                        updateRoomNumbers(room.id, newNumbers);
                                      }}
                                      placeholder="Room #"
                                      className="p-2 border border-gray-300 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                                    />
                                  ))}
                                </div>
                              </div>
                              
                              {/* Edit Mode Indicator */}
                              {editingRoomId === room.id && (
                                <div className="mt-4 pt-4 border-t border-blue-200 bg-blue-50 p-3 rounded-xl">
                                  <p className="text-sm text-blue-700 font-medium">
                                    <Settings size={16} className="inline mr-2" />
                                    Editing this room. Use the form above to make changes.
                                  </p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 6: AMENITIES */}
            {step === 6 && (
              <div className="max-w-3xl mx-auto mt-8">
                <h2 className="text-3xl font-semibold mb-2 text-center">What amenities does your property offer?</h2>
                <p className="text-gray-500 mb-8 text-center">Enhancing your listing with features attracts more guests.</p>
                
                {AMENITY_GROUPS.map((group, idx) => (
                  <div key={idx} className="mb-10">
                    <h3 className="text-lg font-bold mb-4 text-gray-900">{group.title}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {group.items.map((item) => {
                        const active = isAmenityActive(item);
                        return (
                          <button
                            key={item.id}
                            onClick={() => toggleAmenity(item)}
                            className={`
                              flex items-center justify-start p-4 rounded-3xl border transition-all
                              ${active ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'}
                            `}
                          >
                            <item.icon className="mr-4 text-gray-700" size={24}/>
                            <span className="font-medium text-lg text-gray-800">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="pt-8 pb-20 border-t border-gray-100">
                    <h3 className="text-lg font-bold mb-4 text-gray-800">Other Features</h3>
                    <p className="text-sm text-gray-500 mb-4">Add features like "Kayak", "Garden", "Piano", etc.</p>
                    
                    <div className="flex gap-2 mb-4">
                        <input 
                            type="text" 
                            value={customAmenityInput}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCustomAmenityInput(e.target.value)}
                            onKeyDown={handleKeyDownAmenity}
                            placeholder="Type feature name..."
                            className="flex-1 p-4 border border-gray-400 rounded-3xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-900"
                        />
                        <button 
                            onClick={handleAddCustomAmenity}
                            className="bg-black text-white px-6 rounded-3xl font-semibold hover:bg-gray-800 transition"
                        >
                            Add
                        </button>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        {formData.amenities.map((amenity: string, index: number) => {
                           const isPredefined = AMENITY_GROUPS.some(g => g.items.some(i => i.label === amenity));
                           if (isPredefined) return null;

                           return (
                            <div key={index} className="flex items-center bg-gray-100 px-4 py-2 rounded-full border border-gray-200">
                                <span className="font-medium text-gray-800 mr-2">{amenity}</span>
                                <button 
                                    onClick={() => handleRemoveCustomAmenity(amenity)}
                                    className="text-gray-500 hover:text-red-500 transition"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                           );
                        })}
                    </div>
                </div>
              </div>
            )}

             {/* STEP 7: PHOTOS */}
             {step === 7 && (
              <div className="max-w-4xl mx-auto mt-8">
                <h2 className="text-3xl font-semibold mb-2">Showcase your {formData.property_type || 'property'} with photos</h2>
                <p className="text-gray-500 mb-8">Upload images for your property. {hasMultipleRooms && rooms.length > 0 ? 'Each room type can have up to 5 images.' : 'Upload at least 5 images to start. You can edit this gallery anytime.'}</p>
                
                {/* Room-Specific Image Upload */}
                {hasMultipleRooms && rooms.length > 0 ? (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-3xl p-4 mb-6">
                      <p className="text-sm text-blue-800">
                        <strong>Multiple Rooms Detected:</strong> Upload images for each room type below. Maximum 5 images per room type (up to 4MB each).
                      </p>
                    </div>

                    {rooms.map((room) => {
                      const roomImages = Array.isArray(room.images) ? room.images : [];
                      const isUploading = uploadingRoomImages === room.id;

                      return (
                        <div key={room.id} className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6">
                          <div className="mb-4">
                            <h3 className="text-xl font-semibold text-gray-900 mb-1">{room.room_type}</h3>
                            <p className="text-sm text-gray-500">{room.room_count} room(s) • {roomImages.length}/5 images</p>
                          </div>

                          <div className="space-y-4">
                            <div 
                              className="border-2 border-dashed border-gray-300 rounded-3xl bg-gray-50 h-48 flex flex-col items-center justify-center p-8 text-center cursor-pointer hover:bg-gray-100 transition"
                              onClick={() => roomFileInputRefs.current[room.id]?.click()}
                            >
                              <Camera size={48} className="text-gray-400 mb-3" />
                              <div className="font-semibold text-lg mb-2">Drop images here</div>
                              <span className="underline font-semibold text-gray-900 text-sm">
                                {isUploading ? 'Uploading...' : 'Select from device'}
                              </span>
                              <p className="text-xs text-gray-500 mt-2">Max 5 images, 4MB each</p>
                              <input 
                                ref={(el) => { roomFileInputRefs.current[room.id] = el; }}
                                type="file" 
                                className="hidden" 
                                multiple 
                                accept="image/*"
                                onChange={(e) => {
                                  handleRoomImagesUpload(room.id, e.target.files);
                                  if (e.target) e.target.value = '';
                                }}
                              />
                            </div>

                            {roomImages.length > 0 && (
                              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                                {roomImages.map((url, idx) => (
                                  <div key={idx} className="relative group">
                                    <img 
                                      src={url} 
                                      alt={`${room.room_type} ${idx + 1}`} 
                                      className="w-full h-32 object-cover rounded-xl border border-gray-200"
                                    />
                                    <button
                                      type="button"
                                      onClick={async (e) => {
                                        e.stopPropagation();
                                        await removeRoomImage(room.id, idx);
                                      }}
                                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <X size={12} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Standard Property Image Upload */
                  <div className="space-y-4">
                    <div 
                      className="border-2 border-dashed border-gray-300 rounded-3xl bg-gray-50 h-56 flex flex-col items-center justify-center p-8 text-center cursor-pointer hover:bg-gray-100 transition"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera size={64} className="text-gray-400 mb-4" />
                      <div className="font-semibold text-xl mb-2">Drop your images here</div>
                      <span className="underline font-semibold text-gray-900">
                        {uploadingImages ? 'Uploading...' : 'Select from device'}
                      </span>
                      <input 
                        ref={fileInputRef}
                        type="file" 
                        className="hidden" 
                        multiple 
                        accept="image/*"
                        onChange={(e) => handlePropertyImagesUpload(e.target.files)}
                      />
                    </div>

                    {uploadedImages.length > 0 && (
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        {uploadedImages.map((url, idx) => (
                          <div key={idx} className="relative group">
                            <img 
                              src={url} 
                              alt={`Property ${idx + 1}`} 
                              className="w-full h-32 object-cover rounded-xl border border-gray-200"
                            />
                            <button
                              type="button"
                              onClick={async (e) => {
                                e.stopPropagation();
                                await (async () => {
                                  // attempt delete from storage
                                  const parts = url.split('/storage/v1/object/public/propertyimage/');
                                  if (parts.length === 2) {
                                    const filePath = parts[1];
                                    try {
                                      const { error } = await (supabase as any)
                                        .storage
                                        .from('propertyimage')
                                        .remove([filePath]);
                                      if (error) {
                                        console.warn('Delete failed', error);
                                      }
                                    } catch (err) {
                                      console.warn('Delete error', err);
                                    }
                                  }
                                  const remaining = uploadedImages.filter((_, i) => i !== idx);
                                  setUploadedImages(remaining);
                                  updateField('images', remaining);
                                })();
                              }}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

             {/* STEP 8: TITLE & DESC */}
             {step === 8 && (
              <div className="max-w-xl mx-auto mt-8 animate-fadeIn">
                <h2 className="text-3xl font-semibold mb-2">Create a catchy title for your {formData.property_type || 'property'}</h2>
                <p className="text-gray-500 mb-8">A clear, engaging title helps your listing stand out.</p>
                
                <textarea 
                  value={formData.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  className="w-full p-4 text-2xl font-semibold border border-gray-400 rounded-3xl h-32 resize-none focus:ring-2 focus:ring-black focus:outline-none"
                  placeholder="e.g. Cozy Cottage near the Lake"
                  maxLength={50}
                />
                <div className="text-xs text-gray-500 font-bold mt-2">{formData.title.length}/50</div>

                <h2 className="text-3xl font-semibold mt-12 mb-2">Describe your property</h2>
                <p className="text-gray-500 mb-8">Tell potential guests what makes staying here unique.</p>
                <textarea 
                  value={formData.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  className="w-full p-4 text-lg border border-gray-400 rounded-3xl h-48 resize-none focus:ring-2 focus:ring-black focus:outline-none"
                  placeholder="You'll have a great time at this comfortable place to stay."
                />
              </div>
            )}

            {/* STEP 9: PRICING */}
            {step === 9 && (
              <div className="max-w-4xl mx-auto mt-6 text-center pb-32">
                <h2 className="text-3xl font-semibold mb-2">Establish your nightly rate</h2>
                <p className="text-gray-500 mb-6">You can adjust your pricing strategy at any time.</p>
                
                <div className="mb-6 flex justify-center">
                  <div className="relative">
                    <select 
                      value={formData.currency}
                      onChange={(e) => updateField('currency', e.target.value)}
                      className="appearance-none bg-gray-100 border border-gray-300 text-gray-900 font-bold py-2 pl-4 pr-10 rounded-full focus:outline-none focus:ring-2 focus:ring-black cursor-pointer hover:bg-gray-200 transition"
                    >
                      {CURRENCY_OPTIONS.map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-700">
                      <ChevronRight size={14} className="transform rotate-90"/>
                    </div>
                  </div>
                </div>

                {/* Room-Specific Pricing */}
                {hasMultipleRooms && rooms.length > 0 ? (
                  <div className="space-y-6 text-left">
                    <div className="bg-blue-50 border border-blue-200 rounded-3xl p-4 mb-6">
                      <p className="text-sm text-blue-800">
                        <strong>Multiple Rooms Detected:</strong> Set individual pricing for each room type below.
                      </p>
                    </div>
                    
                    {rooms.map((room) => (
                      <div key={room.id} className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <h3 className="text-xl font-semibold text-gray-900">{room.room_type}</h3>
                            <p className="text-sm text-gray-500">{room.room_count} room(s)</p>
                          </div>
                        </div>

                        {/* Base Nightly Rate */}
                        <div className="mb-6">
                          <label className="block text-sm font-semibold text-gray-700 mb-3">Base Nightly Rate</label>
                          <div className="flex items-center justify-center bg-gray-100 rounded-3xl p-4 border border-gray-200">
                            <button 
                              onClick={() => {
                                const newRooms = rooms.map(r => 
                                  r.id === room.id 
                                    ? { 
                                        ...r, 
                                        pricing: { 
                                          ...(r.pricing || {
                                            base_nightly_rate: 0,
                                            weekend_nightly_rate: 0,
                                            cleaning_fee: 0,
                                            service_fee: 0,
                                            extra_guest_fee: 0,
                                            security_deposit_amount: 0,
                                          }),
                                          base_nightly_rate: Math.max(0, (r.pricing?.base_nightly_rate || 0) - 5)
                                        }
                                      }
                                    : r
                                );
                                setRooms(newRooms);
                              }}
                              className="p-2 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition flex-shrink-0"
                            >
                              <Minus size={18} />
                            </button>
                            <div className="mx-4 flex items-center justify-center relative">
                              <span className="text-2xl font-bold text-gray-900 absolute left-0">{getCurrencySymbol()}</span>
                              <input 
                                type="number" 
                                className="w-32 text-4xl font-bold text-gray-900 bg-transparent text-center focus:outline-none no-spinners"
                                value={String(room.pricing?.base_nightly_rate || 0)}
                                onChange={(e) => {
                                  const newRooms = rooms.map(r => 
                                    r.id === room.id 
                                      ? { 
                                          ...r, 
                                          pricing: { 
                                            ...(r.pricing || {
                                              base_nightly_rate: 0,
                                              weekend_nightly_rate: 0,
                                              cleaning_fee: 0,
                                              service_fee: 0,
                                              extra_guest_fee: 0,
                                              security_deposit_amount: 0,
                                            }),
                                            base_nightly_rate: parseFloat(e.target.value) || 0
                                          }
                                        }
                                      : r
                                  );
                                  setRooms(newRooms);
                                }}
                                style={{ MozAppearance: 'textfield' }}
                              />
                            </div>
                            <button 
                              onClick={() => {
                                const newRooms = rooms.map(r => 
                                  r.id === room.id 
                                    ? { 
                                        ...r, 
                                        pricing: { 
                                          ...(r.pricing || {
                                            base_nightly_rate: 0,
                                            weekend_nightly_rate: 0,
                                            cleaning_fee: 0,
                                            service_fee: 0,
                                            extra_guest_fee: 0,
                                            security_deposit_amount: 0,
                                          }),
                                          base_nightly_rate: (r.pricing?.base_nightly_rate || 0) + 5
                                        }
                                      }
                                    : r
                                );
                                setRooms(newRooms);
                              }}
                              className="p-2 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition flex-shrink-0"
                            >
                              <Plus size={18} />
                            </button>
                          </div>
                        </div>

                        {/* Advanced Pricing for Room */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <SmallInput 
                            label="Weekend Nightly Rate" 
                            placeholder="0" 
                            value={String(room.pricing?.weekend_nightly_rate || 0)} 
                            onChange={(v: string) => {
                              const newRooms = rooms.map(r => 
                                r.id === room.id 
                                  ? { 
                                      ...r, 
                                      pricing: { 
                                        ...(r.pricing || {
                                          base_nightly_rate: 0,
                                          weekend_nightly_rate: 0,
                                          cleaning_fee: 0,
                                          service_fee: 0,
                                          extra_guest_fee: 0,
                                          security_deposit_amount: 0,
                                        }),
                                        weekend_nightly_rate: parseFloat(v) || 0
                                      }
                                    }
                                  : r
                              );
                              setRooms(newRooms);
                            }} 
                            suffix={getCurrencySymbol()} 
                          />
                          <SmallInput 
                            label="Cleaning Fee" 
                            placeholder="0" 
                            value={String(room.pricing?.cleaning_fee || 0)} 
                            onChange={(v: string) => {
                              const newRooms = rooms.map(r => 
                                r.id === room.id 
                                  ? { 
                                      ...r, 
                                      pricing: { 
                                        ...(r.pricing || {
                                          base_nightly_rate: 0,
                                          weekend_nightly_rate: 0,
                                          cleaning_fee: 0,
                                          service_fee: 0,
                                          extra_guest_fee: 0,
                                          security_deposit_amount: 0,
                                        }),
                                        cleaning_fee: parseFloat(v) || 0
                                      }
                                    }
                                  : r
                              );
                              setRooms(newRooms);
                            }} 
                            suffix={getCurrencySymbol()} 
                          />
                          <SmallInput 
                            label="Service Fee" 
                            placeholder="0" 
                            value={String(room.pricing?.service_fee || 0)} 
                            onChange={(v: string) => {
                              const newRooms = rooms.map(r => 
                                r.id === room.id 
                                  ? { 
                                      ...r, 
                                      pricing: { 
                                        ...(r.pricing || {
                                          base_nightly_rate: 0,
                                          weekend_nightly_rate: 0,
                                          cleaning_fee: 0,
                                          service_fee: 0,
                                          extra_guest_fee: 0,
                                          security_deposit_amount: 0,
                                        }),
                                        service_fee: parseFloat(v) || 0
                                      }
                                    }
                                  : r
                              );
                              setRooms(newRooms);
                            }} 
                            suffix={getCurrencySymbol()} 
                          />
                          <SmallInput 
                            label="Extra Guest Fee" 
                            placeholder="0" 
                            value={String(room.pricing?.extra_guest_fee || 0)} 
                            onChange={(v: string) => {
                              const newRooms = rooms.map(r => 
                                r.id === room.id 
                                  ? { 
                                      ...r, 
                                      pricing: { 
                                        ...(r.pricing || {
                                          base_nightly_rate: 0,
                                          weekend_nightly_rate: 0,
                                          cleaning_fee: 0,
                                          service_fee: 0,
                                          extra_guest_fee: 0,
                                          security_deposit_amount: 0,
                                        }),
                                        extra_guest_fee: parseFloat(v) || 0
                                      }
                                    }
                                  : r
                              );
                              setRooms(newRooms);
                            }} 
                            suffix={getCurrencySymbol()} 
                          />
                          <SmallInput 
                            label="Security Deposit" 
                            placeholder="0" 
                            value={String(room.pricing?.security_deposit_amount || 0)} 
                            onChange={(v: string) => {
                              const newRooms = rooms.map(r => 
                                r.id === room.id 
                                  ? { 
                                      ...r, 
                                      pricing: { 
                                        ...(r.pricing || {
                                          base_nightly_rate: 0,
                                          weekend_nightly_rate: 0,
                                          cleaning_fee: 0,
                                          service_fee: 0,
                                          extra_guest_fee: 0,
                                          security_deposit_amount: 0,
                                        }),
                                        security_deposit_amount: parseFloat(v) || 0
                                      }
                                    }
                                  : r
                              );
                              setRooms(newRooms);
                            }} 
                            suffix={getCurrencySymbol()} 
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Standard Pricing for Single Property */
                  <>

                <div className="relative inline-block w-full max-w-sm mb-8">
                  <div className="flex items-center justify-center bg-gray-100 rounded-3xl p-6 border border-gray-200">
                    <button onClick={() => updateField('base_nightly_rate', Math.max(0, parseFloat(String(formData.base_nightly_rate || 0)) - 5))} className="p-3 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition flex-shrink-0">
                      <Minus size={20} />
                    </button>
                    <div className="mx-4 flex items-center justify-center relative">
                        <span className="text-4xl font-bold text-gray-900 absolute left-0">{getCurrencySymbol()}</span>
                        <input 
                            type="number" 
                            className="w-40 text-6xl font-bold text-gray-900 bg-transparent text-center focus:outline-none no-spinners"
                            value={String(formData.base_nightly_rate || 0)}
                            onChange={(e) => updateField('base_nightly_rate', e.target.value)}
                            style={{ MozAppearance: 'textfield' }}
                        />
                    </div>
                    <button onClick={() => updateField('base_nightly_rate', parseFloat(String(formData.base_nightly_rate || 0)) + 5)} className="p-3 rounded-full border border-gray-300 dark:border-gray-600 hover:border-black bg-white dark:bg-black transition flex-shrink-0">
                      <Plus size={20} />
                    </button>
                  </div>
                </div>

                <div className="mb-8 flex justify-center">
                    <button 
                        onClick={() => setIsComplexPricing(!isComplexPricing)}
                        className={`flex items-center gap-2 px-6 py-2 rounded-full border transition-all ${isComplexPricing ? 'bg-black text-white border-black' : 'bg-white dark:bg-black text-gray-700 dark:text-white border-gray-300 dark:border-gray-600 hover:border-black'}`}
                    >
                        <Settings size={16} />
                        <span className="font-semibold text-sm">Advanced Pricing & Fees</span>
                    </button>
                </div>

                {isComplexPricing && (
                    <div className="text-left bg-gray-50 p-6 rounded-3xl mb-8 animate-fadeIn border border-gray-100">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <SmallInput label="Weekend Nightly Rate" placeholder="0" value={String(formData.weekend_nightly_rate || 0)} onChange={(v: string) => updateField('weekend_nightly_rate', v)} suffix={getCurrencySymbol()} />
                            <SmallInput label="Security Deposit" placeholder="0" value={String(formData.security_deposit_amount || 0)} onChange={(v: string) => updateField('security_deposit_amount', v)} suffix={getCurrencySymbol()} />
                            
                            <SmallInput label="Cleaning Fee" placeholder="0" value={String(formData.cleaning_fee || 0)} onChange={(v: string) => updateField('cleaning_fee', v)} suffix={getCurrencySymbol()} />
                            <SmallInput label="Service Fee" placeholder="0" value={String(formData.service_fee || 0)} onChange={(v: string) => updateField('service_fee', v)} suffix={getCurrencySymbol()} />
                            
                            <SmallInput label="Extra Guest Fee" placeholder="0" value={String(formData.extra_guest_fee || 0)} onChange={(v: string) => updateField('extra_guest_fee', v)} suffix={getCurrencySymbol()} />
                            <SmallInput label="Extra Guest Threshold" placeholder="1" value={String(formData.extra_guest_threshold || 0)} onChange={(v: string) => updateField('extra_guest_threshold', v)} suffix="Guests" />
                            
                            <SmallInput label="Weekly Discount (%)" placeholder="0" value={String(formData.weekly_discount_percent || 0)} onChange={(v: string) => updateField('weekly_discount_percent', v)} suffix="%" />
                            <SmallInput label="Monthly Discount (%)" placeholder="0" value={String(formData.monthly_discount_percent || 0)} onChange={(v: string) => updateField('monthly_discount_percent', v)} suffix="%" />
                        </div>

                        <div className="mt-6 border-t pt-6">
                            <h3 className="font-bold text-gray-900 mb-4">VAT Settings</h3>
                            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-4">
                                <div className="flex bg-white rounded-full p-1 border border-gray-300">
                                    <button 
                                        onClick={() => updateField('vat_inclusive_exclusive', 'inclusive')}
                                        className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${formData.vat_inclusive_exclusive === 'inclusive' ? 'bg-black text-white shadow' : 'text-gray-500 hover:text-black'}`}
                                    >
                                        Inclusive (+15%)
                                    </button>
                                    <button 
                                        onClick={() => updateField('vat_inclusive_exclusive', 'exclusive')}
                                        className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${formData.vat_inclusive_exclusive === 'exclusive' ? 'bg-black text-white shadow' : 'text-gray-500 hover:text-black'}`}
                                    >
                                        Exclusive (No Add)
                                    </button>
                                </div>
                                <div className="w-full md:w-32">
                                     <SmallInput label="VAT %" placeholder="15" value={String(formData.vat_percentage || 15)} onChange={(v: string) => updateField('vat_percentage', v)} suffix="%" />
                                </div>
                            </div>
                            <p className="text-xs text-gray-500 italic">
                                {formData.vat_inclusive_exclusive === 'inclusive' 
                                    ? "Inclusive: 15% will be added to the displayed price estimate." 
                                    : "Exclusive: No VAT is added to the displayed estimate."}
                            </p>
                        </div>
                    </div>
                )}

                <div className="mt-4 p-6 bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl shadow-sm text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex justify-between mb-2">
                    <span>Base Nightly Rate</span>
                    <span>{getCurrencySymbol()}{formData.base_nightly_rate || 0}</span>
                  </div>
                  {(parseFloat(String(formData.cleaning_fee || 0)) > 0) && (
                     <div className="flex justify-between mb-2">
                        <span>Cleaning Fee</span>
                        <span>{getCurrencySymbol()}{formData.cleaning_fee || 0}</span>
                    </div>
                  )}
                   {(parseFloat(String(formData.service_fee || 0)) > 0) && (
                     <div className="flex justify-between mb-2">
                        <span>Service Fee</span>
                        <span>{getCurrencySymbol()}{formData.service_fee || 0}</span>
                    </div>
                  )}
                  {formData.vat_inclusive_exclusive === 'inclusive' && (
                     <div className="flex justify-between mb-2 text-rose-600">
                        <span>VAT ({formData.vat_percentage || 0}%)</span>
                        <span>+{getCurrencySymbol()}{calculateVATDisplay()}</span>
                    </div>
                  )}
                  
                  <div className="border-t border-gray-200 my-3 pt-3 flex justify-between font-extrabold text-xl text-gray-900">
                    <span>Guest Price</span>
                    <span>{getCurrencySymbol()}{calculateTotal()}</span>
                  </div>
                  {formData.vat_inclusive_exclusive === 'exclusive' && (
                      <p className="text-xs text-right text-gray-400 mt-1">+ Additional VAT may apply</p>
                  )}
                </div>
                  </>
                )}
              </div>
            )}

            {/* STEP 10: BOOKING & POLICIES */}
            {step === 10 && (
              <div className="max-w-3xl mx-auto mt-8 pb-32 animate-fadeIn">
                 <h2 className="text-3xl font-semibold mb-2 text-center">Configure Booking Preferences</h2>
                 <p className="text-gray-500 mb-10 text-center">Define how and when guests can book.</p>

                 <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6 mb-8 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${formData.is_instant_book ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-400'}`}>
                            <Zap size={24} fill={formData.is_instant_book ? "currentColor" : "none"}/>
                        </div>
                        <div>
                            <h3 className="font-bold text-lg text-gray-900">Instant Confirmation</h3>
                            <p className="text-sm text-gray-500">Enable automatic booking confirmation without manual approval.</p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={formData.is_instant_book} onChange={(e) => updateField('is_instant_book', e.target.checked)} />
                        <div className="w-14 h-8 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-rose-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-7 after:w-7 after:transition-all peer-checked:bg-black"></div>
                    </label>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                     <div className="bg-gray-50 p-4 rounded-3xl border border-gray-200">
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2"><Calendar size={14}/> Min Nights</label>
                         <div className="flex items-center gap-2">
                             <button onClick={() => updateField('min_nights', Math.max(1, formData.min_nights - 1))} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                             <span className="flex-1 text-center font-bold text-xl">{formData.min_nights}</span>
                             <button onClick={() => updateField('min_nights', formData.min_nights + 1)} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                         </div>
                     </div>
                     <div className="bg-gray-50 p-4 rounded-3xl border border-gray-200">
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2"><Calendar size={14}/> Max Nights</label>
                         <input 
                            type="number" 
                            className="w-full bg-transparent text-xl font-bold text-center focus:outline-none"
                            placeholder="No limit"
                            value={formData.max_nights || ''}
                            onChange={(e) => updateField('max_nights', e.target.value)}
                         />
                     </div>
                     <div className="bg-gray-50 p-4 rounded-3xl border border-gray-200">
                         <label className="block text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2"><Clock size={14}/> Prep Time (Days)</label>
                         <div className="flex items-center gap-2">
                             <button onClick={() => updateField('preparation_time_days', Math.max(0, formData.preparation_time_days - 1))} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Minus size={14}/></button>
                             <span className="flex-1 text-center font-bold text-xl">{formData.preparation_time_days}</span>
                             <button onClick={() => updateField('preparation_time_days', formData.preparation_time_days + 1)} className="w-8 h-8 rounded-full bg-white dark:bg-black border border-gray-300 dark:border-gray-600 flex items-center justify-center hover:border-black"><Plus size={14}/></button>
                         </div>
                     </div>
                 </div>

                 <h3 className="text-lg font-bold mb-4">Check-in & Check-out</h3>
                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Check-in From</label>
                        <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_in_from} onChange={(e) => updateField('check_in_from', e.target.value)} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Check-in Until</label>
                        <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_in_until} onChange={(e) => updateField('check_in_until', e.target.value)} />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase mb-1 block">Check-out By</label>
                        <input type="time" className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none" value={formData.check_out_by} onChange={(e) => updateField('check_out_by', e.target.value)} />
                    </div>
                 </div>

                 <h3 className="text-lg font-bold mb-4">Guest Policies</h3>
                 <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
                    {[
                        { key: 'allow_children', label: 'Allow Children', icon: Users, sub: 'Ages 2-12' },
                        { key: 'allow_infants', label: 'Allow Infants', icon: Baby, sub: 'Under 2' },
                        { key: 'allow_pets', label: 'Allow Pets', icon: Dog, sub: 'Service animals are always allowed' },
                        { key: 'allow_smoking', label: 'Allow Smoking', icon: Cigarette, sub: 'In designated areas only recommended' },
                        { key: 'allow_events', label: 'Allow Events', icon: PartyPopper, sub: 'Parties or gatherings' },
                    ].map((policy) => (
                        <div key={policy.key} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
                                    <policy.icon size={20}/>
                                </div>
                                <div>
                                    <div className="font-bold text-gray-900">{policy.label}</div>
                                    <div className="text-xs text-gray-500">{policy.sub}</div>
                                </div>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={(formData as any)[policy.key]} onChange={(e) => updateField(policy.key, e.target.checked)} />
                                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-black"></div>
                            </label>
                        </div>
                    ))}
                 </div>

                 <div className="mt-8 flex items-center gap-4 bg-gray-50 p-4 rounded-3xl border border-gray-200">
                    <div className="w-10 h-10 rounded-full bg-white dark:bg-black flex items-center justify-center text-gray-800 dark:text-white shadow-sm border border-gray-100 dark:border-gray-700">
                        <Moon size={20} />
                    </div>
                    <div className="flex-1">
                        <h4 className="font-bold text-gray-900">Quiet Hours</h4>
                        <div className="flex items-center gap-2 mt-2">
                            <input type="time" className="bg-white dark:bg-black p-2 rounded-xl border border-gray-300 dark:border-gray-600 text-sm outline-none text-gray-900 dark:text-white" value={formData.quiet_hours_start} onChange={(e) => updateField('quiet_hours_start', e.target.value)} />
                            <span className="text-gray-400 font-bold text-xs">TO</span>
                            <input type="time" className="bg-white dark:bg-black p-2 rounded-xl border border-gray-300 dark:border-gray-600 text-sm outline-none text-gray-900 dark:text-white" value={formData.quiet_hours_end} onChange={(e) => updateField('quiet_hours_end', e.target.value)} />
                        </div>
                    </div>
                 </div>

                 {/* Blocked Dates Section */}
                 <div className="mt-8 bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                                <AlertCircle size={20} className="text-amber-500" />
                                Blocked Dates
                            </h3>
                            <p className="text-sm text-gray-500 mt-1">Select dates or date ranges to block bookings</p>
                        </div>
                        <button
                            onClick={() => setShowBlockedDatesCalendar(true)}
                            className="px-4 py-2 bg-black text-white rounded-full text-sm font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2"
                        >
                            <Plus size={16} />
                            Block Dates
                        </button>
                    </div>
                    
                    {/* Display blocked dates */}
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {Array.isArray(formData.blackout_dates) && formData.blackout_dates.length > 0 ? (
                            formData.blackout_dates.map((blocked: any, index: number) => {
                                const startDate = blocked.start ? new Date(blocked.start) : null;
                                const endDate = blocked.end ? new Date(blocked.end) : null;
                                const isRange = startDate && endDate && startDate.getTime() !== endDate.getTime();
                                
                                return (
                                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200">
                                        <div className="flex items-center gap-2">
                                            <Calendar size={16} className="text-gray-500" />
                                            <span className="text-sm font-medium text-gray-900">
                                                {startDate ? startDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                                                {isRange && endDate ? ` - ${endDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                                            </span>
                                        </div>
                                        <button
                                            onClick={() => {
                                                const updated = [...formData.blackout_dates];
                                                updated.splice(index, 1);
                                                updateField('blackout_dates', updated);
                                            }}
                                            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            <Trash2 size={16} className="text-red-500" />
                                        </button>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center py-4 text-gray-400 text-sm">
                                No blocked dates set
                            </div>
                        )}
                    </div>
                 </div>

              </div>
            )}

            {/* STEP 11: POLICIES & RULES */}
            {step === 11 && (
              <div className="max-w-3xl mx-auto mt-8 pb-32 animate-fadeIn">
                 <h2 className="text-3xl font-semibold mb-2 text-center">House Rules & Policies</h2>
                 <p className="text-gray-500 mb-10 text-center">Set clear expectations for guest behavior and cancellations.</p>

                 <TextArea 
                    label="House Rules" 
                    placeholder="e.g. No shoes in the house, quiet after 10 PM, no parties..." 
                    value={formData.house_rules} 
                    onChange={(v) => updateField('house_rules', v)}
                 />
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <TextArea 
                        label="Cancellation Policy" 
                        placeholder="Describe your cancellation policy..." 
                        value={formData.cancellation_policy} 
                        onChange={(v) => updateField('cancellation_policy', v)}
                    />
                    <TextArea 
                        label="Damage Policy" 
                        placeholder="Policy regarding damages and security deposits..." 
                        value={formData.damage_policy} 
                        onChange={(v) => updateField('damage_policy', v)}
                    />
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <TextArea 
                        label="Check-in Policy" 
                        placeholder="Check-in requirements and procedures..." 
                        value={formData.check_in_policy} 
                        onChange={(v) => updateField('check_in_policy', v)}
                    />
                     <TextArea 
                        label="Additional Fees Description" 
                        placeholder="Describe any additional fees that may apply..." 
                        value={formData.additional_fees_description} 
                        onChange={(v) => updateField('additional_fees_description', v)}
                    />
                 </div>
              </div>
            )}

            {/* STEP 12: CHECK-IN INSTRUCTIONS */}
            {step === 12 && (
              <div className="max-w-3xl mx-auto mt-8 pb-32 animate-fadeIn">
                 <h2 className="text-3xl font-semibold mb-2 text-center">Arrival Guide</h2>
                 <p className="text-gray-500 mb-10 text-center">Provide clear instructions for a smooth check-in experience.</p>

                 <h3 className="text-lg font-bold mb-4">Self Check-in Type</h3>
                 <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-10">
                    {SELF_CHECK_IN_TYPES.map((type) => (
                        <button
                          key={type.id}
                          onClick={() => updateField('self_check_in_type', type.id)}
                          className={`
                            h-24 flex flex-col items-center justify-center p-4 rounded-3xl border transition-all
                            ${formData.self_check_in_type === type.id ? 'border-black bg-gray-50 ring-1 ring-black' : 'border-gray-200 hover:border-gray-400'}
                          `}
                        >
                          <type.icon className="mb-2 text-gray-700" size={24}/>
                          <span className="font-semibold text-sm text-center text-gray-800">{type.label}</span>
                        </button>
                    ))}
                 </div>

                 <TextArea 
                    label="Check-in Instructions" 
                    placeholder="Detailed check-in instructions for guests (e.g. key code, lockbox location)..." 
                    value={formData.check_in_instructions} 
                    onChange={(v) => updateField('check_in_instructions', v)}
                 />
                 
                 <TextArea 
                    label="Check-out Instructions" 
                    placeholder="Check-out procedures and requirements (e.g. trash disposal, lock up)..." 
                    value={formData.check_out_instructions} 
                    onChange={(v) => updateField('check_out_instructions', v)}
                 />
              </div>
            )}

             {/* STEP 13: COMPLIANCE & LEGAL */}
             {step === 13 && (
              <div className="max-w-xl mx-auto mt-8 pb-20">
                <h2 className="text-3xl font-semibold mb-6">Safety & Regulatory Info</h2>
                
                <div className="space-y-8">
                  <div className="space-y-4">
                      <h3 className="text-xl font-semibold">Safety Disclosures</h3>
                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                         <input type="checkbox" className="mt-1 w-5 h-5 rounded border-gray-300 text-black focus:ring-black" />
                         <div>
                           <span className="font-semibold block">Security cameras</span>
                           <span className="text-gray-500 text-sm">Does your place have any security cameras?</span>
                         </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                         <input type="checkbox" className="mt-1 w-5 h-5 rounded border-gray-300 text-black focus:ring-black" />
                         <div>
                           <span className="font-semibold block">Weapons</span>
                           <span className="text-gray-500 text-sm">Are there weapons on the property?</span>
                         </div>
                      </div>
                      <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                         <input type="checkbox" className="mt-1 w-5 h-5 rounded border-gray-300 text-black focus:ring-black" />
                         <div>
                           <span className="font-semibold block">Dangerous animals</span>
                           <span className="text-gray-500 text-sm">Are there any dangerous animals on the property?</span>
                         </div>
                      </div>
                  </div>

                  <hr className="my-6"/>
                  
                  <Input label="Property Name (Internal)" value={formData.property_name} onChange={(v: string)=>updateField('property_name', v)} placeholder="My Lake House 1" />
                  
                  <div className="space-y-4">
                      <h3 className="text-xl font-semibold">Registration & Compliance</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <Input label="Registration Number" value={formData.registration_number} onChange={(v: string)=>updateField('registration_number', v)} placeholder="e.g. 123-456-789" />
                        <Input label="Business License Number" value={formData.business_license_number} onChange={(v: string)=>updateField('business_license_number', v)} placeholder="License #" />
                      </div>
                      <TextArea 
                        label="Compliance Notes" 
                        placeholder="Any additional regulatory notes or compliance info..." 
                        value={formData.compliance_notes} 
                        onChange={(v) => updateField('compliance_notes', v)}
                      />
                  </div>

                </div>
              </div>
            )}

            {/* STEP 14: MANAGEMENT INFO (NEW) */}
            {step === 14 && (
              <div className="max-w-3xl mx-auto mt-8 pb-32 animate-fadeIn">
                 <h2 className="text-3xl font-semibold mb-2 text-center">Property Management Details</h2>
                 <p className="text-gray-500 mb-10 text-center">Internal operational details and contacts.</p>

                 <div className="space-y-8">
                    {/* Contact Section */}
                    <div>
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><User size={20}/> Contact Information</h3>
                        <div className="bg-gray-50 p-6 rounded-3xl border border-gray-200">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Input label="Manager Name" prefix={<User size={14}/>} value={formData.manager_name} onChange={(v: string) => updateField('manager_name', v)} placeholder="Full Name" />
                                <Input label="Manager Reference Code" prefix={<FileText size={14}/>} value={formData.manager_reference_code} onChange={(v: string) => updateField('manager_reference_code', v)} placeholder="REF-123" />
                                <Input label="Contact Phone" prefix={<Phone size={14}/>} value={formData.contact_phone} onChange={(v: string) => updateField('contact_phone', v)} placeholder="+44 123 456 7890" />
                                <Input label="Contact Email" prefix={<Mail size={14}/>} value={formData.contact_email} onChange={(v: string) => updateField('contact_email', v)} placeholder="contact@example.com" />
                            </div>
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <h4 className="font-bold text-sm mb-3">On-Site Contact</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <Input label="On-Site Contact Name" prefix={<User size={14}/>} value={formData.on_site_contact_name} onChange={(v: string) => updateField('on_site_contact_name', v)} placeholder="Name" />
                                    <Input label="On-Site Contact Phone" prefix={<Phone size={14}/>} value={formData.on_site_contact_phone} onChange={(v: string) => updateField('on_site_contact_phone', v)} placeholder="Phone" />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Cleaning Section */}
                    <div>
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><BriefcaseIcon size={20}/> Cleaning Management</h3>
                        <div className="bg-gray-50 p-6 rounded-3xl border border-gray-200">
                             <Input label="Cleaning Company ID" prefix={<BriefcaseIcon size={14}/>} value={formData.cleaning_company_id} onChange={(v: string) => updateField('cleaning_company_id', v)} placeholder="Company ID / Reference" />
                             <TextArea 
                                label="Cleaning Schedule Notes" 
                                placeholder="Notes about cleaning schedule and requirements (e.g. Turnover on Tuesdays)..." 
                                value={formData.cleaning_schedule_notes} 
                                onChange={(v) => updateField('cleaning_schedule_notes', v)}
                             />
                        </div>
                    </div>

                    {/* Internal Notes Section */}
                    <div>
                        <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><ClipboardList size={20}/> Internal Notes</h3>
                        <div className="bg-yellow-50 p-6 rounded-3xl border border-yellow-200">
                             <TextArea 
                                label="Notes for Internal Review" 
                                placeholder="Private notes for staff review (not visible to guests)..." 
                                value={formData.notes_for_internal_review} 
                                onChange={(v) => updateField('notes_for_internal_review', v)}
                             />
                        </div>
                    </div>
                 </div>
              </div>
            )}

             {/* STEP 15: REVIEW */}
             {step === 15 && (
              <div className="max-w-xl mx-auto mt-12 pb-20">
                <h2 className="text-3xl font-semibold mb-6">Preview your listing</h2>
                <div className="bg-white dark:bg-black border border-gray-200 dark:border-gray-700 rounded-3xl overflow-hidden shadow-lg">
                  <div className="h-56 bg-gray-200 w-full flex items-center justify-center">
                    {formData.images.length > 0 ? (
                      <img src="/api/placeholder/400/320" alt="Listing" className="w-full h-full object-cover"/>
                    ) : (
                      <Home size={64} className="text-gray-400"/>
                    )}
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-xl font-bold mb-1">{formData.title || "New Listing"}</h3>
                        <p className="text-gray-900 mb-4 font-semibold">{getCurrencySymbol()}{formData.base_nightly_rate} <span className="font-normal text-gray-500">night</span></p>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-bold">New</span>
                        <ChevronRight size={16}/>
                      </div>
                    </div>
                    <p className="text-gray-500 line-clamp-3 mb-4">{formData.description || "No description provided."}</p>
                    <div className="text-sm text-gray-400 pt-4 border-t">
                      {formData.max_guests} guests · {formData.bedrooms} bedrooms · {formData.beds} beds · {formData.bathrooms} baths
                    </div>
                    <div className="text-xs text-gray-400 mt-2">
                        {formData.min_nights} night min · {formData.is_instant_book ? "Instant Book" : "Request to book"}
                    </div>
                    {formData.house_rules && (
                        <div className="mt-4 pt-4 border-t text-xs text-gray-500">
                            <span className="font-bold block mb-1">House Rules:</span>
                            <p className="line-clamp-2">{formData.house_rules}</p>
                        </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            </div>
          )}
        </div>
      </main>

      {/* Blocked Dates Calendar Modal - Accessible from both Edit and Add modes */}
      {showBlockedDatesCalendar && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Block Dates</h3>
                <p className="text-sm text-gray-500 mt-1">Select a date or date range to block</p>
              </div>
              <button
                onClick={() => {
                  setShowBlockedDatesCalendar(false);
                  setBlockedDateRange({ from: undefined, to: undefined });
                }}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X size={20} className="text-gray-500" />
              </button>
            </div>
            
            <div className="mb-6">
              <CalendarComponent
                mode="range"
                selected={{
                  from: blockedDateRange.from,
                  to: blockedDateRange.to
                }}
                onSelect={(range: any) => {
                  if (range) {
                    setBlockedDateRange({
                      from: range?.from,
                      to: range?.to || range?.from
                    });
                  } else {
                    setBlockedDateRange({ from: undefined, to: undefined });
                  }
                }}
                className="rounded-lg border border-gray-200"
                disabled={(date) => {
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return date < today;
                }}
              />
            </div>
            
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowBlockedDatesCalendar(false);
                  setBlockedDateRange({ from: undefined, to: undefined });
                }}
                className="px-6 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (blockedDateRange.from) {
                    const newBlockedDate = {
                      start: blockedDateRange.from.toISOString().split('T')[0],
                      end: (blockedDateRange.to || blockedDateRange.from).toISOString().split('T')[0]
                    };
                    
                    const currentBlocked = Array.isArray(formData.blackout_dates) ? formData.blackout_dates : [];
                    const updated = [...currentBlocked, newBlockedDate];
                    updateField('blackout_dates', updated);
                    
                    setShowBlockedDatesCalendar(false);
                    setBlockedDateRange({ from: undefined, to: undefined });
                    
                    toast({
                      title: 'Success',
                      description: 'Dates blocked successfully',
                    });
                  }
                }}
                disabled={!blockedDateRange.from}
                className="px-6 py-2.5 rounded-full bg-black text-white font-semibold hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Block Dates
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Footer / Navigation (Only for Add Mode) --- */}
      {!isEditMode && (
        <footer className="fixed bottom-0 left-0 right-0 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-700 z-[10000] shrink-0">
          <div className="relative w-full h-1 bg-gray-100 dark:bg-black">
             <div className="absolute top-0 left-0 h-full bg-black dark:bg-white transition-all duration-500 ease-out" style={{ width: `${progress}%` }}></div>
          </div>
          
          <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
            <button 
              onClick={prevStep}
              disabled={step === 0 || isSubmitting}
              className={`font-semibold underline text-sm px-6 py-3 rounded-full hover:bg-gray-100 dark:hover:bg-black transition ${step === 0 ? 'opacity-0 cursor-default' : 'opacity-100'} ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''} dark:text-white`}
            >
              Back
            </button>
            {step > 0 && (
              <button 
                onClick={onClose}
                disabled={isSubmitting}
                className={`font-semibold text-sm px-6 py-3 rounded-full hover:bg-gray-100 dark:hover:bg-black transition ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''} dark:text-white`}
              >
                Cancel
              </button>
            )}
            
            <button 
              onClick={nextStep}
              disabled={isSubmitting}
              className={`
                next-btn px-8 py-3 rounded-full font-semibold text-white transition-all transform active:scale-95
                ${step === totalSteps 
                  ? 'bg-rose-600 hover:bg-rose-700 dark:bg-white dark:hover:bg-gray-200 dark:text-black' 
                  : 'bg-black hover:bg-gray-900 dark:bg-white dark:hover:bg-gray-200 dark:text-black'}
                ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}
              `}
            >
              {isSubmitting ? 'Saving...' : step === totalSteps ? (property?.id ? 'Update listing' : 'Publish listing') : 'Next'}
            </button>
          </div>
        </footer>
      )}

      {/* --- Styles for Animations & Dark Overrides --- */}
      <style>{`
        .property-modal-dark {
          font-family: 'Aeonik Pro', 'Aeonik', 'Aeonik Pro Regular', 'AeonikPro', sans-serif !important;
        }
        .property-modal-dark * {
          font-family: 'Aeonik Pro', 'Aeonik', 'Aeonik Pro Regular', 'AeonikPro', sans-serif !important;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.4s ease-out forwards; }
        .animate-slideInRight { animation: slideInRight 0.5s ease-out forwards; }
        .animate-slideInLeft { animation: slideInLeft 0.5s ease-out forwards; }
        
        /* Hide Spinners for number input */
        .no-spinners::-webkit-inner-spin-button, 
        .no-spinners::-webkit-outer-spin-button { 
            -webkit-appearance: none; 
            margin: 0; 
        }

        /* Dark mode force overrides for the modal */
        .dark .property-modal-dark {
          color: #ffffff;
          background-color: #000000;
        }
        .dark .property-modal-dark .bg-white { background-color: #0f0f0f !important; }
        .dark .property-modal-dark .bg-gray-50 { background-color: #111111 !important; }
        .dark .property-modal-dark .bg-gray-100 { background-color: #1a1a1a !important; }
        .dark .property-modal-dark .bg-gray-200 { background-color: #1f1f1f !important; }
        .dark .property-modal-dark .bg-gray-300 { background-color: #262626 !important; }
        .dark .property-modal-dark .text-gray-900,
        .dark .property-modal-dark .text-gray-800,
        .dark .property-modal-dark .text-gray-700 { color: #ffffff !important; }
        .dark .property-modal-dark .text-gray-600,
        .dark .property-modal-dark .text-gray-500 { color: #e5e7eb !important; }
        .dark .property-modal-dark .border-gray-200 { border-color: #2d2d2d !important; }
        .dark .property-modal-dark .border-gray-300 { border-color: #3a3a3a !important; }
        .dark .property-modal-dark .border-gray-400 { border-color: #4a4a4a !important; }
        .dark .property-modal-dark .shadow-sm,
        .dark .property-modal-dark .shadow-xl { box-shadow: 0 10px 30px rgba(0,0,0,0.6); }

        /* Icon containers / pills should stay dark with light icons */
        .dark .property-modal-dark .icon-pill,
        .dark .property-modal-dark .rounded-full,
        .dark .property-modal-dark .rounded-2xl {
          background-color: inherit;
        }
        .dark .property-modal-dark svg {
          color: #ffffff !important;
          stroke: currentColor !important;
        }

        /* Force primary action to stay white on dark */
        .dark .property-modal-dark .next-btn {
          background-color: #ffffff !important;
          color: #000000 !important;
        }
        .dark .property-modal-dark .next-btn:hover {
          background-color: #e5e7eb !important;
          color: #000000 !important;
        }

        /* Inputs */
        .dark .property-modal-dark input,
        .dark .property-modal-dark textarea,
        .dark .property-modal-dark select {
          color: #ffffff !important;
          background-color: #0f0f0f !important;
          border-color: #3a3a3a !important;
        }
        .dark .property-modal-dark input::placeholder,
        .dark .property-modal-dark textarea::placeholder {
          color: #9ca3af !important;
        }
      `}</style>

    </div>
  );
}