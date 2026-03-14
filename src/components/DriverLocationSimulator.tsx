import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Navigation, Compass, AlertCircle, Loader2 } from 'lucide-react';
import { trucksAPI } from '@/services/api';
import { toast } from 'sonner';

interface DriverLocationSimulatorProps {
    truckId: string;
    shipmentId?: string;
    isActiveTrip: boolean;
}

export default function DriverLocationSimulator({ truckId, shipmentId, isActiveTrip }: DriverLocationSimulatorProps) {
    const [isSimulating, setIsSimulating] = useState(false);
    const [currentLat, setCurrentLat] = useState<number | null>(null);
    const [currentLng, setCurrentLng] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const watchIdRef = useRef<number | null>(null);

    // If trip finishes or component unmounts, stop watching
    useEffect(() => {
        if (!isActiveTrip) {
            stopSimulation();
        }
        return () => stopSimulation();
    }, [isActiveTrip]);

    const startSimulation = () => {
        if (!navigator.geolocation) {
            setError('Geolocation is not supported by your browser.');
            return;
        }

        setIsSimulating(true);
        setError(null);

        // Get initial position immediately
        navigator.geolocation.getCurrentPosition(
            (pos) => sendLocationUpdate(pos),
            (err) => {
                console.error(err);
                setError('Failed to get initial location. Check permissions.');
                setIsSimulating(false);
            },
            { enableHighAccuracy: true }
        );

        // Then watch for continuous updates natively
        watchIdRef.current = navigator.geolocation.watchPosition(
            (pos) => {
                sendLocationUpdate(pos);
            },
            (err) => {
                console.error('Watch error:', err);
                setError('Lost GPS signal.');
            },
            {
                enableHighAccuracy: true,
                maximumAge: 10000,
                timeout: 10000,
            }
        );
        toast.success("Live GPS Tracking Started");
    };

    const stopSimulation = () => {
        if (watchIdRef.current !== null && navigator.geolocation) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setIsSimulating(false);
    };

    const sendLocationUpdate = async (position: GeolocationPosition) => {
        const { latitude, longitude, speed, heading, accuracy } = position.coords;
        setCurrentLat(latitude);
        setCurrentLng(longitude);

        try {
            await trucksAPI.updateLocation(truckId, {
                latitude,
                longitude,
                speed_kmh: speed ? speed * 3.6 : 0,
                bearing_degrees: heading || undefined,
                accuracy_meters: accuracy,
                gps_source: 'mobile_web_simulator',
                shipment_id: shipmentId
            });
        } catch (err) {
            console.error('Failed to sync location to backend:', err);
        }
    };

    if (!isActiveTrip) {
        return null;
    }

    return (
        <Card className="mt-6 border-blue-200 bg-blue-50/50">
            <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-logy-blue" />
                    Trip Telematics
                </CardTitle>
                <CardDescription>
                    Requires Location Permissions to broadcast your GPS to headquarters and customers.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {error && (
                    <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex-1 space-y-1 text-sm">
                        <div className="flex items-center gap-2 text-logy-gray">
                            <MapPin className="w-4 h-4" />
                            Lat: <span className="font-medium text-gray-900">{currentLat ? currentLat.toFixed(5) : '---'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-logy-gray">
                            <Compass className="w-4 h-4" />
                            Lng: <span className="font-medium text-gray-900">{currentLng ? currentLng.toFixed(5) : '---'}</span>
                        </div>
                    </div>

                    <div className="flex-1 flex justify-end">
                        {!isSimulating ? (
                            <Button onClick={startSimulation} className="bg-logy-blue hover:bg-blue-700 text-white w-full sm:w-auto">
                                Enable Live Tracking
                            </Button>
                        ) : (
                            <div className="flex items-center gap-4 w-full sm:w-auto">
                                <Badge className="bg-green-100 text-green-700 animate-pulse border-none" variant="outline">
                                    <Loader2 className="w-3 h-3 animate-spin mr-1" /> Broadcasting
                                </Badge>
                                <Button onClick={stopSimulation} variant="destructive" size="sm" className="w-full sm:w-auto">
                                    Stop
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
