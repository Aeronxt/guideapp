import { supabase } from '@/integrations/supabase/client';

interface OrderData {
  customer_name: string;
  customer_email: string;
  phone_number: string;
  amount: number;
  payment_status: string;
  brand_id: string;
  tracking_number?: string;
  address?: string;
}

interface CustomerTrackingResult {
  success: boolean;
  error?: string;
  customer_id?: string;
}

/**
 * Updates customer purchase totals based on order completion
 * Handles both new and existing customers
 */
export async function updateCustomerPurchaseTracking(orderData: OrderData): Promise<CustomerTrackingResult> {
  try {
    const {
      customer_name,
      customer_email,
      phone_number,
      amount,
      payment_status,
      brand_id,
      tracking_number,
      address
    } = orderData;

    // First, try to find existing customer by email and brand
    let existingCustomer = null;
    if (customer_email) {
      const { data: customerData, error: customerError } = await supabase
        .from('clientcustomers')
        .select('*')
        .eq('email_address', customer_email)
        .eq('brand_id', brand_id)
        .maybeSingle();

      if (customerError && customerError.code !== 'PGRST116') {
        console.error('Error checking for existing customer:', customerError);
        return { success: false, error: customerError.message };
      }

      existingCustomer = customerData;
    }

    // If no customer found by email, try by name and phone (for cases where email might be different)
    if (!existingCustomer && customer_name && phone_number) {
      const { data: customerData, error: customerError } = await supabase
        .from('clientcustomers')
        .select('*')
        .eq('customer_name', customer_name)
        .eq('phone_number', phone_number)
        .eq('brand_id', brand_id)
        .maybeSingle();

      if (customerError && customerError.code !== 'PGRST116') {
        console.error('Error checking for existing customer by name/phone:', customerError);
        return { success: false, error: customerError.message };
      }

      existingCustomer = customerData;
    }

    // Calculate new totals based on payment status
    const currentTotalPurchases = existingCustomer?.total_purchases || 0;
    const currentDueAmount = existingCustomer?.due_amount || 0;
    const currentPaidAmount = existingCustomer?.paid_amount || 0;
    const currentPendingAmount = existingCustomer?.pending_amount || 0;

    // Update totals based on payment status
    let newTotalPurchases = currentTotalPurchases + amount;
    let newDueAmount = currentDueAmount;
    let newPaidAmount = currentPaidAmount;
    let newPendingAmount = currentPendingAmount;

    // Determine where to add the amount based on payment status
    const isPaid = payment_status === 'completed' || payment_status === 'paid';
    const isPending = payment_status === 'pending' || payment_status === 'pending_payment';

    if (isPaid) {
      newPaidAmount += amount;
    } else if (isPending) {
      newDueAmount += amount;
      newPendingAmount += amount;
    } else {
      // For other statuses, add to due amount by default
      newDueAmount += amount;
    }

    // Update tracking numbers array
    let updatedTrackingNumbers = existingCustomer?.tracking_numbers || [];
    if (tracking_number && Array.isArray(updatedTrackingNumbers)) {
      if (!updatedTrackingNumbers.includes(tracking_number)) {
        updatedTrackingNumbers.push(tracking_number);
      }
    } else if (tracking_number) {
      updatedTrackingNumbers = [tracking_number];
    }

    if (existingCustomer) {
      // Update existing customer
      const { data: updatedCustomer, error: updateError } = await supabase
        .from('clientcustomers')
        .update({
          total_purchases: newTotalPurchases,
          due_amount: newDueAmount,
          paid_amount: newPaidAmount,
          pending_amount: newPendingAmount,
          tracking_numbers: updatedTrackingNumbers,
          // Update contact info if it has changed
          customer_name: customer_name || existingCustomer.customer_name,
          phone_number: phone_number || existingCustomer.phone_number,
          billing_address: address || existingCustomer.billing_address,
        })
        .eq('id', existingCustomer.id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating existing customer:', updateError);
        return { success: false, error: updateError.message };
      }

      console.log('Updated existing customer:', updatedCustomer);
      return { success: true, customer_id: existingCustomer.id };

    } else {
      // Create new customer
      const newCustomerData = {
        customer_name,
        email_address: customer_email,
        phone_number,
        brand_id,
        total_purchases: newTotalPurchases,
        due_amount: newDueAmount,
        paid_amount: newPaidAmount,
        pending_amount: newPendingAmount,
        tracking_numbers: updatedTrackingNumbers,
        billing_address: address || null,
        currency: 'USD', // Default currency
        credit_limit: null,
        // Set other fields to null for now
        account_number: null,
        additional_contact_name: null,
        additional_contact_email: null,
        additional_contact_phone_number: null,
        delivery_address: null,
        website: null,
        business_identification_number_1: null,
        business_identification_number_2: null,
        business_identification_number_3: null,
        invoice_id: null,
        payment_links_id: null,
        payment_links_transaction_id: null,
      };

      const { data: newCustomer, error: insertError } = await supabase
        .from('clientcustomers')
        .insert([newCustomerData])
        .select()
        .single();

      if (insertError) {
        console.error('Error creating new customer:', insertError);
        return { success: false, error: insertError.message };
      }

      console.log('Created new customer:', newCustomer);
      return { success: true, customer_id: newCustomer.id };
    }

  } catch (error) {
    console.error('Unexpected error in updateCustomerPurchaseTracking:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

/**
 * Updates customer totals when payment status changes
 * Used for updating existing orders when payment status is updated
 */
export async function updateCustomerPaymentStatus(
  customer_email: string,
  brand_id: string,
  amount: number,
  oldPaymentStatus: string,
  newPaymentStatus: string
): Promise<CustomerTrackingResult> {
  try {
    // Find the customer
    const { data: customer, error: customerError } = await supabase
      .from('clientcustomers')
      .select('*')
      .eq('email_address', customer_email)
      .eq('brand_id', brand_id)
      .maybeSingle();

    if (customerError) {
      console.error('Error finding customer for payment update:', customerError);
      return { success: false, error: customerError.message };
    }

    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }

    // Calculate adjustments based on status change
    let dueAdjustment = 0;
    let paidAdjustment = 0;
    let pendingAdjustment = 0;

    // Remove from old status
    const oldIsPaid = oldPaymentStatus === 'completed' || oldPaymentStatus === 'paid';
    const oldIsPending = oldPaymentStatus === 'pending' || oldPaymentStatus === 'pending_payment';

    if (oldIsPaid) {
      paidAdjustment -= amount;
    } else if (oldIsPending) {
      dueAdjustment -= amount;
      pendingAdjustment -= amount;
    } else {
      dueAdjustment -= amount;
    }

    // Add to new status
    const newIsPaid = newPaymentStatus === 'completed' || newPaymentStatus === 'paid';
    const newIsPending = newPaymentStatus === 'pending' || newPaymentStatus === 'pending_payment';

    if (newIsPaid) {
      paidAdjustment += amount;
    } else if (newIsPending) {
      dueAdjustment += amount;
      pendingAdjustment += amount;
    } else {
      dueAdjustment += amount;
    }

    // Apply adjustments
    const newDueAmount = Math.max(0, (customer.due_amount || 0) + dueAdjustment);
    const newPaidAmount = Math.max(0, (customer.paid_amount || 0) + paidAdjustment);
    const newPendingAmount = Math.max(0, (customer.pending_amount || 0) + pendingAdjustment);

    // Update customer
    const { data: updatedCustomer, error: updateError } = await supabase
      .from('clientcustomers')
      .update({
        due_amount: newDueAmount,
        paid_amount: newPaidAmount,
        pending_amount: newPendingAmount,
      })
      .eq('id', customer.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating customer payment status:', updateError);
      return { success: false, error: updateError.message };
    }

    console.log('Updated customer payment status:', updatedCustomer);
    return { success: true, customer_id: customer.id };

  } catch (error) {
    console.error('Unexpected error in updateCustomerPaymentStatus:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
} 