import { Link } from 'react-router-dom';

export default function Footer() {
    return (
        <footer className="bg-[#1a1a1a] text-logy-gray py-16 border-t-[6px] border-[#0B1B3D]">
            <div className="max-w-7xl mx-auto px-4">
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 mb-12 text-sm">
                    <div>
                        <h4 className="text-white font-bold mb-6 tracking-wide text-xs">SERVICES</h4>
                        <ul className="space-y-3">
                            <li><Link to="/services/express" className="hover:text-white transition focus:outline-none focus:text-white">Express Parcel</Link></li>
                            <li><Link to="/services/warehousing" className="hover:text-white transition focus:outline-none focus:text-white">Warehousing</Link></li>
                            <li><Link to="/services/ptl" className="hover:text-white transition focus:outline-none focus:text-white">Part Truckload</Link></li>
                            <li><Link to="/services/ftl" className="hover:text-white transition focus:outline-none focus:text-white">Full Truckload</Link></li>
                            <li><Link to="/services/cross-border" className="hover:text-white transition focus:outline-none focus:text-white">International</Link></li>
                            <li><Link to="/services/transport-one" className="hover:text-white transition focus:outline-none focus:text-white">TransportOne</Link></li>
                            <li><Link to="/services/data-intelligence" className="hover:text-white transition focus:outline-none focus:text-white">Data Intelligence</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-6 tracking-wide text-xs">PARTNERS</h4>
                        <ul className="space-y-3">
                            <li><Link to="/partner/franchise" className="hover:text-white transition focus:outline-none focus:text-white">Franchise Opportunities</Link></li>
                            <li><Link to="/partner-registration" className="hover:text-white transition focus:outline-none focus:text-white">Delivery Partner</Link></li>
                            <li><Link to="/partner/fleet" className="hover:text-white transition focus:outline-none focus:text-white">Fleet Owner</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-6 tracking-wide text-xs">COMPANY</h4>
                        <ul className="space-y-3">
                            <li><Link to="/company/about" className="hover:text-white transition focus:outline-none focus:text-white">About Us</Link></li>
                            <li><Link to="/company/careers" className="hover:text-white transition focus:outline-none focus:text-white">Careers</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-6 tracking-wide text-xs">GET IN TOUCH</h4>
                        <ul className="space-y-3">
                            <li><Link to="/support" className="hover:text-white transition focus:outline-none focus:text-white">Support</Link></li>
                            <li><Link to="/support/query" className="hover:text-white transition focus:outline-none focus:text-white">Raise a query</Link></li>
                            <li><Link to="/rate-estimator" className="hover:text-white transition focus:outline-none focus:text-white">Rate Calculator</Link></li>
                            <li><Link to="/developer" className="hover:text-white transition focus:outline-none focus:text-white">Developer Documentation</Link></li>
                        </ul>
                    </div>
                    <div>
                        <h4 className="text-white font-bold mb-6 tracking-wide text-xs">POLICIES</h4>
                        <ul className="space-y-3">
                            <li><Link to="/policy/terms" className="hover:text-white transition focus:outline-none focus:text-white">Terms & Conditions</Link></li>
                            <li><Link to="/policy/privacy" className="hover:text-white transition focus:outline-none focus:text-white">Privacy Policy</Link></li>
                            <li><Link to="/policy/cookie" className="hover:text-white transition focus:outline-none focus:text-white">Cookie Policy</Link></li>
                            <li><Link to="/policy/fraud" className="hover:text-white transition focus:outline-none focus:text-white">Fraud Disclaimer</Link></li>
                            <li><Link to="/policy/ondc" className="hover:text-white transition focus:outline-none focus:text-white">ONDC Disclaimer</Link></li>
                        </ul>
                    </div>
                </div>
                <div className="border-t border-[#333] pt-8 flex flex-col md:flex-row justify-between items-center text-sm gap-4">
                    <Link to="/" className="text-2xl font-black text-white tracking-tight hover:text-[#0B1B3D] transition-colors focus:outline-none focus:text-[#0B1B3D]">LOGYSHIP</Link>
                    <div className="flex gap-4 mb-4 md:mb-0">
                        {/* Social links placeholder */}
                        <a href="#" className="w-8 h-8 rounded-full bg-[#333] flex items-center justify-center hover:bg-[#0B1B3D] hover:text-white transition-colors">
                            <span className="sr-only">Facebook</span>
                            F
                        </a>
                        <a href="#" className="w-8 h-8 rounded-full bg-[#333] flex items-center justify-center hover:bg-[#0B1B3D] hover:text-white transition-colors">
                            <span className="sr-only">Twitter</span>
                            T
                        </a>
                        <a href="#" className="w-8 h-8 rounded-full bg-[#333] flex items-center justify-center hover:bg-[#0B1B3D] hover:text-white transition-colors">
                            <span className="sr-only">LinkedIn</span>
                            L
                        </a>
                    </div>
                    <p className="text-[#888]">&copy; 2026 LogyShip (Delhivery Clone). All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
}
