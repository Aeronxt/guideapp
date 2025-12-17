'use client'

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Settings, 
  Download, 
  Calendar, 
  MoreHorizontal, 
  ArrowUpRight, 
  ChevronDown, 
  Users, 
  Filter, 
  ArrowRight,
  Bell,
  Menu,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
  Clock,
  MapPin,
  MessageSquare,
  DollarSign,
  Moon,
  Flag,
  Search,
  Plus,
  CheckCircle,
  AlertCircle,
  List,
  Grid,
  Star,
  Home,
  Zap,
  Droplets,
  Wifi,
  Wrench,
  TrendingUp,
  TrendingDown,
  Edit,
  Sparkles,
  CalendarClock,
  KeyRound,
  Refrigerator,
  UserCircle,
  ClipboardList,
  Share2,
  Trash2,
  Copy,
  Link as LinkIcon
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import PropertyModal from '@/app/manageproperty/addnewmodalfullscreen';
import BookingModal from '@/app/manageproperty/bookingmodal';
import { CheckInModal } from '@/app/manageproperty/CheckInModal';
import { AdminLayout } from '@/app/components/layout/AdminLayout';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { useIsMobile } from '@/hooks/use-mobile';
import { Card, CardContent, CardHeader, CardTitle } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { CURRENCY_OPTIONS, CURRENCY_SYMBOLS } from '@/contexts/CurrencyContext';
import { CreatePropertyBookingLinkModal } from '@/app/components/property-booking-links/CreatePropertyBookingLinkModal';

// --- Helper Functions for Date Logic ---
const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

const formatDate = (date: Date | string | null) => {
  if (!date) return '';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(dateObj);
};

const isSameDay = (d1: Date | null, d2: Date | null) => {
  if (!d1 || !d2) return false;
  return d1.getDate() === d2.getDate() && 
         d1.getMonth() === d2.getMonth() && 
         d1.getFullYear() === d2.getFullYear();
};

const isDateInRange = (date: Date, start: Date | null, end: Date | null) => {
  if (!start || !end || !date) return false;
  return date > start && date < end;
};


const Dashboard = () => {
  const { profile, brand } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  
  // --- State for Calendar ---
  const [showCalendar, setShowCalendar] = useState(false);
  const [dateRange, setDateRange] = useState<{ start: Date | null; end: Date | null }>(() => {
    const today = new Date();
    const plus30 = new Date();
    plus30.setDate(today.getDate() + 30);
    return { start: today, end: plus30 };
  });

  // Calendar View State
  const [viewDate, setViewDate] = useState(() => new Date()); // Start in current month

  // --- State for Financials ---
  const [expandFinancials, setExpandFinancials] = useState(false); // Default closed

  // --- State for Modals ---
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [taskSaving, setTaskSaving] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPropertyId, setTaskPropertyId] = useState('');
  const [taskType, setTaskType] = useState<'cleaning' | 'booking' | 'maintenance' | 'checkin' | 'checkup' | 'repair' | 'inspection' | 'other'>('other');
  const [taskPriority, setTaskPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [taskStatus, setTaskStatus] = useState<'pending' | 'assigned' | 'in_progress' | 'completed' | 'cancelled'>('pending');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskDueTime, setTaskDueTime] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDetails, setTaskDetails] = useState('');
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [showPropertyDialog, setShowPropertyDialog] = useState(false);
  const [editingBooking, setEditingBooking] = useState<any>(null);
  const [editingProperty, setEditingProperty] = useState<any>(null);
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showPropertyBookingLinkModal, setShowPropertyBookingLinkModal] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);

  // --- State for Today's Bookings Filter ---
  const [bookingFilter, setBookingFilter] = useState('All');
  const [showBookingFilterDropdown, setShowBookingFilterDropdown] = useState(false);

  // --- State for Financial Filters ---
  const [financialPropertyFilter, setFinancialPropertyFilter] = useState<string>('All');
  const [showFinancialPropertyDropdown, setShowFinancialPropertyDropdown] = useState(false);

  // --- State for Site Management Filter ---
  const [siteManagementFilter, setSiteManagementFilter] = useState<'all' | 'regular' | 'cleaning' | 'checkup' | 'bookings' | 'status'>('all');

  // --- Loading States ---
  const [loadingProperties, setLoadingProperties] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // --- Real Data: Properties ---
  const [properties, setProperties] = useState<any[]>([]);

  // --- Real Data: Today's Bookings ---
  const [todaysBookingsData, setTodaysBookingsData] = useState<any[]>([]);

  // --- Real Data: Booking Requests ---
  const [requests, setRequests] = useState<any[]>([]);

  // --- Real Data: Detailed Tasks ---
  const [tasks, setTasks] = useState<any[]>([]);

  // --- Real Data: Booking Links ---
  const [bookingLinks, setBookingLinks] = useState<any[]>([]);
  const [loadingBookingLinks, setLoadingBookingLinks] = useState(false);
  const [editingLink, setEditingLink] = useState<any | null>(null);

  // --- Real Data: Financial Metrics ---
  const [financialMetrics, setFinancialMetrics] = useState({
    revenue: 0,
    totalBookings: 0,
    hostPayout: 0,
    totalNights: 0,
    occupancy: 0,
    // Previous period for trend calculation
    previousRevenue: 0,
    previousTotalBookings: 0,
    previousHostPayout: 0,
    previousTotalNights: 0,
    previousOccupancy: 0
  });
  const [expensesSummary, setExpensesSummary] = useState({
    total: 0,
    electric: 0,
    gas: 0,
    internet: 0,
    upkeep: 0,
    damages: 0,
    other: 0,
    serviceCharges: 0
  });
  const [expenseSaving, setExpenseSaving] = useState(false);
  const [expensePropertyId, setExpensePropertyId] = useState<string>('');
  const [expenseType, setExpenseType] = useState<'electric' | 'gas' | 'internet' | 'upkeep' | 'damage' | 'repair' | 'service_charge' | 'other'>('upkeep');
  const [expenseAmount, setExpenseAmount] = useState<string>('0');
  const [expenseCurrency, setExpenseCurrency] = useState<string>(brand?.default_currency || '');
  const [expenseDate, setExpenseDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [expenseCategory, setExpenseCategory] = useState<string>('');
  const [expenseDescription, setExpenseDescription] = useState<string>('');

  // --- Fetch Properties from Supabase ---
  const fetchProperties = async () => {
    if (!profile?.brand_id && !profile?.id) return;
    
    try {
      setLoadingProperties(true);
      let query = (supabase
        .from('properties' as any)
        .select('*')
        .order('property_name', { ascending: true })) as any;

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      if (financialPropertyFilter !== 'All') {
        query = query.eq('property_id', financialPropertyFilter);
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

      // Transform data for display
      const transformedProperties = (data || []).map((prop: any) => ({
        id: prop.id,
        name: prop.property_name || 'Unnamed Property',
        address: prop.full_address_display || `${prop.city || ''} ${prop.state || ''}`.trim() || 'Address not set',
        image: prop.primary_image || (Array.isArray(prop.images) && prop.images.length > 0 ? prop.images[0] : null) || "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80",
        status: getPropertyStatus(prop),
        income: calculatePropertyIncome(prop),
        rating: prop.average_rating || 0,
        property: prop // Store full property object
      }));

      setProperties(transformedProperties);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive'
      });
    } finally {
      setLoadingProperties(false);
    }
  };

  // Helper function to determine property status
  const getPropertyStatus = (property: any) => {
    // This would check active bookings to determine if occupied
    // For now, return a default status
    return "Vacant";
  };

  // Helper function to calculate property income
  const calculatePropertyIncome = (property: any) => {
    // This would calculate from bookings
    // For now, return formatted currency
    return `£0`;
  };

  // --- Fetch Expenses Summary from Supabase ---
  const fetchExpensesSummary = async () => {
    if (!profile?.brand_id && !profile?.id) return;

    try {
      let query = (supabase
        .from('property_expenses' as any)
        .select('expense_type, amount, brand_id, property_id')) as any;

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Error fetching expenses:', error);
        return;
      }

      const summary = (data || []).reduce((acc: any, exp: any) => {
        const amount = Number(exp.amount) || 0;
        acc.total += amount;
        switch (exp.expense_type) {
          case 'electric':
            acc.electric += amount; break;
          case 'gas':
            acc.gas += amount; break;
          case 'internet':
            acc.internet += amount; break;
          case 'upkeep':
          case 'maintenance':
            acc.upkeep += amount; break;
          case 'damage':
          case 'damages':
            acc.damages += amount; break;
          case 'service_charge':
            acc.serviceCharges += amount; break;
          default:
            acc.other += amount; break;
        }
        return acc;
      }, { total: 0, electric: 0, gas: 0, internet: 0, upkeep: 0, damages: 0, other: 0, serviceCharges: 0 });

      setExpensesSummary(summary);
    } catch (error) {
      console.error('Unexpected error fetching expenses:', error);
    }
  };

  // --- Fetch Booking Links from Supabase ---
  const fetchBookingLinks = async () => {
    if (!profile?.brand_id) return;

    try {
      setLoadingBookingLinks(true);
      const { data, error } = await supabase
        .from('propertybookinglink' as any)
        .select(`
          *,
          properties:property_id (
            property_name,
            primary_image,
            city,
            country
          )
        `)
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setBookingLinks(data || []);
    } catch (error: any) {
      console.error('Error fetching booking links:', error);
      toast({
        title: 'Error',
        description: 'Failed to load booking links',
        variant: 'destructive'
      });
    } finally {
      setLoadingBookingLinks(false);
    }
  };

  // --- Fetch Today's Bookings from Supabase ---
  const fetchTodaysBookings = async () => {
    if (!profile?.brand_id && !profile?.id) return;
    
    try {
      setLoadingBookings(true);
      
      const startDate = dateRange.start ? new Date(dateRange.start) : new Date();
      const endDate = dateRange.end ? new Date(dateRange.end) : startDate;
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);

      const startStr = startDate.toISOString().split('T')[0];
      const endStr = endDate.toISOString().split('T')[0];

      let query = (supabase
        .from('property_bookings' as any)
        .select(`
          *,
          properties:property_id (
            property_name,
            primary_image,
            images,
            full_address_display,
            city
          )
        `)
        .lte('check_in_date', endStr)
        .gte('check_out_date', startStr)
        .order('check_in_date', { ascending: true })) as any;

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching bookings:', error);
        return;
      }

      // Transform bookings for display
      const transformedBookings = (data || []).map((booking: any) => {
        const property = booking.properties || {};
        const checkInDate = new Date(booking.check_in_date);
        const checkOutDate = new Date(booking.check_out_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        let type = 'Stay';
        let status = booking.status || 'Pending';
        let statusColor = 'text-gray-600 bg-gray-50';
        
        if (checkInDate.toDateString() === today.toDateString()) {
          type = 'Check-in';
        } else if (checkOutDate.toDateString() === today.toDateString()) {
          type = 'Check-out';
        }

        // Set status colors
        if (status === 'confirmed' || status === 'checked_in') {
          statusColor = 'text-emerald-600 bg-emerald-50';
        } else if (status === 'pending' || status === 'requested') {
          statusColor = 'text-amber-600 bg-amber-50';
        } else if (status === 'checked_out' || status === 'completed') {
          statusColor = 'text-blue-600 bg-blue-50';
        }

        const propertyImage = property.primary_image || 
          (Array.isArray(property.images) && property.images.length > 0 ? property.images[0] : null) ||
          "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=150&q=80";

        // Calculate nights staying
        const nights = Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24));
        
        // Get amount paid
        const amountPaid = parseFloat(booking.ratepaid || '0');
        const currency = booking.currency || 'USD';
        const currencySymbol = CURRENCY_SYMBOLS[currency] || '$';
        
        // Determine display status (prioritize check_in_status, then payment_status, then status)
        let displayStatus = booking.check_in_status || booking.payment_status || booking.status || 'pending';
        displayStatus = displayStatus.charAt(0).toUpperCase() + displayStatus.slice(1).replace('_', ' ');
        
        // Set status color based on check_in_status or payment_status
        let displayStatusColor = statusColor;
        if (booking.check_in_status === 'checked_in') {
          displayStatusColor = 'text-emerald-600 bg-emerald-50';
        } else if (booking.check_in_status === 'pending') {
          displayStatusColor = 'text-amber-600 bg-amber-50';
        } else if (booking.payment_status === 'paid') {
          displayStatusColor = 'text-green-600 bg-green-50';
        } else if (booking.payment_status === 'pending') {
          displayStatusColor = 'text-orange-600 bg-orange-50';
        }

        return {
          id: booking.id,
          guest: booking.guest_full_name || `${booking.guest_first_name || ''} ${booking.guest_last_name || ''}`.trim() || 'Guest',
          type: type,
          status: displayStatus,
          statusColor: displayStatusColor,
          property: property.property_name || 'Unknown Property',
          amountPaid: amountPaid,
          currency: currency,
          currencySymbol: currencySymbol,
          nights: nights,
          image: propertyImage,
          booking: booking // Store full booking object
        };
      });

      setTodaysBookingsData(transformedBookings);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoadingBookings(false);
    }
  };

  // --- Fetch Booking Requests from Supabase ---
  const fetchBookingRequests = async () => {
    if (!profile?.brand_id && !profile?.id) return;
    
    try {
      let query = (supabase
        .from('property_bookings' as any)
        .select(`
          *,
          properties:property_id (
            property_name,
            primary_image,
            images
          )
        `)
        .eq('status', 'requested')
        .order('created_at', { ascending: false })
        .limit(10)) as any;

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching booking requests:', error);
        return;
      }

      // Transform requests for display
      const transformedRequests = (data || []).map((booking: any) => {
        const property = booking.properties || {};
        const checkIn = new Date(booking.check_in_date);
        const checkOut = new Date(booking.check_out_date);
        const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
        
        const totalGuests = (booking.guests_adults || 0) + (booking.guests_children || 0) + (booking.guests_infants || 0);
        
        const totalAmount = (parseFloat(booking.subtotal_nightly) || 0) + 
                           (parseFloat(booking.cleaning_fee) || 0) + 
                           (parseFloat(booking.service_fee) || 0) + 
                           (parseFloat(booking.extra_guest_fee_total) || 0) + 
                           (parseFloat(booking.vat_paid) || 0);

        const bookingCurrency = booking.currency || 'GBP';
        const bookingCurrencySymbol = CURRENCY_SYMBOLS[bookingCurrency] || '£';

        const createdDate = new Date(booking.created_at);
        const now = new Date();
        const diffMinutes = Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60));
        let timeAgo = '';
        if (diffMinutes < 60) {
          timeAgo = `${diffMinutes} mins ago`;
        } else if (diffMinutes < 1440) {
          timeAgo = `${Math.floor(diffMinutes / 60)} hours ago`;
        } else {
          timeAgo = `${Math.floor(diffMinutes / 1440)} days ago`;
        }

        return {
          id: booking.id,
          name: booking.guest_full_name || `${booking.guest_first_name || ''} ${booking.guest_last_name || ''}`.trim() || 'Guest',
          nationality: getCountryFlag(booking.guest_country_code || 'GB'),
          countryCode: booking.guest_country_code || 'GB',
          avatar: `https://i.pravatar.cc/150?u=${booking.guest_email || booking.id}`,
          property: property.property_name || 'Unknown Property',
          dates: `${formatDate(checkIn)} - ${formatDate(checkOut)}`,
          nights: `${nights} ${nights === 1 ? 'Night' : 'Nights'}`,
          guests: `${totalGuests} ${totalGuests === 1 ? 'Guest' : 'Guests'}`,
          price: `${bookingCurrencySymbol}${totalAmount.toFixed(2)}`,
          time: timeAgo,
          message: booking.special_requests || booking.guest_notes || '',
          status: booking.status,
          booking: booking // Store full booking object
        };
      });

      setRequests(transformedRequests);
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  // Helper function to get country flag emoji
  const getCountryFlag = (countryCode: string) => {
    const flags: { [key: string]: string } = {
      'US': '🇺🇸', 'GB': '🇬🇧', 'CA': '🇨🇦', 'AU': '🇦🇺', 'FR': '🇫🇷',
      'DE': '🇩🇪', 'IT': '🇮🇹', 'ES': '🇪🇸', 'NL': '🇳🇱', 'BE': '🇧🇪'
    };
    return flags[countryCode] || '🌍';
  };

  // --- Fetch Tasks from Supabase ---
  const fetchTasks = async () => {
    if (!profile?.brand_id && !profile?.id) return;
    
    try {
      setLoadingTasks(true);
      let query = (supabase
        .from('taskforproperty' as any)
        .select(`
          *,
          properties:property_id (
            property_name
          )
        `)
        .order('due_date', { ascending: true })
        .limit(20)) as any;

      if (profile.id) {
        query = query.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching tasks:', error);
        return;
      }

      // Transform tasks for display
      const transformedTasks = (data || []).map((task: any) => {
        const property = task.properties || {};
        const dueDate = task.due_date ? new Date(task.due_date) : null;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let due = 'Not set';
        if (dueDate) {
          const diffDays = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays === 0) due = 'Today';
          else if (diffDays === 1) due = 'Tomorrow';
          else if (diffDays === -1) due = 'Yesterday';
          else if (diffDays < 0) due = 'Overdue';
          else due = dueDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
        }

        return {
          id: task.id,
          title: task.title,
          property: property.property_name || task.subtitle || 'All Properties',
          type: task.task_type || 'Other',
          priority: task.priority || 'normal',
          status: task.status || 'pending',
          due: due,
          assignee: task.assigned_to || 'Unassigned',
          avatar: `https://i.pravatar.cc/150?u=${task.assigned_to_user_id || task.id}`,
          task: task // Store full task object
        };
      });

      setTasks(transformedTasks);
    } catch (error) {
      console.error('Unexpected error:', error);
    } finally {
      setLoadingTasks(false);
    }
  };

  // --- Fetch Financial Metrics from Supabase ---
  const fetchFinancialMetrics = async () => {
    if (!profile?.brand_id && !profile?.id) return;
    
    try {
      const startDate = dateRange.start ? new Date(dateRange.start) : new Date();
      const endDate = dateRange.end ? new Date(dateRange.end) : new Date(startDate);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);

      // Previous period: same length immediately before startDate for trend
      const rangeDays = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const previousEnd = new Date(startDate);
      previousEnd.setDate(previousEnd.getDate() - 1);
      const previousStart = new Date(previousEnd);
      previousStart.setDate(previousStart.getDate() - (rangeDays - 1));

      const startStr = startDate.toISOString().split('T')[0];
      const endStr = endDate.toISOString().split('T')[0];
      const prevStartStr = previousStart.toISOString().split('T')[0];
      const prevEndStr = previousEnd.toISOString().split('T')[0];
      const selectedPropertyId = financialPropertyFilter !== 'All' ? financialPropertyFilter : null;
      const propertyCount = selectedPropertyId ? 1 : Math.max(properties.length, 1);

      // Current period query
      let currentQuery = (supabase
        .from('property_bookings' as any)
        .select('*')
        .gte('check_in_date', startStr)
        .lte('check_in_date', endStr)
        .in('status', ['confirmed', 'checked_in', 'checked_out', 'completed'])) as any;

      // Previous period query
      let previousQuery = (supabase
        .from('property_bookings' as any)
        .select('*')
        .gte('check_in_date', prevStartStr)
        .lte('check_in_date', prevEndStr)
        .in('status', ['confirmed', 'checked_in', 'checked_out', 'completed'])) as any;

      if (selectedPropertyId) {
        currentQuery = currentQuery.eq('property_id', selectedPropertyId);
        previousQuery = previousQuery.eq('property_id', selectedPropertyId);
      }

      if (profile.id) {
        currentQuery = currentQuery.eq('user_id', profile.id);
        previousQuery = previousQuery.eq('user_id', profile.id);
      } else if (profile.brand_id) {
        currentQuery = currentQuery.eq('brand_id', profile.brand_id);
        previousQuery = previousQuery.eq('brand_id', profile.brand_id);
      }

      const [currentResult, previousResult] = await Promise.all([
        currentQuery,
        previousQuery
      ]);

      if (currentResult.error) {
        console.error('Error fetching current financial metrics:', currentResult.error);
        return;
      }

      if (previousResult.error) {
        console.error('Error fetching previous financial metrics:', previousResult.error);
      }

      // Calculate current period metrics
      const currentBookings = currentResult.data || [];
      const currentRevenue = currentBookings.reduce((sum: number, b: any) => {
        return sum + (parseFloat(b.subtotal_nightly) || 0) + 
               (parseFloat(b.cleaning_fee) || 0) + 
               (parseFloat(b.service_fee) || 0) + 
               (parseFloat(b.extra_guest_fee_total) || 0) + 
               (parseFloat(b.vat_paid) || 0);
      }, 0);

      const currentTotalNights = currentBookings.reduce((sum: number, b: any) => sum + (b.nights || 0), 0);
      const currentHostPayout = currentRevenue * 0.9;
      const currentOccupancy = currentBookings.length > 0 ? Math.min(100, (currentBookings.length / propertyCount) * 100) : 0;

      // Calculate previous period metrics
      const previousBookings = previousResult.data || [];
      const previousRevenue = previousBookings.reduce((sum: number, b: any) => {
        return sum + (parseFloat(b.subtotal_nightly) || 0) + 
               (parseFloat(b.cleaning_fee) || 0) + 
               (parseFloat(b.service_fee) || 0) + 
               (parseFloat(b.extra_guest_fee_total) || 0) + 
               (parseFloat(b.vat_paid) || 0);
      }, 0);

      const previousTotalNights = previousBookings.reduce((sum: number, b: any) => sum + (b.nights || 0), 0);
      const previousHostPayout = previousRevenue * 0.9;
      const previousOccupancy = previousBookings.length > 0 ? Math.min(100, (previousBookings.length / propertyCount) * 100) : 0;

      setFinancialMetrics({
        revenue: currentRevenue,
        totalBookings: currentBookings.length,
        hostPayout: currentHostPayout,
        totalNights: currentTotalNights,
        occupancy: currentOccupancy,
        previousRevenue,
        previousTotalBookings: previousBookings.length,
        previousHostPayout,
        previousTotalNights,
        previousOccupancy
      });
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  // --- Load data on mount and when profile changes ---
  useEffect(() => {
    if (profile?.brand_id || profile?.id) {
      fetchProperties();
      fetchTodaysBookings();
      fetchBookingRequests();
      fetchTasks();
      fetchExpensesSummary();
      fetchBookingLinks();
    }
  }, [profile?.brand_id, profile?.id]);

  // --- Refresh data when date range changes ---
  useEffect(() => {
    if (profile?.brand_id || profile?.id) {
      fetchTodaysBookings();
      fetchBookingRequests();
      if (properties.length > 0) {
        fetchFinancialMetrics();
      }
    }
  }, [dateRange.start, dateRange.end, profile?.brand_id, profile?.id, properties.length, financialPropertyFilter]);

  // --- Refresh financial metrics when bookings or properties change ---
  useEffect(() => {
    if (properties.length > 0) {
      fetchFinancialMetrics();
    }
  }, [properties.length, profile?.brand_id, profile?.id, financialPropertyFilter]);

  // --- Refresh expenses when financial property filter changes ---
  useEffect(() => {
    if (profile?.brand_id || profile?.id) {
      fetchExpensesSummary();
    }
  }, [financialPropertyFilter, profile?.brand_id, profile?.id]);

  // Update expense currency from brand's default_currency when brand loads or modal opens
  useEffect(() => {
    if (showExpenseModal && brand?.default_currency) {
      setExpenseCurrency(brand.default_currency);
    }
  }, [showExpenseModal, brand?.default_currency]);

  // --- Computed values ---
  const uniqueBookingProperties = ['All', ...new Set(todaysBookingsData.map(b => b.property))];

  const financialPropertyOptions = useMemo(() => {
    const propertyOptions = properties
      .filter((p) => p?.id)
      .map((p) => ({
        id: String(p.id),
        name: p.name || 'Unnamed Property'
      }));
    return [{ id: 'All', name: 'All properties' }, ...propertyOptions];
  }, [properties]);

  const selectedFinancialPropertyLabel = useMemo(() => {
    const match = financialPropertyOptions.find((opt) => opt.id === financialPropertyFilter);
    return match?.name || 'All properties';
  }, [financialPropertyFilter, financialPropertyOptions]);

  const filteredTodaysBookings = bookingFilter === 'All' 
    ? todaysBookingsData 
    : todaysBookingsData.filter(b => b.property === bookingFilter);

  // Helper function to calculate trend percentage
  const calculateTrend = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  // --- Full-screen calendar helpers ---
  const monthDays = useMemo(() => {
    const daysInMonth = getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const firstDay = getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    const days: Array<Date | null> = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      days.push(new Date(viewDate.getFullYear(), viewDate.getMonth(), d));
    }
    return days;
  }, [viewDate]);

  const bookingsForCalendar = useMemo(() => {
    // Build a broader list using raw bookings (not just the current filtered list)
    // to ensure the calendar sees all date-overlapping stays
    return todaysBookingsData.map((b: any) => {
      const bookingData = b.booking || b;
      return {
        ...b,
        checkIn: bookingData.check_in_date ? new Date(bookingData.check_in_date) : null,
        checkOut: bookingData.check_out_date ? new Date(bookingData.check_out_date) : null,
      };
    });
  }, [todaysBookingsData]);

  const isDateBooked = (date: Date) => {
    return bookingsForCalendar.some((b) => {
      if (!b.checkIn || !b.checkOut) return false;
      return date >= b.checkIn && date <= b.checkOut;
    });
  };

  const getDateBookings = (date: Date) => {
    return bookingsForCalendar.filter((b) => {
      if (!b.checkIn || !b.checkOut) return false;
      return date >= b.checkIn && date <= b.checkOut;
    });
  };

  const getDateRevenue = (date: Date) => {
    const bookings = getDateBookings(date);
    const msPerDay = 1000 * 60 * 60 * 24;
    return bookings.reduce((sum, b: any) => {
      const bookingData = b.booking || b;
      if (!b.checkIn || !b.checkOut) return sum;
      const nights = Math.max(1, Math.round((b.checkOut.getTime() - b.checkIn.getTime()) / msPerDay));
      const totalAmount = Number(bookingData.ratepaid) || Number(bookingData.subtotal_nightly) || 0;
      const nightly = totalAmount / nights;
      return sum + nightly;
    }, 0);
  };

  const formatCurrencyValue = (amount: number, currency: string = 'GBP') => {
    try {
      return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(amount);
    } catch {
      return `${currency} ${amount.toFixed(2)}`;
    }
  };

  // Get task icon based on task type
  const getTaskIcon = (taskType: string) => {
    const iconMap: Record<string, any> = {
      cleaning: Sparkles,
      booking: CalendarClock,
      maintenance: Wrench,
      checkin: KeyRound,
      checkup: KeyRound,
      repair: Refrigerator,
      inspection: AlertCircle,
      other: CheckCircle
    };
    return iconMap[taskType] || CheckCircle;
  };

  // Format task time for display
  const formatTaskTime = (task: any) => {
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
        timeStr += `, ${time}`;
      }
      
      return timeStr;
    }
    return null;
  };

  // Filter tasks based on site management filter
  const filteredTasks = useMemo(() => {
    let filtered = tasks;

    switch (siteManagementFilter) {
      case 'regular':
        // Regular tasks (not cleaning, check-up, or booking related)
        filtered = filtered.filter(task => 
          task.type !== 'cleaning' && 
          task.type !== 'checkup' && 
          task.type !== 'checkin' &&
          task.type !== 'booking'
        );
        break;
      case 'cleaning':
        filtered = filtered.filter(task => task.type === 'cleaning');
        break;
      case 'checkup':
        filtered = filtered.filter(task => task.type === 'checkup' || task.type === 'checkin');
        break;
      case 'bookings':
        filtered = filtered.filter(task => task.type === 'booking');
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
  }, [tasks, siteManagementFilter]);

  // --- Task stats (real data) ---
  const taskStats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter((t) => {
      const s = (t.status || '').toLowerCase();
      return s === 'pending' || s === 'assigned';
    }).length;
    const inProgress = tasks.filter((t) => (t.status || '').toLowerCase() === 'in_progress').length;
    const completed = tasks.filter((t) => (t.status || '').toLowerCase() === 'completed').length;
    return { total, pending, inProgress, completed };
  }, [tasks]);

  // --- Update detailed metrics with real data and trends ---
  const detailedMetrics = useMemo(() => {
    const revenueTrend = calculateTrend(financialMetrics.revenue, financialMetrics.previousRevenue);
    const bookingsTrend = calculateTrend(financialMetrics.totalBookings, financialMetrics.previousTotalBookings);
    const payoutTrend = calculateTrend(financialMetrics.hostPayout, financialMetrics.previousHostPayout);
    const nightsTrend = calculateTrend(financialMetrics.totalNights, financialMetrics.previousTotalNights);
    const occupancyTrend = calculateTrend(financialMetrics.occupancy, financialMetrics.previousOccupancy);

    return [
      { 
        label: "Revenue", 
        value: formatCurrencyValue(financialMetrics.revenue), 
        icon: DollarSign, 
        color: "text-emerald-600 bg-emerald-50",
        trend: revenueTrend
      },
      { 
        label: "Total Bookings", 
        value: financialMetrics.totalBookings.toString(), 
        icon: Users, 
        color: "text-blue-600 bg-blue-50",
        trend: bookingsTrend
      },
      { 
        label: "Host Payout", 
        value: formatCurrencyValue(financialMetrics.hostPayout), 
        icon: CheckCircle, 
        color: "text-indigo-600 bg-indigo-50",
        trend: payoutTrend
      },
      { 
        label: "Total Nights", 
        value: financialMetrics.totalNights.toString(), 
        icon: Moon, 
        color: "text-purple-600 bg-purple-50",
        trend: nightsTrend
      },
      { 
        label: "Occupancy", 
        value: `${financialMetrics.occupancy.toFixed(0)}%`, 
        icon: Home, 
        color: "text-pink-600 bg-pink-50",
        trend: occupancyTrend
      },
      { 
        label: "Electric Bill", 
        value: formatCurrencyValue(expensesSummary.electric), 
        icon: Zap, 
        color: "text-amber-500 bg-amber-50",
        trend: 0
      },
      { 
        label: "Gas Bill", 
        value: formatCurrencyValue(expensesSummary.gas), 
        icon: Droplets, 
        color: "text-cyan-500 bg-cyan-50",
        trend: 0
      },
      { 
        label: "Internet Bill", 
        value: formatCurrencyValue(expensesSummary.internet), 
        icon: Wifi, 
        color: "text-sky-500 bg-sky-50",
        trend: 0
      },
      { 
        label: "Upkeep", 
        value: formatCurrencyValue(expensesSummary.upkeep), 
        icon: Wrench, 
        color: "text-gray-600 bg-gray-100",
        trend: 0
      },
    ];
  }, [financialMetrics, expensesSummary]);

  const primaryFinancialMetrics = useMemo(() => detailedMetrics.slice(0, 5), [detailedMetrics]);
  const expenseFinancialMetrics = useMemo(() => detailedMetrics.slice(5), [detailedMetrics]);


  // --- Refresh data function ---
  const refreshData = () => {
    fetchProperties();
    fetchTodaysBookings();
    fetchBookingRequests();
    fetchTasks();
    fetchExpensesSummary();
    fetchFinancialMetrics();
  };

  // --- Booking request status updates (mirror /manageproperty) ---
  const updateBookingRequestStatus = async (
    bookingId: string | number | null | undefined,
    status: 'confirmed' | 'cancelled'
  ) => {
    if (!bookingId) return;
    try {
      const { error } = await (supabase as any)
        .from('property_bookings')
        .update({ status })
        .eq('id', bookingId);

      if (error) {
        toast({
          title: 'Error',
          description: `Failed to ${status === 'confirmed' ? 'accept' : 'decline'} booking`,
          variant: 'destructive'
        });
        return;
      }

      toast({
        title: 'Success',
        description: status === 'confirmed' ? 'Booking confirmed successfully' : 'Booking declined'
      });

      refreshData();
    } catch (error) {
      console.error(`Error updating booking (${status}):`, error);
      toast({
        title: 'Error',
        description: 'An unexpected error occurred',
        variant: 'destructive'
      });
    }
  };

  // --- Modal handlers ---
  const handleCreateBooking = () => {
    setEditingBooking(null);
    setShowBookingDialog(true);
  };

  const handleAddProperty = () => {
    setEditingProperty(null);
    setShowPropertyDialog(true);
  };

  const resetTaskForm = () => {
    setTaskTitle('');
    setTaskPropertyId('');
    setTaskType('other');
    setTaskPriority('normal');
    setTaskStatus('pending');
    setTaskDueDate('');
    setTaskDueTime('');
    setTaskAssignee('');
    setTaskDetails('');
  };

  const openTaskForm = (task?: any) => {
    if (task) {
      const t = task.task || task;
      setEditingTask(t);
      setTaskTitle(t.title || '');
      setTaskPropertyId(t.property_id || '');
      setTaskType((t.task_type || 'other') as any);
      setTaskPriority((t.priority || 'normal') as any);
      setTaskStatus((t.status || 'pending') as any);
      setTaskDueDate(t.due_date ? t.due_date.split('T')[0] : '');
      setTaskDueTime(t.due_time || '');
      setTaskAssignee(t.assigned_to || '');
      setTaskDetails(t.details || t.subtitle || '');
    } else {
      setEditingTask(null);
      resetTaskForm();
    }
    setShowTaskForm(true);
  };

  const saveTask = async () => {
    if (!profile?.brand_id && !profile?.id) {
      toast({
        title: 'Missing Profile',
        description: 'You must be signed in to create tasks.',
        variant: 'destructive'
      });
      return;
    }

    if (!taskTitle.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Task title is required.',
        variant: 'destructive'
      });
      return;
    }

    setTaskSaving(true);
    try {
      const payload: any = {
        title: taskTitle.trim(),
        property_id: taskPropertyId || null,
        task_type: taskType,
        priority: taskPriority,
        status: taskStatus,
        due_date: taskDueDate || null,
        due_time: taskDueTime || null,
        assigned_to: taskAssignee || null,
        details: taskDetails || null,
        brand_id: profile.brand_id || null,
        user_id: profile.id || null,
      };

      if (editingTask?.id) {
        const { error } = await (supabase as any)
          .from('taskforproperty')
          .update(payload)
          .eq('id', editingTask.id);
        if (error) throw error;
        toast({ title: 'Task updated' });
      } else {
        const { error } = await (supabase as any)
          .from('taskforproperty')
          .insert([payload]);
        if (error) throw error;
        toast({ title: 'Task created' });
      }

      handleTaskSaved();
    } catch (error: any) {
      console.error('Error saving task:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to save task',
        variant: 'destructive'
      });
    } finally {
      setTaskSaving(false);
    }
  };

  const completeTask = async (task: any) => {
    const t = task.task || task;
    if (!t?.id) return;
    try {
      const { error } = await (supabase as any)
        .from('taskforproperty')
        .update({ status: 'completed' })
        .eq('id', t.id);
      if (error) throw error;
      toast({ title: 'Task completed' });
      refreshData();
    } catch (error: any) {
      console.error('Error completing task:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to complete task',
        variant: 'destructive'
      });
    }
  };

  const handleTaskSaved = () => {
    refreshData();
    setShowTaskForm(false);
    setEditingTask(null);
    resetTaskForm();
  };

  const handleBookingSuccess = () => {
    refreshData();
    setShowBookingDialog(false);
    setEditingBooking(null);
  };

  const handlePropertySuccess = () => {
    refreshData();
    setShowPropertyDialog(false);
    setEditingProperty(null);
  };

  const resetExpenseForm = () => {
    setExpensePropertyId('');
    setExpenseType('upkeep');
    setExpenseAmount('0');
    setExpenseCurrency(brand?.default_currency || '');
    const today = new Date();
    setExpenseDate(today.toISOString().split('T')[0]);
    setExpenseCategory('');
    setExpenseDescription('');
  };

  const saveExpense = async () => {
    if (!expensePropertyId) {
      toast({ title: 'Validation', description: 'Select a property', variant: 'destructive' });
      return;
    }
    const amountNumber = Number(expenseAmount);
    if (Number.isNaN(amountNumber) || amountNumber < 0) {
      toast({ title: 'Validation', description: 'Enter a valid amount', variant: 'destructive' });
      return;
    }
    try {
      setExpenseSaving(true);
      const payload = {
        brand_id: profile?.brand_id || null,
        user_id: profile?.id || null,
        property_id: expensePropertyId,
        expense_type: expenseType,
        category: expenseCategory || null,
        description: expenseDescription || null,
        amount: amountNumber,
        currency: expenseCurrency || '',
        expense_date: expenseDate,
        payment_status: 'paid'
      };
      const { error } = await (supabase as any)
        .from('property_expenses')
        .insert([payload]);
      if (error) throw error;

      toast({ title: 'Expense recorded' });
      resetExpenseForm();
      setShowExpenseModal(false);
      fetchExpensesSummary();
    } catch (error: any) {
      console.error('Error saving expense:', error);
      toast({
        title: 'Error',
        description: error?.message || 'Failed to save expense',
        variant: 'destructive'
      });
    } finally {
      setExpenseSaving(false);
    }
  };

  // --- Calendar Logic ---
  const handleDayClick = (day: number) => {
    const clickedDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    // Always set a single-day range for availability view
    setDateRange({ start: clickedDate, end: clickedDate });
  };

  const changeMonth = (offset: number) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1);
    setViewDate(newDate);
  };

  const renderCalendarDays = () => {
    const daysInMonth = getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const firstDay = getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="h-8 w-8"></div>);
    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
      const isStart = isSameDay(currentDate, dateRange.start);
      const isEnd = isSameDay(currentDate, dateRange.end);
      const isInRange = isDateInRange(currentDate, dateRange.start, dateRange.end);
      let bgClass = "hover:bg-gray-100 text-gray-700";
      let textClass = "";
      if (isStart || isEnd) {
        bgClass = "bg-[#FF5744] text-white shadow-md transform scale-105 z-10";
        textClass = "font-bold";
      } else if (isInRange) {
        bgClass = "bg-[#FF5744]/10 text-[#FF5744]";
      }
      if (isStart && dateRange.end) bgClass += " rounded-l-full";
      else if (isEnd && dateRange.start) bgClass += " rounded-r-full";
      else if (isStart || isEnd) bgClass += " rounded-full";
      else if (!isInRange) bgClass += " rounded-full";
      days.push(
        <button key={day} onClick={(e) => { e.stopPropagation(); handleDayClick(day); }} className={`h-8 w-full flex items-center justify-center text-xs transition-all duration-200 ${bgClass} ${textClass}`}>
          {day}
        </button>
      );
    }
    return days;
  };


  return (
    <>
      {isMobile && <MobileNav />}
      <AdminLayout>
        <div className="min-h-screen bg-[#F4F5F7] text-[#1A1A1A] font-sans p-4 md:p-8 relative" style={{ fontFamily: 'Aeonik Pro, sans-serif' }}>
      {/* Booking Modal - Full Screen */}
      <BookingModal
        isOpen={showBookingDialog}
        onClose={() => {
          setShowBookingDialog(false);
          setEditingBooking(null);
        }}
        onSuccess={handleBookingSuccess}
        booking={editingBooking}
      />

      {/* Property Modal - Full Screen */}
      <PropertyModal
        isOpen={showPropertyDialog}
        onClose={() => {
          setShowPropertyDialog(false);
          setEditingProperty(null);
        }}
        onSuccess={handlePropertySuccess}
        property={editingProperty}
      />

      <CreatePropertyBookingLinkModal
        isOpen={showPropertyBookingLinkModal}
        onClose={() => {
          setShowPropertyBookingLinkModal(false);
          setEditingLink(null);
        }}
        onSuccess={() => {
          setShowPropertyBookingLinkModal(false);
          setEditingLink(null);
          fetchBookingLinks();
        }}
      />

      {/* Check In Modal */}
      <CheckInModal
        isOpen={showCheckInModal}
        onClose={() => {
          setShowCheckInModal(false);
        }}
        onSuccess={() => {
          setShowCheckInModal(false);
          // Refresh bookings data
          fetchTodaysBookings();
        }}
      />

      {/* Task Form Modal */}
      {showTaskForm && (
        <div className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 md:p-8">
            <div className="flex items-start justify-between gap-3 mb-6">
              <div>
                <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">
                  Task Management
                </div>
                <h2 className="text-2xl font-bold text-gray-900">
                  {editingTask ? 'Edit Task' : 'Add New Task'}
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Set details, scheduling, and priority for site tasks.
                </p>
              </div>
              <button
                onClick={() => {
                  setShowTaskForm(false);
                  setEditingTask(null);
                  resetTaskForm();
                }}
                className="p-2 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="col-span-1 md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Task Title</label>
                <input
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                  placeholder="e.g. Deep clean after checkout"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Property</label>
                <select
                  value={taskPropertyId}
                  onChange={(e) => setTaskPropertyId(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                >
                  <option value="">All / General</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.property?.property_name || 'Property'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Task Type</label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value as any)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                >
                  {['cleaning','booking','maintenance','checkin','checkup','repair','inspection','other'].map((type) => (
                    <option key={type} value={type}>{type.charAt(0).toUpperCase() + type.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as any)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                >
                  {['low','normal','high','urgent'].map((p) => (
                    <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Status</label>
                <select
                  value={taskStatus}
                  onChange={(e) => setTaskStatus(e.target.value as any)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                >
                  {['pending','assigned','in_progress','completed','cancelled'].map((s) => (
                    <option key={s} value={s}>{s.replace('_',' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Due Date</label>
                <input
                  type="date"
                  value={taskDueDate}
                  onChange={(e) => setTaskDueDate(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Due Time</label>
                <input
                  type="time"
                  value={taskDueTime}
                  onChange={(e) => setTaskDueTime(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Assignee</label>
                <input
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none"
                  placeholder="Person responsible"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase mb-2 block">Details</label>
                <textarea
                  value={taskDetails}
                  onChange={(e) => setTaskDetails(e.target.value)}
                  className="w-full p-3 rounded-2xl border border-gray-300 focus:ring-2 focus:ring-black outline-none h-28 resize-none"
                  placeholder="Notes, instructions, or scope..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowTaskForm(false);
                  setEditingTask(null);
                  resetTaskForm();
                }}
                className="px-5 py-2.5 rounded-full border border-gray-300 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={saveTask}
                disabled={taskSaving}
                className="px-6 py-2.5 rounded-full bg-[#FF5744] text-white font-semibold hover:bg-[#ff4430] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {taskSaving ? 'Saving...' : editingTask ? 'Save Task' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Full Screen Calendar */}
      {showFullCalendar && (
        <div className="fixed inset-0 z-50 bg-[#F4F5F7] overflow-y-auto">
          <div className="max-w-6xl mx-auto p-6 md:p-10">
            <div className="flex justify-between items-center mb-6">
              <div>
                <div className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-1">Calendar</div>
                <h2 className="text-3xl font-bold text-gray-900">Availability</h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  className="p-2 rounded-full bg-white hover:bg-gray-100 text-gray-600"
                  onClick={() => setShowFullCalendar(false)}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="bg-white rounded-3xl shadow-sm p-4 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <button
                    className="p-2 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-600"
                    onClick={() => {
                      const newDate = new Date(viewDate);
                      newDate.setMonth(newDate.getMonth() - 1);
                      setViewDate(newDate);
                      const start = new Date(newDate.getFullYear(), newDate.getMonth(), 1);
                      const end = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
                      setDateRange({ start, end });
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <div className="text-lg font-semibold text-gray-900">
                    {new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(viewDate)}
                  </div>
                  <button
                    className="p-2 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-600"
                    onClick={() => {
                      const newDate = new Date(viewDate);
                      newDate.setMonth(newDate.getMonth() + 1);
                      setViewDate(newDate);
                      const start = new Date(newDate.getFullYear(), newDate.getMonth(), 1);
                      const end = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0);
                      setDateRange({ start, end });
                    }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
                <button
                  className="px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-semibold"
                  onClick={() => setShowFullCalendar(false)}
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-xs font-semibold text-gray-500 mb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-2">{d}</div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {monthDays.map((d, idx) => {
                  if (!d) {
                    return <div key={`empty-${idx}`} className="h-24" />;
                  }
                  const bookings = getDateBookings(d);
                  const booked = bookings.length > 0;
                  const dayRevenue = booked ? getDateRevenue(d) : 0;
                  const dayCurrency = booked
                    ? (bookings[0]?.booking?.currency || bookings[0]?.currency || 'GBP')
                    : 'GBP';
                  return (
                    <div
                      key={d.toISOString()}
                      className={`h-24 rounded-2xl border text-left p-2 flex flex-col justify-between transition-all ${
                        booked ? 'border-[#FF5744]/40 bg-[#FF5744]/5' : 'border-gray-100 bg-white'
                      }`}
                    >
                      <div className="flex justify-between items-center text-xs font-semibold text-gray-700">
                        <span>{d.getDate()}</span>
                        <span className="text-gray-700 text-[10px] font-bold">
                          {formatCurrencyValue(dayRevenue, dayCurrency)}
                        </span>
                      </div>
                      {booked ? (() => {
                        const propertyNames = Array.from(
                          new Set(
                            bookings
                              .map((b: any) => b.property || 'Booking')
                              .filter(Boolean)
                          )
                        );
                        const display =
                          propertyNames.length <= 2
                            ? propertyNames.join(', ')
                            : `${propertyNames.slice(0, 2).join(', ')} +${propertyNames.length - 2}`;
                        return (
                          <div className="text-[11px] font-semibold text-white bg-[#FF5744] rounded-full px-2 py-1 inline-flex items-center gap-1 truncate">
                            <span className="truncate" title={propertyNames.join(', ')}>{display}</span>
                          </div>
                        );
                      })() : (
                        <div className="text-[11px] text-gray-400 bg-gray-50 rounded-full px-2 py-1 inline-flex">
                          Vacant
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* --- Full Screen Task Management Modal --- */}
      {/* --- Record Expense Modal --- */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl p-6 relative">
            <button 
              onClick={() => setShowExpenseModal(false)} 
              className="absolute top-3 right-3 p-2 rounded-full hover:bg-gray-100"
            >
              <X size={16} className="text-gray-500" />
            </button>
            <h3 className="text-xl font-semibold text-gray-900 mb-1">Record Expense</h3>
            <p className="text-sm text-gray-500 mb-4">Log a cost for a property.</p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Property</label>
                <select
                  value={expensePropertyId}
                  onChange={(e) => setExpensePropertyId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                >
                  <option value="">Select property</option>
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Type</label>
                  <select
                    value={expenseType}
                    onChange={(e) => setExpenseType(e.target.value as any)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                  >
                    <option value="electric">Electric</option>
                    <option value="gas">Gas</option>
                    <option value="internet">Internet</option>
                    <option value="upkeep">Upkeep</option>
                    <option value="repair">Repair</option>
                    <option value="damage">Damage</option>
                    <option value="service_charge">Service Charge</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Amount</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Currency</label>
                  <select
                    value={expenseCurrency}
                    onChange={(e) => setExpenseCurrency(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                  >
                    {CURRENCY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Date</label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Category (optional)</label>
                <input
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent"
                  placeholder="e.g., utilities, maintenance"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Description</label>
                <textarea
                  value={expenseDescription}
                  onChange={(e) => setExpenseDescription(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:ring-2 focus:ring-[#FF5744] focus:border-transparent h-24"
                  placeholder="Notes about this expense"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setShowExpenseModal(false);
                  resetExpenseForm();
                }}
                className="px-4 py-2 rounded-full text-sm font-semibold text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={saveExpense}
                disabled={expenseSaving}
                className="px-5 py-2 rounded-full text-sm font-semibold text-white bg-[#FF5744] hover:bg-[#ff4430] disabled:opacity-60"
              >
                {expenseSaving ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showTaskModal && (
        <div className="fixed inset-0 z-50 bg-[#F4F5F7] animate-in slide-in-from-bottom-10 duration-300 overflow-y-auto">
          <div className="max-w-[1400px] mx-auto p-4 md:p-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                   <button 
                     onClick={() => setShowTaskModal(false)}
                     className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                   >
                     <ChevronLeft size={24} className="text-gray-600" />
                   </button>
                   <span className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Dashboard</span>
                </div>
                <h1 className="text-3xl font-bold text-gray-900">Task Management</h1>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input 
                    type="text" 
                    placeholder="Search tasks..." 
                    className="pl-10 pr-4 py-2.5 bg-white rounded-full text-sm w-64 focus:outline-none focus:ring-1 focus:ring-[#FF5744]"
                  />
                </div>
                <button className="flex items-center gap-2 px-4 py-2.5 bg-white rounded-full text-sm font-medium hover:bg-gray-50 text-gray-700">
                  <Filter size={16} /> Filter
                </button>
                <button
                  onClick={() => openTaskForm(null)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#FF5744] text-white rounded-full text-sm font-medium hover:bg-[#ff4430]">
                  <Plus size={18} /> New Task
                </button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              {[
                { label: 'Total Tasks', value: taskStats.total, icon: List, color: 'bg-blue-50 text-blue-600' },
                { label: 'Pending', value: taskStats.pending, icon: Clock, color: 'bg-amber-50 text-amber-600' },
                { label: 'In Progress', value: taskStats.inProgress, icon: Clock, color: 'bg-purple-50 text-purple-600' },
                { label: 'Completed', value: taskStats.completed, icon: CheckCircle, color: 'bg-emerald-50 text-emerald-600' },
              ].map((stat, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-500 block mb-1">{stat.label}</span>
                    <span className="text-2xl font-bold text-gray-900">{stat.value}</span>
                  </div>
                  <div className={`p-3 rounded-xl ${stat.color}`}>
                    <stat.icon size={20} />
                  </div>
                </div>
              ))}
            </div>

            {/* Task List Table */}
            <div className="bg-white rounded-[32px] overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900">All Tasks</h2>
                <div className="flex gap-2">
                  <button className="p-2 hover:bg-gray-50 rounded-lg text-gray-400 hover:text-gray-600"><List size={20} /></button>
                  <button className="p-2 hover:bg-gray-50 rounded-lg text-gray-400 hover:text-gray-600"><Grid size={20} /></button>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50/50">
                    <tr>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Task Name</th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Property</th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Priority</th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Due Date</th>
                      <th className="text-left py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Assignee</th>
                      <th className="text-right py-4 px-6 text-xs font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {tasks.map((task) => (
                      <tr
                        key={task.id}
                        className="hover:bg-gray-50/50 transition-colors group cursor-pointer"
                        onClick={() => openTaskForm(task)}
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${task.priority === 'High' ? 'bg-[#FF5744]' : task.priority === 'Medium' ? 'bg-amber-400' : 'bg-blue-400'}`}></div>
                            <span className="font-semibold text-gray-800">{task.title}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1.5 text-gray-500 text-sm">
                            <MapPin size={14} />
                            <span>{task.property}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            task.priority === 'High' ? 'bg-red-50 text-red-600' : 
                            task.priority === 'Medium' ? 'bg-amber-50 text-amber-600' : 
                            'bg-blue-50 text-blue-600'
                          }`}>
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                           <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                             task.status === 'Completed' ? 'bg-emerald-50 text-emerald-600' :
                             task.status === 'In Progress' ? 'bg-purple-50 text-purple-600' :
                             task.status === 'Overdue' ? 'bg-red-50 text-red-600' :
                             'bg-gray-100 text-gray-600'
                           }`}>
                             {task.status === 'Completed' && <CheckCircle size={12} />}
                             {task.status === 'Overdue' && <AlertCircle size={12} />}
                             {task.status}
                           </span>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-600 font-medium">
                          {task.due}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">{task.assignee}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                completeTask(task);
                              }}
                              className="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                            >
                              Complete
                            </button>
                            <button className="p-1.5 rounded-full hover:bg-gray-200 text-black opacity-0 group-hover:opacity-100 transition-all">
                              <MoreHorizontal size={18} className="text-black" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 flex justify-center">
                 <button className="text-sm text-gray-500 hover:text-[#FF5744] font-medium transition-colors">Load More Tasks</button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* --- Header --- */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-normal text-gray-800">
            Welcome back, <span className="font-semibold text-gray-400">{profile?.full_name?.split(' ')[0] || 'User'}</span>
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white rounded-full text-sm font-medium hover:bg-gray-50 transition-colors">
            <Download size={16} />
            Export data
          </button>
          <button className="p-2 bg-white rounded-full hover:bg-gray-50 transition-colors">
            <Settings size={20} className="text-gray-600" />
          </button>
        </div>
      </header>

      {/* Quick Actions & Date Filter */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-6 z-20 relative">
        <div className="flex flex-col gap-2 w-full lg:w-auto">
          <span className="text-sm font-semibold text-gray-500 mb-1">Quick Actions</span>
          <div className="flex flex-wrap gap-3">
            <button 
              onClick={handleCreateBooking}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-[#FF5744] text-white hover:bg-[#ff4430]"
            >
              Create Booking
            </button>
            <button 
              onClick={() => setShowCheckInModal(true)}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-white text-gray-700 hover:bg-gray-50"
            >
              Check in
            </button>
            <button 
              onClick={() => setShowExpenseModal(true)}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-white text-gray-700 hover:bg-gray-50"
            >
              Record Expense
            </button>
            <button 
              onClick={handleAddProperty}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-white text-gray-700 hover:bg-gray-50"
            >
              Add Property
            </button>
            <button 
              onClick={() => {
                setShowTaskModal(true);
                openTaskForm(null);
              }}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-white text-gray-700 hover:bg-gray-50"
            >
              Add Task
            </button>
            <button 
              onClick={() => setShowPropertyBookingLinkModal(true)}
              className="px-6 py-2.5 rounded-full text-sm font-medium transition-colors bg-white text-gray-700 hover:bg-gray-50"
            >
              Create Link
            </button>
          </div>
        </div>

        {/* Interactive Calendar Widget */}
        <div className="relative flex items-center gap-2">
          <button
            className="p-2 bg-white rounded-full hover:bg-gray-100 transition-colors text-gray-500"
            title="Open full calendar"
            onClick={() => {
              setShowFullCalendar(true);
              const monthStart = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
              const monthEnd = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
              setDateRange({ start: monthStart, end: monthEnd });
            }}
          >
            <ArrowUpRight size={18} />
          </button>
          <div 
            className={`flex items-center gap-3 bg-white p-1.5 rounded-full transition-all duration-200 cursor-pointer self-start lg:self-end mt-4 lg:mt-0 ${showCalendar ? 'bg-[#FF5744]/10' : 'hover:bg-gray-50'}`}
            onClick={() => setShowCalendar(!showCalendar)}
          >
            <div className={`p-2 rounded-full transition-colors ${showCalendar ? 'bg-[#FF5744] text-white' : 'bg-gray-100 text-gray-600'}`}>
              <Calendar size={18} />
            </div>
            <div className="flex items-center gap-2 px-2 text-sm font-medium text-gray-700 select-none">
              <span>{dateRange.start ? formatDate(dateRange.start) : 'Select Start'}</span>
              <span className="text-gray-400">-</span>
              <span>{dateRange.end ? formatDate(dateRange.end) : 'Select End'}</span>
            </div>
            <button className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400">
              <MoreHorizontal size={20} />
            </button>
          </div>
          {/* Calendar Popover (Implementation hidden for brevity as it's same as before) */}
          {showCalendar && (
            <div className="absolute right-0 top-full mt-3 bg-white rounded-3xl p-6 w-[320px] z-50 animate-in fade-in zoom-in-95 duration-200">
                {/* ... Calendar Implementation ... */}
                <div className="flex items-center justify-between mb-6">
                  <button onClick={(e) => { e.stopPropagation(); changeMonth(-1); }} className="p-1 hover:bg-gray-100 rounded-full text-gray-500"><ChevronLeft size={20} /></button>
                  <span className="font-semibold text-gray-800">{new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(viewDate)}</span>
                  <button onClick={(e) => { e.stopPropagation(); changeMonth(1); }} className="p-1 hover:bg-gray-100 rounded-full text-gray-500"><ChevronRight size={20} /></button>
                </div>
                <div className="grid grid-cols-7 mb-2 text-center text-xs font-medium text-gray-400">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d}>{d}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-y-2">{renderCalendarDays()}</div>
            </div>
          )}
        </div>
      </div>

      {/* --- Main Grid Layout --- */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 z-10 relative">
        
        {/* Left Column */}
        <div className="xl:col-span-8 flex flex-col gap-6">
          
          {/* Top Row Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Today's Bookings Card - NOW WITH PROPERTY FILTER */}
            <div className="bg-white p-6 rounded-3xl flex flex-col h-[280px] relative">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-medium text-gray-800">Today's Bookings</h2>
                <div className="relative">
                    <div 
                        className="flex items-center gap-1 text-xs font-medium text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full cursor-pointer hover:bg-gray-100 transition-colors"
                        onClick={() => setShowBookingFilterDropdown(!showBookingFilterDropdown)}
                    >
                        Property: <span className={`ml-1 ${bookingFilter !== 'All' ? 'text-[#FF5744] font-bold' : ''}`}>{bookingFilter}</span> <ChevronDown size={14} className="ml-1" />
                    </div>
                    
                    {showBookingFilterDropdown && (
                        <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                            <div className="max-h-60 overflow-y-auto custom-scrollbar p-1">
                            {uniqueBookingProperties.map(prop => (
                                <button
                                    key={prop}
                                    onClick={() => {
                                        setBookingFilter(prop);
                                        setShowBookingFilterDropdown(false);
                                    }}
                                    className={`w-full text-left px-3 py-2 text-xs font-medium transition-colors rounded-lg flex items-center justify-between ${
                                        bookingFilter === prop ? 'text-[#FF5744] bg-orange-50' : 'text-gray-600 hover:bg-gray-50'
                                    }`}
                                >
                                    <span className="truncate">{prop}</span>
                                    {bookingFilter === prop && <Check size={14} className="shrink-0" />}
                                </button>
                            ))}
                            </div>
                        </div>
                    )}
                </div>
              </div>

              <div className="flex flex-col gap-3 overflow-y-auto pr-1 custom-scrollbar">
                {filteredTodaysBookings.length > 0 ? (
                    filteredTodaysBookings.map(booking => (
                        <div key={booking.id} className="flex items-center gap-3 p-3 rounded-2xl bg-white hover:bg-gray-50 transition-colors">
                          <img 
                            src={booking.image} 
                            alt={booking.property} 
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center mb-1 gap-2">
                              <h4 className="text-sm font-bold text-gray-800 truncate">{booking.guest}</h4>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${booking.statusColor}`}>{booking.status}</span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between items-center text-xs text-gray-600">
                                <span className="truncate mr-2 font-medium">{booking.property}</span>
                                <span className="font-semibold text-gray-700 whitespace-nowrap">{booking.nights} {booking.nights === 1 ? 'night' : 'nights'}</span>
                              </div>
                              <div className="flex justify-between items-center text-xs text-gray-500">
                                <span className="truncate">Amount: {booking.currencySymbol}{booking.amountPaid.toFixed(2)}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 text-xs">
                        <p>No bookings found for {bookingFilter}</p>
                    </div>
                )}
              </div>
            </div>

            {/* Property Tasks Card */}
            <div className="bg-white p-6 rounded-3xl flex flex-col h-[280px]">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-medium text-gray-800">Property Tasks</h2>
                <div className="bg-gray-50 p-2 rounded-full cursor-pointer hover:bg-gray-100 transition-colors hover:text-[#FF5744] hover:scale-105" onClick={() => setShowTaskModal(true)}>
                  <ArrowUpRight className="text-current" size={20} />
                </div>
              </div>
              
              {/* Filter Buttons */}
              <div className="flex items-center gap-2 mb-3 overflow-x-auto pb-2 custom-scrollbar">
                <button 
                  onClick={() => setSiteManagementFilter('all')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'all' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  All
                </button>
                <button 
                  onClick={() => setSiteManagementFilter('regular')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'regular' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Regular
                </button>
                <button 
                  onClick={() => setSiteManagementFilter('cleaning')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'cleaning' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Cleaning
                  {tasks.filter(t => t.type === 'cleaning').length > 0 && (
                    <span className="ml-1 bg-[#FF5744] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {tasks.filter(t => t.type === 'cleaning').length}
                    </span>
                  )}
                </button>
                <button 
                  onClick={() => setSiteManagementFilter('checkup')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'checkup' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Check-up
                  {tasks.filter(t => t.type === 'checkup' || t.type === 'checkin').length > 0 && (
                    <span className="ml-1 bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {tasks.filter(t => t.type === 'checkup' || t.type === 'checkin').length}
                    </span>
                  )}
                </button>
                <button 
                  onClick={() => setSiteManagementFilter('bookings')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'bookings' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Bookings
                  {tasks.filter(t => t.type === 'booking').length > 0 && (
                    <span className="ml-1 bg-purple-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {tasks.filter(t => t.type === 'booking').length}
                    </span>
                  )}
                </button>
                <button 
                  onClick={() => setSiteManagementFilter('status')}
                  className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                    siteManagementFilter === 'status' 
                      ? 'bg-[#FF5744]/10 text-[#FF5744] font-semibold' 
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Status
                  {tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length > 0 && (
                    <span className="ml-1 bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                      {tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length}
                    </span>
                  )}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-3 custom-scrollbar">
                {loadingTasks ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-xs text-gray-400">Loading tasks...</div>
                  </div>
                ) : filteredTasks.length > 0 ? (
                  filteredTasks.slice(0, 5).map((task) => {
                    const fullTask = task.task || task;
                    const IconComponent = getTaskIcon(task.type);
                    const taskTime = formatTaskTime(fullTask);
                    const isNew = task.status === 'pending' && fullTask?.created_at && new Date(fullTask.created_at).getTime() > Date.now() - 24 * 60 * 60 * 1000;
                    
                    return (
                      <div 
                        key={task.id} 
                        className="group flex items-start gap-3 p-3 rounded-2xl hover:bg-gray-50 transition-all cursor-pointer bg-white"
                        onClick={() => setShowTaskModal(true)}
                      >
                        <div className="flex-shrink-0 mt-0.5">
                          <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center">
                            <IconComponent className="h-5 w-5 text-gray-700" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-1">
                            <h4 className="text-sm font-bold text-gray-800 truncate">{task.title}</h4>
                            {isNew && (
                              <span className="bg-[#FF5744] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap ml-2">
                                New
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 mb-1 truncate">
                            {task.property || fullTask?.subtitle || 'General Task'}
                          </p>
                          {taskTime && (
                            <p className="text-xs text-gray-500 mb-1.5">{taskTime}</p>
                          )}
                          <div className="flex items-center gap-2 flex-wrap">
                            {task.status === 'assigned' || task.assignee !== 'Unassigned' ? (
                              <div className="flex items-center gap-1 text-xs text-gray-600 bg-gray-50 px-2 py-1 rounded-full">
                                <UserCircle className="h-3 w-3 text-gray-500" />
                                <span className="truncate">{task.assignee}</span>
                              </div>
                            ) : (
                              <>
                                {(task.priority === 'High' || task.priority === 'urgent') && (
                                  <span className="text-[10px] font-bold text-[#FF5744] bg-[#FF5744]/10 px-2 py-0.5 rounded-full">
                                    {task.priority === 'urgent' ? 'Urgent' : 'High Priority'}
                                  </span>
                                )}
                                {task.due && task.due !== 'Not set' && (
                                  <span className="text-[10px] text-gray-400">{task.due}</span>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 text-xs">
                    <ClipboardList className="h-8 w-8 mb-2 text-gray-300" />
                    <p>No tasks found</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* === REBUILT FINANCIALS SECTION === */}
          <div className="bg-white p-6 rounded-3xl transition-all duration-300 relative z-10 flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h2 className="text-xl font-medium text-gray-800">
                  Financials
                </h2>
                <p className="text-xs text-gray-400 mt-1">Overview of your property finances</p>
                <p className="text-[11px] text-gray-500 mt-1">
                  {dateRange.start ? formatDate(dateRange.start) : 'Start'} - {dateRange.end ? formatDate(dateRange.end) : 'End'}
                </p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative">
                  <button
                    onClick={() => setShowFinancialPropertyDropdown(!showFinancialPropertyDropdown)}
                    className="flex items-center gap-2 text-xs font-semibold text-gray-600 bg-gray-50 px-3 py-2 rounded-full hover:bg-gray-100 transition-colors"
                  >
                    <Home size={14} />
                    {selectedFinancialPropertyLabel}
                    <ChevronDown size={14} />
                  </button>
                  {showFinancialPropertyDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg z-50 p-2 border border-gray-100">
                      <div className="max-h-60 overflow-y-auto custom-scrollbar">
                        {financialPropertyOptions.map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              setFinancialPropertyFilter(opt.id);
                              setShowFinancialPropertyDropdown(false);
                            }}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition-colors ${
                              financialPropertyFilter === opt.id ? 'bg-orange-50 text-[#FF5744] font-semibold' : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <span className="truncate">{opt.name}</span>
                            {financialPropertyFilter === opt.id && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {primaryFinancialMetrics.map((metric) => {
                const trendValue = metric.trend ?? 0;
                const isPositive = trendValue >= 0;
                const TrendIcon = isPositive ? TrendingUp : TrendingDown;
                const MetricIcon = metric.icon;

                return (
                  <Card key={metric.label} className="rounded-2xl border border-gray-100 shadow-sm">
                    <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                      <div className="flex items-center gap-2">
                        <div className={`p-2 rounded-full ${metric.color || 'bg-gray-100 text-gray-700'}`}>
                          <MetricIcon className="h-4 w-4" />
                        </div>
                        <CardTitle className="text-sm font-semibold text-gray-700">{metric.label}</CardTitle>
                      </div>
                      <Badge className={`flex items-center gap-1 ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        <TrendIcon className="h-3 w-3" />
                        <span>{`${isPositive ? '+' : ''}${trendValue.toFixed(1)}%`}</span>
                      </Badge>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="text-2xl font-bold text-gray-900">{metric.value}</div>
                      <p className="text-xs text-gray-500 mt-1">vs previous period</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="border-t border-gray-100 pt-4">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-gray-700">Expenses & utilities</p>
                <button 
                  onClick={() => setExpandFinancials(!expandFinancials)}
                  className="flex items-center gap-2 text-xs font-semibold text-gray-500 hover:text-[#FF5744] transition-colors"
                >
                  {expandFinancials ? 'Hide details' : 'View details'}
                  <ChevronDown size={14} className={`transition-transform ${expandFinancials ? 'rotate-180' : ''}`} />
                </button>
              </div>
              <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 transition-all duration-300 ${expandFinancials ? 'opacity-100' : 'opacity-0 pointer-events-none h-0'}`}>
                {expenseFinancialMetrics.map((metric) => {
                  const trendValue = metric.trend ?? 0;
                  const isPositive = trendValue >= 0;
                  const TrendIcon = isPositive ? TrendingUp : TrendingDown;
                  const MetricIcon = metric.icon;

                  return (
                    <Card key={metric.label} className="rounded-2xl border border-gray-100 shadow-sm">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <div className="flex items-center gap-2">
                          <div className={`p-2 rounded-full ${metric.color || 'bg-gray-100 text-gray-700'}`}>
                            <MetricIcon className="h-4 w-4" />
                          </div>
                          <CardTitle className="text-xs font-semibold text-gray-700">{metric.label}</CardTitle>
                        </div>
                        <Badge className={`flex items-center gap-1 ${isPositive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                          <TrendIcon className="h-3 w-3" />
                          <span>{`${isPositive ? '+' : ''}${trendValue.toFixed(1)}%`}</span>
                        </Badge>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="text-lg font-bold text-gray-900">{metric.value}</div>
                        <p className="text-[11px] text-gray-500 mt-1">Supabase expenses</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ... (Existing Your Properties & Sidebar code) ... */}
      {/* Bookings by Date Range (list) */}
      <div className="bg-white p-6 rounded-3xl mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-xl font-medium text-gray-800">Bookings</h2>
            <p className="text-sm text-gray-500">
              {dateRange.start ? formatDate(dateRange.start) : 'Select start'} - {dateRange.end ? formatDate(dateRange.end) : 'Select end'}
            </p>
          </div>
          <span className="text-xs font-semibold bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
            {filteredTodaysBookings.length} results
          </span>
        </div>

        {loadingBookings ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 animate-pulse">
                <div className="w-12 h-12 rounded-xl bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
                <div className="w-16 h-6 bg-gray-200 rounded-full" />
              </div>
            ))}
          </div>
        ) : filteredTodaysBookings.length > 0 ? (
          <div className="space-y-3">
            {filteredTodaysBookings.map((booking) => {
              const b = booking.booking || {};
              const dateLabel = b.check_in_date && b.check_out_date
                ? `${formatDate(b.check_in_date)} - ${formatDate(b.check_out_date)}`
                : 'Dates not set';
              const totalAmount = (Number(b.ratepaid) || 0) ||
                ((Number(b.subtotal_nightly) || 0) +
                 (Number(b.cleaning_fee) || 0) +
                 (Number(b.service_fee) || 0) +
                 (Number(b.extra_guest_fee_total) || 0) +
                 (Number(b.vat_paid) || 0));
              const currencyCode = b.currency || '';
              const currencySymbol = CURRENCY_SYMBOLS[currencyCode] || '';
              
              // Calculate nights
              let nights = 0;
              if (b.check_in_date && b.check_out_date) {
                const checkIn = new Date(b.check_in_date);
                const checkOut = new Date(b.check_out_date);
                nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24));
              }

              return (
                <div key={booking.id} className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <img 
                    src={booking.image} 
                    alt={booking.property} 
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-2">
                      <h4 className="text-sm font-bold text-gray-800 truncate">{booking.guest}</h4>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${booking.statusColor}`}>{booking.status}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate">{booking.property}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-600 flex-wrap">
                      {nights > 0 && <span>{nights} {nights === 1 ? 'night' : 'nights'}</span>}
                      <span>{dateLabel}</span>
                      {totalAmount > 0 && (
                        <span className="font-semibold">{currencySymbol}{totalAmount.toFixed(2)}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-sm text-gray-500 text-center py-8">
            No bookings found for the selected dates.
          </div>
        )}
      </div>

          {/* Properties Section */}
          <div className="bg-white p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-medium text-gray-800">Your Properties</h2>
              <button className="text-sm font-medium text-[#FF5744] hover:text-[#ff4430] flex items-center gap-1 transition-colors group">
                View All <ArrowRight size={16} className="transform group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((property) => {
                // Get property image - use primary_image or first image from images array, or fallback
                const propertyImage = property.property?.primary_image || 
                  (Array.isArray(property.property?.images) && property.property?.images.length > 0 ? property.property?.images[0] : null) ||
                  property.image ||
                  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80";
                
                // Get location display - use city or full_address_display
                const locationDisplay = property.property?.city || 
                  property.property?.full_address_display || 
                  property.address ||
                  'Location not specified';
                
                // Get fee per night
                const feePerNight = property.property?.base_nightly_rate || 0;
                
                // Get revenue - use lifetime_revenue or 0
                const revenue = property.property?.lifetime_revenue || 0;
                
                // Get property currency and symbol
                const propertyCurrency = property.property?.currency || brand?.default_currency || 'USD';
                const currencySymbol = CURRENCY_SYMBOLS[propertyCurrency] || '$';
                
                return (
                  <div 
                    key={property.id} 
                    className="group rounded-2xl overflow-hidden hover:bg-gray-50 transition-all duration-300 cursor-pointer bg-white relative"
                    onClick={() => {
                      setEditingProperty(property.property || property);
                      setShowPropertyDialog(true);
                    }}
                  >
                    <div className="relative h-40 overflow-hidden bg-gradient-to-br from-emerald-100 via-teal-50 to-blue-50">
                      {propertyImage ? (
                        <img 
                          src={propertyImage} 
                          alt={property.property?.property_name || property.name} 
                          className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Home className="h-12 w-12 text-teal-400" />
                        </div>
                      )}
                      {/* Edit button overlay */}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingProperty(property.property || property);
                            setShowPropertyDialog(true);
                          }}
                          className="h-8 w-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-colors"
                        >
                          <Edit className="h-4 w-4 text-[#FF5744]" />
                        </button>
                      </div>
                      {/* Status badge */}
                      <div className="absolute top-3 left-3">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${property.status === 'Occupied' ? 'bg-emerald-500 text-white' : property.status === 'Vacant' ? 'bg-amber-500 text-white' : 'bg-gray-800 text-white'}`}>
                          {property.status}
                        </span>
                      </div>
                      {/* Rating badge */}
                      {property.rating > 0 && (
                        <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-white px-2 py-1 rounded-lg">
                          <Star size={12} className="text-amber-400 fill-amber-400" />
                          <span className="text-xs font-bold text-gray-800">{property.rating}</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="text-base font-bold text-gray-900 mb-1 group-hover:text-[#FF5744] transition-colors truncate" title={property.property?.property_name || property.name}>
                        {property.property?.property_name || property.name}
                      </h3>
                      <div className="flex items-center gap-1 text-gray-500 text-xs mb-3">
                        <MapPin size={12} />
                        <span className="truncate" title={locationDisplay}>{locationDisplay}</span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">Fee per night</span>
                          <div className="flex items-center gap-1">
                            <DollarSign className="h-3.5 w-3.5 text-[#FF5744]" />
                            <span className="text-sm font-semibold text-gray-900">
                              {feePerNight > 0 ? `${currencySymbol}${feePerNight.toFixed(2)}` : 'Not set'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">Total Revenue</span>
                          <div className="flex items-center gap-1">
                            <TrendingUp className="h-3.5 w-3.5 text-green-600" />
                            <span className="text-sm font-semibold text-green-600">
                              {currencySymbol}{revenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div 
                onClick={handleAddProperty}
                className="rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center h-full min-h-[200px] hover:bg-gray-50 transition-all cursor-pointer group gap-3"
              >
                 <div className="w-12 h-12 rounded-full bg-gray-50 group-hover:bg-[#FF5744]/10 flex items-center justify-center transition-colors"><Plus size={24} className="text-gray-400 group-hover:text-[#FF5744]" /></div>
                 <span className="text-sm font-semibold text-gray-500 group-hover:text-[#FF5744]">Add New Property</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* Booking Requests & Unread Messages */}
          <div className="bg-white p-6 rounded-[32px]">
            <div className="flex justify-between items-center mb-4"><h2 className="text-lg font-medium text-gray-800">Booking Requests</h2><span className="bg-[#FF5744] text-white text-[10px] font-bold px-2 py-0.5 rounded-full animate-pulse">1 New</span></div>
            <div className="flex flex-col gap-4">
              {requests.map((req) => (
                <div key={req.id} className="bg-gray-50 rounded-2xl p-4 hover:bg-gray-100 transition-all cursor-pointer group" onClick={() => setSelectedBooking(req)}>
                  <div className="flex items-center gap-3 mb-3">
                    <img src={req.avatar} alt={req.name} className="w-10 h-10 rounded-full object-cover" />
                    <div className="flex-1">
                       <div className="flex justify-between items-start"><div className="flex items-center gap-1.5"><h4 className="text-sm font-bold text-gray-900 group-hover:text-[#FF5744] transition-colors">{req.name}</h4><span className="text-xs" title={`Nationality: ${req.countryCode}`}>{req.nationality}</span></div><span className="text-[10px] text-gray-400">{req.time}</span></div>
                       <p className="text-xs text-gray-500">{req.property}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-600 mb-4 bg-white p-2 rounded-xl">
                    <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg"><Calendar size={12} className="text-[#FF5744]" /><span>{req.dates}</span></div>
                    <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg"><DollarSign size={12} className="text-[#FF5744]" /><span>{req.price}</span></div>
                     <div className="flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg"><Moon size={12} className="text-[#FF5744]" /><span>{req.nights}</span></div>
                  </div>
                  <div className="flex gap-2">
                     <button 
                       className="flex-1 bg-white text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 hover:text-red-500 transition-colors flex items-center justify-center gap-1" 
                       onClick={(e) => { 
                         e.stopPropagation(); 
                        // Handle decline - update booking status
                        updateBookingRequestStatus(req.booking?.id, 'cancelled');
                       }}
                     >
                       <X size={14} /> Decline
                     </button>
                     <button 
                       className="flex-1 bg-[#FF5744] text-white text-xs font-semibold py-2 rounded-xl hover:bg-[#ff4430] transition-colors flex items-center justify-center gap-1" 
                       onClick={(e) => { 
                         e.stopPropagation(); 
                         updateBookingRequestStatus(req.booking?.id, 'confirmed');
                       }}
                     >
                       <Check size={14} /> Accept
                     </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="bg-white p-6 rounded-3xl min-h-[200px]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-medium text-gray-800">Unread Messages</h2>
              <button className="p-2 hover:bg-gray-50 rounded-full text-gray-400">
                <Menu size={20} />
              </button>
            </div>
            <div className="flex flex-col gap-4">
              {/* Messages will be displayed here when logic is implemented */}
              <div className="flex flex-col items-center justify-center text-gray-400 text-sm py-8">
                <MessageSquare className="h-10 w-10 mb-2 text-gray-300" />
                <p className="text-gray-500">No unread messages</p>
              </div>
            </div>
          </div>

          {/* Booking Links Card */}
          <div className="bg-white p-6 rounded-3xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-medium text-gray-800">Booking Links</h2>
              <button 
                onClick={() => setShowPropertyBookingLinkModal(true)}
                className="p-2 hover:bg-gray-50 rounded-full text-gray-400 hover:text-[#FF5744] transition-colors"
                title="Create new booking link"
              >
                <Plus size={20} />
              </button>
            </div>
            <div className="flex flex-col gap-3 max-h-[500px] overflow-y-auto custom-scrollbar">
              {loadingBookingLinks ? (
                <div className="text-center py-8 text-gray-400 text-sm">Loading booking links...</div>
              ) : bookingLinks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-gray-400 text-sm">
                  <LinkIcon className="h-10 w-10 mb-2 text-gray-300" />
                  <p className="text-gray-500">No booking links created</p>
                  <button
                    onClick={() => setShowPropertyBookingLinkModal(true)}
                    className="mt-3 px-4 py-2 text-xs font-medium text-[#FF5744] hover:text-[#ff4430] transition-colors"
                  >
                    Create your first link
                  </button>
                </div>
              ) : (
                bookingLinks.map((link) => {
                  const property = link.properties || {};
                  const linkUrl = link.link_url || `https://spenspay.spensit.com/stay/${profile?.brand_id}/${link.id}`;
                  
                  return (
                    <div key={link.id} className="bg-gray-50 rounded-2xl p-4 hover:bg-gray-100 transition-all">
                      <div className="flex items-start gap-3 mb-3">
                        {property.primary_image ? (
                          <img 
                            src={property.primary_image} 
                            alt={property.property_name || 'Property'} 
                            className="w-12 h-12 rounded-xl object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-gray-200 flex items-center justify-center shrink-0">
                            <Home className="w-6 h-6 text-gray-400" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-gray-900 truncate">
                            {property.property_name || 'Unknown Property'}
                          </h4>
                          {(property.city || property.country) && (
                            <p className="text-xs text-gray-500 mt-1 truncate">
                              {property.city}{property.country && `, ${property.country}`}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            {link.payment_timing && Array.isArray(link.payment_timing) && link.payment_timing.length > 0 && (
                              <>
                                {link.payment_timing.map((timing: string, idx: number) => (
                                  <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
                                    {timing === 'pay_upfront_online' ? 'Pay Online' : 'Pay at Property'}
                                  </span>
                                ))}
                              </>
                            )}
                            {link.payment_timing && !Array.isArray(link.payment_timing) && (
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">
                                {link.payment_timing === 'pay_upfront_online' ? 'Pay Online' : 'Pay at Property'}
                              </span>
                            )}
                            {link.cancellation_policy_type && (
                              <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full">
                                {link.cancellation_policy_type === 'free_cancel' 
                                  ? `Free Cancel (${link.cancellation_free_days || 0}d)`
                                  : 'No Refund'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="mb-3 p-2 bg-white rounded-lg border border-gray-200">
                        <div className="flex items-center gap-2">
                          <LinkIcon className="w-4 h-4 text-gray-400 shrink-0" />
                          <span className="text-xs font-mono text-gray-600 truncate flex-1">{linkUrl}</span>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(linkUrl);
                              toast({
                                title: 'Copied!',
                                description: 'Link copied to clipboard',
                              });
                            } catch (error) {
                              toast({
                                title: 'Error',
                                description: 'Failed to copy link',
                                variant: 'destructive'
                              });
                            }
                          }}
                          className="flex-1 bg-white text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 hover:text-[#FF5744] transition-colors flex items-center justify-center gap-1"
                          title="Copy link"
                        >
                          <Copy size={14} /> Copy
                        </button>
                        <button
                          onClick={async () => {
                            if (navigator.share) {
                              try {
                                await navigator.share({
                                  title: `Booking Link - ${property.property_name || 'Property'}`,
                                  text: `Book your stay: ${property.property_name || 'Property'}`,
                                  url: linkUrl
                                });
                              } catch (error: any) {
                                if (error.name !== 'AbortError') {
                                  toast({
                                    title: 'Error',
                                    description: 'Failed to share link',
                                    variant: 'destructive'
                                  });
                                }
                              }
                            } else {
                              // Fallback to copy
                              await navigator.clipboard.writeText(linkUrl);
                              toast({
                                title: 'Copied!',
                                description: 'Link copied to clipboard (share not available)',
                              });
                            }
                          }}
                          className="flex-1 bg-white text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 hover:text-[#FF5744] transition-colors flex items-center justify-center gap-1"
                          title="Share link"
                        >
                          <Share2 size={14} /> Share
                        </button>
                        <button
                          onClick={() => {
                            setEditingLink(link);
                            setShowPropertyBookingLinkModal(true);
                          }}
                          className="flex-1 bg-white text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 hover:text-blue-600 transition-colors flex items-center justify-center gap-1"
                          title="Edit link"
                        >
                          <Edit size={14} /> Edit
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm('Are you sure you want to delete this booking link?')) {
                              try {
                                const { error } = await supabase
                                  .from('propertybookinglink' as any)
                                  .delete()
                                  .eq('id', link.id);

                                if (error) throw error;

                                toast({
                                  title: 'Success',
                                  description: 'Booking link deleted successfully',
                                });
                                fetchBookingLinks();
                              } catch (error: any) {
                                console.error('Error deleting link:', error);
                                toast({
                                  title: 'Error',
                                  description: error.message || 'Failed to delete link',
                                  variant: 'destructive'
                                });
                              }
                            }
                          }}
                          className="flex-1 bg-white text-gray-600 text-xs font-semibold py-2 rounded-xl hover:bg-gray-100 hover:text-red-600 transition-colors flex items-center justify-center gap-1"
                          title="Delete link"
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
        </div>
      </AdminLayout>
    </>
  );
};

export default Dashboard;