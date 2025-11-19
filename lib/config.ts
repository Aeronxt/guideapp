/**
 * Configuration helper for site URLs and other settings
 */

/**
 * Get the site URL for the application
 * Checks environment variables first, then falls back to window.location.origin
 */
export const getSiteUrl = (): string => {
  // Check for NEXT_PUBLIC_SITE_URL first
  if (typeof window !== 'undefined') {
    const envUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL;
    if (envUrl && envUrl.trim() && envUrl !== '') {
      return envUrl.trim();
    }
  }
  
  // Fallback to window.location.origin
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  
  // Server-side fallback
  return 'http://localhost:3000';
};

/**
 * Get the redirect URL for OAuth callbacks
 */
export const getAuthRedirectUrl = (): string => {
  const siteUrl = getSiteUrl();
  return `${siteUrl}/auth/signin`;
};

