import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Package, ShoppingCart, DollarSign } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  title: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon?: React.ReactNode;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, change, trend, icon }) => {
  const isMobile = useIsMobile();
  
  return (
    <Card className="overflow-hidden">
      <CardHeader className={cn("pb-2", isMobile && "p-3")}>
        <div className="flex items-center justify-between">
          <CardTitle className={cn(
            "text-sm font-medium text-gray-600",
            isMobile && "text-xs"
          )}>{title}</CardTitle>
          {icon && <div className="text-gray-400">{icon}</div>}
        </div>
      </CardHeader>
      <CardContent className={cn("", isMobile && "p-3 pt-0")}>
        <div className="flex items-center justify-between">
          <span className={cn(
            "font-bold text-gray-900",
            isMobile ? "text-lg" : "text-2xl"
          )}>{value}</span>
          {change && (
            <div className={cn(
              "flex items-center text-gray-500",
              isMobile ? "text-xs" : "text-sm"
            )}>
              {trend === 'up' ? (
                <TrendingUp className={cn("mr-1", isMobile ? "w-3 h-3" : "w-4 h-4")} />
              ) : trend === 'down' ? (
                <TrendingDown className={cn("mr-1", isMobile ? "w-3 h-3" : "w-4 h-4")} />
              ) : null}
              {change}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

interface DashboardMetrics {
  totalOrders: number;
  totalAmount: number;
  availableClothes: number;
  completedOrders: number;
  pendingOrders: number;
  averageOrderValue: number;
}

export const MetricsGrid: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalOrders: 0,
    totalAmount: 0,
    availableClothes: 0,
    completedOrders: 0,
    pendingOrders: 0,
    averageOrderValue: 0,
  });
  const [loading, setLoading] = useState(true);
  const isMobile = useIsMobile();

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      
      // Fetch all orders
      const { data: ordersData, error: ordersError } = await supabase
        .from('orders')
        .select('*');

      if (ordersError) {
        console.error('Error fetching orders:', ordersError);
        throw ordersError;
      }

      // Fetch all clothes
      const { data: clothesData, error: clothesError } = await supabase
        .from('clothes')
        .select('*');

      if (clothesError) {
        console.error('Error fetching clothes:', clothesError);
        throw clothesError;
      }

      // Calculate metrics
      const totalOrders = ordersData?.length || 0;
      const completedOrders = ordersData?.filter(order => order.order_status === 'completed').length || 0;
      const pendingOrders = ordersData?.filter(order => order.order_status === 'pending').length || 0;
      const totalAmount = ordersData?.reduce((sum, order) => sum + (order.amount || 0), 0) || 0;
      const averageOrderValue = totalOrders > 0 ? totalAmount / totalOrders : 0;
      const availableClothes = clothesData?.length || 0;

      setMetrics({
        totalOrders,
        totalAmount,
        availableClothes,
        completedOrders,
        pendingOrders,
        averageOrderValue,
      });
    } catch (error) {
      console.error('Error fetching metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mb-6 md:mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className={cn(
            "font-semibold text-gray-900",
            isMobile ? "text-lg" : "text-xl"
          )}>Dashboard Overview</h2>
          <div className={cn(
            "text-gray-500",
            isMobile ? "text-xs" : "text-sm"
          )}>
            Updated: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </div>
        </div>
        <div className="text-center py-6 md:py-8">Loading metrics...</div>
      </div>
    );
  }

  return (
    <div className="mb-6 md:mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className={cn(
          "font-semibold text-gray-900",
          isMobile ? "text-lg" : "text-xl"
        )}>Dashboard Overview</h2>
        <div className={cn(
          "text-gray-500",
          isMobile ? "text-xs" : "text-sm"
        )}>
          Updated: {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
        </div>
      </div>
      
      <div className="mb-4 md:mb-6">
        <h3 className={cn(
          "font-medium text-gray-900 mb-1 md:mb-2",
          isMobile ? "text-base" : "text-lg"
        )}>Key Metrics</h3>
        <p className={cn(
          "text-gray-500 mb-3 md:mb-4",
          isMobile ? "text-xs" : "text-sm"
        )}>Real-time business performance</p>
        
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <MetricCard 
            title="Total Orders" 
            value={metrics.totalOrders.toString()} 
            change={metrics.totalOrders > 0 ? "Active" : "No orders"}
            icon={<ShoppingCart className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
          />
          <MetricCard 
            title="Total Amount" 
            value={`৳${metrics.totalAmount.toFixed(2)}`} 
            change={metrics.totalAmount > 0 ? "Revenue" : "No revenue"}
            icon={<DollarSign className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
          />
          <MetricCard 
            title="Available Clothes" 
            value={metrics.availableClothes.toString()} 
            change={metrics.availableClothes > 0 ? "In stock" : "No stock"}
            icon={<Package className={cn(isMobile ? "w-4 h-4" : "w-5 h-5")} />}
          />
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
        <Card>
          <CardHeader className={cn("", isMobile && "p-4")}>
            <CardTitle className={cn(
              "font-medium",
              isMobile ? "text-base" : "text-lg"
            )}>Order Status</CardTitle>
          </CardHeader>
          <CardContent className={cn("space-y-3 md:space-y-4", isMobile && "p-4 pt-0")}>
            <div className="flex justify-between">
              <span className={cn(
                "text-gray-600",
                isMobile && "text-sm"
              )}>Completed orders</span>
              <span className="font-medium">{metrics.completedOrders}</span>
            </div>
            <div className="flex justify-between">
              <span className={cn(
                "text-gray-600",
                isMobile && "text-sm"
              )}>Pending orders</span>
              <span className="font-medium">{metrics.pendingOrders}</span>
            </div>
            <div className="flex justify-between">
              <span className={cn(
                "text-gray-600",
                isMobile && "text-sm"
              )}>Average order value</span>
              <span className="font-medium">৳{metrics.averageOrderValue.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className={cn("", isMobile && "p-4")}>
            <CardTitle className={cn(
              "font-medium",
              isMobile ? "text-base" : "text-lg"
            )}>Inventory</CardTitle>
            <p className={cn(
              "text-gray-500",
              isMobile ? "text-xs" : "text-sm"
            )}>Product availability</p>
          </CardHeader>
          <CardContent className={cn("", isMobile && "p-4 pt-0")}>
            <div className="space-y-2">
              <div className={cn(
                "font-bold text-gray-900",
                isMobile ? "text-xl" : "text-2xl"
              )}>{metrics.availableClothes}</div>
              <div className={cn(
                "text-gray-500",
                isMobile ? "text-xs" : "text-sm"
              )}>Clothes available in stock</div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className={cn("", isMobile && "p-4")}>
            <CardTitle className={cn(
              "font-medium",
              isMobile ? "text-base" : "text-lg"
            )}>Performance</CardTitle>
            <p className={cn(
              "text-gray-500",
              isMobile ? "text-xs" : "text-sm"
            )}>Revenue overview</p>
          </CardHeader>
          <CardContent className={cn("", isMobile && "p-4 pt-0")}>
            <div className="space-y-2">
              <div className={cn(
                "font-bold text-gray-900",
                isMobile ? "text-xl" : "text-2xl"
              )}>৳{metrics.totalAmount.toFixed(2)}</div>
              <div className={cn(
                "text-gray-500",
                isMobile ? "text-xs" : "text-sm"
              )}>
                {metrics.totalOrders > 0 ? `From ${metrics.totalOrders} orders` : 'No sales yet'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
