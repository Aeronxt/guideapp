'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  X,
  Search,
  Calendar as CalendarIcon,
  Clock,
  KeyRound,
  Home,
  Users,
  DollarSign,
  CreditCard,
  FileText,
  UserCircle,
  MapPin,
  Building,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Check,
  Sparkles,
  Bed
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from '@/contexts/CurrencyContext';
import { useModal } from '@/contexts/ModalContext';
import { CustomerBrowser } from '@/app/components/customers/CustomerBrowser';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';
import { Label } from '@/app/components/ui/label';
import { Textarea } from '@/app/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui/select';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Calendar } from '@/app/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/app/components/ui/popover';
import { useIsMobile } from '@/hooks/use-mobile';
import { format } from 'date-fns';
import Image from 'next/image';

// Country list
const COUNTRIES = [
  { "name": "Afghanistan", "code": "AF" },
  { "name": "Australia", "code": "AU" },
  { "name": "Bangladesh", "code": "BD" },
  { "name": "Canada", "code": "CA" },
  { "name": "China", "code": "CN" },
  { "name": "France", "code": "FR" },
  { "name": "Germany", "code": "DE" },
  { "name": "India", "code": "IN" },
  { "name": "Japan", "code": "JP" },
  { "name": "United Kingdom", "code": "GB" },
  { "name": "United States", "code": "US" },
  // Add more countries as needed - using a subset for brevity
];

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Booking = any;
type Property = any;
type Customer = any;

export const CheckInModal: React.FC<CheckInModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { profile, user } = useAuth();
  const { toast } = useToast();
  const { formatAmount, getCurrencySymbol } = useCurrency();
  const isMobile = useIsMobile();
  const { setCheckInModalOpen } = useModal();
  
  // State management
  const [step, setStep] = useState<'browse' | 'details'>('browse');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [property, setProperty] = useState<Property | null>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showCustomerBrowser, setShowCustomerBrowser] = useState(false);
  const [customerTab, setCustomerTab] = useState<'new' | 'browse'>('new');
  
  // Form state
  const [checkInDate, setCheckInDate] = useState<Date | undefined>(undefined);
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutDate, setCheckOutDate] = useState<Date | undefined>(undefined);
  const [checkOutTime, setCheckOutTime] = useState('');
  const [guestsAdults, setGuestsAdults] = useState(0);
  const [guestsChildren, setGuestsChildren] = useState(0);
  const [guestsInfants, setGuestsInfants] = useState(0);
  const [selectedRooms, setSelectedRooms] = useState<any[]>([]);
  const [roomAllocations, setRoomAllocations] = useState<any[]>([]);
  
  // Guest information
  const [guestFirstName, setGuestFirstName] = useState('');
  const [guestLastName, setGuestLastName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestAddress, setGuestAddress] = useState('');
  const [guestCity, setGuestCity] = useState('');
  const [guestState, setGuestState] = useState('');
  const [guestPostcode, setGuestPostcode] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [guestNationality, setGuestNationality] = useState('');
  const [idType, setIdType] = useState<'passport' | 'license' | 'national_id' | 'other' | ''>('');
  const [idNumber, setIdNumber] = useState('');
  const [idExpiryDate, setIdExpiryDate] = useState<Date | undefined>(undefined);
  const [idIssueDate, setIdIssueDate] = useState<Date | undefined>(undefined);
  const [idIssuePlace, setIdIssuePlace] = useState('');
  
  // Customer selection
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [saveCustomer, setSaveCustomer] = useState(false);
  
  // Agent selection
  const [agentUserId, setAgentUserId] = useState<string>('');
  
  // Task section
  const [createTask, setCreateTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubtitle, setTaskSubtitle] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [taskDueDate, setTaskDueDate] = useState<Date | undefined>(undefined);
  const [taskDueTime, setTaskDueTime] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  
  // Pricing
  const [baseRate, setBaseRate] = useState(0);
  const [cleaningFee, setCleaningFee] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);
  const [extraGuestFee, setExtraGuestFee] = useState(0);
  const [securityDeposit, setSecurityDeposit] = useState(0);
  const [vatAmount, setVatAmount] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'partial' | 'paid' | 'refunded' | 'failed'>('pending');
  const [bookingPaymentStatus, setBookingPaymentStatus] = useState<'pending' | 'partial' | 'paid' | 'refunded' | 'failed'>('pending');
  
  // Notes
  const [notes, setNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  
  const [loading, setLoading] = useState(false);

  // Fetch bookings
  useEffect(() => {
    if (isOpen && profile?.brand_id) {
      fetchBookings();
      fetchTeamMembers();
      fetchCustomers();
    }
  }, [isOpen, profile?.brand_id]);

  // Set default agent to logged in user
  useEffect(() => {
    if (user?.id && !agentUserId) {
      setAgentUserId(user.id);
    }
  }, [user?.id, agentUserId]);

  // Load booking data when selected
  useEffect(() => {
    if (selectedBooking) {
      loadBookingData();
    }
  }, [selectedBooking]);

  // Calculate pricing when guest counts or dates change
  useEffect(() => {
    if (property && checkInDate && checkOutDate) {
      calculatePricing();
    }
  }, [property, checkInDate, checkOutDate, guestsAdults, guestsChildren, discountAmount]);

  const fetchBookings = async () => {
    if (!profile?.brand_id) return;
    
    setLoadingBookings(true);
    try {
      const { data, error } = await (supabase as any)
        .from('property_bookings')
        .select(`
          *,
          property:properties(*)
        `)
        .eq('brand_id', profile.brand_id)
        .in('status', ['confirmed', 'pending', 'requested'])
        .order('check_in_date', { ascending: false })
        .limit(50);

      if (error) throw error;
      setBookings(data || []);
    } catch (error: any) {
      console.error('Error fetching bookings:', error);
      toast({
        title: 'Error',
        description: 'Failed to load bookings',
        variant: 'destructive'
      });
    } finally {
      setLoadingBookings(false);
    }
  };

  const fetchTeamMembers = async () => {
    if (!profile?.brand_id) return;
    
    try {
      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('id, email, full_name')
        .eq('brand_id', profile.brand_id)
        .order('full_name', { ascending: true });

      if (error) throw error;
      setTeamMembers(data || []);
    } catch (error: any) {
      console.error('Error fetching team members:', error);
    }
  };

  const fetchCustomers = async () => {
    if (!profile?.brand_id) return;
    
    try {
      const { data, error } = await (supabase as any)
        .from('clientcustomers')
        .select('*')
        .eq('brand_id', profile.brand_id)
        .order('customer_name', { ascending: true })
        .limit(100);

      if (error) throw error;
      setCustomers(data || []);
    } catch (error: any) {
      console.error('Error fetching customers:', error);
    }
  };

  const loadBookingData = () => {
    if (!selectedBooking) return;
    
    const booking = selectedBooking;
    const prop = booking.property || null;
    setProperty(prop);
    
    // Set dates
    if (booking.check_in_date) {
      setCheckInDate(new Date(booking.check_in_date));
    }
    if (booking.check_out_date) {
      setCheckOutDate(new Date(booking.check_out_date));
    }
    if (booking.arrival_time_estimated) {
      setCheckInTime(booking.arrival_time_estimated);
    }
    if (prop?.check_out_by) {
      setCheckOutTime(prop.check_out_by);
    }
    
    // Set guest counts
    setGuestsAdults(booking.guests_adults || 0);
    setGuestsChildren(booking.guests_children || 0);
    setGuestsInfants(booking.guests_infants || 0);
    
    // Set guest information
    setGuestFirstName(booking.guest_first_name || '');
    setGuestLastName(booking.guest_last_name || '');
    setGuestEmail(booking.guest_email || '');
    setGuestPhone(booking.guest_phone || '');
    
    // Set pricing
    setBaseRate(booking.subtotal_nightly || 0);
    setCleaningFee(booking.cleaning_fee || 0);
    setServiceFee(booking.service_fee || 0);
    setExtraGuestFee(booking.extra_guest_fee_total || 0);
    setSecurityDeposit(booking.security_deposit_amount || 0);
    setVatAmount(booking.vat_paid || 0);
    setPaymentStatus(booking.payment_status || 'pending');
    setBookingPaymentStatus(booking.payment_status || 'pending');
    
    // Set notes
    setNotes(booking.guest_notes || '');
    setSpecialRequests(booking.special_requests || '');
    setInternalNotes(booking.internal_notes || '');
    
    // Check if property has multiple rooms
    if (prop?.room_details && Array.isArray(prop.room_details) && prop.room_details.length > 0) {
      // Initialize room allocations
      const allocations = prop.room_details.map((room: any) => ({
        room_id: room.id,
        room_number: room.room_numbers?.[0] || '',
        room_type: room.room_type,
        guests: []
      }));
      setRoomAllocations(allocations);
    }
    
    // Move to details step
    setStep('details');
  };

  const calculatePricing = () => {
    if (!property || !checkInDate || !checkOutDate) return;
    
    const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
    if (nights <= 0) return;
    
    // Base rate calculation
    let calculatedBaseRate = 0;
    if (property.base_nightly_rate) {
      calculatedBaseRate = parseFloat(property.base_nightly_rate) * nights;
    }
    
    // Weekend rate if applicable
    const checkInDay = checkInDate.getDay();
    const isWeekend = checkInDay === 0 || checkInDay === 6;
    if (isWeekend && property.weekend_nightly_rate) {
      calculatedBaseRate = parseFloat(property.weekend_nightly_rate) * nights;
    }
    
    // Weekly/monthly discounts
    if (nights >= 7 && property.weekly_discount_percent) {
      const discount = calculatedBaseRate * (parseFloat(property.weekly_discount_percent) / 100);
      calculatedBaseRate -= discount;
    } else if (nights >= 30 && property.monthly_discount_percent) {
      const discount = calculatedBaseRate * (parseFloat(property.monthly_discount_percent) / 100);
      calculatedBaseRate -= discount;
    }
    
    setBaseRate(calculatedBaseRate);
    
    // Cleaning fee
    setCleaningFee(property.cleaning_fee || 0);
    
    // Service fee
    setServiceFee(property.service_fee || 0);
    
    // Extra guest fee
    const totalGuests = guestsAdults + guestsChildren;
    const extraGuestThreshold = property.extra_guest_threshold || 0;
    if (totalGuests > extraGuestThreshold && property.extra_guest_fee) {
      const extraGuests = totalGuests - extraGuestThreshold;
      setExtraGuestFee(extraGuests * parseFloat(property.extra_guest_fee));
    } else {
      setExtraGuestFee(0);
    }
    
    // Security deposit
    setSecurityDeposit(property.security_deposit_amount || 0);
    
    // VAT calculation
    if (property.vat_percentage) {
      const subtotal = calculatedBaseRate + (property.cleaning_fee || 0) + (property.service_fee || 0) + (extraGuestFee || 0);
      const vat = subtotal * (parseFloat(property.vat_percentage) / 100);
      setVatAmount(vat);
    } else {
      setVatAmount(0);
    }
    
    // Calculate total
    const subtotal = calculatedBaseRate + (property.cleaning_fee || 0) + (property.service_fee || 0) + (extraGuestFee || 0);
    const total = subtotal + (vatAmount || 0) - discountAmount;
    setTotalAmount(total);
  };

  // Recalculate total when pricing values change manually
  useEffect(() => {
    const subtotal = baseRate + cleaningFee + serviceFee + extraGuestFee;
    const total = subtotal + vatAmount - discountAmount;
    setTotalAmount(total);
  }, [baseRate, cleaningFee, serviceFee, extraGuestFee, vatAmount, discountAmount]);

  const handleSelectBooking = (booking: Booking) => {
    setSelectedBooking(booking);
  };

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer);
    setGuestFirstName(customer.customer_name?.split(' ')[0] || '');
    setGuestLastName(customer.customer_name?.split(' ').slice(1).join(' ') || '');
    setGuestEmail(customer.email_address || '');
    setGuestPhone(customer.phone_number || '');
    setGuestAddress(customer.billing_address || customer.delivery_address || '');
    setShowCustomerBrowser(false);
  };

  const handleConfirmCheckIn = async () => {
    if (!selectedBooking || !profile?.brand_id) {
      toast({
        title: 'Error',
        description: 'Please select a booking first',
        variant: 'destructive'
      });
      return;
    }

    if (!checkInDate || !checkOutDate) {
      toast({
        title: 'Error',
        description: 'Please select check-in and check-out dates',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      let taskId = null;
      
      // Create task if requested
      if (createTask && taskTitle) {
        const { data: taskData, error: taskError } = await (supabase as any)
          .from('taskforproperty')
          .insert({
            brand_id: profile.brand_id,
            property_id: selectedBooking.property_id,
            user_id: user?.id || null,
            task_type: 'checkin',
            title: taskTitle,
            subtitle: taskSubtitle || null,
            details: taskDetails || null,
            due_date: taskDueDate ? taskDueDate.toISOString() : null,
            due_time: taskDueTime || null,
            priority: taskPriority,
            status: 'pending'
          })
          .select()
          .single();

        if (taskError) throw taskError;
        taskId = taskData?.id || null;
      }

      // Save customer if requested
      let customerId = null;
      if (saveCustomer && guestEmail) {
        // Check if customer exists
        const { data: existingCustomer } = await (supabase as any)
          .from('clientcustomers')
          .select('id')
          .eq('brand_id', profile.brand_id)
          .eq('email_address', guestEmail)
          .maybeSingle();

        if (existingCustomer) {
          customerId = existingCustomer.id;
        } else {
          // Create new customer
          const { data: newCustomer, error: customerError } = await (supabase as any)
            .from('clientcustomers')
            .insert({
              brand_id: profile.brand_id,
              customer_name: `${guestFirstName} ${guestLastName}`.trim(),
              email_address: guestEmail,
              phone_number: guestPhone || null,
              billing_address: guestAddress || null,
              delivery_address: guestAddress || null
            })
            .select()
            .single();

          if (customerError) {
            console.error('Error creating customer:', customerError);
          } else {
            customerId = newCustomer?.id || null;
          }
        }
      } else if (selectedCustomer) {
        customerId = selectedCustomer.id;
      }

      // Create check-in record
      const checkInData = {
        brand_id: profile.brand_id,
        property_id: selectedBooking.property_id,
        booking_id: selectedBooking.id,
        user_id: user?.id || null,
        agent_user_id: agentUserId || user?.id || null,
        customer_id: customerId,
        check_in_date: checkInDate.toISOString().split('T')[0],
        check_in_time: checkInTime || null,
        check_out_date: checkOutDate.toISOString().split('T')[0],
        check_out_time: checkOutTime || null,
        room_allocation: roomAllocations.length > 0 ? roomAllocations : null,
        guest_first_name: guestFirstName,
        guest_last_name: guestLastName,
        guest_full_name: `${guestFirstName} ${guestLastName}`.trim(),
        guest_email: guestEmail,
        guest_phone: guestPhone,
        guest_address: guestAddress,
        guest_city: guestCity,
        guest_state: guestState,
        guest_postcode: guestPostcode,
        guest_country: guestCountry,
        guest_nationality: guestNationality,
        id_type: idType || null,
        id_number: idNumber || null,
        id_expiry_date: idExpiryDate ? format(idExpiryDate, 'yyyy-MM-dd') : null,
        id_issue_date: idIssueDate ? format(idIssueDate, 'yyyy-MM-dd') : null,
        id_issue_place: idIssuePlace || null,
        guests_adults: guestsAdults,
        guests_children: guestsChildren,
        guests_infants: guestsInfants,
        currency: property?.currency || 'GBP',
        base_rate: baseRate,
        cleaning_fee: cleaningFee,
        service_fee: serviceFee,
        extra_guest_fee: extraGuestFee,
        security_deposit: securityDeposit,
        vat_amount: vatAmount,
        discount_amount: discountAmount,
        total_amount: totalAmount,
        payment_status: paymentStatus,
        booking_payment_status: bookingPaymentStatus,
        task_id: taskId,
        notes: notes || null,
        internal_notes: internalNotes || null,
        special_requests: specialRequests || null,
        status: 'checked_in'
      };

      const { data: checkInRecord, error: checkInError } = await (supabase as any)
        .from('propertycheckin')
        .insert(checkInData)
        .select()
        .single();

      if (checkInError) throw checkInError;

      // Update booking status
      const { error: bookingUpdateError } = await (supabase as any)
        .from('property_bookings')
        .update({
          status: 'checked_in',
          check_in_status: 'completed',
          payment_status: bookingPaymentStatus,
          guests_adults: guestsAdults,
          guests_children: guestsChildren,
          guests_infants: guestsInfants,
          check_in_date: checkInDate.toISOString().split('T')[0],
          check_out_date: checkOutDate.toISOString().split('T')[0],
          arrival_time_confirmed: checkInTime || null,
          guest_first_name: guestFirstName,
          guest_last_name: guestLastName,
          guest_full_name: `${guestFirstName} ${guestLastName}`.trim(),
          guest_email: guestEmail,
          guest_phone: guestPhone,
          subtotal_nightly: baseRate,
          cleaning_fee: cleaningFee,
          service_fee: serviceFee,
          extra_guest_fee_total: extraGuestFee,
          security_deposit_amount: securityDeposit,
          vat_paid: vatAmount,
          ratepaid: totalAmount
        })
        .eq('id', selectedBooking.id);

      if (bookingUpdateError) throw bookingUpdateError;

      toast({
        title: 'Success',
        description: 'Check-in completed successfully'
      });

      onSuccess();
      handleClose();
    } catch (error: any) {
      console.error('Error confirming check-in:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to complete check-in',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setStep('browse');
    setSelectedBooking(null);
    setProperty(null);
    setSearchTerm('');
    setCheckInDate(undefined);
    setCheckOutDate(undefined);
    setCheckInTime('');
    setCheckOutTime('');
    setGuestsAdults(0);
    setGuestsChildren(0);
    setGuestsInfants(0);
    setSelectedRooms([]);
    setRoomAllocations([]);
    setGuestFirstName('');
    setGuestLastName('');
    setGuestEmail('');
    setGuestPhone('');
    setGuestAddress('');
    setGuestCity('');
    setGuestState('');
    setGuestPostcode('');
    setGuestCountry('');
    setGuestNationality('');
    setIdType('');
    setIdNumber('');
    setSelectedCustomer(null);
    setSaveCustomer(false);
    setAgentUserId(user?.id || '');
    setCreateTask(false);
    setTaskTitle('');
    setTaskSubtitle('');
    setTaskDetails('');
    setTaskDueDate(undefined);
    setTaskDueTime('');
    setTaskPriority('normal');
    setBaseRate(0);
    setCleaningFee(0);
    setServiceFee(0);
    setExtraGuestFee(0);
    setSecurityDeposit(0);
    setVatAmount(0);
    setDiscountAmount(0);
    setTotalAmount(0);
    setPaymentStatus('pending');
    setBookingPaymentStatus('pending');
    setNotes('');
    setInternalNotes('');
    setSpecialRequests('');
    onClose();
  };

  const filteredBookings = bookings.filter(booking => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    const propertyName = booking.property?.property_name || '';
    const guestName = booking.guest_full_name || `${booking.guest_first_name} ${booking.guest_last_name}` || '';
    return propertyName.toLowerCase().includes(search) || guestName.toLowerCase().includes(search);
  });

  const hasMultipleRooms = property?.room_details && Array.isArray(property.room_details) && property.room_details.length > 0;

  // Update modal context when isOpen changes
  useEffect(() => {
    setCheckInModalOpen(isOpen);
  }, [isOpen, setCheckInModalOpen]);

  if (!isOpen) return null;

  return (
    <>
    <div className="fixed inset-0 z-50 bg-[#F4F5F7] overflow-y-auto">
      <div className="min-h-screen w-full">
        {/* Header */}
        <div className={`${isMobile ? "px-4 pt-6 pb-4" : "px-6 pt-8 pb-6"} sticky top-0 bg-[#F4F5F7] z-10 backdrop-blur-sm`}>
          <div className={isMobile ? "flex justify-center mb-3" : "mb-2"}>
            {isMobile && <div className="w-10 h-1 bg-gray-300 rounded-full" />}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <KeyRound className="w-6 h-6 text-teal-600" />
              <h2 className={isMobile ? "text-xl font-bold text-gray-900" : "text-2xl font-bold text-gray-900"}>
                Check In
              </h2>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="rounded-full"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          {!isMobile && (
            <p className="text-sm text-gray-600 mt-2 ml-9">
              {step === 'browse' 
                ? 'Select a booking to check in'
                : 'Complete the check-in details for the selected booking'
              }
            </p>
          )}
        </div>

        {/* Content */}
        <div className={isMobile ? "px-4 pb-6 space-y-6" : "px-6 space-y-6"}>
          {step === 'browse' ? (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Select Booking</h3>
                <div className="relative mb-6">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    placeholder="Search bookings by property or guest name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-11 rounded-full border-gray-200"
                  />
                </div>
                {loadingBookings ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
                    <p className="mt-4 text-gray-500">Loading bookings...</p>
                  </div>
                ) : filteredBookings.length === 0 ? (
                  <Card className="border-0 bg-white rounded-2xl">
                    <CardContent className="p-8 text-center">
                      <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500">No bookings found</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredBookings.map((booking) => {
                      const propertyImage = booking.property?.primary_image || 
                        (Array.isArray(booking.property?.images) && booking.property?.images.length > 0 
                          ? booking.property.images[0] 
                          : null);
                      
                      return (
                        <Card
                          key={booking.id}
                          className="border-0 bg-white rounded-2xl overflow-hidden transition-shadow cursor-pointer group hover:shadow-md"
                          onClick={() => handleSelectBooking(booking)}
                        >
                          <div className="relative h-32 bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50 overflow-hidden">
                            {propertyImage ? (
                              <Image
                                src={propertyImage}
                                alt={booking.property?.property_name || 'Property'}
                                fill
                                className="object-cover"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : null}
                            <div className={`absolute inset-0 flex items-center justify-center ${propertyImage ? 'bg-gradient-to-br from-emerald-100/90 via-teal-50/90 to-blue-50/90' : 'bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50'}`}>
                              <Home className="h-10 w-10 text-teal-400" />
                            </div>
                            {(booking.status === 'requested' || booking.status === 'pending') && (
                              <div className="absolute top-3 left-3">
                                <Badge className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                                  {booking.status}
                                </Badge>
                              </div>
                            )}
                          </div>
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-2">
                              <h4 className="font-semibold text-base text-gray-900 truncate flex-1">
                                {booking.property?.property_name || 'Unknown Property'}
                              </h4>
                              {booking.status === 'confirmed' && (
                                <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100 rounded-full px-2 text-xs ml-2 flex-shrink-0">
                                  {booking.status}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mb-3 truncate">
                              {booking.guest_full_name || `${booking.guest_first_name} ${booking.guest_last_name}` || 'Guest'}
                            </p>
                            <div className="grid grid-cols-2 gap-3 mb-3">
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Check-in</p>
                                <p className="text-sm font-medium text-gray-900">
                                  {booking.check_in_date ? format(new Date(booking.check_in_date), 'MMM dd') : 'N/A'}
                                </p>
                              </div>
                              <div>
                                <p className="text-xs text-gray-500 mb-0.5">Check-out</p>
                                <p className="text-sm font-medium text-gray-900">
                                  {booking.check_out_date ? format(new Date(booking.check_out_date), 'MMM dd') : 'N/A'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600">{booking.total_guests || 0} guests</span>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className={isMobile ? "space-y-6" : "grid grid-cols-1 lg:grid-cols-3 gap-6"}>
              {/* Left Column - Forms */}
              <div className={isMobile ? "space-y-6" : "lg:col-span-2 space-y-6"}>
              {/* Dates and Times */}
              <Card className="border-0 bg-white rounded-2xl shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                      <CalendarIcon className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Dates & Times</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">CHECK-IN</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="w-full justify-start text-left font-normal rounded-full border-gray-200"
                              >
                                <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                                {checkInDate ? format(checkInDate, 'MM/dd/yyyy') : '09/12/2025'}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={checkInDate}
                                onSelect={setCheckInDate}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <div className="relative">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                              type="time"
                              value={checkInTime}
                              onChange={(e) => setCheckInTime(e.target.value)}
                              className="rounded-full border-gray-200 pl-9"
                              placeholder="--:--"
                            />
                          </div>
                        </div>
                      </div>
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">CHECK-OUT</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="w-full justify-start text-left font-normal rounded-full border-gray-200"
                              >
                                <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                                {checkOutDate ? format(checkOutDate, 'MM/dd/yyyy') : '09/12/2025'}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={checkOutDate}
                                onSelect={setCheckOutDate}
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <div className="relative">
                            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                              type="time"
                              value={checkOutTime}
                              onChange={(e) => setCheckOutTime(e.target.value)}
                              className="rounded-full border-gray-200 pl-9"
                              placeholder="--:--"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Room Selection - Only if property has multiple rooms */}
              {hasMultipleRooms && (
                <Card className="border-0 bg-white rounded-2xl shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                        <Bed className="w-5 h-5 text-teal-600" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Room Allocation</h3>
                    </div>
                    <div className="space-y-4">
                      {property.room_details.map((room: any, index: number) => (
                        <div key={room.id || index} className="border border-gray-200 rounded-2xl p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h4 className="font-semibold text-gray-900">{room.room_type || 'Room'}</h4>
                              {room.room_numbers && room.room_numbers.length > 0 && (
                                <p className="text-sm text-gray-500">Room {room.room_numbers[0]}</p>
                              )}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const newAllocations = [...roomAllocations];
                                const existingIndex = newAllocations.findIndex(a => a.room_id === room.id);
                                if (existingIndex >= 0) {
                                  newAllocations.splice(existingIndex, 1);
                                } else {
                                  newAllocations.push({
                                    room_id: room.id,
                                    room_number: room.room_numbers?.[0] || '',
                                    room_type: room.room_type,
                                    guests: []
                                  });
                                }
                                setRoomAllocations(newAllocations);
                              }}
                            >
                              {roomAllocations.find(a => a.room_id === room.id) ? 'Remove' : 'Allocate'}
                            </Button>
                          </div>
                          {roomAllocations.find(a => a.room_id === room.id) && (
                            <div className="mt-3 space-y-2">
                              <Input
                                placeholder="Guest name"
                                className="rounded-full"
                                onChange={(e) => {
                                  const newAllocations = [...roomAllocations];
                                  const allocation = newAllocations.find(a => a.room_id === room.id);
                                  if (allocation) {
                                    if (!allocation.guests || allocation.guests.length === 0) {
                                      allocation.guests = [{ name: e.target.value, adults: 1, children: 0 }];
                                    } else {
                                      allocation.guests[0].name = e.target.value;
                                    }
                                    setRoomAllocations(newAllocations);
                                  }
                                }}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Guest Information */}
              <Card className="border-0 bg-white rounded-2xl shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                      <UserCircle className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Guest Information</h3>
                  </div>
                  
                  {/* Customer Selection */}
                  <div className="mb-6">
                    <div className="flex gap-2 mb-4">
                      <Button
                        variant={customerTab === 'new' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setCustomerTab('new')}
                        className="rounded-full border-0"
                      >
                        New Customer
                      </Button>
                      <Button
                        variant={customerTab === 'browse' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => {
                          setCustomerTab('browse');
                          setShowCustomerBrowser(true);
                        }}
                        className="rounded-full border-0"
                      >
                        Browse Existing
                      </Button>
                    </div>
                    {customerTab === 'browse' && selectedCustomer && (
                      <div className="bg-teal-50 rounded-2xl p-4 mb-4 border border-teal-100">
                        <p className="font-semibold text-gray-900">{selectedCustomer.customer_name}</p>
                        <p className="text-sm text-gray-600">{selectedCustomer.email_address}</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">FIRST NAME *</Label>
                      <Input
                        value={guestFirstName}
                        onChange={(e) => setGuestFirstName(e.target.value)}
                        className="rounded-full border-gray-200"
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">LAST NAME *</Label>
                      <Input
                        value={guestLastName}
                        onChange={(e) => setGuestLastName(e.target.value)}
                        className="rounded-full border-gray-200"
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">EMAIL *</Label>
                      <Input
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        className="rounded-full border-gray-200"
                        required
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">PHONE</Label>
                      <Input
                        value={guestPhone}
                        onChange={(e) => setGuestPhone(e.target.value)}
                        className="rounded-full border-gray-200"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">STREET ADDRESS</Label>
                      <Input
                        value={guestAddress}
                        onChange={(e) => setGuestAddress(e.target.value)}
                        className="rounded-full border-gray-200"
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">CITY</Label>
                      <Input
                        value={guestCity}
                        onChange={(e) => setGuestCity(e.target.value)}
                        className="rounded-full border-gray-200"
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">STATE</Label>
                      <Input
                        value={guestState}
                        onChange={(e) => setGuestState(e.target.value)}
                        className="rounded-full border-gray-200"
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">POSTCODE</Label>
                      <Input
                        value={guestPostcode}
                        onChange={(e) => setGuestPostcode(e.target.value)}
                        className="rounded-full border-gray-200"
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">COUNTRY</Label>
                      <Select value={guestCountry} onValueChange={setGuestCountry}>
                        <SelectTrigger className="rounded-full border-gray-200">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.code} value={country.code}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">NATIONALITY</Label>
                      <Select value={guestNationality} onValueChange={setGuestNationality}>
                        <SelectTrigger className="rounded-full border-gray-200">
                          <SelectValue placeholder="Select nationality" />
                        </SelectTrigger>
                        <SelectContent>
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.code} value={country.code}>
                              {country.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Identification */}
                  <div className="mt-6 pt-6 border-t border-gray-200">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-teal-600" />
                      </div>
                      <h4 className="text-xl font-bold text-gray-900">Identification</h4>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ID TYPE</Label>
                        <Select value={idType} onValueChange={(value: any) => setIdType(value)}>
                          <SelectTrigger className="rounded-full border-gray-200">
                            <SelectValue placeholder="Select ID type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="passport">Passport</SelectItem>
                            <SelectItem value="license">Driver's License</SelectItem>
                            <SelectItem value="national_id">National ID</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ID NUMBER</Label>
                        <Input
                          value={idNumber}
                          onChange={(e) => setIdNumber(e.target.value)}
                          className="rounded-full border-gray-200"
                          placeholder="AB1234567"
                        />
                      </div>
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ISSUE DATE</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full justify-start text-left font-normal rounded-full border-gray-200"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                              {idIssueDate ? format(idIssueDate, 'MM/dd/yyyy') : 'Select date'}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={idIssueDate}
                              onSelect={setIdIssueDate}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">EXPIRY DATE</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full justify-start text-left font-normal rounded-full border-gray-200"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                              {idExpiryDate ? format(idExpiryDate, 'MM/dd/yyyy') : 'Select date'}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={idExpiryDate}
                              onSelect={setIdExpiryDate}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div className="md:col-span-2">
                        <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">ISSUE PLACE</Label>
                        <Input
                          value={idIssuePlace}
                          onChange={(e) => setIdIssuePlace(e.target.value)}
                          className="rounded-full border-gray-200"
                          placeholder="City, Country"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Save Customer Option */}
                  {customerTab === 'new' && (
                    <div className="mt-4 flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="saveCustomer"
                        checked={saveCustomer}
                        onChange={(e) => setSaveCustomer(e.target.checked)}
                        className="rounded"
                      />
                      <Label htmlFor="saveCustomer" className="cursor-pointer">
                        Save as customer
                      </Label>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Guest Counts */}
              <Card className="border-0 bg-white rounded-2xl shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                      <Users className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Guest Counts</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Adults</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsAdults(Math.max(0, guestsAdults - 1))}
                          className="rounded-full border-gray-200"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <Input
                          type="number"
                          value={guestsAdults}
                          onChange={(e) => setGuestsAdults(Math.max(0, parseInt(e.target.value) || 0))}
                          className="text-center rounded-full border-gray-200"
                          min="0"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsAdults(guestsAdults + 1)}
                          className="rounded-full border-gray-200"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Children</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsChildren(Math.max(0, guestsChildren - 1))}
                          className="rounded-full border-gray-200"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <Input
                          type="number"
                          value={guestsChildren}
                          onChange={(e) => setGuestsChildren(Math.max(0, parseInt(e.target.value) || 0))}
                          className="text-center rounded-full border-gray-200"
                          min="0"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsChildren(guestsChildren + 1)}
                          className="rounded-full border-gray-200"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div>
                      <Label className="block text-sm font-semibold text-gray-600 mb-2 ml-1">Infants</Label>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsInfants(Math.max(0, guestsInfants - 1))}
                          className="rounded-full border-gray-200"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <Input
                          type="number"
                          value={guestsInfants}
                          onChange={(e) => setGuestsInfants(Math.max(0, parseInt(e.target.value) || 0))}
                          className="text-center rounded-full border-gray-200"
                          min="0"
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => setGuestsInfants(guestsInfants + 1)}
                          className="rounded-full border-gray-200"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Notes */}
              <Card className="border-0 bg-white rounded-2xl shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-teal-600" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">Notes</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">GUEST NOTES</Label>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Notes from guest..."
                        className="rounded-2xl border-gray-200"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">SPECIAL REQUESTS</Label>
                      <Textarea
                        value={specialRequests}
                        onChange={(e) => setSpecialRequests(e.target.value)}
                        placeholder="Special requests..."
                        className="rounded-2xl border-gray-200"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">INTERNAL NOTES</Label>
                      <Textarea
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="Internal notes (not visible to guest)..."
                        className="rounded-2xl border-gray-200 bg-yellow-50"
                        rows={3}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
              </div>

              {/* Right Column - Summary */}
              <div className={isMobile ? "space-y-6" : "lg:col-span-1 space-y-6"}>
                {/* Pricing Section */}
                <Card className="border-0 bg-white rounded-2xl shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-teal-600" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Pricing & Payment</h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Base Rate</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={baseRate}
                            onChange={(e) => setBaseRate(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Cleaning Fee</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={cleaningFee}
                            onChange={(e) => setCleaningFee(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Service Fee</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={serviceFee}
                            onChange={(e) => setServiceFee(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Extra Guest Fee</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={extraGuestFee}
                            onChange={(e) => setExtraGuestFee(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Security Deposit</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={securityDeposit}
                            onChange={(e) => setSecurityDeposit(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">VAT Amount</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={vatAmount}
                            onChange={(e) => setVatAmount(parseFloat(e.target.value) || 0)}
                            className="w-20 text-right text-sm font-medium text-gray-900 border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5"
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Discount Amount</span>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-400">$</span>
                          <input
                            type="number"
                            value={discountAmount}
                            onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                            className={`w-20 text-right text-sm font-medium border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-teal-500 rounded px-1 py-0.5 ${discountAmount > 0 ? 'text-green-600' : 'text-gray-900'}`}
                            step="0.01"
                          />
                        </div>
                      </div>
                      <div className="pt-4 border-t border-gray-200">
                        <div className="flex justify-between items-center mb-4">
                          <span className="text-base font-bold text-gray-900">TOTAL AMOUNT</span>
                          <span className="text-2xl font-bold text-gray-900">${totalAmount.toFixed(2)}</span>
                        </div>
                      </div>
                      <div className="pt-4 border-t border-gray-200 space-y-3">
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">PAYMENT STATUS</Label>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                            <Select value={paymentStatus} onValueChange={(value: any) => setPaymentStatus(value)}>
                              <SelectTrigger className="rounded-full border-gray-200 flex-1">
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
                        </div>
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">BOOKING STATUS</Label>
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                            <Select value={bookingPaymentStatus} onValueChange={(value: any) => setBookingPaymentStatus(value)}>
                              <SelectTrigger className="rounded-full border-gray-200 flex-1">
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
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Task Section */}
                <Card className="border-0 bg-white rounded-2xl shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-teal-600" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Task</h3>
                    </div>
                    <div className="flex items-start gap-3 mb-4">
                      <input
                        type="checkbox"
                        id="createTask"
                        checked={createTask}
                        onChange={(e) => setCreateTask(e.target.checked)}
                        className="rounded mt-1"
                      />
                      <div>
                        <Label htmlFor="createTask" className="cursor-pointer font-medium text-gray-900 block mb-1">
                          Create Task
                        </Label>
                        <p className="text-sm text-gray-600">Create a housekeeping task for check-in</p>
                      </div>
                    </div>
                    {createTask && (
                      <div className="space-y-4 pt-4 border-t border-gray-200">
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">TASK TITLE *</Label>
                          <Input
                            value={taskTitle}
                            onChange={(e) => setTaskTitle(e.target.value)}
                            placeholder="e.g., Check-in for John Doe"
                            className="rounded-full border-gray-200"
                            required
                          />
                        </div>
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">SUBTITLE</Label>
                          <Input
                            value={taskSubtitle}
                            onChange={(e) => setTaskSubtitle(e.target.value)}
                            placeholder="Optional subtitle"
                            className="rounded-full border-gray-200"
                          />
                        </div>
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">DETAILS</Label>
                          <Textarea
                            value={taskDetails}
                            onChange={(e) => setTaskDetails(e.target.value)}
                            placeholder="Task details..."
                            className="rounded-2xl border-gray-200"
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">DUE DATE</Label>
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  variant="outline"
                                  className="w-full justify-start text-left font-normal rounded-full border-gray-200"
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
                                  {taskDueDate ? format(taskDueDate, 'MM/dd/yyyy') : 'Select date'}
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                <Calendar
                                  mode="single"
                                  selected={taskDueDate}
                                  onSelect={setTaskDueDate}
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                          </div>
                          <div>
                            <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">DUE TIME</Label>
                            <Input
                              type="time"
                              value={taskDueTime}
                              onChange={(e) => setTaskDueTime(e.target.value)}
                              className="rounded-full border-gray-200"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">PRIORITY</Label>
                          <Select value={taskPriority} onValueChange={(value: any) => setTaskPriority(value)}>
                            <SelectTrigger className="rounded-full border-gray-200">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="normal">Normal</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Agent Selection */}
                <Card className="border-0 bg-white rounded-2xl shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-2xl bg-teal-50 flex items-center justify-center">
                        <Building className="w-5 h-5 text-teal-600" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Agent</h3>
                    </div>
                    <div>
                      <Label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">CHECKED-IN BY</Label>
                      {agentUserId && teamMembers.find(m => m.id === agentUserId) ? (() => {
                        const agent = teamMembers.find(m => m.id === agentUserId);
                        const initials = (agent?.full_name || agent?.email || 'AA')
                          .split(' ')
                          .map((n: string) => n[0])
                          .join('')
                          .toUpperCase()
                          .slice(0, 2);
                        return (
                          <div className="space-y-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                                <span className="text-sm font-semibold text-teal-700">{initials}</span>
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-gray-900">{agent?.full_name || agent?.email || 'Unknown'}</p>
                              </div>
                            </div>
                            <Select value={agentUserId} onValueChange={setAgentUserId}>
                              <SelectTrigger className="rounded-full border-gray-200">
                                <SelectValue placeholder="Change agent" />
                              </SelectTrigger>
                              <SelectContent>
                                {teamMembers.map((member) => (
                                  <SelectItem key={member.id} value={member.id}>
                                    {member.full_name || member.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        );
                      })() : (
                        <Select value={agentUserId} onValueChange={setAgentUserId}>
                          <SelectTrigger className="rounded-full border-gray-200">
                            <SelectValue placeholder="Select agent" />
                          </SelectTrigger>
                          <SelectContent>
                            {teamMembers.map((member) => (
                              <SelectItem key={member.id} value={member.id}>
                                {member.full_name || member.email}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'details' && (
          <div className={`sticky bottom-0 bg-[#F4F5F7] border-t border-gray-200 ${isMobile ? "px-4 py-4" : "px-6 py-6"}`}>
            <div className="flex items-center justify-end gap-4">
              <Button
                variant="outline"
                onClick={() => setStep('browse')}
                className="rounded-full"
              >
                Back
              </Button>
              <Button
                onClick={handleConfirmCheckIn}
                disabled={loading}
                className="rounded-full bg-black hover:bg-gray-900 text-white"
              >
                {loading ? 'Processing...' : 'Complete Check-in'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>

      {/* Customer Browser Modal */}
      <CustomerBrowser
        isOpen={showCustomerBrowser}
        onClose={() => setShowCustomerBrowser(false)}
        onSelectCustomer={handleCustomerSelect}
      />
    </>
  );
};

