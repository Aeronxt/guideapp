// In-memory storage for OTPs (in production, use Redis or database)
export const otpStore = new Map<string, { code: string; expiresAt: number }>();

// Clean up expired OTPs every 5 minutes
if (typeof window === 'undefined') {
  // Only run cleanup on server-side
  setInterval(() => {
    const now = Date.now();
    for (const [email, data] of otpStore.entries()) {
      if (now > data.expiresAt) {
        otpStore.delete(email);
      }
    }
  }, 5 * 60 * 1000);
}

// Generate a 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}


