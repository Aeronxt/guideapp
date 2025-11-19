/**
 * Agentic Actions System
 * Implements task execution capabilities for the AI chatbot
 */

import { memorySystem, MemoryEntry } from './MemorySystem';

export interface ActionResult {
  success: boolean;
  message: string;
  data?: any;
  memoryIds?: number[];
  nextAction?: string;
}

export interface ActionContext {
  userId?: string;
  brandId?: string;
  sessionId: string;
  currentRoute?: string;
  userInput: string;
}

export interface InvoiceData {
  customerName: string;
  customerEmail: string;
  items: Array<{
    description: string;
    quantity: number;
    price: number;
  }>;
  dueDate?: string;
  notes?: string;
}

export interface OrderData {
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  items: Array<{
    productName: string;
    quantity: number;
    price: number;
  }>;
  shippingAddress?: string;
  paymentMethod?: string;
}

export class AgenticActions {
  private supabaseClient: any; // Would be injected in real implementation
  
  constructor() {
    // In a real implementation, this would receive the Supabase client
  }

  /**
   * Determine if user input requires an agentic action
   */
  async analyzeIntent(input: string, context: ActionContext): Promise<{
    action: string | null;
    confidence: number;
    parameters: Record<string, any>;
    clarifications?: string[];
  }> {
    const lower = input.toLowerCase();
    
    // Invoice creation
    if (lower.match(/\b(create|generate|make|new)\s+(invoice|bill)\b/)) {
      const params = this.extractInvoiceParams(input);
      return {
        action: 'create_invoice',
        confidence: 0.9,
        parameters: params,
        clarifications: this.getInvoiceClarifications(params)
      };
    }

    // Order creation
    if (lower.match(/\b(create|add|new|place)\s+(order|purchase)\b/)) {
      const params = this.extractOrderParams(input);
      return {
        action: 'create_order',
        confidence: 0.9,
        parameters: params,
        clarifications: this.getOrderClarifications(params)
      };
    }

    // Metrics extraction and analysis
    if (lower.match(/\b(show|get|analyze|extract|explain)\s+(metrics|data|analytics|stats|performance|revenue|sales)\b/)) {
      return {
        action: 'extract_metrics',
        confidence: 0.8,
        parameters: { type: this.extractMetricType(input) },
        clarifications: []
      };
    }

    // Navigation/routing
    if (lower.match(/\b(go to|navigate|open|show)\s+(page|dashboard|orders|invoices|customers|reports)\b/)) {
      return {
        action: 'navigate',
        confidence: 0.7,
        parameters: { destination: this.extractDestination(input) }
      };
    }

    // Customer management
    if (lower.match(/\b(add|create|new)\s+(customer|client)\b/)) {
      const params = this.extractCustomerParams(input);
      return {
        action: 'create_customer',
        confidence: 0.8,
        parameters: params,
        clarifications: this.getCustomerClarifications(params)
      };
    }

    // Payment link creation
    if (lower.match(/\b(create|generate|make)\s+(payment\s+link|pay\s+link)\b/)) {
      const params = this.extractPaymentLinkParams(input);
      return {
        action: 'create_payment_link',
        confidence: 0.8,
        parameters: params,
        clarifications: this.getPaymentLinkClarifications(params)
      };
    }

    return { action: null, confidence: 0, parameters: {} };
  }

  /**
   * Execute an agentic action
   */
  async executeAction(action: string, parameters: Record<string, any>, context: ActionContext): Promise<ActionResult> {
    try {
      switch (action) {
        case 'create_invoice':
          return await this.createInvoice(parameters as InvoiceData, context);
        
        case 'create_order':
          return await this.createOrder(parameters as OrderData, context);
        
        case 'extract_metrics':
          return await this.extractMetrics(parameters.type, context);
        
        case 'navigate':
          return await this.navigateToPage(parameters.destination, context);
        
        case 'create_customer':
          return await this.createCustomer(parameters, context);
        
        case 'create_payment_link':
          return await this.createPaymentLink(parameters, context);
        
        default:
          return {
            success: false,
            message: `Unknown action: ${action}`
          };
      }
    } catch (error) {
      console.error('Action execution failed:', error);
      return {
        success: false,
        message: `Failed to execute ${action}: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  /**
   * Create a new invoice
   */
  private async createInvoice(data: InvoiceData, context: ActionContext): Promise<ActionResult> {
    // Store the action in memory
    const memoryId = memorySystem.store(
      `Created invoice for ${data.customerName} with ${data.items.length} items`,
      ['invoice', 'creation', 'task'],
      'task_result',
      {
        confidence: 0.9,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId,
          context: 'invoice_creation'
        }
      }
    );

    // In a real implementation, this would call the Supabase API
    const mockInvoiceId = `INV-${Date.now()}`;
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    // Store invoice details in memory
    const detailsMemoryId = memorySystem.store(
      `Invoice ${mockInvoiceId}: $${totalAmount.toFixed(2)} total, due ${data.dueDate || 'on receipt'}`,
      ['invoice', mockInvoiceId.toLowerCase(), 'financial'],
      'business_data',
      {
        confidence: 1.0,
        source: 'api_response',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    return {
      success: true,
      message: `✅ Successfully created invoice ${mockInvoiceId} for ${data.customerName}. Total: $${totalAmount.toFixed(2)}. [Mem#${memoryId}] [Mem#${detailsMemoryId}]`,
      data: {
        invoiceId: mockInvoiceId,
        total: totalAmount,
        customer: data.customerName
      },
      memoryIds: [memoryId, detailsMemoryId],
      nextAction: "Would you like me to send this invoice via email or generate a payment link?"
    };
  }

  /**
   * Create a new order
   */
  private async createOrder(data: OrderData, context: ActionContext): Promise<ActionResult> {
    const memoryId = memorySystem.store(
      `Created order for ${data.customerName} with ${data.items.length} items`,
      ['order', 'creation', 'task'],
      'task_result',
      {
        confidence: 0.9,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    const mockOrderId = `ORD-${Date.now()}`;
    const totalAmount = data.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);

    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));

    const detailsMemoryId = memorySystem.store(
      `Order ${mockOrderId}: $${totalAmount.toFixed(2)} total, ${data.items.length} items`,
      ['order', mockOrderId.toLowerCase(), 'sales'],
      'business_data',
      {
        confidence: 1.0,
        source: 'api_response',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    return {
      success: true,
      message: `✅ Successfully created order ${mockOrderId} for ${data.customerName}. Total: $${totalAmount.toFixed(2)}. [Mem#${memoryId}] [Mem#${detailsMemoryId}]`,
      data: {
        orderId: mockOrderId,
        total: totalAmount,
        customer: data.customerName
      },
      memoryIds: [memoryId, detailsMemoryId],
      nextAction: "Would you like me to set up shipping details or payment processing for this order?"
    };
  }

  /**
   * Extract and analyze metrics
   */
  private async extractMetrics(type: string, context: ActionContext): Promise<ActionResult> {
    // Simulate fetching metrics from database
    await new Promise(resolve => setTimeout(resolve, 1200));

    const mockMetrics = {
      revenue: {
        thisMonth: 45678.90,
        lastMonth: 38456.12,
        growth: 18.8
      },
      orders: {
        thisMonth: 234,
        lastMonth: 198,
        growth: 18.2
      },
      customers: {
        total: 1456,
        new: 89,
        returning: 145
      }
    };

    const memoryId = memorySystem.store(
      `Extracted ${type} metrics: Revenue $${mockMetrics.revenue.thisMonth}, ${mockMetrics.orders.thisMonth} orders, ${mockMetrics.customers.new} new customers`,
      ['metrics', 'analytics', type, 'business'],
      'business_data',
      {
        confidence: 1.0,
        source: 'api_response',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    const analysis = this.analyzeMetrics(mockMetrics);
    const analysisMemoryId = memorySystem.store(
      analysis,
      ['analysis', 'insights', 'business'],
      'business_data',
      {
        confidence: 0.8,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    return {
      success: true,
      message: `📊 **Metrics Analysis** [Mem#${memoryId}]\n\n**Revenue:** $${mockMetrics.revenue.thisMonth.toLocaleString()} (+${mockMetrics.revenue.growth}%)\n**Orders:** ${mockMetrics.orders.thisMonth} (+${mockMetrics.orders.growth}%)\n**Customers:** ${mockMetrics.customers.new} new, ${mockMetrics.customers.returning} returning\n\n**Insights:** ${analysis} [Mem#${analysisMemoryId}]`,
      data: mockMetrics,
      memoryIds: [memoryId, analysisMemoryId],
      nextAction: "Would you like me to create a detailed report or set up automated alerts for these metrics?"
    };
  }

  /**
   * Navigate to a specific page
   */
  private async navigateToPage(destination: string, context: ActionContext): Promise<ActionResult> {
    const routes: Record<string, string> = {
      'dashboard': '/dashboard',
      'orders': '/orders',
      'invoices': '/invoicing',
      'customers': '/customers',
      'reports': '/reports',
      'products': '/items',
      'settings': '/settings',
      'payment-links': '/payment-links'
    };

    const route = routes[destination.toLowerCase()];
    
    if (!route) {
      return {
        success: false,
        message: `I don't know how to navigate to "${destination}". Available pages: ${Object.keys(routes).join(', ')}`
      };
    }

    const memoryId = memorySystem.store(
      `Navigated user to ${destination} page (${route})`,
      ['navigation', 'routing', destination],
      'task_result',
      {
        confidence: 1.0,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId,
          context: route
        }
      }
    );

    return {
      success: true,
      message: `🧭 Navigating to ${destination} page... [Mem#${memoryId}]`,
      data: { route, destination },
      memoryIds: [memoryId],
      nextAction: `Once you're on the ${destination} page, I can help you with specific tasks there.`
    };
  }

  /**
   * Create a new customer
   */
  private async createCustomer(data: any, context: ActionContext): Promise<ActionResult> {
    const mockCustomerId = `CUST-${Date.now()}`;
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 600));

    const memoryId = memorySystem.store(
      `Created customer ${data.name || 'Unknown'} (${mockCustomerId})`,
      ['customer', 'creation', 'task'],
      'task_result',
      {
        confidence: 0.9,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    return {
      success: true,
      message: `✅ Successfully created customer ${mockCustomerId}. [Mem#${memoryId}]`,
      data: { customerId: mockCustomerId, ...data },
      memoryIds: [memoryId],
      nextAction: "Would you like to create an order or invoice for this customer?"
    };
  }

  /**
   * Create a payment link
   */
  private async createPaymentLink(data: any, context: ActionContext): Promise<ActionResult> {
    const mockLinkId = `PAY-${Date.now()}`;
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 700));

    const memoryId = memorySystem.store(
      `Created payment link ${mockLinkId} for $${data.amount || 'unspecified amount'}`,
      ['payment-link', 'creation', 'task'],
      'task_result',
      {
        confidence: 0.9,
        source: 'system_inference',
        metadata: {
          brandId: context.brandId,
          sessionId: context.sessionId
        }
      }
    );

    return {
      success: true,
      message: `💳 Successfully created payment link ${mockLinkId}. [Mem#${memoryId}]`,
      data: { linkId: mockLinkId, ...data },
      memoryIds: [memoryId],
      nextAction: "Would you like me to customize the payment page or set up email notifications?"
    };
  }

  /**
   * Helper methods for parameter extraction
   */
  private extractInvoiceParams(input: string): Partial<InvoiceData> {
    const params: Partial<InvoiceData> = {};
    
    // Extract customer name
    const customerMatch = input.match(/(?:for|to)\s+([A-Za-z\s]+?)(?:\s|$|,|\.|with|amount|total)/i);
    if (customerMatch) {
      params.customerName = customerMatch[1].trim();
    }

    // Extract email
    const emailMatch = input.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      params.customerEmail = emailMatch[1];
    }

    // Extract amount/items (simplified)
    const amountMatch = input.match(/\$?([\d,]+(?:\.\d{2})?)/);
    if (amountMatch) {
      const amount = parseFloat(amountMatch[1].replace(',', ''));
      params.items = [{
        description: 'Service/Product',
        quantity: 1,
        price: amount
      }];
    }

    return params;
  }

  private extractOrderParams(input: string): Partial<OrderData> {
    const params: Partial<OrderData> = {};
    
    // Similar extraction logic as invoice
    const customerMatch = input.match(/(?:for|to)\s+([A-Za-z\s]+?)(?:\s|$|,|\.|with|amount|total)/i);
    if (customerMatch) {
      params.customerName = customerMatch[1].trim();
    }

    const emailMatch = input.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      params.customerEmail = emailMatch[1];
    }

    return params;
  }

  private extractMetricType(input: string): string {
    const lower = input.toLowerCase();
    if (lower.includes('revenue') || lower.includes('sales')) return 'revenue';
    if (lower.includes('customer')) return 'customers';
    if (lower.includes('order')) return 'orders';
    if (lower.includes('product')) return 'products';
    return 'general';
  }

  private extractDestination(input: string): string {
    const lower = input.toLowerCase();
    if (lower.includes('dashboard')) return 'dashboard';
    if (lower.includes('order')) return 'orders';
    if (lower.includes('invoice')) return 'invoices';
    if (lower.includes('customer')) return 'customers';
    if (lower.includes('report')) return 'reports';
    if (lower.includes('product') || lower.includes('item')) return 'products';
    if (lower.includes('setting')) return 'settings';
    if (lower.includes('payment')) return 'payment-links';
    return 'dashboard';
  }

  private extractCustomerParams(input: string): any {
    const params: any = {};
    
    const nameMatch = input.match(/(?:customer|client)\s+([A-Za-z\s]+?)(?:\s|$|,|\.|with|email)/i);
    if (nameMatch) {
      params.name = nameMatch[1].trim();
    }

    const emailMatch = input.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      params.email = emailMatch[1];
    }

    return params;
  }

  private extractPaymentLinkParams(input: string): any {
    const params: any = {};
    
    const amountMatch = input.match(/\$?([\d,]+(?:\.\d{2})?)/);
    if (amountMatch) {
      params.amount = parseFloat(amountMatch[1].replace(',', ''));
    }

    return params;
  }

  /**
   * Clarification methods
   */
  private getInvoiceClarifications(params: Partial<InvoiceData>): string[] {
    const clarifications: string[] = [];
    
    if (!params.customerName) {
      clarifications.push("What's the customer's name?");
    }
    if (!params.customerEmail) {
      clarifications.push("What's the customer's email address?");
    }
    if (!params.items || params.items.length === 0) {
      clarifications.push("What items/services should be included and their amounts?");
    }

    return clarifications;
  }

  private getOrderClarifications(params: Partial<OrderData>): string[] {
    const clarifications: string[] = [];
    
    if (!params.customerName) {
      clarifications.push("What's the customer's name?");
    }
    if (!params.items || params.items.length === 0) {
      clarifications.push("What products should be included in this order?");
    }

    return clarifications;
  }

  private getCustomerClarifications(params: any): string[] {
    const clarifications: string[] = [];
    
    if (!params.name) {
      clarifications.push("What's the customer's name?");
    }
    if (!params.email) {
      clarifications.push("What's the customer's email address?");
    }

    return clarifications;
  }

  private getPaymentLinkClarifications(params: any): string[] {
    const clarifications: string[] = [];
    
    if (!params.amount) {
      clarifications.push("What's the payment amount?");
    }

    return clarifications;
  }

  /**
   * Analyze metrics and provide insights
   */
  private analyzeMetrics(metrics: any): string {
    const insights: string[] = [];
    
    if (metrics.revenue.growth > 15) {
      insights.push("Strong revenue growth this month");
    } else if (metrics.revenue.growth < 0) {
      insights.push("Revenue decline needs attention");
    }

    if (metrics.orders.growth > metrics.revenue.growth) {
      insights.push("Order volume growing faster than revenue - check pricing");
    }

    if (metrics.customers.new > 50) {
      insights.push("Excellent customer acquisition rate");
    }

    return insights.length > 0 ? insights.join('. ') : "Steady performance across all metrics";
  }
}

// Export singleton instance
export const agenticActions = new AgenticActions();