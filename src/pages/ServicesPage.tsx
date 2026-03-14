import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

export default function ServicesPage({
    title,
    subtitle,
    description,
    features,
}: {
    title: string;
    subtitle: string;
    description: string;
    features: { title: string, desc: string, icon: any }[];
}) {
    return (
        <div className="min-h-screen bg-gray-50 selection:bg-[#0B1B3D] selection:text-white flex flex-col">
            <Navigation />

            {/* Main Content */}
            <main className="flex-1">
                {/* Hero Section */}
                <section className="bg-black text-white py-24 relative overflow-hidden">
                    {/* Background Pattern */}
                    <div className="absolute inset-0 opacity-20">
                        <div className="absolute grid grid-cols-12 gap-4 w-full h-full transform -skew-y-12 scale-150">
                            {Array.from({ length: 48 }).map((_, i) => (
                                <div key={i} className="h-full border-r border-white/20"></div>
                            ))}
                        </div>
                    </div>
                    <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
                        <h1 className="text-5xl md:text-6xl font-black mb-6 leading-tight">
                            {title}
                        </h1>
                        <p className="text-xl text-logy-gray max-w-2xl mx-auto mb-10">
                            {subtitle}
                        </p>
                        <div className="flex justify-center gap-4">
                            <Link to="/rate-estimator" className="px-8 py-4 bg-[#0B1B3D] text-white rounded font-bold hover:bg-white hover:text-black transition-colors flex items-center">
                                Get a Quote <ArrowRight className="ml-2 w-5 h-5" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Description Section */}
                <section className="py-20 bg-white">
                    <div className="max-w-4xl mx-auto px-4 text-center">
                        <h2 className="text-3xl font-black text-gray-900 mb-6">About {title}</h2>
                        <p className="text-lg text-logy-gray leading-relaxed max-w-3xl mx-auto">
                            {description}
                        </p>
                    </div>
                </section>

                {/* Features Grid */}
                <section className="py-20 bg-gray-50 border-t border-gray-100">
                    <div className="max-w-7xl mx-auto px-4">
                        <h2 className="text-3xl font-black text-center mb-16">Key Features</h2>
                        <div className="grid md:grid-cols-3 gap-10">
                            {features.map((feature, idx) => (
                                <div key={idx} className="bg-white p-8 rounded-lg shadow-sm border border-gray-100 hover:shadow-xl transition-shadow group">
                                    <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-6 group-hover:-translate-y-2 transition-transform">
                                        {feature.icon}
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                                    <p className="text-logy-gray leading-relaxed text-sm">{feature.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* CTA Section */}
                <section className="py-20 bg-[#0B1B3D] text-white">
                    <div className="max-w-4xl mx-auto px-4 text-center">
                        <h2 className="text-4xl font-black mb-6">Ready to Ship?</h2>
                        <p className="text-white/90 mb-10 text-xl font-medium">Join thousands of happy customers using LogyShip for their logistics needs</p>
                        <Link
                            to="/register"
                            className="inline-block px-10 py-4 bg-white text-black font-bold uppercase tracking-wide hover:bg-gray-100 transition shadow-xl"
                        >
                            Sign Up Now
                        </Link>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
