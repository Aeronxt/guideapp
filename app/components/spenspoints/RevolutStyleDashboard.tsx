'use client'

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Badge } from '@/app/components/ui/badge';
import { 
  Crown, 
  TrendingUp, 
  Gift, 
  Sparkles,
  Star,
  Award,
  ChevronRight,
  ArrowUpRight,
  Check,
  Lock,
  Zap,
  Trophy,
  Target,
  Flame,
  Users,
  FileText,
  Link2,
  UserPlus,
  Coins,
  Percent,
  CreditCard,
  ShoppingBag,
  Smartphone,
  Home,
  Armchair,
  TreePine,
  Ticket,
  Info,
  X
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import LoungeModal from './LoungeModal';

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

interface RevolutStyleDashboardProps {
  data: SpensPointsData;
  onRefresh: () => void;
}

// Updated tier configuration matching mobile UI
const TIER_CONFIG = {
  Blue: {
    name: 'Blue',
    threshold: 0,
    nextThreshold: 20000,
    gradient: 'from-indigo-600 via-purple-600 to-blue-700',
    color: 'from-blue-500 to-blue-600',
    textColor: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    icon: Star,
    benefits: ['Basic rewards', '1x points', 'Email support'],
  },
  Silver: {
    name: 'Silver',
    threshold: 20000,
    nextThreshold: 50000,
    gradient: 'from-gray-500 via-gray-600 to-gray-700',
    color: 'from-gray-400 to-gray-600',
    textColor: 'text-gray-700',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-300',
    icon: Award,
    benefits: ['2x points', 'Priority support', '5% referral bonus'],
  },
  Gold: {
    name: 'Gold',
    threshold: 50000,
    nextThreshold: 100000,
    gradient: 'from-amber-500 via-yellow-600 to-amber-700',
    color: 'from-amber-400 to-amber-600',
    textColor: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-300',
    icon: Trophy,
    benefits: ['3x points', 'VIP support', '10% referral bonus'],
  },
  Diamond: {
    name: 'Diamond',
    threshold: 100000,
    nextThreshold: null,
    gradient: 'from-gray-600 via-gray-700 to-gray-800',
    color: 'from-gray-500 via-gray-600 to-gray-700',
    textColor: 'text-gray-700',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-300',
    icon: Crown,
    benefits: ['5x points', '24/7 concierge', '20% referral bonus'],
  }
};

const RevolutStyleDashboard: React.FC<RevolutStyleDashboardProps> = ({ data, onRefresh }) => {
  const [selectedModal, setSelectedModal] = useState<string | null>(null);
  const currentTier = TIER_CONFIG[data.tier_level];
  const TierIcon = currentTier.icon;
  
  // Tier card images mapping
  const TIER_CARD_IMAGES = {
    Blue: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spointsvertical.png',
    Silver: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointsilver.png',
    Gold: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/Capture.PNG.png',
    Diamond: 'https://ddhdxnkgxxdnpkdcekbi.supabase.co/storage/v1/object/public/paymentlogos/spenspointdiamond.png',
  };
  
  // Calculate progress to next tier
  const pointsForNextTier = currentTier.nextThreshold 
    ? currentTier.nextThreshold - data.total_points 
    : 0;
  
  const progressPercentage = currentTier.nextThreshold
    ? ((data.total_points - currentTier.threshold) / (currentTier.nextThreshold - currentTier.threshold)) * 100
    : 100;

  // Get next tier name
  const nextTierName = currentTier.nextThreshold 
    ? Object.keys(TIER_CONFIG)[Object.keys(TIER_CONFIG).indexOf(data.tier_level) + 1] 
    : null;

  // Auto-sync points and tier to brands table on page load
  useEffect(() => {
    const syncToBrands = async () => {
      try {
        // First check if sync is needed
        const { data: brandData, error: fetchError } = await supabase
          .from('brands')
          .select('spenspoints_total, spenspoints_tier')
          .eq('id', data.brand_id)
          .single();

        if (fetchError) {
          console.error('Error fetching brand data:', fetchError);
          return;
        }

        // Only sync if values are different
        const needsSync = 
          brandData.spenspoints_total !== data.total_points ||
          brandData.spenspoints_tier !== data.tier_level;

        if (!needsSync) {
          return; // Already in sync, no update needed
        }

        const { error } = await supabase
          .from('brands')
          .update({
            spenspoints_total: data.total_points,
            spenspoints_tier: data.tier_level
          })
          .eq('id', data.brand_id);

        if (error) throw error;
        
        console.log('Points auto-synced to brand profile');
      } catch (error) {
        console.error('Error auto-syncing to brands:', error);
      }
    };

    syncToBrands();
  }, [data.total_points, data.tier_level, data.brand_id]);

  const productOptions = [
    { id: 'lounges', icon: Armchair, title: 'Lounges', color: 'text-gray-900' },
    { id: 'giftcards', icon: Gift, title: 'Gift Cards', color: 'text-gray-900' },
    { id: 'stays', icon: TreePine, title: 'Stays', color: 'text-gray-900' },
    { id: 'esim', icon: Smartphone, title: 'eSIM', color: 'text-gray-900' },
    { id: 'shops', icon: ShoppingBag, title: 'Shops', color: 'text-gray-900' },
    { id: 'experiences', icon: Ticket, title: 'Experiences', color: 'text-gray-900' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Revolut Style Gradient Header */}
      <div className={`relative bg-gradient-to-br ${currentTier.gradient} px-8 pt-16 pb-32 overflow-hidden -mt-20`}>
        {/* Abstract gradient decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -mr-48 -mt-48" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-2xl -ml-32 -mb-32" />
        <div className="absolute top-1/2 left-1/2 w-48 h-48 bg-white/5 rounded-full blur-xl" />
        
        {/* Gradient fade to white at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-b from-transparent to-gray-50 dark:to-gray-900" />
        
        <div className="relative z-10 max-w-[1400px] mx-auto">
          {/* Card Frame - Desktop Only (3.375" x 2.125" = 324px x 204px) */}
          <div className={`hidden lg:block absolute left-16 ${
            data.tier_level === 'Blue' ? 'top-16' : 'top-8'
          }`}>
            <div 
              className={`w-[324px] h-[204px] rounded-2xl shadow-lg overflow-hidden relative ${
                data.tier_level === 'Blue' ? 'rotate-90' : ''
              }`}
              style={{ width: '324px', height: '204px' }}
            >
              <img 
                src={TIER_CARD_IMAGES[data.tier_level]}
                alt={`SpensPoints ${data.tier_level} Card`}
                className="w-full h-full object-cover"
              />
              
              {/* Card Text Overlay - Credit Card Style */}
              <div className={`absolute ${
                data.tier_level === 'Blue' ? 'inset-0 p-6' : 'inset-0 p-5 pl-6'
              } flex flex-col ${
                data.tier_level === 'Blue' ? 'justify-center items-center text-center' : 'justify-end'
              } ${
                data.tier_level === 'Blue' ? '-rotate-90' : ''
              }`}>
                {/* Cardholder Name */}
                <div className={data.tier_level === 'Blue' ? 'mb-1' : 'mb-0.5'}>
                  <p className={`${
                    data.tier_level === 'Blue' ? 'text-[10px]' : 'text-[8px]'
                  } text-white/70 uppercase tracking-wider font-light ${
                    data.tier_level === 'Blue' ? 'mb-1' : 'mb-0.5'
                  }`}>
                    Cardholder
                  </p>
                  <p className={`${
                    data.tier_level === 'Blue' ? 'text-sm' : 'text-[11px]'
                  } font-semibold text-white uppercase tracking-wide`}>
                    {data.user_name}
                  </p>
                </div>
                
                {/* Brand Name */}
                <div>
                  <p className={`${
                    data.tier_level === 'Blue' ? 'text-[10px]' : 'text-[8px]'
                  } text-white/70 uppercase tracking-wider font-light ${
                    data.tier_level === 'Blue' ? 'mb-1' : 'mb-0.5'
                  }`}>
                    Brand
                  </p>
                  <p className={`${
                    data.tier_level === 'Blue' ? 'text-sm' : 'text-[11px]'
                  } font-semibold text-white uppercase tracking-wide`}>
                    {data.brand_name}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Header with Tier Badge */}
          <div className="flex items-center justify-center mb-12">
            <Badge className="bg-white/20 backdrop-blur-sm text-white border-white/30 px-4 py-1.5">
              {data.tier_level} Member
            </Badge>
          </div>

          {/* SpensPoints Label and Points Display */}
          <div className="text-center pt-12">
            <p className="text-white/80 text-lg font-medium mb-8">SpensPoints</p>
            
            {/* Large Points Display with Icon - Mobile Style */}
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="mb-12 flex items-center justify-center gap-4"
            >
              <img src="/gem.png" alt="Gem" className="w-8 h-8" />
              <h1 className="text-7xl font-bold text-white tracking-tight">
                {data.points_available.toLocaleString()}
              </h1>
            </motion.div>

            {/* Available Points Label */}
            <p className="text-white/70 text-sm mb-8">
              {data.total_points.toLocaleString()} total earned • {data.lifetime_redeemed.toLocaleString()} redeemed
            </p>

            {/* Progress to next tier */}
            {currentTier.nextThreshold && nextTierName && (
              <motion.div 
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="max-w-md mx-auto"
              >
                <div className="flex items-center justify-between mb-3 px-2">
                  <span className="text-sm text-white/80">
                    Progress to {nextTierName}
                  </span>
                  <span className="text-sm font-semibold text-white">
                    {pointsForNextTier.toLocaleString()} pts to go
                  </span>
                </div>
                <div className="h-2 bg-white/20 rounded-full overflow-hidden backdrop-blur-sm">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(progressPercentage, 100)}%` }}
                    transition={{ duration: 1, delay: 0.4 }}
                    className="h-full bg-white"
                  />
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content - Mobile Inspired Clean Design */}
      <div className="max-w-[1400px] mx-auto px-8 -mt-16 relative z-20">
        {/* Products Section - Gaussian Blur Card */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="relative backdrop-blur-xl bg-white/70 dark:bg-gray-800/70 rounded-3xl p-8 mb-6"
        >
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Products</h2>
          
          {/* Product Grid - 3 columns */}
          <div className="grid grid-cols-3 gap-6">
            {productOptions.map((product, index) => {
              const Icon = product.icon;
              return (
                <motion.button
                  key={product.id}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedModal(product.id)}
                  className="flex flex-col items-center gap-3 group"
                >
                  <div className="w-20 h-20 backdrop-blur-xl bg-white/50 dark:bg-gray-700/50 rounded-2xl flex items-center justify-center transition-all duration-200">
                    <Icon className={`w-9 h-9 ${product.color} dark:text-white`} />
                  </div>
                  <span className="text-sm text-gray-900 dark:text-white text-center leading-tight font-medium">{product.title}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* Tier Plans - Horizontal Layout */}
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm mb-6"
        >
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Plans</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Object.entries(TIER_CONFIG).map(([tierName, tier], index) => {
              const TierIconComp = tier.icon;
              const isCurrentTier = tierName === data.tier_level;
              const tierIndex = Object.keys(TIER_CONFIG).indexOf(tierName);
              const currentIndex = Object.keys(TIER_CONFIG).indexOf(data.tier_level);
              const isUnlocked = tierIndex <= currentIndex;

              return (
                <motion.div
                  key={tierName}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.3 + (index * 0.1) }}
                  whileHover={{ scale: isUnlocked ? 1.03 : 1 }}
                  className={`relative p-6 rounded-2xl border-2 transition-all ${
                    isCurrentTier 
                      ? `border-gray-900 dark:border-white bg-gray-50 dark:bg-gray-700` 
                      : isUnlocked
                      ? 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                      : 'border-gray-100 dark:border-gray-700 opacity-50'
                  }`}
                >
                  {/* Current Badge */}
                  {isCurrentTier && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-none">Current</Badge>
                    </div>
                  )}

                  <div className="flex flex-col items-center text-center">
                    <div className={`w-16 h-16 rounded-2xl ${tier.bgColor} dark:bg-gray-700 flex items-center justify-center mb-4`}>
                      {isUnlocked ? (
                        <TierIconComp className={`w-8 h-8 ${tier.textColor} dark:text-white`} />
                      ) : (
                        <Lock className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                      )}
                    </div>
                    
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">{tier.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      {tier.threshold === 0 ? 'Entry level' : `${tier.threshold.toLocaleString()}+ points`}
                    </p>
                    
                    <div className="space-y-2 w-full">
                      {tier.benefits.map((benefit, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <Check className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isUnlocked ? tier.textColor : 'text-gray-300 dark:text-gray-500'}`} />
                          <span className={`text-xs text-left ${isUnlocked ? 'text-gray-600 dark:text-gray-300' : 'text-gray-400 dark:text-gray-500'}`}>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        {/* Earn & Redeem Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Earn Points */}
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm"
          >
            <div className="flex items-center gap-2 mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Earn Points</h2>
              <Badge className="bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700">
                <Zap className="w-3 h-3 mr-1" />
                Active
              </Badge>
            </div>
            
            <div className="space-y-3">
              {[
                { icon: FileText, title: 'Complete an Invoice', points: 100 },
                { icon: Link2, title: 'Payment Link Sent', points: 120 },
                { icon: UserPlus, title: 'New Customer Added', points: 140 },
                { icon: Users, title: 'Refer a Friend', points: 500 },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={idx}
                    whileHover={{ x: 4 }}
                    className="flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center group-hover:bg-gray-200 dark:group-hover:bg-gray-600 transition-colors">
                        <Icon className="w-6 h-6 text-gray-900 dark:text-white" />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-gray-900 dark:text-white">{item.title}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">+{item.points} points</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-400 transition-colors" />
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Redeem Points */}
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="bg-white dark:bg-gray-800 rounded-3xl p-8 shadow-sm"
          >
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-6">Redeem Rewards</h2>
            
            <div className="space-y-3">
              {[
                { icon: Gift, title: 'Gift Card', points: 2000, value: '$25' },
                { icon: CreditCard, title: 'Store Credit', points: 500, value: '$10' },
                { icon: Percent, title: 'Subscription', points: 1500, value: '15% off' },
                { icon: Trophy, title: 'Premium Access', points: 1000, value: '1 month' },
              ].map((item, idx) => {
                const Icon = item.icon;
                const canRedeem = data.points_available >= item.points;
                return (
                  <motion.div
                    key={idx}
                    whileHover={canRedeem ? { x: 4 } : {}}
                    className={`flex items-center justify-between p-4 rounded-2xl transition-all ${
                      canRedeem 
                        ? 'hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer group' 
                        : 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center ${canRedeem ? 'group-hover:bg-gray-200 dark:group-hover:bg-gray-600' : ''} transition-colors`}>
                        <Icon className="w-6 h-6 text-gray-900 dark:text-white" />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-gray-900 dark:text-white">{item.title}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{item.value} • {item.points.toLocaleString()} pts</p>
                      </div>
                    </div>
                    {canRedeem ? (
                      <ChevronRight className="w-5 h-5 text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-400 transition-colors" />
                    ) : (
                      <Lock className="w-5 h-5 text-gray-300 dark:text-gray-600" />
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Modal for Product Details - Mobile Style */}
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
              onClick={() => setSelectedModal(null)}
            />
            
            {/* Modal */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ 
                type: 'spring', 
                damping: 25, 
                stiffness: 300
              }}
              className="fixed inset-0 m-auto w-full max-w-md h-[90vh] bg-white dark:bg-gray-900 z-50 rounded-3xl shadow-2xl overflow-hidden"
            >
              {selectedModal === 'lounges' ? (
                <LoungeModal onClose={() => setSelectedModal(null)} />
              ) : (
                <>
                  {/* Modal Header */}
                  <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-gray-700">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white capitalize">
                      {productOptions.find(p => p.id === selectedModal)?.title}
                    </h2>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setSelectedModal(null)}
                      className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                    >
                      <X className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    </motion.button>
                  </div>

                  {/* Modal Content */}
                  <div className="p-12">
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0, y: 20 }}
                      animate={{ scale: 1, opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                      className="text-center"
                    >
                      {/* Icon Container */}
                      <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-3xl flex items-center justify-center mx-auto mb-6">
                        {(() => {
                          const product = productOptions.find(p => p.id === selectedModal);
                          const Icon = product?.icon || Star;
                          return <Icon className="w-12 h-12 text-gray-400 dark:text-gray-500" />;
                        })()}
                      </div>
                      
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                        No Current Offers
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400 leading-relaxed">
                        Check back soon for exciting rewards and opportunities in this category.
                      </p>
                    </motion.div>
                  </div>
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RevolutStyleDashboard;

