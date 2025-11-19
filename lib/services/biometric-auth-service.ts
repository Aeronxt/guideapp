import { Capacitor } from '@capacitor/core';

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';

export type BiometricType = 'face' | 'fingerprint' | 'unknown';

export const BiometricAuthService = {
  async isNativeIOS(): Promise<boolean> {
    try {
      return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
    } catch {
      return false;
    }
  },

  async isAvailable(): Promise<{ available: boolean; biometryType: BiometricType }>{
    const isIOS = await this.isNativeIOS();
    if (!isIOS) return { available: false, biometryType: 'unknown' };

    try {
      const { BiometricAuth } = await import('@aparajita/capacitor-biometric-auth');
      const result = await BiometricAuth.checkBiometry();
      if (!result.isAvailable) return { available: false, biometryType: 'unknown' };
      const raw = String((result as any).biometryType || '').toLowerCase();
      const type: BiometricType = raw.includes('face')
        ? 'face'
        : (raw.includes('touch') || raw.includes('finger'))
          ? 'fingerprint'
          : 'unknown';
      return { available: true, biometryType: type };
    } catch (e) {
      console.log('Biometric availability check failed:', e);
      return { available: false, biometryType: 'unknown' };
    }
  },

  async verify(reason: string = 'Authenticate to continue'): Promise<boolean> {
    const isIOS = await this.isNativeIOS();
    if (!isIOS) return false;
    try {
      const { BiometricAuth } = await import('@aparajita/capacitor-biometric-auth');
      const anyAuth: any = BiometricAuth as any;
      if (typeof anyAuth.authenticate === 'function') {
        await anyAuth.authenticate({ reason });
        return true;
      }
      if (typeof anyAuth.verify === 'function') {
        const res = await anyAuth.verify({ reason });
        return !!res?.verified;
      }
      // Fallback: not supported
      return false;
    } catch (e) {
      console.log('Biometric verify failed:', e);
      return false;
    }
  },

  async isEnabled(): Promise<boolean> {
    try {
      const value = typeof window !== 'undefined' ? localStorage.getItem(BIOMETRIC_ENABLED_KEY) : null;
      return value === 'true';
    } catch {
      return false;
    }
  },

  async setEnabled(enabled: boolean): Promise<void> {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? 'true' : 'false');
      }
    } catch {}
  }
};


