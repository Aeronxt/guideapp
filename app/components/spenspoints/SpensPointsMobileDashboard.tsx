'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plane,
  Home,
  Smartphone,
  ShoppingBag,
  Gift,
  Shield,
  Armchair,
  Star,
  TrendingUp,
  Zap,
  Trophy,
  MoreHorizontal,
  X,
  ChevronRight,
  Info,
  Plus,
  Coins,
  Diamond,
  TreePine,
  Ticket,
  QrCode
} from 'lucide-react';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBottomNav } from '@/contexts/BottomNavContext';

interface SpensPointsData {
  id: string;
  brand_id: string;
  user_id: string;
  brand_name: string;
  user_name: string;
  total_points: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  tier_level: 'Blue' | 'Silver' | 'Gold' | 'Diamond';
  points_available: number;
  created_at: string;
  updated_at: string;
}

interface SpensPointsMobileDashboardProps {
  data: SpensPointsData;
}

interface ProductOption {
  id: string;
  icon: any;
  title: string;
  color: string;
}

const SpensPointsMobileDashboard: React.FC<SpensPointsMobileDashboardProps> = ({ data }) => {
  const { t } = useLanguage();
  const { setHideBottomNav } = useBottomNav();
  const [selectedModal, setSelectedModal] = useState<string | null>(null);
  const [showMoreProducts, setShowMoreProducts] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  // Hide bottom nav when card modal is open
  useEffect(() => {
    setHideBottomNav(showCardModal);
    
    // Cleanup: show nav when component unmounts or modal closes
    return () => {
      setHideBottomNav(false);
    };
  }, [showCardModal, setHideBottomNav]);

  // Tier card images mapping
  const TIER_CARD_IMAGES = {
    Blue: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spointsvertical.png',
    Silver: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointsilver.png',
    Gold: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/Capture.PNG.png',
    Diamond: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointdiamond.png',
  };

  const productOptions: ProductOption[] = [
    { id: 'flights', icon: Plane, title: t('spenspoints.products.flights'), color: 'text-gray-900' },
    { id: 'stays', icon: TreePine, title: t('spenspoints.products.stays'), color: 'text-gray-900' },
    { id: 'esim', icon: Smartphone, title: t('spenspoints.products.esim'), color: 'text-gray-900' },
    { id: 'shops', icon: ShoppingBag, title: t('spenspoints.products.shops'), color: 'text-gray-900' },
    { id: 'giftcards', icon: Gift, title: t('spenspoints.products.giftCards'), color: 'text-gray-900' },
    { id: 'insurance', icon: Shield, title: t('spenspoints.products.insurance'), color: 'text-gray-900' },
    { id: 'lounges', icon: Armchair, title: t('spenspoints.products.lounges'), color: 'text-gray-900' },
    { id: 'experiences', icon: Ticket, title: t('spenspoints.products.experiences'), color: 'text-gray-900' },
  ];

  const visibleProducts = showMoreProducts ? productOptions : productOptions.slice(0, 8);

  const handleProductClick = (productId: string) => {
    setSelectedModal(productId);
  };

  const closeModal = () => {
    setSelectedModal(null);
  };

  const tierInfo = {
    Blue: { gradient: 'from-indigo-600 via-purple-600 to-blue-700' },
    Silver: { gradient: 'from-gray-500 via-gray-600 to-gray-700' },
    Gold: { gradient: 'from-amber-500 via-yellow-600 to-amber-700' },
    Diamond: { gradient: 'from-gray-600 via-gray-700 to-gray-800' }
  };

  const currentTierInfo = tierInfo[data.tier_level];

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Revolut Style Gradient Header with Fade */}
      <div className={`relative bg-gradient-to-br ${currentTierInfo.gradient} px-6 pt-12 pb-40 overflow-hidden`}>
        {/* Abstract gradient decorative elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full blur-2xl -ml-24 -mb-24" />
        <div className="absolute top-1/2 left-1/3 w-32 h-32 bg-white/5 rounded-full blur-xl" />
        
        {/* Gradient fade to white at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-b from-transparent to-gray-50" />
        
        <div className="relative z-10 pt-12">
          {/* SpensPoints Label */}
          <div className="text-center mb-6">
            <p className="text-white text-base font-medium mb-4">SpensPoints</p>
            
            {/* Points Display with Icon */}
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="mb-6 flex items-center justify-center gap-3"
            >
              {/* SpensPoints Icon */}
              <Coins className="w-10 h-10 text-white" />
              
              {/* Points Number */}
              <h1 className="text-5xl font-bold text-white tracking-tight">
                {data.points_available.toLocaleString()}
              </h1>
            </motion.div>

            {/* View Card Button */}
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCardModal(true)}
              className="mx-auto px-6 py-2 rounded-full border border-white/30 text-white text-sm font-medium backdrop-blur-sm hover:bg-white/10 transition-all"
            >
              View Card
            </motion.button>
          </div>
        </div>
      </div>

      {/* Revolut Style Products Section */}
      <div className="px-6 -mt-24 relative z-20">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="p-6"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Products</h2>
          
          {/* Product Grid - 2 rows of 4 */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            {visibleProducts.map((product, index) => {
              const Icon = product.icon;
              return (
                <motion.button
                  key={product.id}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => handleProductClick(product.id)}
                  className="flex flex-col items-center gap-3 group"
                >
                  <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center group-hover:bg-gray-200 transition-all duration-200 shadow-sm">
                    <Icon className={`w-8 h-8 ${product.color}`} />
                  </div>
                  <span className="text-xs text-gray-900 text-center leading-tight font-medium">{product.title}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>
        
        {/* Show more link - outside the white card */}
        {!showMoreProducts && productOptions.length > 8 && (
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowMoreProducts(true)}
            className="w-full py-4 text-sm font-medium text-gray-900 hover:text-gray-700 transition-colors"
          >
            Show more
          </motion.button>
        )}
      </div>

      {/* Offers Coming Soon Section */}
      <div className="px-6 mt-6">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-gray-100 rounded-2xl p-8 text-center"
        >
          <p className="text-gray-500 text-base font-medium">
            Offers coming soon
          </p>
        </motion.div>
      </div>

      {/* Card Modal */}
      <AnimatePresence>
        {showCardModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
              onClick={() => {
                setShowCardModal(false);
                setIsCardFlipped(false);
              }}
            />
            
            {/* Card Modal */}
            <motion.div
              initial={{ y: '-100%' }}
              animate={{ y: 0 }}
              exit={{ y: '-100%' }}
              transition={{ 
                type: 'spring', 
                damping: 30, 
                stiffness: 300,
                mass: 0.8
              }}
              className={`fixed bg-black/30 backdrop-blur-md z-50 overflow-hidden ${
                data.tier_level === 'Blue' 
                  ? 'inset-0' 
                  : 'inset-x-0 top-0 rounded-b-3xl'
              }`}
              style={data.tier_level === 'Blue' ? {} : { maxHeight: '85vh' }}
            >
              {/* Card Display with Flip Animation */}
              <div className={`flex flex-col items-center ${
                data.tier_level === 'Blue' ? 'justify-start pt-[90px] p-8 flex-1' : 'justify-start pt-[47px] px-6 pb-6 min-h-[380px]'
              }`}>
                {/* Blue Tier - Vertical Card */}
                {data.tier_level === 'Blue' ? (
                  <div 
                    className="w-[280px] h-[445px]"
                    style={{ perspective: '1000px' }}
                  >
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ 
                        scale: 1, 
                        opacity: 1,
                        rotateY: isCardFlipped ? 180 : 0
                      }}
                      transition={{ 
                        scale: { delay: 0.2, type: 'spring', damping: 20, stiffness: 300 },
                        opacity: { delay: 0.2 },
                        rotateY: { duration: 0.6, ease: 'easeInOut' }
                      }}
                      style={{ 
                        transformStyle: 'preserve-3d',
                        position: 'relative',
                        width: '100%',
                        height: '100%'
                      }}
                    >
                      {/* Card Front */}
                      <div 
                        className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden"
                        style={{ 
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden'
                        }}
                      >
                        <img 
                          src={TIER_CARD_IMAGES[data.tier_level]}
                          alt={`SpensPoints ${data.tier_level} Card`}
                          className="w-full h-full object-cover"
                        />
                        
                        {/* Card Text Overlay - Credit Card Style */}
                        <div className="absolute inset-0 p-6 flex flex-col justify-end">
                          {/* Cardholder Name */}
                          <div className="mb-1">
                            <p className="text-[10px] text-white/70 uppercase tracking-wider font-light mb-1">
                              Cardholder
                            </p>
                            <p className="text-sm font-semibold text-white uppercase tracking-wide">
                              {data.user_name}
                            </p>
                          </div>
                          
                          {/* Brand Name */}
                          <div>
                            <p className="text-[10px] text-white/70 uppercase tracking-wider font-light mb-1">
                              Brand
                            </p>
                            <p className="text-sm font-semibold text-white uppercase tracking-wide">
                              {data.brand_name}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Card Back - QR Code */}
                      <div 
                        className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700"
                        style={{ 
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)'
                        }}
                      >
                        <div className="w-full h-full flex items-center justify-center p-8">
                          {/* QR Code Placeholder Frame */}
                          <div className="bg-white rounded-2xl p-6 shadow-xl">
                            <div className="w-40 h-40 bg-white border-4 border-gray-200 rounded-xl flex items-center justify-center">
                              {/* Placeholder for QR Code Image */}
                              <div className="text-center">
                                <QrCode className="w-20 h-20 text-gray-400 mx-auto mb-2" />
                                <p className="text-xs text-gray-500 font-medium">QR Code</p>
                                <p className="text-[10px] text-gray-400">Coming Soon</p>
                              </div>
                            </div>
                            <p className="text-center text-xs text-gray-600 mt-4 font-medium">
                              Scan to verify membership
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                ) : (
                  /* Horizontal Cards - Silver, Gold, Diamond */
                  <div 
                    className="w-[324px] h-[204px]"
                    style={{ perspective: '1000px' }}
                  >
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ 
                        scale: 1, 
                        opacity: 1,
                        rotateY: isCardFlipped ? 180 : 0
                      }}
                      transition={{ 
                        scale: { delay: 0.2, type: 'spring', damping: 20, stiffness: 300 },
                        opacity: { delay: 0.2 },
                        rotateY: { duration: 0.6, ease: 'easeInOut' }
                      }}
                      style={{ 
                        transformStyle: 'preserve-3d',
                        position: 'relative',
                        width: '100%',
                        height: '100%'
                      }}
                    >
                      {/* Card Front */}
                      <div 
                        className="absolute inset-0 rounded-2xl shadow-2xl overflow-hidden"
                        style={{ 
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden'
                        }}
                      >
                        <img 
                          src={TIER_CARD_IMAGES[data.tier_level]}
                          alt={`SpensPoints ${data.tier_level} Card`}
                          className="w-full h-full object-cover"
                        />
                        
                        {/* Card Text Overlay - Credit Card Style */}
                        <div className="absolute inset-0 p-5 flex flex-col justify-end">
                          {/* Cardholder Name */}
                          <div className="mb-0.5">
                            <p className="text-[8px] text-white/70 uppercase tracking-wider font-light mb-0.5">
                              Cardholder
                            </p>
                            <p className="text-[11px] font-semibold text-white uppercase tracking-wide">
                              {data.user_name}
                            </p>
                          </div>
                          
                          {/* Brand Name */}
                          <div>
                            <p className="text-[8px] text-white/70 uppercase tracking-wider font-light mb-0.5">
                              Brand
                            </p>
                            <p className="text-[11px] font-semibold text-white uppercase tracking-wide">
                              {data.brand_name}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Card Back - QR Code */}
                      <div 
                        className={`absolute inset-0 rounded-2xl shadow-2xl overflow-hidden bg-gradient-to-br ${currentTierInfo.gradient}`}
                        style={{ 
                          backfaceVisibility: 'hidden',
                          WebkitBackfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)'
                        }}
                      >
                        <div className="w-full h-full flex items-center justify-center p-6">
                          {/* QR Code Placeholder Frame */}
                          <div className="bg-white rounded-2xl p-4 shadow-xl">
                            <div className="w-32 h-32 bg-white border-4 border-gray-200 rounded-xl flex items-center justify-center">
                              {/* Placeholder for QR Code Image */}
                              <div className="text-center">
                                <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                                <p className="text-[8px] text-gray-500 font-medium">QR Code</p>
                                <p className="text-[7px] text-gray-400">Coming Soon</p>
                              </div>
                            </div>
                            <p className="text-center text-[9px] text-gray-600 mt-3 font-medium">
                              Scan to verify membership
                            </p>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}

                {/* View QR Code Button - Below Card */}
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsCardFlipped(!isCardFlipped)}
                  className={`${
                    data.tier_level === 'Blue' ? 'mt-8' : 'mt-6'
                  } px-6 py-2.5 rounded-full bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition-all flex items-center gap-2`}
                >
                  <QrCode className="w-4 h-4" />
                  {isCardFlipped ? 'View Card' : 'View QR Code'}
                </motion.button>

                {/* Back Button - Below View QR Code Button */}
                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setShowCardModal(false);
                    setIsCardFlipped(false);
                  }}
                  className={`${
                    data.tier_level === 'Blue' ? 'mt-4' : 'mt-3'
                  } px-6 py-2.5 rounded-full bg-black text-white text-sm font-medium hover:bg-gray-800 transition-all flex items-center gap-2`}
                >
                  <ChevronRight className="w-4 h-4 rotate-180" />
                  Back
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Revolut Style Full Screen Modal */}
      <AnimatePresence>
        {selectedModal && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
              onClick={closeModal}
            />
            
            {/* Modal */}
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
              className="fixed inset-0 bg-white z-50 flex flex-col rounded-t-3xl overflow-hidden pt-safe"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 pt-8 border-b border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900 capitalize">
                  {selectedModal === 'earn' && 'Earn Points'}
                  {selectedModal === 'redeem' && 'Redeem Points'}
                  {selectedModal === 'perks' && 'Plan Perks'}
                  {selectedModal === 'more' && 'More Options'}
                  {!['earn', 'redeem', 'perks', 'more'].includes(selectedModal) && 
                    productOptions.find(p => p.id === selectedModal)?.title
                  }
                </h2>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={closeModal}
                  className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-all duration-200"
                >
                  <X className="w-6 h-6 text-gray-700" />
                </motion.button>
              </div>

              {/* Modal Content */}
              <div className="flex-1 flex items-center justify-center p-8">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0, y: 20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  transition={{ 
                    delay: 0.2,
                    type: 'spring',
                    damping: 20,
                    stiffness: 300
                  }}
                  className="text-center max-w-sm mx-auto"
                >
                  {/* Icon Container */}
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ 
                      delay: 0.3,
                      type: 'spring',
                      damping: 15,
                      stiffness: 200
                    }}
                    className="w-24 h-24 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-sm"
                  >
                    {selectedModal === 'earn' && <Plus className="w-12 h-12 text-gray-400" />}
                    {selectedModal === 'redeem' && <Coins className="w-12 h-12 text-gray-400" />}
                    {selectedModal === 'perks' && <Diamond className="w-12 h-12 text-gray-400" />}
                    {selectedModal === 'more' && <MoreHorizontal className="w-12 h-12 text-gray-400" />}
                    {!['earn', 'redeem', 'perks', 'more'].includes(selectedModal) && (() => {
                      const product = productOptions.find(p => p.id === selectedModal);
                      const Icon = product?.icon || Star;
                      return <Icon className="w-12 h-12 text-gray-400" />;
                    })()}
                  </motion.div>
                  
                  {/* Text Content */}
                  <motion.h3 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-3xl font-bold text-gray-900 mb-4"
                  >
                    No Current Offers
                  </motion.h3>
                  <motion.p 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="text-gray-500 text-lg leading-relaxed"
                  >
                    Check back soon for exciting rewards and opportunities in this category.
                  </motion.p>
                </motion.div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <MobileNav />
    </div>
  );
};

export default SpensPointsMobileDashboard;


