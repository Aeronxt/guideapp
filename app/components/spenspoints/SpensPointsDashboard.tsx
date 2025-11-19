'use client'

import React, { useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { Button } from '@/app/components/ui/button';
import { Progress } from '@/app/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/app/components/ui/tabs';
import { 
  Trophy, 
  TrendingUp, 
  Gift, 
  Zap, 
  Star, 
  Award,
  FileText,
  Link2,
  Users,
  UserPlus,
  Tag,
  CreditCard,
  Percent,
  ChevronRight,
  Sparkles,
  Target,
  Calendar,
  Clock,
  CheckCircle2,
  Crown,
  Flame
} from 'lucide-react';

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

interface SpensPointsDashboardProps {
  data: SpensPointsData;
}

const tierConfig = {
  Blue: { 
    min: 0, 
    max: 20000, 
    color: 'from-blue-400 to-blue-600',
    bgGradient: 'from-blue-50 to-blue-100',
    icon: Star,
    benefits: ['Basic rewards', '1x points', 'Email support']
  },
  Silver: { 
    min: 20000, 
    max: 50000, 
    color: 'from-gray-300 to-gray-500',
    bgGradient: 'from-gray-50 to-gray-100',
    icon: Award,
    benefits: ['Priority support', '2x points', '5% bonus referrals', 'Early access']
  },
  Gold: { 
    min: 50000, 
    max: 100000, 
    color: 'from-amber-400 to-amber-600',
    bgGradient: 'from-amber-50 to-amber-100',
    icon: Trophy,
    benefits: ['VIP support', '3x points', '10% bonus referrals', 'API access', 'Team features']
  },
  Diamond: { 
    min: 100000, 
    max: 100000, 
    color: 'from-purple-400 via-pink-500 to-purple-600',
    bgGradient: 'from-purple-50 to-pink-100',
    icon: Crown,
    benefits: ['24/7 concierge', '5x points', '20% bonus referrals', 'White-label', 'Account manager']
  }
};

const SpensPointsDashboard: React.FC<SpensPointsDashboardProps> = ({ data }) => {
  const [activeTab, setActiveTab] = useState('overview');
  
  const currentTier = tierConfig[data.tier_level];
  const TierIcon = currentTier.icon;
  const tierProgress = ((data.total_points - currentTier.min) / (currentTier.max - currentTier.min)) * 100;
  const pointsToNextTier = currentTier.max - data.total_points;
  
  const tierLevels = Object.entries(tierConfig).map(([name, config]) => ({
    name,
    ...config
  }));

  const currentTierIndex = tierLevels.findIndex(t => t.name === data.tier_level);

  const earnOpportunities = [
    { icon: FileText, title: 'Complete an Invoice', points: 100, color: 'text-blue-600', bg: 'bg-blue-50' },
    { icon: Link2, title: 'Successful Payment Link', points: 120, color: 'text-green-600', bg: 'bg-green-50' },
    { icon: UserPlus, title: 'Add New Customer', points: 140, color: 'text-purple-600', bg: 'bg-purple-50' },
    { icon: Users, title: 'Refer a Friend', points: 500, color: 'text-pink-600', bg: 'bg-pink-50' },
  ];

  const redeemOptions = [
    { icon: Tag, title: 'Merchant Discounts', points: 1000, discount: '10% off', color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { icon: Gift, title: 'Gift Cards', points: 2000, discount: '$25 value', color: 'text-rose-600', bg: 'bg-rose-50' },
    { icon: Percent, title: 'Subscription Discount', points: 1500, discount: '15% off', color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { icon: CreditCard, title: 'Store Credits', points: 500, discount: '$10 credit', color: 'text-teal-600', bg: 'bg-teal-50' },
  ];

  const recentActivity = [
    { action: 'Invoice completed', points: 100, date: '2 hours ago', type: 'earn' },
    { action: 'Payment link sent', points: 120, date: '5 hours ago', type: 'earn' },
    { action: 'Customer added', points: 140, date: '1 day ago', type: 'earn' },
    { action: 'Gift card redeemed', points: -2000, date: '2 days ago', type: 'redeem' },
  ];

  const achievements = [
    { icon: Target, title: 'First 100 Points', completed: true, points: 50 },
    { icon: Zap, title: '10 Invoices Milestone', completed: true, points: 200 },
    { icon: Flame, title: '7 Day Streak', completed: false, points: 300 },
    { icon: Trophy, title: '50 Customers', completed: false, points: 500 },
  ];

  return (
    <div className="space-y-6 p-6 max-w-7xl mx-auto">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Main Points Card */}
        <Card className="col-span-1 md:col-span-2 bg-gradient-to-br from-primary via-purple-600 to-pink-600 text-white p-6 rounded-3xl shadow-xl border-0 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                  <TierIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm text-white/80">Your Tier</p>
                  <p className="text-xl font-bold">{data.tier_level}</p>
                </div>
              </div>
              <Sparkles className="w-6 h-6 text-white/60" />
            </div>
            
            <div className="mb-4">
              <p className="text-sm text-white/80 mb-1">Available Points</p>
              <p className="text-5xl font-bold tracking-tight">{data.points_available.toLocaleString()}</p>
            </div>
            
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-white/80">Progress to Next Tier</span>
                <span className="font-semibold">{Math.min(tierProgress, 100).toFixed(0)}%</span>
              </div>
              <Progress value={tierProgress} className="h-2 bg-white/20" />
              <p className="text-xs text-white/70 mt-2">
                {pointsToNextTier > 0 ? `${pointsToNextTier.toLocaleString()} points to ${tierLevels[currentTierIndex + 1]?.name || 'next tier'}` : 'Max tier reached!'}
              </p>
            </div>
          </div>
        </Card>

        {/* Quick Stats */}
        <div className="space-y-4">
          <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Lifetime Earned</p>
                <p className="text-2xl font-bold text-gray-900">{data.lifetime_earned.toLocaleString()}</p>
              </div>
            </div>
          </Card>
          
          <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                <Gift className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Lifetime Redeemed</p>
                <p className="text-2xl font-bold text-gray-900">{data.lifetime_redeemed.toLocaleString()}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>


      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-white p-1 rounded-2xl shadow-md border border-gray-100">
          <TabsTrigger value="overview" className="rounded-xl">Overview</TabsTrigger>
          <TabsTrigger value="earn" className="rounded-xl">Earn Points</TabsTrigger>
          <TabsTrigger value="redeem" className="rounded-xl">Redeem</TabsTrigger>
          <TabsTrigger value="activity" className="rounded-xl">Activity</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Current Tier Benefits */}
            <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Star className="w-5 h-5 text-primary" />
                Your {data.tier_level} Benefits
              </h3>
              <div className="space-y-3">
                {currentTier.benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center gap-3 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Achievements */}
            <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                Achievements
              </h3>
              <div className="space-y-3">
                {achievements.map((achievement, index) => {
                  const Icon = achievement.icon;
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          achievement.completed ? 'bg-green-50' : 'bg-gray-100'
                        }`}>
                          <Icon className={`w-5 h-5 ${achievement.completed ? 'text-green-600' : 'text-gray-400'}`} />
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${achievement.completed ? 'text-gray-900' : 'text-gray-500'}`}>
                            {achievement.title}
                          </p>
                          <p className="text-xs text-gray-500">+{achievement.points} points</p>
                        </div>
                      </div>
                      {achievement.completed && (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card className="bg-gradient-to-br from-orange-50 to-amber-50 p-6 rounded-3xl shadow-lg border border-orange-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-600" />
              Quick Earn Opportunities
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {earnOpportunities.map((opp, index) => {
                const Icon = opp.icon;
                return (
                  <div key={index} className={`${opp.bg} p-4 rounded-2xl`}>
                    <Icon className={`w-8 h-8 ${opp.color} mb-3`} />
                    <p className="text-sm font-semibold text-gray-900 mb-1">{opp.title}</p>
                    <p className="text-xs text-gray-600">Earn {opp.points} points</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </TabsContent>

        {/* Earn Points Tab */}
        <TabsContent value="earn" className="space-y-6">
          <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-6">Ways to Earn Points</h3>
            <div className="space-y-4">
              {earnOpportunities.map((opp, index) => {
                const Icon = opp.icon;
                return (
                  <div key={index} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 hover:border-primary/50 hover:shadow-md transition-all duration-300 cursor-pointer group">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 ${opp.bg} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                        <Icon className={`w-6 h-6 ${opp.color}`} />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{opp.title}</p>
                        <p className="text-sm text-gray-500">Earn {opp.points} points per action</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Bonus Opportunities */}
          <Card className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-3xl shadow-lg border border-purple-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              Bonus Multipliers
            </h3>
            <div className="space-y-3">
              <div className="bg-white p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">Weekend Boost</p>
                  <p className="text-sm text-gray-500">2x points on Saturdays & Sundays</p>
                </div>
                <div className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-semibold">
                  2x
                </div>
              </div>
              <div className="bg-white p-4 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="font-semibold text-gray-900">Monthly Milestone</p>
                  <p className="text-sm text-gray-500">Complete 50 invoices this month</p>
                </div>
                <div className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                  +1000
                </div>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Redeem Tab */}
        <TabsContent value="redeem" className="space-y-6">
          <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-6">Redeem Your Points</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {redeemOptions.map((option, index) => {
                const Icon = option.icon;
                const canRedeem = data.points_available >= option.points;
                return (
                  <div key={index} className={`p-6 rounded-2xl border-2 transition-all duration-300 ${
                    canRedeem 
                      ? 'border-gray-200 hover:border-primary hover:shadow-lg cursor-pointer' 
                      : 'border-gray-100 opacity-60'
                  }`}>
                    <div className={`w-14 h-14 ${option.bg} rounded-xl flex items-center justify-center mb-4`}>
                      <Icon className={`w-7 h-7 ${option.color}`} />
                    </div>
                    <h4 className="font-bold text-gray-900 mb-2">{option.title}</h4>
                    <p className="text-sm text-gray-600 mb-4">{option.discount}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-gray-700">{option.points.toLocaleString()} points</span>
                      {canRedeem ? (
                        <Button size="sm" className="rounded-full">Redeem</Button>
                      ) : (
                        <span className="text-xs text-gray-400">Not enough points</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Exclusive Offers */}
          <Card className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-3xl shadow-lg border border-indigo-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Tag className="w-5 h-5 text-indigo-600" />
              Exclusive Member Offers
            </h3>
            <div className="space-y-3">
              <div className="bg-white p-4 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
                    <Percent className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Limited Time: 30% Off Premium Plan</p>
                    <p className="text-sm text-gray-500">Valid for {data.tier_level} members only</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="rounded-full">Claim</Button>
              </div>
              <div className="bg-white p-4 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                    <Gift className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Partner Discount: 20% Off Office Supplies</p>
                    <p className="text-sm text-gray-500">Ends in 5 days</p>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="rounded-full">View</Button>
              </div>
            </div>
          </Card>
        </TabsContent>

        {/* Activity Tab */}
        <TabsContent value="activity" className="space-y-6">
          <Card className="bg-white p-6 rounded-3xl shadow-lg border border-gray-100">
            <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Recent Activity
            </h3>
            <div className="space-y-3">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      activity.type === 'earn' ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      {activity.type === 'earn' ? (
                        <TrendingUp className="w-5 h-5 text-green-600" />
                      ) : (
                        <Gift className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{activity.action}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <Calendar className="w-3 h-3" />
                        {activity.date}
                      </p>
                    </div>
                  </div>
                  <span className={`font-bold ${activity.type === 'earn' ? 'text-green-600' : 'text-red-600'}`}>
                    {activity.points > 0 ? '+' : ''}{activity.points}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SpensPointsDashboard;

