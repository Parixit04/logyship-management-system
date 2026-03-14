import { Truck, ShieldCheck, Clock, MapPin, Globe, Package, Factory } from 'lucide-react';
import ServicesPage from './ServicesPage';

export function ExpressParcelPage() {
    return (
        <ServicesPage
            title="Express Parcel"
            subtitle="Fast, reliable, and secure door-to-door delivery for your parcels across India."
            description="LogyShip Express Parcel is designed for businesses and individuals who need swift and dependable delivery. Our extensive network ensures your packages reach their destination safely, backed by industry-leading tracking technology."
            features={[
                { title: 'Wide Reach', desc: 'Delivery to over 18,500 pin codes across India.', icon: <MapPin className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Speed', desc: 'Predictable and fast transit times.', icon: <Clock className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Security', desc: 'Secure handling with proof of delivery.', icon: <ShieldCheck className="w-8 h-8 text-[#0B1B3D]" /> },
            ]}
        />
    )
}

export function PTLPage() {
    return (
        <ServicesPage
            title="Partial-Truckload (PTL)"
            subtitle="Cost-effective freight solutions for medium-sized consignments."
            description="Our PTL service offers an economical way to transport goods that don't require a full truck. Benefit from shared truck space, optimized routing, and the same reliable tracking as our express services."
            features={[
                { title: 'Cost Savings', desc: 'Pay only for the space you use.', icon: <Package className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Flexibility', desc: 'Suitable for various cargo sizes.', icon: <Truck className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Reliability', desc: 'Consistent transit schedules.', icon: <Clock className="w-8 h-8 text-[#0B1B3D]" /> },
            ]}
        />
    )
}

export function FTLPage() {
    return (
        <ServicesPage
            title="Full-Truckload (FTL)"
            subtitle="Dedicated vehicles for your high-volume freight."
            description="LogyShip FTL provides dedicated trucks for your exclusive use, ideal for large shipments, fragile goods, or time-critical deliveries. Enjoy direct routing from origin to destination."
            features={[
                { title: 'Dedicated Capacity', desc: 'Exclusive use of the entire truck.', icon: <Factory className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Direct Routes', desc: 'Faster transit with no intermediate handling.', icon: <Truck className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Tailored Solutions', desc: 'Customizable to your specific cargo needs.', icon: <ShieldCheck className="w-8 h-8 text-[#0B1B3D]" /> },
            ]}
        />
    )
}

export function CrossBorderPage() {
    return (
        <ServicesPage
            title="Cross-Border Setup"
            subtitle="Seamless international shipping tailored for global commerce."
            description="Expand your reach globally with LogyShip Cross-Border. We handle the complexities of international logistics, including customs clearance, multiple carrier integrations, and end-to-end tracking."
            features={[
                { title: 'Global Network', desc: 'Shipping to over 220 countries.', icon: <Globe className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'Customs Clearance', desc: 'Hassle-free customs processing.', icon: <ShieldCheck className="w-8 h-8 text-[#0B1B3D]" /> },
                { title: 'End-to-End Tracking', desc: 'Visibility across international boundaries.', icon: <MapPin className="w-8 h-8 text-[#0B1B3D]" /> },
            ]}
        />
    )
}
