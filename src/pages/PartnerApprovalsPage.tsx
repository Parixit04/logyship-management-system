import { useEffect, useState } from 'react';
import { Mail, Phone, Truck, CheckCircle2, XCircle, Loader2, MapPin, Building } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { partnersAPI } from '@/services/api';
import { toast } from 'sonner';

export default function PartnerApprovalsPage() {
    const [registrations, setRegistrations] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchRegistrations = async () => {
        try {
            const res = await partnersAPI.getAll();
            setRegistrations(res.registrations);
        } catch (error) {
            toast.error('Failed to load partner registrations');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchRegistrations();
    }, []);

    const handleApprove = async (id: string) => {
        try {
            await partnersAPI.approve(id);
            toast.success('Partner approved successfully. Account and trucks created.');
            fetchRegistrations();
        } catch (error: any) {
            toast.error(error.message || 'Approval failed');
        }
    };

    const handleReject = async (id: string) => {
        try {
            await partnersAPI.reject(id);
            toast.success('Partner application rejected.');
            fetchRegistrations();
        } catch (error: any) {
            toast.error(error.message || 'Rejection failed');
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex bg-background">
                <Sidebar />
                <div className="flex-1 flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-background">
            <Sidebar />
            <div className="flex-1 flex flex-col h-screen overflow-hidden">
                <Header />
                <main className="flex-1 p-6 overflow-auto">
                    <div className="max-w-7xl mx-auto space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold">Partner Applications</h1>
                                <p className="text-muted-foreground">
                                    Review and approve fleet delivery partner applications
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {registrations.length === 0 ? (
                                <p className="text-muted-foreground">No pending partner applications.</p>
                            ) : (
                                registrations.map((reg) => (
                                    <Card key={reg.id} className="flex flex-col border-l-4" style={{ borderLeftColor: reg.status === 'pending' ? '#f59e0b' : reg.status === 'approved' ? '#10b981' : '#ef4444' }}>
                                        <CardHeader>
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <CardTitle className="text-xl flex items-center gap-2">
                                                        <Building className="w-5 h-5 text-muted-foreground" />
                                                        {reg.company_name}
                                                    </CardTitle>
                                                    <CardDescription className="mt-1">
                                                        Applied: {new Date(reg.created_at).toLocaleDateString()}
                                                    </CardDescription>
                                                </div>
                                                <Badge
                                                    variant={reg.status === 'approved' ? 'default' : reg.status === 'rejected' ? 'destructive' : 'outline'}
                                                    className={reg.status === 'pending' ? "bg-logy-yellow hover:bg-logy-yellow text-white" : ""}
                                                >
                                                    {reg.status.toUpperCase()}
                                                </Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="flex-1 space-y-6">
                                            {/* Contact Info */}
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-1 text-sm">
                                                    <p className="text-muted-foreground font-medium">Contact Person</p>
                                                    <p>{reg.full_name}</p>
                                                </div>
                                                <div className="space-y-1 text-sm">
                                                    <p className="text-muted-foreground font-medium">Contact</p>
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="w-3 h-3 text-muted-foreground" />
                                                        <span className="truncate">{reg.email}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="w-3 h-3 text-muted-foreground" />
                                                        <span>{reg.phone}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Fleet Info */}
                                            <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <Truck className="w-4 h-4 text-primary" />
                                                    <span className="font-semibold text-sm">Fleet Highlights</span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-4 text-sm">
                                                    <div>
                                                        <p className="text-muted-foreground">Fleet Size</p>
                                                        <p className="font-medium">{reg.fleet_size} Trucks</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Vehicle Types</p>
                                                        <p className="font-medium capitalize">{reg.vehicle_types || 'Not specified'}</p>
                                                    </div>
                                                </div>
                                                <div className="text-sm">
                                                    <p className="text-muted-foreground flex items-center gap-1">
                                                        <MapPin className="w-3 h-3" /> Operating Regions
                                                    </p>
                                                    <p className="font-medium mt-1">{reg.operating_cities}</p>
                                                </div>
                                            </div>

                                            {reg.status === 'pending' && (
                                                <div className="flex gap-3 pt-2">
                                                    <Button
                                                        className="flex-1"
                                                        onClick={() => handleApprove(reg.id)}
                                                    >
                                                        <CheckCircle2 className="w-4 h-4 mr-2" />
                                                        Approve & Onboard
                                                    </Button>
                                                    <Button
                                                        variant="destructive"
                                                        className="flex-1"
                                                        onClick={() => handleReject(reg.id)}
                                                    >
                                                        <XCircle className="w-4 h-4 mr-2" />
                                                        Reject
                                                    </Button>
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
