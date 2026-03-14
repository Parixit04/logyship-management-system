import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { Warehouse } from '@/types';
import { warehousesAPI } from '@/services/api';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Building2, Search, Check, X, MapPin } from 'lucide-react';
import { toast } from 'sonner';

export default function WarehousesPage() {
    const { user } = useAuth();
    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Registration Form State
    const [isRegistering, setIsRegistering] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        location: '',
        capacity_sqft: '',
        contact_phone: '',
        contact_email: '',
        operating_hours: ''
    });

    const isManager = user?.role === 'admin' || user?.role === 'manager';

    const fetchWarehouses = async () => {
        try {
            const response = await warehousesAPI.getAll();
            setWarehouses(response.warehouses || []);
        } catch (error) {
            toast.error('Failed to fetch warehouses');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchWarehouses();
    }, []);

    const handleRegister = async () => {
        if (!formData.name || !formData.location || !formData.capacity_sqft) {
            toast.error('Please fill in required fields: Name, Location, Capacity');
            return;
        }

        setIsRegistering(true);
        try {
            await warehousesAPI.create({
                ...formData,
                capacity_sqft: parseFloat(formData.capacity_sqft)
            });
            toast.success('Warehouse has been registered successfully');
            fetchWarehouses();

            // Reset
            setFormData({
                name: '',
                location: '',
                capacity_sqft: '',
                contact_phone: '',
                contact_email: '',
                operating_hours: ''
            });
        } catch (e: any) {
            toast.error(e.message || 'Error creating warehouse');
        } finally {
            setIsRegistering(false);
        }
    };

    const handleApprove = async (id: string) => {
        try {
            await warehousesAPI.approve(id);
            toast.success('Warehouse approved');
            fetchWarehouses();
        } catch (e: any) {
            toast.error(e.message || 'Approval failed');
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm("Are you sure you want to delete this warehouse?")) return;
        try {
            await warehousesAPI.delete(id);
            toast.success('Warehouse deleted');
            fetchWarehouses();
        } catch (e: any) {
            toast.error(e.message || 'Deletion failed');
        }
    };

    const filteredWarehouses = warehouses.filter(
        (w) => w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            w.location.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-neutral-50 flex">
            <Sidebar />
            <div className="flex-1 lg:ml-64">
                <Header />

                <main className="p-4 lg:p-8 pt-24">
                    <div className="max-w-7xl mx-auto space-y-6">

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-bold tracking-tight">Warehouses</h1>
                                <p className="text-muted-foreground">Logistics properties and storage networks</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Left Column: Form Submissions */}
                            <Card className="lg:col-span-1 h-fit">
                                <CardHeader>
                                    <CardTitle className="text-lg">Register Warehouse</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Facility Name</label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border rounded-md"
                                            placeholder="Ex: Central Hub Delta"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Location</label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border rounded-md"
                                            placeholder="Ex: Mumbai, MH"
                                            value={formData.location}
                                            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Capacity (sqft)</label>
                                        <input
                                            type="number"
                                            className="w-full px-3 py-2 border rounded-md"
                                            placeholder="Ex: 400001"
                                            value={formData.capacity_sqft}
                                            onChange={(e) => setFormData({ ...formData, capacity_sqft: e.target.value })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Contact Phone <span className="text-muted-foreground text-xs">(optional)</span></label>
                                        <input
                                            type="text"
                                            className="w-full px-3 py-2 border rounded-md"
                                            placeholder="Ex: +91 98765-43210"
                                            value={formData.contact_phone}
                                            onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                                        />
                                    </div>
                                    <Button
                                        className="w-full"
                                        onClick={handleRegister}
                                        disabled={isRegistering}
                                    >
                                        {isRegistering ? 'Processing...' : 'Submit Application'}
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Right Column: List & Approvals */}
                            <div className="lg:col-span-2 space-y-4">
                                <Card>
                                    <CardContent className="p-4 flex gap-4">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <input
                                                placeholder="Search by name or location..."
                                                className="w-full pl-10 px-3 py-2 border border-slate-200 rounded-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>

                                <div className="grid gap-4">
                                    {isLoading ? (
                                        <div className="h-40 flex items-center justify-center">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                                        </div>
                                    ) : filteredWarehouses.length === 0 ? (
                                        <Card>
                                            <CardContent className="p-8 text-center text-muted-foreground">
                                                <Building2 className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                                <p>No warehouses found matching your criteria</p>
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        filteredWarehouses.map((w) => (
                                            <Card key={w.id} className="overflow-hidden border-l-4" style={{
                                                borderLeftColor: w.status === 'approved' ? 'hsl(var(--logy-green))' : w.status === 'rejected' ? 'hsl(var(--logy-red))' : 'hsl(var(--logy-yellow))'
                                            }}>
                                                <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <h3 className="font-semibold text-lg">{w.name}</h3>
                                                            <Badge variant={
                                                                w.status === 'approved' ? 'default' :
                                                                    w.status === 'rejected' ? 'destructive' : 'secondary'
                                                            } className={
                                                                w.status === 'approved' ? 'bg-[hsl(var(--logy-green))] hover:bg-[hsl(var(--logy-green))]/90 text-white' :
                                                                    w.status === 'pending' ? 'bg-[hsl(var(--logy-yellow))] hover:bg-[hsl(var(--logy-yellow))]/90 text-white' : ''
                                                            }>
                                                                {w.status.toUpperCase()}
                                                            </Badge>
                                                        </div>

                                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                            <MapPin className="w-3.5 h-3.5" />
                                                            <span>{w.location}</span>
                                                            <span>•</span>
                                                            <span>{w.capacity_sqft.toLocaleString()} sqft</span>
                                                        </div>

                                                        <div className="text-sm mt-2">
                                                            {w.contact_phone && <span className="mr-3">📞 {w.contact_phone}</span>}
                                                            <span className="text-logy-gray">Submitted: {new Date(w.created_at).toLocaleDateString()}</span>
                                                        </div>
                                                    </div>

                                                    {/* Manager Actions */}
                                                    {isManager && (
                                                        <div className="flex gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0">
                                                            {w.status === 'pending' && (
                                                                <Button
                                                                    size="sm"
                                                                    className="bg-[hsl(var(--logy-green))] hover:bg-[hsl(var(--logy-green))]/90 text-white"
                                                                    onClick={() => handleApprove(w.id)}
                                                                >
                                                                    <Check className="w-4 h-4 mr-1" /> Approve
                                                                </Button>
                                                            )}
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="text-[hsl(var(--logy-red))] hover:text-[hsl(var(--logy-red))]/90 hover:bg-[hsl(var(--logy-red))]/10 border-[hsl(var(--logy-red))]/20"
                                                                onClick={() => handleDelete(w.id)}
                                                            >
                                                                <X className="w-4 h-4 mr-1" />
                                                                {w.status === 'pending' ? 'Reject' : 'Delete'}
                                                            </Button>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                    </div>
                </main>
            </div>
        </div>
    );
}
