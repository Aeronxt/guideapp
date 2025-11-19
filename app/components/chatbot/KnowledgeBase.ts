// Knowledge Base for SpensAI - Application Features and Capabilities

export interface KnowledgeEntry {
  id: string;
  category: string;
  keywords: string[];
  title: string;
  description: string;
  actions?: string[];
  relatedFeatures?: string[];
  userActions?: {
    primary?: string;
    secondary?: string[];
  };
}

export const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  // Dashboard & Analytics
  {
    id: 'dashboard-overview',
    category: 'Dashboard',
    keywords: ['dashboard', 'overview', 'home', 'summary', 'metrics', 'kpi'],
    title: 'Dashboard Overview',
    description: 'Central hub showing revenue, orders, products, and customer metrics with visual charts',
    actions: ['View revenue trends', 'Check order status', 'Monitor key metrics'],
    relatedFeatures: ['reports', 'orders', 'revenue'],
    userActions: {
      primary: 'Go to dashboard',
      secondary: ['Show revenue summary', 'View recent orders']
    }
  },

  // Revenue & Financial Data
  {
    id: 'revenue-tracking',
    category: 'Finance',
    keywords: ['revenue', 'income', 'earnings', 'money', 'sales', 'profit', 'financial'],
    title: 'Revenue & Financial Tracking',
    description: 'Track total revenue from orders, invoices, and payment links across different time periods',
    actions: ['Show revenue summary', 'Compare periods', 'Analyze trends'],
    relatedFeatures: ['orders', 'invoices', 'payment-links'],
    userActions: {
      primary: 'Show revenue summary',
      secondary: ['Weekly revenue', 'Monthly revenue', 'Quarterly revenue']
    }
  },

  // Orders Management
  {
    id: 'orders-management',
    category: 'Orders',
    keywords: ['orders', 'purchase', 'customer orders', 'order status', 'fulfillment'],
    title: 'Order Management',
    description: 'Manage customer orders, track status, and handle fulfillment processes',
    actions: ['List orders', 'Update order status', 'View order details'],
    relatedFeatures: ['customers', 'products', 'revenue'],
    userActions: {
      primary: 'View recent orders',
      secondary: ['Pending orders', 'Order analytics', 'Create new order']
    }
  },

  // Invoice System
  {
    id: 'invoicing-system',
    category: 'Invoicing',
    keywords: ['invoice', 'bill', 'billing', 'invoice status', 'payment due', 'invoice creation'],
    title: 'Invoicing System',
    description: 'Create, manage, and track invoices with multiple status tracking and payment integration',
    actions: ['Create invoice', 'List invoices', 'Track payments', 'Send reminders'],
    relatedFeatures: ['payment-links', 'customers', 'revenue'],
    userActions: {
      primary: 'Create new invoice',
      secondary: ['Show top invoices', 'Pending invoices', 'Paid invoices']
    }
  },

  // Payment Links
  {
    id: 'payment-links',
    category: 'Payments',
    keywords: ['payment link', 'payment url', 'secure payment', 'payment request', 'link payment'],
    title: 'Payment Links',
    description: 'Create secure payment links for quick one-time payments with customizable options',
    actions: ['Create payment link', 'List payment links', 'Track link performance'],
    relatedFeatures: ['invoicing', 'revenue', 'customers'],
    userActions: {
      primary: 'Create payment link',
      secondary: ['List active links', 'Link analytics', 'Expired links']
    }
  },

  // Customer Management
  {
    id: 'customer-management',
    category: 'Customers',
    keywords: ['customer', 'client', 'customer data', 'customer analytics', 'customer history'],
    title: 'Customer Management',
    description: 'Track customer information, purchase history, and relationship management',
    actions: ['View customers', 'Customer analytics', 'Customer history'],
    relatedFeatures: ['orders', 'invoices', 'revenue'],
    userActions: {
      primary: 'View customers',
      secondary: ['Top customers', 'Customer analytics', 'Recent customers']
    }
  },

  // Product Management
  {
    id: 'product-management',
    category: 'Products',
    keywords: ['product', 'item', 'inventory', 'stock', 'catalog', 'merchandise'],
    title: 'Product/Item Management',
    description: 'Manage product catalog, inventory levels, and product performance tracking',
    actions: ['Add product', 'Update inventory', 'Product analytics'],
    relatedFeatures: ['orders', 'revenue', 'analytics'],
    userActions: {
      primary: 'View products',
      secondary: ['Add new product', 'Stock alerts', 'Top products']
    }
  },

  // Reports & Analytics
  {
    id: 'reports-analytics',
    category: 'Reports',
    keywords: ['report', 'analytics', 'insights', 'performance', 'metrics', 'analysis'],
    title: 'Reports & Analytics',
    description: 'Comprehensive business analytics including sales trends, customer insights, and performance metrics',
    actions: ['Generate reports', 'View analytics', 'Export data'],
    relatedFeatures: ['revenue', 'orders', 'customers', 'products'],
    userActions: {
      primary: 'View analytics',
      secondary: ['Sales reports', 'Customer insights', 'Product performance']
    }
  },

  // Business Tips & Optimization
  {
    id: 'business-optimization',
    category: 'Business Tips',
    keywords: ['tip', 'advice', 'optimization', 'best practice', 'recommendation', 'suggestion'],
    title: 'Business Optimization Tips',
    description: 'AI-powered business insights and recommendations for improving operations and revenue',
    actions: ['Get tips', 'Business advice', 'Optimization suggestions'],
    relatedFeatures: ['revenue', 'invoicing', 'payment-links'],
    userActions: {
      primary: 'Get business tips',
      secondary: ['Cash flow tips', 'Revenue optimization', 'Customer retention']
    }
  },

  // Settings & Configuration
  {
    id: 'settings-configuration',
    category: 'Settings',
    keywords: ['settings', 'configuration', 'setup', 'preferences', 'account', 'brand setup'],
    title: 'Settings & Configuration',
    description: 'Manage account settings, brand configuration, and system preferences',
    actions: ['Update settings', 'Brand configuration', 'Account management'],
    relatedFeatures: ['brand', 'profile', 'system'],
    userActions: {
      primary: 'View settings',
      secondary: ['Brand settings', 'Account settings', 'Payment settings']
    }
  }
];

export class KnowledgeBaseSearcher {
  private knowledge: KnowledgeEntry[];

  constructor() {
    this.knowledge = KNOWLEDGE_BASE;
  }

  /**
   * Search the knowledge base for relevant entries based on user input
   */
  search(query: string, limit: number = 5): KnowledgeEntry[] {
    const normalizedQuery = query.toLowerCase().trim();
    const words = normalizedQuery.split(' ').filter(word => word.length > 2);
    
    if (words.length === 0) return [];

    const scored = this.knowledge.map(entry => {
      let score = 0;
      
      // Exact keyword matches (highest priority)
      entry.keywords.forEach(keyword => {
        if (normalizedQuery.includes(keyword)) {
          score += 10;
        }
        // Partial keyword matches
        words.forEach(word => {
          if (keyword.includes(word) || word.includes(keyword)) {
            score += 5;
          }
        });
      });

      // Title matches
      if (entry.title.toLowerCase().includes(normalizedQuery)) {
        score += 8;
      }
      words.forEach(word => {
        if (entry.title.toLowerCase().includes(word)) {
          score += 3;
        }
      });

      // Description matches
      words.forEach(word => {
        if (entry.description.toLowerCase().includes(word)) {
          score += 2;
        }
      });

      // Category matches
      if (entry.category.toLowerCase().includes(normalizedQuery)) {
        score += 6;
      }

      return { entry, score };
    });

    return scored
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(item => item.entry);
  }

  /**
   * Get suggestions based on a category
   */
  getSuggestionsByCategory(category: string): string[] {
    const entries = this.knowledge.filter(entry => 
      entry.category.toLowerCase() === category.toLowerCase()
    );
    
    const suggestions: string[] = [];
    entries.forEach(entry => {
      if (entry.userActions?.primary) {
        suggestions.push(entry.userActions.primary);
      }
      if (entry.userActions?.secondary) {
        suggestions.push(...entry.userActions.secondary.slice(0, 2));
      }
    });

    return Array.from(new Set(suggestions)).slice(0, 4);
  }

  /**
   * Get all available categories
   */
  getCategories(): string[] {
    return Array.from(new Set(this.knowledge.map(entry => entry.category)));
  }

  /**
   * Get entry by ID
   */
  getById(id: string): KnowledgeEntry | undefined {
    return this.knowledge.find(entry => entry.id === id);
  }

  /**
   * Get contextual help for a specific feature
   */
  getContextualHelp(feature: string): KnowledgeEntry | undefined {
    return this.knowledge.find(entry => 
      entry.id === feature || 
      entry.keywords.includes(feature.toLowerCase()) ||
      entry.category.toLowerCase() === feature.toLowerCase()
    );
  }

  /**
   * Generate smart suggestions based on current context
   */
  getSmartSuggestions(currentPath: string = '', userRole: string = 'user'): string[] {
    const pathSuggestions: Record<string, string[]> = {
      '/dashboard': [
        "Show me this month's revenue",
        "What are my top orders?",
        "Business performance tips"
      ],
      '/orders': [
        "Show pending orders",
        "Create new order",
        "Order analytics"
      ],
      '/invoicing': [
        "Create new invoice",
        "Show unpaid invoices",
        "Invoice payment tips"
      ],
      '/reports': [
        "Show revenue trends",
        "Customer analytics",
        "Top performing products"
      ],
      '/customers': [
        "Show top customers",
        "Customer payment history",
        "Create payment link"
      ],
      '/items': [
        "Show low stock items",
        "Product performance",
        "Add new product"
      ]
    };

    const defaultSuggestions = [
      "Show revenue summary",
      "Create payment link",
      "List outstanding invoices",
      "Business optimization tips"
    ];

    return pathSuggestions[currentPath] || defaultSuggestions;
  }
}

// Export a singleton instance
export const knowledgeBase = new KnowledgeBaseSearcher(); 