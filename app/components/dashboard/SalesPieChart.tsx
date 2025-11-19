import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Pie } from 'react-chartjs-2';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { useCurrency } from '@/contexts/CurrencyContext';

ChartJS.register(ArcElement, Tooltip, Legend);

interface SalesPieChartProps {
  height?: number;
}

const SalesPieChart: React.FC<SalesPieChartProps> = ({ height = 64 }) => {
  const { categoryData, loading, error } = useDashboardData();
  const { getCurrencySymbol } = useCurrency();

  if (loading) {
    return (
      <div className="h-64 w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-64 w-full flex items-center justify-center text-red-500">
        <p>Error loading category data: {error}</p>
      </div>
    );
  }

  // Use top 6 categories to avoid overcrowding
  const topCategories = categoryData.slice(0, 6);
  const otherCategories = categoryData.slice(6);
  
  // Calculate "Others" category if there are more than 6 categories
  const othersData = otherCategories.length > 0 ? {
    category: 'Others',
    sales: otherCategories.reduce((sum, cat) => sum + cat.sales, 0),
    revenue: otherCategories.reduce((sum, cat) => sum + cat.revenue, 0),
    percentage: otherCategories.reduce((sum, cat) => sum + cat.percentage, 0)
  } : null;

  const finalData = othersData ? [...topCategories, othersData] : topCategories;

  // Generate colors for categories
  const colors = [
    '#3B82F6', // Blue
    '#EF4444', // Red
    '#10B981', // Green
    '#F59E0B', // Yellow
    '#8B5CF6', // Purple
    '#06B6D4', // Cyan
    '#6B7280', // Gray for Others
  ];

  const borderColors = [
    '#2563EB',
    '#DC2626',
    '#059669',
    '#D97706',
    '#7C3AED',
    '#0891B2',
    '#4B5563',
  ];

  const data = {
    labels: finalData.map(item => item.category),
    datasets: [
      {
        data: finalData.map(item => item.sales),
        backgroundColor: colors.slice(0, finalData.length),
        borderColor: borderColors.slice(0, finalData.length),
        borderWidth: 2,
        hoverBackgroundColor: colors.slice(0, finalData.length).map(color => color + 'DD'),
        hoverBorderColor: borderColors.slice(0, finalData.length),
        hoverBorderWidth: 3,
        hoverOffset: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
    },
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: '#6B7280',
          usePointStyle: true,
          padding: 20,
          font: {
            size: 12,
          }
        },
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#3B82F6',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          title: function(context: { dataIndex: number }[]) {
            const categoryInfo = finalData[context[0].dataIndex];
            return categoryInfo.category;
          },
          label: function(context: { dataIndex: number; parsed: number }) {
            const categoryInfo = finalData[context.dataIndex];
            const total = finalData.reduce((sum, cat) => sum + cat.sales, 0);
            const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) : '0';
            return [
              `Units Sold: ${context.parsed.toLocaleString()}`,
              `Revenue: ${getCurrencySymbol()}${categoryInfo.revenue.toLocaleString()}`,
              `Percentage: ${percentage}%`
            ];
          }
        }
      }
    },
    animation: {
      animateScale: true,
      animateRotate: true,
      duration: 1000,
    },
    elements: {
      arc: {
        borderWidth: 2,
      }
    }
  };

  if (finalData.length === 0) {
    return (
      <div className="h-64 w-full flex items-center justify-center text-gray-500">
        <p>No sales data available</p>
      </div>
    );
  }

  return (
    <div className={`h-${height} w-full`}>
      <Pie data={data} options={options} />
    </div>
  );
};

export default SalesPieChart; 