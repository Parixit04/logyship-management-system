import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Truck,
  MapPin,
  Clock,
  Calendar,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsAPI, shipmentsAPI } from '@/services/api';
import type { DashboardData, Shipment } from '@/types';

// Components
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import StatCard from '@/components/StatCard';
import ShipmentStatusChart from '@/components/charts/ShipmentStatusChart';
import ShipmentTrendChart from '@/components/charts/ShipmentTrendChart';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [recentShipments, setRecentShipments] = useState<Shipment[]>([]);

  const fetchDashboardData = async () => {
    try {
      const [dashboardRes, shipmentsRes] = await Promise.all([
        analyticsAPI.getDashboard(),
        shipmentsAPI.getAll({ per_page: '5' }),
      ]);
      setDashboardData(dashboardRes);
      setRecentShipments(shipmentsRes.shipments);
    } catch (error: any) {
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    
    // Listen for custom event from API when shipments are updated
    window.addEventListener('shipments_updated', fetchDashboardData);

    return () => {
      clearInterval(interval);
      window.removeEventListener('shipments_updated', fetchDashboardData);
    };
  }, []);

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-[hsl(var(--logy-yellow))] text-white',
      in_transit: 'bg-[hsl(var(--logy-blue))] text-white',
      at_dock: 'bg-[hsl(var(--logy-purple))] text-white',
      loading: 'bg-[hsl(var(--logy-cyan))] text-white',
      completed: 'bg-[hsl(var(--logy-green))] text-white',
      delayed: 'bg-[hsl(var(--logy-red))] text-white',
      cancelled: 'bg-[hsl(var(--logy-gray))] text-white',
    };
    return colors[status] || 'bg-[hsl(var(--logy-gray))] text-white';
  };

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      pending: 'secondary',
      in_transit: 'default',
      at_dock: 'secondary',
      loading: 'default',
      completed: 'secondary',
      delayed: 'destructive',
      cancelled: 'outline',
    };
    return variants[status] || 'default';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background selection:bg-primary/20 selection:text-primary-foreground">
      <Sidebar />

      <div className="flex-1 flex flex-col relative z-10 w-full overflow-hidden">
        {/* Soft grid background */}
        <div className="absolute inset-0 grid-pattern opacity-30 -z-10" />
        <Header />

        <main className="flex-1 p-6 overflow-auto text-foreground">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
                <p className="text-muted-foreground">
                  Welcome back, {user?.first_name}! Here's what's happening today.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={fetchDashboardData}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Total Shipments"
                value={dashboardData?.shipments.total || 0}
                icon={Package}
                trend="up"
                change={12}
                color="blue"
              />
              <StatCard
                title="In Transit"
                value={dashboardData?.shipments.in_transit || 0}
                icon={Truck}
                trend="up"
                change={8}
                color="orange"
              />
              <StatCard
                title="At Dock"
                value={dashboardData?.shipments.at_dock || 0}
                icon={MapPin}
                trend="neutral"
                change={0}
                color="purple"
              />
              <StatCard
                title="Pending"
                value={dashboardData?.shipments.pending || 0}
                icon={Clock}
                trend="down"
                change={-5}
                color="amber"
              />
            </div>

            {/* Main Content Grid */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Charts Column */}
              <div className="lg:col-span-2 space-y-6">
                {/* Shipment Trend Chart */}
                <Card className="bg-card text-card-foreground border">
                  <CardHeader>
                    <CardTitle className="text-foreground">Shipment Trend</CardTitle>
                    <CardDescription className="text-muted-foreground">Last 7 days shipment activity</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ShipmentTrendChart />
                  </CardContent>
                </Card>

                {/* Shipment Status Distribution */}
                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="bg-card text-card-foreground border">
                    <CardHeader>
                      <CardTitle className="text-foreground">Status Distribution</CardTitle>
                      <CardDescription className="text-muted-foreground">Shipments by current status</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ShipmentStatusChart />
                    </CardContent>
                  </Card>

                  <Card className="bg-card text-card-foreground border">
                    <CardHeader>
                      <CardTitle className="text-foreground">Dock Utilization</CardTitle>
                      <CardDescription className="text-muted-foreground">Current dock occupancy</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Available</span>
                          <span className="font-medium">{dashboardData?.docks.available || 0}</span>
                        </div>
                        <Progress
                          value={(dashboardData?.docks.available || 0) / (dashboardData?.docks.total || 1) * 100}
                          className="h-2"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Occupied</span>
                          <span className="font-medium">{dashboardData?.docks.occupied || 0}</span>
                        </div>
                        <Progress
                          value={(dashboardData?.docks.occupied || 0) / (dashboardData?.docks.total || 1) * 100}
                          className="h-2"
                        />
                      </div>
                      <div className="pt-4 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-logy-gray">Utilization Rate</span>
                          <span className="text-2xl font-bold text-white">{dashboardData?.docks.utilization || 0}%</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Sidebar Column */}
              <div className="space-y-6">
                {/* Today's Schedule */}
                <Card className="bg-card text-card-foreground border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-foreground">
                      <Calendar className="w-5 h-5" />
                      Today's Schedule
                    </CardTitle>
                    <CardDescription className="text-muted-foreground">
                      {dashboardData?.today_schedules || 0} scheduled appointments
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-logy-blue/20 flex items-center justify-center">
                            <Truck className="w-5 h-5 text-logy-blue" />
                          </div>
                          <div>
                            <p className="font-medium">Dock A-01</p>
                            <p className="text-sm text-muted-foreground">09:00 - 10:00</p>
                          </div>
                        </div>
                        <Badge variant="outline">Loading</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-logy-green/20 flex items-center justify-center">
                            <Truck className="w-5 h-5 text-logy-green" />
                          </div>
                          <div>
                            <p className="font-medium">Dock B-03</p>
                            <p className="text-sm text-muted-foreground">10:30 - 11:30</p>
                          </div>
                        </div>
                        <Badge variant="outline">Scheduled</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-logy-purple/20 flex items-center justify-center">
                            <Truck className="w-5 h-5 text-logy-purple" />
                          </div>
                          <div>
                            <p className="font-medium">Dock A-02</p>
                            <p className="text-sm text-muted-foreground">14:00 - 15:00</p>
                          </div>
                        </div>
                        <Badge variant="outline">Scheduled</Badge>
                      </div>
                    </div>
                    <Button variant="ghost" className="w-full mt-4" onClick={() => navigate('/docks')}>
                      View All Schedules
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </CardContent>
                </Card>

                {/* Alerts */}
                <Card className="bg-card text-card-foreground border">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-foreground">
                      <AlertCircle className="w-5 h-5 text-destructive" />
                      Alerts
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {dashboardData?.shipments.delayed ? (
                        <div className="flex items-start gap-3 p-3 rounded-lg bg-logy-red/10">
                          <AlertCircle className="w-5 h-5 text-logy-red flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-red-700 dark:text-logy-red">
                              {dashboardData.shipments.delayed} Delayed Shipments
                            </p>
                            <p className="text-sm text-logy-red/80 dark:text-logy-red/80">
                              Requires immediate attention
                            </p>
                          </div>
                        </div>
                      ) : null}
                      <div className="flex items-start gap-3 p-3 rounded-lg bg-logy-yellow/10">
                        <Clock className="w-5 h-5 text-logy-yellow flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-medium text-amber-700 dark:text-logy-yellow">
                            Avg. Wait Time: {dashboardData?.avg_wait_time_minutes || 0} min
                          </p>
                          <p className="text-sm text-logy-yellow/80 dark:text-logy-yellow/80">
                            Within normal range
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card className="bg-card text-card-foreground border">
                  <CardHeader>
                    <CardTitle className="text-foreground">Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Completed Today</span>
                      <span className="font-semibold">{dashboardData?.shipments.completed_today || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Available Trucks</span>
                      <span className="font-semibold">{dashboardData?.trucks.available || 0}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Trucks in Use</span>
                      <span className="font-semibold">{dashboardData?.trucks.in_use || 0}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Recent Shipments */}
            <Card className="bg-card text-card-foreground border">
              <CardHeader className="flex flex-row items-center justify-between border-b pb-4">
                <div>
                  <CardTitle className="text-foreground">Recent Shipments</CardTitle>
                  <CardDescription className="text-muted-foreground mt-1">Latest shipment activity</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => navigate('/shipments')}>
                  View All
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-white/10">
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Tracking #</th>
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Origin</th>
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Destination</th>
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Priority</th>
                        <th className="text-left py-3 px-4 font-medium text-logy-gray">Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentShipments.map((shipment) => (
                        <tr key={shipment.id} className="border-b hover:bg-muted/50 transition-colors">
                          <td className="py-3 px-4 font-medium">{shipment.tracking_number}</td>
                          <td className="py-3 px-4">{shipment.origin}</td>
                          <td className="py-3 px-4">{shipment.destination}</td>
                          <td className="py-3 px-4">
                            <Badge variant={getStatusBadgeVariant(shipment.status)}>
                              <span className={`w-2 h-2 rounded-full mr-2 ${getStatusColor(shipment.status)}`} />
                              {shipment.status.replace('_', ' ')}
                            </Badge>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={shipment.priority === 'urgent' ? 'destructive' : 'outline'}>
                              {shipment.priority}
                            </Badge>
                          </td>
                          <td className="py-3 px-4 text-muted-foreground">
                            {new Date(shipment.updated_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}
