'use client';

import { useEffect, useMemo, useState } from 'react';
import { addMonths, addDays, eachDayOfInterval, endOfMonth, format, startOfDay, startOfMonth, differenceInCalendarDays, min, max } from 'date-fns';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  User,
  Loader2,
  Ellipsis,
  Bookmark,
  LayoutGrid,
  MessageSquare,
  Menu as MenuIcon,
  X,
} from 'lucide-react';
import { DateRange } from 'react-day-picker';

import { Calendar } from '@/app/components/ui/calendar';
import { Badge } from '@/app/components/ui/badge';
import { Button } from '@/app/components/ui/button';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRouter } from 'next/navigation';

type PropertyRow = {
  id: string;
  title?: string;
  property_name?: string;
  city?: string;
  full_address_display?: string;
  primary_image?: string;
  images?: string[] | null;
  owner_id?: string;
  brand_id?: string;
};

type BookingRow = {
  id: string;
  property_id: string;
  brand_id?: string;
  status?: string;
  check_in_date?: string;
  check_out_date?: string;
  guest_full_name?: string;
  guest_first_name?: string;
  guest_last_name?: string;
  nights?: number | null;
  subtotal_nightly?: number | null;
  cleaning_fee?: number | null;
  service_fee?: number | null;
  extra_guest_fee_total?: number | null;
  vat_paid?: number | null;
  property?: PropertyRow | null;
};

const statusColors: Record<string, string> = {
  confirmed: 'bg-emerald-100 text-emerald-800',
  checked_in: 'bg-sky-100 text-sky-800',
  checked_out: 'bg-slate-100 text-slate-800',
  requested: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-rose-100 text-rose-800',
  default: 'bg-gray-100 text-gray-800',
};

const getStatusPillClass = (status?: string) =>
  statusColors[status || ''] || statusColors.default;

const getGuestName = (booking: BookingRow) =>
  booking.guest_full_name ||
  `${booking.guest_first_name || ''} ${booking.guest_last_name || ''}`.trim() ||
  'Guest';

const dateToKey = (date: Date) => format(startOfDay(date), 'yyyy-MM-dd');

export default function CalendarPage() {
  const { user, profile } = useAuth();
  const router = useRouter();
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<DateRange>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const [currentMonth, setCurrentMonth] = useState<Date>(startOfMonth(new Date()));
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showRangePicker, setShowRangePicker] = useState(false);
  const [showBookingSheet, setShowBookingSheet] = useState(false);
  const [activeDay, setActiveDay] = useState<Date | null>(null);
  const [activeDayBookings, setActiveDayBookings] = useState<BookingRow[]>([]);

  useEffect(() => {
    const fetchProperties = async () => {
      if (!user && !profile) {
        setProperties([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      let query = supabase.from('properties').select('*').order('created_at', { ascending: false });

      if (profile?.brand_id) {
        query = query.eq('brand_id', profile.brand_id);
      } else if (user?.id) {
        query = query.eq('owner_id', user.id);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Failed to load properties', error);
        setProperties([]);
      } else {
        setProperties((data as PropertyRow[]) || []);
      }
      setLoading(false);
    };

    fetchProperties();
  }, [user, profile]);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!properties.length) {
        setBookings([]);
        return;
      }

      const rangeStart = range?.from ? startOfDay(range.from) : startOfMonth(new Date());
      const rangeEnd = range?.to ? startOfDay(range.to) : endOfMonth(range.from || new Date());

      try {
        setLoading(true);
        let query = (supabase as any)
          .from('property_bookings')
          .select(`
            *,
            property:properties(*)
          `)
          .in(
            'property_id',
            properties.map((p) => p.id),
          )
          .lte('check_in_date', format(rangeEnd, 'yyyy-MM-dd'))
          .gte('check_out_date', format(rangeStart, 'yyyy-MM-dd'))
          .order('check_in_date', { ascending: true });

        if (profile?.brand_id) {
          query = query.eq('brand_id', profile.brand_id);
        }

        const { data, error } = await query;

        if (error) {
          console.error('Failed to load bookings', error);
          setBookings([]);
          return;
        }

        setBookings((data as BookingRow[]) || []);
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [properties, range, profile?.brand_id]);

  useEffect(() => {
    if (range?.from) {
      setCurrentMonth(startOfMonth(range.from));
    }
  }, [range]);

  const normalizedRange = useMemo(() => {
    const start = range?.from ? startOfDay(range.from) : startOfMonth(new Date());
    const end = range?.to
      ? startOfDay(range.to)
      : endOfMonth(range?.from || new Date());
    return { start, end };
  }, [range]);

  const bookingsInRange = useMemo(() => {
    return bookings.filter((booking) => {
      if (!booking.check_in_date || !booking.check_out_date) return false;
      const bookingStart = startOfDay(new Date(booking.check_in_date));
      const bookingEnd = startOfDay(new Date(booking.check_out_date));
      return bookingStart <= normalizedRange.end && bookingEnd >= normalizedRange.start;
    });
  }, [bookings, normalizedRange]);

  const bookingsByDay = useMemo(() => {
    const map: Record<string, BookingRow[]> = {};
    bookingsInRange.forEach((booking) => {
      if (!booking.check_in_date || !booking.check_out_date) return;
      const bookingStart = startOfDay(new Date(booking.check_in_date));
      const bookingEnd = startOfDay(new Date(booking.check_out_date));
      const start = max([bookingStart, normalizedRange.start]);
      const end = min([bookingEnd, normalizedRange.end]);

      eachDayOfInterval({ start, end }).forEach((day) => {
        const key = dateToKey(day);
        if (!map[key]) map[key] = [];
        map[key].push(booking);
      });
    });
    return map;
  }, [bookingsInRange, normalizedRange]);

  const daysInMonth = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfMonth(currentMonth),
        end: endOfMonth(currentMonth),
      }),
    [currentMonth],
  );

  const totalNights = useMemo(() => {
    return bookingsInRange.reduce((acc, booking) => {
      if (!booking.check_in_date || !booking.check_out_date) return acc;
      const bookingStart = startOfDay(new Date(booking.check_in_date));
      const bookingEnd = startOfDay(new Date(booking.check_out_date));
      const overlapStart = max([bookingStart, normalizedRange.start]);
      const overlapEnd = min([bookingEnd, normalizedRange.end]);
      const nights = differenceInCalendarDays(overlapEnd, overlapStart) || 1;
      return acc + (nights > 0 ? nights : 0);
    }, 0);
  }, [bookingsInRange, normalizedRange]);

  const upcomingCheckins = useMemo(() => {
    const today = startOfDay(new Date());
    const weekAhead = addDays(today, 7);
    return bookings.filter((booking) => {
      if (!booking.check_in_date) return false;
      const checkIn = startOfDay(new Date(booking.check_in_date));
      return checkIn >= today && checkIn <= weekAhead;
    }).length;
  }, [bookings]);

  const handleMonthShift = (offset: number) => {
    const nextMonth = addMonths(currentMonth, offset);
    setCurrentMonth(nextMonth);
    setRange({
      from: startOfMonth(nextMonth),
      to: endOfMonth(nextMonth),
    });
  };

  const headingSubtitle = useMemo(() => {
    const from = range?.from ? format(range.from, 'd MMM') : '';
    const to = range?.to ? format(range.to, 'd MMM, yyyy') : '';
    if (from && to) return `${from} - ${to}`;
    if (from) return `${from} - ${format(range?.from || new Date(), 'd MMM, yyyy')}`;
    return format(new Date(), 'd MMM, yyyy');
  }, [range]);

  return (
    <>
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-white text-gray-900 dark:from-black dark:via-gray-900 dark:to-black dark:text-white">
      <div className="max-w-6xl mx-auto px-6 pb-24">
        <div className="pt-10 pb-6 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-4xl font-bold leading-tight">Calendar</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">{headingSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="gap-2 rounded-full"
              onClick={() => setShowRangePicker(true)}
            >
              <CalendarIcon className="w-4 h-4" />
              Dates
            </Button>
            <Button variant="outline" className="gap-2 rounded-full" onClick={() => handleMonthShift(-1)}>
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            <Button variant="outline" className="gap-2 rounded-full" onClick={() => handleMonthShift(1)}>
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3 text-gray-800 dark:text-gray-200">
          <div className="space-y-1">
            <div className="text-sm uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Bookings in range
            </div>
            <div className="text-3xl font-bold">{bookingsInRange.length}</div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Across your listings</p>
          </div>
          <div className="space-y-1">
            <div className="text-sm uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Occupied nights
            </div>
            <div className="text-3xl font-bold">{totalNights}</div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Inside selected window</p>
          </div>
          <div className="space-y-1">
            <div className="text-sm uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-2">
              <User className="h-4 w-4" />
              Upcoming check-ins
            </div>
            <div className="text-3xl font-bold">{upcomingCheckins}</div>
            <p className="text-sm text-gray-500 dark:text-gray-400">Within the next week</p>
          </div>
        </div>

        <div className="mt-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-row items-center justify-between">
                <div>
                  <p className="text-lg font-semibold">Monthly view</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Tap a day to see stays that overlap with it
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="icon" className="rounded-full" onClick={() => handleMonthShift(-1)}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" className="rounded-full" onClick={() => handleMonthShift(1)}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="text-lg font-semibold mb-2">
                {format(currentMonth, 'MMMM yyyy')}
              </div>
              <div className="grid grid-cols-7 gap-2 text-xs font-medium text-gray-500 uppercase tracking-wide">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                  <div key={day} className="text-center">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mt-2">
                {daysInMonth.map((day) => {
                  const key = dateToKey(day);
                  const dayBookings = bookingsByDay[key] || [];
                  const dayHasBookings = dayBookings.length > 0;
                  const dayTileClasses = [
                    'rounded-2xl border bg-transparent p-2 flex flex-col gap-1 aspect-square sm:aspect-auto sm:min-h-[110px] overflow-hidden transition-colors',
                    dayHasBookings
                      ? 'border-orange-200 dark:border-orange-700/50 bg-orange-50/80 dark:bg-orange-900/20 ring-1 ring-orange-200/70 dark:ring-orange-800/70 cursor-pointer'
                      : 'border-gray-100 dark:border-white/5',
                  ].join(' ');

                  const handleDayClick = () => {
                    if (!dayHasBookings) return;
                    setActiveDay(day);
                    setActiveDayBookings(dayBookings);
                    setShowBookingSheet(true);
                  };

                  return (
                    <div
                      key={key}
                      className={dayTileClasses}
                      onClick={handleDayClick}
                    >
                      <div className="flex h-full items-center justify-center">
                        <span className="text-base font-semibold">{format(day, 'd')}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-lg font-semibold">Upcoming stays</p>
              {loading && (
                <div className="flex items-center justify-center py-10 text-gray-500 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading calendar...
                </div>
              )}

              {!loading && bookingsInRange.length === 0 && (
                <div className="text-gray-500 dark:text-gray-400 py-8 text-center">
                  No bookings found in this window.
                </div>
              )}

              {!loading &&
                bookingsInRange.map((booking) => {
                  const propertyTitle =
                    booking.property?.property_name ||
                    booking.property?.title ||
                    'Listing';
                  const subtitle =
                    booking.property?.full_address_display || booking.property?.city || '';

                  return (
                    <div
                      key={booking.id}
                      className="rounded-2xl border border-gray-100 dark:border-white/5 bg-transparent p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{propertyTitle}</p>
                          <p className="text-lg font-semibold">{getGuestName(booking)}</p>
                        </div>
                        <Badge className={getStatusPillClass(booking.status)}>
                          {booking.status ? booking.status.replace('_', ' ') : 'Booked'}
                        </Badge>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3 text-sm">
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                          <CalendarIcon className="w-4 h-4" />
                          <div>
                            <p className="text-xs text-gray-500">Check-in</p>
                            <p className="font-medium">
                              {booking.check_in_date
                                ? format(new Date(booking.check_in_date), 'd MMM, yyyy')
                                : '--'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                          <CalendarIcon className="w-4 h-4" />
                          <div>
                            <p className="text-xs text-gray-500">Check-out</p>
                            <p className="font-medium">
                              {booking.check_out_date
                                ? format(new Date(booking.check_out_date), 'd MMM, yyyy')
                                : '--'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
                          <MapPin className="w-4 h-4" />
                          <div>
                            <p className="text-xs text-gray-500">Location</p>
                            <p className="font-medium line-clamp-1">
                              {subtitle || 'Not provided'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>

    {/* Floating quick actions trigger in top-right */}
    <div className="fixed top-[3.5rem] right-6 z-40">
      <Button
        variant="ghost"
        size="icon"
        className="p-2 hover:bg-transparent rounded-full"
        onClick={() => setShowQuickActions(true)}
      >
        <Ellipsis className="w-6 h-6" />
      </Button>
    </div>

    {showQuickActions && (
      <>
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity"
          onClick={() => setShowQuickActions(false)}
        />
        <div
          className="fixed bottom-0 left-0 right-0 z-50 rounded-3xl shadow-2xl overflow-hidden transition-transform duration-300"
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}
        >
          <div className="backdrop-blur-md bg-white/85 dark:bg-gray-900/90 px-6 pb-6 pt-4">
            <div className="flex justify-center pb-4">
              <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
            </div>
            <h2 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Quick actions</h2>
            <div className="grid grid-cols-4 gap-3 text-sm text-gray-800 dark:text-gray-200">
              <button
                className="flex flex-col items-center gap-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2"
                onClick={() => setShowQuickActions(false)}
              >
                <Bookmark className="w-6 h-6" />
                <span>Today</span>
              </button>
              <button
                className="flex flex-col items-center gap-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2 text-rose-500"
                onClick={() => setShowQuickActions(false)}
              >
                <CalendarIcon className="w-6 h-6" />
                <span className="font-semibold">Calendar</span>
              </button>
              <button
                className="flex flex-col items-center gap-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2"
                onClick={() => {
                  setShowQuickActions(false);
                  router.push('/my-listings');
                }}
              >
                <LayoutGrid className="w-6 h-6" />
                <span>Listings</span>
              </button>
              <button
                className="flex flex-col items-center gap-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2"
                onClick={() => setShowQuickActions(false)}
              >
                <MessageSquare className="w-6 h-6" />
                <span>Messages</span>
              </button>
              <button
                className="flex flex-col items-center gap-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 p-2"
                onClick={() => {
                  setShowQuickActions(false);
                  router.push('/dashboard');
                }}
              >
                <MenuIcon className="w-6 h-6" />
                <span>Menu</span>
              </button>
            </div>
          </div>
        </div>
      </>
    )}

    {showRangePicker && (
      <>
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50"
          onClick={() => setShowRangePicker(false)}
        />
        <div className="fixed inset-x-4 top-20 z-50 max-w-3xl mx-auto">
          <div className="rounded-3xl border border-gray-200 dark:border-white/10 bg-white/90 dark:bg-black/90 shadow-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-lg font-semibold">Select date range</p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="rounded-full"
                  onClick={() => {
                    setRange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) });
                    setShowRangePicker(false);
                  }}
                >
                  This month
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  onClick={() => setShowRangePicker(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <Calendar
              mode="range"
              numberOfMonths={2}
              selected={range}
              onSelect={(value) => {
                const nextRange =
                  value || { from: startOfMonth(new Date()), to: endOfMonth(new Date()) };
                setRange(nextRange);
                if (nextRange?.from && nextRange?.to) {
                  setShowRangePicker(false);
                }
              }}
              className="rounded-2xl border border-gray-100 dark:border-white/5 bg-transparent"
            />
          </div>
        </div>
      </>
    )}

    {showBookingSheet && activeDay && (
      <>
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity"
          onClick={() => setShowBookingSheet(false)}
        />
        <div
          className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl shadow-2xl overflow-hidden transition-transform duration-300"
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 20px)' }}
        >
          <div className="backdrop-blur-md bg-white/90 dark:bg-gray-900/95 px-6 pb-6 pt-4 max-h-[70vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Bookings on</p>
                <p className="text-lg font-semibold">
                  {format(activeDay, 'EEE, d MMM yyyy')}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowBookingSheet(false)}
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <div className="space-y-3">
              {activeDayBookings.map((booking) => {
                const propertyTitle =
                  booking.property?.property_name ||
                  booking.property?.title ||
                  'Listing';
                const subtitle =
                  booking.property?.full_address_display || booking.property?.city || '';

                return (
                  <div
                    key={booking.id}
                    className="rounded-2xl border border-orange-200 dark:border-orange-800/60 bg-orange-50/60 dark:bg-orange-900/15 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          {propertyTitle}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {getGuestName(booking)}
                        </p>
                      </div>
                      <Badge className={getStatusPillClass(booking.status)}>
                        {booking.status ? booking.status.replace('_', ' ') : 'Booked'}
                      </Badge>
                    </div>

                    <div className="mt-2 space-y-1 text-xs text-gray-700 dark:text-gray-200">
                      <div className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4" />
                        <span>
                          {booking.check_in_date
                            ? format(new Date(booking.check_in_date), 'd MMM')
                            : '--'}{' '}
                          →{' '}
                          {booking.check_out_date
                            ? format(new Date(booking.check_out_date), 'd MMM')
                            : '--'}
                        </span>
                      </div>
                      {subtitle && (
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          <span className="line-clamp-1">{subtitle}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {activeDayBookings.length === 0 && (
                <div className="text-center text-sm text-gray-500 py-8">
                  No bookings for this day
                </div>
              )}
            </div>
          </div>
        </div>
      </>
    )}
    </>
  );
}

