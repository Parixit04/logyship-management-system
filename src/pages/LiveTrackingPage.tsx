import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-routing-machine';
import { Search, Package, Truck, MapPin, Calendar, TrendingUp } from 'lucide-react';
import { shipmentsAPI } from '../services/api';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

// Helper component to smoothly center map
function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    // Use panTo for smoother transitions if the coordinates actually change
    map.panTo([center[0], center[1]], { animate: true, duration: 1.0 });
  }, [center[0], center[1], map]);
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
            show: true, // Show itinerary text since we have a custom sidebar
            lineOptions: {
                styles: [{ color: '#3b82f6', weight: 4, opacity: 0.7 }],
                extendToWaypoints: true,
                missingRouteTolerance: 10
            },
            createMarker: () => null // Hide default icons since we render our own Marker components
        } as any);
        
        routingControl.addTo(map);

        if (containerId) {
            const container = document.getElementById(containerId);
            const routingContainer = routingControl.getContainer();
            if (container && routingContainer) {
                container.innerHTML = '';
                container.appendChild(routingContainer);
                
                // Style overrides
                routingContainer.style.background = 'transparent';
                routingContainer.style.padding = '0';
                routingContainer.style.width = '100%';
                routingContainer.style.boxShadow = 'none';
            }
        } else {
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

interface TrackingData {
  id: string;
  tracking_number: string;
  status: string;
  origin: string;
  destination: string;
  cargo_type: string;
  expected_arrival: string | null;
  actual_arrival: string | null;
  expected_departure: string | null;
  actual_departure: string | null;
  events: Array<{
    timestamp: string;
    status: string;
    location: string;
    description: string;
  }>;
  current_location?: {
    lat: number;
    lng: number;
    address: string;
  };
}

const LiveTrackingPage: React.FC = () => {
  const [trackingId, setTrackingId] = useState('');
  const [trackingData, setTrackingData] = useState<TrackingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentShipments, setRecentShipments] = useState<any[]>([]);

  const routePositions: [number, number][] = [];
  if (trackingData) {
      const originCoords = getCoordinates(trackingData.origin);
      const destCoords = getCoordinates(trackingData.destination);
      
      if (originCoords) routePositions.push(originCoords);
      if (trackingData.current_location) {
          routePositions.push([trackingData.current_location.lat, trackingData.current_location.lng]);
      }
      if (destCoords) routePositions.push(destCoords);
  }

  useEffect(() => {
    fetchRecentShipments();
  }, []);

  const fetchRecentShipments = async () => {
    try {
      const response = await shipmentsAPI.getAll({ limit: '5' });
      setRecentShipments(response.shipments || response || []);
    } catch (err) {
      console.error('Error fetching recent shipments:', err);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) {
      setError('Please enter a tracking ID');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await shipmentsAPI.track(trackingId);
      setTrackingData(response);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Shipment not found');
      setTrackingData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let socket: Socket | null = null;

    if (trackingData && trackingData.id) {
      // Connect to Socket server when tracking a specific shipment
      socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
        path: '/socket.io/',
        transports: ['websocket', 'polling']
      });

      socket.on('connect', () => {
        console.log('User socket connected for tracking');
        socket?.emit('join_tracking', { room: `shipment_${trackingData.id}` });
      });

      socket.on('location_update', (data) => {
        console.log('Location update received:', data);
        setTrackingData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            current_location: {
              lat: data.latitude,
              lng: data.longitude,
              address: 'Live Location...' // Optionally reverse geocode this
            }
          }
        })
      });
    }

    return () => {
      if (socket) socket.disconnect();
    }
  }, [trackingData?.id]);

  const handleQuickTrack = (id: string) => {
    setTrackingId(id);
  };

  const getStatusColor = (status: string) => {
    const statusMap: { [key: string]: string } = {
      pending: 'bg-[hsl(var(--logy-yellow))] text-white',
      picked_up: 'bg-[hsl(var(--logy-cyan))] text-white',
      in_transit: 'bg-[hsl(var(--logy-blue))] text-white',
      out_for_delivery: 'bg-[hsl(var(--logy-orange))] text-white',
      delivered: 'bg-[hsl(var(--logy-green))] text-white',
      failed: 'bg-[hsl(var(--logy-red))] text-white'
    };
    return statusMap[status] || 'bg-[hsl(var(--logy-gray))] text-white';
  };

  const getStatusIcon = (status: string) => {
    const icons: { [key: string]: React.ReactNode } = {
      pending: <Package className="w-5 h-5" />,
      picked_up: <Package className="w-5 h-5" />,
      in_transit: <Truck className="w-5 h-5" />,
      out_for_delivery: <MapPin className="w-5 h-5" />,
      delivered: <TrendingUp className="w-5 h-5" />,
      failed: <Package className="w-5 h-5" />
    };
    return icons[status] || <Package className="w-5 h-5" />;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <div className="bg-primary text-primary-foreground py-12">
        <div className="max-w-6xl mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2">Track Your Shipment</h1>
          <p className="text-primary-foreground/80">Real-time tracking with live updates</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Search Section */}
        <div className="bg-card rounded-lg shadow-sm border p-8 mb-8">
          <form onSubmit={handleTrack} className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 absolute left-4 top-3 text-muted-foreground" />
              <input
                type="text"
                value={trackingId}
                onChange={e => setTrackingId(e.target.value)}
                placeholder="Enter Tracking ID or Mobile No. (e.g., LS2024... or +919876543210)"
                className="w-full pl-10 pr-4 py-3 bg-muted border-none rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 font-semibold transition"
            >
              {loading ? 'Tracking...' : 'Track Now'}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive">
              {error}
            </div>
          )}

          {/* Quick Track - Recent Shipments */}
          {recentShipments.length > 0 && (
            <div className="mt-6 pt-6 border-t">
              <p className="text-sm font-semibold text-logy-gray mb-3">Quick Track - Recent Shipments</p>
              <div className="flex gap-2 flex-wrap">
                {recentShipments.map(shipment => (
                  <button
                    key={shipment.id}
                    onClick={() => handleQuickTrack(shipment.id)}
                    className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium text-gray-700 transition"
                  >
                    {shipment.id.slice(0, 8)}...
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Tracking Details */}
        {trackingData && (
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left: Map and Timeline */}
            <div className="lg:col-span-2 space-y-6">
              {/* Map */}
              <div className="bg-white rounded-lg shadow-lg overflow-hidden h-80">
                {(trackingData.current_location || routePositions.length > 0) ? (
                  <MapContainer
                    center={trackingData.current_location ? [trackingData.current_location.lat, trackingData.current_location.lng] : (routePositions.length > 0 ? routePositions[0] : [20.5937, 78.9629])}
                    zoom={5}
                    className="w-full h-full"
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='&copy; OpenStreetMap contributors'
                    />
                    {trackingData.current_location && <MapUpdater center={[trackingData.current_location.lat, trackingData.current_location.lng]} />}
                    
                    {/* Road Route matching Google Maps */}
                    {routePositions.length > 1 && (
                        <RoutingMachine waypoints={routePositions} containerId="live-routing-sidebar" />
                    )}
                    
                    {/* Origin Marker */}
                    {routePositions.length > 0 && getCoordinates(trackingData.origin) && (
                         <Marker position={getCoordinates(trackingData.origin)!}>
                             <Popup>Origin: {trackingData.origin}</Popup>
                         </Marker>
                    )}

                    {/* Destination Marker */}
                    {routePositions.length > 1 && getCoordinates(trackingData.destination) && (
                         <Marker position={getCoordinates(trackingData.destination)!}>
                             <Popup>Destination: {trackingData.destination}</Popup>
                         </Marker>
                    )}

                    {/* Current Location Marker */}
                    {trackingData.current_location && (
                        <Marker
                          position={[trackingData.current_location.lat, trackingData.current_location.lng]}
                        >
                          <Popup>{trackingData.current_location.address}</Popup>
                        </Marker>
                    )}
                  </MapContainer>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gray-100 text-logy-gray">
                    <MapPin className="w-12 h-12 mb-4 opacity-50" />
                    <p>Location not available yet</p>
                  </div>
                )}
              </div>

              {/* Timeline */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6">Shipment Timeline</h3>
                <div className="space-y-4">
                  {trackingData.events && trackingData.events.length > 0 ? trackingData.events.map((milestone, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor(milestone.status)}`}>
                          {getStatusIcon(milestone.status)}
                        </div>
                        {idx < trackingData.events.length - 1 && (
                          <div className="w-1 h-12 bg-gray-200 mt-2" />
                        )}
                      </div>
                      <div className="pt-2">
                        <p className="font-semibold text-gray-900 capitalize">
                          {milestone.status.replace(/_/g, ' ')}
                        </p>
                        <p className="text-sm text-logy-gray">{milestone.description || milestone.location}</p>
                        <p className="text-xs text-logy-gray">
                          {new Date(milestone.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  )) : (
                    <p className="text-sm text-logy-gray">No events recorded yet.</p>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Shipment Details */}
            <div className="space-y-4">
              {/* Route Directions Card (Leaflet Itinerary) */}
              {routePositions.length > 1 && (
                <div className="bg-white rounded-lg shadow-lg p-6 flex flex-col max-h-[400px]">
                  <h3 className="font-semibold text-lg mb-4 text-logy-blue border-b pb-3">Route Directions</h3>
                  <div id="live-routing-sidebar" className="flex-1 overflow-y-auto pr-2 custom-scrollbar text-sm"></div>
                </div>
              )}

              {/* Current Status */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-sm font-semibold text-logy-gray mb-4">CURRENT STATUS</h3>
                <div className={`p-4 rounded-lg ${getStatusColor(trackingData.status)}`}>
                  <p className="font-bold text-lg capitalize">
                    {trackingData.status.replace(/_/g, ' ')}
                  </p>
                </div>
              </div>

              {/* Location */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-sm font-semibold text-logy-gray mb-4 flex items-center">
                  <MapPin className="w-4 h-4 mr-2" />
                  CURRENT LOCATION
                </h3>
                <p className="text-gray-900 font-semibold">{trackingData.current_location?.address || trackingData.origin}</p>
              </div>

              {/* Estimated Delivery */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <h3 className="text-sm font-semibold text-logy-gray mb-4 flex items-center">
                  <Calendar className="w-4 h-4 mr-2" />
                  ESTIMATED DELIVERY
                </h3>
                <p className="text-lg font-bold text-logy-blue">
                  {trackingData.expected_arrival 
                    ? new Date(trackingData.expected_arrival).toLocaleDateString() 
                    : trackingData.events && trackingData.events.length > 0
                      ? new Date(new Date(trackingData.events[trackingData.events.length - 1].timestamp).getTime() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString()
                      : 'Pending'}
                </p>
              </div>

              {/* Share & Notify */}
              <div className="bg-white rounded-lg shadow-lg p-6">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.origin + '/live-track?id=' + trackingData.tracking_number);
                    toast.success('Tracking link copied to clipboard!');
                  }}
                  className="w-full px-4 py-2 bg-logy-blue text-white rounded-lg hover:bg-blue-700 font-semibold transition mb-2"
                >
                  Share Tracking Link
                </button>
                <button className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-semibold transition">
                  Notify Me
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!trackingData && !error && (
          <div className="bg-white rounded-lg shadow-lg p-12 text-center">
            <Package className="w-16 h-16 text-logy-gray mx-auto mb-4" />
            <p className="text-logy-gray text-lg">Enter a tracking ID to view your shipment details</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveTrackingPage;
