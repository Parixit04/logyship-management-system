import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/sonner';

// Pages
import LandingPage from '@/pages/LandingPage';
import DelhiveryLanding from '@/pages/DelhiveryLanding';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import ShipmentsPage from '@/pages/ShipmentsPage';
import DocksPage from '@/pages/DocksPage';
import TrucksPage from '@/pages/TrucksPage';
import AnalyticsPage from '@/pages/AnalyticsPage';
import UsersPage from '@/pages/UsersPage';
import SettingsPage from '@/pages/SettingsPage';
import TrackShipmentPage from '@/pages/TrackShipmentPage';
import RateEstimatorPage from '@/pages/RateEstimatorPage';
import { ExpressParcelPage, PTLPage, FTLPage, CrossBorderPage } from '@/pages/ServicePages';
import GenericPage from '@/pages/GenericPage';
import LiveTrackingPage from '@/pages/LiveTrackingPage';
import CustomerDashboardPage from '@/pages/CustomerDashboardPage';
import { DriverPage } from '@/pages/DriverPage';
import ShipmentBookingPage from '@/pages/ShipmentBookingPage';
import PickupSchedulingPage from '@/pages/PickupSchedulingPage';
import DockSlotBookingPage from '@/pages/DockSlotBookingPage';
import PartnerRegistrationPage from '@/pages/PartnerRegistrationPage';
import InquiriesPage from '@/pages/InquiriesPage';
import PartnerApprovalsPage from '@/pages/PartnerApprovalsPage';
import AdminTrackingPage from '@/pages/AdminTrackingPage';
import WarehousesPage from '@/pages/WarehousesPage';

// Protected Route Component
function ProtectedRoute({ children, requiredRoles }: { children: React.ReactNode; requiredRoles?: string[] }) {
  const { isAuthenticated, isLoading, hasRole } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// Public Route Component (redirects to dashboard if authenticated)
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<DelhiveryLanding />} />
      <Route path="/home" element={<LandingPage />} />
      <Route path="/track" element={<TrackShipmentPage />} />
      <Route path="/rate-estimator" element={<RateEstimatorPage />} />
      <Route path="/services/express" element={<ExpressParcelPage />} />
      <Route path="/services/ptl" element={<PTLPage />} />
      <Route path="/services/ftl" element={<FTLPage />} />
      <Route path="/services/cross-border" element={<CrossBorderPage />} />
      <Route path="/services/warehousing" element={<GenericPage title="Warehousing" description="State-of-the-art storage and fulfillment solutions" />} />
      <Route path="/services/transport-one" element={<GenericPage title="TransportOne" description="Unified logistics solutions" />} />
      <Route path="/services/data-intelligence" element={<GenericPage title="Data Intelligence" description="Transforming supply chains with data" />} />

      <Route path="/partner/franchise" element={<GenericPage title="Franchise Opportunities" description="Grow your business with LogyShip" />} />
      <Route path="/partner/delivery" element={<GenericPage title="Delivery Partner" description="Join our dynamic delivery network" />} />
      <Route path="/partner/fleet" element={<GenericPage title="Fleet Owners" description="Maximize your fleet's potential" />} />

      <Route path="/company/about" element={<GenericPage title="About Us" description="Our mission to connect India" />} />
      <Route path="/company/careers" element={<GenericPage title="Careers" description="Build your future with LogyShip" />} />

      <Route path="/support" element={<GenericPage title="Support Center" description="How can we help you?" />} />
      <Route path="/support/query" element={<GenericPage title="Raise a Query" description="Submit your logic issues" />} />
      <Route path="/developer" element={<GenericPage title="Developer Documentation" description="API specs and integration guides" />} />

      <Route path="/policy/terms" element={<GenericPage title="Terms & Conditions" />} />
      <Route path="/policy/privacy" element={<GenericPage title="Privacy Policy" />} />
      <Route path="/policy/cookie" element={<GenericPage title="Cookie Policy" />} />
      <Route path="/policy/fraud" element={<GenericPage title="Fraud Disclaimer" />} />
      <Route path="/policy/ondc" element={<GenericPage title="ONDC Disclaimer" />} />
      <Route path="/live-track" element={<LiveTrackingPage />} />
      <Route
        path="/book-shipment"
        element={
          <ProtectedRoute>
            <ShipmentBookingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />
      <Route
        path="/partner-registration"
        element={
          <PartnerRegistrationPage />
        }
      />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <CustomerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/shipments"
        element={
          <ProtectedRoute>
            <ShipmentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/pickup-scheduling"
        element={
          <ProtectedRoute requiredRoles={['customer', 'admin']}>
            <PickupSchedulingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dock-booking"
        element={
          <ProtectedRoute requiredRoles={['business', 'admin', 'manager']}>
            <DockSlotBookingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/docks"
        element={
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <DocksPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/trucks"
        element={
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <TrucksPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/driver"
        element={
          <ProtectedRoute requiredRoles={['driver']}>
            <DriverPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics"
        element={
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <AnalyticsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedRoute requiredRoles={['admin', 'manager']}>
            <UsersPage />
          </ProtectedRoute>
        }
      />

      {/* Admin/Manager Routes */}
      <Route path="/admin/partners" element={<ProtectedRoute requiredRoles={['admin', 'manager']}><PartnerApprovalsPage /></ProtectedRoute>} />
      <Route path="/admin/inquiries" element={<ProtectedRoute requiredRoles={['admin', 'manager']}><InquiriesPage /></ProtectedRoute>} />
      <Route path="/admin/tracking" element={<ProtectedRoute requiredRoles={['admin', 'manager']}><AdminTrackingPage /></ProtectedRoute>} />
      <Route path="/warehouses" element={<ProtectedRoute requiredRoles={['admin', 'manager']}><WarehousesPage /></ProtectedRoute>} />

      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
        <Toaster position="top-right" richColors />
      </Router>
    </AuthProvider>
  );
}

export default App;
