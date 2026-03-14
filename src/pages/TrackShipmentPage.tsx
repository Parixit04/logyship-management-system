import { useState, useEffect } from 'react';

import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import {
  Truck,
  Search,
  Package,
  MapPin,
  Calendar,
  AlertCircle,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-routing-machine';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { shipmentsAPI } from '@/services/api';

interface TrackingResult {
  tracking_number: string;
  status: string;
  origin: string;
  destination: string;
  cargo_type: string;
  expected_arrival: string;
  actual_arrival: string | null;
  expected_departure: string;
  actual_departure: string | null;
  events?: {
    id: string;
    status: string;
    location: string;
    description: string;
    timestamp: string;
  }[];
  current_location?: {
    lat: number;
    lng: number;
    address: string;
  };
}

// Helper component to smoothly center map
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  map.panTo([center[0], center[1]], { animate: true, duration: 1.0 });
  return null;
}

// Component to handle Leaflet Routing Machine
function RoutingMachine({ waypoints, containerId }: { waypoints: [number, number][], containerId?: string }) {
    const map = useMap();
    
    useEffect(() => {
        if (!map || waypoints.length < 2) return;
        
        const routingControl = L.Routing.control({
            waypoints: waypoints.map(wp => L.latLng(wp[0], wp[1])),
            routeWhileDragging: false,
            addWaypoints: false,
            fitSelectedRoutes: true,
            showAlternatives: false,
            show: true, // We want to show the UI if we have a sidebar container
            lineOptions: {
                styles: [{ color: '#3b82f6', weight: 4, opacity: 0.7 }],
                extendToWaypoints: true,
                missingRouteTolerance: 10
            },
            createMarker: () => null // Hide default icons since we render our own Marker components
        } as any);
        
        routingControl.addTo(map);
        
        // Move container to sidebar if specified
        if (containerId) {
            const container = document.getElementById(containerId);
            const routingContainer = routingControl.getContainer();
            if (container && routingContainer) {
                container.innerHTML = '';
                container.appendChild(routingContainer);
                
                // Style overrides to fit sidebar
                routingContainer.style.background = 'transparent';
                routingContainer.style.padding = '0';
                routingContainer.style.width = '100%';
                routingContainer.style.boxShadow = 'none';
            }
        } else {
             // Hide completely if no container
             const routingContainer = routingControl.getContainer();
             if (routingContainer) {
                 routingContainer.style.display = 'none';
             }
        }

        return () => {
            if (map && routingControl) {
                map.removeControl(routingControl);
            }
        };
    }, [map, waypoints, containerId]);
    
    return null;
}

// Dictionary of prominent Indian cities and their coordinates
const cityCoordinates: { [key: string]: [number, number] } = {
    'mumbai': [19.0760, 72.8777],
    'delhi': [28.7041, 77.1025],
    'bangalore': [12.9716, 77.5946],
    'bengaluru': [12.9716, 77.5946],
    'hyderabad': [17.3850, 78.4867],
    'chennai': [13.0827, 80.2707],
    'kolkata': [22.5726, 88.3639],
    'pune': [18.5204, 73.8567],
    'ahmedabad': [23.0225, 72.5714],
    'surat': [21.1702, 72.8311],
    'jaipur': [26.9124, 75.7873]
};

const getCoordinates = (cityName: string): [number, number] | null => {
    if (!cityName) return null;
    const lowerName = cityName.toLowerCase();
    for (const [city, coords] of Object.entries(cityCoordinates)) {
        if (lowerName.includes(city)) return coords;
    }
    return null;
};

export default function TrackShipmentPage() {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TrackingResult | null>(null);

  const routePositions: [number, number][] = [];
  if (result) {
      const originCoords = getCoordinates(result.origin);
      const destCoords = getCoordinates(result.destination);
      
      if (originCoords) routePositions.push(originCoords);
      if (result.current_location) {
          routePositions.push([result.current_location.lat, result.current_location.lng]);
      }
      if (destCoords) routePositions.push(destCoords);
  }

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) {
      toast.error('Please enter a tracking number');
      return;
    }

    setIsLoading(true);
    setResult(null);

    try {
      const data = await shipmentsAPI.track(trackingNumber.trim());
      setResult(data);
    } catch (error: any) {
      toast.error(error.message || 'Shipment not found');
    } finally {
      setIsLoading(false);
    }
  };



  return (
    <div className="min-h-screen bg-background selection:bg-primary/20 selection:text-primary-foreground">
      <Navigation />

      {/* Main Content */}
      <main className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Hero */}
          <div className="mb-10">
            <h1 className="text-4xl font-black text-gray-900 mb-3">Track Shipment</h1>
            <p className="text-lg text-logy-gray">
              Enter your tracking number to get real-time updates on your shipment
            </p>
          </div>

          {/* Search Form */}
          <Card className="mb-8 border-t-4 border-primary shadow-lg rounded-lg overflow-hidden">
            <CardContent className="p-8">
              <form onSubmit={handleTrack} className="flex gap-4 items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-logy-gray" />
                  <Input
                    placeholder="Enter Tracking ID or Mobile No. (e.g., LS2024... or +919876543210)"
                    className="pl-14 h-16 text-lg bg-muted/50 border-border focus-visible:ring-primary focus-visible:ring-2 font-medium"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  size="lg"
                  className="gradient-primary hover:opacity-90 text-white h-16 px-10 rounded font-bold transition-all text-lg"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      Track
                      <ArrowRight className="ml-2 w-5 h-5" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Tracking Result */}
          {result && (
            <div className="space-y-6 slide-up">
              {/* Status Card */}
              <Card className="shadow-lg rounded-lg border-0 overflow-hidden">
                <CardContent className="p-8">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-8 border-b border-gray-100">
                    <div>
                      <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Waybill / Tracking No.</p>
                      <p className="text-3xl font-black text-gray-900">{result.tracking_number}</p>
                    </div>
                    <div className="text-left md:text-right">
                      <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Current Status</p>
                      <Badge
                        variant={result.status === 'delayed' ? 'destructive' : 'default'}
                        className={`text-lg px-4 py-2 font-bold ${result.status === 'delayed' ? 'bg-destructive/10 text-destructive' : 'bg-[hsl(var(--logy-green))]/10 text-[hsl(var(--logy-green))]'}`}
                      >
                        {result.status.replace('_', ' ').toUpperCase()}
                      </Badge>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid md:grid-cols-2 gap-8 mb-8">
                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded bg-gray-50 flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-6 h-6 text-logy-gray" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Origin</p>
                          <p className="font-bold text-lg text-gray-900">{result.origin}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <MapPin className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Destination</p>
                          <p className="font-bold text-lg text-gray-900">{result.destination}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded bg-gray-50 flex items-center justify-center flex-shrink-0">
                          <Package className="w-6 h-6 text-logy-gray" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Cargo Details</p>
                          <p className="font-bold text-lg text-gray-900 capitalize">{result.cargo_type}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 rounded bg-gray-50 flex items-center justify-center flex-shrink-0">
                          <Calendar className="w-6 h-6 text-logy-gray" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-logy-gray uppercase tracking-wider mb-1">Expected Delivery</p>
                          <p className="font-bold text-lg text-gray-900">
                            {result.expected_arrival
                              ? new Date(result.expected_arrival).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
                              : 'Estimating...'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Map Integration */}
                  {(result.current_location || routePositions.length > 0) && (
                    <div className="mt-8 border-t border-gray-100 pt-8">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-bold text-gray-900">Live Location & Route</h3>
                        {result.current_location && <Badge className="bg-logy-blue/10 text-logy-blue">GPS Updated</Badge>}
                      </div>
                      <div className="grid md:grid-cols-3 gap-6">
                        <div className="md:col-span-2 h-[450px] rounded-xl overflow-hidden border border-gray-200 relative z-0">
                          <MapContainer
                            center={result.current_location ? [result.current_location.lat, result.current_location.lng] : (routePositions.length > 0 ? routePositions[0] : [20.5937, 78.9629])}
                            zoom={5}
                            className="w-full h-full absolute inset-0"
                          >
                            <TileLayer
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                              attribution='&copy; OpenStreetMap contributors'
                            />
                            {result.current_location && <MapUpdater center={[result.current_location.lat, result.current_location.lng]} />}
                            
                            {/* Road Route matching Google Maps */}
                            {routePositions.length > 1 && (
                                <RoutingMachine waypoints={routePositions} containerId="track-routing-sidebar" />
                            )}
                          
                          {/* Origin Marker */}
                          {routePositions.length > 0 && getCoordinates(result.origin) && (
                               <Marker position={getCoordinates(result.origin)!}>
                                   <Popup>Origin: {result.origin}</Popup>
                               </Marker>
                          )}

                          {/* Destination Marker */}
                          {routePositions.length > 1 && getCoordinates(result.destination) && (
                               <Marker position={getCoordinates(result.destination)!}>
                                   <Popup>Destination: {result.destination}</Popup>
                               </Marker>
                          )}

                          {/* Current Location Marker */}
                          {result.current_location && (
                              <Marker
                                position={[result.current_location.lat, result.current_location.lng]}
                              >
                                <Popup>{result.current_location.address}</Popup>
                              </Marker>
                          )}
                        </MapContainer>
                      </div>
                      
                      {/* Routing sidebar content */}
                      {routePositions.length > 1 && (
                        <div className="md:col-span-1 border border-gray-200 rounded-xl bg-white p-4 flex flex-col max-h-[450px]">
                            <h3 className="font-semibold text-lg text-gray-900 border-b pb-3 mb-3">Itinerary Directions</h3>
                            <div id="track-routing-sidebar" className="flex-1 overflow-y-auto pr-2 custom-scrollbar text-sm"></div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </CardContent>
              </Card>

              {/* Timeline Vertical */}
              <Card className="shadow-lg border-0 rounded-lg overflow-hidden">
                <CardContent className="p-0">
                  <div className="bg-gray-50 border-b border-gray-100 p-6">
                    <h3 className="text-xl font-black text-gray-900">Shipment History</h3>
                  </div>
                  <div className="p-8">
                    <div className="relative border-l-2 border-gray-200 ml-5 space-y-12 pb-4">
                      {(result.events && result.events.length > 0) ? (
                        result.events.map((event, index) => (
                          <div key={event.id || index} className="relative pl-8">
                            {/* Circle Marker */}
                            <div
                              className="absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 bg-primary border-primary transition-colors"
                            />
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 opacity-100">
                              <div>
                                <p className="font-bold text-lg text-gray-900 leading-tight mb-1">{event.status.replace('_', ' ').toUpperCase()}</p>
                                <p className="text-logy-gray font-medium">{event.description || event.location}</p>
                              </div>
                              <div className="text-left md:text-right">
                                <p className="text-sm font-semibold text-logy-gray">
                                  {new Date(event.timestamp).toLocaleString('en-US', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-logy-gray font-medium">No tracking events found for this shipment yet.</div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Help Section */}
          {!result && !isLoading && (
            <div className="mt-12 grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: Package,
                  title: 'Track Multiple Shipments',
                  description: 'Sign in to track all your shipments in one place',
                },
                {
                  icon: AlertCircle,
                  title: 'Need Help?',
                  description: 'Contact our support team for assistance with tracking',
                },
                {
                  icon: Truck,
                  title: 'Ship with Us',
                  description: 'Create an account to start shipping with LogyShip',
                },
              ].map((item, index) => (
                <Card key={index} className="text-center">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <item.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
