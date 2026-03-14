import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Loader2, Map as MapIcon, RefreshCw, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Sidebar from '@/components/Sidebar';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { io, Socket } from 'socket.io-client';
import Header from '@/components/Header';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { trucksAPI, shipmentsAPI } from '@/services/api';

// Helper component to smoothly center map
function MapUpdater({ center, zoom }: { center: [number, number], zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([center[0], center[1]], zoom || map.getZoom(), { animate: true, duration: 1.0 });
  }, [center[0], center[1], map, zoom]);
  return null;
}

export default function AdminTrackingPage() {
    const [isLoading, setIsLoading] = useState(true);
    const [trucks, setTrucks] = useState<any[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResultLocation, setSearchResultLocation] = useState<[number, number] | null>(null);

    const location = useLocation();

    const fetchTrucks = async () => {
        try {
            const res = await trucksAPI.getAll();
            const fetchedTrucks = res.trucks || res;
            setTrucks(fetchedTrucks);
            setIsLoading(false);
            
            // Check for search query param
            const queryParams = new URLSearchParams(location.search);
            const q = queryParams.get('q');
            if (q) {
                setSearchQuery(q);
                await performSearch(q, fetchedTrucks);
            }
        } catch (error) {
            toast.error('Failed to load fleet locations');
            setIsLoading(false);
        }
    };

    const performSearch = async (query: string, currentTrucks: any[] = trucks) => {
        if (!query.trim()) {
            setSearchResultLocation(null);
            return;
        }

        setIsLoading(true);
        try {
            // First try to find a shipment by this ID or mobile number
            const shipmentData = await shipmentsAPI.track(query.trim());
            
            if (shipmentData && shipmentData.truck_id) {
                // Focus on the specific truck assigned to this shipment
                const targetTruck = currentTrucks.find(t => t.id === shipmentData.truck_id);
                if (targetTruck && targetTruck.current_latitude && targetTruck.current_longitude) {
                    setSearchResultLocation([targetTruck.current_latitude, targetTruck.current_longitude]);
                    toast.success('Found truck for this tracking ID/mobile number');
                } else if (shipmentData.current_location) {
                     setSearchResultLocation([shipmentData.current_location.lat, shipmentData.current_location.lng]);
                     toast.success('Found location for this tracking ID/mobile number');
                } else {
                     toast.info('Shipment found, but no live location broadcasted yet.');
                }
            } else {
                toast.info('Shipment found but no truck assigned yet.');
            }
        } catch (error) {
            // If track API fails, search locally among active trucks (maybe they searched truck number)
            const qLower = query.toLowerCase();
            const foundTruck = currentTrucks.find(t => 
                t.truck_number.toLowerCase().includes(qLower) || 
                t.license_plate?.toLowerCase().includes(qLower)
            );
            
            if (foundTruck && foundTruck.current_latitude && foundTruck.current_longitude) {
                setSearchResultLocation([foundTruck.current_latitude, foundTruck.current_longitude]);
                toast.success('Found truck');
            } else {
                toast.error('No shipment or truck found with this ID/Number');
                setSearchResultLocation(null);
            }
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTrucks();

        // Setup WebSocket
        const socket: Socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
            path: '/socket.io/',
            transports: ['websocket', 'polling']
        });

        socket.on('connect', () => {
            console.log('Admin socket connected');
            socket.emit('join_tracking', { room: 'admin_global' });
        });

        socket.on('truck_location_update', (data) => {
            console.log('Global Truck Update', data);
            setTrucks((prevTrucks) => {
                const arr = Array.isArray(prevTrucks) ? prevTrucks : [];
                const idx = arr.findIndex(t => t.id === data.truck_id);
                if (idx !== -1) {
                    const newTrucks = [...arr];
                    newTrucks[idx] = {
                        ...newTrucks[idx],
                        current_latitude: data.latitude,
                        current_longitude: data.longitude,
                        current_speed_kmh: data.speed,
                    };
                    return newTrucks;
                }
                return arr; // If it's a new truck not loaded initially, ignoring for now or could trigger a fetch
            });
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) {
            setSearchResultLocation(null);
            fetchTrucks(); // Reset to all trucks
            return;
        }
        await performSearch(searchQuery);
    };

    if (isLoading && trucks.length === 0) {
        return (
            <div className="min-h-screen flex bg-background">
                <Sidebar />
                <div className="flex-1 flex flex-col items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    const activeTrucks = trucks.filter(t => t.status === 'in_use').length;

    return (
        <div className="min-h-screen flex bg-background">
            <Sidebar />
            <div className="flex-1 flex flex-col h-screen overflow-hidden">
                <Header />
                <main className="flex-1 p-6 overflow-hidden flex flex-col">
                    <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col gap-6">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-bold flex items-center gap-2">
                                    <MapIcon className="w-6 h-6 text-primary" />
                                    Global Fleet Tracking
                                </h1>
                                <p className="text-muted-foreground">
                                    Real-time overview of all active trucks and shipments
                                </p>
                            </div>
                            <div className="flex items-center gap-3 w-full md:w-auto">
                                <form onSubmit={handleSearch} className="flex-1 md:w-80">
                                    <Input
                                        placeholder="Search Shipment ID, Mobile No. or Truck No."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full bg-white/50 dark:bg-black/20"
                                    />
                                </form>
                                <Button variant="outline" onClick={fetchTrucks} disabled={isLoading}>
                                    <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                                    Sync
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
                            {/* Map View */}
                            <Card className="lg:col-span-3 flex flex-col overflow-hidden relative border-0 shadow-lg ring-1 ring-white/10 z-0 h-[600px] lg:h-auto">
                                <MapContainer
                                    center={searchResultLocation || [20.5937, 78.9629]} // Center of India Default
                                    zoom={searchResultLocation ? 14 : 5}
                                    className="w-full h-full absolute inset-0 z-0"
                                >
                                    {searchResultLocation && <MapUpdater center={searchResultLocation} zoom={14} />}
                                    <TileLayer
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        attribution='&copy; OpenStreetMap contributors'
                                    />
                                    {Array.isArray(trucks) && trucks.filter((t) => t.current_latitude && t.current_longitude).map((truck) => (
                                        <Marker
                                            key={truck.id}
                                            position={[truck.current_latitude, truck.current_longitude]}
                                        >
                                            <Popup>
                                                <div className="p-2">
                                                    <h3 className="font-bold">{truck.truck_number}</h3>
                                                    <p className="text-sm">Status: {truck.status}</p>
                                                    <p className="text-sm">Speed: {truck.current_speed_kmh || 0} km/h</p>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    ))}
                                </MapContainer>
                            </Card>

                            {/* Sidebar List */}
                            <Card className="flex flex-col overflow-hidden glass border-white/10">
                                <CardHeader className="pb-3 border-b border-white/5">
                                    <CardTitle className="text-lg">Fleet Status</CardTitle>
                                    <CardDescription className="flex justify-between items-center mt-2">
                                        <span>Total: {trucks.length}</span>
                                        <Badge className="bg-[hsl(var(--logy-green))]/20 text-[hsl(var(--logy-green))] hover:bg-[hsl(var(--logy-green))]/30">Active: {activeTrucks}</Badge>
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-y-auto p-0">
                                    <div className="p-4 space-y-3">
                                        {trucks.length === 0 && (
                                            <p className="text-sm text-muted-foreground text-center py-4">No trucks registered yet.</p>
                                        )}
                                        {trucks.map(truck => (
                                            <div key={truck.id} className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors border border-white/5 cursor-pointer">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-2">
                                                        <Truck className={`w-4 h-4 ${truck.status === 'in_use' ? 'text-[hsl(var(--logy-green))]' : 'text-[hsl(var(--logy-yellow))]'}`} />
                                                        <span className="font-semibold text-sm">{truck.truck_number}</span>
                                                    </div>
                                                    <Badge variant={truck.status === 'available' ? 'outline' : 'default'} className={truck.status === 'in_use' ? 'bg-logy-green/20 text-logy-green' : ''}>
                                                        {truck.status.replace('_', ' ')}
                                                    </Badge>
                                                </div>
                                                <div className="flex justify-between text-xs text-muted-foreground">
                                                    <span>{truck.license_plate}</span>
                                                    <span>{truck.current_speed_kmh ? `${truck.current_speed_kmh} km/h` : 'Parked'}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
