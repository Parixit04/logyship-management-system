import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Package, TrendingUp, CheckCircle, Search, MapPin, Truck, Settings } from 'lucide-react';
import { shipmentsAPI, analyticsAPI } from '../services/api';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

interface ShipmentStats {
  total_shipments: number;
  delivered: number;
  in_transit: number;
  failed: number;
  total_savings: number;
}

interface DashboardData {
  stats: ShipmentStats;
  recent_shipments: any[];
  analytics: any[];
}

const CustomerDashboardPage: React.FC = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'shipments' | 'analytics'>('overview');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, shipmentsRes, analyticsRes] = await Promise.all([
        shipmentsAPI.getStats(),
        shipmentsAPI.getAll({ limit: '10' }),
        analyticsAPI.getShipmentTrend()
      ]);

      const rawStats = statsRes.stats || statsRes;

      setDashboardData({
        stats: {
          total_shipments: rawStats.total || 0,
          delivered: rawStats.completed || 0,
          in_transit: rawStats.in_transit || 0,
          failed: (rawStats.delayed || 0) + (rawStats.cancelled || 0),
          total_savings: (rawStats.total || 0) * 125 // Static mock saving for now
        },
        recent_shipments: shipmentsRes.shipments || shipmentsRes,
        analytics: analyticsRes.trend || analyticsRes.data || analyticsRes
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) return;
    setIsTracking(true);
    try {
      // In a real app, you'd call an API to track the shipment
      // For now, we'll just navigate to a tracking page
      navigate(`/track?id=${trackingNumber}`);
    } catch (error) {
      console.error('Error tracking shipment:', error);
      // Optionally show an error message
    } finally {
      setIsTracking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex bg-background selection:bg-primary/20">
        <Sidebar />

        <div className="flex-1 flex flex-col relative z-10 w-full overflow-hidden">
          <Header />

          <main className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </main>
        </div>
      </div>
    );
  }

  const stats = dashboardData?.stats;
  const shipments = dashboardData?.recent_shipments || [];

  const statusDistribution = [
    { name: 'Delivered', value: stats?.delivered || 0, color: 'hsl(var(--logy-green))' },
    { name: 'In Transit', value: stats?.in_transit || 0, color: 'hsl(var(--logy-blue))' },
    { name: 'Failed', value: stats?.failed || 0, color: 'hsl(var(--logy-red))' }
  ];

  return (
    <div className="min-h-screen flex bg-background selection:bg-primary/20">
      <Sidebar />
      <div className="flex-1 flex flex-col relative z-10 w-full overflow-hidden">
        <Header />

        <main className="flex-1 p-6 overflow-auto text-foreground">
          {/* Hero Section */}
          <div className="bg-primary/10 text-foreground py-16 px-4 relative overflow-hidden rounded-xl mb-8">
            <div className="max-w-7xl mx-auto relative z-10">
              <div className="grid md:grid-cols-2 gap-12 items-center">
                <div>
                  <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                    Fast, Reliable, & Secure Logistics
                  </h1>
                  <p className="text-lg text-muted-foreground mb-8 max-w-lg">
                    Experience seamless shipping, real-time tracking, and transparent pricing. Book your shipment today.
                  </p>

                  {/* Tracking Widget */}
                  <form onSubmit={handleTrackShipment} className="bg-background rounded-lg p-2 flex items-center shadow-lg w-full max-w-md border border-border">
                    <Search className="text-muted-foreground w-6 h-6 ml-2" />
                    <input
                      type="text"
                      placeholder="Enter Tracking ID (e.g., LS-1234)"
                      className="flex-1 text-foreground bg-transparent border-none outline-none px-4 py-2 placeholder:text-muted-foreground"
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                    />
                    <Button
                      type="submit"
                      disabled={!trackingNumber.trim() || isTracking}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 transition"
                    >
                      {isTracking ? 'Tracking...' : 'Track'}
                    </Button>
                  </form>
                </div>

                {/* Quick Actions Panel */}
                <div className="grid grid-cols-2 gap-4">
                  <Link to="/book-shipment" className="bg-background/80 hover:bg-background rounded-xl p-6 border border-border transition shadow-sm group">
                    <Truck className="w-10 h-10 mb-4 text-primary group-hover:scale-110 transition-transform" />
                    <h3 className="font-semibold text-lg mb-1">Book Shipment</h3>
                    <p className="text-sm text-muted-foreground">Start new delivery</p>
                  </Link>
                  <Link to="/shipments" className="bg-background/80 hover:bg-background rounded-xl p-6 border border-border transition shadow-sm group">
                    <MapPin className="w-10 h-10 mb-4 text-logy-green group-hover:scale-110 transition-transform" />
                    <h3 className="font-semibold text-lg mb-1">My Bookings</h3>
                    <p className="text-sm text-muted-foreground">View history</p>
                  </Link>
                  <Link to="/book-shipment" className="bg-background/80 hover:bg-background rounded-xl p-6 border border-border transition shadow-sm group">
                    <TrendingUp className="w-10 h-10 mb-4 text-logy-orange group-hover:scale-110 transition-transform" />
                    <h3 className="font-semibold text-lg mb-1">Get Quote</h3>
                    <p className="text-sm text-muted-foreground">Estimate costs</p>
                  </Link>
                  <Link to="/settings" className="bg-background/80 hover:bg-background rounded-xl p-6 border border-border transition shadow-sm group">
                    <Settings className="w-10 h-10 mb-4 text-primary group-hover:scale-110 transition-transform" />
                    <h3 className="font-semibold text-lg mb-1">Settings</h3>
                    <p className="text-sm text-muted-foreground">Manage account</p>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold text-foreground">Overview</h1>
            <p className="text-muted-foreground mb-8">
              Welcome back, {user?.first_name}! Here is your shipping summary.
            </p>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-card border-border border shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Total Shipments</p>
                      <p className="text-3xl font-bold text-foreground mt-2">{stats?.total_shipments || 0}</p>
                    </div>
                    <Package className="w-12 h-12 text-primary opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border border shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Delivered</p>
                      <p className="text-3xl font-bold text-logy-green mt-2">{stats?.delivered || 0}</p>
                    </div>
                    <CheckCircle className="w-12 h-12 text-logy-green opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border border shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">In Transit</p>
                      <p className="text-3xl font-bold text-primary mt-2">{stats?.in_transit || 0}</p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-primary opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-card border-border border shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Total Savings</p>
                      <p className="text-3xl font-bold text-logy-orange mt-2">₹{stats?.total_savings || 0}</p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-logy-orange opacity-20" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Tabs */}
            <div className="mb-6 border-b border-border">
              <div className="flex space-x-8">
                {['overview', 'shipments', 'analytics'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab as any)}
                    className={`pb-4 font-semibold border-b-2 transition capitalize ${activeTab === tab
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Chart */}
                <Card className="lg:col-span-2 bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-foreground">Shipment Trends</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={dashboardData?.analytics || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                        <XAxis dataKey="date" stroke="rgba(0,0,0,0.5)" />
                        <YAxis stroke="rgba(0,0,0,0.5)" />
                        <Tooltip contentStyle={{ backgroundColor: 'white', borderColor: '#e2e8f0', color: 'black' }} />
                        <Legend />
                        <Line type="monotone" dataKey="count" stroke="hsl(var(--logy-blue))" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Pie Chart */}
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-foreground">Status Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={statusDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {statusDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: 'white', borderColor: '#e2e8f0', color: 'black' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Shipments Tab */}
            {activeTab === 'shipments' && (
              <Card className="bg-card border-border shadow-sm overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-foreground">Recent Shipments</CardTitle>
                  <CardDescription className="text-muted-foreground">A list of your most recent shipments.</CardDescription>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-muted border-b border-border">
                        <tr>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Tracking ID</th>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Destination</th>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Status</th>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Date</th>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Amount</th>
                          <th className="px-6 py-3 text-left text-sm font-semibold text-foreground">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {shipments.map(shipment => (
                          <tr key={shipment.id} className="border-b border-border hover:bg-muted/50 transition">
                            <td className="px-6 py-4 text-sm font-medium text-foreground">{shipment.id.slice(0, 8)}...</td>
                            <td className="px-6 py-4 text-sm text-muted-foreground">{shipment.delivery_city}</td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${shipment.status === 'delivered'
                                ? 'bg-[hsl(var(--logy-green))]/20 text-[hsl(var(--logy-green))]'
                                : shipment.status === 'in_transit'
                                  ? 'bg-[hsl(var(--logy-blue))]/20 text-[hsl(var(--logy-blue))]'
                                  : 'bg-[hsl(var(--logy-yellow))]/20 text-[hsl(var(--logy-yellow))]'
                                }`}>
                                {shipment.status.replace(/_/g, ' ').toUpperCase()}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-muted-foreground">
                              {new Date(shipment.created_at).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 text-sm font-medium text-foreground">₹{shipment.amount}</td>
                            <td className="px-6 py-4 text-sm">
                              <button className="text-primary hover:opacity-80 font-medium">Track</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Analytics Tab */}
            {activeTab === 'analytics' && (
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-foreground">Daily Shipments</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={dashboardData?.analytics || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                        <XAxis dataKey="date" stroke="rgba(0,0,0,0.5)" />
                        <YAxis stroke="rgba(0,0,0,0.5)" />
                        <Tooltip contentStyle={{ backgroundColor: 'white', borderColor: '#e2e8f0', color: 'black' }} />
                        <Bar dataKey="count" fill="hsl(var(--logy-blue))" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="bg-card border-border shadow-sm">
                  <CardHeader>
                    <CardTitle className="text-foreground">Revenue Trend</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={dashboardData?.analytics || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.1)" />
                        <XAxis dataKey="date" stroke="rgba(0,0,0,0.5)" />
                        <YAxis stroke="rgba(0,0,0,0.5)" />
                        <Tooltip formatter={(value) => `₹${value}`} contentStyle={{ backgroundColor: 'white', borderColor: '#e2e8f0', color: 'black' }} />
                        <Line type="monotone" dataKey="revenue" stroke="hsl(var(--logy-green))" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default CustomerDashboardPage;
