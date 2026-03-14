import { useEffect, useState } from 'react';
import {
  TrendingUp,
  Clock,
  Package,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { analyticsAPI } from '@/services/api';

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import ShipmentTrendChart from '@/components/charts/ShipmentTrendChart';
import ShipmentStatusChart from '@/components/charts/ShipmentStatusChart';

export default function AnalyticsPage() {
  const [performance, setPerformance] = useState<any>(null);
  const [realtime, setRealtime] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const [performanceRes, realtimeRes] = await Promise.all([
        analyticsAPI.getPerformance(),
        analyticsAPI.getRealtime(),
      ]);
      setPerformance(performanceRes);
      setRealtime(realtimeRes);
    } catch (error) {
      toast.error('Failed to load analytics data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      
      <div className="flex-1 flex flex-col">
        <Header />
        
        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div>
              <h1 className="text-2xl font-bold">Analytics & Insights</h1>
              <p className="text-muted-foreground">
                Data-driven insights to optimize your logistics operations
              </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="On-Time Delivery"
                value={`${performance?.on_time_delivery_rate || 0}%`}
                icon={TrendingUp}
                trend="up"
                change={5}
                color="green"
              />
              <StatCard
                title="Avg. Loading Time"
                value={`${performance?.average_loading_time_minutes || 0} min`}
                icon={Clock}
                trend="down"
                change={-8}
                color="blue"
              />
              <StatCard
                title="Active Shipments"
                value={realtime?.active_shipments || 0}
                icon={Package}
                trend="up"
                change={12}
                color="orange"
              />
              <StatCard
                title="Dock Efficiency"
                value={`${performance?.dock_efficiency || 0}%`}
                icon={MapPin}
                trend="up"
                change={3}
                color="purple"
              />
            </div>

            {/* Charts Row */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Shipment Trend (7 Days)</CardTitle>
                  <CardDescription>Daily shipment volume</CardDescription>
                </CardHeader>
                <CardContent>
                  <ShipmentTrendChart />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Status Distribution</CardTitle>
                  <CardDescription>Shipments by current status</CardDescription>
                </CardHeader>
                <CardContent>
                  <ShipmentStatusChart />
                </CardContent>
              </Card>
            </div>

            {/* Real-time Stats */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-logy-green animate-pulse" />
                  Real-Time Operations
                </CardTitle>
                <CardDescription>Live operational metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-logy-blue">{realtime?.active_shipments || 0}</p>
                    <p className="text-sm text-muted-foreground mt-1">Active Shipments</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-logy-purple">{realtime?.trucks_at_dock || 0}</p>
                    <p className="text-sm text-muted-foreground mt-1">Trucks at Dock</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-logy-yellow">{realtime?.waiting_trucks || 0}</p>
                    <p className="text-sm text-muted-foreground mt-1">Waiting Trucks</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-logy-green">{realtime?.completed_today || 0}</p>
                    <p className="text-sm text-muted-foreground mt-1">Completed Today</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Performance Metrics */}
            <div className="grid lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Performance Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>On-Time Delivery</span>
                      <span className="font-medium">{performance?.on_time_delivery_rate || 0}%</span>
                    </div>
                    <Progress value={performance?.on_time_delivery_rate || 0} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Dock Efficiency</span>
                      <span className="font-medium">{performance?.dock_efficiency || 0}%</span>
                    </div>
                    <Progress value={performance?.dock_efficiency || 0} className="h-2" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Fleet Utilization</span>
                      <span className="font-medium">85%</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Top Performing Routes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { route: 'Mumbai → Delhi', efficiency: 98, volume: 245 },
                    { route: 'Hyderabad → Pune', efficiency: 96, volume: 189 },
                    { route: 'Bengaluru → Chennai', efficiency: 94, volume: 156 },
                  ].map((route, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                      <div>
                        <p className="font-medium">{route.route}</p>
                        <p className="text-sm text-muted-foreground">{route.volume} shipments</p>
                      </div>
                      <Badge variant="secondary">{route.efficiency}%</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Improvements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { metric: 'Wait Time', change: -15, period: 'vs last month' },
                    { metric: 'Loading Speed', change: +12, period: 'vs last month' },
                    { metric: 'On-Time Rate', change: +8, period: 'vs last month' },
                  ].map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                      <span className="font-medium">{item.metric}</span>
                      <div className="flex items-center gap-1">
                        {item.change > 0 ? (
                          <ArrowUpRight className="w-4 h-4 text-logy-green" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4 text-logy-green" />
                        )}
                        <span className="text-logy-green font-medium">
                          {item.change > 0 ? '+' : ''}{item.change}%
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
