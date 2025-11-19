import { supabase } from '@/integrations/supabase/client';

interface AwardPointsParams {
  userId: string;
  brandId: string;
  points: number;
  reason: string;
}

/**
 * Award points to a user for their brand
 * Only awards points if the user has joined SpensPoints
 */
export async function awardPoints({ userId, brandId, points, reason }: AwardPointsParams) {
  try {
    // Check if user has joined SpensPoints
    const { data: spensPointsData, error: fetchError } = await supabase
      .from('spenspoints')
      .select('*')
      .eq('user_id', userId)
      .eq('brand_id', brandId)
      .single();

    if (fetchError || !spensPointsData) {
      console.log('User has not joined SpensPoints yet');
      return { success: false, message: 'User not enrolled in SpensPoints' };
    }

    // Calculate new totals
    const newTotalPoints = (spensPointsData.total_points || 0) + points;
    const newLifetimeEarned = (spensPointsData.lifetime_earned || 0) + points;
    const newPointsAvailable = (spensPointsData.points_available || 0) + points;

    // Determine new tier based on total points
    let newTier: 'Blue' | 'Silver' | 'Sapphire' | 'Diamond' = 'Blue';
    if (newTotalPoints >= 35000) {
      newTier = 'Diamond';
    } else if (newTotalPoints >= 15000) {
      newTier = 'Sapphire';
    } else if (newTotalPoints >= 5000) {
      newTier = 'Silver';
    }

    // Update the spenspoints record
    const { error: updateError } = await supabase
      .from('spenspoints')
      .update({
        total_points: newTotalPoints,
        lifetime_earned: newLifetimeEarned,
        points_available: newPointsAvailable,
        tier_level: newTier,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('brand_id', brandId);

    if (updateError) {
      console.error('Error updating SpensPoints:', updateError);
      return { success: false, message: 'Failed to update points' };
    }

    console.log(`✅ Awarded ${points} points for: ${reason}`);
    return { 
      success: true, 
      message: `Awarded ${points} points`,
      newTotalPoints,
      newTier
    };
  } catch (error) {
    console.error('Error awarding points:', error);
    return { success: false, message: 'Error awarding points' };
  }
}

/**
 * Award points when an invoice is marked as paid
 */
export async function awardPointsForPaidInvoice(userId: string, brandId: string) {
  return await awardPoints({
    userId,
    brandId,
    points: 100,
    reason: 'Invoice marked as paid'
  });
}

/**
 * Award points when a payment link transaction is successful
 */
export async function awardPointsForPaymentLink(userId: string, brandId: string) {
  return await awardPoints({
    userId,
    brandId,
    points: 120,
    reason: 'Payment link transaction successful'
  });
}

/**
 * Check if a customer is making their 2nd purchase and award points
 */
export async function checkAndAwardRepeatCustomerPoints(
  userId: string, 
  brandId: string, 
  customerEmail: string
) {
  try {
    // Count total invoices for this customer
    const { data: invoices, error: invoiceError } = await supabase
      .from('invoices')
      .select('id')
      .eq('brand_id', brandId)
      .eq('customer_email', customerEmail)
      .eq('status', 'Paid');

    const invoiceCount = invoices?.length || 0;

    // Count total orders for this customer
    const { data: orders, error: orderError } = await supabase
      .from('orders')
      .select('id')
      .eq('brand_id', brandId)
      .eq('customer_email', customerEmail)
      .in('payment_status', ['paid', 'succeeded']);

    const orderCount = orders?.length || 0;

    const totalPurchases = invoiceCount + orderCount;

    // Award points only on the 2nd purchase
    if (totalPurchases === 2) {
      return await awardPoints({
        userId,
        brandId,
        points: 140,
        reason: 'Customer made their 2nd purchase'
      });
    }

    return { success: false, message: 'Not a qualifying repeat customer' };
  } catch (error) {
    console.error('Error checking repeat customer:', error);
    return { success: false, message: 'Error checking repeat customer' };
  }
}

/**
 * Check invoice milestones and award bonus points
 * Awards 1400 points for every 100 paid invoices
 */
export async function checkInvoiceMilestone(userId: string, brandId: string) {
  try {
    const { data: invoices, error } = await supabase
      .from('invoices')
      .select('id')
      .eq('brand_id', brandId)
      .eq('status', 'Paid');

    if (error || !invoices) {
      return { success: false, message: 'Error fetching invoices' };
    }

    const invoiceCount = invoices.length;

    // Check if we just hit a 100 invoice milestone
    if (invoiceCount % 100 === 0 && invoiceCount > 0) {
      return await awardPoints({
        userId,
        brandId,
        points: 1400,
        reason: `Milestone: ${invoiceCount} paid invoices`
      });
    }

    return { success: false, message: 'Milestone not reached' };
  } catch (error) {
    console.error('Error checking invoice milestone:', error);
    return { success: false, message: 'Error checking milestone' };
  }
}

/**
 * Check customer milestones and award bonus points
 * Awards 100 points for 50 customers, 300 points for 100 customers
 */
export async function checkCustomerMilestone(userId: string, brandId: string) {
  try {
    const { data: customers, error } = await supabase
      .from('clientcustomers')
      .select('id')
      .eq('brand_id', brandId);

    if (error || !customers) {
      return { success: false, message: 'Error fetching customers' };
    }

    const customerCount = customers.length;

    // Check for 50 customer milestone
    if (customerCount === 50) {
      return await awardPoints({
        userId,
        brandId,
        points: 100,
        reason: 'Milestone: 50 customers added'
      });
    }

    // Check for 100 customer milestone
    if (customerCount === 100) {
      return await awardPoints({
        userId,
        brandId,
        points: 300,
        reason: 'Milestone: 100 customers added'
      });
    }

    return { success: false, message: 'Milestone not reached' };
  } catch (error) {
    console.error('Error checking customer milestone:', error);
    return { success: false, message: 'Error checking milestone' };
  }
}

/**
 * Combined function to handle all point awards when an invoice is paid
 */
export async function handleInvoicePaidPoints(
  userId: string, 
  brandId: string, 
  customerEmail: string
) {
  const results = [];

  // 1. Award points for the paid invoice
  const invoicePoints = await awardPointsForPaidInvoice(userId, brandId);
  results.push(invoicePoints);

  // 2. Check and award repeat customer points
  const repeatCustomerPoints = await checkAndAwardRepeatCustomerPoints(
    userId, 
    brandId, 
    customerEmail
  );
  results.push(repeatCustomerPoints);

  // 3. Check invoice milestone
  const milestonePoints = await checkInvoiceMilestone(userId, brandId);
  results.push(milestonePoints);

  return results;
}

/**
 * Combined function to handle all point awards when a payment link is paid
 */
export async function handlePaymentLinkPaidPoints(
  userId: string, 
  brandId: string, 
  customerEmail?: string
) {
  const results = [];

  // 1. Award points for the payment link
  const paymentLinkPoints = await awardPointsForPaymentLink(userId, brandId);
  results.push(paymentLinkPoints);

  // 2. Check and award repeat customer points if email provided
  if (customerEmail) {
    const repeatCustomerPoints = await checkAndAwardRepeatCustomerPoints(
      userId, 
      brandId, 
      customerEmail
    );
    results.push(repeatCustomerPoints);
  }

  return results;
}







