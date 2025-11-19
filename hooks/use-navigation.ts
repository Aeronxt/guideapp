'use client'

import { useRouter } from 'next/navigation';
import { useNavigation } from '@/contexts/NavigationContext';

export const useNavigationWithLoader = () => {
  const router = useRouter();
  const { setIsLoading } = useNavigation();

  const push = (href: string) => {
    setIsLoading(true);
    router.push(href);
  };

  const replace = (href: string) => {
    setIsLoading(true);
    router.replace(href);
  };

  const back = () => {
    setIsLoading(true);
    router.back();
  };

  const forward = () => {
    setIsLoading(true);
    router.forward();
  };

  const refresh = () => {
    setIsLoading(true);
    router.refresh();
  };

  return {
    push,
    replace,
    back,
    forward,
    refresh,
    // Also expose the original router methods for cases where you don't want the loader
    router,
  };
}; 