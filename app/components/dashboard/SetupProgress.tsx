
import React from 'react';
import { Progress } from '@/components/ui/progress';
import { ArrowRight } from 'lucide-react';

export const SetupProgress: React.FC = () => {
  return (
    <div className="bg-white rounded-lg p-6 mb-8 border border-gray-200">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">You're 75% set up.</h3>
          <Progress value={75} className="w-96" />
        </div>
        <ArrowRight className="w-5 h-5 text-blue-600" />
      </div>
    </div>
  );
};
