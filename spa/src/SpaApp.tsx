import React from 'react';
import Providers from '@/app/providers';
import { AppRoutes } from './routes/AppRoutes';
import { MobileNav } from '@/app/components/layout/MobileNav';
import { OnboardingModal } from '@/app/components/onboarding/OnboardingModal';

const SpaApp: React.FC = () => {
  return (
    <Providers>
      <>
        <AppRoutes />
        <MobileNav />
        <OnboardingModal />
      </>
    </Providers>
  );
};

export default SpaApp;
