import React from 'react';
import { Button } from '@/components/ui/button';
import { MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';

export const ActionButtons: React.FC = () => {
  const router = useRouter();

  return (
    <div className="flex gap-3 mb-8">
      <Button 
        className="bg-blue-600 hover:bg-blue-700"
        onClick={() => router.push('/reports')}
      >
        Go to Balance
      </Button>
      <Button 
        variant="outline" 
        className="text-blue-600 border-blue-600 hover:bg-blue-50 opacity-50 cursor-not-allowed"
        disabled
      >
        Take a payment
      </Button>
      <Button 
        variant="outline" 
        className="text-blue-600 border-blue-600 hover:bg-blue-50 opacity-50 cursor-not-allowed"
        disabled
      >
        Send an invoice
      </Button>
      <Button 
        variant="outline" 
        className="text-blue-600 border-blue-600 hover:bg-blue-50"
        onClick={() => router.push('/items')}
      >
        Add an item
      </Button>
      <Button variant="outline" size="icon">
        <MoreHorizontal className="w-4 h-4" />
      </Button>
    </div>
  );
};
