import { useEffect, useState } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  Plus,
  ArrowRight,
  Truck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { docksAPI, schedulesAPI } from '@/services/api';
import type { Dock, DockSchedule } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

export default function DocksPage() {
  const { user } = useAuth();
  const canManage = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'driver';

  const [docks, setDocks] = useState<Dock[]>([]);
  const [schedules, setSchedules] = useState<DockSchedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Schedule Form State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    dock_id: '',
    start_time: '',
    end_time: '',
    activity_type: 'loading',
    expected_duration_minutes: '60',
  });

  // Dock Form State
  const [isDockDialogOpen, setIsDockDialogOpen] = useState(false);
  const [isDockSubmitting, setIsDockSubmitting] = useState(false);
  const [dockFormData, setDockFormData] = useState({
    dock_number: '',
    name: '',
    dock_type: 'standard',
    capacity_kg: '50000',
    zone: 'A',
  });
  const [dockToDelete, setDockToDelete] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const [docksRes, schedulesRes] = await Promise.all([
        docksAPI.getAll(),
        schedulesAPI.getAll({ date: selectedDate }),
      ]);
      setDocks(docksRes.docks);
      setSchedules(schedulesRes.schedules);
    } catch (error) {
      toast.error('Failed to load dock data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const handleCreateSchedule = async () => {
    if (!formData.dock_id || !formData.start_time || !formData.end_time) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      await schedulesAPI.create({
        dock_id: formData.dock_id,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
        activity_type: formData.activity_type,
        expected_duration_minutes: parseInt(formData.expected_duration_minutes) || 60,
      });

      toast.success('Schedule created successfully');
      setFormData({
        dock_id: '',
        start_time: '',
        end_time: '',
        activity_type: 'loading',
        expected_duration_minutes: '60',
      });
      setIsDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create schedule');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateDock = async () => {
    if (!dockFormData.dock_number || !dockFormData.name) {
      toast.error('Dock number and name are required');
      return;
    }

    setIsDockSubmitting(true);
    try {
      await docksAPI.create({
        dock_number: dockFormData.dock_number,
        name: dockFormData.name,
        dock_type: dockFormData.dock_type,
        capacity_kg: parseFloat(dockFormData.capacity_kg) || 50000,
        zone: dockFormData.zone,
      });

      toast.success('Dock created successfully');
      setDockFormData({
        dock_number: '',
        name: '',
        dock_type: 'standard',
        capacity_kg: '50000',
        zone: 'A',
      });
      setIsDockDialogOpen(false);
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create dock');
    } finally {
      setIsDockSubmitting(false);
    }
  };

  const handleDeleteDock = async (id: string) => {
    try {
      await docksAPI.delete(id);
      toast.success('Dock deleted successfully');
      fetchData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete dock');
    } finally {
      setDockToDelete(null);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      available: 'bg-[hsl(var(--logy-green))] text-white',
      occupied: 'bg-[hsl(var(--logy-blue))] text-white',
      maintenance: 'bg-[hsl(var(--logy-yellow))] text-white',
      reserved: 'bg-[hsl(var(--logy-purple))] text-white',
    };
    return colors[status] || 'bg-[hsl(var(--logy-gray))] text-white';
  };

  const getStatusBadgeVariant = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      available: 'secondary',
      occupied: 'default',
      maintenance: 'secondary',
      reserved: 'outline',
    };
    return variants[status] || 'default';
  };

  const availableDocks = docks.filter((d) => d.status === 'available').length;
  const occupiedDocks = docks.filter((d) => d.status === 'occupied').length;
  const maintenanceDocks = docks.filter((d) => d.status === 'maintenance').length;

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
                <h1 className="text-2xl font-bold">Dock Management</h1>
                <p className="text-muted-foreground">
                  Schedule and manage dock assignments
                </p>
              </div>
              <div className="flex gap-2">
                {canManage && (
                  <Dialog open={isDockDialogOpen} onOpenChange={setIsDockDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline">
                        <Plus className="w-4 h-4 mr-2" />
                        New Dock
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Add New Dock</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Dock Number *</label>
                          <input
                            type="text"
                            placeholder="e.g., D-01"
                            className="w-full px-3 py-2 border rounded-md"
                            value={dockFormData.dock_number}
                            onChange={(e) => setDockFormData({ ...dockFormData, dock_number: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Name *</label>
                          <input
                            type="text"
                            placeholder="e.g., JNPT Loading Dock"
                            className="w-full px-3 py-2 border rounded-md"
                            value={dockFormData.name}
                            onChange={(e) => setDockFormData({ ...dockFormData, name: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Type</label>
                            <select
                              className="w-full px-3 py-2 border rounded-md"
                              value={dockFormData.dock_type}
                              onChange={(e) => setDockFormData({ ...dockFormData, dock_type: e.target.value })}
                            >
                              <option value="standard">Standard</option>
                              <option value="refrigerated">Refrigerated</option>
                              <option value="flatbed_friendly">Flatbed Friendly</option>
                              <option value="hazmat">Hazmat</option>
                            </select>
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-medium">Zone</label>
                            <input
                              type="text"
                              placeholder="A, B, C..."
                              className="w-full px-3 py-2 border rounded-md"
                              value={dockFormData.zone}
                              onChange={(e) => setDockFormData({ ...dockFormData, zone: e.target.value })}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Capacity (kg)</label>
                          <input
                            type="number"
                            placeholder="50000"
                            className="w-full px-3 py-2 border rounded-md"
                            value={dockFormData.capacity_kg}
                            onChange={(e) => setDockFormData({ ...dockFormData, capacity_kg: e.target.value })}
                          />
                        </div>
                        <div className="flex justify-end gap-3 pt-4">
                          <Button variant="outline" onClick={() => setIsDockDialogOpen(false)}>
                            Cancel
                          </Button>
                          <Button
                            className="gradient-primary text-white border-0"
                            onClick={handleCreateDock}
                            disabled={isDockSubmitting}
                          >
                            {isDockSubmitting ? 'Creating...' : 'Add Dock'}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="gradient-primary text-white border-0">
                      <Plus className="w-4 h-4 mr-2" />
                      New Schedule
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create New Schedule</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Dock *</label>
                        <select
                          className="w-full px-3 py-2 border rounded-md"
                          value={formData.dock_id}
                          onChange={(e) => setFormData({ ...formData, dock_id: e.target.value })}
                        >
                          <option value="">Select a dock</option>
                          {docks.map((dock) => (
                            <option key={dock.id} value={dock.id}>
                              {dock.dock_number} - {dock.name} ({dock.status})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Start Time *</label>
                          <input
                            type="datetime-local"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.start_time}
                            onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">End Time *</label>
                          <input
                            type="datetime-local"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.end_time}
                            onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Activity Type</label>
                          <select
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.activity_type}
                            onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                          >
                            <option value="loading">Loading</option>
                            <option value="unloading">Unloading</option>
                            <option value="inspection">Inspection</option>
                            <option value="maintenance">Maintenance</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Duration (minutes)</label>
                          <input
                            type="number"
                            placeholder="60"
                            className="w-full px-3 py-2 border rounded-md"
                            value={formData.expected_duration_minutes}
                            onChange={(e) => setFormData({ ...formData, expected_duration_minutes: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button
                          className="gradient-primary text-white border-0"
                          onClick={handleCreateSchedule}
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? 'Creating...' : 'Create Schedule'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Total Docks</p>
                      <p className="text-2xl font-bold">{docks.length}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-primary" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Available</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-green))]">{availableDocks}</p>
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
                      <p className="text-sm text-muted-foreground">Occupied</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-blue))]">{occupiedDocks}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--logy-blue))]/10 flex items-center justify-center">
                      <Truck className="w-5 h-5 text-[hsl(var(--logy-blue))]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Maintenance</p>
                      <p className="text-2xl font-bold text-[hsl(var(--logy-yellow))]">{maintenanceDocks}</p>
                    </div>
                    <div className="w-10 h-10 rounded-lg bg-[hsl(var(--logy-yellow))]/10 flex items-center justify-center">
                      <Clock className="w-5 h-5 text-[hsl(var(--logy-yellow))]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Docks List */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Dock Status</CardTitle>
                    <CardDescription>Real-time dock availability</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoading ? (
                      <div className="h-64 flex items-center justify-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-4">
                        {docks.map((dock) => (
                          <div
                            key={dock.id}
                            className="p-4 rounded-lg border hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between mb-3">
                              <div>
                                <h3 className="font-semibold">{dock.name}</h3>
                                <p className="text-sm text-muted-foreground">{dock.dock_number}</p>
                              </div>
                              <Badge variant={getStatusBadgeVariant(dock.status)}>
                                <span className={`w-2 h-2 rounded-full mr-2 ${getStatusColor(dock.status)}`} />
                                {dock.status}
                              </Badge>
                            </div>
                            {(() => {
                              const activeSchedules = schedules.filter(s => s.dock_id === dock.id && ['scheduled', 'in_progress'].includes(s.status));
                              const nextSchedule = activeSchedules.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())[0];
                              
                              if (!nextSchedule) return null;
                              return (
                                <div className="mb-4 p-3 bg-muted/50 border border-border/50 rounded-lg">
                                  <span className="text-xs text-muted-foreground block mb-1 font-medium">Active Assignment</span>
                                  <div className="flex justify-between items-center">
                                    <span className="font-medium text-logy-blue capitalize">
                                      {nextSchedule.activity_type}
                                    </span>
                                    <span className="text-xs font-mono">
                                      {new Date(nextSchedule.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  {nextSchedule.truck_id && (
                                    <div className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
                                      <Truck className="w-3 h-3" />
                                      ID: {nextSchedule.truck_id.substring(0, 8)}...
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Type:</span>
                                <span className="capitalize">{dock.dock_type}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Capacity:</span>
                                <span>{dock.capacity_kg.toLocaleString()} kg</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-muted-foreground">Zone:</span>
                                <span>{dock.zone}</span>
                              </div>
                            </div>
                            <div className="mt-4 flex gap-2">
                              <Button variant="outline" size="sm" className="flex-1">
                                Schedule
                              </Button>
                              {canManage && (
                                <Button variant="destructive" size="sm" onClick={() => setDockToDelete(dock.id)}>
                                  Delete
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Schedule Sidebar */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="w-5 h-5" />
                      Today's Schedule
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {schedules.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">
                          No schedules for today
                        </p>
                      ) : (
                        schedules.map((schedule) => (
                          <div
                            key={schedule.id}
                            className="p-3 rounded-lg bg-muted flex items-center gap-3"
                          >
                            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Clock className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">
                                {schedule.dock?.name || 'Unknown Dock'}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {new Date(schedule.start_time).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}{' '}
                                -{' '}
                                {new Date(schedule.end_time).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </p>
                            </div>
                            <Badge variant={schedule.status === 'in_progress' ? 'default' : 'outline'}>
                              {schedule.status}
                            </Badge>
                          </div>
                        ))
                      )}
                    </div>
                    <Button variant="ghost" className="w-full mt-4">
                      View Full Calendar
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start">
                      <Plus className="w-4 h-4 mr-2" />
                      Book New Slot
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      <Calendar className="w-4 h-4 mr-2" />
                      View Calendar
                    </Button>
                    <Button variant="outline" className="w-full justify-start">
                      <MapPin className="w-4 h-4 mr-2" />
                      Dock Map
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>

      <AlertDialog open={!!dockToDelete} onOpenChange={(open) => !open && setDockToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the dock and remove its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => dockToDelete && handleDeleteDock(dockToDelete)} className="bg-logy-red hover:bg-red-700">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
