import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { useCurrency } from '@/contexts/CurrencyContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface RevenueLineChartProps {
  height?: number;
  onDataPointClick?: (monthData: { month: string; revenue: number; orders: number }) => void;
}

const RevenueLineChart: React.FC<RevenueLineChartProps> = ({ height = 64, onDataPointClick }) => {
  const { monthlyRevenue, loading, error } = useDashboardData();
  const { getCurrencySymbol } = useCurrency();

  if (loading) {
    return (
      <div className="h-64 w-full flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-64 w-full flex items-center justify-center text-red-500">
        <p>Error loading revenue data: {error}</p>
      </div>
    );
  }

  const data = {
    labels: monthlyRevenue.map(item => item.month),
    datasets: [
      {
        label: 'Monthly Revenue',
        data: monthlyRevenue.map(item => item.revenue),
        borderColor: '#10B981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#10B981',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5,
        pointHoverRadius: 8,
        pointHoverBackgroundColor: '#059669',
        pointHoverBorderColor: '#ffffff',
        pointHoverBorderWidth: 3,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      intersect: false,
      mode: 'index' as const,
    },
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        titleColor: '#ffffff',
        bodyColor: '#ffffff',
        borderColor: '#10B981',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          title: function(context: { dataIndex: number }[]) {
            const monthData = monthlyRevenue[context[0].dataIndex];
            return `${monthData.month} Revenue`;
          },
          label: function(context: { dataIndex: number; parsed: { y: number } }) {
            const monthData = monthlyRevenue[context.dataIndex];
            return [
              `Revenue: ${getCurrencySymbol()}${context.parsed.y.toLocaleString()}`,
              `Orders: ${monthData.orders}`,
              `Avg Order: ${getCurrencySymbol()}${monthData.orders > 0 ? (context.parsed.y / monthData.orders).toFixed(2) : '0'}`
            ];
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 12,
          }
        },
      },
      y: {
        grid: {
          color: 'rgba(243, 244, 246, 0.8)',
          drawBorder: false,
        },
        ticks: {
          color: '#6B7280',
          font: {
            size: 12,
          },
          callback: function(value: number | string) {
            const numValue = Number(value);
            const symbol = getCurrencySymbol();
            if (numValue >= 1000000) {
              return symbol + (numValue / 1000000).toFixed(1) + 'M';
            } else if (numValue >= 1000) {
              return symbol + (numValue / 1000).toFixed(0) + 'K';
            }
            return symbol + numValue.toLocaleString();
          }
        },
        beginAtZero: true,
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeInOutQuart' as const,
    },
    elements: {
      point: {
        hoverRadius: 8,
      },
      line: {
        borderJoinStyle: 'round' as const,
        borderCapStyle: 'round' as const,
      }
    }
  };

  return (
    <div className={`h-${height} w-full`}>
      <Line data={data} options={options} />
    </div>
  );
  };

export default RevenueLineChart; 