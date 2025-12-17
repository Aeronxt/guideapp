'use client';

import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Search,
  LayoutGrid,
  Plus,
  Bookmark,
  Calendar,
  MessageSquare,
  ArrowLeft,
  Link as LinkIcon,
  Copy,
  Share2,
  Home,
  X,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import PropertyModal from '@/property/addnewmodalfullscreen';
import { MobileCreatePropertyBookingLinkModal } from '@/app/components/property-booking-links/MobileCreatePropertyBookingLinkModal';

type PropertyRow = {
  id: string;
  title?: string;
  property_name?: string;
  status?: string;
  primary_image?: string;
  images?: string[] | null;
  city?: string;
  full_address_display?: string;
  owner_id?: string;
  user_id?: string;
  brand_id?: string;
};

type BookingRow = {
  property_id: string;
  status?: string;
  check_in_status?: string;
  check_in_date?: string;
  check_out_date?: string;
};

const StatusPill = ({ label = 'In progress' }: { label?: string }) => (
  <div className="inline-flex items-center gap-2 bg-white text-gray-900 rounded-full px-4 py-2 text-sm font-semibold shadow-sm">
    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
    <span className="leading-none">{label}</span>
  </div>
);

const PlaceholderCard = ({ keyId }: { keyId: number }) => (
  <div
    key={keyId}
    className="bg-gray-200 rounded-[28px] overflow-hidden border border-white/5 shadow-sm animate-pulse"
  >
    <div className="px-5 pt-4">
      <div className="inline-flex items-center gap-2 bg-white text-gray-900 rounded-full px-4 py-2 text-sm font-semibold shadow-sm">
        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
        <span className="leading-none">In progress</span>
      </div>
    </div>
    <div className="h-64 bg-gray-300" />
    <div className="px-5 py-5 space-y-2">
      <div className="h-5 bg-white/80 rounded-full w-1/2" />
      <div className="h-4 bg-white/70 rounded-full w-1/3" />
    </div>
  </div>
);

export default function MyListingsPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [properties, setProperties] = useState<PropertyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingsMap, setBookingsMap] = useState<Record<string, BookingRow[]>>({});
  const [showSearch, setShowSearch] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyRow | null>(null);
  const [filterToday, setFilterToday] = useState(false);
  const [showChatHelp, setShowChatHelp] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{id: string; text: string; sender: 'user' | 'support' | 'system'; timestamp: Date}>>([]);
  const [hasAssistantReplied, setHasAssistantReplied] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [portalMounted, setPortalMounted] = useState(false);
  const [showBookingLinkModal, setShowBookingLinkModal] = useState(false);
  const [showViewBookingLinksModal, setShowViewBookingLinksModal] = useState(false);
  const [bookingLinks, setBookingLinks] = useState<any[]>([]);
  const [loadingBookingLinks, setLoadingBookingLinks] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const fetchProperties = useCallback(async () => {
    if (!user && !profile) {
      setLoading(false);
      setProperties([]);
      return;
    }

    try {
      setLoading(true);
      let query = supabase
        .from('properties')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(25);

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
    } finally {
      setLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    fetchProperties();
  }, [fetchProperties]);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!properties.length) return;

      const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
      const propertyIds = properties.map((p) => p.id);

      // Fetch bookings that overlap with today, excluding cancelled bookings
      // A booking overlaps with today if: check_in_date <= today AND check_out_date >= today
      const { data, error } = await supabase
        .from('property_bookings')
        .select('property_id,status,check_in_status,check_in_date,check_out_date')
        .in('property_id', propertyIds)
        .lte('check_in_date', today)
        .gte('check_out_date', today)
        .neq('status', 'cancelled'); // Exclude cancelled bookings at database level

      if (error) {
        console.error('Failed to load bookings', error);
        setBookingsMap({});
        return;
      }

      // Filter out cancelled bookings (in case the database query didn't catch all variations)
      const activeBookings = (data as BookingRow[]).filter(
        (row) => row.status?.toLowerCase() !== 'cancelled'
      );

      const grouped: Record<string, BookingRow[]> = {};
      activeBookings.forEach((row) => {
        if (!grouped[row.property_id]) grouped[row.property_id] = [];
        grouped[row.property_id].push(row);
      });
      setBookingsMap(grouped);
    };

    fetchBookings();
  }, [properties]);

  const getOccupancyLabel = (propertyId: string) => {
    const bookings = bookingsMap[propertyId];
    if (!bookings || bookings.length === 0) return 'Vacant';

    // If any booking is checked in today
    const occupied = bookings.find(
      (b) =>
        b.check_in_status === 'checked_in' ||
        b.status === 'checked_in'
    );
    if (occupied) return 'Occupied';

    // Booked starting today but not checked in
    const today = new Date().toISOString().slice(0, 10);
    const startsToday = bookings.find((b) => b.check_in_date === today);
    if (startsToday) return 'Awaiting Check in';

    // Otherwise vacant
    return 'Vacant';
  };

  const timeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(
        new Date()
      ),
    []
  );

  const filteredProperties = useMemo(() => {
    let filtered = properties;

    // Filter by "today" - show only properties with active bookings today (exclude vacant and cancelled)
    if (filterToday) {
      filtered = filtered.filter((p) => {
        const bookings = bookingsMap[p.id];
        // Only show properties that have active (non-cancelled) bookings today
        if (!bookings || bookings.length === 0) {
          return false; // No bookings = vacant, exclude
        }
        
        // Double-check: ensure all bookings are not cancelled
        const hasActiveBookings = bookings.some(
          (b) => b.status?.toLowerCase() !== 'cancelled'
        );
        
        return hasActiveBookings;
      });
    }

    // Filter by search term
    const term = searchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter((p) => {
        const title = (p.title || p.property_name || '').toLowerCase();
        const subtitle = (p.full_address_display || p.city || '').toLowerCase();
        return title.includes(term) || subtitle.includes(term);
      });
    }

    return filtered;
  }, [properties, searchTerm, filterToday, bookingsMap]);

  const handleOpenPropertyModal = () => {
    setEditingProperty(null);
    setShowPropertyModal(true);
    setShowQuickActions(false);
  };

  const handleEditProperty = (property: PropertyRow) => {
    setEditingProperty(property);
    setShowPropertyModal(true);
  };

  const handlePropertySuccess = async () => {
    await fetchProperties();
    setShowPropertyModal(false);
    setEditingProperty(null);
  };

  const handleClosePropertyModal = () => {
    setShowPropertyModal(false);
    setEditingProperty(null);
  };

  // Mount portal on client side
  useEffect(() => {
    setPortalMounted(true);
  }, []);

  // Fetch booking links
  const fetchBookingLinks = useCallback(async () => {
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
  }, [profile?.brand_id, toast]);

  useEffect(() => {
    if (showViewBookingLinksModal) {
      fetchBookingLinks();
    }
  }, [showViewBookingLinksModal, fetchBookingLinks]);

  const copyBookingLink = async (linkUrl: string, linkId: string) => {
    try {
      await navigator.clipboard.writeText(linkUrl);
      setCopiedLinkId(linkId);
      toast({
        title: 'Copied!',
        description: 'Link copied to clipboard',
      });
      setTimeout(() => setCopiedLinkId(null), 2000);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to copy link',
        variant: 'destructive'
      });
    }
  };

  const shareBookingLink = async (linkUrl: string, propertyName: string) => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Booking Link - ${propertyName || 'Property'}`,
          text: `Book your stay: ${propertyName || 'Property'}`,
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
  };

  // Load previous chat messages when chat is opened
  useEffect(() => {
    const loadPreviousMessages = async () => {
      if (!showChatHelp || !user || !profile?.brand_id) {
        return;
      }

      try {
        const fortyEightHoursAgo = new Date();
        fortyEightHoursAgo.setHours(fortyEightHoursAgo.getHours() - 48);

        const { data: previousMessages, error } = await supabase
          .from('realtime_messaging')
          .select('*')
          .eq('brand_id', String(profile.brand_id))
          .eq('user_id', String(user.id))
          .gte('created_at', fortyEightHoursAgo.toISOString())
          .order('created_at', { ascending: true });

        if (error) {
          console.error('Error loading previous messages:', error);
          setChatMessages([]);
          setHasAssistantReplied(false);
          setChatInput('');
          return;
        }

        if (previousMessages && previousMessages.length > 0) {
          const loadedMessages: Array<{id: string; text: string; sender: 'user' | 'support' | 'system'; timestamp: Date}> = [];
          
          previousMessages.forEach((msg) => {
            if (msg.message_text_from_user) {
              loadedMessages.push({
                id: msg.id + '_user',
                text: msg.message_text_from_user,
                sender: 'user',
                timestamp: new Date(msg.created_at)
              });
            }

            if (msg.message_text_from_agent) {
              loadedMessages.push({
                id: msg.id + '_agent',
                text: msg.message_text_from_agent,
                sender: 'support',
                timestamp: new Date(msg.updated_at || msg.created_at)
              });
            }
          });

          loadedMessages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
          setChatMessages(loadedMessages);
          
          const hasAgentMessages = previousMessages.some(msg => msg.message_text_from_agent);
          setHasAssistantReplied(hasAgentMessages);
        } else {
          setChatMessages([]);
          setHasAssistantReplied(false);
        }
        
        setChatInput('');
      } catch (error) {
        console.error('Exception loading previous messages:', error);
        setChatMessages([]);
        setHasAssistantReplied(false);
        setChatInput('');
      }
    };

    if (showChatHelp) {
      loadPreviousMessages();
    }
  }, [showChatHelp, user, profile?.brand_id]);

  const handleChatInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);
  };

  const handleSendMessage = useCallback(async () => {
    if (!chatInput.trim()) return;

    if (!user || !profile?.brand_id) {
      toast({
        title: "Error",
        description: "Unable to send message. Please refresh the page and try again.",
        variant: "destructive",
      });
      return;
    }

    const audio = new Audio('/happy-pop-1-185286.mp3');
    audio.play().catch((error) => {
      console.log('Audio play failed:', error);
    });

    const userMessage = {
      id: Date.now().toString(),
      text: chatInput.trim(),
      sender: 'user' as const,
      timestamp: new Date(),
    };

    setChatMessages((prev) => [...prev, userMessage]);
    const messageText = chatInput.trim();
    setChatInput('');

    let insertedRowId: string | null = null;
    try {
      const messageData = {
        brand_id: String(profile.brand_id),
        user_id: String(user.id),
        message_text_from_user: messageText,
        message_text_from_agent: null
      };

      const { data: insertedData, error: insertError } = await supabase
        .from('realtime_messaging')
        .insert([messageData])
        .select('id')
        .single();

      if (insertError) {
        console.error('Error inserting user message:', insertError);
        toast({
          title: "Error",
          description: "Failed to save message. Please try again.",
          variant: "destructive",
        });
      } else {
        insertedRowId = insertedData?.id || null;
      }
    } catch (error) {
      console.error('Exception saving user message:', error);
      toast({
        title: "Error",
        description: "Failed to save message. Please try again.",
        variant: "destructive",
      });
    }

    if (!hasAssistantReplied) {
      setHasAssistantReplied(true);
      
      setTimeout(async () => {
        const supportMessageText = "Thank you for your message! Our support team will get back to you shortly. How can we assist you today?";
        const supportMessage = {
          id: (Date.now() + 1).toString(),
          text: supportMessageText,
          sender: 'support' as const,
          timestamp: new Date(),
        };
        setChatMessages((prev) => [...prev, supportMessage]);
        
        if (insertedRowId) {
          try {
            const { error: updateError } = await supabase
              .from('realtime_messaging')
              .update({
                message_text_from_agent: supportMessageText
              })
              .eq('id', insertedRowId);

            if (updateError) {
              console.error('Error updating agent message:', updateError);
            }
          } catch (error) {
            console.error('Error saving agent message:', error);
          }
        }
        
        const receiveAudio = new Audio('/happy-message-ping-351298.mp3');
        receiveAudio.play().catch((error) => {
          console.log('Receive audio play failed:', error);
        });
        
        setTimeout(() => {
          const connectingMessage = {
            id: (Date.now() + 2).toString(),
            text: "Connecting to a Spensit Agent",
            sender: 'system' as const,
            timestamp: new Date(),
          };
          setChatMessages((prev) => [...prev, connectingMessage]);
          
          setTimeout(() => {
            const volumeMessage = {
              id: (Date.now() + 3).toString(),
              text: "We are currently experiencing a high volume of messages. We thank you for your patience.",
              sender: 'system' as const,
              timestamp: new Date(),
            };
            setChatMessages((prev) => [...prev, volumeMessage]);
          }, 3000);
        }, 500);
      }, 1000);
    }
  }, [chatInput, hasAssistantReplied, user, profile?.brand_id, toast]);

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    const isInputFocused = document.activeElement === chatInputRef.current;
    
    if (chatMessagesEndRef.current && !isInputFocused) {
      const timeoutId = setTimeout(() => {
        if (chatMessagesEndRef.current && document.activeElement !== chatInputRef.current) {
          chatMessagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [chatMessages]);

  // Prevent body scroll when chat modal is open
  useEffect(() => {
    if (showChatHelp) {
      // Save current scroll position
      const scrollY = window.scrollY;
      
      // Lock body scroll
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      
      return () => {
        // Restore scroll position when modal closes
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [showChatHelp]);

  const renderCard = (property: PropertyRow) => {
    const statusLabel = getOccupancyLabel(property.id);
    const subtitle = property.full_address_display || property.city || '';
    const title = property.title || property.property_name || 'Untitled property';
    const imageList = Array.isArray(property.images) ? property.images : [];
    const imageUrl = property.primary_image || imageList[0];

    return (
      <div key={property.id} className="rounded-[28px] overflow-hidden">
        <div 
          className="relative h-72 rounded-[28px] bg-gray-200 dark:bg-white/5 overflow-hidden cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
          onClick={() => handleEditProperty(property)}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-200 to-gray-100 dark:from-white/10 dark:to-white/5" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/0" />
          <div className="absolute top-4 left-4">
            <StatusPill label={statusLabel} />
          </div>
          <div className="absolute left-4 right-4 bottom-4">
            <p className="text-xl font-semibold text-white drop-shadow-sm">
              {title}
            </p>
            {subtitle && (
              <p className="text-sm text-white/90 mt-1 drop-shadow-sm">{subtitle}</p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-black dark:text-white pb-28 transition-colors">
      <div className="px-6 pt-10">
        <div className="flex items-center justify-between">
          <div />
          <div className="flex items-center gap-4">
            <button onClick={() => setShowSearch((v) => !v)}>
              <Search className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <button onClick={() => setShowQuickActions(true)}>
              <LayoutGrid className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <button onClick={handleOpenPropertyModal} aria-label="Add property">
              <Plus className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="mt-4">
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search properties..."
              className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 dark:border-white/10 dark:bg-black dark:text-white dark:focus:ring-rose-400"
            />
          </div>
        )}

        <div className="mt-8">
          <h1 className="text-4xl font-bold leading-tight">My Properties</h1>
        </div>

        <div className="mt-6 space-y-8">
          {loading && (
            <>
              <PlaceholderCard keyId={1} />
              <PlaceholderCard keyId={2} />
            </>
          )}

          {!loading && filteredProperties.length === 0 && (
            <div className="text-center text-gray-500 dark:text-gray-400 py-10">
              {filterToday 
                ? 'No properties have bookings today.' 
                : 'No properties yet. Add your first listing to get started.'}
            </div>
          )}

          {!loading && filteredProperties.map(renderCard)}
        </div>
      </div>

      <AnimatePresence>
        {showQuickActions && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setShowQuickActions(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ 
                type: 'spring', 
                damping: 25, 
                stiffness: 300,
                mass: 0.8
              }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl shadow-2xl overflow-hidden bg-white/85 dark:bg-gray-900/90"
            >
              <div className="backdrop-blur-md px-6 pt-4" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' }}>
                <div className="flex justify-center pb-4">
                  <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
                </div>
                <h2 className="text-3xl font-bold mb-4 text-gray-900 dark:text-white">Quick actions</h2>
                <div className="grid grid-cols-4 gap-3 text-sm text-gray-800 dark:text-gray-200 pb-6">
                  <button
                    className={`flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2 ${filterToday ? 'text-rose-500' : ''}`}
                    onClick={() => {
                      setFilterToday(!filterToday);
                      setShowQuickActions(false);
                    }}
                  >
                    <Bookmark className="w-6 h-6" />
                    <span className={filterToday ? 'font-semibold' : ''}>Today</span>
                  </button>
                  <button
                    className="flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2"
                    onClick={() => {
                      setShowQuickActions(false);
                      router.push('/calendar');
                    }}
                  >
                    <Calendar className="w-6 h-6" />
                    <span>Calendar</span>
                  </button>
                  <button
                    className="flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2 text-rose-500"
                    onClick={() => setShowQuickActions(false)}
                  >
                    <LayoutGrid className="w-6 h-6" />
                    <span className="font-semibold">Listings</span>
                  </button>
                  <button
                    className="flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2"
                    onClick={() => {
                      setShowBookingLinkModal(true);
                      setShowQuickActions(false);
                    }}
                  >
                    <Calendar className="w-6 h-6" />
                    <span>Booking link</span>
                  </button>
                  <button
                    className="flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2"
                    onClick={() => {
                      setShowViewBookingLinksModal(true);
                      setShowQuickActions(false);
                    }}
                  >
                    <LinkIcon className="w-6 h-6" />
                    <span>View links</span>
                  </button>
                  <button
                    className="flex flex-col items-center gap-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 p-2"
                    onClick={() => {
                      setShowChatHelp(true);
                      setShowQuickActions(false);
                    }}
                  >
                    <MessageSquare className="w-6 h-6" />
                    <span>Messages</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <PropertyModal
        isOpen={showPropertyModal}
        onClose={handleClosePropertyModal}
        onSuccess={handlePropertySuccess}
        property={editingProperty}
      />

      <MobileCreatePropertyBookingLinkModal
        isOpen={showBookingLinkModal}
        onClose={() => setShowBookingLinkModal(false)}
        onSuccess={() => {
          setShowBookingLinkModal(false);
          fetchBookingLinks();
          toast({
            title: 'Success',
            description: 'Booking link created successfully',
          });
        }}
      />

      {/* View Booking Links Modal */}
      <AnimatePresence>
        {showViewBookingLinksModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
              onClick={() => setShowViewBookingLinksModal(false)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ 
                type: 'spring', 
                damping: 25, 
                stiffness: 300,
                mass: 0.8
              }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl shadow-2xl overflow-hidden bg-white dark:bg-gray-900"
              style={{ 
                maxHeight: '90vh',
                paddingBottom: 'max(env(safe-area-inset-bottom), 24px)' 
              }}
            >
            <div className="backdrop-blur-md bg-white dark:bg-gray-900 px-6 pb-6 pt-4">
              <div className="flex justify-center pb-4">
                <div className="w-12 h-1.5 bg-gray-300 dark:bg-gray-600 rounded-full" />
              </div>
              <div className="mb-4">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Booking Links</h2>
              </div>

              <div className="flex-1 overflow-y-auto max-h-[calc(90vh-120px)]">
                {loadingBookingLinks ? (
                  <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white mx-auto mb-2"></div>
                    <p>Loading booking links...</p>
                  </div>
                ) : bookingLinks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500 dark:text-gray-400">
                    <LinkIcon className="h-12 w-12 mb-3 text-gray-300 dark:text-gray-600" />
                    <p className="text-lg font-medium mb-2">No booking links</p>
                    <p className="text-sm text-center mb-4">Create your first booking link to get started</p>
                    <button
                      onClick={() => {
                        setShowViewBookingLinksModal(false);
                        setShowBookingLinkModal(true);
                      }}
                      className="px-6 py-3 bg-rose-500 text-white rounded-full font-semibold hover:bg-rose-600 transition-colors"
                    >
                      Create Booking Link
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookingLinks.map((link) => {
                      const property = link.properties || {};
                      const linkUrl = link.link_url || `https://spenspay.spensit.com/stay/${profile?.brand_id}/${link.id}`;
                      
                      return (
                        <div key={link.id} className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 border border-gray-200 dark:border-gray-700">
                          <div className="flex items-start gap-3 mb-3">
                            {property.primary_image ? (
                              <img 
                                src={property.primary_image} 
                                alt={property.property_name || 'Property'} 
                                className="w-14 h-14 rounded-xl object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-gray-200 dark:bg-gray-700 flex items-center justify-center shrink-0">
                                <Home className="w-7 h-7 text-gray-400 dark:text-gray-500" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h4 className="text-base font-bold text-gray-900 dark:text-white truncate">
                                {property.property_name || 'Unknown Property'}
                              </h4>
                              {(property.city || property.country) && (
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 truncate">
                                  {property.city}{property.country && `, ${property.country}`}
                                </p>
                              )}
                              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                                {link.payment_timing && Array.isArray(link.payment_timing) && link.payment_timing.length > 0 && (
                                  <>
                                    {link.payment_timing.map((timing: string, idx: number) => (
                                      <span key={idx} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full">
                                        {timing === 'pay_upfront_online' ? 'Pay Online' : 'Pay at Property'}
                                      </span>
                                    ))}
                                  </>
                                )}
                                {link.cancellation_policy_type && (
                                  <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded-full">
                                    {link.cancellation_policy_type === 'free_cancel' 
                                      ? `Free Cancel (${link.cancellation_free_days || 0}d)`
                                      : 'No Refund'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="mb-3 p-3 bg-white dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600">
                            <div className="flex items-center gap-2">
                              <LinkIcon className="w-4 h-4 text-gray-400 dark:text-gray-400 shrink-0" />
                              <span className="text-xs font-mono text-gray-600 dark:text-gray-300 truncate flex-1">{linkUrl}</span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => copyBookingLink(linkUrl, link.id)}
                              className={`flex-1 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2 ${
                                copiedLinkId === link.id ? 'text-green-600 dark:text-green-400' : ''
                              }`}
                            >
                              {copiedLinkId === link.id ? (
                                <>
                                  <Check size={16} />
                                  <span>Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={16} />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => shareBookingLink(linkUrl, property.property_name || 'Property')}
                              className="flex-1 bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-sm font-semibold py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors flex items-center justify-center gap-2"
                            >
                              <Share2 size={16} />
                              <span>Share</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Chat Help Modal */}
      {portalMounted && typeof window !== 'undefined' && createPortal(
        <AnimatePresence>
          {showChatHelp && (
            <>
              {/* Backdrop to prevent background interaction */}
              <motion.div
                key="chat-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-black/50 backdrop-blur-sm"
                style={{ 
                  zIndex: 10004,
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100vh',
                }}
                onClick={() => setShowChatHelp(false)}
                onTouchMove={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onWheel={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
              <motion.div
                key="chat-help-modal"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 bg-white dark:bg-black flex flex-col overscroll-none"
                style={{ 
                  zIndex: 10005,
                  position: 'fixed',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  width: '100vw',
                  height: '100vh',
                  overflow: 'hidden',
                  touchAction: 'none'
                }}
                onTouchMove={(e) => {
                  e.stopPropagation();
                }}
                onWheel={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => e.stopPropagation()}
              >
              {/* Header */}
              <div className="flex items-center justify-between px-4 pb-4 pt-safe pt-6 bg-white dark:bg-black relative z-10">
                <button
                  onClick={() => setShowChatHelp(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5 text-black dark:text-white" />
                </button>
                <div className="flex-1 flex flex-col items-center">
                  <h1 className="text-xl font-bold text-black dark:text-white">Premium Support</h1>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Helping you 24/7</p>
                </div>
                <div className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                  <Image 
                    src="/Black and Green Typographical Green Energy Logo (1).png" 
                    alt="Logo" 
                    width={40} 
                    height={40} 
                    className="object-contain"
                  />
                </div>
              </div>

              {/* Messages Container */}
              <div 
                className="flex-1 overflow-y-auto bg-white dark:bg-black overscroll-contain relative z-10"
                style={{ 
                  WebkitOverflowScrolling: 'touch',
                  overscrollBehavior: 'contain'
                }}
                onTouchMove={(e) => {
                  e.stopPropagation();
                }}
                onWheel={(e) => {
                  e.stopPropagation();
                }}
              >
                {chatMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center px-4">
                    <div className="w-20 h-20 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800 mb-6 overflow-hidden">
                      <Image 
                        src="/Black and Green Typographical Green Energy Logo (1).png" 
                        alt="Logo" 
                        width={80} 
                        height={80} 
                        className="object-contain"
                      />
                    </div>
                    <h3 className="text-lg font-bold text-black dark:text-white mb-2">Premium support</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                      Have a question? Our team is ready to chat, 24/7.
                    </p>
                  </div>
                ) : (
                  <div className="px-4 py-4">
                    {/* Date Separator */}
                    <div className="flex justify-center mb-4">
                      <span className="text-xs text-gray-400">Today</span>
                    </div>
                    
                    {/* Messages */}
                    <div className="space-y-3">
                      {chatMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`flex ${message.sender === 'user' ? 'justify-end' : message.sender === 'system' ? 'justify-center' : 'justify-start'}`}
                        >
                          {message.sender === 'system' ? (
                            <div className="text-center">
                              <p className="text-xs text-gray-400">{message.text}</p>
                            </div>
                          ) : message.sender === 'user' ? (
                            <div className="max-w-[80%] relative">
                              <div className="bg-blue-600 text-white rounded-2xl px-4 py-2.5 shadow-sm relative">
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>
                                <p className="text-xs mt-1.5 text-blue-100">
                                  {message.timestamp.toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                                <div 
                                  className="absolute -right-1 bottom-2"
                                  style={{
                                    width: 0,
                                    height: 0,
                                    borderLeft: '8px solid rgb(37 99 235)',
                                    borderTop: '6px solid transparent',
                                    borderBottom: '6px solid transparent',
                                  }}
                                ></div>
                              </div>
                            </div>
                          ) : (
                            <div className="max-w-[80%] relative">
                              <div className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-2xl px-4 py-2.5 shadow-sm relative">
                                <p className="text-xs font-medium text-blue-600 mb-1">Chat assistant</p>
                                <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>
                                <p className="text-xs mt-1.5 text-gray-400">
                                  {message.timestamp.toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </p>
                                <div 
                                  className="absolute -left-1 bottom-2 border-r-8 border-t-[6px] border-b-[6px] border-r-white dark:border-r-gray-800 border-transparent"
                                  style={{
                                    width: 0,
                                    height: 0,
                                  }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div ref={chatMessagesEndRef} />
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div className="px-4 pb-safe pt-4 bg-white dark:bg-black relative z-10" style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px) + 32px, 48px)' }}>
                <div className="flex items-center">
                  <div className="flex-1 relative">
                    <input
                      ref={chatInputRef}
                      type="text"
                      value={chatInput}
                      onChange={handleChatInputChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                          setTimeout(() => {
                            chatInputRef.current?.focus();
                          }, 0);
                        }
                      }}
                      placeholder="Type a message..."
                      className="w-full px-4 py-3 pr-14 bg-gray-100 dark:bg-gray-800 rounded-full text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
                      style={{ minHeight: '48px' }}
                    />
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        if (chatInput.trim()) {
                          handleSendMessage();
                          setTimeout(() => {
                            chatInputRef.current?.focus();
                          }, 0);
                        }
                      }}
                      disabled={!chatInput.trim()}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center disabled:opacity-50"
                      aria-label="Send message"
                    >
                      <Image 
                        src="/message.png" 
                        alt="Send message" 
                        width={20} 
                        height={20} 
                        className="object-contain"
                      />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
            </>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

