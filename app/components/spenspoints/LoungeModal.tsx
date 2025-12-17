'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Search, 
  X, 
  HelpCircle,
  Minus,
  Plus,
  Plane,
  CheckCircle,
  Ticket
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/UnifiedAuthContext';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { toast } from '@/hooks/use-toast';

interface Lounge {
  id: string;
  lounge_name: string;
  airport_name: string;
  airport_code: string;
  city_name: string;
  location: string | null;
  description: string | null;
  visit_duration: number | null;
  price: string;
  currency: string;
  image_urls: string[] | null;
  points_earn: number | null;
  points_to_redeem: number | null;
  directions: string | null;
}

interface Airport {
  airport_name: string;
  airport_code: string;
  city_name: string;
  country_code?: string;
}

interface LoungeOrder {
  id: string;
  brand_id: string;
  user_id: string;
  lounge_name: string;
  qty: number;
  status: string;
  city: string | null;
  lounge_access_id: string | null;
  lounge_access_barcode_url: string | null;
  amount_paid: number;
  created_at: string;
  updated_at: string;
}

interface LoungeModalProps {
  onClose: () => void;
  onHelpClick?: () => void;
}

// Country code to flag emoji mapping
const getCountryFlag = (countryCode: string): string => {
  const flags: Record<string, string> = {
    'AU': '🇦🇺', 'BD': '🇧🇩', 'MY': '🇲🇾', 'SG': '🇸🇬', 'AE': '🇦🇪',
    'US': '🇺🇸', 'GB': '🇬🇧', 'CN': '🇨🇳', 'MV': '🇲🇻', 'NA': '🇳🇦'
  };
  return flags[countryCode] || '🌍';
};

// Get country code from city/airport name (simplified mapping)
const getCountryCode = (cityName: string, airportName: string): string => {
  const cityLower = cityName.toLowerCase();
  const airportLower = airportName.toLowerCase();
  
  if (cityLower.includes('melbourne') || cityLower.includes('sydney') || airportLower.includes('australia')) return 'AU';
  if (cityLower.includes('dhaka') || airportLower.includes('bangladesh')) return 'BD';
  if (cityLower.includes('kuala lumpur') || airportLower.includes('malaysia')) return 'MY';
  if (cityLower.includes('singapore')) return 'SG';
  if (cityLower.includes('dubai') || airportLower.includes('uae')) return 'AE';
  if (cityLower.includes('united states') || airportLower.includes('usa')) return 'US';
  if (cityLower.includes('united kingdom') || airportLower.includes('uk')) return 'GB';
  if (cityLower.includes('china') || cityLower.includes('guangzhou') || airportLower.includes('guangzhou') || airportLower.includes('china')) return 'CN';
  if (cityLower.includes('maldives')) return 'MV';
  if (cityLower.includes('namibia')) return 'NA';
  
  return 'XX';
};

const LoungeModal: React.FC<LoungeModalProps> = ({ onClose, onHelpClick }) => {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [view, setView] = useState<'main' | 'detail' | 'checkout' | 'search' | 'airport-lounges' | 'lounge-orders' | 'lounge-order-detail'>('main');
  const [selectedOrder, setSelectedOrder] = useState<LoungeOrder | null>(null);
  const [selectedLounge, setSelectedLounge] = useState<Lounge | null>(null);
  const [selectedAirport, setSelectedAirport] = useState<Airport | null>(null);
  const [lounges, setLounges] = useState<Lounge[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Airport[]>([]);
  const [savedLounges, setSavedLounges] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [loungeOrders, setLoungeOrders] = useState<LoungeOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Fetch lounges and airports
  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data: loungeData, error: loungeError } = await supabase
          .from('loungeaccess')
          .select('*')
          .order('airport_name');

        if (loungeError) throw loungeError;

        setLounges(loungeData || []);

        // Extract unique airports
        const uniqueAirports = new Map<string, Airport>();
        loungeData?.forEach(lounge => {
          const key = `${lounge.airport_code}-${lounge.airport_name}`;
          if (!uniqueAirports.has(key)) {
            uniqueAirports.set(key, {
              airport_name: lounge.airport_name,
              airport_code: lounge.airport_code,
              city_name: lounge.city_name,
              country_code: getCountryCode(lounge.city_name, lounge.airport_name)
            });
          }
        });

        setAirports(Array.from(uniqueAirports.values()));
        setSearchResults(Array.from(uniqueAirports.values()));
      } catch (error) {
        console.error('Error fetching lounge data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Handle search
  useEffect(() => {
    if (searchQuery.trim() === '') {
      setSearchResults(airports);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = airports.filter(airport =>
      airport.airport_name.toLowerCase().includes(query) ||
      airport.airport_code.toLowerCase().includes(query) ||
      airport.city_name.toLowerCase().includes(query)
    );
    setSearchResults(filtered);
  }, [searchQuery, airports]);

  const handleLoungeClick = (lounge: Lounge) => {
    setSelectedLounge(lounge);
    // If we're not coming from airport-lounges view, clear selectedAirport
    if (view !== 'airport-lounges') {
      // Find the airport for this lounge to enable back navigation
      const loungeAirport = airports.find(a => a.airport_code === lounge.airport_code);
      if (loungeAirport) {
        setSelectedAirport(loungeAirport);
      }
    }
    setView('detail');
  };

  const handleAirportClick = (airport: Airport) => {
    const airportLounges = lounges.filter(
      l => l.airport_code === airport.airport_code
    );
    if (airportLounges.length > 0) {
      setSelectedAirport(airport);
      setView('airport-lounges');
    }
  };

  const getAirportLounges = (airportCode: string): Lounge[] => {
    return lounges.filter(l => l.airport_code === airportCode);
  };

  const toggleSaveLounge = (loungeId: string) => {
    setSavedLounges(prev =>
      prev.includes(loungeId)
        ? prev.filter(id => id !== loungeId)
        : [...prev, loungeId]
    );
  };

  const handleGetLoungePass = () => {
    if (selectedLounge) {
      setView('checkout');
    }
  };

  const getTotalPrice = () => {
    if (!selectedLounge) return 0;
    return parseFloat(selectedLounge.price) * quantity;
  };

  const fetchLoungeOrders = async () => {
    if (!user?.id || !profile?.brand_id) {
      toast({
        title: "Error",
        description: "User or brand information not available.",
        variant: "destructive",
      });
      return;
    }

    setLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from('loungeorder')
        .select('*')
        .eq('user_id', user.id)
        .eq('brand_id', profile.brand_id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setLoungeOrders(data || []);
      setView('lounge-orders');
    } catch (error: any) {
      console.error('Error fetching lounge orders:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch lounge orders.",
        variant: "destructive",
      });
    } finally {
      setLoadingOrders(false);
    }
  };

  const handlePay = async () => {
    // Validate required data
    console.log('handlePay called');
    console.log('selectedLounge:', selectedLounge);
    console.log('user:', user);
    console.log('profile:', profile);
    console.log('quantity:', quantity);
    console.log('totalPrice:', getTotalPrice());

    if (!selectedLounge) {
      toast({
        title: "Error",
        description: "No lounge selected. Please select a lounge first.",
        variant: "destructive",
      });
      return;
    }

    if (!user?.id) {
      toast({
        title: "Error",
        description: "User not authenticated. Please sign in and try again.",
        variant: "destructive",
      });
      return;
    }

    if (!profile?.brand_id) {
      toast({
        title: "Error",
        description: "Brand information not available. Please try again.",
        variant: "destructive",
      });
      return;
    }

    setProcessingPayment(true);

    try {
      const brandId = profile.brand_id;
      const userId = user.id;
      const totalPrice = getTotalPrice();

      console.log('Creating order with:', {
        brand_id: brandId,
        user_id: userId,
        lounge_name: selectedLounge.lounge_name,
        qty: quantity,
        city: selectedLounge.city_name,
        lounge_access_id: selectedLounge.id,
        amount_paid: totalPrice,
      });

      // Create order in loungeorder table
      const { data: orderData, error: orderError } = await supabase
        .from('loungeorder')
        .insert({
          brand_id: brandId,
          user_id: userId,
          lounge_name: selectedLounge.lounge_name,
          qty: quantity,
          status: 'pending',
          city: selectedLounge.city_name,
          lounge_access_id: selectedLounge.id,
          amount_paid: totalPrice,
        })
        .select('id')
        .single();

      if (orderError) {
        console.error('Order creation error:', orderError);
        throw orderError;
      }

      if (!orderData?.id) {
        console.error('No order ID returned:', orderData);
        throw new Error('Failed to create order - no ID returned');
      }

      const orderId = orderData.id;
      setOrderId(orderId);

      console.log('Order created successfully with ID:', orderId);
      console.log('Brand ID:', brandId);
      console.log('User ID:', userId);

      // Construct payment URL
      const paymentUrl = `https://spenspay.spensit.com/loungeorder/${brandId}/${userId}/${orderId}`;
      
      console.log('=== PAYMENT URL ===');
      console.log('Full URL:', paymentUrl);
      console.log('Brand ID:', brandId);
      console.log('User ID:', userId);
      console.log('Order ID:', orderId);
      console.log('Is Native Platform:', Capacitor.isNativePlatform());
      console.log('==================');

      // Verify order was created by checking database
      const { data: verifyOrder, error: verifyError } = await supabase
        .from('loungeorder')
        .select('id')
        .eq('id', orderId)
        .single();

      if (verifyError || !verifyOrder) {
        console.error('⚠️ Order verification failed:', verifyError);
        // Continue anyway - order might still be created
      } else {
        console.log('✅ Order verified in database');
      }

      // Open browser/in-app view to payment URL immediately
      // Use the most reliable method for each platform
      const openPaymentUrl = () => {
        if (Capacitor.isNativePlatform()) {
          console.log('Attempting to open in native browser...');
          Browser.open({
            url: paymentUrl,
            presentationStyle: 'popover',
            toolbarColor: '#ffffff',
          }).then(() => {
            console.log('✅ Native browser opened successfully');
          }).catch((error: any) => {
            console.error('❌ Capacitor Browser.open failed:', error);
            // Fallback: try window.open
            if (typeof window !== 'undefined') {
              window.open(paymentUrl, '_blank');
            }
          });
        } else {
          console.log('Attempting to open in web browser...');
          if (typeof window !== 'undefined') {
            // Try window.open first (best for web)
            const opened = window.open(paymentUrl, '_blank', 'noopener,noreferrer');
            if (!opened) {
              console.warn('⚠️ window.open blocked, using location.href');
              // If popup blocked, navigate directly
              window.location.href = paymentUrl;
            } else {
              console.log('✅ window.open succeeded');
            }
          }
        }
      };

      // Open immediately
      openPaymentUrl();

      // Set order placed state to show success message
      setOrderPlaced(true);
      setProcessingPayment(false);
      console.log('Payment flow completed successfully');
    } catch (error: any) {
      console.error('Error processing payment:', error);
      toast({
        title: "Error",
        description: error.message || error.details || "Failed to process payment. Please try again.",
        variant: "destructive",
      });
      setProcessingPayment(false);
    }
  };

  // Main view
  if (view === 'main') {
    return (
      <div 
        className="flex flex-col h-full bg-gray-50 dark:bg-black"
        onTouchMove={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 pt-2 pb-4">
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={onClose}
              className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Lounges</h1>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search airport"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setView('search')}
              className="w-full pl-12 pr-4 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 border-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2"
              >
                <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 pb-24"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {/* Nearby airports */}
          <div className="mt-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Nearby airports</h2>
            <div className="space-y-3">
              {airports.slice(0, 5).map((airport, idx) => (
                <motion.button
                  key={`${airport.airport_code}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => handleAirportClick(airport)}
                  className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                    <span className="text-2xl">{getCountryFlag(airport.country_code || 'XX')}</span>
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-gray-900 dark:text-white">{airport.airport_name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">{airport.city_name}, {airport.airport_code}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Help section */}
          <div className="mt-8">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Something wrong?</h2>
            <button 
              onClick={() => {
                if (onHelpClick) {
                  onHelpClick();
                } else {
                  onClose();
                  router.push('/dashboard?help=true');
                }
              }}
              className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <HelpCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <p className="font-semibold text-gray-900 dark:text-white">Get help</p>
            </button>
          </div>
        </div>

        {/* View Lounge Passes Button - Pill Button at Bottom */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gray-50 dark:bg-black z-10 border-t border-gray-100 dark:border-gray-800">
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            whileTap={{ scale: 0.95 }}
            onClick={fetchLoungeOrders}
            disabled={loadingOrders}
            className="w-full py-3 px-6 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
          >
            <Ticket className="w-5 h-5" />
            {loadingOrders ? 'Loading...' : 'View lounge passes'}
          </motion.button>
        </div>
      </div>
    );
  }

  // Search view
  if (view === 'search') {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" />
            <input
              type="text"
              placeholder="Search airport"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              className="w-full pl-12 pr-12 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 border-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:focus:ring-gray-600"
            />
            <button
              onClick={() => {
                setSearchQuery('');
                setView('main');
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2"
            >
              <X className="w-5 h-5 text-gray-400 dark:text-gray-500" />
            </button>
          </div>
        </div>

        {/* Search Results */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-500 dark:text-gray-400">Loading...</p>
            </div>
          ) : (
            <div className="space-y-3 mt-4">
              {searchResults.map((airport, idx) => (
                <motion.button
                  key={`${airport.airport_code}-${idx}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  onClick={() => {
                    handleAirportClick(airport);
                  }}
                  className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                    <span className="text-2xl">{getCountryFlag(airport.country_code || 'XX')}</span>
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-gray-900 dark:text-white">{airport.airport_name}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {airport.city_name}, {airport.country_code || 'Unknown'} • {airport.airport_code}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Airport lounges view - shows all lounges for a selected airport
  if (view === 'airport-lounges' && selectedAirport) {
    const airportLounges = getAirportLounges(selectedAirport.airport_code);

    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                setSelectedAirport(null);
                setView('main');
              }}
              className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white line-clamp-2">
                {selectedAirport.airport_name}
              </h1>
              {selectedAirport.city_name && (
                <p className="text-sm text-gray-600 dark:text-gray-400">{selectedAirport.city_name}, {selectedAirport.airport_code}</p>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 pb-24"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <div className="mt-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Available Lounges ({airportLounges.length})
            </h2>
            <div className="space-y-3">
              {airportLounges.map((lounge) => {
                const mainImage = lounge.image_urls && lounge.image_urls.length > 0
                  ? lounge.image_urls[0]
                  : null;

                return (
                  <button
                    key={lounge.id}
                    onClick={() => handleLoungeClick(lounge)}
                    className="w-full bg-white dark:bg-gray-800 rounded-2xl overflow-hidden flex items-center gap-4 p-0"
                  >
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={lounge.lounge_name}
                        className="w-24 h-24 object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-24 h-24 bg-gray-100 dark:bg-gray-700 flex-shrink-0" />
                    )}
                    <div className="flex-1 text-left p-4">
                      <h3 className="font-semibold text-gray-900 dark:text-white mb-1">{lounge.lounge_name}</h3>
                      {lounge.location && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{lounge.location}</p>
                      )}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            ${lounge.price} {lounge.currency}
                          </p>
                          {lounge.points_earn && lounge.points_earn > 0 && (
                            <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                              +{lounge.points_earn} pts
                            </span>
                          )}
                        </div>
                        {lounge.visit_duration && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {lounge.visit_duration}h access
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Detail view
  if (view === 'detail' && selectedLounge) {
    const isSaved = savedLounges.includes(selectedLounge.id);
    const mainImage = selectedLounge.image_urls && selectedLounge.image_urls.length > 0
      ? selectedLounge.image_urls[0]
      : null;

    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                if (selectedAirport) {
                  setView('airport-lounges');
                } else {
                  setView('main');
                }
              }}
              className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white flex-1 line-clamp-2">
              {selectedLounge.airport_name}
            </h1>
          </div>
          {selectedLounge.location && (
            <p className="text-gray-600 dark:text-gray-400 ml-14">{selectedLounge.location}</p>
          )}
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 pb-24"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {/* Lounge Card */}
          <div className="mt-6 bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm">
            {mainImage ? (
              <div className="relative w-full h-48">
                <img
                  src={mainImage}
                  alt={selectedLounge.lounge_name}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="relative w-full h-48 bg-gray-100 dark:bg-gray-700">
              </div>
            )}
            <div className="p-4">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {selectedLounge.lounge_name}
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {selectedLounge.description || 'Premium lounge access'}
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Button */}
        <div className="fixed bottom-0 left-0 right-0 p-6">
          <button
            onClick={handleGetLoungePass}
            className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
          >
            Get a lounge pass
          </button>
        </div>
      </div>
    );
  }

  // Checkout view
  if (view === 'checkout' && selectedLounge) {
    const totalPrice = getTotalPrice();

    // Show success message if order is placed
    if (orderPlaced) {
      return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
          {/* Header */}
          <div className="px-6 pt-4 pb-4">
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center"
              >
                <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Order Confirmed</h1>
            </div>
          </div>

          {/* Content */}
          <div 
            className="flex-1 overflow-y-auto px-6 py-6 flex flex-col items-center justify-center"
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 flex flex-col items-center text-center max-w-md">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Order Received</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                We have received your order and you will receive your lounge pass in 24 hours.
              </p>
              <button
                onClick={onClose}
                className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setView('detail')}
              className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Checkout</h1>
          </div>
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 py-6"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {/* Product Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 mb-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
              <Plane className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900 dark:text-white">Lounge entries</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={processingPayment}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center disabled:opacity-50"
              >
                <Minus className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              </button>
              <span className="w-8 text-center font-semibold text-gray-900 dark:text-white">{quantity}</span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                disabled={processingPayment}
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center disabled:opacity-50"
              >
                <Plus className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
            <div className="text-right">
              <p className="font-bold text-gray-900 dark:text-white">
                ${totalPrice.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Important Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 mb-6">
            <h3 className="font-bold text-gray-900 dark:text-white mb-3">Important</h3>
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                ① You can enter any of our lounges with your lounge pass, subject to availability at the time of entry
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                ② You can purchase entries for your guests if they enter with you in the lounge
              </p>
            </div>
          </div>

          {/* Terms */}
          <p className="text-sm text-gray-500 dark:text-gray-400 text-center mb-6">
            By purchasing the pass you agree to our{' '}
            <span className="text-blue-600 dark:text-blue-400 underline">Terms & Conditions.</span>
          </p>
        </div>

        {/* Bottom Button */}
        <div className="p-6">
          <button
            onClick={handlePay}
            disabled={processingPayment}
            className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-full font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {processingPayment ? 'Processing...' : `Pay $${totalPrice.toFixed(2)}`}
          </button>
        </div>
      </div>
    );
  }

  // Lounge Orders view
  if (view === 'lounge-orders') {
    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => setView('main')}
              className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center shadow-sm"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">My Lounge Passes</h1>
          </div>
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 pb-6"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {loadingOrders ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-gray-500 dark:text-gray-400">Loading your lounge passes...</p>
            </div>
          ) : loungeOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
                <Ticket className="w-8 h-8 text-gray-400 dark:text-gray-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No lounge passes yet</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm">
                Purchase a lounge pass to see it here
              </p>
            </div>
          ) : (
            <div className="space-y-3 mt-4">
              {loungeOrders.map((order) => {
                const orderDate = new Date(order.created_at);
                const formattedDate = orderDate.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });

                const getStatusColor = (status: string) => {
                  switch (status.toLowerCase()) {
                    case 'confirmed':
                    case 'completed':
                    case 'paid':
                      return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
                    case 'pending':
                      return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
                    case 'cancelled':
                    case 'refunded':
                      return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
                    default:
                      return 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300';
                  }
                };

                return (
                  <motion.button
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => {
                      setSelectedOrder(order);
                      setView('lounge-order-detail');
                    }}
                    className="w-full bg-white dark:bg-gray-800 rounded-2xl p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                          {order.lounge_name}
                        </h3>
                        {order.city && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            {order.city}
                          </p>
                        )}
                        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                          <span>Qty: {order.qty}</span>
                          <span>•</span>
                          <span>{formattedDate}</span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          ${parseFloat(order.amount_paid.toString()).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    {order.lounge_access_barcode_url && (
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400" />
                          <span>Barcode available</span>
                        </div>
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Lounge Order Detail view
  if (view === 'lounge-order-detail' && selectedOrder) {
    const isPending = selectedOrder.status.toLowerCase() === 'pending';
    const isProcessed = ['confirmed', 'completed', 'paid', 'processed', 'issued'].includes(selectedOrder.status.toLowerCase());
    const orderDate = new Date(selectedOrder.created_at);
    const formattedDate = orderDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-black">
        {/* Header */}
        <div className="px-6 pt-4 pb-4">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                setSelectedOrder(null);
                setView('lounge-orders');
              }}
              className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 flex items-center justify-center"
            >
              <ArrowLeft className="w-5 h-5 text-gray-900 dark:text-white" />
            </button>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white flex-1 line-clamp-2">
              {selectedOrder.lounge_name}
            </h1>
          </div>
        </div>

        {/* Content */}
        <div 
          className="flex-1 overflow-y-auto px-6 pb-6"
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          {/* Order Info Card */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 mb-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400">Order Date</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{formattedDate}</span>
              </div>
              {selectedOrder.city && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500 dark:text-gray-400">Location</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{selectedOrder.city}</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400">Quantity</span>
                <span className="text-sm font-medium text-gray-900 dark:text-white">{selectedOrder.qty}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400">Amount Paid</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  ${parseFloat(selectedOrder.amount_paid.toString()).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-700">
                <span className="text-sm text-gray-500 dark:text-gray-400">Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  selectedOrder.status.toLowerCase() === 'pending' 
                    ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'
                    : ['confirmed', 'completed', 'paid', 'processed', 'issued'].includes(selectedOrder.status.toLowerCase())
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                }`}>
                  {selectedOrder.status.charAt(0).toUpperCase() + selectedOrder.status.slice(1)}
                </span>
              </div>
            </div>
          </div>

          {/* Pending Status */}
          {isPending && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 mb-4"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center mb-4">
                  <Plane className="w-8 h-8 text-yellow-600 dark:text-yellow-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Processing Your Lounge Pass
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  The lounge is processing and will be done in 24 hours. You'll receive your lounge pass once it's ready.
                </p>
              </div>
            </motion.div>
          )}

          {/* Processed Status - Show Barcode */}
          {isProcessed && selectedOrder.lounge_access_barcode_url && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 mb-4"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Your Lounge Pass is Ready
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">
                  Show this barcode at the lounge entrance
                </p>
                {/* Barcode Image */}
                <div className="w-full max-w-sm bg-white dark:bg-gray-700 p-4 rounded-xl">
                  <img
                    src={selectedOrder.lounge_access_barcode_url}
                    alt="Lounge Pass Barcode"
                    className="w-full h-auto object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="text-center py-8 text-gray-500 dark:text-gray-400">Barcode image not available</div>';
                      }
                    }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* Processed but no barcode */}
          {isProcessed && !selectedOrder.lounge_access_barcode_url && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-6 mb-4"
            >
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Order Confirmed
                </h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Your lounge pass has been processed. The barcode will be available soon.
                </p>
              </div>
            </motion.div>
          )}

          {/* Get Help Button - Only show for pending orders */}
          {isPending && (
            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              onClick={() => {
                onClose();
                router.push('/dashboard?help=true');
              }}
              className="w-full p-4 bg-white dark:bg-gray-800 rounded-2xl flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <HelpCircle className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 text-left">
                <p className="font-semibold text-gray-900 dark:text-white">Something wrong?</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Get help</p>
              </div>
            </motion.button>
          )}
        </div>
      </div>
    );
  }

  return null;
};

export default LoungeModal;

