'use client'

import React from 'react';
import { Button } from '@/app/components/ui/button';
import { Card } from '@/app/components/ui/card';
import { ArrowRight, Sparkles, FileText, Link2, Users, UserPlus, Trophy, Tag, Gift, CreditCard, Percent } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  color?: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ icon, title, description, color = "from-primary to-purple-600" }) => {
  return (
    <div className="flex flex-col items-center text-center p-6 rounded-3xl bg-gradient-to-br from-primary/10 via-purple-500/10 to-pink-500/10 border border-border/50 hover:border-primary/50 transition-all duration-500 hover:shadow-lg hover:scale-105 hover:-translate-y-1 animate-in fade-in-50 slide-in-from-bottom-4">
      <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center mb-4 text-white shadow-lg`}>
        {icon}
      </div>
      <h3 className="font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
};

interface SpensPointsJoinProps {
  onJoinClick?: () => void;
}

const SpensPointsJoin: React.FC<SpensPointsJoinProps> = ({ 
  onJoinClick = () => console.log('Join clicked') 
}) => {
  const { t } = useLanguage();
  const earnFeatures = [
    {
      icon: <FileText className="w-6 h-6" />,
      title: t('spenspoints.earn.createInvoice'),
      description: t('spenspoints.earn.createInvoiceDescription'),
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: <Link2 className="w-6 h-6" />,
      title: t('spenspoints.earn.sendPaymentLink'),
      description: t('spenspoints.earn.sendPaymentLinkDescription'),
      color: 'from-green-500 to-green-600'
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: t('spenspoints.earn.referFriend'),
      description: t('spenspoints.earn.referFriendDescription'),
      color: 'from-purple-500 to-purple-600'
    },
    {
      icon: <UserPlus className="w-6 h-6" />,
      title: t('spenspoints.earn.addCustomer'),
      description: t('spenspoints.earn.addCustomerDescription'),
      color: 'from-pink-500 to-pink-600'
    },
    {
      icon: <Trophy className="w-6 h-6" />,
      title: t('spenspoints.earn.hitMilestones'),
      description: t('spenspoints.earn.hitMilestonesDescription'),
      color: 'from-orange-500 to-orange-600'
    }
  ];

  const redeemFeatures = [
    {
      icon: <Tag className="w-6 h-6" />,
      title: t('spenspoints.redeem.merchantDiscounts'),
      description: t('spenspoints.redeem.merchantDiscountsDescription'),
      color: 'from-indigo-500 to-indigo-600'
    },
    {
      icon: <Gift className="w-6 h-6" />,
      title: t('spenspoints.redeem.giftCards'),
      description: t('spenspoints.redeem.giftCardsDescription'),
      color: 'from-rose-500 to-rose-600'
    },
    {
      icon: <Percent className="w-6 h-6" />,
      title: t('spenspoints.redeem.subscriptionDiscounts'),
      description: t('spenspoints.redeem.subscriptionDiscountsDescription'),
      color: 'from-cyan-500 to-cyan-600'
    },
    {
      icon: <CreditCard className="w-6 h-6" />,
      title: t('spenspoints.redeem.storeCredits'),
      description: t('spenspoints.redeem.storeCreditsDescription'),
      color: 'from-teal-500 to-teal-600'
    }
  ];

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-16">
      <Card className="relative overflow-hidden border-border bg-gradient-to-br from-background via-primary/5 to-purple-500/10 rounded-3xl shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary/20 to-purple-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 animate-pulse" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-br from-pink-500/20 to-primary/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 animate-pulse" />
        
        <div className="relative z-10 p-8 md:p-12">
          <div className="flex flex-col items-center text-center mb-12">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/20 via-purple-500/20 to-pink-500/20 text-primary text-sm font-medium mb-6 border border-primary/20 shadow-lg animate-in fade-in-50 slide-in-from-top-4">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>{t('spenspoints.getStarted')}</span>
            </div>
            
            <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-4 tracking-tight">
              {t('spenspoints.joinSpensPoints')}
            </h1>
            
            <p className="text-lg text-muted-foreground max-w-2xl mb-8">
              Turn your everyday business activity into tangible rewards. Join hundreds of members who are already earning points and unlocking exclusive benefits.
            </p>
            
            <Button 
              size="lg" 
              onClick={onJoinClick}
              className="group relative overflow-hidden px-8 py-6 text-base font-semibold shadow-2xl hover:shadow-primary/50 transition-all duration-500 rounded-full bg-gradient-to-r from-primary via-purple-600 to-pink-600 hover:scale-110 hover:-translate-y-1 animate-in fade-in-50 zoom-in-95"
            >
              <span className="relative z-10 flex items-center gap-2">
                {t('spenspoints.joinSpensPoints')}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-pink-600 via-purple-600 to-primary opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            </Button>
            
            <p className="text-xs text-muted-foreground mt-4">
              Free to Join • Unlock Exclusive Benefits • Earn Cashback
            </p>
          </div>
          
          {/* Earn Points Section */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
              {t('spenspoints.earn.title')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {earnFeatures.map((feature, index) => (
                <FeatureCard
                  key={index}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                  color={feature.color}
                />
              ))}
            </div>
          </div>

          {/* Redeem Points Section */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-center mb-6 bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
              {t('spenspoints.redeem.title')}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {redeemFeatures.map((feature, index) => (
                <FeatureCard
                  key={index}
                  icon={feature.icon}
                  title={feature.title}
                  description={feature.description}
                  color={feature.color}
                />
              ))}
            </div>
          </div>
          
          <div className="mt-12 pt-8 border-t border-border/50">
            <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-muted-foreground mb-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span>187+ Active Members</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-blue-500" />
                <span>25000+ Points Redeemed</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-purple-500" />
                <span>4.9★ Rating</span>
              </div>
            </div>
            <p className="text-xs text-center text-gray-400 mt-4">
              T&Cs Apply. Visit{' '}
              <a 
                href="https://spensit.com/termsandconditions" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-primary transition-colors"
              >
                spensit.com/termsandconditions
              </a>
              {' '}for details.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SpensPointsJoin;

