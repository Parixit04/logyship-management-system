import { useEffect, useState } from 'react';
import {
  Package,
  Plus,
  Search,
  MoreHorizontal,
  MapPin,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { shipmentsAPI, trucksAPI, rateAPI } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import type { Shipment, Truck } from '@/types';

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { useNavigate } from 'react-router-dom';

export default function ShipmentsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationData, setConfirmationData] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [rateEstimation, setRateEstimation] = useState<number | null>(null);
  const [isEstimatingRate, setIsEstimatingRate] = useState(false);

  // Action Dialog States
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [assignTruckOpen, setAssignTruckOpen] = useState(false);

  const [newStatus, setNewStatus] = useState<string>('');
  const [availableTrucks, setAvailableTrucks] = useState<Truck[]>([]);
  const [selectedTruckId, setSelectedTruckId] = useState<string>('');

  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const isManager = user?.role === 'admin' || user?.role === 'manager';
  const isCustomer = user?.role === 'customer';
  const [formData, setFormData] = useState({
    origin: '',
    destination: '',
    cargo_type: '',
    cargo_description: '',
    weight_kg: '',
    packages_count: '1',
    priority: 'normal',
    expected_arrival: '',
  });

  const fetchShipments = async () => {
    try {
      const params: Record<string, string> = {};
      if (statusFilter) params.status = statusFilter;
      const response = await shipmentsAPI.getAll(params);
      setShipments(response.shipments);
    } catch (error) {
      toast.error('Failed to load shipments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShipments();
  }, [statusFilter]);

  // Rate Estimation Effect
  useEffect(() => {
    const calculateRate = async () => {
      // Need origin, destination, and valid weight to calculate
      const weight = parseFloat(formData.weight_kg);
      if (formData.origin.length > 2 && formData.destination.length > 2 && weight > 0) {
        setIsEstimatingRate(true);
        try {
          const data = await rateAPI.calculate({
            origin_pincode: formData.origin,
            destination_pincode: formData.destination,
            weight_kg: weight,
            service: 'EXPRESS' // Default fallback
          });
          setRateEstimation(data.total_cost || data.breakdown?.total || null);
        } catch (error) {
          setRateEstimation(null);
        } finally {
          setIsEstimatingRate(false);
        }
      } else {
        setRateEstimation(null);
      }
    };

    const debounceTimer = setTimeout(calculateRate, 800);
    return () => clearTimeout(debounceTimer);
  }, [formData.origin, formData.destination, formData.weight_kg]);

  const handleCreateShipment = async () => {
    if (!formData.origin || !formData.destination || !formData.cargo_type) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await shipmentsAPI.create({
        origin: formData.origin,
        destination: formData.destination,
        cargo_type: formData.cargo_type,
        cargo_description: formData.cargo_description,
        weight_kg: parseFloat(formData.weight_kg) || 0,
        packages_count: parseInt(formData.packages_count) || 1,
        priority: formData.priority,
        expected_arrival: formData.expected_arrival ? new Date(formData.expected_arrival).toISOString() : undefined,
      });

      // Show confirmation dialog with tracking number
      if (response.notifications?.confirmation_message) {
        setConfirmationData({
          trackingNumber: response.tracking_number,
          confirmationMessage: response.notifications.confirmation_message,
          emailSent: response.notifications.email_sent,
          smsSent: response.notifications.sms_sent
        });
        setShowConfirmation(true);
      } else {
        toast.success('Shipment created successfully');
      }

      setFormData({
        origin: '',
        destination: '',
        cargo_type: '',
        cargo_description: '',
        weight_kg: '',
        packages_count: '1',
        priority: 'normal',
        expected_arrival: '',
      });
      setIsDialogOpen(false);

      // Fetch shipments after a short delay
      setTimeout(() => fetchShipments(), 500);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create shipment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredShipments = shipments.filter(
    (shipment) =>
      shipment.tracking_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shipment.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shipment.destination.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleUpdateStatus = async () => {
    if (!selectedShipment || !newStatus) return;
    setStatusUpdateLoading(true);
    try {
      await shipmentsAPI.updateStatus(selectedShipment.id, newStatus);
      toast.success('Shipment status updated');
      setStatusOpen(false);
      fetchShipments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const handleCancelShipment = async () => {
    if (!selectedShipment) return;
    setStatusUpdateLoading(true);
    try {
      await shipmentsAPI.updateStatus(selectedShipment.id, 'cancelled');
      toast.success('Shipment cancelled');
      setCancelOpen(false);
      fetchShipments();
    } catch (error: any) {
      toast.error(error.message || 'Failed to cancel shipment');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const handleOpenAssignTruck = async (shipment: Shipment) => {
    setSelectedShipment(shipment);

    // Fetch available trucks
    try {
      const response = await trucksAPI.getAll({ status: 'available' });
      setAvailableTrucks(response.trucks || []);
      // Reset selected truck in the form
      setSelectedTruckId('');
      setAssignTruckOpen(true);
    } catch (error) {
      toast.error('Failed to load available trucks');
    }
  };

  const handleAssignTruck = async () => {
    if (!selectedShipment || !selectedTruckId) return;

    setStatusUpdateLoading(true);
    try {
      await shipmentsAPI.assignTruck(selectedShipment.id, selectedTruckId);
      toast.success('Truck assigned successfully. Notifications dispatched!');
      setAssignTruckOpen(false);
      fetchShipments(); // Refresh grid
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign truck');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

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

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: 'text-logy-gray',
      normal: 'text-logy-blue',
      high: 'text-logy-orange',
      urgent: 'text-logy-red',
    };
    return colors[priority] || 'text-logy-gray';
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />

      <div className="flex-1 flex flex-col">
        <Header />

        <main className="flex-1 p-6 overflow-auto">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold">
                  {isCustomer ? 'Book Shipment' : 'Shipments'}
                </h1>
                <p className="text-muted-foreground">
                  {isCustomer
                    ? 'Book your shipment or parcel delivery'
                    : 'Manage and track all shipments'}
                </p>
              </div>
              {(isCustomer || isManager) && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="gradient-primary text-white border-0">
                      <Plus className="w-4 h-4 mr-2" />
                      {isCustomer ? 'Book Now' : 'New Shipment'}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>
                        {isCustomer ? 'Book Your Shipment' : 'Create New Shipment'}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Pickup Location *</label>
                          <input
                            type="text"
                            placeholder="e.g., Mumbai, MH"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.origin}
                            onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Delivery Location *</label>
                          <input
                            type="text"
                            placeholder="e.g., New Delhi, DL"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.destination}
                            onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Cargo Type *</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.cargo_type}
                            onChange={(e) => setFormData({ ...formData, cargo_type: e.target.value })}
                          >
                            <option value="">Select type</option>
                            <option value="Electronics">Electronics</option>
                            <option value="Food Products">Food Products</option>
                            <option value="Machinery">Machinery</option>
                            <option value="Automotive Parts">Automotive Parts</option>
                            <option value="Pharmaceuticals">Pharmaceuticals</option>
                            <option value="Textiles">Textiles</option>
                            <option value="Documents">Documents</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Delivery Priority</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                          >
                            <option value="low">Economy (5-7 days)</option>
                            <option value="normal">Standard (3-4 days)</option>
                            <option value="high">Express (1-2 days)</option>
                            <option value="urgent">Urgent (Same day)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Description</label>
                        <textarea
                          placeholder="Describe your shipment"
                          className="w-full px-3 py-2 border rounded-md"
                          rows={2}
                          value={formData.cargo_description}
                          onChange={(e) => setFormData({ ...formData, cargo_description: e.target.value })}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Weight (kg)</label>
                          <input
                            type="number"
                            placeholder="0"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.weight_kg}
                            onChange={(e) => setFormData({ ...formData, weight_kg: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Packages</label>
                          <input
                            type="number"
                            placeholder="1"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.packages_count}
                            onChange={(e) => setFormData({ ...formData, packages_count: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Expected Arrival</label>
                          <input
                            type="date"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.expected_arrival}
                            onChange={(e) => setFormData({ ...formData, expected_arrival: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Display Estimated Rate Always */}
                      <div className="bg-blue-50 border border-blue-200 rounded-md p-3 flex justify-between items-center transition-all h-14">
                        <span className="text-sm font-medium text-blue-900">Estimated Shipping Cost</span>
                        {isEstimatingRate ? (
                          <span className="text-sm font-bold text-blue-700 animate-pulse">Calculating...</span>
                        ) : rateEstimation !== null ? (
                          <span className="text-lg font-bold text-blue-700">₹{rateEstimation}</span>
                        ) : (
                          <span className="text-lg font-bold text-blue-700 opacity-50">₹ --</span>
                        )}
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button
                          className="gradient-primary text-white border-0"
                          onClick={handleCreateShipment}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Processing...' : (isCustomer ? 'Book Shipment' : 'Create')}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {/* Stats Overview - only show for managers */}
            {isManager && (
              <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold">{shipments.length}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Pending</p>
                    <p className="text-2xl font-bold text-logy-yellow">
                      {shipments.filter((s) => s.status === 'pending').length}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">In Transit</p>
                    <p className="text-2xl font-bold text-logy-blue">
                      {shipments.filter((s) => s.status === 'in_transit').length}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Completed</p>
                    <p className="text-2xl font-bold text-logy-green">
                      {shipments.filter((s) => s.status === 'completed').length}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">Delayed</p>
                    <p className="text-2xl font-bold text-logy-red">
                      {shipments.filter((s) => s.status === 'delayed').length}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder={isCustomer ? "Search your bookings..." : "Search by tracking number, origin, or destination..."}
                      className="pl-10"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  {isManager && (
                    <div className="flex gap-2">
                      <select
                        className="px-3 py-2 rounded-md border bg-background text-sm"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                      >
                        <option value="">All Status</option>
                        <option value="pending">Pending</option>
                        <option value="in_transit">In Transit</option>
                        <option value="at_dock">At Dock</option>
                        <option value="loading">Loading</option>
                        <option value="completed">Completed</option>
                        <option value="delayed">Delayed</option>
                      </select>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Shipments List */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {isCustomer ? 'My Bookings' : 'All Shipments'} ({filteredShipments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-64 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : filteredShipments.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-muted-foreground">
                    <Package className="w-12 h-12 mb-4 opacity-50" />
                    <p>{isCustomer ? 'No bookings yet' : 'No shipments found'}</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Tracking #
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Route</th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Priority</th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">Expected</th>
                          {isManager && (
                            <th className="text-left py-3 px-4 font-medium text-muted-foreground">Actions</th>
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredShipments.map((shipment) => (
                          <tr key={shipment.id} className="border-b hover:bg-muted/50 transition-colors">
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Package className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                  <p className="font-medium">{shipment.tracking_number}</p>
                                  <p className="text-sm text-muted-foreground">{shipment.cargo_type}</p>
                                </div>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-4 h-4 text-muted-foreground" />
                                <span className="text-sm">{shipment.origin}</span>
                                <span className="text-muted-foreground">→</span>
                                <span className="text-sm">{shipment.destination}</span>
                              </div>
                            </td>
                            <td className="py-4 px-4">
                              <Badge variant={getStatusBadgeVariant(shipment.status)}>
                                <span className={`w-2 h-2 rounded-full mr-2 ${getStatusColor(shipment.status)}`} />
                                {shipment.status.replace('_', ' ')}
                              </Badge>
                            </td>
                            <td className="py-4 px-4">
                              <span className={`text-sm font-medium capitalize ${getPriorityColor(shipment.priority)}`}>
                                {shipment.priority}
                              </span>
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Calendar className="w-4 h-4" />
                                {shipment.expected_arrival
                                  ? new Date(shipment.expected_arrival).toLocaleDateString()
                                  : 'N/A'}
                              </div>
                            </td>
                            {isManager && (
                              <td className="py-4 px-4">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <MoreHorizontal className="w-4 h-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => { setSelectedShipment(shipment); setDetailsOpen(true); }}>
                                      View Details
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => { setSelectedShipment(shipment); setNewStatus(shipment.status); setStatusOpen(true); }}>
                                      Update Status
                                    </DropdownMenuItem>
                                    {shipment.status !== 'completed' && shipment.status !== 'cancelled' && (
                                      <DropdownMenuItem onClick={() => handleOpenAssignTruck(shipment)}>
                                        Assign Truck
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem onClick={() => navigate(`/track?id=${shipment.tracking_number}`)}>
                                      Track Shipment
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-logy-red" onClick={() => { setSelectedShipment(shipment); setCancelOpen(true); }}>
                                      Cancel
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>

        {/* Booking Confirmation Dialog */}
        <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-center text-xl">
                ✓ Booking Confirmed!
              </DialogTitle>
            </DialogHeader>

            {confirmationData && (
              <div className="space-y-6 py-4">
                {/* Tracking Number Card */}
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-lg p-4 text-center">
                  <p className="text-sm text-logy-blue font-medium mb-2">TRACKING NUMBER</p>
                  <p className="text-2xl font-bold text-blue-900 font-mono tracking-wider">
                    {confirmationData.trackingNumber}
                  </p>
                  <p className="text-xs text-logy-blue mt-2">Save this number to track your shipment</p>
                </div>

                {/* Confirmation Message */}
                {confirmationData.confirmationMessage && (
                  <div className="space-y-3">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                      <p className="text-sm font-semibold text-green-900 mb-1">
                        {confirmationData.confirmationMessage.title}
                      </p>
                      <p className="text-sm text-green-800">
                        {confirmationData.confirmationMessage.message}
                      </p>
                    </div>

                    {/* Shipment Details */}
                    <div className="bg-gray-50 rounded-lg p-3 space-y-2">
                      <h4 className="font-semibold text-sm text-gray-900">Shipment Details</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-logy-gray font-medium">From:</p>
                          <p className="text-gray-900">{confirmationData.confirmationMessage.details.origin}</p>
                        </div>
                        <div>
                          <p className="text-logy-gray font-medium">To:</p>
                          <p className="text-gray-900">{confirmationData.confirmationMessage.details.destination}</p>
                        </div>
                        <div>
                          <p className="text-logy-gray font-medium">Cargo Type:</p>
                          <p className="text-gray-900">{confirmationData.confirmationMessage.details.cargo_type}</p>
                        </div>
                        <div>
                          <p className="text-logy-gray font-medium">Priority:</p>
                          <p className="text-gray-900 uppercase text-xs font-semibold">
                            <span className={
                              confirmationData.confirmationMessage.details?.priority === 'high'
                                ? 'text-logy-red'
                                : 'text-logy-blue'
                            }>
                              {confirmationData.confirmationMessage.details?.priority || formData.priority}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-gray-200">
                        <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
                          Status: PENDING
                        </Badge>
                      </div>
                    </div>

                    {/* Notifications Status */}
                    <div className="bg-blue-50 rounded-lg p-3 space-y-2">
                      <h4 className="font-semibold text-sm text-blue-900">Notifications Sent</h4>
                      <div className="space-y-1 text-sm">
                        {confirmationData.emailSent ? (
                          <p className="text-green-700 flex items-center gap-2">
                            <span className="text-lg">✓</span> Confirmation email sent to your email address
                          </p>
                        ) : (
                          <p className="text-logy-gray flex items-center gap-2">
                            <span className="text-lg">◯</span> Email notification (email not configured)
                          </p>
                        )}
                        {confirmationData.smsSent ? (
                          <p className="text-green-700 flex items-center gap-2">
                            <span className="text-lg">✓</span> Confirmation SMS sent to your phone
                          </p>
                        ) : (
                          <p className="text-logy-gray flex items-center gap-2">
                            <span className="text-lg">◯</span> SMS notification (phone not configured)
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Next Steps */}
                    <div className="bg-purple-50 rounded-lg p-3 space-y-2">
                      <h4 className="font-semibold text-sm text-purple-900">What's Next?</h4>
                      <ul className="text-sm text-purple-800 space-y-1">
                        {confirmationData.confirmationMessage.next_steps.map((step: string, idx: number) => (
                          <li key={idx} className="flex gap-2">
                            <span className="font-bold text-logy-purple">{idx + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Action Button */}
                <Button
                  className="w-full bg-logy-blue hover:bg-blue-700 text-white"
                  onClick={() => {
                    setShowConfirmation(false);
                    fetchShipments();
                  }}
                >
                  Done - View My Shipments
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Action Dialogs */}
        {selectedShipment && (
          <>
            {/* View Details Dialog */}
            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Shipment Details</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4 line-clamp-none">
                  <div className="flex justify-between items-center border-b pb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Tracking Number</p>
                      <p className="text-lg font-bold font-mono">{selectedShipment.tracking_number}</p>
                    </div>
                    <div>
                      <Badge variant={getStatusBadgeVariant(selectedShipment.status)}>
                        {selectedShipment.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 pt-2">
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Route</p>
                        <div className="flex items-center gap-2 mt-1">
                          <MapPin className="w-4 h-4 text-logy-blue" />
                          <span className="font-medium">{selectedShipment.origin}</span>
                        </div>
                        <div className="pl-2 border-l-2 border-dashed border-gray-300 ml-2 h-4 my-1"></div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-logy-green" />
                          <span className="font-medium">{selectedShipment.destination}</span>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground">Dates</p>
                        <p className="text-sm font-medium mt-1">
                          Created: {new Date(selectedShipment.created_at).toLocaleString()}
                        </p>
                        <p className="text-sm font-medium">
                          Expected: {selectedShipment.expected_arrival ? new Date(selectedShipment.expected_arrival).toLocaleString() : 'N/A'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Cargo Details</p>
                        <p className="text-sm font-medium mt-1">Type: {selectedShipment.cargo_type}</p>
                        <p className="text-sm font-medium">Weight: {selectedShipment.weight_kg ? `${selectedShipment.weight_kg} kg` : 'N/A'}</p>
                        <p className="text-sm font-medium">Packages: {selectedShipment.packages_count}</p>
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground">Priority</p>
                        <p className={`text-sm font-bold capitalize mt-1 ${getPriorityColor(selectedShipment.priority)}`}>
                          {selectedShipment.priority}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Update Status Dialog */}
            <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Update Shipment Status</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Current Status: <span className="font-bold">{selectedShipment.status.replace('_', ' ').toUpperCase()}</span></label>
                    <select
                      className="w-full px-3 py-2 border rounded-md"
                      value={newStatus}
                      onChange={(e) => setNewStatus(e.target.value)}
                    >
                      <option value="pending">Pending</option>
                      <option value="loading">Loading</option>
                      <option value="in_transit">In Transit</option>
                      <option value="at_dock">At Dock</option>
                      <option value="completed">Completed</option>
                      <option value="delayed">Delayed</option>
                    </select>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setStatusOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleUpdateStatus}
                      disabled={statusUpdateLoading || newStatus === selectedShipment.status}
                    >
                      {statusUpdateLoading ? 'Updating...' : 'Save Status'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Cancel Shipment Dialog */}
            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-logy-red">Cancel Shipment</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <p className="text-sm">
                    Are you sure you want to cancel shipment <strong>{selectedShipment.tracking_number}</strong>?
                    This action will update the status and immediately stop all associated logistics operations.
                  </p>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setCancelOpen(false)}>
                      Keep Shipment
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleCancelShipment}
                      disabled={statusUpdateLoading}
                    >
                      {statusUpdateLoading ? 'Cancelling...' : 'Yes, Cancel Shipment'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Assign Truck Dialog */}
            <Dialog open={assignTruckOpen} onOpenChange={setAssignTruckOpen}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Assign Delivery Vehicle</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="bg-blue-50 p-3 rounded-md border border-blue-100 mb-4">
                    <p className="text-sm text-blue-800">
                      Assigning a truck will trigger an automated Email and SMS notification to the customer containing the truck and booking details.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Select Available Truck</label>
                    <select
                      className="w-full px-3 py-2 border rounded-md bg-background"
                      value={selectedTruckId}
                      onChange={(e) => setSelectedTruckId(e.target.value)}
                    >
                      <option value="">-- Choose a Truck --</option>
                      {availableTrucks.map(truck => (
                        <option key={truck.id} value={truck.id}>
                          {truck.truck_number} - {truck.make} {truck.model} ({truck.capacity_kg}kg capacity)
                        </option>
                      ))}
                    </select>
                    {availableTrucks.length === 0 && (
                      <p className="text-sm text-logy-red mt-1">
                        No trucks are currently listed as 'Available'.
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setAssignTruckOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAssignTruck}
                      disabled={statusUpdateLoading || !selectedTruckId}
                    >
                      {statusUpdateLoading ? 'Assigning...' : 'Assign & Notify'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </div>
  );
}
