import { useEffect, useState } from 'react';
import {
  Truck,
  Plus,
  Search,
  MapPin,
  Settings,
  MoreHorizontal,
  CheckCircle,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from 'sonner';
import { trucksAPI, usersAPI } from '@/services/api';
import type { Truck as TruckType, User } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function TrucksPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'driver';

  const [trucks, setTrucks] = useState<TruckType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    truck_number: '',
    license_plate: '',
    truck_type: 'dry_van',
    make: '',
    model: '',
    year: '',
    capacity_kg: '25000',
    status: 'available',
  });
  const [truckToDelete, setTruckToDelete] = useState<string | null>(null);

  // Action Dialog States
  const [selectedTruck, setSelectedTruck] = useState<TruckType | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [driverOpen, setDriverOpen] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);

  // Action Handlers State
  const [actionLoading, setActionLoading] = useState(false);
  const [locationData, setLocationData] = useState({ lat: '', lng: '' });
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [maintenanceDate, setMaintenanceDate] = useState('');
  const [availableDrivers, setAvailableDrivers] = useState<User[]>([]);

  const fetchDrivers = async () => {
    try {
      const response = await usersAPI.getDrivers();
      setAvailableDrivers(response.drivers || []);
    } catch (error) {
      console.error('Failed to fetch drivers', error);
    }
  };

  const fetchTrucks = async () => {
    try {
      const response = await trucksAPI.getAll();
      setTrucks(response.trucks);
    } catch (error) {
      toast.error('Failed to load trucks');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTruck = async () => {
    if (!formData.truck_number || !formData.license_plate) {
      toast.error('Truck number and license plate are required');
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
        year: formData.year ? parseInt(formData.year) : undefined,
        capacity_kg: parseFloat(formData.capacity_kg) || 25000,
        status: formData.status,
      });

      toast.success('Truck created successfully');
      setFormData({
        truck_number: '',
        license_plate: '',
        truck_type: 'dry_van',
        make: '',
        model: '',
        year: '',
        capacity_kg: '25000',
        status: 'available',
      });
      setIsDialogOpen(false);
      fetchTrucks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create truck');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTruck = async (id: string) => {
    try {
      await trucksAPI.delete(id);
      toast.success('Truck deleted successfully');
      fetchTrucks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete truck');
    } finally {
      setTruckToDelete(null);
    }
  };

  const handleUpdateLocation = async () => {
    if (!selectedTruck || !locationData.lat || !locationData.lng) return;
    setActionLoading(true);
    try {
      await trucksAPI.updateLocation(selectedTruck.id, {
        latitude: parseFloat(locationData.lat),
        longitude: parseFloat(locationData.lng)
      });
      toast.success('Location updated successfully');
      setLocationOpen(false);
      fetchTrucks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update location');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignDriver = async () => {
    if (!selectedTruck || !selectedDriverId) return;
    setActionLoading(true);
    try {
      await trucksAPI.assignDriver(selectedTruck.id, selectedDriverId);
      toast.success('Driver assigned successfully');
      setDriverOpen(false);
      fetchTrucks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign driver');
    } finally {
      setActionLoading(false);
    }
  };

  const handleScheduleMaintenance = async () => {
    if (!selectedTruck || !maintenanceDate) return;
    setActionLoading(true);
    try {
      // The backend expects `next_maintenance_due`
      await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/trucks/${selectedTruck.id}/maintenance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        },
        body: JSON.stringify({ next_maintenance_due: new Date(maintenanceDate).toISOString() })
      });
      toast.success('Maintenance scheduled successfully');
      setMaintenanceOpen(false);
      fetchTrucks();
    } catch (error: any) {
      toast.error(error.message || 'Failed to schedule maintenance');
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    fetchTrucks();
    if (canManage) fetchDrivers();
  }, [canManage]);

  const filteredTrucks = trucks.filter(
    (truck) =>
      truck.truck_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      truck.license_plate.toLowerCase().includes(searchQuery.toLowerCase()) ||
      truck.make?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      available: 'bg-[hsl(var(--logy-green))]',
      in_use: 'bg-[hsl(var(--logy-blue))]',
      maintenance: 'bg-[hsl(var(--logy-yellow))]',
      out_of_service: 'bg-[hsl(var(--logy-red))]',
    };
    return colors[status] || 'bg-logy-gray';
  };

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      available: 'secondary',
      in_use: 'default',
      maintenance: 'secondary',
      out_of_service: 'destructive',
    };
    return variants[status] || 'default';
  };

  const availableTrucks = trucks.filter((t) => t.status === 'available').length;
  const inUseTrucks = trucks.filter((t) => t.status === 'in_use').length;
  const maintenanceTrucks = trucks.filter((t) => t.status === 'maintenance').length;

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
                <h1 className="text-2xl font-bold">Fleet Management</h1>
                <p className="text-muted-foreground">
                  Track and manage your truck fleet
                </p>
              </div>
              {canManage && (
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="gradient-primary text-white border-0">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Truck
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Add New Truck</DialogTitle>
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
                            onChange={(e) => setFormData({ ...formData, truck_number: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">License Plate *</label>
                          <input
                            type="text"
                            placeholder="e.g., ABC-1234"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.license_plate}
                            onChange={(e) => setFormData({ ...formData, license_plate: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Type</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.truck_type}
                            onChange={(e) => setFormData({ ...formData, truck_type: e.target.value })}
                          >
                            <option value="dry_van">Dry Van</option>
                            <option value="refrigerated">Refrigerated</option>
                            <option value="flatbed">Flatbed</option>
                            <option value="tanker">Tanker</option>
                            <option value="hazmat">Hazmat</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Status</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.status}
                            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          >
                            <option value="available">Available</option>
                            <option value="in_use">In Use</option>
                            <option value="maintenance">Maintenance</option>
                            <option value="out_of_service">Out of Service</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Make</label>
                          <input
                            type="text"
                            placeholder="e.g., Freightliner"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.make}
                            onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Model</label>
                          <input
                            type="text"
                            placeholder="e.g., Cascadia"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.model}
                            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Year</label>
                          <input
                            type="number"
                            placeholder="2023"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.year}
                            onChange={(e) => setFormData({ ...formData, year: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium">Capacity (kg)</label>
                        <input
                          type="number"
                          placeholder="25000"
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.capacity_kg}
                          onChange={(e) => setFormData({ ...formData, capacity_kg: e.target.value })}
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button
                          className="gradient-primary text-white border-0"
                          onClick={handleCreateTruck}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Creating...' : 'Add Truck'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Trucks</p>
                      <p className="text-2xl font-bold">{trucks.length}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Truck className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Available</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-green))]">{availableTrucks}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--logy-green))]/10 flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-[hsl(var(--logy-green))]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">In Use</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-blue))]">{inUseTrucks}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--logy-blue))]/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-[hsl(var(--logy-blue))]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Maintenance</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-yellow))]">{maintenanceTrucks}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--logy-yellow))]/10 flex items-center justify-center">
                      <Settings className="w-5 h-5 text-[hsl(var(--logy-yellow))]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Search */}
            <Card>
              <CardContent className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by truck number, license plate, or make..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Trucks Grid */}
            <Card>
              <CardHeader>
                <CardTitle>Truck Fleet ({filteredTrucks.length})</CardTitle>
                <CardDescription>Manage your fleet of vehicles</CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="h-64 flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : filteredTrucks.length === 0 ? (
                  <div className="h-64 flex flex-col items-center justify-center text-muted-foreground">
                    <Truck className="w-12 h-12 mb-4 opacity-50" />
                    <p>No trucks found</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTrucks.map((truck) => (
                      <div
                        key={truck.id}
                        className="p-4 rounded-lg border hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                              <Truck className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                              <h3 className="font-semibold">{truck.truck_number}</h3>
                              <p className="text-sm text-muted-foreground">{truck.license_plate}</p>
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => { setSelectedTruck(truck); setDetailsOpen(true); }}>
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedTruck(truck); setLocationOpen(true); }}>
                                Update Location
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedTruck(truck); setDriverOpen(true); }}>
                                Assign Driver
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => { setSelectedTruck(truck); setMaintenanceOpen(true); }}>
                                Maintenance Log
                              </DropdownMenuItem>
                              {canManage && (
                                <DropdownMenuItem onClick={() => setTruckToDelete(truck.id)} className="text-logy-red font-bold">Delete Truck</DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="space-y-2 text-sm mb-4">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Type:</span>
                            <span className="capitalize">{truck.truck_type.replace('_', ' ')}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Make/Model:</span>
                            <span>{truck.make} {truck.model}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Capacity:</span>
                            <span>{truck.capacity_kg.toLocaleString()} kg</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Mileage:</span>
                            <span>{truck.mileage_km.toLocaleString()} km</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t">
                          <Badge variant={getStatusBadgeVariant(truck.status)}>
                            <span className={`w-2 h-2 rounded-full mr-2 ${getStatusColor(truck.status)}`} />
                            {truck.status.replace('_', ' ')}
                          </Badge>
                          {truck.current_latitude && (
                            <a 
                              href={`/admin/tracking?q=${encodeURIComponent(truck.truck_number)}`}
                              className="flex items-center gap-1 text-sm text-logy-blue hover:text-blue-700 font-semibold transition-colors cursor-pointer bg-blue-50 px-2 py-1 rounded-md"
                            >
                              <MapPin className="w-4 h-4" />
                              <span>Live</span>
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Action Dialogs */}
      {selectedTruck && (
        <>
          {/* View Details Dialog */}
          <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>Truck Details</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4 line-clamp-none">
                <div className="flex justify-between items-center border-b pb-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Truck Number</p>
                    <p className="text-2xl font-bold font-mono">{selectedTruck.truck_number}</p>
                  </div>
                  <Badge variant={getStatusBadgeVariant(selectedTruck.status)}>
                    {selectedTruck.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-2">
                  <div className="space-y-3">
                    <h4 className="font-semibold border-b pb-1">Vehicle Info</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-muted-foreground">Type:</span>
                      <span className="capitalize">{selectedTruck.truck_type.replace('_', ' ')}</span>
                      <span className="text-muted-foreground">Make:</span>
                      <span>{selectedTruck.make || 'N/A'}</span>
                      <span className="text-muted-foreground">Model:</span>
                      <span>{selectedTruck.model || 'N/A'}</span>
                      <span className="text-muted-foreground">Year:</span>
                      <span>{selectedTruck.year || 'N/A'}</span>
                      <span className="text-muted-foreground">License:</span>
                      <span className="font-mono">{selectedTruck.license_plate}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold border-b pb-1">Specifications</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <span className="text-muted-foreground">Capacity:</span>
                      <span>{selectedTruck.capacity_kg ? `${selectedTruck.capacity_kg.toLocaleString()} kg` : 'N/A'}</span>
                      <span className="text-muted-foreground">Volume:</span>
                      <span>{selectedTruck.volume_cbm ? `${selectedTruck.volume_cbm} cbm` : 'N/A'}</span>
                      <span className="text-muted-foreground">Length:</span>
                      <span>{selectedTruck.length_m ? `${selectedTruck.length_m} m` : 'N/A'}</span>
                      <span className="text-muted-foreground">Mileage:</span>
                      <span>{selectedTruck.mileage_km ? `${selectedTruck.mileage_km.toLocaleString()} km` : '0 km'}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t space-y-3">
                  <h4 className="font-semibold">Logistics & Tracking</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm bg-muted/50 p-3 rounded-lg">
                    {selectedTruck.active_shipment && (
                      <div className="col-span-2 border-b border-border/50 pb-3 mb-1">
                        <span className="text-muted-foreground block mb-1">Active Shipment Assigned</span>
                        <div className="flex flex-col gap-1">
                          <span className="font-mono font-medium text-logy-blue">
                            {selectedTruck.active_shipment.tracking_number}
                          </span>
                          <span className="text-xs">
                            {selectedTruck.active_shipment.origin} &rarr; {selectedTruck.active_shipment.destination}
                          </span>
                        </div>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground block mb-1">Driver Assigned</span>
                      <span className="font-medium text-logy-blue">
                        {selectedTruck.driver_id ? `Driver ID: ${selectedTruck.driver_id}` : 'Unassigned'}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block mb-1">Last Known Location</span>
                      {selectedTruck.current_latitude ? (
                        <div className="flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-logy-red" />
                          <span>{selectedTruck.current_latitude.toFixed(4)}, {selectedTruck.current_longitude?.toFixed(4)}</span>
                        </div>
                      ) : (
                        <span>Location tracked via GPS offline</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Update Location Dialog */}
          <Dialog open={locationOpen} onOpenChange={setLocationOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Update Manual Location</DialogTitle>
                <DialogDescription>
                  Enter coordinates manually for truck {selectedTruck.truck_number}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Latitude</label>
                  <Input
                    type="number"
                    step="0.0001"
                    placeholder="e.g. 28.6139"
                    value={locationData.lat}
                    onChange={(e) => setLocationData({ ...locationData, lat: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Longitude</label>
                  <Input
                    type="number"
                    step="0.0001"
                    placeholder="e.g. 77.2090"
                    value={locationData.lng}
                    onChange={(e) => setLocationData({ ...locationData, lng: e.target.value })}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setLocationOpen(false)}>Cancel</Button>
                  <Button
                    onClick={handleUpdateLocation}
                    disabled={actionLoading || !locationData.lat || !locationData.lng}
                  >
                    {actionLoading ? 'Updating...' : 'Set Location'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Assign Driver Dialog */}
          <Dialog open={driverOpen} onOpenChange={setDriverOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Assign Driver</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Driver</label>
                  <select
                    className="w-full px-3 py-2 border rounded-md"
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                  >
                    <option value="">-- Choose a Driver --</option>
                    {availableDrivers.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.first_name || 'Driver'} {d.last_name || d.id.substring(0, 8)} ({d.company_name || 'Independent'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setDriverOpen(false)}>Cancel</Button>
                  <Button
                    onClick={handleAssignDriver}
                    disabled={actionLoading || !selectedDriverId}
                  >
                    {actionLoading ? 'Assigning...' : 'Assign Driver'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Schedule Maintenance Dialog */}
          <Dialog open={maintenanceOpen} onOpenChange={setMaintenanceOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Schedule Maintenance</DialogTitle>
                <DialogDescription>
                  Set the next due date for {selectedTruck.truck_number}.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Next Maintenance Date</label>
                  <Input
                    type="datetime-local"
                    value={maintenanceDate}
                    onChange={(e) => setMaintenanceDate(e.target.value)}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button variant="outline" onClick={() => setMaintenanceOpen(false)}>Cancel</Button>
                  <Button
                    onClick={handleScheduleMaintenance}
                    disabled={actionLoading || !maintenanceDate}
                  >
                    {actionLoading ? 'Scheduling...' : 'Confirm Maintenance'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </>
      )}

      <AlertDialog open={!!truckToDelete} onOpenChange={(open) => !open && setTruckToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the truck and remove its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => truckToDelete && handleDeleteTruck(truckToDelete)} className="bg-logy-red hover:bg-red-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
