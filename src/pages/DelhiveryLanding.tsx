import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, Truck, MapPin, CheckCircle, Clock, Shield, ArrowRight, Search, Calculator, Factory, Globe } from 'lucide-react';
import { rateAPI } from '@/services/api';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';

const DelhiveryLikeLanding: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'track' | 'quote'>('track');
  const [trackingId, setTrackingId] = useState('');
  const [quoteDetails, setQuoteDetails] = useState({ origin: '', dest: '', weight: '' });
  const [quoteResult, setQuoteResult] = useState<any>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const navigate = useNavigate();

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingId.trim()) {
      navigate(`/track?id=${trackingId.trim()}`);
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteDetails.origin || !quoteDetails.dest || !quoteDetails.weight) return;

    setQuoteLoading(true);
    try {
      // Simulate real-time API call mapping to our rate calculator with default EXpress service
      const res = await rateAPI.calculate({
        service: 'EXPRESS',
        weight_kg: parseFloat(quoteDetails.weight),
        origin_pincode: quoteDetails.origin,
        destination_pincode: quoteDetails.dest
      });
      setQuoteResult(res);
    } catch (err: any) {
      setQuoteResult({ error: err.message || 'Failed to calculate rate' });
    } finally {
      setQuoteLoading(false);
    }
  };

  const features = [
    {
      icon: <Package className="w-8 h-8" />,
      title: 'Easy Booking',
      description: 'Get instant quotes and book shipments in seconds with real-time pricing'
    },
    {
      icon: <Truck className="w-8 h-8" />,
      title: 'Pickup Service',
      description: 'Schedule door-step pickups at your convenience with flexible time slots'
    },
    {
      icon: <MapPin className="w-8 h-8" />,
      title: 'Live Tracking',
      description: 'Track your shipments in real-time with GPS and automated notifications'
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: 'Safe Delivery',
      description: 'Proof of delivery with photos, signatures, and customer feedback'
    },
    {
      icon: <CheckCircle className="w-8 h-8" />,
      title: 'Reliability',
      description: 'On-time delivery guarantee with 99.5% delivery success rate'
    },
    {
      icon: <Clock className="w-8 h-8" />,
      title: '24/7 Support',
      description: 'Round-the-clock customer support through multiple channels'
    }
  ];

  const services = [
    {
      title: 'Express Parcel',
      description: 'Door-to-door delivery of parcels with real-time tracking.',
      icon: <Truck className="w-12 h-12 text-logy-green" />,
      color: 'bg-white',
      link: '/services/express'
    },
    {
      title: 'Partial-Truckload',
      description: 'Cost-effective freight shipping for medium consignments.',
      icon: <Package className="w-12 h-12 text-logy-green" />,
      color: 'bg-white',
      link: '/services/ptl'
    },
    {
      title: 'Full-Truckload',
      description: 'Dedicated capacity for high-volume freight across India.',
      icon: <Factory className="w-12 h-12 text-logy-green" />,
      color: 'bg-white',
      link: '/services/ftl'
    },
    {
      title: 'Cross-Border',
      description: 'Global reach with integrated air and ocean freight.',
      icon: <Globe className="w-12 h-12 text-logy-green" />,
      color: 'bg-white',
      link: '/services/cross-border'
    }
  ];



  return (
    <div className="min-h-screen bg-gray-50 selection:bg-logy-green selection:text-white">
      <Navigation />

      {/* Hero Section */}
      <section className="bg-logy-navy text-white py-20 relative overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute grid grid-cols-12 gap-4 w-full h-full transform -skew-y-12 scale-150">
            {Array.from({ length: 48 }).map((_, i) => (
              <div key={i} className="h-full border-r border-white/20"></div>
            ))}
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Column: Copy */}
            <div>
              <h1 className="text-5xl md:text-6xl font-black mb-6 leading-tight">
                India's leading<br />
                <span className="text-logy-green">supply chain</span><br />
                company
              </h1>
              <p className="text-logy-gray text-xl mb-8 max-w-lg">
                Fulfilling the logistics needs of over 30,000 businesses and delivering to 18,500+ pin codes daily.
              </p>
              <div className="flex gap-4">
                <Link to="/book-shipment" className="px-8 py-4 bg-logy-green text-white rounded font-bold hover:bg-white hover:text-logy-navy transition-colors flex items-center">
                  Ship with Us <ArrowRight className="ml-2 w-5 h-5" />
                </Link>
              </div>
            </div>

            {/* Right Column: Interactive Widget */}
            <div className="bg-white rounded-lg shadow-2xl p-6 text-gray-900 border-t-4 border-logy-green">
              {/* Tabs */}
              <div className="flex mb-6 border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('track')}
                  className={`flex-1 pb-4 font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'track' ? 'border-logy-green text-logy-green' : 'border-transparent text-logy-gray hover:text-gray-800'}`}
                >
                  <Search className="w-5 h-5" /> Track Order
                </button>
                <button
                  onClick={() => setActiveTab('quote')}
                  className={`flex-1 pb-4 font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-2 ${activeTab === 'quote' ? 'border-logy-green text-logy-green' : 'border-transparent text-logy-gray hover:text-gray-800'}`}
                >
                  <Calculator className="w-5 h-5" /> Calculate Shipping
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === 'track' && (
                <form onSubmit={handleTrackSubmit} className="space-y-4 animate-in fade-in slide-in-from-left-4">
                  <div>
                    <label className="block text-sm font-semibold text-logy-gray mb-2">Tracking ID, Mobile Number or Order Reference</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={trackingId}
                        onChange={(e) => setTrackingId(e.target.value)}
                        placeholder="e.g. LS123456789"
                        className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-300 rounded focus:ring-2 focus:ring-logy-green focus:border-transparent outline-none font-medium text-lg"
                      />
                      <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-logy-gray w-5 h-5" />
                    </div>
                  </div>
                  <button type="submit" className="w-full py-3.5 bg-logy-navy text-white font-bold rounded hover:bg-logy-green transition-colors">
                    Track Now
                  </button>
                </form>
              )}

              {activeTab === 'quote' && (
                <form onSubmit={handleQuoteSubmit} className="space-y-4 animate-in fade-in slide-in-from-right-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-logy-gray mb-1">Pick up Pincode</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 110001"
                        maxLength={6}
                        value={quoteDetails.origin}
                        onChange={(e) => setQuoteDetails({ ...quoteDetails, origin: e.target.value })}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded focus:ring-2 focus:ring-logy-green outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-logy-gray mb-1">Delivery Pincode</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. 400001"
                        maxLength={6}
                        value={quoteDetails.dest}
                        onChange={(e) => setQuoteDetails({ ...quoteDetails, dest: e.target.value })}
                        className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded focus:ring-2 focus:ring-logy-green outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-logy-gray mb-1">Weight (KG)</label>
                    <input
                      type="number"
                      required
                      min="0.1"
                      step="0.1"
                      placeholder="e.g. 1.5"
                      value={quoteDetails.weight}
                      onChange={(e) => setQuoteDetails({ ...quoteDetails, weight: e.target.value })}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-300 rounded focus:ring-2 focus:ring-logy-green outline-none"
                    />
                  </div>

                  {quoteResult && (
                    <div className={`p-4 rounded border ${quoteResult.error ? 'bg-red-50 border-red-200 text-logy-red' : 'bg-green-50 border-green-200 text-green-800'}`}>
                      {quoteResult.error ? (
                        <p className="font-medium text-sm text-center">{quoteResult.error}</p>
                      ) : (
                        <div className="flex justify-between items-center font-bold">
                          <span>Est. Price:</span>
                          <span className="text-xl">₹{quoteResult.breakdown?.total || 'N/A'}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <button type="submit" disabled={quoteLoading} className="w-full py-3.5 bg-logy-navy text-white font-bold rounded hover:bg-logy-green transition-colors disabled:opacity-50 flex justify-center items-center">
                    {quoteLoading ? 'Calculating...' : 'Get Estimated Quote'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-20 bg-gray-100">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-4xl font-black text-center mb-4">Comprehensive suite of services</h2>
          <p className="text-center text-logy-gray mb-12 max-w-2xl mx-auto text-lg">
            We operate India's largest integrated logistics network, offering nationwide express delivery, freight scaling, and cross-border solutions.
          </p>
          <div className="grid md:grid-cols-4 gap-6">
            {services.map((service, idx) => (
              <Link to={service.link} key={idx} className={`bg-white border-b-4 border-transparent hover:border-logy-green p-8 shadow hover:shadow-xl transition-all group block`}>
                <div className="mb-6 bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">{service.icon}</div>
                <h3 className="text-xl font-bold mb-3 text-gray-900">{service.title}</h3>
                <p className="text-logy-gray text-sm leading-relaxed">{service.description}</p>
                <div className="mt-6 flex items-center text-logy-green font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                  Learn more <ArrowRight className="ml-1 w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-black text-center mb-16">Why LogyShip stands out</h2>
          <div className="grid md:grid-cols-3 gap-10">
            {features.map((feature, idx) => (
              <div key={idx} className="flex gap-4 group">
                <div className="text-logy-green flex-shrink-0 group-hover:-translate-y-1 transition-transform">{feature.icon}</div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-logy-gray text-sm leading-relaxed">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>



      {/* CTA Section */}
      <section className="py-20 bg-logy-navy text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl font-black mb-6">Drive your business growth</h2>
          <p className="text-white/90 mb-10 text-xl font-medium">Join thousands of happy customers using LogyShip for their logistics needs</p>
          <Link
            to="/register"
            className="inline-block px-10 py-4 bg-white text-logy-navy font-bold uppercase tracking-wide hover:bg-gray-100 transition shadow-xl"
          >
            Sign Up Now
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default DelhiveryLikeLanding;
