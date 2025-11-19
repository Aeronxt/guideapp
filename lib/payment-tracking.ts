import { supabase } from '@/integrations/supabase/client';

export interface PaymentTrackingResult {
  success: boolean;
  error?: string;
  conversion_count?: number;
  total_revenue?: number;
}

/**
 * Updates payment link revenue and conversion statistics when a payment succeeds
 * @param paymentLinkId - The ID of the payment link
 * @param revenue - The revenue amount to add
 * @param currency - The currency of the revenue
 * @param transactionId - The transaction ID for logging
 * @returns Result of the tracking update
 */
export async function updatePaymentLinkStats(
  paymentLinkId: string,
  revenue: number,
  currency: string = 'BDT',
  transactionId?: string
): Promise<PaymentTrackingResult> {
  try {
    console.log('📊 Updating payment link stats:', {
      paymentLinkId,
      revenue,
      currency,
      transactionId
    });

    // Get current payment link data
    const { data: paymentLink, error: fetchError } = await supabase
      .from('payment_links')
      .select('conversion_count, total_revenue, revenue_currency')
      .eq('id', paymentLinkId)
      .single();

    if (fetchError) {
      console.error('❌ Failed to fetch payment link:', fetchError);
      return { success: false, error: fetchError.message };
    }

    if (!paymentLink) {
      console.error('❌ Payment link not found:', paymentLinkId);
      return { success: false, error: 'Payment link not found' };
    }

    // Calculate new values
    const newConversionCount = (paymentLink.conversion_count || 0) + 1;
    
    // Handle currency conversion if needed (for now, just track in original currency)
    let newTotalRevenue = (paymentLink.total_revenue || 0);
    let trackingCurrency = paymentLink.revenue_currency || currency;

    if (!paymentLink.revenue_currency || paymentLink.revenue_currency === currency) {
      // Same currency or first revenue entry
      newTotalRevenue += revenue;
      trackingCurrency = currency;
    } else {
      // Different currency - for now, just add without conversion
      // In the future, you might want to implement currency conversion
      newTotalRevenue += revenue;
      console.warn('⚠️ Currency mismatch - adding revenue without conversion:', {
        existing: paymentLink.revenue_currency,
        new: currency
      });
    }

    console.log('📈 Updating stats:', {
      conversionCount: `${paymentLink.conversion_count} → ${newConversionCount}`,
      revenue: `${paymentLink.total_revenue} → ${newTotalRevenue}`,
      currency: trackingCurrency
    });

    // Update payment link with new stats
    const { error: updateError } = await supabase
      .from('payment_links')
      .update({
        conversion_count: newConversionCount,
        total_revenue: newTotalRevenue,
        revenue_currency: trackingCurrency,
        updated_at: new Date().toISOString()
      })
      .eq('id', paymentLinkId);

    if (updateError) {
      console.error('❌ Failed to update payment link stats:', updateError);
      return { success: false, error: updateError.message };
    }

    console.log('✅ Payment link stats updated successfully:', {
      paymentLinkId,
      newConversionCount,
      newTotalRevenue,
      currency: trackingCurrency,
      transactionId
    });

    return {
      success: true,
      conversion_count: newConversionCount,
      total_revenue: newTotalRevenue
    };

  } catch (error: any) {
    console.error('❌ Error updating payment link stats:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Updates payment link stats when a payment status changes from non-successful to successful
 * Checks if this is a new successful payment to avoid double-counting
 * @param transactionId - The transaction ID
 * @returns Result of the tracking update
 */
export async function updatePaymentLinkStatsForTransaction(
  transactionId: string
): Promise<PaymentTrackingResult> {
  try {
    console.log('🔍 Checking transaction for payment link stats update:', transactionId);

    // Get transaction details with payment link info
    const { data: transaction, error: transactionError } = await supabase
      .from('payment_link_transactions')
      .select(`
        id,
        payment_link_id,
        payment_status,
        total_amount,
        currency,
        custom_form_data,
        payment_links:payment_link_id (
          id,
          conversion_count,
          total_revenue,
          revenue_currency
        )
      `)
      .eq('id', transactionId)
      .single();

    if (transactionError || !transaction) {
      console.error('❌ Transaction not found:', transactionError);
      return { success: false, error: 'Transaction not found' };
    }

    // Check if payment is successful
    if (transaction.payment_status !== 'succeeded') {
      console.log('ℹ️ Transaction not successful, skipping stats update:', {
        transactionId,
        status: transaction.payment_status
      });
      return { success: true, conversion_count: 0, total_revenue: 0 };
    }

    // Check if we've already counted this transaction to avoid double-counting
    const customFormData = transaction.custom_form_data as any || {};
    const hasAlreadyCounted = 
      customFormData.stats_updated === true ||
      customFormData.ssl_commerce_validation?.stats_updated === true ||
      customFormData.ssl_commerce_callback?.stats_updated === true;

    if (hasAlreadyCounted) {
      console.log('ℹ️ Transaction already counted, skipping stats update:', transactionId);
      return { success: true, conversion_count: 0, total_revenue: 0 };
    }

    // Update payment link stats
    const result = await updatePaymentLinkStats(
      transaction.payment_link_id,
      parseFloat(transaction.total_amount.toString()),
      transaction.currency,
      transactionId
    );

    if (result.success) {
      // Mark transaction as counted to prevent double-counting
      const updatedCustomFormData = {
        ...customFormData,
        stats_updated: true,
        stats_updated_at: new Date().toISOString()
      };

      await supabase
        .from('payment_link_transactions')
        .update({
          custom_form_data: updatedCustomFormData,
          updated_at: new Date().toISOString()
        })
        .eq('id', transactionId);

      console.log('✅ Transaction marked as counted for stats:', transactionId);
    }

    return result;

  } catch (error: any) {
    console.error('❌ Error updating payment link stats for transaction:', error);
    return { success: false, error: error.message };
  }
} 