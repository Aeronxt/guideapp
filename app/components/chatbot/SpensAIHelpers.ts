import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type Brand = Database['public']['Tables']['brands']['Row'];
type Order = Database['public']['Tables']['orders']['Row'];
type Invoice = Database['public']['Tables']['invoices']['Row'];
type PaymentLink = Database['public']['Tables']['payment_links']['Row'];
type PaymentTransaction = Database['public']['Tables']['paymentsubmissions']['Row'];

export interface CustomerAnalytics {
  totalCustomers: number;
  topCustomers: Array<{
    name: string;
    email: string;
    totalSpent: number;
    orderCount: number;
    lastOrderDate: string;
  }>;
  customerGrowth: {
    thisMonth: number;
    lastMonth: number;
    growthRate: number;
  };
  averageCustomerValue: number;
  repeatCustomerRate: number;
}

export interface AdvancedFinancialSummary {
  totalRevenue: number;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
    orders: number;
    invoices: number;
  }>;
  revenueBreakdown: {
    orders: number;
    invoices: number;
    paymentLinks: number;
  };
  growthMetrics: {
    monthOverMonth: number;
    quarterOverQuarter: number;
    yearOverYear: number;
  };
  cashFlowAnalysis: {
    pendingInvoices: number;
    overdueInvoices: number;
    expectedRevenue: number;
  };
}

export class SpensAIHelpers {
  static async getCustomerAnalytics(brandId: string): Promise<CustomerAnalytics | null> {
    try {
      // Fetch all orders for customer analysis
      const { data: orders, error: ordersError } = await supabase
        .from('orders')
        .select('*')
        .eq('brand_id', brandId);

      if (ordersError) throw ordersError;

      // Fetch all invoices for additional customer data
      const { data: invoices, error: invoicesError } = await supabase
        .from('invoices')
        .select('*')
        .eq('brand_id', brandId);

      if (invoicesError) throw invoicesError;

      // Combine customer data from orders and invoices
      const customerMap = new Map<string, {
        name: string;
        email: string;
        totalSpent: number;
        orderCount: number;
        lastOrderDate: Date;
      }>();

      // Process orders
      orders?.forEach(order => {
        if (order.customer_email) {
          const existing = customerMap.get(order.customer_email) || {
            name: order.customer_name || 'Unknown',
            email: order.customer_email,
            totalSpent: 0,
            orderCount: 0,
            lastOrderDate: new Date(order.created_at || new Date())
          };

          existing.totalSpent += order.amount || 0;
          existing.orderCount += 1;
          const orderDate = new Date(order.created_at || new Date());
          if (orderDate > existing.lastOrderDate) {
            existing.lastOrderDate = orderDate;
          }

          customerMap.set(order.customer_email, existing);
        }
      });

      // Process invoices
      invoices?.forEach(invoice => {
        if (invoice.customer_email && invoice.status === 'Paid') {
          const existing = customerMap.get(invoice.customer_email) || {
            name: invoice.customer_name || 'Unknown',
            email: invoice.customer_email,
            totalSpent: 0,
            orderCount: 0,
            lastOrderDate: new Date(invoice.created_at || new Date())
          };

          existing.totalSpent += invoice.price || 0;
          const invoiceDate = new Date(invoice.created_at || new Date());
          if (invoiceDate > existing.lastOrderDate) {
            existing.lastOrderDate = invoiceDate;
          }

          customerMap.set(invoice.customer_email, existing);
        }
      });

      const customers = Array.from(customerMap.values());
      const totalCustomers = customers.length;

      // Calculate top customers
      const topCustomers = customers
        .sort((a, b) => b.totalSpent - a.totalSpent)
        .slice(0, 5)
        .map(customer => ({
          name: customer.name,
          email: customer.email,
          totalSpent: customer.totalSpent,
          orderCount: customer.orderCount,
          lastOrderDate: customer.lastOrderDate.toISOString().split('T')[0]
        }));

      // Calculate customer growth
      const now = new Date();
      const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

      const thisMonthCustomers = customers.filter(c => 
        c.lastOrderDate >= thisMonth
      ).length;

      const lastMonthCustomers = customers.filter(c => 
        c.lastOrderDate >= lastMonth && c.lastOrderDate < thisMonth
      ).length;

      const growthRate = lastMonthCustomers > 0 
        ? ((thisMonthCustomers - lastMonthCustomers) / lastMonthCustomers) * 100 
        : 0;

      // Calculate metrics
      const averageCustomerValue = totalCustomers > 0 
        ? customers.reduce((sum, c) => sum + c.totalSpent, 0) / totalCustomers 
        : 0;

      const repeatCustomers = customers.filter(c => c.orderCount > 1).length;
      const repeatCustomerRate = totalCustomers > 0 ? (repeatCustomers / totalCustomers) * 100 : 0;

      return {
        totalCustomers,
        topCustomers,
        customerGrowth: {
          thisMonth: thisMonthCustomers,
          lastMonth: lastMonthCustomers,
          growthRate
        },
        averageCustomerValue,
        repeatCustomerRate
      };
    } catch (error) {
      console.error('Error fetching customer analytics:', error);
      return null;
    }
  }

  static async getAdvancedFinancialSummary(brandId: string, months: number = 12): Promise<AdvancedFinancialSummary | null> {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(endDate.getMonth() - months);

      // Fetch all financial data
      const [ordersResponse, invoicesResponse, paymentLinksResponse] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .eq('brand_id', brandId)
          .gte('created_at', startDate.toISOString()),
        supabase
          .from('invoices')
          .select('*')
          .eq('brand_id', brandId)
          .gte('created_at', startDate.toISOString()),
        supabase
          .from('payment_links')
          .select(`
            *,
            payment_link_transactions(*)
          `)
          .eq('brand_id', brandId)
      ]);

      const orders = ordersResponse.data || [];
      const invoices = invoicesResponse.data || [];
      const paymentLinks = paymentLinksResponse.data || [];

      // Calculate revenue breakdown
      const orderRevenue = orders.reduce((sum, order) => sum + (order.amount || 0), 0);
      const invoiceRevenue = invoices
        .filter(inv => inv.status === 'Paid')
        .reduce((sum, inv) => sum + (inv.price || 0), 0);
      
      const paymentLinkRevenue = paymentLinks.reduce((sum, link) => {
        const transactions = (link as any).payment_link_transactions || [];
        return sum + transactions
          .filter((t: any) => t.payment_status === 'succeeded')
          .reduce((tSum: number, t: any) => tSum + (t.total_amount || 0), 0);
      }, 0);

      const totalRevenue = orderRevenue + invoiceRevenue + paymentLinkRevenue;

      // Generate monthly breakdown
      const monthlyData = new Map<string, {
        revenue: number;
        orders: number;
        invoices: number;
      }>();

      // Process monthly data
      for (let i = 0; i < months; i++) {
        const date = new Date(endDate);
        date.setMonth(date.getMonth() - i);
        const monthKey = date.toISOString().slice(0, 7); // YYYY-MM format
        
        monthlyData.set(monthKey, {
          revenue: 0,
          orders: 0,
          invoices: 0
        });
      }

      // Aggregate data by month
      orders.forEach(order => {
        const monthKey = order.created_at?.slice(0, 7);
        if (monthKey && monthlyData.has(monthKey)) {
          const data = monthlyData.get(monthKey)!;
          data.revenue += order.amount || 0;
          data.orders += 1;
        }
      });

      invoices.filter(inv => inv.status === 'Paid').forEach(invoice => {
        const monthKey = invoice.created_at?.slice(0, 7);
        if (monthKey && monthlyData.has(monthKey)) {
          const data = monthlyData.get(monthKey)!;
          data.revenue += invoice.price || 0;
          data.invoices += 1;
        }
      });

      const monthlyRevenue = Array.from(monthlyData.entries())
        .map(([month, data]) => ({
          month,
          revenue: data.revenue,
          orders: data.orders,
          invoices: data.invoices
        }))
        .sort((a, b) => a.month.localeCompare(b.month));

      // Calculate growth metrics
      const currentMonth = monthlyRevenue[monthlyRevenue.length - 1];
      const lastMonth = monthlyRevenue[monthlyRevenue.length - 2];
      const currentQuarter = monthlyRevenue.slice(-3).reduce((sum, m) => sum + m.revenue, 0);
      const lastQuarter = monthlyRevenue.slice(-6, -3).reduce((sum, m) => sum + m.revenue, 0);
      const currentYear = monthlyRevenue.slice(-12).reduce((sum, m) => sum + m.revenue, 0);
      const lastYear = monthlyRevenue.slice(-24, -12).reduce((sum, m) => sum + m.revenue, 0);

      const monthOverMonth = lastMonth ? ((currentMonth.revenue - lastMonth.revenue) / lastMonth.revenue) * 100 : 0;
      const quarterOverQuarter = lastQuarter > 0 ? ((currentQuarter - lastQuarter) / lastQuarter) * 100 : 0;
      const yearOverYear = lastYear > 0 ? ((currentYear - lastYear) / lastYear) * 100 : 0;

      // Cash flow analysis
      const pendingInvoices = invoices.filter(inv => inv.status === 'Pending' || inv.status === 'Due').length;
      const overdueInvoices = invoices.filter(inv => {
        if (inv.status !== 'Due') return false;
        const dueDate = new Date(inv.due_date || inv.created_at || new Date());
        return dueDate < new Date();
      }).length;
      
      const expectedRevenue = invoices
        .filter(inv => inv.status === 'Pending' || inv.status === 'Due')
        .reduce((sum, inv) => sum + (inv.price || 0), 0);

      return {
        totalRevenue,
        monthlyRevenue,
        revenueBreakdown: {
          orders: orderRevenue,
          invoices: invoiceRevenue,
          paymentLinks: paymentLinkRevenue
        },
        growthMetrics: {
          monthOverMonth,
          quarterOverQuarter,
          yearOverYear
        },
        cashFlowAnalysis: {
          pendingInvoices,
          overdueInvoices,
          expectedRevenue
        }
      };
    } catch (error) {
      console.error('Error fetching advanced financial summary:', error);
      return null;
    }
  }

  static async getBusinessInsights(brandId: string): Promise<string[]> {
    try {
      const insights: string[] = [];
      
      // Get recent financial data
      const summary = await this.getAdvancedFinancialSummary(brandId, 6);
      const customerAnalytics = await this.getCustomerAnalytics(brandId);
      
      if (!summary || !customerAnalytics) return insights;

      // Revenue insights
      if (summary.growthMetrics.monthOverMonth > 10) {
        insights.push("🚀 Excellent! Your revenue grew by " + summary.growthMetrics.monthOverMonth.toFixed(1) + "% this month.");
      } else if (summary.growthMetrics.monthOverMonth < -5) {
        insights.push("📉 Revenue declined this month. Consider reviewing your marketing strategy or creating more payment links.");
      }

      // Cash flow insights
      if (summary.cashFlowAnalysis.overdueInvoices > 0) {
        insights.push(`⚠️ You have ${summary.cashFlowAnalysis.overdueInvoices} overdue invoices. Following up could improve cash flow.`);
      }

      // Customer insights
      if (customerAnalytics.repeatCustomerRate > 40) {
        insights.push("🎯 Great customer loyalty! " + customerAnalytics.repeatCustomerRate.toFixed(1) + "% of your customers are repeat buyers.");
      } else {
        insights.push("💡 Focus on customer retention - only " + customerAnalytics.repeatCustomerRate.toFixed(1) + "% are repeat customers.");
      }

      // Revenue source insights
      const { orders, invoices, paymentLinks } = summary.revenueBreakdown;
      const total = orders + invoices + paymentLinks;
      
      if (paymentLinks > total * 0.3) {
        insights.push("💳 Payment links are a strong revenue driver! Consider creating more for quick payments.");
      }

      if (invoices > total * 0.5) {
        insights.push("📄 Invoices generate most of your revenue. Consider automating recurring invoices for regular clients.");
      }

      return insights.slice(0, 3); // Return top 3 insights
    } catch (error) {
      console.error('Error generating business insights:', error);
      return [];
    }
  }

  static formatCurrency(amount: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  }

  static generateCSVExport(data: any[], filename: string): void {
    if (!data.length) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const cell = row[header];
        // Escape commas and quotes in CSV
        if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))) {
          return `"${cell.replace(/"/g, '""')}"`;
        }
        return cell;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
} 