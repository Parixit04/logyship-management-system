import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { trucksAPI, shipmentsAPI, warehousesAPI } from '../services/api';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { Button } from '../components/ui/button';
import DriverLocationSimulator from '../components/DriverLocationSimulator';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import {
  Truck as TruckIcon,
  Plus,
  MapPin,
  Calendar,
  Package,
  AlertCircle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';

interface Truck {
  id: string;
  truck_number: string;
  license_plate: string;
  truck_type: string;
  make: string;
  model: string;
  year: number;
  capacity_tons: number;
  current_status: string;
  driver_id: string;
  is_available: boolean;
  current_location?: string;
}

interface Shipment {
  id: string;
  tracking_number: string;
  origin: string;
  destination: string;
  cargo_type: string;
  cargo_description: string;
  weight_kg: number;
  packages_count: number;
  priority: string;
  status: string;
  expected_arrival: string;
  assigned_truck_id?: string;
  assigned_driver_id?: string;
}

export function DriverPage() {
  const { user } = useAuth();
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [availableShipments, setAvailableShipments] = useState<Shipment[]>([]);
  const [myShipments, setMyShipments] = useState<Shipment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Status Update Modal State
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [updateData, setUpdateData] = useState({
    status: '',
    warehouseId: '',
    notes: ''
  });

  const [formData, setFormData] = useState({
    truck_number: '',
    license_plate: '',
    truck_type: 'Standard',
    make: '',
    model: '',
    year: new Date().getFullYear().toString(),
    capacity_tons: '5',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load driver's trucks
      const trucksRes = await trucksAPI.getAll();
      const driverTrucks = trucksRes.filter((t: Truck) => t.driver_id === user?.id);
      setTrucks(driverTrucks);

      // Load available shipments for pickup
      const shipmentsRes = await shipmentsAPI.getAll();
      const unassigned = shipmentsRes.filter(
        (s: Shipment) => !s.assigned_truck_id && s.status === 'pending'
      );
      setAvailableShipments(unassigned);

      // Load driver's active shipments
      const active = shipmentsRes.filter(
        (s: Shipment) => s.assigned_driver_id === user?.id
      );
      setMyShipments(active);

      // Load warehouses for location updates
      try {
        const whRes = await warehousesAPI.getAll({ status: 'approved' });
        setWarehouses(whRes.warehouses || []);
      } catch (e) {
        console.error("Failed to load warehouses");
      }
    } catch (error) {
      toast.error('Failed to load data');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTruck = async () => {
    if (
      !formData.truck_number ||
      !formData.license_plate ||
      !formData.make ||
      !formData.model
    ) {
      toast.error('Please fill all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await trucksAPI.create({
        truck_number: formData.truck_number,
        license_plate: formData.license_plate,
        truck_type: formData.truck_type,
        make: formData.make,
        model: formData.model,
        year: parseInt(formData.year),
        capacity_tons: parseFloat(formData.capacity_tons),
        current_status: 'available',
        is_available: true,
      });
      toast.success('Truck registered successfully!');
      setIsDialogOpen(false);
      setFormData({
        truck_number: '',
        license_plate: '',
        truck_type: 'Standard',
        make: '',
        model: '',
        year: new Date().getFullYear().toString(),
        capacity_tons: '5',
      });
      loadData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to register truck');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleTruckAvailability = async (truck: Truck) => {
    try {
      await trucksAPI.update(truck.id, {
        ...truck,
        is_available: !truck.is_available,
        current_status: !truck.is_available ? 'available' : 'in_maintenance',
      });
      toast.success(
        `Truck marked as ${!truck.is_available ? 'available' : 'unavailable'}`
      );
      loadData();
    } catch (error) {
      toast.error('Failed to update truck status');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedShipment) return;
    if (!updateData.status) {
      toast.error('Please select a status');
      return;
    }

    setIsSubmitting(true);
    try {
      let locationLabel = '';
      if (updateData.warehouseId) {
        const wh = warehouses.find((w) => w.id === updateData.warehouseId);
        if (wh) locationLabel = wh.name;
      }

      await shipmentsAPI.updateStatus(
        selectedShipment.id,
        updateData.status,
        undefined, // delay_reason
        locationLabel,
        updateData.notes
      );

      toast.success('Shipment status updated successfully');
      setIsUpdateModalOpen(false);
      setUpdateData({ status: '', warehouseId: '', notes: '' });
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update status');
    } finally {
      setIsSubmitting(false);
    }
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
    const colors: { [key: string]: string } = {
      low: 'text-logy-green',
      normal: 'text-logy-blue',
      high: 'text-logy-orange',
      urgent: 'text-logy-red',
    };
    return colors[priority] || 'text-logy-gray';
  };

  if (!user || user.role !== 'driver') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-logy-red" />
          <h1 className="text-xl font-bold">Access Denied</h1>
          <p className="text-muted-foreground">This page is for drivers only</p>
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
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold">My Trucks & Shipments</h1>
                <p className="text-muted-foreground">
                  Manage your available trucks and accept shipments
                </p>
              </div>

              {myShipments.length > 0 && myShipments[0].assigned_truck_id && (
                <div className="w-full sm:w-auto mt-4 sm:mt-0">
                  <DriverLocationSimulator
                    truckId={myShipments[0].assigned_truck_id}
                    shipmentId={myShipments[0].id}
                    isActiveTrip={true}
                  />
                </div>
              )}

              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gradient-primary text-white border-0">
                    <Plus className="w-4 h-4 mr-2" />
                    Register Truck
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Register Your Truck</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Truck Number *</label>
                        <input
                          type="text"
                          placeholder="e.g., TRK-001"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.truck_number}
                          onChange={(e) =>
                            setFormData({ ...formData, truck_number: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">License Plate *</label>
                        <input
                          type="text"
                          placeholder="e.g., ABC 123"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.license_plate}
                          onChange={(e) =>
                            setFormData({ ...formData, license_plate: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Type</label>
                        <select
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.truck_type}
                          onChange={(e) =>
                            setFormData({ ...formData, truck_type: e.target.value })
                          }
                        >
                          <option value="Standard">Standard</option>
                          <option value="Refrigerated">Refrigerated</option>
                          <option value="Flatbed">Flatbed</option>
                          <option value="Tanker">Tanker</option>
                          <option value="Box Truck">Box Truck</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Capacity (tons) *</label>
                        <input
                          type="number"
                          placeholder="5"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.capacity_tons}
                          onChange={(e) =>
                            setFormData({ ...formData, capacity_tons: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Make *</label>
                        <input
                          type="text"
                          placeholder="e.g., Volvo"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.make}
                          onChange={(e) =>
                            setFormData({ ...formData, make: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Model *</label>
                        <input
                          type="text"
                          placeholder="e.g., FH 16"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.model}
                          onChange={(e) =>
                            setFormData({ ...formData, model: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Year</label>
                        <input
                          type="number"
                          placeholder={new Date().getFullYear().toString()}
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.year}
                          onChange={(e) =>
                            setFormData({ ...formData, year: e.target.value })
                          }
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setIsDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="gradient-primary text-white border-0"
                        onClick={handleCreateTruck}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Registering...' : 'Register Truck'}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Status Update Modal */}
              <Dialog open={isUpdateModalOpen} onOpenChange={setIsUpdateModalOpen}>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Update Shipment Status</DialogTitle>
                  </DialogHeader>
                  {selectedShipment && (
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Tracking Number</label>
                        <Input value={selectedShipment.tracking_number} disabled />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">New Status *</label>
                        <select
                          className="w-full px-3 py-2 border rounded-md"
                          value={updateData.status}
                          onChange={(e) => setUpdateData({ ...updateData, status: e.target.value })}
                        >
                          <option value="">Select Status</option>
                          <option value="in_transit">In Transit / Departed</option>
                          <option value="at_dock">Arrived at Facility/Warehouse</option>
                          <option value="completed">Delivered / Completed</option>
                          <option value="delayed">Delayed</option>
                        </select>
                      </div>
                      
                      {updateData.status === 'at_dock' && (
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Select Warehouse / Facility</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={updateData.warehouseId}
                            onChange={(e) => setUpdateData({ ...updateData, warehouseId: e.target.value })}
                          >
                            <option value="">-- Choose Warehouse --</option>
                            {warehouses.map(w => (
                              <option key={w.id} value={w.id}>{w.name} - {w.location}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Notes / Description</label>
                        <Input
                          placeholder="e.g. Traffic delay, ready for unloading, etc."
                          value={updateData.notes}
                          onChange={(e: any) => setUpdateData({ ...updateData, notes: e.target.value })}
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsUpdateModalOpen(false)}>Cancel</Button>
                        <Button
                          className="gradient-primary text-white border-0"
                          onClick={handleUpdateStatus}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Updating...' : 'Save Update'}
                        </Button>
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">My Trucks</p>
                  <p className="text-2xl font-bold">{trucks.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Available</p>
                  <p className="text-2xl font-bold text-logy-green">
                    {trucks.filter((t) => t.is_available).length}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Active Shipments</p>
                  <p className="text-2xl font-bold text-logy-blue">
                    {myShipments.length}
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Available Bookings</p>
                  <p className="text-2xl font-bold text-logy-orange">
                    {availableShipments.length}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* My Trucks */}
            <Card>
              <CardHeader>
                <CardTitle>My Trucks ({trucks.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-48 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : trucks.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
                    <TruckIcon className="w-12 h-12 mb-4 opacity-50" />
                    <p>No trucks registered yet</p>
                    <p className="text-sm">Register your first truck to get started</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {trucks.map((truck) => (
                      <Card key={truck.id} className="border">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="font-semibold">{truck.truck_number}</h3>
                              <p className="text-sm text-muted-foreground">
                                {truck.make} {truck.model} ({truck.year})
                              </p>
                            </div>
                            <Badge
                              variant={
                                truck.is_available ? 'default' : 'secondary'
                              }
                            >
                              {truck.is_available ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Available
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3 mr-1" />
                                  Busy
                                </>
                              )}
                            </Badge>
                          </div>

                          <div className="space-y-2 text-sm mb-4">
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Plate:</span>
                              <span className="font-medium">{truck.license_plate}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Type:</span>
                              <span className="font-medium">{truck.truck_type}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">Capacity:</span>
                              <span className="font-medium">
                                {truck.capacity_tons} tons
                              </span>
                            </div>
                          </div>

                          <Button
                            className="w-full"
                            variant={
                              truck.is_available ? 'destructive' : 'default'
                            }
                            size="sm"
                            onClick={() =>
                              handleToggleTruckAvailability(truck)
                            }
                          >
                            {truck.is_available
                              ? 'Mark as Unavailable'
                              : 'Mark as Available'}
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Available Shipments for Pickup */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Available Shipments to Accept ({availableShipments.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {availableShipments.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
                    <Package className="w-12 h-12 mb-4 opacity-50" />
                    <p>No available shipments at the moment</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Tracking
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Route
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Type
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Weight
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Priority
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {availableShipments.map((shipment) => (
                          <tr
                            key={shipment.id}
                            className="border-b hover:bg-muted/50"
                          >
                            <td className="py-3 px-4 font-medium">
                              {shipment.tracking_number}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs">
                                  {shipment.origin} → {shipment.destination}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4">{shipment.cargo_type}</td>
                            <td className="py-3 px-4">{shipment.weight_kg} kg</td>
                            <td className="py-3 px-4">
                              <span
                                className={`text-xs font-medium capitalize ${getPriorityColor(
                                  shipment.priority
                                )}`}
                              >
                                {shipment.priority}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <Button variant="outline" size="sm">
                                View Details
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* My Active Shipments */}
            <Card>
              <CardHeader>
                <CardTitle>My Active Shipments ({myShipments.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {myShipments.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-muted-foreground">
                    <Package className="w-12 h-12 mb-4 opacity-50" />
                    <p>No active shipments</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Tracking
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Route
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Status
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Expected
                          </th>
                          <th className="text-left py-3 px-4 font-medium text-muted-foreground">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {myShipments.map((shipment) => (
                          <tr
                            key={shipment.id}
                            className="border-b hover:bg-muted/50"
                          >
                            <td className="py-3 px-4 font-medium">
                              {shipment.tracking_number}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs">
                                  {shipment.origin} → {shipment.destination}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant={getStatusBadgeVariant(shipment.status)}>
                                {shipment.status.replace('_', ' ')}
                              </Badge>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2 text-xs">
                                <Calendar className="w-3 h-3" />
                                {new Date(
                                  shipment.expected_arrival
                                ).toLocaleDateString()}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => {
                                  setSelectedShipment(shipment);
                                  setUpdateData({ status: shipment.status, warehouseId: '', notes: '' });
                                  setIsUpdateModalOpen(true);
                                }}
                              >
                                Update Status
                              </Button>
                            </td>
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
      </div>
    </div>
  );
}
