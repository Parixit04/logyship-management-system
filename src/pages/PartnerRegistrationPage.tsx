import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Truck, CheckCircle, ArrowRight, Loader2, Building, User, MapPin, Map, Factory, Phone, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { partnersAPI } from '@/services/api';

export default function PartnerRegistrationPage() {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        companyName: '',
        fleetSize: '',
        operatingCities: '',
        vehicleTypes: '',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await partnersAPI.create(formData);
            toast.success('Registration submitted! Our team will contact you shortly.');
            navigate('/');
        } catch (error: any) {
            toast.error(error.message || 'Something went wrong. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    return (
        <div className="min-h-screen flex bg-background text-foreground">
            {/* Left Side - Form */}
            <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 xl:px-12 py-12">
                <div className="w-full max-w-xl mx-auto">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-2 mb-8">
                        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                            <Truck className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xl font-bold gradient-text">LogyShip</span>
                    </Link>

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold mb-2">Become a Delivery Partner</h1>
                        <p className="text-muted-foreground">
                            Join India's fastest-growing logistics network.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="firstName">First Name</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input id="firstName" placeholder="John" className="pl-10" value={formData.firstName} onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="lastName">Last Name</Label>
                                <Input id="lastName" placeholder="Doe" value={formData.lastName} onChange={handleChange} required />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">Email Address</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input id="email" type="email" placeholder="john@company.com" className="pl-10" value={formData.email} onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Phone Number</Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input id="phone" type="tel" placeholder="+91 98765 43210" className="pl-10" value={formData.phone} onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="companyName">Logistics Company Name</Label>
                            <div className="relative">
                                <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input id="companyName" placeholder="e.g. FastTrack Logistics Pvt Ltd" className="pl-10" value={formData.companyName} onChange={handleChange} required />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="fleetSize">Current Fleet Size</Label>
                                <div className="relative">
                                    <Truck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input id="fleetSize" type="number" placeholder="e.g. 15" className="pl-10" value={formData.fleetSize} onChange={handleChange} required />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="operatingCities">Operating Cities/Zones</Label>
                                <div className="relative">
                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                    <Input id="operatingCities" placeholder="e.g. Delhi NCR, Mumbai" className="pl-10" value={formData.operatingCities} onChange={handleChange} required />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="vehicleTypes">Types of Vehicles (Optional)</Label>
                            <div className="relative">
                                <Factory className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                                <Input id="vehicleTypes" placeholder="e.g. 32ft MXL, 14ft Eicher" className="pl-10" value={formData.vehicleTypes} onChange={handleChange} />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full gradient-primary text-white border-0 mt-6 h-12 text-lg"
                            disabled={isLoading || !formData.firstName || !formData.lastName || !formData.email || !formData.phone || !formData.companyName || !formData.fleetSize || !formData.operatingCities}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="mr-2 w-5 h-5 animate-spin" />
                                    Submitting Registration...
                                </>
                            ) : (
                                <>
                                    Submit Partner Registration
                                    <ArrowRight className="ml-2 w-5 h-5" />
                                </>
                            )}
                        </Button>
                    </form>

                    {/* Benefits */}
                    <div className="mt-12 grid grid-cols-2 gap-4">
                        <div className="flex items-start gap-3">
                            <CheckCircle className="w-5 h-5 text-primary mt-0.5" />
                            <div>
                                <p className="font-medium">Consistent Loads</p>
                                <p className="text-sm text-muted-foreground">Access nationwide demand</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3">
                            <CheckCircle className="w-5 h-5 text-primary mt-0.5" />
                            <div>
                                <p className="font-medium">Faster Payouts</p>
                                <p className="text-sm text-muted-foreground">Transparent billing cycles</p>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Right Side - Image Showcase */}
            <div className="hidden lg:flex lg:w-1/2 relative">
                <div className="absolute inset-0">
                    <img
                        src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=2670&auto=format&fit=crop"
                        alt="Logistics Fleet Operations"
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60" />
                </div>

                <div className="relative z-10 flex flex-col justify-center px-16 text-white w-full">
                    <h2 className="text-5xl font-black mb-6 leading-tight">Grow your fleet<br />revenue with us.</h2>
                    <p className="text-xl text-white/80 max-w-lg mb-12">
                        LogyShip partners with thousands of fleet owners to provide reliable, high-volume dedicated loads.
                    </p>

                    <div className="space-y-6 max-w-md">
                        <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/20">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                                    <Map className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">Pan-India Network</h3>
                                    <p className="text-white/70 text-sm">Return loads across 18,000+ pincodes</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white/10 backdrop-blur-sm p-6 rounded-xl border border-white/20">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                                    <Truck className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">Tech-Enabled Operations</h3>
                                    <p className="text-white/70 text-sm">Smart matching and live GPS routing</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
