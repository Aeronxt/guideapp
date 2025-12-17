'use client'

import React, { useState, useEffect, useRef } from 'react';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { 
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Filter,
  Sparkles,
  Users,
  ClipboardList,
  Home,
  CheckCircle2,
  XCircle,
  UserCircle,
  CalendarClock,
  Refrigerator,
  KeyRound,
  ChevronDown,
  MapPin,
  DollarSign,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Wrench,
  AlertTriangle,
  Zap,
  Flame,
  Wifi,
  FileText,
  Receipt,
  Plus,
  Edit
} from 'lucide-react';
import Image from 'next/image';
import { Calendar } from '@/app/components/ui/calendar';
import { DateRange } from 'react-day-picker';
import PropertyModal from './addnewmodalfullscreen';
import BookingModal from './bookingmodal';
import { TaskDialog } from '@/app/components/tasks/TaskDialog';
import { CheckInModal } from './CheckInModal';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Tables } from '@/integrations/supabase/types';

// Property type - using any since 'properties' table may not be in generated types yet
type Property = any;
// Booking type - using any since 'property_bookings' table may not be in generated types yet
type Booking = any;
// Task type - using any since 'taskforproperty' table may not be in generated types yet
type Task = any;

interface BookingWithProperty extends Booking {
  property?: Property | null;
}

interface TaskWithProperty extends Task {
  property?: Property | null;
}

const ManagePropertyClient = () => {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentPropertyIndex, setCurrentPropertyIndex] = useState(0);
  const [currentWeekOffset, setCurrentWeekOffset] = useState(0);
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: new Date(),
    to: undefined
  });
  const [showCalendar, setShowCalendar] = useState(false);
  const [showAllMetrics, setShowAllMetrics] = useState(false);
  const [showPropertyDialog, setShowPropertyDialog] = useState(false);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [bookings, setBookings] = useState<BookingWithProperty[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [tasks, setTasks] = useState<TaskWithProperty[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [bookingRequestFilter, setBookingRequestFilter] = useState<'all' | 'new' | 'urgent' | 'this_week' | 'all_listings'>('all');
  const [siteManagementFilter, setSiteManagementFilter] = useState<'all' | 'regular' | 'cleaning' | 'checkup' | 'bookings' | 'status'>('all');
  const calendarRef = useRef<HTMLDivElement>(null);

  // Close calendar when clicking outside or scrolling
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (calendarRef.current && !calendarRef.current.contains(event.target as Node)) {
        setShowCalendar(false);
      }
    };

    const handleScroll = () => {
      if (showCalendar) {
        setShowCalendar(false);
      }
    };

    if (showCalendar) {
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('scroll', handleScroll, true);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [showCalendar]);

  // Fix header background for this page to match page background
  useEffect(() => {
    // Inject custom CSS for this page
    const styleId = 'manage-property-header-style';
    let styleElement = document.getElementById(styleId) as HTMLStyleElement;
    
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = styleId;
      document.head.appendChild(styleElement);
    }
    
    // Update header nav background when scrolled to match page background
    // Add fadeInUp animation for metrics
    styleElement.textContent = `
      header nav[class*="bg-white"] {
        background-color: rgba(249, 250, 251, 0.9) !important;
      }
      @keyframes fadeInUp {
        from {
          opacity: 0;
          transform: translateY(20px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
    `;

    return () => {
      // Clean up when component unmounts
      const style = document.getElementById(styleId);
      if (style) {
        style.remove();
      }
    };
  }, []);

  // Fetch bookings from Supabase
  useEffect(() => {
    const fetchBookings = async () => {
      if (!profile?.brand_id) {
        setLoadingBookings(false);
        setBookings([]);
        return;
      }

      try {
        setLoadingBookings(true);
        
        // Fetch bookings with property details
        const { data, error } = await (supabase as any)
          .from('property_bookings')
          .select(`
            *,
            property:properties(*)
          `)
          .eq('brand_id', profile.brand_id)
          .order('check_in_date', { ascending: false });

        if (error) {
          console.error('Error fetching bookings:', error);
          toast({
            title: 'Error',
            description: 'Failed to load bookings',
            variant: 'destructive'
          });
          setBookings([]);
          return;
        }

        // Transform the data to include property
        const bookingsWithProperty: BookingWithProperty[] = (data || []).map((booking: any) => ({
          ...booking,
          property: booking.property || null
        }));

        setBookings(bookingsWithProperty);
      } catch (error) {
        console.error('Unexpected error fetching bookings:', error);
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while loading bookings',
          variant: 'destructive'
        });
        setBookings([]);
      } finally {
        setLoadingBookings(false);
      }
    };

    fetchBookings();
  }, [profile?.brand_id, toast]);

  // Helper function to check if booking is urgent (check-in within 24 hours)
  const isUrgentBooking = (booking: BookingWithProperty): boolean => {
    if (!booking.check_in_date) return false;
    const checkInDate = new Date(booking.check_in_date);
    const now = new Date();
    const hoursUntilCheckIn = (checkInDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    return hoursUntilCheckIn > 0 && hoursUntilCheckIn <= 24;
  };

  // Helper function to check if booking is this week
  const isThisWeek = (booking: BookingWithProperty): boolean => {
    if (!booking.check_in_date) return false;
    const checkInDate = new Date(booking.check_in_date);
    const today = new Date();
    const weekFromNow = new Date(today);
    weekFromNow.setDate(today.getDate() + 7);
    return checkInDate >= today && checkInDate <= weekFromNow;
  };

  // Transform bookings for booking requests display with filtering
  const allBookingRequests = bookings
    .filter(booking => booking.status === 'requested')
    .map(booking => {
      const propertyName = booking.property?.property_name || 'Unknown Property';
      const guestName = booking.guest_full_name || 
        `${booking.guest_first_name || ''} ${booking.guest_last_name || ''}`.trim() || 
        'Guest';
      const nights = booking.nights || 
        (booking.check_in_date && booking.check_out_date 
          ? Math.ceil((new Date(booking.check_out_date).getTime() - new Date(booking.check_in_date).getTime()) / (1000 * 60 * 60 * 24))
          : 0);
      const total = (booking.subtotal_nightly || 0) + 
        (booking.cleaning_fee || 0) + 
        (booking.service_fee || 0) + 
        (booking.extra_guest_fee_total || 0) + 
        (booking.vat_paid || 0);
      const image = booking.property?.primary_image || 
        (Array.isArray(booking.property?.images) && booking.property?.images.length > 0 
          ? booking.property.images[0] 
          : null);
      const isUrgent = isUrgentBooking(booking);
      const isThisWeekBooking = isThisWeek(booking);

      return {
        id: booking.id,
        name: propertyName,
        host: guestName,
        nights: nights,
        total: total,
        image: image,
        status: booking.status === 'requested' ? 'new' : booking.status,
        booking: booking, // Keep reference to original booking
        isUrgent: isUrgent,
        isThisWeek: isThisWeekBooking
      };
    });

  // Apply filters to booking requests
  const bookingRequests = (() => {
    let filtered = allBookingRequests;

    switch (bookingRequestFilter) {
      case 'new':
        // Already filtered to 'requested' status
        break;
      case 'urgent':
        filtered = filtered.filter(b => b.isUrgent);
        break;
      case 'this_week':
        filtered = filtered.filter(b => b.isThisWeek);
        break;
      case 'all_listings':
        // Show all requested bookings (no additional filter)
        break;
      case 'all':
      default:
        // Show all requested bookings
        break;
    }

    return filtered.slice(0, 50); // Limit to 50 results
  })();

  // Calculate metrics from real data
  const calculateMetrics = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Revenue: Sum of ratepaid from confirmed bookings
    const revenue = bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => sum + (b.ratepaid || 0), 0);

    // Total Bookings: Count of all bookings
    const totalBookings = bookings.length;

    // Need Cleaning: Tasks with type 'cleaning' and status 'pending' or 'assigned'
    const needCleaning = tasks.filter(t => 
      t.task_type === 'cleaning' && 
      ['pending', 'assigned', 'in_progress'].includes(t.status || '')
    ).length;

    // Upcoming Bookings: Confirmed bookings with check_in_date in the future
    const upcomingBookings = bookings.filter(b => {
      if (b.status !== 'confirmed') return false;
      if (!b.check_in_date) return false;
      const checkInDate = new Date(b.check_in_date);
      checkInDate.setHours(0, 0, 0, 0);
      return checkInDate >= today;
    }).length;

    // Cancelled Bookings: Count of cancelled bookings
    const cancelledBookings = bookings.filter(b => b.status === 'cancelled').length;

    // Host Payout: Revenue minus fees (cleaning_fee, service_fee, vat_paid)
    const totalFees = bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => 
        sum + (b.cleaning_fee || 0) + (b.service_fee || 0) + (b.vat_paid || 0), 0
      );
    const hostPayout = revenue - totalFees;

    // Average PAR (Price per Available Room): Average base_nightly_rate across all properties
    const averagePAR = properties.length > 0
      ? properties.reduce((sum, p) => sum + (p.base_nightly_rate || 0), 0) / properties.length
      : 0;

    // Occupancy: Calculate based on booked nights vs available nights (simplified)
    // For a more accurate calculation, we'd need to track available dates per property
    const totalNights = bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => sum + (b.nights || 0), 0);
    
    // Estimate occupancy: total nights / (properties * 30 days) * 100
    // This is a simplified calculation - in reality, you'd track actual availability
    const estimatedOccupancy = properties.length > 0 && totalNights > 0
      ? Math.min(100, Math.round((totalNights / (properties.length * 30)) * 100))
      : 0;

    // Total Nights: Sum of nights from all confirmed bookings
    // (already calculated above)

    // Upkeep: Sum of costs from tasks (if we track cost in tasks, otherwise 0)
    // Note: taskforproperty table might not have cost field, so this is 0 for now
    const upkeep = 0;

    // Need Repair: Tasks with type 'repair' or 'maintenance' and status 'pending' or 'assigned'
    const needRepair = tasks.filter(t => 
      ['repair', 'maintenance'].includes(t.task_type || '') && 
      ['pending', 'assigned', 'in_progress'].includes(t.status || '')
    ).length;

    // Damages: Not tracked in current schema, set to 0
    const damages = 0;

    // Bills: Not tracked in current schema, set to 0
    const electricBill = 0;
    const gasBill = 0;
    const internetBill = 0;
    const otherBills = 0;
    const serviceCharges = 0;

    return {
      revenue: { value: `£${revenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: DollarSign, color: '#10B981', label: 'Revenue' },
      totalBookings: { value: totalBookings, icon: CalendarIcon, color: '#EF4444', label: 'Total Bookings' },
      needCleaning: { value: needCleaning, icon: Sparkles, color: '#14B8A6', label: 'Need Cleaning' },
      upcomingBookings: { value: upcomingBookings, icon: CalendarClock, color: '#EC4899', label: 'Upcoming bookings' },
      cancelledBookings: { value: cancelledBookings, icon: XCircle, color: '#F97316', label: 'Cancelled Bookings' },
      hostPayout: { value: `£${hostPayout.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: TrendingDown, color: '#3B82F6', label: 'Host Payout' },
      averagePAR: { value: `£${averagePAR.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: BarChart3, color: '#F59E0B', label: 'Average PAR' },
      occupancy: { value: `${estimatedOccupancy}%`, icon: Home, color: '#8B5CF6', label: 'Occupancy' },
      totalNights: { value: totalNights, icon: CalendarClock, color: '#06B6D4', label: 'Total Nights' },
      upkeep: { value: `£${upkeep.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: Wrench, color: '#84CC16', label: 'Upkeep' },
      needRepair: { value: needRepair, icon: AlertTriangle, color: '#F59E0B', label: 'Need Repair' },
      damages: { value: `£${damages.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: AlertTriangle, color: '#DC2626', label: 'Damages' },
      electricBill: { value: `£${electricBill.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: Zap, color: '#FBBF24', label: 'Electric Bill' },
      gasBill: { value: `£${gasBill.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: Flame, color: '#F97316', label: 'Gas Bill' },
      internetBill: { value: `£${internetBill.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: Wifi, color: '#3B82F6', label: 'Internet Bill' },
      otherBills: { value: `£${otherBills.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: FileText, color: '#6366F1', label: 'Other Bills' },
      serviceCharges: { value: `£${serviceCharges.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, icon: Receipt, color: '#8B5CF6', label: 'Service Charges' }
    };
  };

  // Calculate metrics from real data
  const allMetrics = calculateMetrics();

  // Visible metrics (first 5)
  const visibleMetrics = Object.entries(allMetrics).slice(0, 5);
  // Hidden metrics (rest)
  const hiddenMetrics = Object.entries(allMetrics).slice(5);


  // Fetch properties from Supabase
  useEffect(() => {
    const fetchProperties = async () => {
      if (!profile?.id && !profile?.brand_id) {
        setLoadingProperties(false);
        return;
      }

      try {
        setLoadingProperties(true);
        
        // Build query - filter by user_id or brand_id
        // Select all fields for editing capability
        let query = (supabase as any)
          .from('properties')
          .select('*')
          .order('created_at', { ascending: false });

        // Filter by user_id if available, otherwise by brand_id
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
      } catch (error) {
        console.error('Unexpected error fetching properties:', error);
        toast({
          title: 'Error',
          description: 'An unexpected error occurred',
          variant: 'destructive'
        });
      } finally {
        setLoadingProperties(false);
      }
    };

    fetchProperties();
  }, [profile?.id, profile?.brand_id, toast]);

  // Refresh properties when dialog closes after successful creation
  const handlePropertyDialogSuccess = () => {
    // Re-fetch properties
    const fetchProperties = async () => {
      if (!profile?.id && !profile?.brand_id) return;

      try {
        let query = (supabase as any)
          .from('properties')
          .select('*')
          .order('created_at', { ascending: false });

        if (profile?.id) {
          query = query.eq('user_id', profile.id);
        } else if (profile?.brand_id) {
          query = query.eq('brand_id', profile.brand_id);
        }

        const { data, error } = await query;

        if (!error && data) {
          setProperties(data);
        }
      } catch (error) {
        console.error('Error refreshing properties:', error);
      }
    };

    fetchProperties();
  };

  // Helper function to format date as YYYY-MM-DD
  const formatDateKey = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  // Helper function to check if two dates are the same day
  const isSameDay = (date1: Date, date2: Date) => {
    return formatDateKey(date1) === formatDateKey(date2);
  };

  // Bookings organized by date - transform from real bookings data
  const bookingsByDate: Record<string, Array<{
    id: string;
    bookingId: string;
    propertyName: string;
    guestName: string;
    checkIn: string;
    checkOut: string;
    nights: number;
    guests: number;
    image: string;
  }>> = {};

  // Organize bookings by date
  bookings.forEach(booking => {
    if (!booking.check_in_date || !booking.check_out_date) return;

    const checkInDate = new Date(booking.check_in_date);
    const checkOutDate = new Date(booking.check_out_date);
    
    // Add booking to all dates between check-in and check-out
    const currentDate = new Date(checkInDate);
    while (currentDate <= checkOutDate) {
      const dateKey = formatDateKey(currentDate);
      
      if (!bookingsByDate[dateKey]) {
        bookingsByDate[dateKey] = [];
      }

      // Only add once per date (avoid duplicates)
      if (!bookingsByDate[dateKey].find(b => b.id === booking.id)) {
        const propertyName = booking.property?.property_name || 'Unknown Property';
        const guestName = booking.guest_full_name || 
          `${booking.guest_first_name || ''} ${booking.guest_last_name || ''}`.trim() || 
          'Guest';
        const checkInTime = booking.arrival_time_estimated || 
          booking.property?.check_in_from || 
          '14:00';
        const checkOutTime = booking.property?.check_out_by || '11:00';
        const nights = booking.nights || 
          Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
        const totalGuests = booking.total_guests || 
          (booking.guests_adults || 0) + (booking.guests_children || 0) + (booking.guests_infants || 0);
        const image = booking.property?.primary_image || 
          (Array.isArray(booking.property?.images) && booking.property?.images.length > 0 
            ? booking.property.images[0] 
            : null);

        bookingsByDate[dateKey].push({
          id: booking.id,
          bookingId: booking.id, // Store booking ID for editing
          propertyName: propertyName,
          guestName: guestName,
          checkIn: typeof checkInTime === 'string' && checkInTime.includes(':') 
            ? checkInTime.substring(0, 5) 
            : '14:00',
          checkOut: typeof checkOutTime === 'string' && checkOutTime.includes(':') 
            ? checkOutTime.substring(0, 5) 
            : '11:00',
          nights: nights,
          guests: totalGuests,
          image: image || ''
        });
      }

      currentDate.setDate(currentDate.getDate() + 1);
    }
  });

  // Get bookings for selected date
  const getBookingsForDate = (date: Date) => {
    const dateKey = formatDateKey(date);
    return bookingsByDate[dateKey] || [];
  };

  // Get bookings for date range
  const getBookingsForDateRange = (range: DateRange | undefined) => {
    if (!range?.from) return [];
    
    const bookings: Array<{
      id: string;
      propertyName: string;
      guestName: string;
      checkIn: string;
      checkOut: string;
      nights: number;
      guests: number;
      image: string;
      date: string;
      bookingId: string; // Add booking ID for editing
    }> = [];

    if (range.to) {
      // Get all dates in range
      const currentDate = new Date(range.from);
      const endDate = new Date(range.to);
      
      while (currentDate <= endDate) {
        const dateKey = formatDateKey(currentDate);
        const dayBookings = bookingsByDate[dateKey] || [];
        dayBookings.forEach(booking => {
          // Avoid duplicates by checking if booking already exists
          if (!bookings.find(b => b.id === booking.id && b.date === dateKey)) {
            bookings.push({ ...booking, date: dateKey, bookingId: booking.id });
          }
        });
        currentDate.setDate(currentDate.getDate() + 1);
      }
    } else {
      // Single date
      const dateKey = formatDateKey(range.from);
      const dayBookings = bookingsByDate[dateKey] || [];
      dayBookings.forEach(booking => {
        bookings.push({ ...booking, date: dateKey, bookingId: booking.id });
      });
    }

    return bookings;
  };

  // Get all dates that have bookings (for calendar highlighting)
  const getDatesWithBookings = (): Date[] => {
    return Object.keys(bookingsByDate).map(dateKey => {
      const [year, month, day] = dateKey.split('-').map(Number);
      return new Date(year, month - 1, day);
    });
  };

  // Check if a date has bookings
  const hasBookingsOnDate = (date: Date): boolean => {
    const dateKey = formatDateKey(date);
    return (bookingsByDate[dateKey]?.length || 0) > 0;
  };

  // Fetch tasks from Supabase
  useEffect(() => {
    const fetchTasks = async () => {
      if (!profile?.brand_id) {
        setLoadingTasks(false);
        setTasks([]);
        return;
      }

      try {
        setLoadingTasks(true);
        
        // Fetch tasks with property details
        const { data, error } = await (supabase as any)
          .from('taskforproperty')
          .select(`
            *,
            property:properties(*)
          `)
          .eq('brand_id', profile.brand_id)
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching tasks:', error);
          toast({
            title: 'Error',
            description: 'Failed to load tasks',
            variant: 'destructive'
          });
          setTasks([]);
          return;
        }

        // Transform the data to include property
        const tasksWithProperty: TaskWithProperty[] = (data || []).map((task: any) => ({
          ...task,
          property: task.property || null
        }));

        setTasks(tasksWithProperty);
      } catch (error) {
        console.error('Unexpected error fetching tasks:', error);
        toast({
          title: 'Error',
          description: 'An unexpected error occurred while loading tasks',
          variant: 'destructive'
        });
        setTasks([]);
      } finally {
        setLoadingTasks(false);
      }
    };

    fetchTasks();
  }, [profile?.brand_id, toast]);

  // Transform tasks for display with icons
  const getTaskIcon = (taskType: string) => {
    const iconMap: Record<string, any> = {
      cleaning: Sparkles,
      booking: CalendarClock,
      maintenance: Wrench,
      checkin: KeyRound,
      checkup: KeyRound,
      repair: Refrigerator,
      inspection: AlertTriangle,
      other: CheckCircle2
    };
    return iconMap[taskType] || CheckCircle2;
  };

  // Filter tasks based on site management filter
  const filteredTasks = (() => {
    let filtered = tasks;

    switch (siteManagementFilter) {
      case 'regular':
        // Regular tasks (not cleaning, check-up, or booking related)
        filtered = filtered.filter(task => 
          task.task_type !== 'cleaning' && 
          task.task_type !== 'checkup' && 
          task.task_type !== 'checkin' &&
          task.task_type !== 'booking'
        );
        break;
      case 'cleaning':
        filtered = filtered.filter(task => task.task_type === 'cleaning');
        break;
      case 'checkup':
        filtered = filtered.filter(task => task.task_type === 'checkup' || task.task_type === 'checkin');
        break;
      case 'bookings':
        filtered = filtered.filter(task => task.task_type === 'booking');
        break;
      case 'status':
        // Filter by status - show pending/assigned tasks
        filtered = filtered.filter(task => 
          task.status === 'pending' || task.status === 'assigned'
        );
        break;
      case 'all':
      default:
        // Show all tasks
        break;
    }

    return filtered;
  })();

  const formatTaskTime = (task: TaskWithProperty) => {
    if (task.due_date) {
      const dueDate = new Date(task.due_date);
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const isToday = dueDate.toDateString() === today.toDateString();
      const isTomorrow = dueDate.toDateString() === tomorrow.toDateString();
      
      let timeStr = '';
      if (isToday) {
        timeStr = 'Today';
      } else if (isTomorrow) {
        timeStr = 'Tomorrow';
      } else {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        timeStr = `${months[dueDate.getMonth()]} ${dueDate.getDate()}`;
      }
      
      if (task.due_time) {
        const [hours, minutes] = task.due_time.split(':');
        const time = `${hours}:${minutes}`;
        if (isToday) {
          timeStr += `, ${time}`;
        } else {
          timeStr += `, ${time}`;
        }
      }
      
      return timeStr;
    }
    return null;
  };

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  
  // Calculate current week based on offset
  const getCurrentWeek = () => {
    const baseDate = new Date(today);
    baseDate.setDate(today.getDate() + (currentWeekOffset * 7));
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(baseDate);
      date.setDate(baseDate.getDate() - baseDate.getDay() + i);
      return date;
    });
  };
  
  const currentWeek = getCurrentWeek();

  // Format date for display
  const formatDateDisplay = (date: Date) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}`;
  };

  // Format date for title
  const formatDateTitle = (date: Date) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}`;
  };

  return (
    <>
      {isMobile && <MobileNav />}
      <AdminLayout>
        <div className="bg-[#F4F5F7] p-4 md:p-6 lg:p-8">
          <div className="max-w-[1400px] mx-auto space-y-6">
            
            {/* Welcome Banner */}
            <Card className="relative overflow-hidden border-0">
              <div className="absolute inset-0 bg-gradient-to-br from-[#E8A87C] via-[#D4915A] to-[#C67C4A]" />
              <div className="absolute inset-0 opacity-30">
                <Image 
                  src="/desert-landscape.jpg" 
                  alt="Desert landscape"
                  fill
                  className="object-cover"
                  onError={(e) => {
                    // Fallback to gradient only if image fails
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <CardContent className="relative p-8 md:p-12">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                  <div>
                    <h1 className="text-4xl md:text-5xl font-bold text-white mb-3 tracking-tight">
                      Welcome back, {profile?.full_name?.split(' ')[0] || 'Vitor'}!
                    </h1>
                    <p className="text-white/95 text-base md:text-lg font-light">
                      This is your dashboard, manage your bookings and reservations here.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 flex items-center gap-2 bg-white/90 hover:bg-white rounded-full border-0"
                      onClick={() => {
                        setEditingBooking(null);
                        setShowBookingDialog(true);
                      }}
                    >
                      <Home className="h-4 w-4 text-teal-600" />
                      <span className="text-sm font-medium text-gray-700">New booking</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 flex items-center gap-2 bg-white/90 hover:bg-white rounded-full border-0"
                      onClick={() => setShowCheckInModal(true)}
                    >
                      <KeyRound className="h-4 w-4 text-teal-600" />
                      <span className="text-sm font-medium text-gray-700">Check in</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 flex items-center gap-2 bg-white/90 hover:bg-white rounded-full border-0"
                      onClick={() => {
                        setEditingTask(null);
                        setShowTaskDialog(true);
                      }}
                    >
                      <ClipboardList className="h-4 w-4 text-teal-600" />
                      <span className="text-sm font-medium text-gray-700">New task</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-9 px-4 flex items-center gap-2 bg-white/90 hover:bg-white rounded-full border-0"
                      onClick={() => setShowPropertyDialog(true)}
                    >
                      <Plus className="h-4 w-4 text-teal-600" />
                      <span className="text-sm font-medium text-gray-700">Add Property</span>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Date Selector */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mt-2">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-1">
                  {isSameDay(selectedDate, today) ? 'Today' : formatDateDisplay(selectedDate)}
                </h2>
                <p className="text-sm text-gray-500">
                  {formatDateTitle(selectedDate).split(',')[0]}
                  {hasBookingsOnDate(selectedDate) && (
                    <span className="ml-2 text-teal-600 font-medium">
                      • {getBookingsForDate(selectedDate).length} booking{getBookingsForDate(selectedDate).length !== 1 ? 's' : ''}
                    </span>
                  )}
                </p>
              </div>
              
              {/* Week Calendar */}
              <div className="flex items-center gap-3">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-full text-gray-400"
                  onClick={() => setCurrentWeekOffset(currentWeekOffset - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="relative" ref={calendarRef}>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="text-xs text-gray-600 h-8 rounded-full"
                    onClick={() => setShowCalendar(!showCalendar)}
                  >
                    <CalendarIcon className="h-3 w-3 mr-1" />
                    {dateRange?.from && dateRange?.to 
                      ? `${formatDateDisplay(dateRange.from)} - ${formatDateDisplay(dateRange.to)}`
                      : dateRange?.from
                      ? formatDateDisplay(dateRange.from)
                      : `${formatDateDisplay(currentWeek[0])} - ${formatDateDisplay(currentWeek[6])}`
                    }
                  </Button>
                  {showCalendar && (
                    <div className="absolute top-full right-0 mt-2 bg-white rounded-2xl border border-gray-200 p-4 z-[9999] max-w-[640px]">
                      <Calendar
                        mode="range"
                        selected={dateRange}
                        onSelect={(range) => {
                          setDateRange(range);
                          // Always update selected date when a date is selected
                          if (range?.from) {
                            setSelectedDate(new Date(range.from));
                          }
                          // Close calendar when range is complete
                          if (range?.from && range?.to) {
                            setShowCalendar(false);
                          }
                        }}
                        numberOfMonths={2}
                        className="rounded-md"
                        modifiers={{
                          hasBookings: getDatesWithBookings()
                        }}
                        modifiersClassNames={{
                          hasBookings: "relative after:absolute after:top-1 after:right-1 after:w-2 after:h-2 after:bg-teal-500 after:rounded-full"
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="flex gap-1">
                  {currentWeek.map((date, idx) => {
                    const isToday = isSameDay(date, today);
                    const isSelected = isSameDay(date, selectedDate);
                    const hasBookings = hasBookingsOnDate(date);
                    const bookingCount = getBookingsForDate(date).length;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedDate(new Date(date));
                          // Update date range to show this single date
                          setDateRange({
                            from: new Date(date),
                            to: undefined
                          });
                        }}
                        className={cn(
                          "flex flex-col items-center justify-center w-12 h-14 rounded-2xl text-xs transition-colors relative",
                          isSelected
                            ? "bg-gray-900 text-white" 
                            : isToday
                            ? "bg-gray-100 text-gray-900 border-2 border-gray-300"
                            : "bg-white text-gray-600 hover:bg-gray-50 border-0"
                        )}
                        title={hasBookings ? `${bookingCount} booking${bookingCount > 1 ? 's' : ''} on this date` : ''}
                      >
                        {hasBookings && !isSelected && (
                          <span className="absolute top-1 right-1 w-2 h-2 bg-teal-500 rounded-full"></span>
                        )}
                        <span className="font-medium">{date.getDate()}</span>
                        <span className="text-[10px] mt-0.5">{weekDays[idx]}</span>
                      </button>
                    );
                  })}
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-full text-gray-400"
                  onClick={() => setCurrentWeekOffset(currentWeekOffset + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Bookings for Selected Date Range */}
            <div className="mb-6">
              {loadingBookings ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="border-0 bg-white rounded-2xl overflow-hidden animate-pulse">
                      <div className="h-32 bg-gray-200"></div>
                      <CardContent className="p-4 space-y-3">
                        <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : getBookingsForDateRange(dateRange).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getBookingsForDateRange(dateRange).map((booking) => {
                    // Find the full booking object
                    const fullBooking = bookings.find(b => b.id === booking.bookingId);
                    
                    return (
                    <Card 
                      key={booking.id} 
                      className="border-0 bg-white rounded-2xl overflow-hidden transition-shadow cursor-pointer group"
                      onClick={() => {
                        if (fullBooking) {
                          setEditingBooking(fullBooking);
                          setShowBookingDialog(true);
                        }
                      }}
                    >
                      <div className="relative h-32 bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50 overflow-hidden">
                        {booking.image ? (
                          <Image
                            src={booking.image}
                            alt={booking.propertyName}
                            fill
                            className="object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : null}
                        <div className={`absolute inset-0 flex items-center justify-center ${booking.image ? 'bg-gradient-to-br from-emerald-100/90 via-teal-50/90 to-blue-50/90' : 'bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50'}`}>
                          <Home className="h-10 w-10 text-teal-400" />
                        </div>
                      </div>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-base text-gray-900 mb-1 truncate">{booking.propertyName}</h3>
                              <Edit className="h-3.5 w-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                            <p className="text-sm text-gray-500 truncate">{booking.guestName}</p>
                          </div>
                          <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100 rounded-full px-2 text-xs ml-2 flex-shrink-0">
                            {booking.nights} nights
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Check-in</p>
                            <p className="text-sm font-medium text-gray-900">{booking.checkIn}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Check-out</p>
                            <p className="text-sm font-medium text-gray-900">{booking.checkOut}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-600">{booking.guests} guests</span>
                        </div>
                      </CardContent>
                    </Card>
                    );
                  })}
                </div>
              ) : (
                <Card className="border-0 bg-white rounded-2xl">
                  <CardContent className="p-8 text-center">
                    <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">
                      {dateRange?.from && dateRange?.to
                        ? `No bookings from ${formatDateDisplay(dateRange.from)} to ${formatDateDisplay(dateRange.to)}`
                        : dateRange?.from
                        ? `No bookings for ${formatDateDisplay(dateRange.from)}`
                        : 'No bookings for selected date range'}
                    </p>
                    {!loadingBookings && (
                      <Button 
                        onClick={() => setShowBookingDialog(true)}
                        className="mt-4"
                      >
                        <Plus className="h-4 w-4 mr-2" /> Create New Booking
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Metrics */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Metrics</h2>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="text-xs rounded-full">Today</Button>
                  <Button variant="ghost" size="sm" className="text-xs text-gray-600 rounded-full">All listings</Button>
                </div>
              </div>
              
              <div className="space-y-4">
                {/* Visible Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {visibleMetrics.map(([key, metric]) => {
                    const IconComponent = metric.icon;
                    const displayValue = typeof metric.value === 'number' ? metric.value : metric.value;
                    return (
                      <Card key={key} className="border-0 bg-white rounded-2xl">
                        <CardContent className="p-6">
                          <div className="flex items-center justify-center mb-4">
                            <div className="relative w-20 h-20">
                              <svg className="w-20 h-20 transform -rotate-90">
                                <circle
                                  cx="40"
                                  cy="40"
                                  r="32"
                                  stroke="#E5E7EB"
                                  strokeWidth="8"
                                  fill="none"
                                />
                                <circle
                                  cx="40"
                                  cy="40"
                                  r="32"
                                  stroke={metric.color}
                                  strokeWidth="8"
                                  fill="none"
                                  strokeDasharray="150 201"
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="absolute inset-0 flex items-center justify-center">
                                <IconComponent className="h-6 w-6" style={{ color: metric.color }} />
                              </div>
                            </div>
                          </div>
                          <p className="text-center text-sm font-bold text-gray-900 mb-1">{displayValue}</p>
                          <p className="text-center text-xs text-gray-600 leading-tight">
                            {metric.label}
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>

                {/* Expandable Metrics */}
                <div className={`transition-all duration-500 ease-in-out ${showAllMetrics ? 'max-h-[3000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                  <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pt-4 transition-transform duration-500 ${showAllMetrics ? 'translate-y-0' : '-translate-y-4'}`}>
                    {hiddenMetrics.map(([key, metric], index) => {
                      const IconComponent = metric.icon;
                      const displayValue = typeof metric.value === 'number' ? metric.value : metric.value;
                      return (
                        <Card 
                          key={key} 
                          className="border-0 bg-white rounded-2xl"
                          style={{ 
                            animation: showAllMetrics ? `fadeInUp 0.5s ease-out ${index * 0.05}s both` : 'none'
                          }}
                        >
                          <CardContent className="p-6">
                            <div className="flex items-center justify-center mb-4">
                              <div className="relative w-20 h-20">
                                <svg className="w-20 h-20 transform -rotate-90">
                                  <circle
                                    cx="40"
                                    cy="40"
                                    r="32"
                                    stroke="#E5E7EB"
                                    strokeWidth="8"
                                    fill="none"
                                  />
                                  <circle
                                    cx="40"
                                    cy="40"
                                    r="32"
                                    stroke={metric.color}
                                    strokeWidth="8"
                                    fill="none"
                                    strokeDasharray="150 201"
                                    strokeLinecap="round"
                                  />
                                </svg>
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <IconComponent className="h-6 w-6" style={{ color: metric.color }} />
                                </div>
                              </div>
                            </div>
                            <p className="text-center text-sm font-bold text-gray-900 mb-1">{displayValue}</p>
                            <p className="text-center text-xs text-gray-600 leading-tight">
                              {metric.label}
                            </p>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>

                {/* View More Button */}
                <div className="flex justify-center">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAllMetrics(!showAllMetrics)}
                    className="text-sm text-gray-600 hover:text-gray-900 rounded-full transition-all duration-200"
                  >
                    {showAllMetrics ? (
                      <>
                        <span>View less</span>
                        <ChevronDown className="h-4 w-4 ml-1 transform rotate-180 transition-transform duration-200" />
                      </>
                    ) : (
                      <>
                        <span>View more</span>
                        <ChevronDown className="h-4 w-4 ml-1 transform transition-transform duration-200" />
                      </>
                    )}
                  </Button>
                </div>
              </div>

            </div>

            {/* Properties Carousel */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-gray-900">Your Properties</h2>
                {properties.length > 0 && (
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 rounded-full"
                      onClick={() => setCurrentPropertyIndex(Math.max(0, currentPropertyIndex - 1))}
                      disabled={currentPropertyIndex === 0}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-9 w-9 rounded-full"
                      onClick={() => setCurrentPropertyIndex(Math.min(properties.length - 1, currentPropertyIndex + 1))}
                      disabled={currentPropertyIndex === properties.length - 1}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
              
              {loadingProperties ? (
                <Card className="border-0 bg-white rounded-2xl">
                  <CardContent className="p-8 text-center">
                    <div className="animate-pulse space-y-4">
                      <div className="h-40 bg-gray-200 rounded-lg"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2 mx-auto"></div>
                    </div>
                  </CardContent>
                </Card>
              ) : properties.length === 0 ? (
                <Card className="border-0 bg-white rounded-2xl">
                  <CardContent className="p-8 text-center">
                    <Home className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500 mb-4">No properties found</p>
                    <Button 
                      onClick={() => setShowPropertyDialog(true)}
                      className="bg-teal-600 hover:bg-teal-700 text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Property
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="overflow-hidden">
                  <div 
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 transition-transform duration-300"
                  >
                    {properties.map((property) => {
                      // Get property image - use primary_image or first image from images array, or fallback
                      const propertyImage = property.primary_image || 
                        (Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null);
                      
                      // Get location display - use city or full_address_display
                      const locationDisplay = property.city || 
                        property.full_address_display || 
                        'Location not specified';
                      
                      // Get fee per night
                      const feePerNight = property.base_nightly_rate || 0;
                      
                      // Get revenue - use lifetime_revenue or 0
                      const revenue = property.lifetime_revenue || 0;
                      
                      return (
                        <Card key={property.id} className="border-0 bg-white rounded-2xl overflow-hidden transition-shadow relative group">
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
                            {/* Edit button overlay */}
                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Button
                                variant="secondary"
                                size="icon"
                                className="h-8 w-8 rounded-full bg-white/90 hover:bg-white"
                                onClick={() => {
                                  setEditingProperty(property);
                                  setShowPropertyDialog(true);
                                }}
                              >
                                <Edit className="h-4 w-4 text-teal-600" />
                              </Button>
                            </div>
                          </div>
                          <CardContent className="p-4">
                            <h3 className="font-semibold text-gray-900 mb-1 text-base truncate" title={property.property_name}>
                              {property.property_name}
                            </h3>
                            <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
                              <span className="truncate" title={locationDisplay}>{locationDisplay}</span>
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-500">Fee per night</span>
                                <div className="flex items-center gap-1">
                                  <DollarSign className="h-3.5 w-3.5 text-teal-600" />
                                  <span className="text-sm font-semibold text-gray-900">
                                    {feePerNight > 0 ? `£${feePerNight.toFixed(2)}` : 'Not set'}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-500">Total Revenue</span>
                                <div className="flex items-center gap-1">
                                  <TrendingUp className="h-3.5 w-3.5 text-green-600" />
                                  <span className="text-sm font-semibold text-green-600">
                                    £{revenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-2 gap-6">
              
              {/* Booking Requests */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Booking requests</h2>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant={bookingRequestFilter === 'all' ? "outline" : "ghost"} 
                      size="sm" 
                      className={bookingRequestFilter === 'all' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setBookingRequestFilter('all')}
                    >
                      All
                    </Button>
                    <Button 
                      variant={bookingRequestFilter === 'new' ? "outline" : "ghost"} 
                      size="sm" 
                      className={bookingRequestFilter === 'new' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setBookingRequestFilter('new')}
                    >
                      New requests <Badge className="ml-1 bg-red-500 rounded-full">
                        {bookings.filter(b => b.status === 'requested').length}
                      </Badge>
                    </Button>
                    <Button 
                      variant={bookingRequestFilter === 'urgent' ? "outline" : "ghost"} 
                      size="sm" 
                      className={bookingRequestFilter === 'urgent' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setBookingRequestFilter('urgent')}
                    >
                      Urgent <Badge className="ml-1 bg-orange-500 rounded-full">
                        {allBookingRequests.filter(b => b.isUrgent).length}
                      </Badge>
                    </Button>
                    <Button 
                      variant={bookingRequestFilter === 'this_week' ? "outline" : "ghost"} 
                      size="sm" 
                      className={bookingRequestFilter === 'this_week' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setBookingRequestFilter('this_week')}
                    >
                      This week
                    </Button>
                    <Button 
                      variant={bookingRequestFilter === 'all_listings' ? "outline" : "ghost"} 
                      size="sm" 
                      className={bookingRequestFilter === 'all_listings' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setBookingRequestFilter('all_listings')}
                    >
                      All listings
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <Filter className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {loadingBookings ? (
                  <div className="space-y-4">
                    {[1, 2, 3].map((i) => (
                      <Card key={i} className="border-0 overflow-hidden bg-white rounded-2xl">
                        <CardContent className="p-0">
                          <div className="flex flex-col sm:flex-row">
                            <div className="relative w-full sm:w-48 h-48 sm:h-auto bg-gray-200 animate-pulse"></div>
                            <div className="flex-1 p-5 space-y-3">
                              <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/2 animate-pulse"></div>
                              <div className="h-3 bg-gray-200 rounded w-2/3 animate-pulse"></div>
                              <div className="flex gap-2">
                                <div className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                                <div className="h-8 bg-gray-200 rounded-full w-20 animate-pulse"></div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : bookingRequests.length > 0 ? (
                  <div className="space-y-4">
                    {bookingRequests.map((booking) => {
                      const propertyImage = booking.image || null;
                      return (
                        <Card 
                          key={booking.id} 
                          className="border-0 overflow-hidden bg-white transition-shadow rounded-2xl cursor-pointer group"
                          onClick={() => {
                            if (booking.booking) {
                              setEditingBooking(booking.booking);
                              setShowBookingDialog(true);
                            }
                          }}
                        >
                          <CardContent className="p-0">
                            <div className="flex flex-col sm:flex-row">
                              <div className="relative w-full sm:w-48 h-48 sm:h-auto bg-gray-200">
                                {(booking.status === 'new' || booking.isUrgent) && (
                                  <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
                                    {booking.status === 'new' && (
                                      <Badge className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                                        New request
                                      </Badge>
                                    )}
                                    {booking.isUrgent && (
                                      <Badge className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                                        Urgent
                                      </Badge>
                                    )}
                                  </div>
                                )}
                                {propertyImage ? (
                                  <Image
                                    src={propertyImage}
                                    alt={booking.name}
                                    fill
                                    className="object-cover"
                                    onError={(e) => {
                                      e.currentTarget.style.display = 'none';
                                    }}
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50 flex items-center justify-center">
                                    <Home className="h-12 w-12 text-teal-400" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 p-5">
                                <div className="flex items-center gap-2 mb-1.5">
                                  <h3 className="font-semibold text-gray-900 text-base">{booking.name}</h3>
                                  <Edit className="h-3.5 w-3.5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </div>
                                <p className="text-sm text-gray-500 mb-3">Requested by {booking.host}</p>
                                <p className="text-sm text-gray-600 mb-4">
                                  {booking.nights} {booking.nights === 1 ? 'night' : 'nights'} • <span className="font-medium">{booking.booking?.currency || 'GBP'} {booking.total.toFixed(2)} total</span>
                                </p>
                                <div className="flex gap-2">
                                  <Button 
                                    size="sm" 
                                    className="bg-teal-600 hover:bg-teal-700 text-white text-xs px-4 rounded-full"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      if (!booking.booking?.id) return;
                                      
                                      try {
                                        const { error } = await (supabase as any)
                                          .from('property_bookings')
                                          .update({ status: 'confirmed' })
                                          .eq('id', booking.booking.id);
                                        
                                        if (error) {
                                          toast({
                                            title: 'Error',
                                            description: 'Failed to accept booking',
                                            variant: 'destructive'
                                          });
                                          return;
                                        }
                                        
                                        toast({
                                          title: 'Success',
                                          description: 'Booking confirmed successfully',
                                        });
                                        
                                        // Refresh bookings
                                        const { data, error: fetchError } = await (supabase as any)
                                          .from('property_bookings')
                                          .select(`
                                            *,
                                            property:properties(*)
                                          `)
                                          .eq('brand_id', profile?.brand_id)
                                          .order('check_in_date', { ascending: false });
                                        
                                        if (!fetchError && data) {
                                          const bookingsWithProperty: BookingWithProperty[] = (data || []).map((b: any) => ({
                                            ...b,
                                            property: b.property || null
                                          }));
                                          setBookings(bookingsWithProperty);
                                        }
                                      } catch (error) {
                                        console.error('Error accepting booking:', error);
                                        toast({
                                          title: 'Error',
                                          description: 'An unexpected error occurred',
                                          variant: 'destructive'
                                        });
                                      }
                                    }}
                                  >
                                    Accept
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="outline" 
                                    className="text-xs px-4 rounded-full border-0"
                                    onClick={async (e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      if (!booking.booking?.id) return;
                                      
                                      try {
                                        const { error } = await (supabase as any)
                                          .from('property_bookings')
                                          .update({ status: 'cancelled' })
                                          .eq('id', booking.booking.id);
                                        
                                        if (error) {
                                          toast({
                                            title: 'Error',
                                            description: 'Failed to decline booking',
                                            variant: 'destructive'
                                          });
                                          return;
                                        }
                                        
                                        toast({
                                          title: 'Success',
                                          description: 'Booking declined',
                                        });
                                        
                                        // Refresh bookings
                                        const { data, error: fetchError } = await (supabase as any)
                                          .from('property_bookings')
                                          .select(`
                                            *,
                                            property:properties(*)
                                          `)
                                          .eq('brand_id', profile?.brand_id)
                                          .order('check_in_date', { ascending: false });
                                        
                                        if (!fetchError && data) {
                                          const bookingsWithProperty: BookingWithProperty[] = (data || []).map((b: any) => ({
                                            ...b,
                                            property: b.property || null
                                          }));
                                          setBookings(bookingsWithProperty);
                                        }
                                      } catch (error) {
                                        console.error('Error declining booking:', error);
                                        toast({
                                          title: 'Error',
                                          description: 'An unexpected error occurred',
                                          variant: 'destructive'
                                        });
                                      }
                                    }}
                                  >
                                    Decline
                                  </Button>
                                  <Button size="sm" variant="ghost" className="px-2 rounded-full">
                                    <CalendarIcon className="h-4 w-4 text-gray-500" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <Card className="border-0 bg-white rounded-2xl">
                    <CardContent className="p-8 text-center">
                      <CalendarIcon className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 mb-4">
                        {bookingRequestFilter !== 'all' 
                          ? `No booking requests found for "${bookingRequestFilter === 'new' ? 'new requests' : bookingRequestFilter === 'this_week' ? 'this week' : bookingRequestFilter === 'urgent' ? 'urgent' : 'all listings'}" filter.` 
                          : 'No booking requests found.'}
                      </p>
                      <Button onClick={() => {
                        setEditingBooking(null);
                        setShowBookingDialog(true);
                      }}>
                        <Plus className="h-4 w-4 mr-2" /> Create New Booking
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Site Management */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">Site management</h2>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant={siteManagementFilter === 'all' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'all' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('all')}
                    >
                      All
                    </Button>
                    <Button 
                      variant={siteManagementFilter === 'regular' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'regular' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('regular')}
                    >
                      Regular
                    </Button>
                    <Button 
                      variant={siteManagementFilter === 'cleaning' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'cleaning' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('cleaning')}
                    >
                      Cleaning <Badge className="ml-1 bg-teal-500 rounded-full">
                        {tasks.filter(t => t.task_type === 'cleaning').length}
                      </Badge>
                    </Button>
                    <Button 
                      variant={siteManagementFilter === 'checkup' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'checkup' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('checkup')}
                    >
                      Check-up <Badge className="ml-1 bg-blue-500 rounded-full">
                        {tasks.filter(t => t.task_type === 'checkup' || t.task_type === 'checkin').length}
                      </Badge>
                    </Button>
                    <Button 
                      variant={siteManagementFilter === 'bookings' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'bookings' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('bookings')}
                    >
                      Bookings <Badge className="ml-1 bg-purple-500 rounded-full">
                        {tasks.filter(t => t.task_type === 'booking').length}
                      </Badge>
                    </Button>
                    <Button 
                      variant={siteManagementFilter === 'status' ? "outline" : "ghost"} 
                      size="sm" 
                      className={siteManagementFilter === 'status' ? "text-xs bg-teal-50 text-teal-700 border-0 rounded-full" : "text-xs text-gray-600 rounded-full"}
                      onClick={() => setSiteManagementFilter('status')}
                    >
                      Status <Badge className="ml-1 bg-yellow-500 rounded-full">
                        {tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length}
                      </Badge>
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <Filter className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {loadingTasks ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4].map((i) => (
                      <Card key={i} className="border-0 bg-white rounded-2xl animate-pulse">
                        <CardContent className="p-5">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 bg-gray-200 rounded-2xl"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : filteredTasks.length > 0 ? (
                  <div className="space-y-4">
                    {filteredTasks.map((task) => {
                      const IconComponent = getTaskIcon(task.task_type);
                      const taskTime = formatTaskTime(task);
                      const isNew = task.status === 'pending' && new Date(task.created_at || '').getTime() > Date.now() - 24 * 60 * 60 * 1000;
                      
                      return (
                        <Card 
                          key={task.id} 
                          className="border-0 bg-white transition-shadow rounded-2xl cursor-pointer"
                          onClick={() => {
                            setEditingTask(task);
                            setShowTaskDialog(true);
                          }}
                        >
                          <CardContent className="p-5">
                            <div className="flex items-start gap-4">
                              <div className="flex-shrink-0">
                                <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center border-0">
                                  <IconComponent className="h-6 w-6 text-gray-700" />
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between mb-1.5">
                                  <h3 className="font-semibold text-gray-900 text-base">{task.title}</h3>
                                  {isNew && (
                                    <Badge className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                                      New
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-gray-600 mb-1 font-medium">
                                  {task.subtitle || task.property?.property_name || 'General Task'}
                                </p>
                                {task.details && (
                                  <p className="text-sm text-gray-500 mb-2">{task.details}</p>
                                )}
                                {taskTime && (
                                  <p className="text-sm text-gray-500 mb-3.5">{taskTime}</p>
                                )}
                                <div className="flex items-center gap-2">
                                  {task.status === 'assigned' || task.assigned_to ? (
                                    <div className="flex items-center gap-2">
                                      <div className="flex items-center gap-1.5 text-sm text-gray-600 bg-gray-50 px-3 py-1.5 rounded-full">
                                        <UserCircle className="h-4 w-4 text-gray-500" />
                                        <span>Assigned to: <span className="font-medium">{task.assigned_to || 'Unassigned'}</span></span>
                                      </div>
                                    </div>
                                  ) : (
                                    <>
                                      <Button 
                                        size="sm" 
                                        variant="outline" 
                                        className="text-xs px-3 rounded-full border-0"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEditingTask(task);
                                          setShowTaskDialog(true);
                                        }}
                                      >
                                        Edit
                                      </Button>
                                      {task.priority === 'urgent' && (
                                        <Badge className="bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">
                                          Urgent
                                        </Badge>
                                      )}
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <Card className="border-0 bg-white rounded-2xl">
                    <CardContent className="p-8 text-center">
                      <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 mb-4">No tasks found.</p>
                      <Button onClick={() => {
                        setEditingTask(null);
                        setShowTaskDialog(true);
                      }}>
                        <Plus className="h-4 w-4 mr-2" /> Create New Task
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>

      {/* Property Modal - Full Screen */}
      <PropertyModal
        isOpen={showPropertyDialog}
        onClose={() => {
          setShowPropertyDialog(false);
          setEditingProperty(null);
        }}
        onSuccess={() => {
          handlePropertyDialogSuccess();
          setEditingProperty(null);
        }}
        property={editingProperty}
      />
      <BookingModal
        isOpen={showBookingDialog}
        onClose={() => {
          setShowBookingDialog(false);
          setEditingBooking(null);
        }}
        onSuccess={() => {
          // Refresh bookings data
          const fetchBookings = async () => {
            if (!profile?.brand_id) return;

            try {
              const { data, error } = await (supabase as any)
                .from('property_bookings')
                .select(`
                  *,
                  property:properties(*)
                `)
                .eq('brand_id', profile.brand_id)
                .order('check_in_date', { ascending: false });

              if (!error && data) {
                const bookingsWithProperty: BookingWithProperty[] = (data || []).map((booking: any) => ({
                  ...booking,
                  property: booking.property || null
                }));
                setBookings(bookingsWithProperty);
              }
            } catch (error) {
              console.error('Error refreshing bookings:', error);
            }
          };

          fetchBookings();
          setShowBookingDialog(false);
          setEditingBooking(null);
        }}
        booking={editingBooking}
      />
      <CheckInModal
        isOpen={showCheckInModal}
        onClose={() => {
          setShowCheckInModal(false);
        }}
        onSuccess={() => {
          // Refresh bookings and tasks data
          const fetchBookings = async () => {
            if (!profile?.brand_id) {
              setBookings([]);
              return;
            }

            try {
              const { data, error } = await (supabase as any)
                .from('property_bookings')
                .select(`
                  *,
                  property:properties(*)
                `)
                .eq('brand_id', profile.brand_id)
                .order('check_in_date', { ascending: false });

              if (error) {
                console.error('Error fetching bookings:', error);
                setBookings([]);
                return;
              }

              const bookingsWithProperty: BookingWithProperty[] = (data || []).map((booking: any) => ({
                ...booking,
                property: booking.property || null
              }));

              setBookings(bookingsWithProperty);
            } catch (error) {
              console.error('Unexpected error fetching bookings:', error);
              setBookings([]);
            }
          };

          const fetchTasks = async () => {
            if (!profile?.brand_id) return;

            try {
              const { data, error } = await (supabase as any)
                .from('taskforproperty')
                .select(`
                  *,
                  property:properties(*)
                `)
                .eq('brand_id', profile.brand_id)
                .order('created_at', { ascending: false });

              if (!error && data) {
                const tasksWithProperty: TaskWithProperty[] = (data || []).map((task: any) => ({
                  ...task,
                  property: task.property || null
                }));
                setTasks(tasksWithProperty);
              }
            } catch (error) {
              console.error('Error refreshing tasks:', error);
            }
          };

          fetchBookings();
          fetchTasks();
          setShowCheckInModal(false);
        }}
      />
    </>
  );
};

export default ManagePropertyClient;
