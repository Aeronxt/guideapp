import { useState, useEffect, useCallback } from 'react';

interface PaymentTransaction {
  id: string;
  payment_status: 'pending' | 'succeeded' | 'failed' | 'cancelled';
  payment_intent_id?: string;
  total_amount: number;
  currency: string;
  paid_at?: string;
  created_at: string;
  updated_at: string;
}

interface UsePaymentStatusOptions {
  transactionId: string;
  pollInterval?: number; // milliseconds
  maxPolls?: number;
  onStatusUpdate?: (transaction: PaymentTransaction) => void;
}

interface UsePaymentStatusResult {
  transaction: PaymentTransaction | null;
  loading: boolean;
  error: string | null;
  updateStatus: (newStatus: string, additionalData?: any) => Promise<boolean>;
  refetch: () => Promise<void>;
}

export function usePaymentStatus({
  transactionId,
  pollInterval = 3000, // 3 seconds
  maxPolls = 20, // Stop after 1 minute
  onStatusUpdate
}: UsePaymentStatusOptions): UsePaymentStatusResult {
  const [transaction, setTransaction] = useState<PaymentTransaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);
  const [shouldPoll, setShouldPoll] = useState(true);

  const fetchTransaction = useCallback(async () => {
    try {
      const response = await fetch(`/api/ssl-commerce/debug-transaction?transaction_id=${transactionId}`);
      const data = await response.json();
      
      if (response.ok && data.success && data.debug_info.transaction_lookup.found) {
        const txn = data.debug_info.transaction_lookup.data;
        setTransaction(txn);
        
        // Stop polling if payment is no longer pending
        if (txn.payment_status !== 'pending') {
          setShouldPoll(false);
          if (onStatusUpdate) {
            onStatusUpdate(txn);
          }
        }
        
        setError(null);
      } else {
        setError(data.error || 'Failed to fetch transaction');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setLoading(false);
    }
  }, [transactionId, onStatusUpdate]);

  const updateStatus = useCallback(async (newStatus: string, additionalData: any = {}): Promise<boolean> => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/ssl-commerce/update-from-success', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction_id: transactionId,
          status: newStatus,
          ...additionalData
        })
      });

      const result = await response.json();
      
      if (response.ok && result.success) {
        if (result.transaction) {
          setTransaction(result.transaction);
          if (onStatusUpdate) {
            onStatusUpdate(result.transaction);
          }
        }
        
        // Refetch to get latest data
        await fetchTransaction();
        return true;
      } else {
        setError(result.error || 'Failed to update status');
        return false;
      }
    } catch (err: any) {
      setError(err.message || 'Update failed');
      return false;
    } finally {
      setLoading(false);
    }
  }, [transactionId, fetchTransaction, onStatusUpdate]);

  const refetch = useCallback(async () => {
    setLoading(true);
    await fetchTransaction();
  }, [fetchTransaction]);

  // Initial fetch
  useEffect(() => {
    fetchTransaction();
  }, [fetchTransaction]);

  // Polling effect
  useEffect(() => {
    if (!shouldPoll || pollCount >= maxPolls || !transaction || transaction.payment_status !== 'pending') {
      return;
    }

    const interval = setInterval(() => {
      setPollCount(prev => {
        const newCount = prev + 1;
        if (newCount >= maxPolls) {
          setShouldPoll(false);
        }
        return newCount;
      });
      
      fetchTransaction();
    }, pollInterval);

    return () => clearInterval(interval);
  }, [shouldPoll, pollCount, maxPolls, pollInterval, transaction, fetchTransaction]);

  return {
    transaction,
    loading,
    error,
    updateStatus,
    refetch
  };
} 