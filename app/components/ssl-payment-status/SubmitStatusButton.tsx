'use client'

import React, { useState } from 'react';
import { toast } from 'sonner';

interface SubmitStatusButtonProps {
  transId: string;
  paymentStatus: string;
  isSuccess: boolean;
}

export const SubmitStatusButton: React.FC<SubmitStatusButtonProps> = ({
  transId,
  paymentStatus,
  isSuccess
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting || isSubmitted) return;

    try {
      setIsSubmitting(true);
      console.log('🔄 Submitting SSL payment status entry...');

      const payload = {
        tranid: transId,
        payment_status: isSuccess ? 'succeeded' : paymentStatus.toLowerCase()
      };

      console.log('📦 Submit payload:', payload);

      const response = await fetch('/api/ssl-payment-status/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      console.log('📋 Submit result:', result);

      if (response.ok && result.success) {
        console.log('✅ SSL payment status entry created successfully');
        setIsSubmitted(true);
        toast.success('SSL payment status entry created successfully!');
      } else {
        console.error('❌ Failed to create SSL payment status entry:', result);
        toast.error(result.error || 'Failed to create SSL payment status entry');
      }
    } catch (error: any) {
      console.error('❌ Error creating SSL payment status entry:', error);
      toast.error('Error creating SSL payment status entry');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSubmit}
      disabled={isSubmitting || isSubmitted}
      className={`flex-1 inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-10 px-4 py-2 ${
        isSubmitted 
          ? 'bg-gray-400 text-gray-700 cursor-not-allowed' 
          : 'bg-green-600 text-white hover:bg-green-700'
      }`}
    >
      {isSubmitting ? 'Submitting...' : isSubmitted ? 'Submitted ✓' : 'Submit Button'}
    </button>
  );
}; 