import { Haptics, NotificationType, ImpactStyle } from '@capacitor/haptics';
import { Capacitor } from '@capacitor/core';

/**
 * Hook for haptic feedback
 * Provides haptic feedback functions that work on native platforms
 */
export const useHapticFeedback = () => {
  const triggerSuccess = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.notification({ type: NotificationType.Success });
      } catch (error) {
        console.log('Haptic feedback not available:', error);
      }
    }
  };

  const triggerImpact = async (style: ImpactStyle = ImpactStyle.Medium) => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.impact({ style });
      } catch (error) {
        console.log('Haptic feedback not available:', error);
      }
    }
  };

  const triggerVibrate = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.vibrate();
      } catch (error) {
        console.log('Haptic feedback not available:', error);
      }
    }
  };

  return {
    triggerSuccess,
    triggerImpact,
    triggerVibrate
  };
};

