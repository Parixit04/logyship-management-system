import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { User, LogOut, Truck } from 'lucide-react';

export default function Navigation() {
    const { isAuthenticated, user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };
    return (
        <nav className="bg-white sticky top-0 z-50 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                        <Truck className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xl font-bold text-logy-navy">LogyShip</span>
                </Link>
                <div className="hidden md:flex items-center space-x-8">
                    <div className="relative group cursor-pointer">
                        <span className="text-gray-800 hover:text-logy-green font-semibold transition-colors flex items-center gap-1 py-4">Services</span>
                        <div className="absolute top-full left-0 mt-0 w-48 bg-white border border-gray-100 shadow-xl rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                            <Link to="/services/express" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Express Parcel</Link>
                            <Link to="/services/warehousing" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Warehousing</Link>
                            <Link to="/services/ptl" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Part Truckload</Link>
                            <Link to="/services/ftl" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Full Truckload</Link>
                            <Link to="/services/cross-border" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">International</Link>
                            <Link to="/services/transport-one" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">TransportOne</Link>
                            <Link to="/services/data-intelligence" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Data Intelligence</Link>
                        </div>
                    </div>

                    <div className="relative group cursor-pointer">
                        <span className="text-gray-800 hover:text-logy-green font-semibold transition-colors flex items-center gap-1 py-4">Partner</span>
                        <div className="absolute top-full left-0 mt-0 w-56 bg-white border border-gray-100 shadow-xl rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                            <Link to="/partner/franchise" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Franchise Opportunities</Link>
                            <Link to="/partner-registration" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Delivery Partner</Link>
                            <Link to="/partner/fleet" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Fleet Owners</Link>
                        </div>
                    </div>

                    <div className="relative group cursor-pointer">
                        <span className="text-gray-800 hover:text-logy-green font-semibold transition-colors flex items-center gap-1 py-4">Company</span>
                        <div className="absolute top-full left-0 mt-0 w-48 bg-white border border-gray-100 shadow-xl rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                            <Link to="/company/about" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">About Us</Link>
                            <Link to="/company/careers" className="block px-4 py-3 text-sm text-gray-700 hover:bg-red-50 hover:text-logy-green font-medium border-b border-gray-50 last:border-b-0">Careers</Link>
                        </div>
                    </div>

                    <Link to="/track" className="text-gray-800 hover:text-logy-green font-semibold transition-colors py-4">Track</Link>
                    <Link to="/support" className="text-gray-800 hover:text-logy-green font-semibold transition-colors py-4">Support</Link>

                    <div className="relative group ml-4 cursor-pointer py-2">
                        <div 
                            onClick={() => navigate('/book-shipment')}
                            className="px-6 py-2.5 bg-logy-green text-white rounded font-bold hover:bg-logy-navy transition-colors flex items-center gap-2 shadow-md"
                        >
                            Ship Now
                        </div>
                        <div className="absolute right-0 top-full mt-0 w-56 bg-white border border-gray-100 shadow-xl rounded-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                            <Link to="/login" className="block px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-logy-green border-b border-gray-50 last:border-b-0">Business Shipments</Link>
                            <Link to="/book-shipment" className="block px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-logy-green border-b border-gray-50 last:border-b-0">Local Delivery</Link>
                            <Link to="/rate-estimator" className="block px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-red-50 hover:text-logy-green border-b border-gray-50 last:border-b-0">Rate Calculator</Link>
                        </div>
                    </div>

                    {/* Auth Section */}
                    <div className="flex items-center gap-4 ml-4">
                        {isAuthenticated ? (
                            <div className="flex items-center gap-4">
                                <Link to="/dashboard" className="text-sm font-medium text-gray-700 hover:text-logy-green flex items-center gap-2">
                                    <User className="w-5 h-5" />
                                    <span>{user?.first_name || 'Account'}</span>
                                </Link>
                                <button
                                    onClick={handleLogout}
                                    className="text-sm font-medium text-logy-gray hover:text-logy-green flex items-center gap-2 transition-colors"
                                >
                                    <LogOut className="w-4 h-4" />
                                    <span>Sign Out</span>
                                </button>
                            </div>
                        ) : (
                            <Link to="/login" className="text-sm font-bold text-gray-800 hover:text-logy-green transition-colors">
                                Sign In
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
}
