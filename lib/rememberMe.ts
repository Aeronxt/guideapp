/**
 * Utility for managing "Remember Me" functionality
 * Stores encrypted credentials in localStorage for auto-login
 */

const STORAGE_KEY = 'spensit_remember_me';

interface RememberMeData {
  email: string;
  password: string;
}

/**
 * Simple encryption/decryption using base64 encoding
 * Note: This provides obfuscation, not true security.
 * For production, consider using a more robust encryption library.
 */
const encode = (str: string): string => {
  try {
    return btoa(encodeURIComponent(str));
  } catch (e) {
    console.error('Encoding error:', e);
    return '';
  }
};

const decode = (str: string): string => {
  try {
    return decodeURIComponent(atob(str));
  } catch (e) {
    console.error('Decoding error:', e);
    return '';
  }
};

/**
 * Save credentials to localStorage
 */
export const saveCredentials = (email: string, password: string): void => {
  try {
    const data: RememberMeData = {
      email: encode(email),
      password: encode(password),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save credentials:', e);
  }
};

/**
 * Retrieve saved credentials from localStorage
 */
export const getSavedCredentials = (): RememberMeData | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;

    const data = JSON.parse(stored);
    return {
      email: decode(data.email),
      password: decode(data.password),
    };
  } catch (e) {
    console.error('Failed to retrieve credentials:', e);
    return null;
  }
};

/**
 * Clear saved credentials from localStorage
 */
export const clearCredentials = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.error('Failed to clear credentials:', e);
  }
};

/**
 * Check if credentials are saved
 */
export const hasStoredCredentials = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch (e) {
    return false;
  }
};

/**
 * Auto-login using stored credentials
 * Returns true if login was successful, false otherwise
 * 
 * Usage example:
 * ```typescript
 * import { autoLoginWithStoredCredentials } from '@/lib/rememberMe';
 * 
 * const success = await autoLoginWithStoredCredentials();
 * if (success) {
 *   // User is logged in
 * }
 * ```
 */
export const autoLoginWithStoredCredentials = async (): Promise<{
  success: boolean;
  error?: string;
}> => {
  try {
    const credentials = getSavedCredentials();
    
    if (!credentials || !credentials.email || !credentials.password) {
      return { success: false, error: 'No stored credentials found' };
    }

    // Import supabase dynamically to avoid circular dependencies
    const { supabase } = await import('@/integrations/supabase/client');
    
    const { error } = await supabase.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      console.error('Auto-login failed:', error.message);
      return { success: false, error: error.message };
    }

    console.log('✅ Auto-login successful');
    return { success: true };
  } catch (e) {
    const errorMessage = e instanceof Error ? e.message : 'Unknown error';
    console.error('Auto-login error:', errorMessage);
    return { success: false, error: errorMessage };
  }
};

