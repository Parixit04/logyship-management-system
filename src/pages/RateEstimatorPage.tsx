import { useState, useEffect } from 'react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { Calculator, ArrowRight, Loader2, MapPin, Package, ShieldCheck, Map, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { rateAPI } from '@/services/api';

export default function RateEstimatorPage() {
    const [services, setServices] = useState<any[]>([]);
    const [isLoadingServices, setIsLoadingServices] = useState(true);

    const [origin, setOrigin] = useState('');
    const [destination, setDestination] = useState('');
    const [weight, setWeight] = useState('');
    const [serviceId, setServiceId] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState<any | null>(null);

    useEffect(() => {
        fetchServices();
    }, []);

    const fetchServices = async () => {
        try {
            const data = await rateAPI.getServices();
            const fetched = data?.services || [];
            setServices(fetched);
            if (fetched.length > 0) {
                setServiceId(fetched[0].id.toString());
            }
        } catch (error) {
            console.error('Failed to fetch services:', error);
            toast.error('Failed to load shipping services');
        } finally {
            setIsLoadingServices(false);
        }
    };

    const handleCalculate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!origin.trim() || !destination.trim() || !weight.trim() || !serviceId) {
            toast.error('Please fill in all fields');
            return;
        }

        setIsLoading(true);
        setResult(null);

        try {
            const selectedService = services.find(s => s.id.toString() === serviceId);
            const data = await rateAPI.calculate({
                origin_pincode: origin,
                destination_pincode: destination,
                weight_kg: parseFloat(weight),
                service: selectedService ? selectedService.name : 'EXPRESS'
            });
            setResult(data);
        } catch (error: any) {
            toast.error(error.message || 'Failed to calculate rate');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 selection:text-primary-foreground flex flex-col">
            <Navigation />

            {/* Main Content */}
            <main className="flex-1 py-12 px-4">
                <div className="max-w-5xl mx-auto">
                    {/* Hero Section */}
                    <div className="text-center mb-12">
                        <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-4">Calculate Shipping Price</h1>
                        <p className="text-lg text-logy-gray max-w-2xl mx-auto">
                            Get an instant quote for your shipment. Enter the origin, destination, and package weight to see our competitive rates across various services.
                        </p>
                    </div>

                    <div className="grid lg:grid-cols-5 gap-8">
                        {/* Calculator Form */}
                        <div className="lg:col-span-3">
                            <Card className="shadow-xl rounded-lg border-t-4 border-primary overflow-hidden bg-card">
                                <CardContent className="p-8">
                                    <h2 className="text-2xl font-bold flex items-center gap-2 mb-6 text-foreground">
                                        <Calculator className="w-6 h-6 text-primary" />
                                        Get a Quote
                                    </h2>

                                    <form onSubmit={handleCalculate} className="space-y-6">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Origin Pincode/Hub ID</label>
                                                <div className="relative">
                                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-logy-gray" />
                                                    <Input
                                                        placeholder="e.g. 1 (Hub ID)"
                                                        type="number"
                                                        className="pl-10 h-14 text-lg bg-muted/50 border-border focus-visible:ring-primary"
                                                        value={origin}
                                                        onChange={(e) => setOrigin(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Destination Pincode/Hub ID</label>
                                                <div className="relative">
                                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-logy-gray" />
                                                    <Input
                                                        placeholder="e.g. 2 (Hub ID)"
                                                        type="number"
                                                        className="pl-10 h-14 text-lg bg-muted/50 border-border focus-visible:ring-primary"
                                                        value={destination}
                                                        onChange={(e) => setDestination(e.target.value)}
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Shipment Weight (KG)</label>
                                            <div className="relative">
                                                <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-logy-gray" />
                                                <Input
                                                    placeholder="e.g. 5.5"
                                                    type="number"
                                                    step="0.1"
                                                    min="0.1"
                                                    className="pl-10 h-14 text-lg bg-gray-50 border-gray-200 focus-visible:ring-[#0B1B3D]"
                                                    value={weight}
                                                    onChange={(e) => setWeight(e.target.value)}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-sm font-bold text-gray-700 uppercase tracking-wide">Select Service Type</label>
                                            {isLoadingServices ? (
                                                <div className="h-14 flex items-center px-4 bg-gray-50 text-logy-gray rounded border border-gray-200">
                                                    <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading services...
                                                </div>
                                            ) : (
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    {services.map(service => (
                                                        <label
                                                            key={service.id}
                                                            className={`relative cursor-pointer rounded-lg border p-4 flex items-start gap-4 transition-all ${serviceId === service.id.toString()
                                                                ? 'border-primary bg-primary/5 ring-1 ring-primary'
                                                                : 'border-border bg-card hover:border-border/80'
                                                                }`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name="service"
                                                                value={service.id}
                                                                checked={serviceId === service.id.toString()}
                                                                onChange={(e) => setServiceId(e.target.value)}
                                                                className="mt-1"
                                                            />
                                                            <div>
                                                                <p className="font-bold text-gray-900">{service.name}</p>
                                                                <p className="text-sm text-logy-gray mt-1 line-clamp-2">{service.description}</p>
                                                                <div className="flex items-center gap-2 mt-2">
                                                                    <span className="text-xs font-semibold bg-gray-100 px-2 py-1 rounded text-logy-gray">
                                                                        ₹{service.base_price} Base
                                                                    </span>
                                                                    <span className="text-xs font-semibold bg-gray-100 px-2 py-1 rounded text-logy-gray">
                                                                        ₹{service.price_per_kg}/kg
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </label>
                                                    ))}
                                                </div>
                                            )}
                                        </div>

                                        <Button
                                            type="submit"
                                            size="lg"
                                            className="w-full gradient-primary hover:opacity-90 text-white h-16 rounded font-bold transition-all text-lg mt-8"
                                            disabled={isLoading || isLoadingServices || !serviceId}
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                                                    Calculating...
                                                </>
                                            ) : (
                                                <>
                                                    Calculate Price
                                                    <ArrowRight className="ml-2 w-5 h-5" />
                                                </>
                                            )}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Results Sidebar */}
                        <div className="lg:col-span-2">
                            <div className="sticky top-28 space-y-6">
                                {result ? (
                                    <Card className="shadow-xl rounded-lg border-0 bg-white overflow-hidden animate-in fade-in slide-in-from-right-8">
                                        <div className="gradient-primary p-6 text-white">
                                            <h3 className="text-xl font-bold mb-1">Estimated Cost</h3>
                                            <p className="text-opacity-80 text-sm">Based on LogyShip Standard Rates</p>
                                        </div>
                                        <CardContent className="p-6">
                                            <div className="text-center py-6 border-b border-gray-100 mb-6">
                                                <span className="text-5xl font-black text-gray-900">₹{result.total_cost || result.breakdown?.total || 0}</span>
                                            </div>

                                            <div className="space-y-4">
                                                <h4 className="font-bold text-gray-900 uppercase tracking-wide text-sm">Cost Breakdown</h4>
                                                <div className="flex justify-between items-center text-logy-gray">
                                                    <span>Distance Cost</span>
                                                    <span className="font-medium">₹{result.breakdown?.distance_cost || 0}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-logy-gray">
                                                    <span>Weight Cost</span>
                                                    <span className="font-medium">₹{result.breakdown?.weight_cost || 0}</span>
                                                </div>
                                                <div className="flex justify-between items-center text-logy-gray">
                                                    <span>Estimated Distance</span>
                                                    <span className="font-medium">{result.distance_km || 0} km</span>
                                                </div>
                                            </div>

                                            <div className="mt-8 pt-6 border-t border-gray-100">
                                                <p className="text-xs text-center text-logy-gray">
                                                    * This is an estimated rate. Actual prices may vary based on exact pickup/drop locations and dimensional weight.
                                                </p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ) : (
                                    <div className="bg-gray-100 rounded-lg p-8 text-center border border-gray-200">
                                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                                            <Calculator className="w-8 h-8 text-logy-gray" />
                                        </div>
                                        <h3 className="font-bold text-gray-900 mb-2">Ready to calculate</h3>
                                        <p className="text-logy-gray text-sm">
                                            Fill out the details on the left to see your estimated shipping rates instantly.
                                        </p>
                                    </div>
                                )}

                                {/* Promo Card */}
                                <Card className="shadow-lg border-0 bg-gray-900 text-white overflow-hidden rounded-lg">
                                    <CardContent className="p-6">
                                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                                            <ShieldCheck className="w-5 h-5 text-primary" /> Why LogyShip?
                                        </h3>
                                        <ul className="space-y-4">
                                            <li className="flex items-start gap-3">
                                                <Map className="w-5 h-5 text-logy-gray shrink-0" />
                                                <div>
                                                    <p className="font-semibold text-sm">Extensive Reach</p>
                                                    <p className="text-xs text-logy-gray">Delivering to 18,000+ pin codes</p>
                                                </div>
                                            </li>
                                            <li className="flex items-start gap-3">
                                                <Clock className="w-5 h-5 text-logy-gray shrink-0" />
                                                <div>
                                                    <p className="font-semibold text-sm">Reliable Speed</p>
                                                    <p className="text-xs text-logy-gray">Predictable delivery timelines</p>
                                                </div>
                                            </li>
                                        </ul>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <Footer />
        </div>
    );
}
