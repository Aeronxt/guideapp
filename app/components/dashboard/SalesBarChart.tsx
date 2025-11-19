import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { useDashboardData } from '@/hooks/use-dashboard-data';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface SalesBarChartProps {
  height?: number;
}

const SalesBarChart: React.FC<SalesBarChartProps> = ({ height = 64 }) => {
  const { monthlySales, loading, error } = useDashboardData();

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
        <p>Error loading sales data: {error}</p>
      </div>
    );
  }

  const data = {
    labels: monthlySales.map(item => item.month),
    datasets: [
      {
        label: 'Monthly Sales',
        data: monthlySales.map(item => item.sales),
        backgroundColor: '#3B82F6',
        borderColor: '#2563EB',
        borderWidth: 1,
        borderRadius: 6,
        borderSkipped: false,
        hoverBackgroundColor: '#2563EB',
        hoverBorderColor: '#1D4ED8',
        hoverBorderWidth: 2,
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
        borderColor: '#3B82F6',
        borderWidth: 1,
        cornerRadius: 8,
        displayColors: true,
        callbacks: {
          title: function(context: { dataIndex: number }[]) {
            const monthData = monthlySales[context[0].dataIndex];
            return `${monthData.month} Sales`;
          },
          label: function(context: { dataIndex: number; parsed: { y: number } }) {
            const monthData = monthlySales[context.dataIndex];
            return [
              `Units Sold: ${context.parsed.y.toLocaleString()}`,
              `Orders: ${monthData.orders}`,
              `Avg Units/Order: ${monthData.orders > 0 ? (context.parsed.y / monthData.orders).toFixed(1) : '0'}`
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
            if (numValue >= 1000) {
              return (numValue / 1000).toFixed(0) + 'K';
            }
            return numValue.toString();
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
      bar: {
        borderRadius: 4,
      }
    }
  };

  return (
    <div className={`h-${height} w-full`}>
      <Bar data={data} options={options} />
    </div>
  );
  };

export default SalesBarChart; 