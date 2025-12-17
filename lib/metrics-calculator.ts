import { supabase } from '@/integrations/supabase/client';

export interface MetricsData {
  // Revenue Metrics
  mrr: number;
  mrrGrowth: number;
  arr: number;
  newMRR: number;
  churnedMRR: number;
  arpu: number;
  ltv: number;
  grossRevenue: number;
  netRevenue: number;
  revenueByPaymentMethod: { method: string; amount: number }[];
  
  // Billing & Cashflow
  dso: number;
  
  // Customer Metrics
  activeCustomers: number;
  mau: number;
  dau: number;
  wau: number;
  customerChurnRate: number;
  
  // Payment Links
  activePaymentLinks: number;
  paymentLinksCreated: number;
  paymentLinkConversionRate: number;
  
  // Invoices
  invoicesCreated: number;
  invoicesFinalized: number;
  invoiceFunnelRate: number;
  avgTimeToPayment: number;
  
  // Inventory
  stockTurnoverRate: number;
  daysOfInventory: number;
  outOfStockIncidents: number;
  
  // Fulfillment
  avgFulfillmentTime: number;
  deliverySuccessRate: number;
  returnRate: number;
  
  // Team
  activeTeamUsers: number;
  
  // Tax & Compliance
  taxCollected: number;
  unreconciledTransactions: number;
  
  // Trend Data
  mrrTrend: { date: string; value: number }[];
  revenueTrend: { date: string; gross: number; net: number }[];
  customerTrend: { date: string; active: number; churned: number }[];
  churnRateTrend: { date: string; rate: number }[];
}

export interface MetricsFilters {
  brandId: string;
  startDate: Date;
  endDate: Date;
  compareStartDate?: Date;
  compareEndDate?: Date;
}

/**
 * Calculate Monthly Recurring Revenue (MRR)
 * For subscription-based revenue, we'll use payment links with recurring patterns
 */
export async function calculateMRR(filters: MetricsFilters): Promise<number> {
  const { data: paymentLinks } = await supabase
    .from('payment_links')
    .select('total_revenue, created_at')
    .eq('brand_id', filters.brandId)
    .eq('is_active', true);
  
  if (!paymentLinks) return 0;
  
  // Calculate average monthly revenue from active payment links
  const totalRevenue = paymentLinks.reduce((sum, link) => sum + Number(link.total_revenue || 0), 0);
  return totalRevenue;
}

/**
 * Calculate MRR Growth Rate
 */
export async function calculateMRRGrowth(filters: MetricsFilters): Promise<number> {
  const currentMRR = await calculateMRR(filters);
  
  if (!filters.compareStartDate || !filters.compareEndDate) return 0;
  
  const previousMRR = await calculateMRR({
    ...filters,
    startDate: filters.compareStartDate,
    endDate: filters.compareEndDate
  });
  
  if (previousMRR === 0) return 0;
  return ((currentMRR - previousMRR) / previousMRR) * 100;
}

/**
 * Calculate Annual Recurring Revenue (ARR)
 */
export async function calculateARR(filters: MetricsFilters): Promise<number> {
  const mrr = await calculateMRR(filters);
  return mrr * 12;
}

/**
 * Calculate New MRR and Churned MRR
 */
export async function calculateMRRChanges(filters: MetricsFilters): Promise<{ newMRR: number; churnedMRR: number }> {
  const { data: newLinks } = await supabase
    .from('payment_links')
    .select('total_revenue')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const newMRR = newLinks?.reduce((sum, link) => sum + Number(link.total_revenue || 0), 0) || 0;
  
  // For churned MRR, check inactive links that were previously active
  const { data: churnedLinks } = await supabase
    .from('payment_links')
    .select('total_revenue')
    .eq('brand_id', filters.brandId)
    .eq('is_active', false)
    .gte('updated_at', filters.startDate.toISOString())
    .lte('updated_at', filters.endDate.toISOString());
  
  const churnedMRR = churnedLinks?.reduce((sum, link) => sum + Number(link.total_revenue || 0), 0) || 0;
  
  return { newMRR, churnedMRR };
}

/**
 * Calculate Average Revenue Per User (ARPU)
 */
export async function calculateARPU(filters: MetricsFilters): Promise<number> {
  const mrr = await calculateMRR(filters);
  const { data: customers } = await supabase
    .from('clientcustomers')
    .select('id')
    .eq('brand_id', filters.brandId);
  
  const activeCustomers = customers?.length || 0;
  return activeCustomers > 0 ? mrr / activeCustomers : 0;
}

/**
 * Calculate Customer Lifetime Value (LTV)
 */
export async function calculateLTV(filters: MetricsFilters): Promise<number> {
  const arpu = await calculateARPU(filters);
  const avgCustomerLifetimeMonths = 24; // Assume 24 months average lifetime
  return arpu * avgCustomerLifetimeMonths;
}

/**
 * Calculate Gross and Net Revenue (includes orders and property bookings)
 */
export async function calculateRevenue(filters: MetricsFilters): Promise<{ gross: number; net: number }> {
  const [ordersResponse, propertyBookingsResponse] = await Promise.all([
    supabase
      .from('orders')
      .select('amount, original_amount, discount_amount')
      .eq('brand_id', filters.brandId)
      .gte('created_at', filters.startDate.toISOString())
      .lte('created_at', filters.endDate.toISOString()),
    supabase
      .from('property_bookings')
      .select('ratepaid, subtotal_nightly, payment_status, status, created_at')
      .eq('brand_id', filters.brandId)
      .gte('created_at', filters.startDate.toISOString())
      .lte('created_at', filters.endDate.toISOString())
  ]);
  
  const orders = ordersResponse.data || [];
  const propertyBookings = propertyBookingsResponse.data || [];
  
  // Calculate revenue from orders
  const ordersGrossRevenue = orders.reduce((sum, order) => sum + Number(order.original_amount || order.amount || 0), 0);
  const totalDiscounts = orders.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
  
  // Calculate revenue from property bookings
  // Include: paid bookings, confirmed bookings, pending bookings (some people pay at property)
  const propertyBookingsRevenue = propertyBookings
    .filter(booking => {
      const isPaid = booking.payment_status === 'paid';
      const isConfirmed = booking.status === 'confirmed';
      const isPending = booking.status === 'pending' || booking.status === 'requested';
      const isActive = booking.status === 'checked_in' || booking.status === 'checked_out' || booking.status === 'completed';
      const isPaymentPending = booking.payment_status === 'pending' || booking.payment_status === 'partial';
      
      return (isPaid && (isConfirmed || isActive)) || 
             (isPaymentPending && (isConfirmed || isPending || isActive)) ||
             (isConfirmed || isActive);
    })
    .reduce((sum, booking) => {
      const bookingRevenue = Number(booking.ratepaid) || Number(booking.subtotal_nightly) || 0;
      return sum + bookingRevenue;
    }, 0);
  
  // Combine orders and property bookings revenue
  const grossRevenue = ordersGrossRevenue + propertyBookingsRevenue; // Property bookings don't have discounts
  const netRevenue = grossRevenue - totalDiscounts;
  
  return { gross: grossRevenue, net: netRevenue };
}

/**
 * Calculate Revenue by Payment Method
 */
export async function calculateRevenueByPaymentMethod(filters: MetricsFilters): Promise<{ method: string; amount: number }[]> {
  const { data: orders } = await supabase
    .from('orders')
    .select('payment_method, amount')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const revenueByMethod: Record<string, number> = {};
  
  orders?.forEach(order => {
    const method = order.payment_method || 'Unknown';
    revenueByMethod[method] = (revenueByMethod[method] || 0) + Number(order.amount || 0);
  });
  
  return Object.entries(revenueByMethod).map(([method, amount]) => ({ method, amount }));
}

/**
 * Calculate Days Sales Outstanding (DSO)
 */
export async function calculateDSO(filters: MetricsFilters): Promise<number> {
  const { data: invoices } = await supabase
    .from('invoices')
    .select('created_at, updated_at, status')
    .eq('brand_id', filters.brandId)
    .eq('status', 'Paid')
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  if (!invoices || invoices.length === 0) return 0;
  
  const totalDays = invoices.reduce((sum, invoice) => {
    const created = new Date(invoice.created_at!);
    const paid = new Date(invoice.updated_at!);
    const days = Math.floor((paid.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
    return sum + days;
  }, 0);
  
  return totalDays / invoices.length;
}

/**
 * Calculate Active Customers (MAU/DAU/WAU)
 */
export async function calculateActiveCustomers(filters: MetricsFilters): Promise<{ mau: number; dau: number; wau: number }> {
  const now = new Date();
  
  // MAU - Last 30 days
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const { data: mauOrders } = await supabase
    .from('orders')
    .select('customer_email')
    .eq('brand_id', filters.brandId)
    .gte('created_at', monthAgo.toISOString());
  
  const mau = new Set(mauOrders?.map(o => o.customer_email)).size;
  
  // DAU - Last 24 hours
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const { data: dauOrders } = await supabase
    .from('orders')
    .select('customer_email')
    .eq('brand_id', filters.brandId)
    .gte('created_at', dayAgo.toISOString());
  
  const dau = new Set(dauOrders?.map(o => o.customer_email)).size;
  
  // WAU - Last 7 days
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const { data: wauOrders } = await supabase
    .from('orders')
    .select('customer_email')
    .eq('brand_id', filters.brandId)
    .gte('created_at', weekAgo.toISOString());
  
  const wau = new Set(wauOrders?.map(o => o.customer_email)).size;
  
  return { mau, dau, wau };
}

/**
 * Calculate Customer Churn Rate
 */
export async function calculateChurnRate(filters: MetricsFilters): Promise<number> {
  const { data: startCustomers } = await supabase
    .from('orders')
    .select('customer_email')
    .eq('brand_id', filters.brandId)
    .lt('created_at', filters.startDate.toISOString());
  
  const startCustomerSet = new Set(startCustomers?.map(o => o.customer_email));
  const startCount = startCustomerSet.size;
  
  if (startCount === 0) return 0;
  
  const { data: endCustomers } = await supabase
    .from('orders')
    .select('customer_email')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const endCustomerSet = new Set(endCustomers?.map(o => o.customer_email));
  
  // Customers who churned = customers at start who didn't order in period
  let churnedCount = 0;
  startCustomerSet.forEach(email => {
    if (!endCustomerSet.has(email)) {
      churnedCount++;
    }
  });
  
  return (churnedCount / startCount) * 100;
}

/**
 * Calculate Payment Link Metrics
 */
export async function calculatePaymentLinkMetrics(filters: MetricsFilters): Promise<{
  active: number;
  created: number;
  conversionRate: number;
}> {
  const { data: allLinks } = await supabase
    .from('payment_links')
    .select('id, is_active, view_count, conversion_count, created_at')
    .eq('brand_id', filters.brandId);
  
  const activeLinks = allLinks?.filter(link => link.is_active).length || 0;
  
  const createdLinks = allLinks?.filter(link => {
    const created = new Date(link.created_at!);
    return created >= filters.startDate && created <= filters.endDate;
  }).length || 0;
  
  const totalViews = allLinks?.reduce((sum, link) => sum + (link.view_count || 0), 0) || 0;
  const totalConversions = allLinks?.reduce((sum, link) => sum + (link.conversion_count || 0), 0) || 0;
  
  const conversionRate = totalViews > 0 ? (totalConversions / totalViews) * 100 : 0;
  
  return { active: activeLinks, created: createdLinks, conversionRate };
}

/**
 * Calculate Invoice Metrics
 */
export async function calculateInvoiceMetrics(filters: MetricsFilters): Promise<{
  created: number;
  finalized: number;
  funnelRate: number;
  avgTimeToPayment: number;
}> {
  const { data: invoices } = await supabase
    .from('invoices')
    .select('status, created_at, updated_at')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const created = invoices?.length || 0;
  const finalized = invoices?.filter(inv => inv.status === 'Paid').length || 0;
  const funnelRate = created > 0 ? (finalized / created) * 100 : 0;
  
  const paidInvoices = invoices?.filter(inv => inv.status === 'Paid') || [];
  const totalDays = paidInvoices.reduce((sum, invoice) => {
    const createdDate = new Date(invoice.created_at!);
    const paidDate = new Date(invoice.updated_at!);
    return sum + Math.floor((paidDate.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24));
  }, 0);
  
  const avgTimeToPayment = paidInvoices.length > 0 ? totalDays / paidInvoices.length : 0;
  
  return { created, finalized, funnelRate, avgTimeToPayment };
}

/**
 * Calculate Inventory Metrics
 */
export async function calculateInventoryMetrics(filters: MetricsFilters): Promise<{
  stockTurnoverRate: number;
  daysOfInventory: number;
  outOfStockIncidents: number;
}> {
  const { data: products } = await supabase
    .from('clothes')
    .select('stock_by_color_size, original_price')
    .eq('brand_id', filters.brandId);
  
  // Calculate total stock value
  let totalStockValue = 0;
  let totalStock = 0;
  let outOfStockCount = 0;
  
  products?.forEach(product => {
    if (product.stock_by_color_size) {
      let productStock = 0;
      try {
        const stockData = product.stock_by_color_size as Record<string, any>;
        Object.values(stockData).forEach((colorStock) => {
          if (typeof colorStock === 'object' && colorStock !== null) {
            Object.values(colorStock as Record<string, unknown>).forEach((stock) => {
              productStock += Number(stock) || 0;
            });
          }
        });
      } catch (error) {
        console.error('Error parsing stock data:', error);
      }
      
      totalStock += productStock;
      totalStockValue += productStock * Number(product.original_price || 0);
      
      if (productStock === 0) {
        outOfStockCount++;
      }
    }
  });
  
  // Get COGS (Cost of Goods Sold) from orders
  const { data: orders } = await supabase
    .from('orders')
    .select('amount')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const cogs = orders?.reduce((sum, order) => sum + Number(order.amount || 0), 0) || 0;
  
  const avgInventoryValue = totalStockValue;
  const stockTurnoverRate = avgInventoryValue > 0 ? cogs / avgInventoryValue : 0;
  const daysOfInventory = stockTurnoverRate > 0 ? 365 / stockTurnoverRate : 0;
  
  return {
    stockTurnoverRate,
    daysOfInventory,
    outOfStockIncidents: outOfStockCount
  };
}

/**
 * Calculate Fulfillment Metrics
 */
export async function calculateFulfillmentMetrics(filters: MetricsFilters): Promise<{
  avgFulfillmentTime: number;
  deliverySuccessRate: number;
  returnRate: number;
}> {
  const { data: orders } = await supabase
    .from('orders')
    .select('created_at, updated_at, order_status')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  const shippedOrders = orders?.filter(o => o.order_status === 'shipped' || o.order_status === 'delivered') || [];
  
  const totalFulfillmentTime = shippedOrders.reduce((sum, order) => {
    const created = new Date(order.created_at!);
    const shipped = new Date(order.updated_at!);
    return sum + Math.floor((shipped.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
  }, 0);
  
  const avgFulfillmentTime = shippedOrders.length > 0 ? totalFulfillmentTime / shippedOrders.length : 0;
  
  const deliveredOrders = orders?.filter(o => o.order_status === 'delivered').length || 0;
  const totalOrders = orders?.length || 0;
  const deliverySuccessRate = totalOrders > 0 ? (deliveredOrders / totalOrders) * 100 : 0;
  
  const returnedOrders = orders?.filter(o => o.order_status === 'returned').length || 0;
  const returnRate = totalOrders > 0 ? (returnedOrders / totalOrders) * 100 : 0;
  
  return { avgFulfillmentTime, deliverySuccessRate, returnRate };
}

/**
 * Calculate Team Metrics
 */
export async function calculateTeamMetrics(filters: MetricsFilters): Promise<number> {
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id')
    .eq('brand_id', filters.brandId);
  
  return profiles?.length || 0;
}

/**
 * Calculate Tax Collected
 */
export async function calculateTaxCollected(filters: MetricsFilters): Promise<number> {
  const { data: invoices } = await supabase
    .from('invoices')
    .select('tax_amount')
    .eq('brand_id', filters.brandId)
    .gte('created_at', filters.startDate.toISOString())
    .lte('created_at', filters.endDate.toISOString());
  
  return invoices?.reduce((sum, inv) => sum + Number(inv.tax_amount || 0), 0) || 0;
}

/**
 * Calculate MRR Trend Data
 */
export async function calculateMRRTrend(filters: MetricsFilters): Promise<{ date: string; value: number }[]> {
  const days = Math.floor((filters.endDate.getTime() - filters.startDate.getTime()) / (1000 * 60 * 60 * 24));
  const dataPoints: { date: string; value: number }[] = [];
  
  for (let i = 0; i <= days; i += Math.max(1, Math.floor(days / 30))) {
    const date = new Date(filters.startDate.getTime() + i * 24 * 60 * 60 * 1000);
    const mrr = await calculateMRR({
      ...filters,
      startDate: new Date(date.getTime() - 30 * 24 * 60 * 60 * 1000),
      endDate: date
    });
    
    dataPoints.push({
      date: date.toISOString().split('T')[0],
      value: mrr
    });
  }
  
  return dataPoints;
}

/**
 * Main function to calculate all metrics
 */
export async function calculateAllMetrics(filters: MetricsFilters): Promise<MetricsData> {
  const [
    mrr,
    mrrGrowth,
    arr,
    mrrChanges,
    arpu,
    ltv,
    revenue,
    revenueByPaymentMethod,
    dso,
    activeCustomers,
    churnRate,
    paymentLinkMetrics,
    invoiceMetrics,
    inventoryMetrics,
    fulfillmentMetrics,
    activeTeamUsers,
    taxCollected,
    mrrTrend
  ] = await Promise.all([
    calculateMRR(filters),
    calculateMRRGrowth(filters),
    calculateARR(filters),
    calculateMRRChanges(filters),
    calculateARPU(filters),
    calculateLTV(filters),
    calculateRevenue(filters),
    calculateRevenueByPaymentMethod(filters),
    calculateDSO(filters),
    calculateActiveCustomers(filters),
    calculateChurnRate(filters),
    calculatePaymentLinkMetrics(filters),
    calculateInvoiceMetrics(filters),
    calculateInventoryMetrics(filters),
    calculateFulfillmentMetrics(filters),
    calculateTeamMetrics(filters),
    calculateTaxCollected(filters),
    calculateMRRTrend(filters)
  ]);
  
  return {
    mrr,
    mrrGrowth,
    arr,
    newMRR: mrrChanges.newMRR,
    churnedMRR: mrrChanges.churnedMRR,
    arpu,
    ltv,
    grossRevenue: revenue.gross,
    netRevenue: revenue.net,
    revenueByPaymentMethod,
    dso,
    activeCustomers: activeCustomers.mau,
    mau: activeCustomers.mau,
    dau: activeCustomers.dau,
    wau: activeCustomers.wau,
    customerChurnRate: churnRate,
    activePaymentLinks: paymentLinkMetrics.active,
    paymentLinksCreated: paymentLinkMetrics.created,
    paymentLinkConversionRate: paymentLinkMetrics.conversionRate,
    invoicesCreated: invoiceMetrics.created,
    invoicesFinalized: invoiceMetrics.finalized,
    invoiceFunnelRate: invoiceMetrics.funnelRate,
    avgTimeToPayment: invoiceMetrics.avgTimeToPayment,
    stockTurnoverRate: inventoryMetrics.stockTurnoverRate,
    daysOfInventory: inventoryMetrics.daysOfInventory,
    outOfStockIncidents: inventoryMetrics.outOfStockIncidents,
    avgFulfillmentTime: fulfillmentMetrics.avgFulfillmentTime,
    deliverySuccessRate: fulfillmentMetrics.deliverySuccessRate,
    returnRate: fulfillmentMetrics.returnRate,
    activeTeamUsers,
    taxCollected,
    unreconciledTransactions: 0, // Placeholder
    mrrTrend,
    revenueTrend: [], // Placeholder
    customerTrend: [], // Placeholder
    churnRateTrend: [] // Placeholder
  };
}

