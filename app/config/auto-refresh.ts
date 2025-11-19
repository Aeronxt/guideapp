// Auto-refresh configuration for different component types

export const AUTO_REFRESH_CONFIG = {
  // Page components (full pages)
  PAGE: {
    timeoutMs: 3000,     // 3 seconds
    maxRetries: 10,      // 10 retry attempts
    refreshMethod: 'reload' as const
  },

  // Chart components (data visualizations)
  CHART: {
    timeoutMs: 5000,     // 5 seconds (charts may need more time)
    maxRetries: 8,       // 8 retry attempts
    refreshMethod: 'router' as const
  },

  // Admin panel components
  ADMIN: {
    timeoutMs: 3000,     // 3 seconds
    maxRetries: 12,      // 12 retry attempts
    refreshMethod: 'reload' as const
  },

  // Form components (create/edit forms)
  FORM: {
    timeoutMs: 4000,     // 4 seconds (forms may have more data)
    maxRetries: 8,       // 8 retry attempts
    refreshMethod: 'router' as const
  },

  // Modal components
  MODAL: {
    timeoutMs: 2000,     // 2 seconds (modals should load fast)
    maxRetries: 6,       // 6 retry attempts
    refreshMethod: 'custom' as const
  },

  // Layout components (global wrappers)
  LAYOUT: {
    timeoutMs: 4000,     // 4 seconds
    maxRetries: 15,      // 15 retry attempts (more attempts for critical layout)
    refreshMethod: 'reload' as const
  },

  // Heavy data components (reports, analytics)
  HEAVY_DATA: {
    timeoutMs: 8000,     // 8 seconds (data processing takes time)
    maxRetries: 6,       // 6 retry attempts
    refreshMethod: 'router' as const
  }
} as const;

// Helper function to get config by type
export function getAutoRefreshConfig(type: keyof typeof AUTO_REFRESH_CONFIG) {
  return AUTO_REFRESH_CONFIG[type];
}

// Default config fallback
export const DEFAULT_AUTO_REFRESH_CONFIG = AUTO_REFRESH_CONFIG.PAGE;